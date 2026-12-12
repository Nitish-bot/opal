#![allow(dead_code, clippy::result_large_err)]

pub mod attempt;
pub mod attest;
pub mod forwarder;
pub mod question;
pub mod review;

use {
    anchor_lang::{
        prelude::{Clock, Pubkey},
        solana_program::{
            bpf_loader_upgradeable::get_program_data_address,
            instruction::{error::InstructionError, Instruction},
            program_pack::Pack,
            system_instruction, system_program,
        },
        AccountDeserialize, AnchorDeserialize, Discriminator, InstructionData, ToAccountMetas,
    },
    anchor_spl::{token::spl_token, token_2022::spl_token_2022},
    base64::{engine::general_purpose::STANDARD, Engine},
    litesvm::{
        types::{TransactionMetadata, TransactionResult},
        LiteSVM,
    },
    opal::{error::OpalError, Config, ConfigParams, Route, RouteParams},
    solana_keypair::Keypair,
    solana_message::{Message, VersionedMessage},
    solana_signer::Signer,
    solana_transaction::versioned::VersionedTransaction,
    solana_transaction_error::TransactionError,
};

pub const DEVNET_USDC: Pubkey =
    anchor_lang::pubkey!("4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU");

pub const MOCK_FORWARDER_PROGRAM: Pubkey =
    anchor_lang::pubkey!("7kuEAA3mSC1Tz8gQjnvH7bKFda9xSPRRin9SZbH49cNK");

pub const MOCK_FORWARDER_STATE: Pubkey =
    anchor_lang::pubkey!("5Tipz3yhTBdVsDbaBxZkrp7Gjf3brGq5SKkxReefPMP7");

pub struct TestEnv {
    pub svm: LiteSVM,
    pub upgrade_authority: Keypair,
}

impl TestEnv {
    pub fn new() -> Self {
        let mut svm = LiteSVM::new();
        // `anchor build` writes the program to target/deploy, and CARGO_TARGET_TMPDIR is target/tmp.
        let program = include_bytes!(concat!(env!("CARGO_TARGET_TMPDIR"), "/../deploy/opal.so"));
        svm.add_program(opal::ID, program).unwrap();
        // Chainlink's mock forwarder, as CRE's simulator calls it on devnet.
        svm.add_program(
            MOCK_FORWARDER_PROGRAM,
            include_bytes!("../fixtures/mock-forwarder.so"),
        )
        .unwrap();
        load_fixture(&mut svm, "devnet-mock-forwarder-state.json");
        load_fixture(&mut svm, "devnet-usdc-mint.json");
        load_fixture(&mut svm, "devnet-wrapped-sol-mint.json");
        let upgrade_authority = create_funded_keypair(&mut svm);

        // LiteSVM deploys with no upgrade authority. ProgramData is a 4-byte tag,
        // an 8-byte slot, then an Option<Pubkey> for the upgrade authority.
        let program_data = get_program_data_address(&opal::ID);
        let mut account = svm.get_account(&program_data).unwrap();
        account.data[12] = 1;
        account.data[13..45].copy_from_slice(upgrade_authority.pubkey().as_ref());
        svm.set_account(program_data, account).unwrap();

        Self {
            svm,
            upgrade_authority,
        }
    }

    pub fn create_funded_keypair(&mut self) -> Keypair {
        create_funded_keypair(&mut self.svm)
    }

    /// Builds one legacy transaction, paid by the first signer, with a fresh
    /// blockhash.
    pub fn build_transaction(
        &mut self,
        instructions: &[Instruction],
        signers: &[&Keypair],
    ) -> VersionedTransaction {
        self.svm.expire_blockhash();
        let blockhash = self.svm.latest_blockhash();
        let message =
            Message::new_with_blockhash(instructions, Some(&signers[0].pubkey()), &blockhash);
        VersionedTransaction::try_new(VersionedMessage::Legacy(message), signers).unwrap()
    }

    pub fn send_transaction(
        &mut self,
        instructions: &[Instruction],
        signers: &[&Keypair],
    ) -> TransactionResult {
        let transaction = self.build_transaction(instructions, signers);
        self.svm.send_transaction(transaction)
    }

    pub fn create_token_account(&mut self, mint: &Pubkey, owner: &Pubkey) -> Pubkey {
        let payer = self.create_funded_keypair();
        let token_account = Keypair::new();
        let space = spl_token::state::Account::LEN;
        let lamports = self.svm.minimum_balance_for_rent_exemption(space);
        let create_account_instruction = system_instruction::create_account(
            &payer.pubkey(),
            &token_account.pubkey(),
            lamports,
            space as u64,
            &spl_token::ID,
        );
        let initialize_account_instruction = spl_token::instruction::initialize_account3(
            &spl_token::ID,
            &token_account.pubkey(),
            mint,
            owner,
        )
        .unwrap();
        self.send_transaction(
            &[create_account_instruction, initialize_account_instruction],
            &[&payer, &token_account],
        )
        .unwrap();
        token_account.pubkey()
    }

    /// Creates a mint of the Token Extensions Program, which Opal refuses.
    pub fn create_token_extensions_mint(&mut self) -> Pubkey {
        let payer = self.create_funded_keypair();
        let mint = Keypair::new();
        let space = spl_token_2022::state::Mint::LEN;
        let lamports = self.svm.minimum_balance_for_rent_exemption(space);
        let create_account_instruction = system_instruction::create_account(
            &payer.pubkey(),
            &mint.pubkey(),
            lamports,
            space as u64,
            &spl_token_2022::ID,
        );
        let initialize_mint_instruction = spl_token_2022::instruction::initialize_mint2(
            &spl_token_2022::ID,
            &mint.pubkey(),
            &payer.pubkey(),
            None,
            6,
        )
        .unwrap();
        self.send_transaction(
            &[create_account_instruction, initialize_mint_instruction],
            &[&payer, &mint],
        )
        .unwrap();
        mint.pubkey()
    }

    /// Creates a token account of the Token Extensions Program, which Opal
    /// refuses.
    pub fn create_token_extensions_token_account(
        &mut self,
        mint: &Pubkey,
        owner: &Pubkey,
    ) -> Pubkey {
        let payer = self.create_funded_keypair();
        let token_account = Keypair::new();
        let space = spl_token_2022::state::Account::LEN;
        let lamports = self.svm.minimum_balance_for_rent_exemption(space);
        let create_account_instruction = system_instruction::create_account(
            &payer.pubkey(),
            &token_account.pubkey(),
            lamports,
            space as u64,
            &spl_token_2022::ID,
        );
        let initialize_account_instruction = spl_token_2022::instruction::initialize_account3(
            &spl_token_2022::ID,
            &token_account.pubkey(),
            mint,
            owner,
        )
        .unwrap();
        self.send_transaction(
            &[create_account_instruction, initialize_account_instruction],
            &[&payer, &token_account],
        )
        .unwrap();
        token_account.pubkey()
    }

    pub fn initialize_config(&mut self, params: ConfigParams) {
        let upgrade_authority = self.upgrade_authority.insecure_clone();
        let instruction = build_initialize_config_instruction(&upgrade_authority, params);
        self.send_transaction(&[instruction], &[&upgrade_authority])
            .unwrap();
    }

    /// Creates a Route's account with `fee`, signed by the upgrade authority,
    /// which `create_mock_forwarder_config_params` makes the Admin.
    pub fn initialize_route_settings(&mut self, route: Route, fee: u64) {
        let admin = self.upgrade_authority.insecure_clone();
        let instruction = build_initialize_route_settings_instruction(&admin, route, fee);
        self.send_transaction(&[instruction], &[&admin]).unwrap();
    }

    pub fn set_unix_timestamp(&mut self, unix_timestamp: i64) {
        let mut clock = self.svm.get_sysvar::<Clock>();
        clock.unix_timestamp = unix_timestamp;
        self.svm.set_sysvar(&clock);
    }

    pub fn read_account<T: AccountDeserialize>(&self, address: &Pubkey) -> T {
        let account = self.svm.get_account(address).unwrap();
        T::try_deserialize(&mut account.data.as_slice()).unwrap()
    }

    pub fn read_config(&self) -> ConfigParams {
        self.read_account::<Config>(&get_config_address()).params
    }

    pub fn get_token_balance(&self, token_account: &Pubkey) -> u64 {
        let account = self.svm.get_account(token_account).unwrap();
        spl_token::state::Account::unpack(&account.data)
            .unwrap()
            .amount
    }

    /// Writes a token account's balance directly, since tests can't mint
    /// tokens whose mint authority is held elsewhere, like devnet USDC.
    pub fn set_token_balance(&mut self, token_account: &Pubkey, amount: u64) {
        let mut account = self.svm.get_account(token_account).unwrap();
        let mut state = spl_token::state::Account::unpack(&account.data).unwrap();
        state.amount = amount;
        state.pack_into_slice(&mut account.data);
        self.svm.set_account(*token_account, account).unwrap();
    }
}

fn create_funded_keypair(svm: &mut LiteSVM) -> Keypair {
    let keypair = Keypair::new();
    svm.airdrop(&keypair.pubkey(), 10_000_000_000).unwrap();
    keypair
}

/// Loads an account saved with `solana account <address> --output json`.
fn load_fixture(svm: &mut LiteSVM, name: &str) {
    let path = format!("{}/tests/fixtures/{name}", env!("CARGO_MANIFEST_DIR"));
    let fixture: serde_json::Value =
        serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    let saved_account = &fixture["account"];
    let account = solana_account::Account {
        lamports: saved_account["lamports"].as_u64().unwrap(),
        data: STANDARD
            .decode(saved_account["data"][0].as_str().unwrap())
            .unwrap(),
        owner: saved_account["owner"].as_str().unwrap().parse().unwrap(),
        executable: saved_account["executable"].as_bool().unwrap(),
        rent_epoch: 0,
    };
    let address = fixture["pubkey"].as_str().unwrap().parse().unwrap();
    svm.set_account(address, account).unwrap();
}

pub fn get_error_code(result: TransactionResult) -> u32 {
    match result.unwrap_err().err {
        TransactionError::InstructionError(_, InstructionError::Custom(code)) => code,
        other => panic!("expected a program error, got {other:?}"),
    }
}

/// Asserts that a transaction on a Question on `route` failed with `error`.
pub fn assert_refused(result: TransactionResult, error: OpalError, route: Route) {
    assert_eq!(get_error_code(result), u32::from(error), "{route:?}");
}

pub fn get_config_address() -> Pubkey {
    Pubkey::find_program_address(&[opal::CONFIG_SEED], &opal::ID).0
}

pub fn get_route_settings_address(route: Route) -> Pubkey {
    Pubkey::find_program_address(&[opal::ROUTE_SEED, &[route as u8]], &opal::ID).0
}

pub fn build_initialize_route_settings_instruction(
    admin: &Keypair,
    route: Route,
    fee: u64,
) -> Instruction {
    let accounts = opal::accounts::InitializeRouteSettingsAccountConstraints {
        admin: admin.pubkey(),
        config: get_config_address(),
        route_settings: get_route_settings_address(route),
        system_program: system_program::ID,
    };
    let data = opal::instruction::InitializeRouteSettings {
        route,
        params: RouteParams { fee },
    }
    .data();
    Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None))
}

pub fn build_update_route_settings_instruction(
    admin: &Keypair,
    route: Route,
    fee: u64,
) -> Instruction {
    let accounts = opal::accounts::UpdateRouteSettingsAccountConstraints {
        admin: admin.pubkey(),
        config: get_config_address(),
        route_settings: get_route_settings_address(route),
    };
    let data = opal::instruction::UpdateRouteSettings {
        params: RouteParams { fee },
    }
    .data();
    Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None))
}

pub fn build_initialize_config_instruction(signer: &Keypair, params: ConfigParams) -> Instruction {
    let accounts = opal::accounts::InitializeConfigAccountConstraints {
        upgrade_authority: signer.pubkey(),
        config: get_config_address(),
        program: opal::ID,
        program_data: get_program_data_address(&opal::ID),
        treasury: params.treasury,
        system_program: system_program::ID,
    };
    let data = opal::instruction::InitializeConfig { params }.data();
    Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None))
}

/// Decodes the Anchor events of type `T` that a transaction emitted, including
/// those emitted inside a CPI.
pub fn get_events<T: AnchorDeserialize + Discriminator>(
    transaction: &TransactionMetadata,
) -> Vec<T> {
    transaction
        .logs
        .iter()
        .filter_map(|log| log.strip_prefix("Program data: "))
        .filter_map(|encoded| STANDARD.decode(encoded).ok())
        .filter_map(|data| {
            data.strip_prefix(T::DISCRIMINATOR)
                .and_then(|event| T::try_from_slice(event).ok())
        })
        .collect()
}

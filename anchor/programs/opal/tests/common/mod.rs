//! The environment Opal's integration tests share: the compiled program,
//! deployed with an upgrade authority, plus accounts copied from devnet.
#![allow(dead_code, clippy::result_large_err)]

use {
    anchor_lang::{
        prelude::Pubkey,
        solana_program::{
            instruction::{error::InstructionError, Instruction},
            program_pack::Pack,
            system_instruction,
        },
        AccountDeserialize,
    },
    anchor_spl::token::spl_token,
    base64::{engine::general_purpose::STANDARD, Engine},
    litesvm::{types::TransactionResult, LiteSVM},
    solana_keypair::Keypair,
    solana_message::{Message, VersionedMessage},
    solana_signer::Signer,
    solana_transaction::versioned::VersionedTransaction,
    solana_transaction_error::TransactionError,
    std::path::Path,
};

/// Circle's USDC mint on devnet, Opal's Fee mint there.
pub const DEVNET_USDC: Pubkey =
    anchor_lang::pubkey!("4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU");

/// Size of the upgradeable loader's ProgramData header: a 4-byte tag, an
/// 8-byte slot, then an optional 32-byte upgrade authority.
const PROGRAM_DATA_HEADER: usize = 45;

pub struct TestEnv {
    pub svm: LiteSVM,
    pub upgrade_authority: Keypair,
}

impl TestEnv {
    /// Opal deployed as an upgradeable program whose upgrade authority is
    /// `upgrade_authority`, with the devnet USDC mint loaded.
    pub fn new() -> Self {
        let mut svm = LiteSVM::new();
        let program = include_bytes!(concat!(env!("CARGO_TARGET_TMPDIR"), "/../deploy/opal.so"));
        svm.add_program(opal::ID, program).unwrap();

        let upgrade_authority = Keypair::new();
        set_upgrade_authority(&mut svm, &upgrade_authority.pubkey());
        load_fixture(&mut svm, "devnet-usdc-mint.json");
        svm.airdrop(&upgrade_authority.pubkey(), 10_000_000_000)
            .unwrap();

        Self {
            svm,
            upgrade_authority,
        }
    }

    pub fn funded_keypair(&mut self) -> Keypair {
        let keypair = Keypair::new();
        self.svm.airdrop(&keypair.pubkey(), 10_000_000_000).unwrap();
        keypair
    }

    /// Sends `instructions` in one legacy transaction, paid by the first signer.
    pub fn send(
        &mut self,
        instructions: &[Instruction],
        signers: &[&Keypair],
    ) -> TransactionResult {
        self.svm.expire_blockhash();
        let message = Message::new_with_blockhash(
            instructions,
            Some(&signers[0].pubkey()),
            &self.svm.latest_blockhash(),
        );
        let tx = VersionedTransaction::try_new(VersionedMessage::Legacy(message), signers).unwrap();
        self.svm.send_transaction(tx)
    }

    /// Creates a mint through the SPL Token program, for tests that need a
    /// mint other than devnet USDC.
    pub fn create_mint(&mut self) -> Pubkey {
        let payer = self.funded_keypair();
        let mint = Keypair::new();
        let lamports = self
            .svm
            .minimum_balance_for_rent_exemption(spl_token::state::Mint::LEN);
        let instructions = [
            system_instruction::create_account(
                &payer.pubkey(),
                &mint.pubkey(),
                lamports,
                spl_token::state::Mint::LEN as u64,
                &spl_token::ID,
            ),
            spl_token::instruction::initialize_mint2(
                &spl_token::ID,
                &mint.pubkey(),
                &payer.pubkey(),
                None,
                6,
            )
            .unwrap(),
        ];
        self.send(&instructions, &[&payer, &mint]).unwrap();
        mint.pubkey()
    }

    /// Creates a token account for `mint` owned by `owner`, through the SPL
    /// Token program.
    pub fn create_token_account(&mut self, mint: &Pubkey, owner: &Pubkey) -> Pubkey {
        let payer = self.funded_keypair();
        let account = Keypair::new();
        let lamports = self
            .svm
            .minimum_balance_for_rent_exemption(spl_token::state::Account::LEN);
        let instructions = [
            system_instruction::create_account(
                &payer.pubkey(),
                &account.pubkey(),
                lamports,
                spl_token::state::Account::LEN as u64,
                &spl_token::ID,
            ),
            spl_token::instruction::initialize_account3(
                &spl_token::ID,
                &account.pubkey(),
                mint,
                owner,
            )
            .unwrap(),
        ];
        self.send(&instructions, &[&payer, &account]).unwrap();
        account.pubkey()
    }

    pub fn read<T: AccountDeserialize>(&self, address: &Pubkey) -> T {
        let account = self.svm.get_account(address).expect("account should exist");
        T::try_deserialize(&mut account.data.as_slice()).unwrap()
    }
}

/// Writes `authority` into the program's ProgramData header, as a real deploy
/// with an upgrade authority would.
fn set_upgrade_authority(svm: &mut LiteSVM, authority: &Pubkey) {
    let program_data = Pubkey::find_program_address(
        &[opal::ID.as_ref()],
        &anchor_lang::solana_program::bpf_loader_upgradeable::ID,
    )
    .0;
    let mut account = svm.get_account(&program_data).unwrap();
    account.data[12] = 1;
    account.data[13..PROGRAM_DATA_HEADER].copy_from_slice(authority.as_ref());
    svm.set_account(program_data, account).unwrap();
}

/// Loads an account saved with `solana account <address> --output json`.
fn load_fixture(svm: &mut LiteSVM, name: &str) {
    let path = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("tests/fixtures")
        .join(name);
    let json: serde_json::Value =
        serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    let account = &json["account"];
    let address: Pubkey = json["pubkey"].as_str().unwrap().parse().unwrap();
    let data = STANDARD
        .decode(account["data"][0].as_str().unwrap())
        .unwrap();
    svm.set_account(
        address,
        solana_account::Account {
            lamports: account["lamports"].as_u64().unwrap(),
            data,
            owner: account["owner"].as_str().unwrap().parse().unwrap(),
            executable: account["executable"].as_bool().unwrap(),
            rent_epoch: 0,
        },
    )
    .unwrap();
}

/// The Anchor error code a failed transaction's first instruction returned.
pub fn error_code(result: TransactionResult) -> u32 {
    match result.expect_err("transaction should fail").err {
        TransactionError::InstructionError(_, InstructionError::Custom(code)) => code,
        other => panic!("expected a custom program error, got {other:?}"),
    }
}

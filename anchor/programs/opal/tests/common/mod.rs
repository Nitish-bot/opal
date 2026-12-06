#![allow(dead_code, clippy::result_large_err)]

use {
    anchor_lang::{
        prelude::Pubkey,
        solana_program::{
            bpf_loader_upgradeable::get_program_data_address,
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
};

pub const DEVNET_USDC: Pubkey =
    anchor_lang::pubkey!("4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU");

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

    /// Sends one legacy transaction, paid by the first signer.
    pub fn send_transaction(
        &mut self,
        instructions: &[Instruction],
        signers: &[&Keypair],
    ) -> TransactionResult {
        self.svm.expire_blockhash();
        let blockhash = self.svm.latest_blockhash();
        let message =
            Message::new_with_blockhash(instructions, Some(&signers[0].pubkey()), &blockhash);
        let transaction =
            VersionedTransaction::try_new(VersionedMessage::Legacy(message), signers).unwrap();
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

    pub fn read_account<T: AccountDeserialize>(&self, address: &Pubkey) -> T {
        let account = self.svm.get_account(address).unwrap();
        T::try_deserialize(&mut account.data.as_slice()).unwrap()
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

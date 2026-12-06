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
        let program = include_bytes!(concat!(env!("CARGO_TARGET_TMPDIR"), "/../deploy/opal.so"));
        svm.add_program(opal::ID, program).unwrap();
        load_fixture(&mut svm, "devnet-usdc-mint.json");
        let mut env = Self {
            svm,
            upgrade_authority: Keypair::new(),
        };
        env.upgrade_authority = env.funded_keypair();

        // LiteSVM deploys with no upgrade authority. ProgramData is a 4-byte tag,
        // an 8-byte slot, then an Option<Pubkey> for the authority.
        let program_data = get_program_data_address(&opal::ID);
        let mut account = env.svm.get_account(&program_data).unwrap();
        account.data[12] = 1;
        account.data[13..45].copy_from_slice(env.upgrade_authority.pubkey().as_ref());
        env.svm.set_account(program_data, account).unwrap();
        env
    }

    pub fn funded_keypair(&mut self) -> Keypair {
        let keypair = Keypair::new();
        self.svm.airdrop(&keypair.pubkey(), 10_000_000_000).unwrap();
        keypair
    }

    /// Sends one legacy transaction, paid by the first signer.
    pub fn send(
        &mut self,
        instructions: &[Instruction],
        signers: &[&Keypair],
    ) -> TransactionResult {
        self.svm.expire_blockhash();
        let blockhash = self.svm.latest_blockhash();
        let message =
            Message::new_with_blockhash(instructions, Some(&signers[0].pubkey()), &blockhash);
        let tx = VersionedTransaction::try_new(VersionedMessage::Legacy(message), signers).unwrap();
        self.svm.send_transaction(tx)
    }

    pub fn create_token_account(&mut self, mint: &Pubkey, owner: &Pubkey) -> Pubkey {
        let payer = self.funded_keypair();
        let account = Keypair::new();
        let len = spl_token::state::Account::LEN;
        let lamports = self.svm.minimum_balance_for_rent_exemption(len);
        let create = system_instruction::create_account(
            &payer.pubkey(),
            &account.pubkey(),
            lamports,
            len as u64,
            &spl_token::ID,
        );
        let init = spl_token::instruction::initialize_account3(
            &spl_token::ID,
            &account.pubkey(),
            mint,
            owner,
        )
        .unwrap();
        self.send(&[create, init], &[&payer, &account]).unwrap();
        account.pubkey()
    }

    pub fn read<T: AccountDeserialize>(&self, address: &Pubkey) -> T {
        let account = self.svm.get_account(address).unwrap();
        T::try_deserialize(&mut account.data.as_slice()).unwrap()
    }
}

/// Loads an account saved with `solana account <address> --output json`.
fn load_fixture(svm: &mut LiteSVM, name: &str) {
    let path = format!("{}/tests/fixtures/{name}", env!("CARGO_MANIFEST_DIR"));
    let json: serde_json::Value =
        serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap();
    let account = &json["account"];
    let account = solana_account::Account {
        lamports: account["lamports"].as_u64().unwrap(),
        data: STANDARD
            .decode(account["data"][0].as_str().unwrap())
            .unwrap(),
        owner: account["owner"].as_str().unwrap().parse().unwrap(),
        executable: account["executable"].as_bool().unwrap(),
        rent_epoch: 0,
    };
    svm.set_account(json["pubkey"].as_str().unwrap().parse().unwrap(), account)
        .unwrap();
}

pub fn error_code(result: TransactionResult) -> u32 {
    match result.unwrap_err().err {
        TransactionError::InstructionError(_, InstructionError::Custom(code)) => code,
        other => panic!("expected a program error, got {other:?}"),
    }
}

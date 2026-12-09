use {
    super::{forwarder::create_mock_forwarder_config_params, get_config_address, TestEnv},
    anchor_lang::{
        prelude::Pubkey,
        solana_program::{instruction::Instruction, system_program},
        InstructionData, ToAccountMetas,
    },
    anchor_spl::token::spl_token,
    opal::{ConfigParams, PanelConfig, QuestionConfig, ReviewConfig, Specification},
    solana_keypair::Keypair,
    solana_signer::Signer,
};

pub const ASK_TIME: i64 = 1_800_000_000;

pub const SPECIFICATION: Specification = Specification {
    arweave_transaction_id: [7; 32],
    length: 412,
    sha256: [9; 32],
};

/// The Route with a Panel Step a test creates a Question on, with the Review
/// configuration the Reviewed panel takes.
#[derive(Clone, Debug)]
pub enum RouteWithPanel {
    Independent,
    Reviewed(ReviewConfig),
}

/// The arguments of the creation instruction for `route`.
#[derive(Clone, Debug)]
pub struct CreationArguments {
    pub question_config: QuestionConfig,
    pub panel_config: Option<PanelConfig>,
    pub route: RouteWithPanel,
}

/// A Yes/No Question on `route`, with the default Deadline and Panel configuration.
pub fn create_yes_no_arguments(route: RouteWithPanel) -> CreationArguments {
    CreationArguments {
        question_config: QuestionConfig {
            specification: SPECIFICATION,
            outcome_count: 2,
            ask_time: ASK_TIME,
            deadline: None,
        },
        panel_config: None,
        route,
    }
}

pub fn get_question_address(creator: &Pubkey, id: u64) -> Pubkey {
    Pubkey::find_program_address(
        &[opal::QUESTION_SEED, creator.as_ref(), &id.to_le_bytes()],
        &opal::ID,
    )
    .0
}

pub fn set_up() -> TestEnv {
    set_up_with_fees(0, 0)
}

pub fn set_up_with_fees(independent_panel_fee: u64, reviewed_panel_fee: u64) -> TestEnv {
    let mut env = TestEnv::new();
    let params = create_mock_forwarder_config_params(&mut env);
    env.initialize_config(ConfigParams {
        independent_panel_fee,
        reviewed_panel_fee,
        ..params
    });
    env
}

/// A funded signer that pays for Questions from its own token account of the
/// Fee mint.
pub struct Payer {
    pub keypair: Keypair,
    pub token_account: Pubkey,
}

/// Creates a payer holding `balance` of the Config's Fee mint.
pub fn create_payer(env: &mut TestEnv, balance: u64) -> Payer {
    let keypair = env.create_funded_keypair();
    let fee_mint = env.read_config().fee_mint;
    let token_account = env.create_token_account(&fee_mint, &keypair.pubkey());
    env.set_token_balance(&token_account, balance);
    Payer {
        keypair,
        token_account,
    }
}

/// Builds the creation instruction for the arguments' Route, for the
/// initialized Config's Fee mint and treasury.
pub fn build_create_question_instruction(
    env: &TestEnv,
    creator: &Pubkey,
    payer: &Payer,
    id: u64,
    arguments: CreationArguments,
) -> Instruction {
    let config = env.read_config();
    let accounts = opal::accounts::CreateQuestionAccountConstraints {
        creator: *creator,
        payer: payer.keypair.pubkey(),
        question: get_question_address(creator, id),
        config: get_config_address(),
        fee_mint: config.fee_mint,
        payer_token_account: payer.token_account,
        treasury: config.treasury,
        token_program: spl_token::ID,
        system_program: system_program::ID,
    };
    let CreationArguments {
        question_config,
        panel_config,
        route,
    } = arguments;
    let data = match route {
        RouteWithPanel::Independent => opal::instruction::CreateIndependentPanelQuestion {
            id,
            question_config,
            panel_config,
        }
        .data(),
        RouteWithPanel::Reviewed(review_config) => opal::instruction::CreateReviewedPanelQuestion {
            id,
            question_config,
            panel_config,
            review_config,
        }
        .data(),
    };
    Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None))
}

/// Builds the creation instruction with `payer` as the creator too.
pub fn build_self_paid_create_question_instruction(
    env: &TestEnv,
    payer: &Payer,
    id: u64,
    arguments: CreationArguments,
) -> Instruction {
    build_create_question_instruction(env, &payer.keypair.pubkey(), payer, id, arguments)
}

pub fn build_request_attempt_instruction(question: &Pubkey) -> Instruction {
    let accounts = opal::accounts::RequestAttemptAccountConstraints {
        question: *question,
    };
    let data = opal::instruction::RequestAttempt {}.data();
    Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None))
}

pub fn build_void_after_deadline_instruction(question: &Pubkey) -> Instruction {
    let accounts = opal::accounts::VoidAfterDeadlineAccountConstraints {
        question: *question,
    };
    let data = opal::instruction::VoidAfterDeadline {}.data();
    Instruction::new_with_bytes(opal::ID, &data, accounts.to_account_metas(None))
}

/// Creates a Yes/No Question on the Independent panel, signed and paid for by
/// a fresh creator holding exactly the Config's Fee, and returns its address.
pub fn create_yes_no_question(env: &mut TestEnv, id: u64) -> Pubkey {
    create_question(
        env,
        id,
        create_yes_no_arguments(RouteWithPanel::Independent),
    )
}

/// Creates a Question from `arguments`, signed and paid for by a fresh creator
/// holding exactly the Route's Fee, and returns its address.
pub fn create_question(env: &mut TestEnv, id: u64, arguments: CreationArguments) -> Pubkey {
    let params = env.read_config();
    let fee_amount = match arguments.route {
        RouteWithPanel::Independent => params.independent_panel_fee,
        RouteWithPanel::Reviewed(_) => params.reviewed_panel_fee,
    };
    let payer = create_payer(env, fee_amount);
    let instruction = build_self_paid_create_question_instruction(env, &payer, id, arguments);
    env.send_transaction(&[instruction], &[&payer.keypair])
        .unwrap();
    get_question_address(&payer.keypair.pubkey(), id)
}

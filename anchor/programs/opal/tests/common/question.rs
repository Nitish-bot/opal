use {
    super::{forwarder::create_mock_forwarder_config_params, get_config_address, TestEnv},
    anchor_lang::{
        prelude::Pubkey,
        solana_program::{instruction::Instruction, system_program},
        InstructionData, ToAccountMetas,
    },
    anchor_spl::token::spl_token,
    opal::{AttestConfig, ConfigParams, PanelConfig, QuestionConfig, ReviewConfig, Specification},
    solana_keypair::Keypair,
    solana_signer::Signer,
};

pub const ASK_TIME: i64 = 1_800_000_000;

pub const SPECIFICATION: Specification = Specification {
    arweave_transaction_id: [7; 32],
    length: 412,
    sha256: [9; 32],
};

/// The Route a test creates a Question on, with the Step configuration only
/// that Route takes.
#[derive(Clone, Debug)]
pub enum RouteArguments {
    Independent,
    Reviewed(ReviewConfig),
    TrustedAttester(AttestConfig),
}

/// The arguments of the creation instruction for `route`. `panel_config` must
/// be `None` on the Trusted attester, whose instruction takes none.
#[derive(Clone, Debug)]
pub struct CreationArguments {
    pub question_config: QuestionConfig,
    pub panel_config: Option<PanelConfig>,
    pub route: RouteArguments,
}

/// A Yes/No Question on `route`, with the default Deadline and Panel configuration.
pub fn create_yes_no_arguments(route: RouteArguments) -> CreationArguments {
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

pub fn reviewed_panel(review_window: u64) -> RouteArguments {
    RouteArguments::Reviewed(ReviewConfig {
        reviewer: Pubkey::new_unique(),
        reviewer_can_overrule: true,
        review_window,
    })
}

pub fn trusted_attester(attester: Pubkey) -> RouteArguments {
    RouteArguments::TrustedAttester(AttestConfig { attester })
}

pub fn get_question_address(creator: &Pubkey, id: u64) -> Pubkey {
    Pubkey::find_program_address(
        &[opal::QUESTION_SEED, creator.as_ref(), &id.to_le_bytes()],
        &opal::ID,
    )
    .0
}

pub fn set_up_with_zero_fees() -> TestEnv {
    set_up_with_fees(0, 0, 0)
}

pub fn set_up_with_fees(
    independent_panel_fee: u64,
    reviewed_panel_fee: u64,
    trusted_attester_fee: u64,
) -> TestEnv {
    let mut env = TestEnv::new();
    let params = create_mock_forwarder_config_params(&mut env);
    env.initialize_config(ConfigParams {
        independent_panel_fee,
        reviewed_panel_fee,
        trusted_attester_fee,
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
        RouteArguments::Independent => opal::instruction::CreateIndependentPanelQuestion {
            id,
            question_config,
            panel_config,
        }
        .data(),
        RouteArguments::Reviewed(review_config) => opal::instruction::CreateReviewedPanelQuestion {
            id,
            question_config,
            panel_config,
            review_config,
        }
        .data(),
        RouteArguments::TrustedAttester(attest_config) => {
            assert!(
                panel_config.is_none(),
                "the Trusted attester takes no Panel configuration"
            );
            opal::instruction::CreateTrustedAttesterQuestion {
                id,
                question_config,
                attest_config,
            }
            .data()
        }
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

/// Creates a Yes/No Question on the Independent panel with a zero Fee.
pub fn create_yes_no_question(env: &mut TestEnv, id: u64) -> Pubkey {
    create_question(
        env,
        id,
        create_yes_no_arguments(RouteArguments::Independent),
    )
}

/// Creates a Question from `arguments` on a Route with a zero Fee.
pub fn create_question(env: &mut TestEnv, id: u64, arguments: CreationArguments) -> Pubkey {
    let payer = create_payer(env, 0);
    let instruction = build_self_paid_create_question_instruction(env, &payer, id, arguments);
    env.send_transaction(&[instruction], &[&payer.keypair])
        .unwrap();
    get_question_address(&payer.keypair.pubkey(), id)
}

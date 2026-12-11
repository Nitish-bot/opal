use {
    super::{
        forwarder::create_mock_forwarder_config_params, get_config_address,
        get_route_settings_address, TestEnv,
    },
    anchor_lang::{
        prelude::Pubkey,
        solana_program::{instruction::Instruction, system_program},
        AnchorDeserialize, InstructionData, Space, ToAccountMetas,
    },
    anchor_spl::token::spl_token,
    opal::{AttestConfig, PanelConfig, QuestionConfig, ReviewConfig, Route, Specification},
    solana_keypair::Keypair,
    solana_signer::Signer,
};

pub const ASK_TIME: i64 = 1_800_000_000;

pub const SECONDS_PER_HOUR: u64 = 60 * 60;
pub const SECONDS_PER_DAY: u64 = 24 * SECONDS_PER_HOUR;

/// The time `seconds` after `timestamp`. A duration is a `u64` and a
/// timestamp an `i64`, as in Opal. Every duration in the tests is far below
/// `i64::MAX`, so the cast keeps its value.
pub const fn add_seconds(timestamp: i64, seconds: u64) -> i64 {
    timestamp + seconds as i64
}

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

/// The index of Yes in the Questions `create_yes_no_arguments` makes.
pub const YES: u8 = 0;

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

impl RouteArguments {
    pub fn get_route(&self) -> Route {
        match self {
            RouteArguments::Independent => Route::IndependentPanel,
            RouteArguments::Reviewed(_) => Route::ReviewedPanel,
            RouteArguments::TrustedAttester(_) => Route::TrustedAttester,
        }
    }

    pub fn review_config(&self) -> Option<&ReviewConfig> {
        match self {
            RouteArguments::Reviewed(review_config) => Some(review_config),
            _ => None,
        }
    }

    pub fn review_config_mut(&mut self) -> Option<&mut ReviewConfig> {
        match self {
            RouteArguments::Reviewed(review_config) => Some(review_config),
            _ => None,
        }
    }

    pub fn attest_config_mut(&mut self) -> Option<&mut AttestConfig> {
        match self {
            RouteArguments::TrustedAttester(attest_config) => Some(attest_config),
            _ => None,
        }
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

/// A Panel configuration unlike the defaults, so a test can tell it from them.
const NON_DEFAULT_PANEL_CONFIG: PanelConfig = PanelConfig {
    attempt_interval: SECONDS_PER_HOUR,
    minimum_confidence: 90,
};

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Step {
    Panel,
    Review,
    Attest,
}

/// A Route, with its Steps, creation arguments for it and a Fee to charge on it.
#[derive(Clone, Debug)]
pub struct TestRoute {
    pub route: Route,
    pub steps: &'static [Step],
    /// Every optional field left to its default.
    pub default_arguments: CreationArguments,
    /// Every optional field set, which makes the creation instruction largest.
    pub largest_arguments: CreationArguments,
    /// In USDC minor units: nonzero, and different on each Route, so a test
    /// can tell which Route's Fee was charged.
    pub fee: u64,
}

/// Every Route. The exhaustive match makes a new Route variant fail to compile
/// until it has its Steps, arguments and Fee here, and every byte that decodes
/// as a Route puts that Route in the list.
pub fn get_test_routes() -> Vec<TestRoute> {
    assert_eq!(
        Route::INIT_SPACE,
        1,
        "a Route variant carries data, so it no longer decodes from one byte"
    );
    (0..=u8::MAX)
        .filter_map(|byte| Route::try_from_slice(&[byte]).ok())
        .map(|route| {
            // 1.25, 2 and 0.5 USDC.
            let (route_arguments, steps, fee): (_, &[Step], _) = match route {
                Route::IndependentPanel => (RouteArguments::Independent, &[Step::Panel], 1_250_000),
                Route::ReviewedPanel => (
                    reviewed_panel(SECONDS_PER_HOUR),
                    &[Step::Panel, Step::Review],
                    2_000_000,
                ),
                Route::TrustedAttester => (
                    trusted_attester(Pubkey::new_unique()),
                    &[Step::Attest],
                    500_000,
                ),
            };
            let default_arguments = create_yes_no_arguments(route_arguments);
            let mut largest_arguments = default_arguments.clone();
            largest_arguments.question_config.deadline =
                Some(add_seconds(ASK_TIME, SECONDS_PER_DAY));
            if steps.contains(&Step::Panel) {
                largest_arguments.panel_config = Some(NON_DEFAULT_PANEL_CONFIG);
            }
            TestRoute {
                route,
                steps,
                default_arguments,
                largest_arguments,
                fee,
            }
        })
        .collect()
}

impl TestRoute {
    pub fn has_step(&self, step: Step) -> bool {
        self.steps.contains(&step)
    }
}

/// Every Route with `step`, then every Route without it.
pub fn split_test_routes_by_step(step: Step) -> (Vec<TestRoute>, Vec<TestRoute>) {
    get_test_routes()
        .into_iter()
        .partition(|test_route| test_route.has_step(step))
}

pub fn get_test_route(route: Route) -> TestRoute {
    get_test_routes()
        .into_iter()
        .find(|test_route| test_route.route == route)
        .unwrap()
}

pub fn set_up_with_zero_fees() -> TestEnv {
    set_up_with_fees(|_| 0)
}

/// Sets up a Config whose Admin is the upgrade authority, and no Route
/// accounts.
pub fn set_up_without_route_settings() -> TestEnv {
    let mut env = TestEnv::new();
    let params = create_mock_forwarder_config_params(&mut env);
    env.initialize_config(params);
    env
}

/// Sets up a Config and every Route's account, whose Fee is `get_fee` of
/// that Route.
pub fn set_up_with_fees(get_fee: impl Fn(&TestRoute) -> u64) -> TestEnv {
    let mut env = set_up_without_route_settings();
    for test_route in get_test_routes() {
        env.initialize_route_settings(test_route.route, get_fee(&test_route));
    }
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

/// Builds the creation instruction for the arguments' Route, with that
/// Route's account and the initialized Config's Fee mint and treasury.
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
        route_settings: get_route_settings_address(arguments.route.get_route()),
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

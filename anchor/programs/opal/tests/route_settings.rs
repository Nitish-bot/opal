mod common;

use {
    anchor_lang::error::ErrorCode,
    common::{
        assert_refused, build_initialize_route_settings_instruction,
        build_update_route_settings_instruction,
        forwarder::create_mock_forwarder_config_params,
        get_error_code, get_route_settings_address,
        question::{
            build_self_paid_create_question_instruction, create_payer, get_test_routes,
            set_up_with_fees, set_up_with_zero_fees,
        },
        TestEnv,
    },
    opal::{error::OpalError, RouteParams, RouteSettings},
};

/// A Config whose Admin is the upgrade authority, and no Route accounts.
fn set_up_without_route_settings() -> TestEnv {
    let mut env = TestEnv::new();
    let params = create_mock_forwarder_config_params(&mut env);
    env.initialize_config(params);
    env
}

#[test]
fn admin_creates_and_updates_each_routes_account_and_creation_charges_its_fee() {
    let mut env = set_up_without_route_settings();
    let admin = env.upgrade_authority.insecure_clone();
    let test_routes = get_test_routes();
    for test_route in &test_routes {
        let instruction =
            build_initialize_route_settings_instruction(&admin, test_route.route, test_route.fee);
        env.send_transaction(&[instruction], &[&admin]).unwrap();
    }

    for (id, test_route) in (1..).zip(test_routes) {
        let address = get_route_settings_address(test_route.route);
        let stored = env.read_account::<RouteSettings>(&address);
        assert_eq!(stored.route, test_route.route);
        assert_eq!(
            stored.params,
            RouteParams {
                fee: test_route.fee
            }
        );

        let new_fee = test_route.fee + 1;
        let instruction =
            build_update_route_settings_instruction(&admin, test_route.route, new_fee);
        env.send_transaction(&[instruction], &[&admin]).unwrap();

        let payer = create_payer(&mut env, new_fee);
        let instruction = build_self_paid_create_question_instruction(
            &env,
            &payer,
            id,
            test_route.default_arguments,
        );
        env.send_transaction(&[instruction], &[&payer.keypair])
            .unwrap();
        assert_eq!(env.get_token_balance(&payer.token_account), 0);
    }
}

#[test]
fn only_the_admin_creates_or_updates_a_routes_account() {
    let mut env = set_up_without_route_settings();
    let impostor = env.create_funded_keypair();
    for test_route in get_test_routes() {
        let instruction =
            build_initialize_route_settings_instruction(&impostor, test_route.route, 0);
        let result = env.send_transaction(&[instruction], &[&impostor]);
        assert_refused(result, OpalError::NotAdmin, test_route.route);

        env.initialize_route_settings(test_route.route, test_route.fee);
        let instruction = build_update_route_settings_instruction(&impostor, test_route.route, 0);
        let result = env.send_transaction(&[instruction], &[&impostor]);
        assert_refused(result, OpalError::NotAdmin, test_route.route);
        let address = get_route_settings_address(test_route.route);
        let stored = env.read_account::<RouteSettings>(&address);
        assert_eq!(stored.params.fee, test_route.fee);
    }
}

#[test]
fn creation_is_refused_on_a_route_without_an_account() {
    let mut env = set_up_without_route_settings();
    let payer = create_payer(&mut env, 0);
    for test_route in get_test_routes() {
        let instruction = build_self_paid_create_question_instruction(
            &env,
            &payer,
            1,
            test_route.default_arguments,
        );
        let result = env.send_transaction(&[instruction], &[&payer.keypair]);
        assert_eq!(
            get_error_code(result),
            u32::from(ErrorCode::AccountNotInitialized),
            "{:?}",
            test_route.route
        );
    }
}

#[test]
fn creation_refuses_another_routes_account() {
    let mut env = set_up_with_fees(|_| 0);
    let payer = create_payer(&mut env, 0);
    let test_routes = get_test_routes();
    for (test_route, other_route) in test_routes.iter().zip(test_routes.iter().cycle().skip(1)) {
        let mut instruction = build_self_paid_create_question_instruction(
            &env,
            &payer,
            1,
            test_route.default_arguments.clone(),
        );
        let own_account = get_route_settings_address(test_route.route);
        instruction
            .accounts
            .iter_mut()
            .find(|account| account.pubkey == own_account)
            .unwrap()
            .pubkey = get_route_settings_address(other_route.route);

        let result = env.send_transaction(&[instruction], &[&payer.keypair]);
        assert_refused(result, OpalError::WrongRouteSettings, test_route.route);
    }
}

#[test]
fn a_routes_account_is_created_only_once() {
    let mut env = set_up_with_zero_fees();
    let admin = env.upgrade_authority.insecure_clone();
    for test_route in get_test_routes() {
        let instruction =
            build_initialize_route_settings_instruction(&admin, test_route.route, test_route.fee);
        assert!(
            env.send_transaction(&[instruction], &[&admin]).is_err(),
            "{:?}",
            test_route.route
        );
    }
}

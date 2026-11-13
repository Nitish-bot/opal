use anchor_lang::prelude::*;

pub mod constants;
pub mod errors;
pub mod events;
pub mod instructions;
pub mod settlement;
pub mod state;
pub mod utils;

pub use instructions::*;

declare_id!("8NCcxyAzKiAHxJ9DMnADtxShYutS9w81wHcXqgCavTBy");

#[program]
pub mod opal {

    use super::*;

    pub fn initialize_protocol_config(
        ctx: Context<InitializeProtocolConfig>,
        args: InitializeProtocolConfigArgs,
    ) -> Result<()> {
        instructions::initialize_protocol_config::handler(ctx, args)
    }

    pub fn create_assertion(
        ctx: Context<CreateAssertion>,
        args: CreateAssertionArgs,
    ) -> Result<()> {
        instructions::create_assertion::handler(ctx, args)
    }

    pub fn finalize_undisputed(ctx: Context<FinalizeUndisputed>) -> Result<()> {
        instructions::finalize_undisputed::handler(ctx)
    }

    pub fn dispute_assertion(ctx: Context<DisputeAssertion>) -> Result<()> {
        instructions::dispute_assertion::handler(ctx)
    }

    pub fn submit_llm_resolution(
        ctx: Context<SubmitLlmResolution>,
        args: SubmitLlmResolutionArgs,
    ) -> Result<()> {
        instructions::submit_llm_resolution::handler(ctx, args)
    }

    pub fn finalize_llm_resolution(ctx: Context<FinalizeLlmResolution>) -> Result<()> {
        instructions::finalize_llm_resolution::handler(ctx)
    }

    pub fn finalize_resolver_unavailable(ctx: Context<FinalizeResolverUnavailable>) -> Result<()> {
        instructions::finalize_resolver_unavailable::handler(ctx)
    }

    pub fn update_resolver(ctx: Context<UpdateResolver>, args: UpdateResolverArgs) -> Result<()> {
        instructions::update_resolver::handler(ctx, args)
    }

    pub fn propose_authority(
        ctx: Context<ProposeAuthority>,
        args: ProposeAuthorityArgs,
    ) -> Result<()> {
        instructions::propose_authority::handler(ctx, args)
    }

    pub fn accept_authority(ctx: Context<AcceptAuthority>) -> Result<()> {
        instructions::accept_authority::handler(ctx)
    }

    pub fn challenge_llm_resolution(ctx: Context<ChallengeLlmResolution>) -> Result<()> {
        instructions::challenge_llm_resolution::handler(ctx)
    }
}

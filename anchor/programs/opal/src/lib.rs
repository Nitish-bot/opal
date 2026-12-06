pub mod constants;
pub mod error;
pub mod instructions;
pub mod state;

use anchor_lang::prelude::*;

pub use constants::*;
pub use instructions::*;
pub use state::*;

declare_id!("9iMe8yvEiixTTcxpJaFWk5SALaPoXfeG2MtoVd4CWQji");

#[program]
pub mod opal {
    use super::*;

    pub fn initialize_config(ctx: Context<InitializeConfig>, settings: Config) -> Result<()> {
        ctx.accounts.config.set_inner(settings);
        Ok(())
    }

    pub fn update_config(ctx: Context<UpdateConfig>, settings: Config) -> Result<()> {
        ctx.accounts.config.set_inner(settings);
        Ok(())
    }
}

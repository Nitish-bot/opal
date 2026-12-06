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

    /// Creates the Config. Only the program's upgrade authority can call it.
    pub fn initialize_config(
        ctx: Context<InitializeConfig>,
        settings: ConfigSettings,
    ) -> Result<()> {
        instructions::initialize_config::handle_initialize_config(ctx, settings)
    }

    /// Replaces every Config setting. Only the Admin can call it.
    pub fn update_config(ctx: Context<UpdateConfig>, settings: ConfigSettings) -> Result<()> {
        instructions::update_config::handle_update_config(ctx, settings)
    }
}

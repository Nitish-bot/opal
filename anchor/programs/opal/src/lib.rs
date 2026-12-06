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

    pub fn initialize_config(
        context: Context<InitializeConfigAccountConstraints>,
        settings: ConfigSettings,
    ) -> Result<()> {
        instructions::admin::initialize_config::handle_initialize_config(context, settings)
    }

    pub fn update_config(
        context: Context<UpdateConfigAccountConstraints>,
        settings: ConfigSettings,
    ) -> Result<()> {
        instructions::admin::update_config::handle_update_config(context, settings)
    }
}

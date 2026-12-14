use {
    crate::{Route, ROUTE_SETTINGS_RESERVED_BYTES},
    anchor_lang::prelude::*,
};

/// A Route's account, at the PDA with seeds `route` and the Route's byte. The
/// Admin creates one for each Route, and creation on a Route is refused until
/// its account exists.
#[account]
#[derive(InitSpace)]
pub struct RouteSettings {
    pub route: Route,
    pub params: RouteParams,
    pub bump: u8,
    pub reserved: [u8; ROUTE_SETTINGS_RESERVED_BYTES],
}

/// The settings that apply to every Question on a Route.
#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, PartialEq, Debug)]
pub struct RouteParams {
    /// What creating a Question on the Route costs, in the Fee mint's minor
    /// units.
    pub fee: u64,
}

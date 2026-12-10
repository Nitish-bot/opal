//! Routes, and the Steps each is made of.

use {
    crate::{AttestConfig, PanelConfig, ReviewConfig},
    anchor_lang::prelude::*,
};

/// How a Question gets its Answer. The Integrator picks it by calling that
/// Route's creation instruction, and it never changes.
#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, Copy, PartialEq, Eq, Debug)]
pub enum Route {
    /// The Panel alone: its Answer is final as soon as it is posted.
    IndependentPanel,
    /// The Panel, then Review.
    ReviewedPanel,
    /// Attest alone: the Attester the Integrator names posts the Answer, final
    /// at once.
    TrustedAttester,
}

/// A Route with the configuration of each of its Steps, as each Step checked
/// it. Each variant lists the Steps of its Route.
// TODO(jewl-labs/opal#97): this stays out of the IDL because its variants
// carry data, which `cre generate-bindings solana` refuses:
// smartcontractkit/cre-cli#649. Once it doesn't, a Question can store this in
// place of its `route` and its optional Step configurations.
pub enum RouteConfig {
    IndependentPanel {
        panel: PanelConfig,
    },
    ReviewedPanel {
        panel: PanelConfig,
        review: ReviewConfig,
    },
    TrustedAttester {
        attest: AttestConfig,
    },
}

/// The configuration of each Step a Question's Route has, and `None` for each
/// Step it lacks.
pub struct StepConfigs {
    pub panel: Option<PanelConfig>,
    pub review: Option<ReviewConfig>,
    pub attest: Option<AttestConfig>,
}

impl RouteConfig {
    pub fn get_route(&self) -> Route {
        match self {
            RouteConfig::IndependentPanel { .. } => Route::IndependentPanel,
            RouteConfig::ReviewedPanel { .. } => Route::ReviewedPanel,
            RouteConfig::TrustedAttester { .. } => Route::TrustedAttester,
        }
    }

    pub fn into_step_configs(self) -> StepConfigs {
        match self {
            RouteConfig::IndependentPanel { panel } => StepConfigs {
                panel: Some(panel),
                review: None,
                attest: None,
            },
            RouteConfig::ReviewedPanel { panel, review } => StepConfigs {
                panel: Some(panel),
                review: Some(review),
                attest: None,
            },
            RouteConfig::TrustedAttester { attest } => StepConfigs {
                panel: None,
                review: None,
                attest: Some(attest),
            },
        }
    }
}

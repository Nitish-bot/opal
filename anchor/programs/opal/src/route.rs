//! Routes, and the Steps each is made of.

use {
    crate::{AttestConfig, Config, PanelConfig, ReviewConfig},
    anchor_lang::prelude::*,
};

/// How a Question gets its Answer, without the configuration of its Steps.
/// Its byte seeds the Route's account.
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

/// A Route with the configuration of each of its Steps. The Integrator passes
/// it to `create_question`, and the Question stores it as passed. Its variants
/// keep `Route`'s order, so its first byte is the Route's byte.
#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, PartialEq, Debug)]
pub enum RouteConfig {
    IndependentPanel {
        /// `None` for Opal's defaults.
        panel: Option<PanelConfig>,
    },
    ReviewedPanel {
        /// `None` for Opal's defaults.
        panel: Option<PanelConfig>,
        review: ReviewConfig,
    },
    TrustedAttester {
        attest: AttestConfig,
    },
}

impl RouteConfig {
    /// The Route configuration a Question stores, filling Opal's defaults when
    /// a Panel configuration is omitted and checking every Step configuration.
    pub fn new_checked(route: RouteConfig, config: &Config) -> Result<Self> {
        let resolve_panel = |panel: Option<PanelConfig>| -> Result<Option<PanelConfig>> {
            Ok(Some(match panel {
                Some(panel_config) => PanelConfig::new_checked(panel_config, config)?,
                None => PanelConfig::from_defaults(config)?,
            }))
        };
        Ok(match route {
            RouteConfig::IndependentPanel { panel } => RouteConfig::IndependentPanel {
                panel: resolve_panel(panel)?,
            },
            RouteConfig::ReviewedPanel { panel, review } => RouteConfig::ReviewedPanel {
                panel: resolve_panel(panel)?,
                review: ReviewConfig::new_checked(review)?,
            },
            RouteConfig::TrustedAttester { attest } => RouteConfig::TrustedAttester { attest },
        })
    }

    pub fn get_route(&self) -> Route {
        match self {
            RouteConfig::IndependentPanel { .. } => Route::IndependentPanel,
            RouteConfig::ReviewedPanel { .. } => Route::ReviewedPanel,
            RouteConfig::TrustedAttester { .. } => Route::TrustedAttester,
        }
    }

    pub fn has_panel_step(&self) -> bool {
        match self {
            RouteConfig::IndependentPanel { .. } | RouteConfig::ReviewedPanel { .. } => true,
            RouteConfig::TrustedAttester { .. } => false,
        }
    }

    /// The stored Panel configuration if the Route has a Panel Step.
    pub fn get_panel_config(&self) -> Option<PanelConfig> {
        match self {
            RouteConfig::IndependentPanel { panel } | RouteConfig::ReviewedPanel { panel, .. } => {
                *panel
            }
            RouteConfig::TrustedAttester { .. } => None,
        }
    }

    /// The Review configuration if the Route has a Review Step.
    pub fn get_review_config(&self) -> Option<&ReviewConfig> {
        match self {
            RouteConfig::ReviewedPanel { review, .. } => Some(review),
            RouteConfig::IndependentPanel { .. } | RouteConfig::TrustedAttester { .. } => None,
        }
    }

    /// The Attest configuration if the Route has an Attest Step.
    pub fn get_attest_config(&self) -> Option<&AttestConfig> {
        match self {
            RouteConfig::TrustedAttester { attest } => Some(attest),
            RouteConfig::IndependentPanel { .. } | RouteConfig::ReviewedPanel { .. } => None,
        }
    }
}

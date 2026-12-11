//! Routes, and the Steps each is made of.

use {
    crate::{AttestConfig, PanelConfig, ReviewConfig},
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
    /// The Route configuration a Question stores, if each Step configuration
    /// given is in range.
    pub fn new_checked(route: RouteConfig) -> Result<Self> {
        Ok(match route {
            RouteConfig::IndependentPanel { panel } => RouteConfig::IndependentPanel {
                panel: panel.map(PanelConfig::new_checked).transpose()?,
            },
            RouteConfig::ReviewedPanel { panel, review } => RouteConfig::ReviewedPanel {
                panel: panel.map(PanelConfig::new_checked).transpose()?,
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

    /// The Panel configuration if the Route has a Panel Step: the one given,
    /// or Opal's defaults if none was.
    pub fn get_panel_config(&self) -> Option<PanelConfig> {
        match self {
            RouteConfig::IndependentPanel { panel } | RouteConfig::ReviewedPanel { panel, .. } => {
                Some(panel.clone().unwrap_or_default())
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

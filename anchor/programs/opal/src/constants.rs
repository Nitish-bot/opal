use anchor_lang::prelude::*;

#[constant]
pub const CONFIG_SEED: &[u8] = b"config";

/// The first seed of the forwarder's authority for Opal, a PDA of Chainlink's
/// forwarder program.
#[constant]
pub const FORWARDER_AUTHORITY_SEED: &[u8] = b"forwarder";

/// Length of the workflow owner in a CRE report's metadata.
pub const WORKFLOW_OWNER_LENGTH: usize = 20;

/// Length of the workflow name in a CRE report's metadata: the first 10 hex
/// characters of the SHA-256 of the name, as ASCII.
pub const WORKFLOW_NAME_LENGTH: usize = 10;

#[constant]
pub const QUESTION_SEED: &[u8] = b"question";

/// The first seed of a Route's account. The second is the Route's byte.
#[constant]
pub const ROUTE_SEED: &[u8] = b"route";

pub const DEFAULT_DEADLINE_AFTER_ASK_TIME: i64 = 7 * SECONDS_PER_DAY as i64;

#[constant]
pub const MIN_OUTCOME_COUNT: u8 = 2;

#[constant]
pub const MAX_OUTCOME_COUNT: u8 = 32;

/// Byte length of the shortest Specification file.
#[constant]
pub const MIN_SPECIFICATION_LENGTH: u32 = 1;

/// Byte length of the longest Specification file. Keeps the rendered question
/// well under Parallel Decisions' and Exa Decisions' 5,000-character limits
/// after adding the guard prompt and formatting.
#[constant]
pub const MAX_SPECIFICATION_LENGTH: u32 = 3_200;

/// Number of Panel member slots stored in the Config.
#[constant]
pub const PANEL_MEMBER_SLOTS: u8 = 32;

/// Byte length of a Panel member's slug name in the Config.
#[constant]
pub const PANEL_MEMBER_NAME_LENGTH: u8 = 32;

/// Maximum number of Panel members a Question can select.
#[constant]
pub const MAX_PANEL_MEMBERS: u8 = 5;

pub(crate) const MAX_BASIS_POINTS: u16 = 10_000;

pub(crate) const CONFIG_RESERVED_BYTES: usize = 64;

pub(crate) const ROUTE_SETTINGS_RESERVED_BYTES: usize = 64;

/// The fewest seconds from the Ask time to the Deadline.
#[constant]
pub const MIN_DEADLINE_AFTER_ASK_TIME: i64 = 1;

/// The most seconds from the Ask time to the Deadline.
#[constant]
pub const MAX_DEADLINE_AFTER_ASK_TIME: i64 = 100 * SECONDS_PER_YEAR as i64;

pub(crate) const SECONDS_PER_MINUTE: u64 = 60;

pub(crate) const SECONDS_PER_HOUR: u64 = 60 * SECONDS_PER_MINUTE;

pub(crate) const SECONDS_PER_DAY: u64 = 24 * SECONDS_PER_HOUR;

const SECONDS_PER_YEAR: u64 = 365 * SECONDS_PER_DAY;

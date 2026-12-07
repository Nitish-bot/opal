use anchor_lang::prelude::*;

#[constant]
pub const CONFIG_SEED: &[u8] = b"config";

/// The first seed of the forwarder's authority for Opal, a PDA of Chainlink's
/// forwarder program.
pub const FORWARDER_AUTHORITY_SEED: &[u8] = b"forwarder";

/// Length of the workflow owner in a CRE report's metadata.
pub const WORKFLOW_OWNER_LENGTH: usize = 20;

/// Length of the workflow name in a CRE report's metadata: the first 10 hex
/// characters of the SHA-256 of the name, as ASCII.
pub const WORKFLOW_NAME_LENGTH: usize = 10;

/// Counted Attempts a Question gets before its Answer is Void.
#[constant]
pub const MAX_COUNTED_ATTEMPTS: u8 = 3;

/// Seconds an Attempt request stays open without a report. After that, anyone
/// can renew it with a new request number.
#[constant]
pub const REQUEST_LIFETIME: i64 = 15 * 60;

#[constant]
pub const QUESTION_SEED: &[u8] = b"question";

pub const DEFAULT_DEADLINE_AFTER_ASK_TIME: i64 = 7 * SECONDS_PER_DAY;

pub const DEFAULT_ATTEMPT_INTERVAL: u64 = 12 * SECONDS_PER_HOUR;

pub const DEFAULT_MINIMUM_CONFIDENCE: u8 = 67;

const SECONDS_PER_HOUR: u64 = 60 * 60;

const SECONDS_PER_DAY: i64 = 24 * 60 * 60;

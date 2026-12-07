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
pub const REQUEST_LIFETIME: i64 = 15 * SECONDS_PER_MINUTE as i64;

#[constant]
pub const QUESTION_SEED: &[u8] = b"question";

pub const DEFAULT_DEADLINE_AFTER_ASK_TIME: i64 = 7 * SECONDS_PER_DAY;

pub const DEFAULT_ATTEMPT_INTERVAL: u64 = 12 * SECONDS_PER_HOUR;

pub const DEFAULT_MINIMUM_CONFIDENCE: u8 = 67;

pub const OUTCOME_COUNT_RANGE: std::ops::RangeInclusive<u8> = 2..=32;

/// Byte lengths of a Specification file.
pub const SPECIFICATION_LENGTH_RANGE: std::ops::RangeInclusive<u32> = 1..=16_384;

/// Whole percents.
pub const MINIMUM_CONFIDENCE_RANGE: std::ops::RangeInclusive<u8> = 51..=100;

pub const MINIMUM_ATTEMPT_INTERVAL: u64 = 15 * SECONDS_PER_MINUTE;

const SECONDS_PER_MINUTE: u64 = 60;

const SECONDS_PER_HOUR: u64 = 60 * SECONDS_PER_MINUTE;

const SECONDS_PER_DAY: i64 = 24 * SECONDS_PER_HOUR as i64;

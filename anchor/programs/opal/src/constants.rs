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

/// The Answer a Void Question stores in place of an Outcome index. A Question
/// has at most 32 Outcomes, so no index reaches it.
#[constant]
pub const VOID_ANSWER: u8 = 255;

/// Counted Attempts a Question gets before its Answer is Void.
#[constant]
pub const MAX_COUNTED_ATTEMPTS: u8 = 3;

/// Seconds an Attempt request stays open without a report. After that, anyone
/// can renew it with a new request number.
#[constant]
pub const REQUEST_LIFETIME: i64 = 15 * SECONDS_PER_MINUTE as i64;

#[constant]
pub const QUESTION_SEED: &[u8] = b"question";

pub const DEFAULT_DEADLINE_AFTER_ASK_TIME: i64 = 7 * SECONDS_PER_DAY as i64;

/// The Attempt interval of a Question created without Panel configuration.
#[constant]
pub const DEFAULT_ATTEMPT_INTERVAL: u64 = 12 * SECONDS_PER_HOUR;

/// The minimum confidence of a Question created without Panel configuration.
#[constant]
pub const DEFAULT_MINIMUM_CONFIDENCE: u8 = 67;

pub const OUTCOME_COUNT_RANGE: std::ops::RangeInclusive<u8> = 2..=32;

/// Byte lengths of a Specification file. The workflow puts the file's text in
/// one Parallel Decisions question, which Parallel's docs cap at 5,000 characters
/// (https://docs.parallel.ai/decisions/question-types).
pub const SPECIFICATION_LENGTH_RANGE: std::ops::RangeInclusive<u32> = 1..=5_000;

/// Whole percents.
pub const MINIMUM_CONFIDENCE_RANGE: std::ops::RangeInclusive<u8> = 51..=100;

/// Seconds between counted Attempts.
pub const ATTEMPT_INTERVAL_RANGE: std::ops::RangeInclusive<u64> =
    15 * SECONDS_PER_MINUTE..=10 * SECONDS_PER_DAY;

/// Seconds a Reviewer has to act once an Answer is posted.
pub const REVIEW_WINDOW_RANGE: std::ops::RangeInclusive<u64> = 1..=10 * SECONDS_PER_DAY;

/// Seconds from the Ask time to the Deadline.
pub const DEADLINE_AFTER_ASK_TIME_RANGE: std::ops::RangeInclusive<i64> =
    1..=100 * SECONDS_PER_YEAR as i64;

const SECONDS_PER_MINUTE: u64 = 60;

const SECONDS_PER_HOUR: u64 = 60 * SECONDS_PER_MINUTE;

const SECONDS_PER_DAY: u64 = 24 * SECONDS_PER_HOUR;

const SECONDS_PER_YEAR: u64 = 365 * SECONDS_PER_DAY;

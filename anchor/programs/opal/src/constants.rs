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
/// has at most `MAX_OUTCOME_COUNT` Outcomes, so no index reaches it.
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

/// Byte length of the longest Specification file. The workflow puts the file's
/// text in one Parallel Decisions question, which Parallel's docs cap at 5,000
/// characters (https://docs.parallel.ai/decisions/question-types).
#[constant]
pub const MAX_SPECIFICATION_LENGTH: u32 = 5_000;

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

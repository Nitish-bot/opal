use {crate::error::OpalError, anchor_lang::prelude::*};

/// The time `seconds` after `timestamp`. A duration is a `u64` and a
/// timestamp an `i64`, so either step can overflow.
pub fn add_seconds(timestamp: i64, seconds: u64) -> Result<i64> {
    let seconds = i64::try_from(seconds).map_err(|_| OpalError::Overflow)?;
    let later = timestamp.checked_add(seconds).ok_or(OpalError::Overflow)?;
    Ok(later)
}

use crate::{
    constants::{
        BPS_DENOMINATOR, MAX_STATEMENT_LEN, MIN_STATEMENT_LEN, OUTCOME_NONE, OUTCOME_UNRESOLVABLE,
        STATEMENT_MAX_BYTE, STATEMENT_MIN_BYTE, TIMESTAMP_NONE,
    },
    errors::OpalError,
};
use anchor_lang::prelude::*;

pub fn validate_outcome_code(outcome_code: u8) -> Result<u8> {
    require!(
        outcome_code <= OUTCOME_UNRESOLVABLE,
        OpalError::InvalidOutcomeCode
    );
    Ok(outcome_code)
}

/// A statement is 1 to 280 bytes of printable ASCII, so byte count equals character count.
pub fn validate_statement(bytes: &[u8]) -> Result<()> {
    require!(bytes.len() >= MIN_STATEMENT_LEN, OpalError::StatementEmpty);
    require!(
        bytes.len() <= MAX_STATEMENT_LEN,
        OpalError::StatementTooLong
    );
    require!(
        bytes
            .iter()
            .all(|b| (STATEMENT_MIN_BYTE..=STATEMENT_MAX_BYTE).contains(b)),
        OpalError::InvalidStatementCharacter
    );
    Ok(())
}

pub fn checked_bps(amount: u64, bps: u16) -> Result<u64> {
    let result = (amount as u128)
        .checked_mul(bps as u128)
        .ok_or(OpalError::MathOverflow)?
        .checked_div(BPS_DENOMINATOR as u128)
        .ok_or(OpalError::MathOverflow)?;

    u64::try_from(result).map_err(|_| error!(OpalError::MathOverflow))
}

pub fn checked_add_i64(lhs: i64, rhs: i64) -> Result<i64> {
    lhs.checked_add(rhs)
        .ok_or_else(|| error!(OpalError::MathOverflow))
}

pub fn is_pubkey_default(pk: &Pubkey) -> bool {
    *pk == Pubkey::default()
}

pub fn is_timestamp_set(ts: i64) -> bool {
    ts != TIMESTAMP_NONE
}

pub fn is_outcome_set(outcome: u8) -> bool {
    outcome != OUTCOME_NONE
}

#[cfg(test)]
mod tests {
    use super::*;

    fn code(e: Error) -> u32 {
        match e {
            Error::AnchorError(e) => e.error_code_number,
            other => panic!("unexpected error: {other:?}"),
        }
    }

    #[test]
    fn validates_statements() {
        let max = "a".repeat(MAX_STATEMENT_LEN);
        let too_long = "a".repeat(MAX_STATEMENT_LEN + 1);
        let cases: [(&[u8], Option<OpalError>); 7] = [
            (b"", Some(OpalError::StatementEmpty)),
            (max.as_bytes(), None),
            (too_long.as_bytes(), Some(OpalError::StatementTooLong)),
            (
                b"unit\x1Fseparator",
                Some(OpalError::InvalidStatementCharacter),
            ),
            (
                b"delete\x7Fbyte",
                Some(OpalError::InvalidStatementCharacter),
            ),
            (
                "caf\u{e9}".as_bytes(),
                Some(OpalError::InvalidStatementCharacter),
            ),
            (b"Bitcoin closes above $100,000 on 2026-12-31 (UTC).", None),
        ];

        for (bytes, expected) in cases {
            let got = validate_statement(bytes).map_err(code);
            assert_eq!(
                got,
                expected.map_or(Ok(()), |e| Err(u32::from(e))),
                "{bytes:?}"
            );
        }
    }
}

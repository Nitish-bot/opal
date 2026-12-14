use {
    crate::{
        error::OpalError, CONFIG_RESERVED_BYTES, MAX_PANEL_MEMBERS, PANEL_MEMBER_NAME_LENGTH,
        PANEL_MEMBER_SLOTS, WORKFLOW_NAME_LENGTH, WORKFLOW_OWNER_LENGTH,
    },
    anchor_lang::prelude::*,
};

#[derive(
    AnchorSerialize, AnchorDeserialize, InitSpace, Clone, Copy, Default, PartialEq, Eq, Debug,
)]
pub struct PanelMember {
    /// Non-empty ASCII slug (`a-z`, `0-9`, `-`), right-padded with zero bytes.
    /// An all-zero name marks an unused slot.
    pub name: [u8; PANEL_MEMBER_NAME_LENGTH as usize],
    pub open: bool,
}

impl PanelMember {
    pub fn is_used(&self) -> bool {
        self.name != [0; PANEL_MEMBER_NAME_LENGTH as usize]
    }

    pub fn validate_name(name: &[u8; PANEL_MEMBER_NAME_LENGTH as usize]) -> Result<()> {
        require!(name[0] != 0, OpalError::InvalidPanelMemberName);
        let mut saw_zero = false;
        for &byte in name {
            if byte == 0 {
                saw_zero = true;
            } else {
                require!(!saw_zero, OpalError::InvalidPanelMemberName);
                require!(
                    matches!(byte, b'a'..=b'z' | b'0'..=b'9' | b'-'),
                    OpalError::InvalidPanelMemberName
                );
            }
        }
        Ok(())
    }
}

#[account]
#[derive(InitSpace)]
pub struct Config {
    pub params: ConfigParams,
    pub panel_members: [PanelMember; PANEL_MEMBER_SLOTS as usize],
    pub default_panel_members: u32,
    pub bump: u8,
    pub reserved: [u8; CONFIG_RESERVED_BYTES],
}

impl Config {
    /// Returns whether `slot` (`0..PANEL_MEMBER_SLOTS`) is set in `mask`.
    pub fn is_slot_selected(mask: u32, slot: u8) -> bool {
        (mask & (1u32 << slot)) != 0
    }

    /// Validates a Panel member bitmask (1 to `MAX_PANEL_MEMBERS`, every bit
    /// pointing to a used and open slot) and returns how many members it selects.
    pub fn validate_panel_members(&self, mask: u32) -> Result<u8> {
        let count = mask.count_ones() as u8;
        require!(
            (1..=MAX_PANEL_MEMBERS).contains(&count),
            OpalError::InvalidPanelMembers
        );
        for slot in 0..PANEL_MEMBER_SLOTS {
            if Self::is_slot_selected(mask, slot) {
                let member = &self.panel_members[slot as usize];
                require!(
                    member.is_used() && member.open,
                    OpalError::InvalidPanelMembers
                );
            }
        }
        Ok(count)
    }
}

#[derive(AnchorSerialize, AnchorDeserialize, InitSpace, Clone, PartialEq, Debug)]
pub struct ConfigParams {
    pub admin: Pubkey,
    /// The mint of every Route's Fee.
    pub fee_mint: Pubkey,
    /// Token account of `fee_mint` that receives Fees.
    pub treasury: Pubkey,
    pub forwarder_program: Pubkey,
    pub forwarder_state: Pubkey,
    pub workflow_owner: [u8; WORKFLOW_OWNER_LENGTH],
    pub workflow_name: [u8; WORKFLOW_NAME_LENGTH],
}

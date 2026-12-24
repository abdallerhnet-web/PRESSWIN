//! PRESSWIN core contract: interface skeleton only.
//!
//! Every entry point returns `Error::NotImplemented`. Nothing is stored and no
//! funds can move. Do not deploy this to hold value.
//! Design and security requirements: docs/SMART_CONTRACT.md.
#![no_std]

mod types;

use soroban_sdk::{contract, contractimpl, Address, Bytes, BytesN, Env};
pub use types::{Campaign, CampaignConfig, CampaignStatus, Error, Winner};

#[contract]
pub struct PresswinCore;

#[contractimpl]
impl PresswinCore {
    /// Planned: organizer authorizes; validates amounts and deadline order; rejects reused ids.
    pub fn create_campaign(
        _env: Env,
        _id: BytesN<32>,
        _config: CampaignConfig,
    ) -> Result<(), Error> {
        Err(Error::NotImplemented)
    }

    /// Planned: organizer authorizes; moves exactly `prize_amount` into contract escrow, once.
    pub fn fund_prize(_env: Env, _id: BytesN<32>) -> Result<(), Error> {
        Err(Error::NotImplemented)
    }

    /// Planned: only after `closes_at`; records the snapshot and a future randomness round, once.
    pub fn freeze_entries(
        _env: Env,
        _id: BytesN<32>,
        _snapshot_hash: BytesN<32>,
        _entry_count: u32,
        _randomness_round: u64,
    ) -> Result<(), Error> {
        Err(Error::NotImplemented)
    }

    /// Planned: verifies the beacon signature on-chain for the committed round
    /// and derives winners. Callers never supply winners.
    pub fn finalize_draw(
        _env: Env,
        _id: BytesN<32>,
        _randomness_signature: Bytes,
    ) -> Result<(), Error> {
        Err(Error::NotImplemented)
    }

    /// Planned: binds the winning entry to `recipient` with authorization, pays once.
    pub fn claim_prize(
        _env: Env,
        _id: BytesN<32>,
        _position: u32,
        _recipient: Address,
    ) -> Result<(), Error> {
        Err(Error::NotImplemented)
    }

    /// Planned: returns escrow to the organizer only under documented conditions.
    pub fn refund_prize(_env: Env, _id: BytesN<32>) -> Result<(), Error> {
        Err(Error::NotImplemented)
    }

    pub fn get_campaign(_env: Env, _id: BytesN<32>) -> Result<Campaign, Error> {
        Err(Error::NotImplemented)
    }

    pub fn get_winner(_env: Env, _id: BytesN<32>, _position: u32) -> Result<Winner, Error> {
        Err(Error::NotImplemented)
    }
}

#[cfg(test)]
mod test;

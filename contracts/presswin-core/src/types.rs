use soroban_sdk::{contracterror, contracttype, Address, BytesN};

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum CampaignStatus {
    Created,
    Funded,
    Frozen,
    Finalized,
    Refunded,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct CampaignConfig {
    pub organizer: Address,
    /// Stellar Asset Contract (or token contract) that holds the prize.
    pub token: Address,
    pub prize_amount: i128,
    pub winner_count: u32,
    /// Ledger timestamps, in seconds.
    pub closes_at: u64,
    pub draw_deadline: u64,
    pub claim_deadline: u64,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Campaign {
    pub config: CampaignConfig,
    pub status: CampaignStatus,
    pub snapshot_hash: Option<BytesN<32>>,
    pub entry_count: u32,
    pub randomness_round: Option<u64>,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Winner {
    /// Index into the frozen, ordered entry list.
    pub entry_index: u32,
    pub claimed_by: Option<Address>,
}

#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    NotImplemented = 1,
}

use soroban_sdk::{contracterror, contracttype, Address, BytesN};

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum CampaignStatus {
    /// Prize is locked; entries are open or waiting to be frozen.
    Funded,
    /// Entry list and drand round are committed.
    Frozen,
    /// Winner is drawn; the prize waits to be claimed.
    Finalized,
    Claimed,
    Refunded,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Campaign {
    /// Opaque organizer id, for the limit on prizes held at once.
    pub organizer: BytesN<32>,
    pub amount: i128,
    /// SHA-256 of the published campaign rules, committed before entries open.
    pub rules_hash: BytesN<32>,
    /// Ledger timestamps, in seconds.
    pub closes_at: u64,
    pub draw_deadline: u64,
    pub claim_deadline: u64,
    pub status: CampaignStatus,
    pub snapshot_hash: Option<BytesN<32>>,
    pub entry_count: u32,
    pub round: u64,
    /// drand signature for `round`, kept so anyone can recheck the draw.
    pub signature: Option<BytesN<96>>,
    /// Index into the frozen, sorted entry list.
    pub winner_index: Option<u32>,
    pub claimed_by: Option<Address>,
}

#[contracterror]
#[derive(Clone, Copy, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum Error {
    AlreadyExists = 1,
    NotFound = 2,
    BadAmount = 3,
    BadDeadline = 4,
    BadState = 5,
    TooEarly = 6,
    TooLate = 7,
    NoEntries = 8,
    BadRound = 9,
    BadSignature = 10,
    /// The organizer already has three prizes held by the contract.
    TooManyActive = 11,
}

//! PRESSWIN core contract (testnet): locks one prize per campaign, freezes the
//! entry list, draws a winner from drand and pays it once.
//! Design and trust limits: docs/SMART_CONTRACT.md.
#![no_std]

mod draw;
mod types;

use soroban_sdk::{contract, contractimpl, contracttype, token, Address, BytesN, Env};
pub use types::{Campaign, CampaignStatus, Error};

const DAY: u64 = 86_400;
/// Testnet demonstration only: every campaign holds exactly 10 XLM (7 decimals).
const DEMO_PRIZE: i128 = 100_000_000;
/// Longest time entries may stay open.
const MAX_OPEN: u64 = 90 * DAY;
const DRAW_WINDOW: u64 = 7 * DAY;
const CLAIM_WINDOW: u64 = 7 * DAY;
/// A frozen campaign that nobody could draw for this long after its drand round
/// (for example, the beacon stopped) can be refunded.
const RECOVERY_WINDOW: u64 = 30 * DAY;
/// A round must be at least this far ahead when entries are frozen.
const MIN_LEAD: u64 = 60;
/// Storage lifetime in ledgers (about 5 seconds each).
const TTL_THRESHOLD: u32 = 1_000_000;
const TTL_EXTEND: u32 = 2_000_000;

#[contracttype]
#[derive(Clone)]
enum Key {
    Config,
    Campaign(BytesN<32>),
}

#[contracttype]
#[derive(Clone)]
pub struct Config {
    pub operator: Address,
    /// Receives every refund. Keep its key apart from the operator's.
    pub recovery: Address,
    pub token: Address,
    pub drand_key: BytesN<192>,
    pub drand_genesis: u64,
    pub drand_period: u64,
}

#[contract]
pub struct PresswinCore;

#[contractimpl]
impl PresswinCore {
    /// Fixed at deployment: there is no setter, admin withdrawal or upgrade.
    pub fn __constructor(
        env: Env,
        operator: Address,
        recovery: Address,
        token: Address,
        drand_key: BytesN<192>,
        drand_genesis: u64,
        drand_period: u64,
    ) {
        let config = Config {
            operator,
            recovery,
            token,
            drand_key,
            drand_genesis,
            drand_period,
        };
        env.storage().instance().set(&Key::Config, &config);
    }

    /// Creates a campaign and moves its whole prize into the contract in one
    /// step, so a campaign can never exist without its funds.
    pub fn create_and_fund(
        env: Env,
        id: BytesN<32>,
        amount: i128,
        closes_at: u64,
        rules_hash: BytesN<32>,
    ) -> Result<(), Error> {
        let config = config(&env);
        config.operator.require_auth();
        if env.storage().persistent().has(&Key::Campaign(id.clone())) {
            return Err(Error::AlreadyExists);
        }
        if amount != DEMO_PRIZE {
            return Err(Error::BadAmount);
        }
        let now = env.ledger().timestamp();
        if closes_at <= now || closes_at > now + MAX_OPEN {
            return Err(Error::BadDeadline);
        }
        let campaign = Campaign {
            amount,
            rules_hash,
            closes_at,
            draw_deadline: closes_at + DRAW_WINDOW,
            claim_deadline: 0,
            status: CampaignStatus::Funded,
            snapshot_hash: None,
            entry_count: 0,
            round: 0,
            signature: None,
            winner_index: None,
            claimed_by: None,
        };
        save(&env, &id, &campaign);
        token::Client::new(&env, &config.token).transfer(
            &config.operator,
            &env.current_contract_address(),
            &amount,
        );
        Ok(())
    }

    /// Commits the entry list and a drand round that does not exist yet. Once only.
    pub fn freeze(
        env: Env,
        id: BytesN<32>,
        snapshot_hash: BytesN<32>,
        entry_count: u32,
        round: u64,
    ) -> Result<(), Error> {
        let config = config(&env);
        config.operator.require_auth();
        let mut campaign = load(&env, &id)?;
        if campaign.status != CampaignStatus::Funded {
            return Err(Error::BadState);
        }
        let now = env.ledger().timestamp();
        if now < campaign.closes_at {
            return Err(Error::TooEarly);
        }
        if now > campaign.draw_deadline {
            return Err(Error::TooLate);
        }
        if entry_count == 0 {
            return Err(Error::NoEntries);
        }
        let published = round
            .checked_sub(1)
            .and_then(|r| r.checked_mul(config.drand_period))
            .and_then(|t| t.checked_add(config.drand_genesis))
            .ok_or(Error::BadRound)?;
        if published < now + MIN_LEAD || published > now + DAY {
            return Err(Error::BadRound);
        }
        campaign.status = CampaignStatus::Frozen;
        campaign.snapshot_hash = Some(snapshot_hash);
        campaign.entry_count = entry_count;
        campaign.round = round;
        save(&env, &id, &campaign);
        Ok(())
    }

    /// Anyone may call this: the signature is checked on-chain and it alone
    /// decides the winner.
    pub fn finalize(env: Env, id: BytesN<32>, signature: BytesN<96>) -> Result<u32, Error> {
        let config = config(&env);
        let mut campaign = load(&env, &id)?;
        let snapshot_hash = match (campaign.status, campaign.snapshot_hash.clone()) {
            (CampaignStatus::Frozen, Some(hash)) => hash,
            _ => return Err(Error::BadState),
        };
        if !draw::verify(&env, &config.drand_key, campaign.round, &signature) {
            return Err(Error::BadSignature);
        }
        let winner = draw::winner_index(&env, &id, &snapshot_hash, &signature, campaign.entry_count);
        campaign.status = CampaignStatus::Finalized;
        campaign.claim_deadline = env.ledger().timestamp() + CLAIM_WINDOW;
        campaign.signature = Some(signature);
        campaign.winner_index = Some(winner);
        save(&env, &id, &campaign);
        Ok(winner)
    }

    /// The recipient signs, proving they control the wallet. The operator also
    /// signs, confirming that wallet belongs to the winning account.
    pub fn claim(env: Env, id: BytesN<32>, recipient: Address) -> Result<(), Error> {
        let config = config(&env);
        config.operator.require_auth();
        recipient.require_auth();
        let mut campaign = load(&env, &id)?;
        if campaign.status != CampaignStatus::Finalized {
            return Err(Error::BadState);
        }
        if env.ledger().timestamp() > campaign.claim_deadline {
            return Err(Error::TooLate);
        }
        campaign.status = CampaignStatus::Claimed;
        campaign.claimed_by = Some(recipient.clone());
        save(&env, &id, &campaign);
        token::Client::new(&env, &config.token).transfer(
            &env.current_contract_address(),
            &recipient,
            &campaign.amount,
        );
        Ok(())
    }

    /// Anyone may call this once a deadline has passed. The prize can only go to
    /// the recovery address, so no key is needed to unlock it. Allowed when the
    /// campaign was never frozen, was frozen but could not be drawn, or the
    /// winner did not claim.
    pub fn refund(env: Env, id: BytesN<32>) -> Result<(), Error> {
        let config = config(&env);
        let mut campaign = load(&env, &id)?;
        let deadline = match campaign.status {
            CampaignStatus::Funded => campaign.draw_deadline,
            CampaignStatus::Frozen => {
                config.drand_genesis
                    + (campaign.round - 1) * config.drand_period
                    + RECOVERY_WINDOW
            }
            CampaignStatus::Finalized => campaign.claim_deadline,
            _ => return Err(Error::BadState),
        };
        if env.ledger().timestamp() <= deadline {
            return Err(Error::TooEarly);
        }
        campaign.status = CampaignStatus::Refunded;
        save(&env, &id, &campaign);
        token::Client::new(&env, &config.token).transfer(
            &env.current_contract_address(),
            &config.recovery,
            &campaign.amount,
        );
        Ok(())
    }

    pub fn get(env: Env, id: BytesN<32>) -> Result<Campaign, Error> {
        load(&env, &id)
    }

    pub fn config(env: Env) -> Config {
        config(&env)
    }
}

fn config(env: &Env) -> Config {
    // Written by the constructor, so it always exists.
    env.storage().instance().get(&Key::Config).unwrap()
}

fn load(env: &Env, id: &BytesN<32>) -> Result<Campaign, Error> {
    env.storage()
        .persistent()
        .get(&Key::Campaign(id.clone()))
        .ok_or(Error::NotFound)
}

fn save(env: &Env, id: &BytesN<32>, campaign: &Campaign) {
    let key = Key::Campaign(id.clone());
    env.storage().persistent().set(&key, campaign);
    env.storage()
        .persistent()
        .extend_ttl(&key, TTL_THRESHOLD, TTL_EXTEND);
    env.storage()
        .instance()
        .extend_ttl(TTL_THRESHOLD, TTL_EXTEND);
}

#[cfg(test)]
mod test;

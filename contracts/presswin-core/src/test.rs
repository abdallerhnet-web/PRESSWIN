//! drand values are real quicknet data (chain 52db9ba7...e971).
use super::{draw::hex, CampaignStatus, Error, PresswinCore, PresswinCoreClient};
use soroban_sdk::{
    testutils::{Address as _, Ledger, MockAuth, MockAuthInvoke},
    token::{StellarAssetClient, TokenClient},
    Address, BytesN, Env, IntoVal,
};

const GENESIS: u64 = 1_692_803_367;
const PERIOD: u64 = 3;
/// Published at 1692806364.
const ROUND: u64 = 1000;
/// Published at 1692806364 + 3, so it can be committed at the same time.
const ROUND_LATER: u64 = 1001;
const CLOSES: u64 = 1_692_806_000;
const NOW: u64 = 1_692_805_000;
const DAY: u64 = 86_400;
const PRIZE: i128 = 100_000_000;

const KEY: [u8; 192] = hex(b"03cf0f2896adee7eb8b5f01fcad3912212c437e0073e911fb90022d3e760183c8c4b450b6a0a6c3ac6a5776a2d1064510d1fec758c921cc22b0e17e63aaf4bcb5ed66304de9cf809bd274ca73bab4af5a6e9c76a4bc09e76eae8991ef5ece45a01a714f2edb74119a2f2b0d5a7c75ba902d163700a61bc224ededd8e63aef7be1aaf8e93d7a9718b047ccddb3eb5d68b0e5db2b6bfbb01c867749cadffca88b36c24f3012ba09fc4d3022c5c37dce0f977d3adb5d183c7477c442b1f04515273");
const SIG_1000: [u8; 96] = hex(b"144679b9a59af2ec876b1a6b1ad52ea9b1615fc3982b19576350f93447cb1125e342b73a8dd2bacbe47e4b6b63ed5e3911f92e4521ef54f047b64b85fa98db2d46f0f44add1f60b93f8a0dbddd63b34f238657c2d93aed18b90bddd60a01b6d2");
const SIG_1001: [u8; 96] = hex(b"133bf3667cbd5a82de3a24b4e0e9fe5513cc1a0e840368c6e31f5fcfa79bea03f73896b25883abf2853d10337fb8fa4115725954c8f0c9afc82902f9f39d202a4fbe48d7cd5ed3ab26c458f6773b385639e980a4fe3073672572fa77fbdbded0");

struct Setup<'a> {
    env: Env,
    operator: Address,
    recovery: Address,
    token: TokenClient<'a>,
    client: PresswinCoreClient<'a>,
}

impl Setup<'_> {
    fn id(&self) -> BytesN<32> {
        BytesN::from_array(&self.env, &[1; 32])
    }
    fn hash(&self) -> BytesN<32> {
        BytesN::from_array(&self.env, &[2; 32])
    }
    fn organizer(&self) -> BytesN<32> {
        BytesN::from_array(&self.env, &[9; 32])
    }
    fn campaign(&self, n: u8) -> BytesN<32> {
        BytesN::from_array(&self.env, &[n; 32])
    }
    /// Gives the operator enough for `n` more prizes.
    fn top_up(&self, n: i128) {
        StellarAssetClient::new(&self.env, &self.token.address).mint(&self.operator, &(n * PRIZE));
    }
    fn lock(&self, n: u8, organizer: &BytesN<32>) -> bool {
        self.client
            .try_create_and_fund(&self.campaign(n), &PRIZE, &CLOSES, &self.hash(), organizer)
            .is_ok()
    }
    fn held(&self) -> u32 {
        self.client.active(&self.organizer())
    }
    fn signature(&self) -> BytesN<96> {
        BytesN::from_array(&self.env, &SIG_1000)
    }
    fn fund(&self) {
        self.client
            .create_and_fund(&self.id(), &PRIZE, &CLOSES, &self.hash(), &self.organizer());
    }
    fn at(&self, time: u64) {
        self.env.ledger().set_timestamp(time);
    }
    fn freeze(&self) {
        self.at(CLOSES + 100);
        self.client.freeze(&self.id(), &self.hash(), &5, &ROUND);
    }
}

fn setup<'a>() -> Setup<'a> {
    let env = Env::default();
    env.mock_all_auths();
    env.ledger().set_timestamp(NOW);
    let operator = Address::generate(&env);
    let recovery = Address::generate(&env);
    let asset = env
        .register_stellar_asset_contract_v2(Address::generate(&env))
        .address();
    StellarAssetClient::new(&env, &asset).mint(&operator, &PRIZE);
    let contract = env.register(
        PresswinCore,
        (
            operator.clone(),
            recovery.clone(),
            asset.clone(),
            BytesN::from_array(&env, &KEY),
            GENESIS,
            PERIOD,
        ),
    );
    Setup {
        token: TokenClient::new(&env, &asset),
        client: PresswinCoreClient::new(&env, &contract),
        operator,
        recovery,
        env,
    }
}

#[test]
fn locks_draws_and_pays_once() {
    let s = setup();
    s.fund();
    assert_eq!(s.token.balance(&s.client.address), PRIZE);
    s.freeze();

    s.env.cost_estimate().budget().reset_default();
    let winner = s.client.finalize(&s.id(), &s.signature());
    let cpu = s.env.cost_estimate().budget().cpu_instruction_cost();
    assert!(cpu < 100_000_000, "finalize used {cpu} instructions");
    assert!(winner < 5);
    assert_eq!(s.client.get(&s.id()).winner_index, Some(winner));

    let recipient = Address::generate(&s.env);
    s.client.claim(&s.id(), &recipient);
    let signers = s.env.auths();
    assert!(signers.iter().any(|(who, _)| *who == recipient));
    assert!(signers.iter().any(|(who, _)| *who == s.operator));
    assert_eq!(s.token.balance(&recipient), PRIZE);
    assert_eq!(s.client.get(&s.id()).status, CampaignStatus::Claimed);
    assert_eq!(
        s.client.try_claim(&s.id(), &recipient),
        Err(Ok(Error::BadState))
    );
    assert_eq!(s.client.try_refund(&s.id()), Err(Ok(Error::BadState)));
}

#[test]
fn rejects_another_rounds_signature() {
    let s = setup();
    s.fund();
    s.freeze();
    let wrong = BytesN::from_array(&s.env, &SIG_1001);
    assert_eq!(
        s.client.try_finalize(&s.id(), &wrong),
        Err(Ok(Error::BadSignature))
    );
    assert_eq!(s.client.get(&s.id()).status, CampaignStatus::Frozen);
}

#[test]
fn guards_funding_and_freezing() {
    let s = setup();
    // Only exactly 10 XLM is accepted, even from a funder who holds more.
    StellarAssetClient::new(&s.env, &s.token.address).mint(&s.operator, &PRIZE);
    for amount in [-1, 0, 1, PRIZE - 1, PRIZE + 1, 2 * PRIZE] {
        assert_eq!(
            s.client
                .try_create_and_fund(&s.id(), &amount, &CLOSES, &s.hash(), &s.organizer()),
            Err(Ok(Error::BadAmount))
        );
    }
    assert_eq!(s.client.try_get(&s.id()), Err(Ok(Error::NotFound)));

    s.fund();
    assert_eq!(
        s.client
            .try_create_and_fund(&s.id(), &PRIZE, &CLOSES, &s.hash(), &s.organizer()),
        Err(Ok(Error::AlreadyExists))
    );
    assert_eq!(
        s.client.try_freeze(&s.id(), &s.hash(), &5, &ROUND),
        Err(Ok(Error::TooEarly))
    );
    s.at(CLOSES + 100);
    assert_eq!(
        s.client.try_freeze(&s.id(), &s.hash(), &0, &ROUND),
        Err(Ok(Error::NoEntries))
    );
    // Round 900 is already public.
    assert_eq!(
        s.client.try_freeze(&s.id(), &s.hash(), &5, &900),
        Err(Ok(Error::BadRound))
    );
    s.freeze();
    assert_eq!(
        s.client.try_freeze(&s.id(), &s.hash(), &5, &ROUND),
        Err(Ok(Error::BadState))
    );
}

#[test]
fn refunds_an_unfrozen_campaign_after_the_draw_deadline() {
    let s = setup();
    s.fund();
    assert_eq!(s.client.try_refund(&s.id()), Err(Ok(Error::TooEarly)));
    s.at(CLOSES + 7 * DAY + 1);
    s.client.refund(&s.id());
    assert_eq!(s.token.balance(&s.recovery), PRIZE);
}

#[test]
fn refunds_an_unclaimed_prize_after_the_claim_deadline() {
    let s = setup();
    s.fund();
    s.freeze();
    s.client.finalize(&s.id(), &s.signature());
    assert_eq!(s.client.try_refund(&s.id()), Err(Ok(Error::TooEarly)));
    s.at(CLOSES + 100 + 7 * DAY + 1);
    let late = Address::generate(&s.env);
    assert_eq!(s.client.try_claim(&s.id(), &late), Err(Ok(Error::TooLate)));
    s.client.refund(&s.id());
    assert_eq!(s.token.balance(&s.recovery), PRIZE);
}

#[test]
fn needs_signatures_to_move_funds() {
    let s = setup();
    s.fund();
    s.freeze();
    s.client.finalize(&s.id(), &s.signature());
    s.env.set_auths(&[]);
    let thief = Address::generate(&s.env);
    assert!(s.client.try_claim(&s.id(), &thief).is_err());
    assert_eq!(s.token.balance(&s.client.address), PRIZE);
}

#[test]
fn neither_party_can_claim_alone() {
    let s = setup();
    s.fund();
    s.freeze();
    s.client.finalize(&s.id(), &s.signature());
    let thief = Address::generate(&s.env);
    // First only the recipient signs, then only the operator.
    for signer in [&thief, &s.operator] {
        let result = s
            .client
            .mock_auths(&[MockAuth {
                address: signer,
                invoke: &MockAuthInvoke {
                    contract: &s.client.address,
                    fn_name: "claim",
                    args: (s.id(), thief.clone()).into_val(&s.env),
                    sub_invokes: &[],
                },
            }])
            .try_claim(&s.id(), &thief);
        assert!(result.is_err());
    }
    assert_eq!(s.token.balance(&s.client.address), PRIZE);
}

#[test]
fn anyone_can_refund_and_only_to_the_recovery_address() {
    let s = setup();
    s.fund();
    s.at(CLOSES + 7 * DAY + 1);
    s.env.set_auths(&[]);
    s.client.refund(&s.id());
    assert_eq!(s.token.balance(&s.recovery), PRIZE);
    assert_eq!(s.client.try_refund(&s.id()), Err(Ok(Error::BadState)));
}

#[test]
fn a_frozen_campaign_that_is_never_drawn_is_recoverable() {
    let s = setup();
    s.fund();
    s.freeze();
    // Round 1000 is published at 1692806364.
    s.at(1_692_806_364 + 30 * DAY);
    assert_eq!(s.client.try_refund(&s.id()), Err(Ok(Error::TooEarly)));
    s.at(1_692_806_364 + 30 * DAY + 1);
    s.client.refund(&s.id());
    assert_eq!(s.token.balance(&s.recovery), PRIZE);
}

#[test]
fn a_failed_payout_changes_nothing_and_can_be_retried() {
    let s = setup();
    s.fund();
    s.freeze();
    s.client.finalize(&s.id(), &s.signature());
    let winner = Address::generate(&s.env);
    s.env.set_auths(&[]);
    assert!(s.client.try_claim(&s.id(), &winner).is_err());
    assert_eq!(s.client.get(&s.id()).status, CampaignStatus::Finalized);
    s.env.mock_all_auths();
    s.client.claim(&s.id(), &winner);
    assert_eq!(s.token.balance(&winner), PRIZE);
}

/// A known trust limit, recorded on purpose: winners are entries, not wallets,
/// so whoever holds the operator key decides which wallet stands for the winner.
#[test]
fn known_limit_operator_can_approve_its_own_wallet() {
    let s = setup();
    s.fund();
    s.freeze();
    s.client.finalize(&s.id(), &s.signature());
    s.client.claim(&s.id(), &s.operator);
    assert_eq!(s.token.balance(&s.operator), PRIZE);
}

#[test]
fn an_organizer_holds_at_most_three_prizes() {
    let s = setup();
    s.top_up(5);
    for n in [1, 2, 3] {
        assert!(s.lock(n, &s.organizer()));
    }
    assert_eq!(
        s.client
            .try_create_and_fund(&s.campaign(4), &PRIZE, &CLOSES, &s.hash(), &s.organizer()),
        Err(Ok(Error::TooManyActive))
    );
    assert_eq!(s.client.try_get(&s.campaign(4)), Err(Ok(Error::NotFound)));
    assert_eq!(s.held(), 3);
    assert_eq!(s.token.balance(&s.client.address), 3 * PRIZE);
    // Another organizer has their own three.
    assert!(s.lock(4, &BytesN::from_array(&s.env, &[8; 32])));
}

#[test]
fn a_claim_frees_one_slot_once() {
    let s = setup();
    s.top_up(5);
    for n in [1, 2, 3] {
        assert!(s.lock(n, &s.organizer()));
    }
    s.freeze();
    s.client.finalize(&s.id(), &s.signature());
    // Drawn but unclaimed still holds the money.
    assert_eq!(s.held(), 3);
    let winner = Address::generate(&s.env);
    s.client.claim(&s.id(), &winner);
    assert_eq!(s.held(), 2);
    assert_eq!(s.client.try_claim(&s.id(), &winner), Err(Ok(Error::BadState)));
    assert_eq!(s.client.try_refund(&s.id()), Err(Ok(Error::BadState)));
    assert_eq!(s.held(), 2);
}

#[test]
fn an_expired_campaign_counts_until_it_is_refunded() {
    let s = setup();
    s.top_up(5);
    for n in [1, 2, 3] {
        assert!(s.lock(n, &s.organizer()));
    }
    // Campaign 1 is frozen then drawn, 2 is frozen and never drawn, 3 is never frozen.
    s.freeze();
    s.client.finalize(&s.id(), &s.signature());
    s.client.freeze(&s.campaign(2), &s.hash(), &5, &ROUND_LATER);
    // Every deadline has passed, but nothing has been returned.
    s.at(CLOSES + 60 * DAY);
    assert_eq!(s.held(), 3);
    assert!(s
        .client
        .try_create_and_fund(&s.campaign(4), &PRIZE, &(CLOSES + 61 * DAY), &s.hash(), &s.organizer())
        .is_err());
    for (n, left) in [(1, 2), (2, 1), (3, 0)] {
        s.client.refund(&s.campaign(n));
        assert_eq!(s.held(), left);
        assert_eq!(s.client.try_refund(&s.campaign(n)), Err(Ok(Error::BadState)));
        assert_eq!(s.held(), left);
    }
    s.client
        .create_and_fund(&s.campaign(4), &PRIZE, &(CLOSES + 61 * DAY), &s.hash(), &s.organizer());
    assert_eq!(s.held(), 1);
}

#[test]
fn a_failed_lock_uses_no_slot() {
    let s = setup();
    s.fund();
    assert!(!s.lock(1, &s.organizer()), "duplicate id");
    // The operator has no money left, so the transfer fails.
    assert!(!s.lock(2, &s.organizer()));
    assert_eq!(s.held(), 1);
}

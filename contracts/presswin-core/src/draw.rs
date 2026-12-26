//! drand quicknet verification and winner derivation.
use soroban_sdk::{
    crypto::bls12_381::{Bls12381G1Affine, Bls12381G2Affine},
    vec,
    xdr::ToXdr,
    Bytes, BytesN, Env,
};

/// Ciphersuite of drand's `bls-unchained-g1-rfc9380` scheme.
const DST: &[u8] = b"BLS_SIG_BLS12381G1_XMD:SHA-256_SSWU_RO_NUL_";
const DOMAIN: &[u8] = b"presswin:draw:v1";

/// Negated BLS12-381 G2 generator, uncompressed.
const NEG_G2: [u8; 192] = hex(
    b"13e02b6052719f607dacd3a088274f65596bd0d09920b61ab5da61bbdc7f5049334cf11213945d57e5ac7d055d042b7e024aa2b2f08f0a91260805272dc51051c6e47ad4fa403b02b4510b647ae3d1770bac0326a805bbefd48056c8c121bdb813fa4d4a0ad8b1ce186ed5061789213d993923066dddaf1040bc3ff59f825c78df74f2d75467e25e0f55f8a00fa030ed0d1b3cc2c7027888be51d9ef691d77bcb679afda66c73f17f9ee3837a55024f78c71363275a75d75d86bab79f74782aa",
);

pub const fn hex<const N: usize>(s: &[u8]) -> [u8; N] {
    const fn nibble(c: u8) -> u8 {
        match c {
            b'0'..=b'9' => c - b'0',
            b'a'..=b'f' => c - b'a' + 10,
            _ => panic!("invalid hex"),
        }
    }
    assert!(s.len() == N * 2);
    let mut out = [0u8; N];
    let mut i = 0;
    while i < N {
        out[i] = nibble(s[2 * i]) << 4 | nibble(s[2 * i + 1]);
        i += 1;
    }
    out
}

/// True only if `signature` is drand's signature for `round` under `public_key`.
pub fn verify(env: &Env, public_key: &BytesN<192>, round: u64, signature: &BytesN<96>) -> bool {
    let bls = env.crypto().bls12_381();
    let message: BytesN<32> = env
        .crypto()
        .sha256(&Bytes::from_array(env, &round.to_be_bytes()))
        .into();
    let hashed = bls.hash_to_g1(&message.into(), &Bytes::from_slice(env, DST));
    bls.pairing_check(
        vec![env, Bls12381G1Affine::from_bytes(signature.clone()), hashed],
        vec![
            env,
            Bls12381G2Affine::from_bytes(BytesN::from_array(env, &NEG_G2)),
            Bls12381G2Affine::from_bytes(public_key.clone()),
        ],
    )
}

/// Uniform index in `0..count`, bound to this contract, campaign and entry list.
pub fn winner_index(
    env: &Env,
    id: &BytesN<32>,
    snapshot_hash: &BytesN<32>,
    signature: &BytesN<96>,
    count: u32,
) -> u32 {
    let mut input = Bytes::from_slice(env, DOMAIN);
    input.append(&env.current_contract_address().to_xdr(env));
    input.append(&id.clone().into());
    input.append(&snapshot_hash.clone().into());
    input.append(&signature.clone().into());
    let seed: BytesN<32> = env.crypto().sha256(&input).into();

    let n = u64::from(count);
    let limit = u64::MAX - u64::MAX % n;
    let mut counter: u32 = 0;
    loop {
        let mut block: Bytes = seed.clone().into();
        block.extend_from_array(&counter.to_be_bytes());
        let digest = env.crypto().sha256(&block).to_array();
        let mut first = [0u8; 8];
        first.copy_from_slice(&digest[..8]);
        let value = u64::from_be_bytes(first);
        // Rejection sampling: values above the limit would favour low indexes.
        if value < limit {
            return (value % n) as u32;
        }
        counter += 1;
    }
}

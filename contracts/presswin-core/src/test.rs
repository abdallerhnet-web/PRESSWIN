use super::{Error, PresswinCore, PresswinCoreClient};
use soroban_sdk::{BytesN, Env};

#[test]
fn skeleton_refuses_to_act() {
    let env = Env::default();
    let contract_id = env.register(PresswinCore, ());
    let client = PresswinCoreClient::new(&env, &contract_id);
    let id = BytesN::from_array(&env, &[1; 32]);

    assert_eq!(client.try_fund_prize(&id), Err(Ok(Error::NotImplemented)));
    assert_eq!(client.try_refund_prize(&id), Err(Ok(Error::NotImplemented)));
}

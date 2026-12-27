# Testnet evidence, 27 December 2026

A record of one automated run of the built app on Stellar testnet, at commit `719e3fe`
([run](https://github.com/abdallerhnet-web/PRESSWIN/actions/runs/52122542484)). The contract was deployed
for this run only. The database was temporary, so its proof page no longer exists; the contract and
transactions are the lasting record until Stellar next resets testnet. GitHub keeps workflow logs for a
limited time, which is why the output is copied here.

```text
CHECK ✓ Rules match the hash locked before entries
CHECK ✓ Entry list (2) matches the frozen hash
CHECK ✓ Random number matches drand round 35192898
CHECK ✓ Recomputed winner is entry #2, as on Stellar
CONTRACT https://stellar.expert/explorer/testnet/contract/CC2YQ2MS3Y5HAEBOWNQRYRRSJHBSE6OOJ2W3NZ2P75H7LRA5OCZ6BLUT
CAMPAIGN c97cfc268c2ef93e2c5a6de827df78bea5e2246a6258d9eb63666e90bdac4c2b
TX fund_tx https://stellar.expert/explorer/testnet/tx/cf60657106ef28aa115fd1d9cd5d7e93055a9bff2719c45c1420d26160921c99
TX freeze_tx https://stellar.expert/explorer/testnet/tx/8108db2b941ec3f56e196db674f70a2d0082735328f0e3d0a91226d94d77324c
TX draw_tx https://stellar.expert/explorer/testnet/tx/c72356f06a6e0b3c0fb23f6ecb93ca7164fb9d50a084d77ee51d4abd2dbf083e
TX claim_tx https://stellar.expert/explorer/testnet/tx/5a06ad46b590a6738f7d107aedf8fd485a34acc976fc95b46a9fc1c2ec08591c
PASS app flow
```

## Second run: independent verifier and three-lock limit (27 December 2026)

[GitHub Actions run 52162479995](https://github.com/abdallerhnet-web/PRESSWIN/actions/runs/52162479995).
This contract includes the limit; the record above is from the earlier contract and is kept.

- [Contract](https://stellar.expert/explorer/testnet/contract/CAZ4HMBSRMBL3ID4XIVCA2LI35UQXXZO4R64MOG2Q3NY3HJ4N4WFQMR5), code hash `5452babc36af4b9e4210fd0a282c4fef12b688ef96f787d7e2954c018ef48fe8`
- [Lock](https://stellar.expert/explorer/testnet/tx/1a4221377bc3ca70cd167bed041ee02756c852cf261bce6d80ef9e6697d05ca6),
  [freeze](https://stellar.expert/explorer/testnet/tx/0e6be0d3b027114cbaeeba7939282f0e28089dd01af812fa943e6ff30428116a),
  [draw](https://stellar.expert/explorer/testnet/tx/213cc971e82c5bb7416a16ec87b61ab1ca059e9db9c24c799d27c2e30ead3b20),
  [claim](https://stellar.expert/explorer/testnet/tx/d73c0b080a97b1a63dd0369056588a57f3b0109a83863e9ea413637ef1eb8a49)
- Evidence file: [evidence/2026-12-27-app-draw.json](evidence/2026-12-27-app-draw.json)

Verify it yourself with [VERIFY_A_DRAW.md](VERIFY_A_DRAW.md).

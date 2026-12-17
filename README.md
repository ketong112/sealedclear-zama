# SealedClear

Bids stay sealed. Only the clearing price clears.

SealedClear is a sealed bid allocation market for BNB Smart Chain testnet,
built with Zama FHE for the Zama track of the BNB Privacy Hackathon.
It is not payroll. The confidentiality is the product: without FHE, a sealed
bid auction on a public chain must either reveal every bid at reveal time or
trust an auctioneer who sees them all. Here nobody sees any bid.

## How it works

1. A seller creates a lot with a public reserve price and a deadline.
2. Each bidder encrypts one bid in the browser with the Zama SDK and submits
   the ciphertext handle plus input proof. Bid unit is micro BNB.
3. The contract updates three encrypted values on every bid: highest bid,
   second highest bid, and winner index. The update is pure FHE comparison
   and selection, so the chain never learns any amount.
4. After the deadline, anyone closes the lot. Only the winner index and the
   second price become publicly decryptable.
5. Anyone finalizes with the KMS signed decryption result. The contract
   verifies the signatures before trusting the cleartexts.
6. The winner pays the clearing price, which is the second highest bid or
   the reserve when only one bid is eligible. Ties go to the earlier bidder,
   who pays the tied amount.

Losing bids are never revealed. The winning bid is never revealed either.
That matters for allocations such as token sale slots, ad placements, domain
names, and procurement, where revealed losing bids leak strategy and
revealed winning bids invite retaliation and price anchoring.

## Trust shift, who sees what

| Data | Public | Who can decrypt |
| --- | --- | --- |
| Bidder addresses, timing, bidder count | Yes | Everyone. This is confidentiality, not anonymity. |
| Each bid amount | No, ciphertext handle only | That bidder only |
| Eligibility above reserve | No | That bidder only |
| Winning bid amount | No | Winner, plus the optional auditor after close |
| Winner identity and clearing price | After close only | Everyone, through KMS signed public decryption |
| Reserve, rules, payment amount | Yes | Everyone |

Trusted parties, stated plainly. The Zama coprocessor network computes on
ciphertext. The threshold KMS decrypts only what the ACL allows, and no
single party holds a master key. ACL grants in Zama are permanent, so the
contract grants the minimum: each bidder gets their own bid, the auditor
gets the winning bid at close, and the seller gets nothing. Bids are not
escrowed, because a public deposit would leak an upper bound on every bid.
The winner instead receives a claim right with a payment deadline, and an
unpaid lot expires so the seller can relist. Confidential token escrow is
the natural next step once a confidential stablecoin is available on BSC
testnet for this flow.

## Status, honest

Proven locally on 18 Dec 2026:

- The Solidity contract compiles against the real @fhevm/solidity 0.14.9
  package with ZamaBscConfig, which routes chain 97 to the BSC testnet
  coprocessor. Deployed bytecode is 7645 bytes.
- Sixteen tests pass. Ten cover the auction rules in a local mirror of the
  contract logic, including 200 randomized lots checked against brute force
  Vickrey outcomes and visibility tests proving no view leaks a bid amount.
  Six cover the contract source and compiled artifact, including that only
  the winner index and clearing price are ever made publicly decryptable.
- The demo page runs the full flow with no wallet and no funds.
- Live on BSC testnet chain 97 since 18 Dec 2026. Contract
  0xAcC6aC572126FD5e888FAd24776263F2DAd475b1, deploy tx
  0x73e7dfd1df2428fe176c8d819b6c41068bef4e8dd923736ef08e25aa6d1284e9.
  Two live lots ran the full sealed flow through the Zama testnet relayer:
  three encrypted bids each (420, 610, 530 micro), close, KMS signed public
  decryption of winner index 2 and clearing price 530 micro only, finalize
  verified on chain. Lot 2 also completed payment, phase Paid, pay tx
  0x6e028c9809c9c603331bfbefb217ab5ed266cc3db6c491dfe6849cc347a04314.
  Full tx list and gas in docs/LIVE-PROOF.md and docs/live-proof.json.
  Reproduce with scripts/live-demo.mjs.
- The client code in src/zama-client.mjs uses the @zama-fhe/sdk 3.9.2
  bscTestnet preset. Preset values were read from the published tarball and
  cross checked against the Solidity config: chain 97, shared testnet
  relayer at relayer.testnet.zama.org with no API key, ACL and KMS addresses
  match. SDK telemetry is set to off in our config.

Limits, not hidden:

- The live lots used tiny bids and ephemeral bidder wallets funded by the
  seller, so they prove the FHE flow end to end, not market demand. Bids are
  not escrowed, for the reason stated above.
- The local mirror is not FHE. It proves rules and visibility, not
  cryptography. A local FHE mock run is blocked by version skew: the BSC
  Solidity config exists in @fhevm/solidity 0.14.9, while the Hardhat plugin
  line that matches it is not published yet. The live testnet run above is
  the cryptographic proof instead.
- The Zama SDK is an optional dependency. Its transitive @fhevm/sdk unpacks
  to about 70 MB, measured before install, so local tests do not pull it.
  The live demo script installs it explicitly.
- Encrypting one bid through the relayer took about 19 to 28 seconds per
  bid on this machine after warmup, about 105 seconds cold. That is the
  current user experience cost of a sealed bid.

## Run it

```
npm install --ignore-scripts --omit=optional
npm run compile
npm test
npm run demo
npm run serve
```

Then open the local page on port 4173. Try Alice 0.420, Bob 0.610,
Carol 0.530, then close. Bob wins and pays 0.530. Switch to the observer
view at any point: no bid amount ever appears.

## Layout

- contracts/SealedClear.sol, the FHE contract for BSC testnet
- src/engine.mjs, local mirror of the contract rules and visibility model
- src/zama-client.mjs, BSC testnet SDK integration path, telemetry off
- index.html, judge demo page with observer, bidder, and auditor views
- test/, auction rule tests plus contract and artifact tests
- scripts/compile.mjs, scripts/demo.mjs, and scripts/live-demo.mjs
- docs/, demo script, X draft, and submission draft, all awaiting approval

Nothing in this folder has been posted, published, or submitted.

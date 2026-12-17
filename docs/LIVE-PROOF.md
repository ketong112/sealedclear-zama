# Live proof, BSC testnet chain 97, 18 Dec 2026

RPC used for every check below: https://bsc-testnet.bnbchain.org
Explorer base: https://testnet.bscscan.com

## Contract

- Address: 0xAcC6aC572126FD5e888FAd24776263F2DAd475b1
- Deploy tx: 0x73e7dfd1df2428fe176c8d819b6c41068bef4e8dd923736ef08e25aa6d1284e9
- Block 149055858, gas used 1783089, status success, deployed code 7645 bytes
- Seller and deployer: 0x627d592c2C23681119Ccc68211F1520A92a71A23

## Lot 1, sealed bids, reveal proven, payment not completed

Reserve 100 micro, three sealed bids 420, 610, 530 micro from ephemeral
bidder wallets. Only ciphertext handles went on chain.

- createLot tx 0x935d15d7391759b2c903524837e103138efaa976888fe1d3f829b6c882ba4668, gas 337247
- placeBid txs 0x9a9797b005131b7acc93418685ca9e6822da135acc138a773d90a199ff3ec27c,
  0xf181efd2115157d73922766cb867d670fadf37a7d264815ba5eaa0152c1e652c,
  0xe103398c2628c115950ba2b98553f4bcb5be03feecbba1dd5f54d325e6b9d09e, gas about 688501 to 703589 each
- close tx 0x9cfe40335a3331f4e6ecc6967e5d3370dd7ed4438b9443a774d3e11be9344bc6, gas 141423
- Public decryption through the Zama testnet relayer returned winner index 2
  and clearing price 530 micro, nothing else.
- finalize tx 0x490a60cfeddf4c73f8b273eafd9a35a1c582f417cbd313374b0632229f83f6cb,
  gas 408367, KMS signatures verified on chain. Phase Revealed, winner
  0xE1222AcF12ba67B114ACd1a50E5E06e8cA93c042, clearing 530 micro.
- Payment was not completed on lot 1 because the first demo script crashed
  after close on an SDK result shape bug, clearValues is a record keyed by
  handle, and the ephemeral bidder keys were lost with the process. About
  0.0298 tBNB of test funds remains stranded in those three ephemeral
  wallets. Lot 2 below reran the full flow with the fix.

## Lot 2, full flow including payment

Same reserve and sealed bids. Machine readable proof in docs/live-proof.json,
reproduce with scripts/live-demo.mjs.

- createLot tx 0x17c144429033b1043cb1c5396b2fbf97ab55bcb99ebfacf7da216c5fe3049cc7, gas 320147
- placeBid txs 0x5506dc4594ce62e682770cdef990081edaaf6ad86fb1cb3044221e4f73f1c068,
  0x02266407b7792e43147c7c405d3cadaef66c9f81566c5a62b29d1be2a00b9a91,
  0x012369b471b2b55ff84fc029dc0c3c9f1bee0082a99e42e365208613a8e6dc08
- close tx 0x61c9a3abf75d3d7d7a262f9e57a024926858b05690c574f68aab870fba58a671, gas 141423
- Public decryption: winner index 2, clearing price 530 micro.
- finalize tx 0xa74704a189cd144d67290d60760724962e7941bcf5c5fdd6b6dde6c71f11bf8a, gas 408355
- pay tx 0x6e028c9809c9c603331bfbefb217ab5ed266cc3db6c491dfe6849cc347a04314,
  gas 46951, winner paid 530 micro, 0.00053 tBNB, to the seller. Phase Paid.
- Ephemeral bidder balances were swept back to the seller afterwards.

Verified again by direct RPC read after the run: lotCount 2, lot 1 phase
Revealed, lot 2 phase Paid, both winners and clearing prices as above.

## Cost and limits

Gas price was 0.1 gwei throughout. Net cost of deploy plus both lots was
about 0.0306 tBNB, most of it the stranded lot 1 ephemeral funding. Pure gas
for the whole proof was under 0.001 tBNB.

Honest limits. Bids were tiny and bidders were ephemeral wallets funded by
the seller, so this proves the FHE mechanism end to end, not market demand.
Encrypting one bid took about 19 to 28 seconds after warmup and about 105
seconds cold on this machine. Bids are not escrowed, by design, since a
public deposit would leak an upper bound on every bid. Addresses and timing
are public. This is confidentiality, not anonymity.

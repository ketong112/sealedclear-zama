# SealedClear demo script, about 90 seconds

Status: draft only. Record after user approval. The contract is live on BSC
testnet and two sealed lots completed on chain, so record the local page for
the flow and show the live contract address and lot 2 payment tx as proof.
Never present the mirror as live FHE.

1. Open on the headline. Say: sealed bid auctions on a public chain normally
   reveal every bid, or trust an auctioneer. SealedClear reveals neither.
2. Place three bids as Alice 0.420, Bob 0.610, Carol 0.530. Point at the
   observer view after each bid. Addresses and count appear. Amounts never do.
3. Switch to bidder view as Alice. Only her own bid is visible.
4. Close bidding. Bob wins and pays 0.530, the second price. Say: the winner
   and clearing price are the only values the contract ever makes publicly
   decryptable, and the KMS signatures are verified on chain before the
   result is trusted.
5. Switch to auditor view. The auditor can verify the winning bid was real,
   0.610, and still cannot see any losing bid.
6. Winner pays. End on the trust table. Say: addresses and timing are public,
   amounts are not. This is confidentiality, not anonymity, and the trusted
   parties are the Zama coprocessor and threshold KMS under ACL rules.

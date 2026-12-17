# HackQuest submission draft, do not submit without explicit approval

Track: Zama, Confidential Onchain Finance
Deadline: 15 Jan 2027 23.59 UTC
Required links, all still pending approval: codebase, website,
X post, video pitch.

Title: SealedClear

Short description:
Sealed bid allocation on BNB Smart Chain testnet with Zama FHE. Bids stay
sealed, only the clearing price clears.

Long description:
SealedClear runs Vickrey sealed bid auctions where every bid is an encrypted
euint64. The contract maintains the highest bid, second highest bid, and
winner index entirely on ciphertext using FHE comparison and selection. At
close, only the winner index and the second price are made publicly
decryptable, and finalization verifies KMS signatures on chain before
trusting the result. Losing bids and the winning bid are never revealed.
Each bidder can decrypt only their own bid and eligibility. An optional
auditor receives ACL access to the winning bid at close and nothing else.
The seller receives no bid access at all. Addresses, timing, reserve, and
the final payment are public, so this is confidentiality with a stated
trust shift, not anonymity. Trusted parties are the Zama coprocessor
network and the threshold KMS acting under ACL rules.

Why confidentiality is essential:
A sealed bid auction loses its point if bids are revealed afterward, since
losing bids leak strategy and the winning bid anchors future prices. The
alternative today is a trusted auctioneer who sees everything. FHE removes
both failures, which is why this product cannot exist without it.

Current proof and limits, stated honestly:
Live on BSC testnet chain 97. Contract
0xAcC6aC572126FD5e888FAd24776263F2DAd475b1, deploy tx
0x73e7dfd1df2428fe176c8d819b6c41068bef4e8dd923736ef08e25aa6d1284e9.
Two live lots ran three sealed bids each through the Zama testnet relayer.
Public decryption revealed only winner index 2 and clearing price 530 micro.
Lot 2 completed payment on chain, phase Paid. Sixteen local tests pass,
covering auction rules against brute force outcomes, visibility rules, and
contract properties. The demo page runs the full flow locally with no wallet.
Limits: live bids were tiny and bidders were ephemeral wallets funded by the
seller, so the run proves the FHE flow, not market demand. Bids are not
escrowed. Encrypting one bid took about 19 to 28 seconds after warmup.

Links to fill after approval:
Codebase: pending public repo approval
Website: pending deploy approval
X post: pending posting approval on the verified main account
Video: pending recording approval

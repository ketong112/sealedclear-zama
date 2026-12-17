// Live BSC testnet (chain 97) sealed bidding demo for SealedClear.
// Requires optional deps installed: npm install --ignore-scripts (pulls
// @zama-fhe/sdk) plus ethers: npm install --no-save --ignore-scripts ethers
// Seller key is read from SEALEDCLEAR_KEY_FILE (JSON with private_key_hex).
// The key is never printed. Bidder wallets are ephemeral, funded with a
// small tBNB amount from the seller, and swept back at the end.
// Bids are tiny on purpose: reserve 100 micro, bids 420 / 610 / 530 micro,
// so the clearing payment is 530 micro = 0.00053 tBNB back to the seller.
import { ethers } from "ethers";
import fs from "node:fs";
import { ZamaSDK } from "@zama-fhe/sdk";
import { createConfig } from "@zama-fhe/sdk/ethers";
import { bscTestnet } from "@zama-fhe/sdk/chains";
import { node } from "@zama-fhe/sdk/node";

const RPC = "https://bsc-testnet.bnbchain.org";
const CONTRACT = process.env.SEALEDCLEAR_CONTRACT;
const KEY_FILE = process.env.SEALEDCLEAR_KEY_FILE;
if (!CONTRACT || !KEY_FILE) throw new Error("set SEALEDCLEAR_CONTRACT and SEALEDCLEAR_KEY_FILE");

const art = JSON.parse(fs.readFileSync(new URL("../artifacts/SealedClear.json", import.meta.url), "utf8"));
const key = JSON.parse(fs.readFileSync(KEY_FILE, "utf8"));
const provider = new ethers.JsonRpcProvider(RPC, 97);
const seller = new ethers.Wallet(key.private_key_hex, provider);
const gasPrice = 100000000n; // 0.1 gwei, testnet price observed 18 Dec 2026
const contract = new ethers.Contract(CONTRACT, art.abi, seller);
const proof = { chainId: 97, contract: CONTRACT, seller: seller.address, txs: {} };

async function send(label, txPromise) {
  const tx = await txPromise;
  const receipt = await tx.wait();
  proof.txs[label] = { hash: tx.hash, block: receipt.blockNumber, gasUsed: receipt.gasUsed.toString(), status: receipt.status };
  console.log(label, tx.hash, "block", receipt.blockNumber, "gas", receipt.gasUsed.toString());
  if (receipt.status !== 1) throw new Error(label + " reverted");
  return receipt;
}

function sdkFor(signer) {
  return new ZamaSDK(createConfig({
    chains: [bscTestnet],
    signer,
    relayers: { [bscTestnet.id]: node() },
    telemetry: "off",
  }));
}

// 1. Three ephemeral bidders, sealed bids 420 / 610 / 530 micro.
// Encrypt first (each proof takes about 100 s on a small CPU and is bound
// to contract plus bidder, not to the lot), then open a short lot.
const bids = [420n, 610n, 530n];
const bidders = [];
const encrypted = [];
for (const [i, bidMicro] of bids.entries()) {
  const bidder = ethers.Wallet.createRandom().connect(provider);
  bidders.push(bidder);
  // Crash recovery only: ephemeral demo keys in tmp, mode 600, deleted after sweep.
  fs.writeFileSync("/tmp/sealedclear-bidders.json", JSON.stringify(bidders.map((b) => b.privateKey)), { mode: 0o600 });
  await send("fundBidder" + (i + 1), seller.sendTransaction({ to: bidder.address, value: ethers.parseEther("0.002"), gasPrice }));
  const sdk = sdkFor(bidder);
  const t0 = Date.now();
  const enc = await sdk.encrypt({
    values: [{ value: bidMicro, type: "euint64" }],
    contractAddress: CONTRACT,
    userAddress: bidder.address,
  });
  encrypted.push(enc);
  console.log("bidder", i + 1, bidder.address, "encrypted in", Date.now() - t0, "ms, handle", enc.encryptedValues[0]);
}
proof.bidders = bidders.map((b) => b.address);
proof.bidHandles = encrypted.map((e) => e.encryptedValues[0]);

// 2. Lot: reserve 100 micro, 5 minute window, then place the sealed bids.
const metadataHash = ethers.keccak256(ethers.toUtf8Bytes("SealedClear live demo lot"));
await send("createLot", contract.createLot(100n, 300n, ethers.ZeroAddress, metadataHash, { gasPrice }));
const lotId = await contract.lotCount();
proof.lotId = lotId.toString();
console.log("lotId", lotId.toString());
for (const [i, bidder] of bidders.entries()) {
  await send("placeBid" + (i + 1), contract.connect(bidder).placeBid(lotId, encrypted[i].encryptedValues[0], encrypted[i].inputProof, { gasPrice }));
}

// 3. Wait for deadline, close, public decrypt winner index + clearing price.
const info = await contract.lotInfo(lotId);
const waitMs = Number(info.deadline) * 1000 - Date.now() + 5000;
if (waitMs > 0) { console.log("waiting for deadline, ms", waitMs); await new Promise((r) => setTimeout(r, waitMs)); }
await send("close", contract.close(lotId, { gasPrice }));
const winnerHandle = await contract.winnerIndexHandle(lotId);
const clearingHandle = await contract.clearingHandle(lotId);
proof.handles = { winnerIndexHandle: winnerHandle, clearingHandle };
const sdk = sdkFor(seller);
const dec = await sdk.decryption.decryptPublicValues([winnerHandle, clearingHandle]);
// clearValues is a record keyed by handle in @zama-fhe/sdk 3.9.2.
const byHandle = Object.fromEntries(Object.entries(dec.clearValues).map(([k, v]) => [k.toLowerCase(), v]));
const clearValues = [byHandle[winnerHandle.toLowerCase()], byHandle[clearingHandle.toLowerCase()]];
console.log("public decrypt clearValues", clearValues.map(String));
proof.clearValues = clearValues.map(String);

// 4. Finalize with KMS signed proof, winner pays clearing price.
await send("finalize", contract.finalize(lotId, dec.abiEncodedClearValues, dec.decryptionProof, { gasPrice }));
const after = await contract.lotInfo(lotId);
proof.winner = after.winner;
proof.clearingMicro = after.clearingMicro.toString();
proof.phaseAfterFinalize = Number(after.phase);
const winnerWallet = bidders[Number(clearValues[0]) - 1];
await send("pay", contract.connect(winnerWallet).pay(lotId, { value: after.clearingMicro * 10n ** 12n, gasPrice }));
proof.phaseAfterPay = Number((await contract.lotInfo(lotId)).phase);

// 5. Sweep ephemeral bidder balances back to the seller.
for (const [i, bidder] of bidders.entries()) {
  const bal = await provider.getBalance(bidder.address);
  const sweep = bal - 21000n * gasPrice;
  if (sweep > 0n) await send("sweepBidder" + (i + 1), bidder.sendTransaction({ to: seller.address, value: sweep, gasPrice }));
}
proof.sellerBalanceAfter = ethers.formatEther(await provider.getBalance(seller.address));
console.log(JSON.stringify(proof, null, 2));
fs.writeFileSync(new URL("../docs/live-proof.json", import.meta.url), JSON.stringify(proof, null, 2));
fs.rmSync("/tmp/sealedclear-bidders.json", { force: true });
process.exit(0); // SDK keeps timers open

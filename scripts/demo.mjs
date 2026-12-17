import { SealedClearEngine, formatMicro, WEI_PER_MICRO } from "../src/engine.mjs";

// Local demo of the exact contract rules. Not FHE, no chain, no funds.
const now = Date.now();
const e = new SealedClearEngine({
  seller: "0xSeller",
  auditor: "0xAuditor",
  reserveMicro: 100_000n, // 0.1 tBNB floor
  deadline: now + 60_000,
});
for (const [who, micro] of [["0xAlice", 420_000n], ["0xBob", 610_000n], ["0xCarol", 530_000n]]) {
  e.placeBid(who, micro, now);
  console.log(`${who} placed a sealed bid`);
}
console.log("observer sees:", JSON.stringify(e.observerView()));
const r = e.close(now + 60_000);
console.log(`reveal: winner ${r.winner} pays clearing price ${formatMicro(r.clearingMicro)} tBNB`);
console.log("winning and losing bids stay sealed; auditor can verify the winning bid only");
console.log("auditor:", JSON.stringify(e.auditorView("0xAuditor")));
e.pay(r.winner, r.clearingMicro * WEI_PER_MICRO);
console.log(`paid ${formatMicro(r.clearingMicro)} tBNB to seller, phase ${e.phase}`);

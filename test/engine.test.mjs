import { test } from "node:test";
import assert from "node:assert/strict";
import { SealedClearEngine, WEI_PER_MICRO } from "../src/engine.mjs";

const T0 = 1_000_000;
function lot(reserve = 100_000n) {
  return new SealedClearEngine({
    seller: "0xSeller",
    auditor: "0xAuditor",
    reserveMicro: reserve,
    deadline: T0 + 60_000,
  });
}

test("vickrey: highest wins, pays second highest", () => {
  const e = lot();
  e.placeBid("0xA", 500_000n, T0);
  e.placeBid("0xB", 900_000n, T0);
  e.placeBid("0xC", 700_000n, T0);
  const r = e.close(T0 + 60_000);
  assert.equal(r.winner, "0xB");
  assert.equal(r.clearingMicro, 700_000n);
});

test("order does not matter for winner and clearing price", () => {
  for (const order of [
    [["0xA", 500n], ["0xB", 900n], ["0xC", 700n]],
    [["0xC", 700n], ["0xB", 900n], ["0xA", 500n]],
    [["0xB", 900n], ["0xA", 500n], ["0xC", 700n]],
  ]) {
    const e = lot(100n);
    for (const [who, amt] of order) e.placeBid(who, amt, T0);
    const r = e.close(T0 + 60_000);
    assert.equal(r.winner, "0xB");
    assert.equal(r.clearingMicro, 700n);
  }
});

test("single eligible bid clears at reserve", () => {
  const e = lot(100_000n);
  e.placeBid("0xA", 900_000n, T0);
  const r = e.close(T0 + 60_000);
  assert.equal(r.winner, "0xA");
  assert.equal(r.clearingMicro, 100_000n);
});

test("bids at or below reserve never win", () => {
  const e = lot(100_000n);
  assert.equal(e.placeBid("0xA", 100_000n, T0).eligible, false);
  assert.equal(e.placeBid("0xB", 50_000n, T0).eligible, false);
  const r = e.close(T0 + 60_000);
  assert.equal(r.winner, null);
  assert.equal(e.phase, "Unsold");
});

test("tie: earlier bidder wins and pays the tied amount", () => {
  const e = lot(100n);
  e.placeBid("0xA", 800n, T0);
  e.placeBid("0xB", 800n, T0);
  const r = e.close(T0 + 60_000);
  assert.equal(r.winner, "0xA");
  assert.equal(r.clearingMicro, 800n);
});

test("observer never sees any bid amount, before or after reveal", () => {
  const e = lot();
  e.placeBid("0xA", 500_001n, T0);
  e.placeBid("0xB", 900_002n, T0);
  assert.ok(!JSON.stringify(e.observerView()).includes("500001"));
  assert.ok(!JSON.stringify(e.observerView()).includes("900002"));
  e.close(T0 + 60_000);
  const after = JSON.stringify(e.observerView());
  assert.ok(!after.includes("900002"), "winning bid stays sealed");
  assert.ok(!after.includes("500001") || after.includes('"clearingMicro":"500001"'));
  assert.equal(e.observerView().clearingMicro, "500001");
});

test("bidder sees only own bid; auditor sees winning bid only after close", () => {
  const e = lot();
  e.placeBid("0xA", 500_000n, T0);
  e.placeBid("0xB", 900_000n, T0);
  assert.equal(e.bidderView("0xA").myBidMicro, "500000");
  assert.ok(!JSON.stringify(e.bidderView("0xA")).includes("900000"));
  assert.throws(() => e.auditorView("0xAuditor"), /starts at close/);
  assert.throws(() => e.auditorView("0xA"), /not auditor/);
  e.close(T0 + 60_000);
  assert.equal(e.auditorView("0xAuditor").winningBidMicro, "900000");
  assert.ok(!JSON.stringify(e.auditorView("0xAuditor")).includes("500000\"") ||
            e.auditorView("0xAuditor").clearingMicro === "500000");
});

test("guards: seller, double bid, late bid, early close", () => {
  const e = lot();
  assert.throws(() => e.placeBid("0xSeller", 1n, T0), /seller/);
  e.placeBid("0xA", 200_000n, T0);
  assert.throws(() => e.placeBid("0xA", 300_000n, T0), /already/);
  assert.throws(() => e.placeBid("0xB", 300_000n, T0 + 60_000), /ended/);
  assert.throws(() => e.close(T0), /still open/);
});

test("pay: exact clearing amount in wei, winner only", () => {
  const e = lot(100_000n);
  e.placeBid("0xA", 500_000n, T0);
  e.placeBid("0xB", 900_000n, T0);
  e.close(T0 + 60_000);
  assert.throws(() => e.pay("0xA", 500_000n * WEI_PER_MICRO), /not winner/);
  assert.throws(() => e.pay("0xB", 1n), /wrong payment/);
  const r = e.pay("0xB", 500_000n * WEI_PER_MICRO);
  assert.equal(r.to, "0xSeller");
  assert.equal(e.phase, "Paid");
});

test("random lots match brute force vickrey", () => {
  let seed = 42;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
  for (let trial = 0; trial < 200; trial++) {
    const reserve = BigInt(Math.floor(rnd() * 500));
    const e = lot(reserve);
    const bids = [];
    const n = 1 + Math.floor(rnd() * 8);
    for (let i = 0; i < n; i++) {
      const amt = BigInt(Math.floor(rnd() * 2000));
      bids.push([`0xB${i}`, amt]);
      e.placeBid(`0xB${i}`, amt, T0);
    }
    const eligible = bids.filter(([, a]) => a > reserve);
    const r = e.close(T0 + 60_000);
    if (!eligible.length) {
      assert.equal(r.winner, null);
    } else {
      const sorted = eligible
        .map((b, i) => [...b, i])
        .sort((a, b) => (b[1] === a[1] ? a[2] - b[2] : b[1] > a[1] ? 1 : -1));
      assert.equal(r.winner, sorted[0][0], `trial ${trial}`);
      const expectedClearing = sorted.length > 1 ? sorted[1][1] : reserve;
      assert.equal(r.clearingMicro, expectedClearing, `trial ${trial}`);
    }
  }
});

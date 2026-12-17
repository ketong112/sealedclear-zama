// Local mirror of SealedClear.sol logic.
// This is NOT FHE. It exists so the auction rules and the visibility model can
// be tested and demoed without tBNB. On BSC testnet the same update rules run
// on euint64 ciphertext in the contract; here values sit in a sealed box and
// only the view functions below may read them, mirroring the ACL grants.

export const MAX_BIDDERS = 32;
export const WEI_PER_MICRO = 10n ** 12n;

export class SealedClearEngine {
  #highest;
  #second;
  #winnerIndex; // 1-based, 0 = none
  #bids = new Map(); // address -> { amountMicro: bigint, eligible: boolean }

  constructor({ seller, auditor = null, reserveMicro, deadline }) {
    if (!seller) throw new Error("seller required");
    this.seller = seller;
    this.auditor = auditor;
    this.reserveMicro = BigInt(reserveMicro);
    if (this.reserveMicro < 0n) throw new Error("reserve must be >= 0");
    this.deadline = deadline; // ms epoch, demo clock
    this.phase = "Open";
    this.bidders = [];
    this.winner = null;
    this.clearingMicro = null;
    this.#highest = this.reserveMicro;
    this.#second = this.reserveMicro;
    this.#winnerIndex = 0;
  }

  placeBid(bidder, amountMicro, now = Date.now()) {
    if (this.phase !== "Open") throw new Error("wrong phase");
    if (now >= this.deadline) throw new Error("bidding ended");
    if (bidder === this.seller) throw new Error("seller cannot bid");
    if (this.#bids.has(bidder)) throw new Error("already bid");
    if (this.bidders.length >= MAX_BIDDERS) throw new Error("too many bidders");
    const bid = BigInt(amountMicro);
    if (bid < 0n) throw new Error("bid must be >= 0");
    const eligible = bid > this.reserveMicro;
    const myIndex = this.bidders.length + 1;
    // Same Vickrey update as the contract, strict gt: earlier bidder wins ties.
    if (bid > this.#highest) {
      this.#second = this.#highest;
      this.#highest = bid;
      this.#winnerIndex = myIndex;
    } else if (bid > this.#second) {
      this.#second = bid;
    }
    this.#bids.set(bidder, { amountMicro: bid, eligible });
    this.bidders.push(bidder);
    return { bidderIndex: myIndex, eligible };
  }

  close(now = Date.now()) {
    if (this.phase !== "Open") throw new Error("wrong phase");
    if (now < this.deadline) throw new Error("bidding still open");
    this.phase = "Closed";
    return this.reveal();
  }

  // Mirrors makePubliclyDecryptable(winnerIndex) + makePubliclyDecryptable(second).
  reveal() {
    if (this.phase !== "Closed" && this.phase !== "Revealed" && this.phase !== "Unsold") {
      throw new Error("not closed");
    }
    if (this.#winnerIndex === 0) {
      this.phase = "Unsold";
      return { winner: null, clearingMicro: null };
    }
    this.winner = this.bidders[this.#winnerIndex - 1];
    this.clearingMicro = this.#second;
    this.phase = "Revealed";
    return { winner: this.winner, clearingMicro: this.clearingMicro };
  }

  pay(bidder, wei) {
    if (this.phase !== "Revealed") throw new Error("wrong phase");
    if (bidder !== this.winner) throw new Error("not winner");
    const expected = this.clearingMicro * WEI_PER_MICRO;
    if (BigInt(wei) !== expected) throw new Error(`wrong payment: expected ${expected} wei`);
    this.phase = "Paid";
    return { to: this.seller, wei: expected };
  }

  // What a chain observer sees: addresses, timing, phase, reserve, and after
  // reveal only winner + clearing price. Never any bid amount.
  observerView() {
    return {
      seller: this.seller,
      auditor: this.auditor,
      reserveMicro: this.reserveMicro.toString(),
      deadline: this.deadline,
      phase: this.phase,
      bidders: [...this.bidders],
      winner: this.winner,
      clearingMicro: this.clearingMicro?.toString() ?? null,
    };
  }

  // ACL: a bidder can decrypt only their own bid and their eligibility flag.
  bidderView(bidder) {
    const mine = this.#bids.get(bidder);
    return {
      ...this.observerView(),
      myBidMicro: mine ? mine.amountMicro.toString() : null,
      myEligible: mine ? mine.eligible : null,
    };
  }

  // ACL: auditor gets the winning bid only, and only after close.
  auditorView(requester) {
    if (!this.auditor || requester !== this.auditor) throw new Error("not auditor");
    if (this.phase === "Open") throw new Error("auditor access starts at close");
    return {
      ...this.observerView(),
      winningBidMicro: this.#winnerIndex === 0 ? null : this.#highest.toString(),
    };
  }
}

export function formatMicro(micro) {
  if (micro === null || micro === undefined) return "sealed";
  const v = BigInt(micro);
  const whole = v / 1_000_000n;
  const frac = (v % 1_000_000n).toString().padStart(6, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : `${whole}`;
}

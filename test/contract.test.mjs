import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(join(root, "contracts/SealedClear.sol"), "utf8");

test("contract targets BSC config and encrypted bid input", () => {
  assert.match(src, /ZamaBscConfig/);
  assert.match(src, /externalEuint64 encryptedBid, bytes calldata inputProof/);
  assert.match(src, /FHE\.fromExternal\(encryptedBid, inputProof\)/);
});

test("only winner index and clearing price become publicly decryptable", () => {
  const calls = [...src.matchAll(/makePubliclyDecryptable\(([^)]+)\)/g)].map((m) => m[1]);
  assert.deepEqual(calls.sort(), ["lot.second", "lot.winnerIndex"]);
  assert.ok(!src.includes("makePubliclyDecryptable(lot.highest)"));
  assert.ok(!/makePubliclyDecryptable\(bid\)/.test(src));
});

test("ACL grants: bidder own bid, auditor winning bid only, no seller grant", () => {
  assert.match(src, /FHE\.allow\(bid, msg\.sender\)/);
  assert.match(src, /FHE\.allow\(lot\.highest, lot\.auditor\)/);
  assert.ok(!/FHE\.allow\([^)]*seller/.test(src), "seller must never get bid ACL");
  const allowThis = (src.match(/FHE\.allowThis/g) ?? []).length;
  assert.ok(allowThis >= 8, `allowThis after every stored handle, got ${allowThis}`);
});

test("finalize verifies KMS signatures before trusting cleartexts", () => {
  const fin = src.slice(src.indexOf("function finalize"));
  assert.ok(fin.indexOf("checkSignatures") < fin.indexOf("abi.decode"));
});

test("no event carries a bid amount", () => {
  for (const line of src.split("\n").filter((l) => l.trim().startsWith("event "))) {
    assert.ok(!/amount|highest|second/i.test(line), line);
  }
});

test("compiled artifact exists with expected entry points", () => {
  const p = join(root, "artifacts/SealedClear.json");
  assert.ok(existsSync(p), "run npm run compile first");
  const { abi, bytecode } = JSON.parse(readFileSync(p, "utf8"));
  const names = abi.filter((x) => x.type === "function").map((x) => x.name);
  for (const fn of ["createLot", "placeBid", "close", "finalize", "pay", "expire", "lotInfo"]) {
    assert.ok(names.includes(fn), fn);
  }
  assert.ok(bytecode.length > 1000);
  const placeBid = abi.find((x) => x.name === "placeBid");
  assert.equal(placeBid.inputs[1].type, "bytes32", "encrypted bid handle, not plaintext");
});

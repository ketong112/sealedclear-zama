import solc from "solc";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function findImports(path) {
  const candidates = [
    join(root, "node_modules", path),
    join(root, path),
  ];
  for (const c of candidates) {
    if (existsSync(c)) return { contents: readFileSync(c, "utf8") };
  }
  return { error: `not found: ${path}` };
}

const input = {
  language: "Solidity",
  sources: {
    "contracts/SealedClear.sol": {
      content: readFileSync(join(root, "contracts/SealedClear.sol"), "utf8"),
    },
  },
  settings: {
    optimizer: { enabled: true, runs: 200 },
    evmVersion: "cancun",
    outputSelection: { "*": { "*": ["abi", "evm.bytecode.object", "evm.deployedBytecode.object"] } },
  },
};

const out = JSON.parse(solc.compile(JSON.stringify(input), { import: findImports }));
const errors = (out.errors ?? []).filter((e) => e.severity === "error");
for (const e of out.errors ?? []) console.log(e.formattedMessage.trim());
if (errors.length) process.exit(1);

const c = out.contracts["contracts/SealedClear.sol"].SealedClear;
mkdirSync(join(root, "artifacts"), { recursive: true });
writeFileSync(
  join(root, "artifacts/SealedClear.json"),
  JSON.stringify({ abi: c.abi, bytecode: "0x" + c.evm.bytecode.object }, null, 2),
);
console.log(`compiled SealedClear: deployed bytecode ${(c.evm.deployedBytecode.object.length / 2)} bytes, ABI entries ${c.abi.length}`);
console.log("artifact: artifacts/SealedClear.json");

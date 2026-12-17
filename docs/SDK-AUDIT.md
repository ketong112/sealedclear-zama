# SDK audit before install, 18 Dec 2026

Measured first, installed second, and only what local work needs.

| Package | Pinned | Unpacked size | Install scripts | Decision |
| --- | --- | --- | --- | --- |
| @fhevm/solidity | 0.14.9 | about 379 KB | none in tarball | installed, needed to compile |
| solc | 0.8.28 | about 9.3 MB | none used, install scripts ignored | installed for compile |
| @zama-fhe/sdk | 3.9.2 | about 8.8 MB | none in tarball | optional dependency, not installed locally |
| @fhevm/sdk, transitive | 0.13.9 | about 70 MB | not audited for install | not installed, size is the reason |

Findings:

- Maintainer for the Zama packages is the zama-fhe-bot account, repository
  points at the zama-ai GitHub organisation, licence BSD-3-Clause-Clear.
- No preinstall, install, or postinstall script exists in the @zama-fhe/sdk
  or @fhevm/solidity tarballs. Local install still used ignore-scripts.
- Network endpoints in the SDK chain presets are the expected ones: the
  shared testnet relayer, the mainnet relayer, and public RPC endpoints per
  chain. The bscTestnet preset points at the testnet relayer and the BSC
  testnet RPC, chain 97, with no API key needed on testnet.
- The SDK can send usage labels on relayer requests by default. Our client
  config sets telemetry to off, so nothing extra leaves the browser.
- Version skew is real. BSC config exists in @fhevm/solidity 0.14.9. The
  older 0.11.1 and 0.13.4 lines have no BSC config. The published Hardhat
  plugin expects the older line, and its alpha line targets 0.13. That is
  why there is no local FHE mock run and no alpha dependency in this build.
- Alpha and beta dist tags exist for the SDK. We pinned the latest stable
  3.9.2 exactly and did not use them.

Exfiltration verdict: nothing unexpected found in the audited tarballs.
The remaining trust is the designed one, ciphertext and decryption requests
go to the Zama relayer and threshold KMS under ACL rules.

# SealedClear website (local only, not deployed)

Public URL: [isi sesudah approval]

## Run locally
```
cd zama
npm run serve
# open http://127.0.0.1:4173/index.html
```
Or any static server from this folder. A server is needed because
`index.html` imports `./src/engine.mjs` as an ES module.

Verified locally 18 Dec 2026: `index.html` served HTTP 200 and its only
local reference, `./src/engine.mjs`, exists. No external assets.

## Files to deploy (static, after approval only)
- `index.html`
- `src/engine.mjs` (must keep the `src/` path relative to index.html)

Nothing else is required by the page. Do not deploy `node_modules/`,
`scripts/live-demo.mjs`, or any key file.

## Honest label on the page
The page runs the local mirror of the contract rules, not FHE in the
browser. The live FHE proof is the BSC testnet contract
0xAcC6aC572126FD5e888FAd24776263F2DAd475b1 (see docs/LIVE-PROOF.md).

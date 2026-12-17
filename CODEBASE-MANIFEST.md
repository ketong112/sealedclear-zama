# Codebase manifest (ready to push, NOT pushed)

## Included
- README.md, WEBSITE.md, APPROVAL.md, CODEBASE-MANIFEST.md
- X-DRAFT-FINAL.md, SUBMISSION-DRAFT-FINAL.md
- index.html, src/engine.mjs, src/zama-client.mjs
- contracts/SealedClear.sol, artifacts/SealedClear.json
- test/contract.test.mjs, test/engine.test.mjs
- scripts/compile.mjs, scripts/demo.mjs, scripts/live-demo.mjs,
  scripts/render-video.py
- docs/DEMO-SCRIPT.md, docs/LIVE-PROOF.md, docs/SDK-AUDIT.md,
  docs/SUBMISSION-DRAFT.md, docs/X-DRAFT.md, docs/live-proof.json
- package.json, package-lock.json, .gitignore
- video/sealedclear-pitch.mp4, video/frame-5.png, video/frame-35.png,
  video/frame-55.png

## Excluded (see .gitignore)
- node_modules/
- .env, .env.*, *.key, *.pem, burn-key.json, **/burn-key*
- video/_slides/ (render intermediates)
- Anything outside this folder, including any external key file that
  scripts/live-demo.mjs may read at runtime. No key file is in this folder.

## Secret scan (18 Dec 2026, included text files only)
Patterns checked: PEM private key blocks, assigned private key / API key /
secret / password / mnemonic values, AWS keys, GitHub tokens.
Result: CLEAN, no hits. No secret values were read or printed.
Note: scripts/live-demo.mjs writes ephemeral bidder keys to /tmp at
runtime (mode 0600); that is runtime behaviour, not a secret in the repo.
Review that script again before any public push.

## README check
README.md already has install, compile, test, demo and serve commands:
`npm install --ignore-scripts --omit=optional`, `npm run compile`,
`npm test`, `npm run demo`, `npm run serve`.

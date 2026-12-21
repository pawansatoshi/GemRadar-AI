# Issue #14 · Gemini integration

Branch `integration/netlify-pr12-reconciled` and main both started at `d0c5e937e0c0f44efa63e2e5cd4357160c3c29b6` (PR #12, including `f3a4854`). The source archive SHA-256 is `b908b9b3d0ca8fe0cb9d828fa13c23126121f650254896b44b61798e199dad7e`.

- G14 preserves the published Netlify theme, responsive navigation, provider attribution, roadmap-only GRADAR Earn, public versus Elite review wording, install guidance, connectivity notice, manifest and preview routes. See [design notes](NETLIFY-RECOVERY.md).
- The exported backend matches main. Keep the existing priority scheduler and finalized scan recovery. No PR #13 provider changes, production state changes or new service calls.
- Keep the PR #12 offline fallback in `src/client/sw.js`. The additional brand-folder worker would cache navigations under a shared root key. Use the original public expiry rules and require a current eligible decision plus qualification on legacy views.
- No merge, deployment, flag activation or live messaging. Live chain coverage, provider usage, freshness, security failures and Cloudflare billing remain unmeasured in this integration. Review CI and the draft before authorizing any release.

Local Node 24 with `NODE_OPTIONS=--experimental-strip-types` passed `npm run lint`, `npm run build`, and `node --test --test-isolation=none test/*.test.mjs` (336/336). Regression coverage includes both snapshot formats. Browser verification runs via `scripts/verify-alpha-browser.mjs` in the draft PR. Next action is to check the workflow for the branch head. Roll back by reverting the G14 integration commit on this branch.

G14 code commit `2b51535252cecd437aee95fc6cdf1e4ed36cdfac` passed local Chromium at all 12 sizes from 320×640 through 2560×1440, including 844×390 landscape. Use the PR checks for Firefox and WebKit.

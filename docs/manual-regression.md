# Manual Regression Checklist (K4)

Run before each demo or release build on a physical Android device (`360×800 dp`) and small-screen layout (`320×568 dp`).

- [ ] Install fresh build (`npx expo run:android --device` or EAS APK) and verify Instrument Sans + JetBrains Mono fonts render.
- [ ] **Community navigation:** SHELTERS · REQUEST · MY STATUS tabs switch cleanly; prototype disclaimer banner stays pinned on all Community screens.
- [ ] **Community shelters:** Hero numeral equals total open beds in list; filters (`FAMILY`, `ACCESSIBLE`) and closed-last ordering work; closed shelters cannot be selected for request.
- [ ] **GPS denied / manual pin:** Denying location permission shows `DROP A PIN MANUALLY` and `SETTINGS`; manual pin completes flow without GPS.
- [ ] **Report mode:** Choosing `FOR SOMEONE ELSE` snaps pin to coarse cell and displays `APPROXIMATE LOCATION ONLY`; no name/photo inputs.
- [ ] **Consent gating & double-tap:** `CONFIRM LOCATION` stays disabled until consent checkbox is checked; rapid double-tap on `SUBMIT REQUEST` reuses the same `Idempotency-Key` and creates one request.
- [ ] **Network failure:** Forced timeout / offline on submit keeps user on Review with `NOT SENT · NOTHING IS RESERVED` and `RETRY`.
- [ ] **Role guard:** Community user deep-linking to `/coordinator` is redirected back to `/community`.
- [ ] **Coordinator verify & plan:** Verify request assigns urgency (`LOW..CRITICAL`) and mode; Generate Plan shows `PROPOSALS DO NOT HOLD BEDS UNTIL APPROVED`; explanation panel shows solver-derived data only.
- [ ] **409 stale plan:** Triggering `stale-plan` preset in Dev Panel shows `PLAN IS STALE — DATA CHANGED` with `REFRESH` and `RE-OPTIMIZE`, never silent approval.
- [ ] **Shelter closure:** Closing a shelter with active commitments shows affected count, marks commitments `NEEDS REVIEW`, and does not silently reroute in-transit groups.
- [ ] **Responder flow:** `MARK PICKED UP` → `MARK ADMITTED` requires confirmation sheet; `FLAG_SECURE` prevents screenshots on pickup screen.
- [ ] **Map attribution & privacy:** Grayscale basemap shows provider attribution footer; public map shows shelters only (no people markers).
- [ ] **Accessibility & small screen:** TalkBack spot check reads full sentences on cards/buttons; 320 dp layout collapses 3-col grids to 2 cols; font scale 1.3 shows no clipped hero numerals or truncated tab labels.

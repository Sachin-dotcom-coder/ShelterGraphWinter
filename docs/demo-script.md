# Demo Script & Pre-Flight Checklist (L5)

## Device Pre-Flight Checklist
- Battery ≥ 60%, screen brightness 80%, Do Not Disturb ON, system font scale `1.0` (default).
- Airplane mode OFF; run `adb reverse tcp:8000 tcp:8000` (if using local mock backend) or verify `EXPO_PUBLIC_USE_MOCKS=true`.
- Reset mock state from `/dev/panel` -> `RESET MOCK DATA & FLAGS`.
- Keep fallback screen recording ready on device.

## 140-Second Mobile Walkthrough Segment
1. **0:00–0:30 · Community Request & Privacy (`COMMUNITY`):**
   - Show prototype disclaimer banner, `BEDS AVAILABLE NEARBY` hero numeral, and `LIST | MAP` shelter browsing.
   - Tap `REQUEST ASSISTANCE` -> show GPS / manual pin location confirmation, explicit consent gate (`CONFIRM LOCATION` disabled until checked), group size stepper (`02`), and `PENDING VERIFICATION` truthful status (no false rescue animation).
2. **0:30–1:05 · Coordinator Verification & Optimization (`COORDINATOR`):**
   - Switch to `COORDINATOR` role -> Queue tab shows incoming request. Tap row -> verify with urgency `HIGH` and `ASSISTED` mode.
   - Switch to `PLAN` tab -> `GENERATE PLAN` -> inspect `PROPOSALS DO NOT HOLD BEDS UNTIL APPROVED` + `EXPLAIN` panel (solver travel, capacity, rejected alternatives).
   - Approve assignment; optionally trigger `stale-plan` preset (`409`) to demonstrate `PLAN IS STALE — DATA CHANGED` -> `RE-OPTIMIZE`.
3. **1:05–1:35 · Responder Execution (`RESPONDER`):**
   - Switch to `RESPONDER` -> Tasks tab (`PICK UP · GROUP OF 02`), protected pickup coordinates (`FLAG_SECURE`), `MARK PICKED UP` -> confirmation sheet -> `MARK ADMITTED`.
4. **1:35–2:20 · Shelter Closure & Resilience Lab (`COORDINATOR` → `LAB`):**
   - In `SHELTERS` tab, tap `CLOSE SHELTER` -> show affected commitment count -> `CONFIRM CLOSURE` -> `NEEDS REVIEW` strip appears without silent rerouting.
   - Open `RESILIENCE LAB` -> point out persistent `SIMULATION · SEED 4821` strip, step through events (`DEMAND SURGE`, `SHELTER CLOSED`), and show Greedy vs. Optimized hairline table with inverted winning cells.

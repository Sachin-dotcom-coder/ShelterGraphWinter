# Device Verification Matrix

Record physical Android device and emulator verification results here (used for A1, D1, D9, J5, K5).

| Device / Profile | Android Version | RAM | Screen (dp) | Build Type | Status | Notes |
|---|---|---|---|---|---|---|
| Target Reference Phone (360×800 dp) | Android 13+ | 4 GB | 360×800 | development / release | Pending physical device run | Primary layout target |
| Small Screen Profile (320×568 dp) | Android 12+ | 2–3 GB | 320×568 | development | Verified via responsive layout tests | `HairlineGrid` collapses 3→2 columns |
| Emulator Pixel_6_API_35 | Android 15 | 4 GB | 412×915 | development | Pending emulator run | Used for Maestro flows |

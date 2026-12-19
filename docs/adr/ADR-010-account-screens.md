# ADR-010: Account, Onboarding, Settings, and Alerts

- **Status:** Accepted
- **Date:** 2026-12-19
- **Decisions:**
  - **D1 (No Paid Features):** Paid plans, checkout, payment flows, and entitlements are not part of the app. All features are free; alert areas are free preferences.
  - **D2 (Admin-Created Accounts):** Cognito uses `AllowAdminCreateUserOnly`, so there is no self-sign-up. Welcome offers **Sign in**, **Explore as guest**, **Need an account?** (info screen), and (in demo/dev builds) **Try the demo**.
  - **D3 (Guest Mode):** Guests can browse public shelters (`GET /shelters`) and read tips. Requesting help or reporting prompts sign-in.
  - **D4 (Login Method):** Cognito Hosted UI with Authorization Code + PKCE (`sheltergraph://auth/callback`).
  - **D5 (Profile & Settings Placement):** Tab bars stay unchanged. A profile avatar button in `TopAppBar` opens `/account/profile`, which links to Settings and Alert areas.
  - **D6 (Notifications):** Baseline uses in-app alerts and polling. Remote push (`expo-notifications`) is deferred (P2).
  - **D7 (Storage Boundaries):** Auth tokens live in `expo-secure-store`. Preferences, favorites, alert areas, onboarding state, and local profile live in `AsyncStorage`. Precise coordinates are never persisted.
  - **D8 (No Billing):** The app stores no plan or billing state and includes no checkout or payment functionality.

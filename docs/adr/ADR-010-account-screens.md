# ADR-010: Account, Onboarding, Settings, and Demo Subscription Screens

- **Status:** Accepted
- **Date:** 2026-12-19
- **Decisions:**
  - **D1 (Humanitarian Subscription):** Never charge for help. Subscription screens cover free alert subscriptions and optional **demo-only** Supporter/Organization plans. All shelter discovery, requests, status, directions, and coordinator/responder core loops remain free forever.
  - **D2 (Admin-Created Accounts):** Cognito uses `AllowAdminCreateUserOnly`, so there is no self-sign-up. Welcome offers **Sign in**, **Explore as guest**, **Need an account?** (info screen), and (in demo/dev builds) **Try the demo**.
  - **D3 (Guest Mode):** Guests can browse public shelters (`GET /shelters`) and read tips. Requesting help or reporting prompts sign-in.
  - **D4 (Login Method):** Cognito Hosted UI with Authorization Code + PKCE (`sheltergraph://auth/callback`).
  - **D5 (Profile & Settings Placement):** Tab bars stay unchanged. A profile avatar button in `TopAppBar` opens `/account/profile`, which links to Settings and Plans.
  - **D6 (Notifications):** Baseline uses in-app alerts and polling. Remote push (`expo-notifications`) is deferred (P2).
  - **D7 (Storage Boundaries):** Auth tokens live in `expo-secure-store`. Preferences, favorites, onboarding state, demo subscription, and local profile live in `AsyncStorage`. Precise coordinates are never persisted.
  - **D8 (Demo Pricing):** Free (₹0), Supporter (₹49/mo), Organization (₹499/mo), labeled "Demo" throughout.

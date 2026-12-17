# Android development

Install the locked app dependencies with `npm ci` from `app/`. Copy
`app/.env.example` to the ignored `app/.env.local` and set the HTTPS API
stage URL and public Cognito configuration from the stack outputs.

Run `npx expo run:android --device` from `app/` with an authorized Android
device or emulator. The development client supports the native secure
storage and the `sheltergraph://auth/callback` redirect. Use the matching
registered logout URI `sheltergraph://auth/logout`.

The synthetic demo preserves the existing product scaffold. A real sign-in
requires the Cognito stack and an active membership for the account.

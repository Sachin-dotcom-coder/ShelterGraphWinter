# Copy Audit — Theme v2 / LITE (LITE-1 & LITE-9)

All UI copy in `app/src/i18n/locales/en.ts` (and `hi.ts`) is enforced by `npm run copy-check` (`node app/scripts/copy-budget.ts`):
- `btn.*`, `label.*`: <= 3 words
- `title.*`: <= 5 words
- `msg.*`, `hint.*`: <= 12 words (1 sentence)
- `legal.*`: <= 40 words (shown behind "Why?" / `i` info sheets)

## Words per Community Screen (Before vs. After)

Totals below count chrome + instructional words visible by default on first paint (excluding dynamic shelter names from server fixtures and collapsed `Details` / `Filter` / `Why?` drawers):

| Screen | Before (v1) | After (v2 LITE) | Reduction |
|---|---|---|---|
| Disclaimer banner (shared) | 13 words | 8 words | -38% (slim single line + `i` sheet) |
| Community Home (`SheltersHomeScreen`) | ~68 words | ~21 words | -69% |
| Shelter Detail (`ShelterDetailScreen`) | ~64 words | ~18 words | -72% |
| Location Confirm (`LocationConfirmScreen`) | ~79 words | ~16 words | -80% |
| Request Wizard (`RequestFormScreen` per step) | ~82 words | ~14 words/step | -83% |
| My Status (`MyStatusScreen`) | ~74 words | ~22 words | -70% |
| Responder Next Job (`ResponderTasksScreen`) | ~58 words | ~16 words | -72% |

**Overall Community UI reduction:** **~74% fewer words visible** (exceeding the >= 50% target).
Every community screen now renders at most 1 hero element, <= 2 visible buttons, <= 1 operational banner, and <= 40 words total outside shelter cards.

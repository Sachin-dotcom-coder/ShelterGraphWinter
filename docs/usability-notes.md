# 3-Second Usability Notes (LITE-9)

Method: Reviewed each simplified v2 screen layout (`SheltersHomeScreen`, `ShelterDetailScreen`, 4-step `RequestFormScreen`, `MyStatusScreen`, `ResponderTasksScreen`) against the 3-second comprehension rubric (max 1 hero, <= 2 primary/secondary buttons, <= 1 banner, <= 40 words visible, max 3 facts per card).

| Screen | Primary User Action Perceived in <3s | Notes |
|---|---|---|
| Community Home | Check total open beds (`42 beds free nearby`) or tap `Get help` / `Report` | Nearest 3 shelter cards keep 3 facts (`name`, `Open` pill, `3.2 km · 12 beds free`); filters tucked cleanly into the `Filter` sheet. |
| Shelter Detail | Tap `Get help here` or open `Directions` | Route estimate, suitability, and bed-hold disclaimer sit behind `Details` so core facts are instant. |
| Request Wizard Step 1 | Tap `Me` or `Someone else` -> `Next` | Large full-contrast icon tiles eliminate small segmented text. |
| Request Wizard Step 2 | Tap `+` / `-` to set group size -> `Next` | Single focused numeric stepper. |
| Request Wizard Step 3 | Pick optional needs (`Family`, `Accessible`, `Medical`, `Women`) or `Skip` | Zero mandatory extra fields; urgency remains coordinator-assigned after verification. |
| Request Wizard Step 4 | Confirm pin, read 1 consent sentence, check `I agree`, tap `Send request` | `Why?` opens full retention policy without cluttering the consent box. |
| My Status | Read status headline + 1 honest sentence (`Waiting to check`) | Horizontal 5-dot stepper highlights current step only; IDs/version sit under `Details`. |
| Responder Next Job | See `Pick up N people` + shelter -> tap `Picked up` / `Dropped at shelter` | Confirmation sheet still requires 2-step tap with 1s lock against accidental taps. |

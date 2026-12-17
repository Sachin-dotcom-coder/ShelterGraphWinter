# ShelterGraph 88-Hour Hackathon Timeline (IST)

| Milestone | Window | Gate / Deliverable |
|---|---|---|
| **H6 Go / No-Go** | H0–H6 | Shared contracts locked; greedy-loses counterexample verified in optimizer; AWS/routing spike path confirmed; Expo mobile app + mock API integration running |
| **H24 First Integrated Placement** | H6–H24 | CP-SAT placement solver integrated behind `POST /plans`; DynamoDB schema + transactions deployed to `ap-south-1`; mobile app renders shelters, requests, and proposed assignments |
| **H44 Closure + Approval E2E** | H24–H44 | Atomic `POST /plans/{id}/approve` with `version` conflict handling; `POST /shelters/{id}/closure` triggers uncommitted replanning; replay comparison + mobile responder `PATCH /assignments/{id}` working end-to-end |
| **H64 Feature Freeze** | H44–H64 | Reproducible greedy-vs-CP-SAT benchmarks complete; concurrency/failure tests passing; mobile unit & integration suite green |
| **Submission & Demo** | H64–H88 | Stabilize AWS deployment, record 3-minute demo video, verify README/disclosures, tear down non-demo test stacks, and rest |

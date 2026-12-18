// Exercise the mobile application's actual TypeScript client against the dev API.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createApiClient, ApiClientError } from "../app/src/api/client.ts";

let input = "";
for await (const chunk of process.stdin) input += chunk;
const configuration = JSON.parse(input);
for (const role of ["COMMUNITY", "COORDINATOR", "RESPONDER"]) {
  const token = configuration.tokens[role];
  let refreshed = false;
  const client = createApiClient(configuration.baseUrl, fetch, {
    tokenProvider: async (forceRefresh) => {
      assert.equal(forceRefresh, true);
      refreshed = true;
      return token;
    },
  });
  const membership = await client.getMembership("invalid-acceptance-token");
  assert.equal(refreshed, true);
  assert.equal(membership.role, role);
  if (role === "COORDINATOR") {
    const state = await client.getCoordinatorState(token);
    assert.equal(typeof state.snapshotVersion, "number");
  } else if (role === "RESPONDER") {
    assert.ok(Array.isArray(await client.getMyAssignments(token)));
  } else {
    await assert.rejects(
      client.getCoordinatorState(token),
      (error) => error instanceof ApiClientError && error.status === 403,
    );
  }
  console.log(`PASS mobile TypeScript client: ${role} authentication and 401 refresh retry`);
}

if (configuration.allowWrites) {
  let discarded = false;
  const client = createApiClient(configuration.baseUrl, async (url, init) => {
    const response = await fetch(url, init);
    if (!discarded && init?.method === "POST" && response.status === 201) {
      discarded = true;
      await response.body?.cancel();
      throw new TypeError("Injected lost response after server commit");
    }
    return response;
  });
  const payload = {
    source: "COMMUNITY",
    groupSize: 1,
    requirements: ["general"],
    coarseCoordinates: { lat: 28.6, lng: 77.2 },
  };
  const context = {
    accessToken: configuration.tokens.COMMUNITY,
    idempotencyKey: "lost-response-" + randomUUID(),
  };
  await assert.rejects(
    client.createRequest(payload, context),
    (error) => error instanceof ApiClientError && error.status === 0,
  );
  const recovered = await client.createRequest(payload, context);
  assert.equal(discarded, true);
  assert.equal(recovered.status, "PENDING_VERIFICATION");
  assert.deepEqual(await client.createRequest(payload, context), recovered);
  console.log("PASS mobile TypeScript client: injected lost-response recovery and stable receipt replay");
}

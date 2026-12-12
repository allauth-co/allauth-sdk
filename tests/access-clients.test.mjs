import assert from "node:assert/strict";
import test from "node:test";
import { createAllAuthClient } from "@allauth/js";
import { createAllAuthProxy, createAllAuthServer } from "@allauth/server";

test("current portable packages expose account and organization controls", () => {
  const prior = globalThis.window;
  try {
    globalThis.window = { location: new URL("https://app.example.test") };
    const client = createAllAuthClient();
    for (const operation of [
      client.registration.request, client.registration.accept,
      client.deviceAccounts.list, client.deviceAccounts.switch, client.deviceAccounts.remove,
      client.organization.enrollment.discover, client.organization.enrollment.review,
      client.organization.accessKeys.create, client.organization.accessKeys.rotate,
      client.agentTasks.list, client.agentTasks.decide, client.agentTasks.revoke,
      client.issueTemplateToken
    ]) assert.equal(typeof operation, "function");
  } finally {
    if (prior === undefined) delete globalThis.window;
    else globalThis.window = prior;
  }
});

test("the server rejects missing machine or billing credentials before network requests", async () => {
  const { machines, billing } = createAllAuthServer({
    project: "reports-development",
    fetch: async () => assert.fail("unexpected network request")
  });
  await assert.rejects(machines.issue({
    audience: "a0000000-0000-4000-8000-000000000003", scopes: ["reports:read"]
  }), TypeError);
  await assert.rejects(billing.guard({ userId: "test" }, { plan: "team" }), TypeError);
});

test("machine authentication and usage signing stay outside the browser proxy", async () => {
  const appOrigin = "https://app.example.test";
  const proxy = createAllAuthProxy({
    appOrigin, project: "sample-development", proxySecret: "b".repeat(64)
  });
  for (const path of ["machines", "tenant-billing/usage", "agent/execute"]) {
    const response = await proxy(new Request(appOrigin + "/api/allauth/" + path, {
      method: "POST", headers: { origin: appOrigin }, body: "{}"
    }));
    assert.equal(response.status, 404);
  }
});

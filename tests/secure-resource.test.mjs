import assert from "node:assert/strict";
import test from "node:test";
import { createAllAuthMcpResource, createAllAuthProxy } from "@allauth/server";
import { createAllAuthClient } from "@allauth/js";

test("published clients bind organization reads without changing the account", () => {
  const prior = globalThis.window;
  try {
    globalThis.window = { location: new URL("https://app.example.test") };
    const { organization } = createAllAuthClient();
    assert.throws(() => organization.forTab(""));
    assert.equal(organization.forTab("a").organizationId, "a");
    assert.equal(organization.forTab("b").organizationId, "b");
  } finally {
    if (prior === undefined) delete globalThis.window;
    else globalThis.window = prior;
  }
});

test("MCP metadata advertises the exact resource and authentication is required", async () => {
  const resource = "https://tools.example.test/mcp";
  const service = createAllAuthMcpResource({
    issuer: "https://issuer.example.test", resource,
    clientId: "tools", clientSecret: "local-fixture", allowedClients: ["agent"],
    scopes: ["profile"], fetch: async () => assert.fail("no credentials sent")
  });
  assert.equal((await service.metadata().json()).resource, resource);
  const result = await service.authorize(new Request(resource), ["profile"]);
  assert.equal(result.ok, false);
  assert.equal(result.response.status, 401);
  assert.ok(result.response.headers.get("www-authenticate").includes(service.metadataUrl));
});

test("satellites must use exact HTTPS origins", () => {
  assert.throws(() => createAllAuthProxy({
    project: "example-development", appOrigin: "https://app.example.test",
    proxySecret: "a".repeat(64),
    satellite: { primaryOrigin: "https://app.example.test", satelliteOrigins: ["https://*.example.test"] }
  }), /satellite origins/);
});

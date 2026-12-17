// libs/webhook-auth.js: protection of /api/revalidate (Strapi webhook)
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { checkWebhook } from "../libs/webhook-auth.js";

const SECRET = "s".repeat(20) + "0123456789abcdefXYZ"; // 39 characters
let ipCounter = 0;
let ip;

const req = ({ auth, query = "", from = ip } = {}) =>
    new Request(`https://chempol.co.uk/api/revalidate/${query}`, {
        method: "POST",
        headers: { "cf-connecting-ip": from, ...(auth !== undefined ? { authorization: auth } : {}) },
    });

beforeEach(() => {
    process.env.REVALIDATE_SECRET = SECRET;
    process.env.ADMIN_TOKEN = "admin-token-value-that-must-not-work-0000";
    ip = `198.51.100.${(ipCounter += 1)}`;
    globalThis.__revalidateAccepted.length = 0;
});

test("accepts only Authorization: Bearer <REVALIDATE_SECRET>", () => {
    assert.deepEqual(checkWebhook(req({ auth: `Bearer ${SECRET}` })), { ok: true });
    assert.equal(checkWebhook(req({ auth: `bearer   ${SECRET}` })).ok, true);
});

test("refuses the secret in the link, a wrong secret, no header and ADMIN_TOKEN", () => {
    assert.equal(checkWebhook(req({ query: `?token=${SECRET}` })).status, 401);
    assert.match(checkWebhook(req({ query: `?token=${SECRET}` })).reason, /in the link/);
    assert.equal(checkWebhook(req({ auth: "Bearer wrong" })).status, 401);
    assert.equal(checkWebhook(req({ auth: `Bearer ${process.env.ADMIN_TOKEN}` })).status, 401);
    assert.equal(checkWebhook(req({ auth: SECRET })).status, 401, "without the Bearer prefix");
    assert.equal(checkWebhook(req()).status, 401);
});

test("the reason never contains the secret", () => {
    const result = checkWebhook(req({ auth: `Bearer ${SECRET}x` }));
    assert.equal(result.reason.includes(SECRET), false);
});

test("missing or short REVALIDATE_SECRET: everything refused with 503", () => {
    process.env.REVALIDATE_SECRET = "";
    assert.equal(checkWebhook(req({ auth: "Bearer " })).status, 503);
    process.env.REVALIDATE_SECRET = "short";
    assert.equal(checkWebhook(req({ auth: "Bearer short" })).status, 503);
});

test("an IP is blocked after 10 refused requests, even with the right secret; others are not", () => {
    for (let i = 0; i < 10; i += 1) assert.equal(checkWebhook(req({ auth: "Bearer guess" })).status, 401);
    assert.equal(checkWebhook(req({ auth: "Bearer guess" })).status, 429);
    assert.equal(checkWebhook(req({ auth: `Bearer ${SECRET}` })).status, 429, "blocked IP");
    assert.equal(checkWebhook(req({ auth: `Bearer ${SECRET}`, from: "203.0.113.250" })).ok, true, "Strapi's IP still works");
});

test("at most 300 accepted requests a minute", () => {
    for (let i = 0; i < 300; i += 1) assert.equal(checkWebhook(req({ auth: `Bearer ${SECRET}` })).ok, true);
    assert.equal(checkWebhook(req({ auth: `Bearer ${SECRET}` })).status, 429);
});

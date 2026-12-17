import "server-only";

/*
  Protection of /api/revalidate (the Strapi webhook).

  Only a request carrying the secret in a header is accepted:
      Authorization: Bearer <REVALIDATE_SECRET>
  Strapi sends exactly this header with every webhook when its own .env has
  WEBHOOK_TOKEN=<the same value> (strapi config/server.js: webhooks.defaultHeaders).

  - A secret in the link (?token=...) is never accepted, so the address can't be shared, bookmarked,
    found in a log or opened in a browser.
  - The secret has its own variable (REVALIDATE_SECRET), separate from ADMIN_TOKEN, at least 32
    characters, compared in constant time.
  - Abuse: after 10 refused requests from one IP in 10 minutes, that IP gets 429 for the rest of the
    window without any check; accepted requests are limited to 300 a minute (a Strapi bulk publish sends one webhook per entry,
    and each is repeated twice internally).
*/
import { createHash, timingSafeEqual } from "node:crypto";

const MIN_SECRET_LENGTH = 32;
const FAIL_LIMIT = 10;
const FAIL_WINDOW_MS = 10 * 60 * 1000;
const OK_LIMIT = 300;
const OK_WINDOW_MS = 60 * 1000;

// on globalThis so the counters survive module reloads in one server process
const failures = (globalThis.__revalidateFailures ||= new Map()); // ip -> [timestamps]
const accepted = (globalThis.__revalidateAccepted ||= []); // timestamps

const digest = (value) => createHash("sha256").update(String(value)).digest();

export function webhookSecret() {
    return String(process.env.REVALIDATE_SECRET ?? "").trim();
}

export function requestIp(request) {
    return (
        request.headers.get("cf-connecting-ip") ||
        request.headers.get("x-real-ip") ||
        (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
        "unknown"
    );
}

const recent = (list, windowMs, now) => {
    while (list.length && list[0] <= now - windowMs) list.shift();
    return list;
};

/*
  Returns { ok: true } or { ok: false, status, error, reason } (reason is for the log; never the secret).
*/
export function checkWebhook(request) {
    const now = Date.now();
    const ip = requestIp(request);

    const ipFailures = recent(failures.get(ip) || [], FAIL_WINDOW_MS, now);
    if (ipFailures.length >= FAIL_LIMIT) {
        failures.set(ip, ipFailures);
        return { ok: false, status: 429, error: "Too many requests", reason: `blocked IP ${ip} (too many refused requests)` };
    }

    const refuse = (reason) => {
        ipFailures.push(now);
        failures.set(ip, ipFailures);
        // keep the map small
        if (failures.size > 5000) failures.delete(failures.keys().next().value);
        return { ok: false, status: 401, error: "Unauthorized", reason: `${reason}, IP ${ip}` };
    };

    const secret = webhookSecret();
    if (secret.length < MIN_SECRET_LENGTH) {
        return { ok: false, status: 503, error: "Webhook not configured", reason: `REVALIDATE_SECRET missing or shorter than ${MIN_SECRET_LENGTH} characters in .env` };
    }

    const header = request.headers.get("authorization") || "";
    const sent = /^bearer\s+/i.test(header) ? header.replace(/^bearer\s+/i, "").trim() : "";
    if (!sent) return refuse(new URL(request.url).searchParams.has("token") ? "secret in the link (not accepted)" : "no Authorization header");
    if (!timingSafeEqual(digest(sent), digest(secret))) return refuse("wrong secret");

    if (recent(accepted, OK_WINDOW_MS, now).length >= OK_LIMIT) {
        return { ok: false, status: 429, error: "Too many requests", reason: "more than 300 webhooks in one minute" };
    }
    accepted.push(now);
    failures.delete(ip);
    return { ok: true };
}

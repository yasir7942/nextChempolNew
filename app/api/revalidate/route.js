import { writeFile, appendFile } from "fs/promises";
import { join } from "path";
import fs from "fs";
import path from "path";
import { NextResponse, after } from "next/server";
import { revalidatePath } from "next/cache";
import { flattenAttributes } from "@/libs/data-utils";
import { checkOrigin, syncRedirects } from "@/libs/redirects/sync";
import { revalidateBoth, revalidateLocales, revalidateProductSearch, revalidateSite, revalidateVideoPages } from "@/libs/revalidate-pages";
import { revalidateSitemaps, revalidateWholeSite } from "@/libs/revalidate-site";
import { getPublishedTranslations } from "@/app/[lang]/data/loader";
import { checkWebhook, webhookSecret } from "@/libs/webhook-auth";

const STRAPI_API_URL = process.env.NEXT_PUBLIC_ADMIN_BASE_URL + ""; // direct strapi api call

const logFilePath = join(process.cwd(), "strapi-webhooks.log");

const locales = ["en", "ar", "es"];

// Strapi can send the webhook a moment before the change can be read from its API: "Save" sends
// entry.update for the draft before "Publish", and the publish webhook can arrive before Strapi has
// finished writing. A page rebuilt in that moment keeps the old data for an hour, so the same pages
// are refreshed again after these delays (in the background, after the webhook has been answered).
const RECHECK_DELAYS_MS = [5000, 20000];
const RECHECK_HEADER = "x-revalidate-recheck";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const REDIRECT_MODELS = ["redirection-url", "redirection-urls", "redirects"];
// Content whose pages can be redirect destinations
const DESTINATION_MODELS = ["post", "product", "product-category"];

// Shown in the header menu or footer of every page (categories, office addresses)
const SITE_WIDE_MODELS = ["all", "product-category", "contact", "contact-us"];

// Strapi single types (no slug) and the page they feed: "" is the home page
const SINGLE_TYPE_PAGES = {
    "home-page": "",
    "about-us": "about-us",
    "faq-page": "faq",
    "blog-page": "blog",
    "search-page": "search",
    "lubricant-additives-uae": "lubricant-additives-manufacturers-in-uae",
    "lubricant-additives-saudia": "lubricant-additives-supplier-in-saudi-arabia",
};

export const runtime = "nodejs";
export const dynamic = "force-dynamic";


// Every request (Strapi webhook or a manual run) must carry "Authorization: Bearer <REVALIDATE_SECRET>";
// ?token= in the link is not accepted. Details in libs/webhook-auth.js. A refused request is logged
// (never the secret), because a refused Strapi webhook means content changes never reach the site.
async function authorize(req, kind) {
    const check = checkWebhook(req);
    if (check.ok) return null;

    // the 429 of a blocked IP is not logged each time (a spammer would fill the log)
    if (check.status !== 429 || check.reason.startsWith("more than")) {
        const line = `[${new Date().toISOString()}] Revalidate REFUSED (${check.status}, ${check.reason}) - ${kind} ignored\n`;
        console.warn(line.trim());
        await logRequest(line);
    }
    return NextResponse.json({ success: false, error: check.error }, { status: check.status, headers: corsHeaders });
}

// Any add / update / delete of a redirect: rebuild the live redirects after responding
function scheduleRedirectSync(model, { force = false } = {}) {
    after(() => syncRedirects({ trigger: `webhook:${model}`, force }));
    return NextResponse.json(
        { success: true, model, redirects: "sync scheduled", now: Date.now() },
        { status: 202, headers: corsHeaders }
    );
}





// Function to log requests
async function logRequest(message) {
    try {
        await appendFile(logFilePath, message, "utf8");
    } catch (error) {
        console.error("Error writing to log file:", error);
        await writeFile(logFilePath, message, "utf8");
    }
}


async function getProductCategoryBySlug(locale, slug) {
    try {
        // Fetch product data by slug (populate category relation)
        /*  const response = await fetch(`${STRAPI_API_URL}/api/products?filters[slug][$eq]=${slug}&populate=product_categories`, {
              headers: { "Content-Type": "application/json" },
              cache: "no-store", // Ensure fresh data
          });  */

        const url = `${STRAPI_API_URL.replace(/\/+$/, "")}/api/products` +
            `?filters[slug][$eq]=${encodeURIComponent(slug)}` +
            `&locale=${encodeURIComponent(locale)}` +
            `&populate[product_categories][fields][0]=slug`;

        console.log("Fetching product category by slug:", url);



        const res = await fetch(url, {
            headers: { "Content-Type": "application/json" },
            cache: "no-store",
        });
        if (!res.ok) throw new Error("Failed to fetch product");

        const { data } = await res.json();
        if (!data?.length) throw new Error("Product not found");

        const prod = flattenAttributes(data)[0];

        // Strapi 5 returns the relation as an array, Strapi 4 as { data: [] }
        const categories = Array.isArray(prod.product_categories) ? prod.product_categories : prod.product_categories?.data || [];
        return categories[0]?.slug ?? null;
    } catch (e) {
        console.error(e);
        return null;
    }
}


// Function to log requests
async function revalidate(req, model, slug, documentId = "") {

    try {

        // The secret is checked by GET/POST (authorize, libs/webhook-auth.js) before this runs

        // Enable CORS
        const headers = {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type",
        };

        if (req.method === "OPTIONS") {
            return new NextResponse(null, { headers });
        }

        if (SITE_WIDE_MODELS.includes(model)) {
            // header menu / footer content is on every page; same as the admin "Revalidate from Strapi" button
            revalidateWholeSite();
        }
        else if (model == 'post') {
            console.log("revalidate post");
            revalidateLocales(""); // for homepage
            revalidateLocales("blog");
            if (slug) revalidateLocales(`blog/${slug}`);
            // every blog post shows the latest posts; every category page shows its posts, topped up with the latest
            revalidatePath("/[lang]/blog/[slug]", "page");
            revalidatePath("/[lang]/product-category/[pcategory]", "page");
            revalidateSitemaps(); // a post added or removed changes the sitemaps
        }
        else if (model == 'product') {
            revalidateProductSearch(); // search bar and search page
            revalidateSitemaps(); // a product added or removed changes the sitemaps
            // other product pages show this product (name and image) under "Related Products":
            // mark every product page outdated; each one is rebuilt on its next visit
            revalidatePath("/[lang]/product/[slug]", "page");
            // every language version lists the others as hreflang links, so all of them are refreshed,
            // also a translation with its own slug
            const translations = documentId ? await getPublishedTranslations("products", documentId) : null;
            for (const loc of locales) {
                for (const pageSlug of new Set([slug, translations?.[loc]].filter(Boolean))) {
                    revalidateBoth(`/${loc}/product/${pageSlug}/`);
                }
                let categorySlug = slug ? await getProductCategoryBySlug(loc, slug) : null;
                if (categorySlug) revalidateBoth(`/${loc}/product-category/${categorySlug}/`);
            }
        }
        else if (model == 'video') {
            console.log("revalidate video");
            revalidateVideoPages(); // home pages, videos pages and sitemaps
        }
        else if (SINGLE_TYPE_PAGES[model] !== undefined) {
            // single types (home-page, about-us...) have no slug: refresh the page they feed
            revalidateLocales(SINGLE_TYPE_PAGES[model]);
            if (model == 'home-page') revalidateBoth("/");
        }
        else if (slug) {
            revalidateLocales(slug);
        }
        else {
            // unknown content without a slug: refresh everything rather than nothing
            revalidateSite();
        }





        return NextResponse.json(
            {
                success: true, revalidated: true,
                now: Date.now(), message: "Revalidated All Data'"
            },
            { headers }
        );
    } catch (error) {
        console.error("Error Revalidate:", error);
        return NextResponse.json(
            { success: false, error: error.message },
            { status: 500 }
        );
    }
}

// ✅ Handle CORS
// Called server to server only (Strapi, curl): no CORS headers, so no browser page can call it
const corsHeaders = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" };

// ✅ Handle OPTIONS request (Prevents 405 Error)
export async function OPTIONS() {
    return new Response(null, { status: 204, headers: corsHeaders });
}

// ✅ Handle GET request
// Manual run, for an admin with server access (opening the link in a browser is refused: no header):
//   curl -H "Authorization: Bearer $REVALIDATE_SECRET" "https://chempol.co.uk/api/revalidate/?model=all"
//   ... ?model=redirection-url[&force=1]   rebuild the live redirects
// The admin panel's "Revalidate from Strapi" button does not use this route (app/api/admin/cache).
export async function GET(req) {
    const denied = await authorize(req, "manual request");
    if (denied) return denied;

    try {
        const { searchParams } = new URL(req.url);
        const model = searchParams.get("model") || "all";

        // ?model=redirection-url[&force=1]: rebuild the live redirects (force re-checks every destination)
        if (REDIRECT_MODELS.includes(model)) {
            await logRequest(`[${new Date().toISOString()}] Revalidate Manual - redirects sync (${model})  \n`);
            return scheduleRedirectSync(model, { force: searchParams.get("force") === "1" });
        }

        const logMessage = `[${new Date().toISOString()}] Revalidate Manual - All Revalidate Done  \n`;



        await revalidate(req, "all", "");

        await logRequest(logMessage);


        return new Response(JSON.stringify({ message: "GET request received" }), {
            status: 200,
            headers: { "Content-Type": "application/json", ...corsHeaders },
        });
    } catch (error) {
        console.error("Error handling GET request:", error);
        return new Response(JSON.stringify({ error: "Error handling GET request" }), {
            status: 500,
            headers: corsHeaders,
        });
    }
}

// ✅ Handle POST request
export async function POST(req) {
    const denied = await authorize(req, "webhook");
    if (denied) return denied;

    try {

        const body = await req.json();
        const model = body?.model || body?.event || "";
        const slug = body?.entry?.slug ?? body?.data?.slug ?? body?.slug ?? "";
        const documentId = body?.entry?.documentId ?? body?.data?.documentId ?? "";

        if (REDIRECT_MODELS.includes(model)) {
            await logRequest(`[${new Date().toISOString()}] Revalidate Auto -  redirects sync (${model}) \n`);
            return scheduleRedirectSync(model);
        }


        /* if (body) {
             return NextResponse.json(
                 { Er: "Do not Call Direct Trigger", success: false },
                 { status: 306 }
             );
         }
 */
        const logMessage = `[${new Date().toISOString()}] Revalidate Auto -  Revalidate: ${model} : ${slug} \n`;
        console.log(logMessage);


        await revalidate(req, model, slug, documentId);

        // A delayed repeat (see below): only the refresh, nothing scheduled again
        if (req.headers.get(RECHECK_HEADER) === "1") {
            return NextResponse.json({ success: true, recheck: true, model, slug }, { headers: corsHeaders });
        }

        // Once more after Strapi has surely saved the change (see RECHECK_DELAYS_MS). Sent as a new request
        // to this server, because revalidatePath has no effect inside after().
        after(async () => {
            for (const ms of RECHECK_DELAYS_MS) {
                await sleep(ms);
                try {
                    await fetch(`${checkOrigin()}/api/revalidate/`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json", Authorization: `Bearer ${webhookSecret()}`, [RECHECK_HEADER]: "1" },
                        body: JSON.stringify(body),
                        cache: "no-store",
                    });
                } catch (error) {
                    console.error("Revalidate recheck failed:", error?.message || error);
                }
            }
        });

        // A page was added or removed: redirects pointing to it may become valid or broken
        if (slug && DESTINATION_MODELS.includes(model)) {
            after(() => syncRedirects({ trigger: `webhook:${model}`, recheck: slug }));
        }


        await logRequest(logMessage);




        return new Response(JSON.stringify({ message: "POST request received", model, slug }), {
            status: 200,
            headers: { "Content-Type": "application/json", ...corsHeaders },
        });
    } catch (error) {
        console.error("Error handling POST request:", error);
        return new Response(JSON.stringify({ error: "Error handling POST request" }), {
            status: 500,
            headers: corsHeaders,
        });
    }
}

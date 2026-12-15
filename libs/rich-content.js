// Helpers for Strapi rich content: "blocks" fields (BodyDataParse) and CKEditor HTML fields (RichHtmlContent).
import { getFileUrl } from "@/libs/helper";

// Strapi blocks (rich text): true when there is any text or an image. An emptied field can still hold
// an empty paragraph, which would otherwise leave a blank gap on the page.
export function hasBlocksContent(node) {
    if (Array.isArray(node)) return node.some(hasBlocksContent);
    if (!node || typeof node !== "object") return false;
    if (node.type === "image" && node.image?.url) return true;
    return Boolean(String(node.text ?? "").trim()) || hasBlocksContent(node.children);
}

// Elements that are content even without text (an image, a table with empty cells, a line)
const NON_TEXT_CONTENT = /<(img|table|hr|video|audio|picture|svg)\b/i;

// CKEditor HTML as plain text (meta description fallback, empty check)
export function htmlToText(html) {
    return String(html ?? "")
        .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;|&#160;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;|&apos;/gi, "'")
        .replace(/\s+/g, " ")
        .trim();
}

// CKEditor HTML ready to render, or "" when it has no visible content (empty field, "<p>&nbsp;</p>").
// The HTML is written by logged-in Strapi editors; as a safety net, tags and attributes that can run
// code are removed. Relative Strapi upload links (/uploads/...) point to the Strapi server.
export function prepareRichHtml(html) {
    let out = String(html ?? "").trim();
    if (!out) return "";

    out = out
        .replace(/<!--[\s\S]*?-->/g, "")
        // code and page-level tags, with their content
        .replace(/<(script|style|iframe|object|embed|noscript|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, "")
        // the same tags left unclosed, and other tags that do not belong in page content
        .replace(/<\/?(script|style|iframe|object|embed|noscript|template|link|meta|base|form|input|button|textarea|select)\b[^>]*>/gi, "")
        // event handlers (onclick=...) and srcdoc
        .replace(/\s(on[a-z]+|srcdoc)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
        // javascript:/vbscript:/data: links
        .replace(/\s(href|src|xlink:href|action|formaction)\s*=\s*(["']?)\s*(javascript|vbscript|data):[^"'\s>]*\2/gi, ' $1="#"');

    if (!htmlToText(out) && !NON_TEXT_CONTENT.test(out)) return "";

    const base = getFileUrl("/uploads/").slice(0, -"/uploads/".length);
    return out
        .replace(/\s(src|href|srcset)\s*=\s*("([^"]*)"|'([^']*)')/gi, (match, attr, quoted, dq, sq) => {
            const value = dq ?? sq ?? "";
            const fixed = value.replace(/(^|[\s,])\/uploads\//g, `$1${base}/uploads/`);
            return ` ${attr}="${fixed.replace(/"/g, "&quot;")}"`;
        })
        // images below the description load when scrolled to
        .replace(/<img\b(?![^>]*\bloading=)/gi, '<img loading="lazy" decoding="async"');
}

import Script from "next/script";

// Google Tag Manager for the public site (used by app/[lang]/layout.js and app/(home)/layout.js;
// the /admin pages are not tracked). GA4 (G-NYMMEC7K6G) is configured INSIDE this container,
// so the site must not load gtag.js / GA4 on its own as well (that would count every visit twice).
// The ID is public (it appears in every page), so it is kept here rather than in .env.
export const GTM_ID = "GTM-N77NPQ39";

// Seconds after the page has fully loaded at which GTM starts anyway, for a visitor who only reads
const GTM_FALLBACK_SECONDS = 5;

/*
  Google's official GTM snippet (inside load()): records the "gtm.js" start event (needed for the
  Page View / Initialization triggers) and loads the container asynchronously.
  It runs on the visitor's first scroll, tap, click, key press or mouse move, or GTM_FALLBACK_SECONDS
  after the page has loaded, whichever comes first. GTM + GA4 take 1-4 s of main-thread work on a
  mobile phone; loading them at once delayed the page's main image and gave PageSpeed scores in the
  60s. The dataLayer exists from the start, so events pushed before GTM loads (libs/track.js: forms,
  WhatsApp) are queued and sent when it loads. A visitor who leaves within the first seconds without
  touching the page is not counted.
*/
const GTM_SNIPPET = `(function(w,d,s,l,i){w[l]=w[l]||[];var done=false,ev=['scroll','pointerdown','keydown','touchstart','mousemove','wheel'];
function load(){if(done)return;done=true;ev.forEach(function(e){w.removeEventListener(e,load,{passive:true})});
w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);}
ev.forEach(function(e){w.addEventListener(e,load,{passive:true,once:true})});
function later(){setTimeout(load,${GTM_FALLBACK_SECONDS * 1000})}
if(d.readyState==='complete')later();else w.addEventListener('load',later,{once:true});
})(window,document,'script','dataLayer','${GTM_ID}');`;

// "afterInteractive": the small loader above is installed once the page is interactive.
export default function GoogleTagManager() {
    return <Script id="google-tag-manager" strategy="afterInteractive" dangerouslySetInnerHTML={{ __html: GTM_SNIPPET }} />;
}

// For visitors with JavaScript turned off: Google's <noscript> iframe, placed right after <body> opens
export function GoogleTagManagerNoScript() {
    return (
        <noscript>
            <iframe
                src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
                height="0"
                width="0"
                style={{ display: "none", visibility: "hidden" }}
                title="Google Tag Manager"
            />
        </noscript>
    );
}

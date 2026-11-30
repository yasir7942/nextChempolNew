// utils/metadata.js
import { validateCanonicalSlug } from "@/libs/helper";
import { i18n } from "@/i18n.config";

export async function generateMetadata({ type, path, params, lang = "en", translations }) {

  // langaue need to add in metadata

  const {
    pageTitle,
    pageSlug,
    pageDescription,
    seoTitle,
    seoDescription,
    rebotStatus,
    canonicalLinks,
    dataPublishedTime,
    category,
    image,
    imageAlternativeText,
    imageExt,

  } = params;



  const finalSeoTitle = seoTitle?.trim() ? seoTitle : pageTitle;
  const finalSeoDescription = seoDescription?.trim() ? seoDescription : pageDescription;
  const finalRebotStatus = rebotStatus !== true;  // rebotStatus ture means prevent Indexing
  const autoCanonicalSlug = path + pageSlug + "/";
  const manualCanonicalSlug = validateCanonicalSlug(canonicalLinks?.trim());
  const canonicalLink = process.env.NEXT_PUBLIC_BASE_URL + `/${lang}` + (canonicalLinks?.trim() ? manualCanonicalSlug : autoCanonicalSlug);
  const finalImageText = imageAlternativeText ? imageAlternativeText : finalSeoTitle;

  /*
    hreflang links. Static pages exist in every language, so all are listed. Product, blog and category
    pages pass `translations` ({ locale: slug } of their published language versions, from Strapi):
    only those languages are listed, so no link points to a missing translation (a 404).
  */
  const ownPath = canonicalLinks?.trim() ? manualCanonicalSlug : autoCanonicalSlug;
  const languages = {};
  for (const loc of i18n.locales) {
    if (translations && loc !== lang && !translations[loc]) continue;
    const localePath = loc === lang || !translations ? ownPath : path + translations[loc] + "/";
    languages[loc] = process.env.NEXT_PUBLIC_BASE_URL + `/${loc}` + localePath;
  }
  // default for languages the site does not have: the English page, when there is one
  if (languages.en) languages["x-default"] = languages.en;




  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_BASE_URL),
    title: finalSeoTitle,
    description: finalSeoDescription,
    ...((type === "product" || type === "blog") ? { category } : {}),
    robots: {
      index: finalRebotStatus,
      follow: finalRebotStatus,
    },
    alternates: {
      canonical: canonicalLink,
      languages,
    },
    openGraph: {
      images: [
        {
          "url": image,
          "alt": finalImageText,
          "type": imageExt
        }
      ],
      locale: lang,
      url: canonicalLink,    //here shoud be page url
      type: type === 'blog' ? 'article' : 'website',     // for blog show  article
      publishedTime: dataPublishedTime,
    },

  };




}




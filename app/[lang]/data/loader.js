import { flattenAttributes } from "@/libs/data-utils";
import qs from 'qs';

let baseUrl = process.env.NEXT_PUBLIC_API_BASE_URL;
let appMode = process.env.NEXT_PUBLIC_MODE;
let cacheSystem = "";
if (appMode == "dev") {
  cacheSystem = "no-cache";
}


export async function fetchData(path, filter) {

  const authToken = null;
  const header =
  {
    method: "GET",
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Content-Type": "application/json",
      "Strapi-Response-Format": "v4",
      Authorization: `Bearer ${authToken}`,
    },
    cache: cacheSystem,

  }
  const url = new URL(path, baseUrl);
  url.search = filter;

  // show API links
  // console.warn(url.href);

  try {

    const response = await fetch(url.href, authToken ? header : {});
    const data = await response.json();

    const flattenedData = flattenAttributes(data);
    //
    // console.log(flattenedData)

    return flattenedData;
  } catch (error) {
    console.log(error);
  }
}


// Same request as fetchData, but returns null on any HTTP, JSON or network failure
// instead of an error body, so callers can tell "Strapi failed" from "no data".
// Used by the redirect sync and the admin reports, which must never act on a failed read.
export async function fetchDataOrNull(path, filter) {
  const url = new URL(path, baseUrl);
  if (filter) url.search = filter;

  try {
    const response = await fetch(url.href, { cache: "no-store" });
    const contentType = response.headers.get("content-type") || "";
    const bodyText = await response.text();

    if (!response.ok || !contentType.includes("application/json")) {
      console.error("STRAPI FETCH FAILED:", url.href, response.status, contentType, bodyText.slice(0, 500));
      return null;
    }

    return flattenAttributes(JSON.parse(bodyText));
  } catch (error) {
    console.error("STRAPI FETCH FAILED:", url.href, error?.message || error, error?.cause?.code || "");
    return null;
  }
}


export async function getHomePage(lang) {

  const blogBlockQuery = qs.stringify({
    locale: lang,
    populate: ['homeBlock', 'homeBlock.image', 'banner.webBanner', 'banner.mobileBanner', 'seo.schema', 'faq'],

  });

  let homePage = await fetchData("home-page", blogBlockQuery);

  return homePage
}


export async function getVideosLimitedData(pageSize = 4) {

  const videoBlockQuery = qs.stringify({
    sort: 'youtubePublishedAt:desc',
    pagination: {
      page: 1,
      pageSize
    },
    populate: ['image'],
  });

  return await fetchData("videos", videoBlockQuery);

}

export async function getPostPage() {

  const blogBlockQuery = qs.stringify({

    populate: ['banner.webBanner', 'banner.mobileBanner', 'seo.schema'],

  });


  let blogPage = await fetchData("blog-page", blogBlockQuery);

  return blogPage
}

export async function getSearchPage(lang) {

  const blogBlockQuery = qs.stringify({
    locale: lang,
    populate: ['banner.webBanner', 'banner.mobileBanner', 'seo.schema'],

  });


  let searchPage = await fetchData("search-page", blogBlockQuery);

  return searchPage
}

// Posts for the blog block of a product category page: the posts selected in the category first,
// then the latest posts to fill up to `minimum`. With `minimum` or more selected, only the selected ones.
export async function getCategoryPosts(lang, categorySlug, minimum = 4) {
  const populate = ['seo', 'featureImage', 'seo.schema'];

  const selectedQuery = qs.stringify({
    locale: lang,
    sort: 'PostDate:desc',
    filters: { product_category: { slug: { $eq: categorySlug } } },
    pagination: { page: 1, pageSize: 100 },
    populate,
  });
  const selected = (await fetchData("posts", selectedQuery))?.data ?? [];
  if (selected.length >= minimum) return { data: selected };

  const latestQuery = qs.stringify({
    locale: lang,
    sort: 'PostDate:desc',
    filters: selected.length ? { id: { $notIn: selected.map((post) => post.id) } } : undefined,
    pagination: { page: 1, pageSize: minimum - selected.length },
    populate,
  });
  const latest = (await fetchData("posts", latestQuery))?.data ?? [];
  return { data: [...selected, ...latest] };
}

export async function getPostLimitedData(lang) {

  const blogBlockQuery = qs.stringify({
    locale: lang,
    sort: 'PostDate:desc',
    pagination: {
      page: 1,
      pageSize: 4
    },
    populate: ['seo', 'featureImage', 'seo.schema'],
  });

  return await fetchData("posts", blogBlockQuery);

}

/*
export async function geProductCategdddddddddoryLeftMenu(lang) {  //delete

  const blogBlockQuery = qs.stringify({
    locale: lang,
    sort: ['index'],
    populate: ['image', 'products', 'seo.schema'],
  });
  return await fetchData("product-categories", blogBlockQuery);

}

*/


export async function geProductCategoryLeftMenu(lang) {
  const pageSize = 100;
  let page = 1;
  let allCategories = [];

  while (true) {
    // build a paginated query
    const query = qs.stringify({
      locale: lang,
      sort: ['index'],
      populate: ['image', 'products', 'seo.schema'],
      pagination: {
        page,
        pageSize,
      },
    }, { encodeValuesOnly: true });

    // fetch this page
    const res = await fetchData('product-categories', query);
    const { data = [], meta } = res;

    allCategories.push(...data);

    // stop when we've fetched every page
    if (!meta?.pagination || page >= meta.pagination.pageCount) {
      break;
    }

    page++;
  }

  return { data: allCategories };
}


export async function getProductsByCategory(lang, category, currentPage, pageSize) {

  const PAGE_SIZE = pageSize;

  const blogBlockQuery = qs.stringify({
    locale: lang,
    filters: {
      product_categories: {
        slug: {
          $eq: category,
        },
      },
    },
    populate: ['productImage', 'product_categories', 'product_categories.banner.webBanner', 'product_categories.faq', 'product_categories.banner.mobileBanner', 'seo.schema'],
    pagination: {
      pageSize: PAGE_SIZE,
      page: currentPage,
    },
  });


  return await fetchData("products", blogBlockQuery);
}

export async function geGridCategoybyProduct() {

  const blogBlockQuery = qs.stringify({
    populate: ['banner.webBanner', 'banner.mobileBanner', 'seo.schema'],
  });


  return await fetchData("grid-category-page", blogBlockQuery);

}


export async function getSingleProduct(lang, slug) {

  const blogBlockQuery = qs.stringify({

    locale: lang,
    filters: {

      slug: {
        $eq: slug,
      },

    },
    populate: ['productImage', 'seo', 'seo.schema', 'productSchema', 'productSchema.reviews',
      'related_products.productImage', 'product_categories', 'TDSFile', 'MSDSFile',
      'table', 'faq', 'Dosage'],
  });


  return await fetchData("products", blogBlockQuery);

}


export async function geProductsByGroup(productSlug, groupSlug) {

  const blogBlockQuery = qs.stringify({

    filters: {
      product_group: {
        slug: {
          $eq: groupSlug,
        },
      },
      $and: [
        {
          slug: {
            $ne: productSlug,
          },
        },
      ],


    },
    populate: ['productImage', 'seo.schema'],



    pagination: {
      pageSize: 20,
      page: 1,
    },

  });


  // 
  return await fetchData("products", blogBlockQuery);

}







export async function geProductsBySearchAdvance(lang, query) {


  const searchProductQuery = qs.stringify({
    locale: lang,
    filters: {
      $or: [
        { title: { $containsi: query } }, // product_categories
        { product_categories: { title: { $containsi: query } } }
      ],
    },
    populate: ['productImage', 'product_categories', 'seo.schema'],
    pagination: {
      pageSize: 18,
      page: 1,
    },
  });

  return await fetchData("products", searchProductQuery);
}

export async function getBlogPage(lang) {

  const blogBlockQuery = qs.stringify({
    locale: lang,
    populate: ['banner.webBanner', 'banner.mobileBanner', 'seo.schema'],

  });


  let blogPage = await fetchData("blog-page", blogBlockQuery);

  return blogPage
}

export async function getPosts(lang, currentPage, pageSize) {

  const PAGE_SIZE = pageSize;
  const blogBlockQuery = qs.stringify({
    locale: lang,
    sort: 'PostDate:desc',
    filters: {},
    populate: ['featureImage', 'seo.schema'],


    pagination: {
      pageSize: PAGE_SIZE,
      page: currentPage,
    },

  });


  return await fetchData("posts", blogBlockQuery);

}


export async function geSinglePost(lang, slug) {

  const blogBlockQuery = qs.stringify({
    locale: lang,
    filters: {
      slug: {
        $eq: slug,
      },

    },
    populate: ['featureImage', 'seo', 'seo.schema', 'post_categories', 'faq'],
  });


  return await fetchData("posts", blogBlockQuery);

}



export async function getAboutPage(lang) {

  const blogBlockQuery = qs.stringify({
    locale: lang,
    populate: ['aboutus.image', 'overValues', 'coreValue.image', 'overVisson.image', 'ourMission.image', 'qualities', 'qualities.image', 'seo.schema'],

  });

  let aboutPage = await fetchData("about-us", blogBlockQuery);
  return aboutPage
}


export async function getLubricantAddtives(lang) {

  const lubBlockQuery = qs.stringify({
    locale: lang,
    populate: ['text1', 'text2', 'textimage1', 'textimage1.image', 'whyUs', 'faq', 'seo', 'seo.schema'],

  });
  let lubricantAddtives = await fetchData("lubricant-additives-uae", lubBlockQuery);

  return lubricantAddtives
}

// Saudi Arabia landing page: same fields and layout as the UAE page (Strapi single type lubricant-additives-saudia)
export async function getLubricantAddtivesSaudia(lang) {

  const lubBlockQuery = qs.stringify({
    locale: lang,
    populate: ['text1', 'text2', 'textimage1', 'textimage1.image', 'whyUs', 'faq', 'seo', 'seo.schema'],

  });

  return await fetchData("lubricant-additives-saudia", lubBlockQuery);
}


export async function getFaqPage(lang) {

  const faqBlockQuery = qs.stringify({
    locale: lang,
    populate: ['faq', 'seo', 'seo.schema'],
  });
  let faqPage = await fetchData("faq-page", faqBlockQuery);
  return faqPage
}



export async function getContactUsPageData(lang) {

  const conatcBlockQuery = qs.stringify({
    locale: lang,
    populate: ['addressBook', 'seo', 'seo.schema'],
  });
  return await fetchData("contact", conatcBlockQuery);

}


export async function getAllProductsSlug(lang = 'en') {
  const pageSize = 100;
  let page = 1;
  let allData = [];
  let hasNextPage = true;

  while (hasNextPage) {
    // Build the query string with pagination params
    const query = qs.stringify(
      {
        locale: lang,
        fields: ['slug', 'updatedAt'],
        // a product without a category has no page (404), so keep it out of the sitemap
        filters: { product_categories: { id: { $notNull: true } } },
        'pagination[page]': page,
        'pagination[pageSize]': pageSize,
      },
      { encodeValuesOnly: true, arrayFormat: 'repeat' }
    );

    // Fetch one batch of products
    const response = await fetchData('products', query);
    const { data, meta } = response;

    // Accumulate the slugs
    allData = allData.concat(data);

    // Determine if there’s another page
    const pagination = meta?.pagination;
    hasNextPage = pagination && pagination.page < pagination.pageCount;
    page++;
  }

  // Return in the same shape as your original helper
  return { data: allData };
}


export async function getAllPostSlug(lang = 'en') {
  const pageSize = 100;
  let page = 1;
  let allData = [];
  let hasNextPage = true;

  while (hasNextPage) {
    // build Strapi query string
    const query = qs.stringify(
      {
        locale: lang,
        fields: ['slug', 'updatedAt'],
        'pagination[page]': page,
        'pagination[pageSize]': pageSize,
      },
      { encodeValuesOnly: true, arrayFormat: 'repeat' }
    );

    // fetch one “page” of posts
    const response = await fetchData('posts', query);
    const { data, meta } = response;

    // add them to our accumulator
    allData = allData.concat(data);

    // check if there are more pages
    const pagination = meta?.pagination;
    hasNextPage = pagination && pagination.page < pagination.pageCount;
    page++;
  }

  return { data: allData };
}


/*
  The published language versions of one Strapi document (a product, post or product category):
  { en: "slug", es: "slug" }. Only languages whose page exists: published, and for a product with a
  category (the product page is a 404 without one). Drafts, unpublished and deleted translations
  are not returned. null when Strapi could not be read.
*/
export async function getPublishedTranslations(collection, documentId) {
  if (!documentId) return null;

  const query = qs.stringify({
    locale: '*',
    fields: ['slug', 'locale'],
    filters: {
      documentId: { $eq: documentId },
      ...(collection === 'products' ? { product_categories: { id: { $notNull: true } } } : {}),
    },
    pagination: { pageSize: 10 },
  }, { encodeValuesOnly: true });

  const response = await fetchData(collection, query);
  if (!Array.isArray(response?.data)) return null;

  return Object.fromEntries(
    response.data.filter((item) => item?.slug && item?.locale).map((item) => [item.locale, item.slug])
  );
}


export async function geAllProductCategorySlug() {

  const blogBlockQuery = qs.stringify({
    fields: "slug",
  });
  return await fetchData("product-categories", blogBlockQuery);
}


export async function getProductCategory(lang, slug) {



  const blogBlockQuery = qs.stringify({
    locale: lang,
    filters: {

      slug: {
        $eq: slug,
      },
    },
    populate: ['image', 'banner', 'banner.webBanner', 'banner.mobileBanner', 'seo', 'seo.schema', 'faq', 'CategoryTabel', 'CategoryTabel.product'],

  });
  return await fetchData("product-categories", blogBlockQuery);
}


export async function getProductCategoryList() {

  const blogBlockQuery = qs.stringify({
    filters: {
    },
    populate: ['products', 'products.productImage', 'products.TDSFile', 'products.MSDSFile'],

  });
  return await fetchData("product-categories", blogBlockQuery);
}


// Every redirect saved in Strapi (all pages), for libs/redirects/sync.js.
// Throws when Strapi doesn't answer, so the sync keeps the last good redirects.
export async function getRedirectLinks() {

  let allRecords = [];
  let page = 1;
  const pageSize = 100;
  let hasMore = true;

  while (hasMore) {
    const blogBlockQuery = qs.stringify({
      filters: {},
      populate: [],
      pagination: {
        pageSize,
        page,
      },
    });

    const response = await fetchDataOrNull("redirection-urls", blogBlockQuery);

    if (!response) {
      throw new Error(`Strapi did not return redirect data (page ${page}). Check that the API is up and redirection-urls is public.`);
    }

    const records = response.data || [];
    allRecords = allRecords.concat(records);

    if (response.meta && response.meta.pagination) {
      const { pageCount, page: currentPage } = response.meta.pagination;
      hasMore = currentPage < pageCount;
    } else {
      // no pagination info: a short page is the last one
      hasMore = records.length === pageSize;
    }

    page++;
  }

  return allRecords;
}


// All product categories with their products and media, for /admin/product-report
// (English; Chempol categories are flat, there is no parent/child relation)
export async function getReportProductCategoryList() {

  const blogBlockQuery = qs.stringify({
    locale: "en",
    sort: ['index'],
    populate: ['image', 'banner', 'banner.webBanner', 'banner.mobileBanner', 'products', 'products.productImage', 'products.TDSFile', 'products.MSDSFile', 'products.seo', 'products.faq', 'products.table'],
    pagination: {
      pageSize: 100,
      page: 1,
    },
  });

  return await fetchDataOrNull("product-categories", blogBlockQuery);
}


// Number of posts linked to each product category: Map of category documentId -> count, or null when Strapi fails
export async function getCategoryPostCounts() {
  const query = qs.stringify({
    locale: "en",
    fields: ['slug'],
    populate: { posts: { count: true } },
    pagination: { pageSize: 100, page: 1 },
  });

  const response = await fetchDataOrNull("product-categories", query);
  if (!response) return null;

  return new Map((response.data || []).map((item) => [item.documentId, Number(item.posts?.count ?? 0)]));
}


// Every published product in one language, keyed by documentId (all translated fields), for the
// translation status in the admin product report. Returns null when Strapi fails.
export async function getProductsByLocaleForReport(locale) {
  const byDocumentId = new Map();

  for (let page = 1; ; page++) {
    const query = qs.stringify({
      locale,
      // product_categories (ids only): a product's page in this language is live only when this language's version has a category
      populate: { seo: true, faq: true, table: true, product_categories: { fields: ['slug'] } },
      pagination: { pageSize: 100, page },
    });

    const response = await fetchDataOrNull("products", query);
    if (!response) return null;

    for (const entry of response.data || []) byDocumentId.set(entry.documentId, entry);
    if (page >= (response.meta?.pagination?.pageCount || 1)) return byDocumentId;
  }
}


// All products without a category (every page). Returns an array, or null when Strapi fails.
export async function getUncategorizedProducts() {
  const products = [];

  for (let page = 1; ; page++) {
    const BlockQuery = qs.stringify({
      locale: "en",
      filters: {
        product_categories: {
          $null: true,
        },
      },
      populate: ['productImage', 'TDSFile', 'MSDSFile', 'seo', 'faq', 'table'],
      pagination: { pageSize: 100, page },
    });

    const response = await fetchDataOrNull("products", BlockQuery);
    if (!response) return null;

    products.push(...(response.data || []));
    if (page >= (response.meta?.pagination?.pageCount || 1)) return products;
  }
}

export async function getProductCategoryForHome(lang) {

  const blogBlockQuery = qs.stringify({
    locale: lang,
    fields: ['title', 'slug'],
    sort: ['index'],

  });
  return await fetchData("product-categories", blogBlockQuery);
}


export async function getPostBySearch(lang, query) {

  const searchPostQuery = qs.stringify({
    locale: lang,
    filters: {
      $or: [
        { title: { $containsi: query } },
        { post_categories: { title: { $containsi: query } } },
        { seo: { seoDesctiption: { $containsi: query } } }
      ],
    },
    populate: ['seo', 'featureImage', 'post_categories', 'seo.schema'],
    pagination: {
      pageSize: 10,
      page: 1,
    },
  });

  return await fetchData("posts", searchPostQuery);
}


export async function getCertifcateCategories() {

  const certificateBlockQuery = qs.stringify({

    populate: ['logo', 'certificates', 'certificates.certificateImages', 'certificates.certificatePdf', 'seo.schema'],
    pagination: {
      pageSize: 1000,
      page: 1,
    },

  });
  return await fetchData("certificate-categories  ", certificateBlockQuery);

}



export async function getCertificateApprovalPage() {

  const blogBlockQuery = qs.stringify({

    populate: ['banner.webBanner', 'banner.mobileBanner', 'seo', 'seo.schema'],

  });


  let approvalPage = await fetchData("certificate-and-approval", blogBlockQuery);

  return approvalPage
}


export async function geAllRedirectionUrl() {

  const UrllockQuery = qs.stringify({

    fields: ['soruce', 'destination']

  });
  return await fetchData("redirection-url", UrllockQuery);

}
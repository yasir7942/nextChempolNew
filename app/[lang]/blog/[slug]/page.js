import DescriptionContent from "../../components/elements/description-content";
import { htmlToText } from "@/libs/rich-content";
import SEOSchema from "../../components/elements/seo-schema";
import BlogContainer from "../../components/layout/blog-container";
import PaddingContainer from "../../components/layout/padding-container";
import { geSinglePost, getAllPostSlug, getPublishedTranslations } from "../../data/loader";
import { buildBlogPosting, buildBreadcrumbList, buildFaqPage, pageUrl } from "@/libs/schema/entity";
import { getFirstDescriptionText, getImageUrl, validateCanonicalSlug } from "@/libs/helper";
import { generateMetadata as generatePageMetadata } from "@/libs/metadata";
import Image from "next/image";
import { cache } from 'react';
import { notFound } from "next/navigation";
import Breadcrumbs from "../../components/elements/breadcrumbs";
import { getDictionary } from "@/libs/getDictionary";
import { i18n } from "@/i18n.config";
import { cookies } from "next/headers";
import FAQs from "../../components/layout/Faqs";
import SingleTab from "../../components/layout/SingleTab";

// Cache the geSinglePost function
const cachedGeSinglePost = cache(geSinglePost);

export async function generateMetadata(props) {
  const params = await props.params;
  const lang = params?.lang || 'en';
  const postData = await cachedGeSinglePost(lang, params.slug);



  if (!postData || !postData.data[0]) {
    notFound();

  }

  const metadataParams = {
    pageTitle: postData.data[0].title,
    pageSlug: postData.data[0].slug,
    seoDescription: getFirstDescriptionText(postData.data[0].description),
    seoTitle: postData.data[0].seo?.seoTitle,
    seoDescription: postData.data[0]?.seo?.seoDesctiption ?? "",
    rebotStatus: postData.data[0].seo?.preventIndexing,
    canonicalLinks: postData.data[0].seo?.canonicalLinks,
    dataPublishedTime: postData.data[0].publishedAt,
    category: postData.data[0]?.post_categories[0]?.title,
    image: process.env.NEXT_PUBLIC_ADMIN_BASE_URL + postData.data[0].featureImage.url,
    imageAlternativeText: postData.data[0].featureImage?.alternativeText,
    imageExt: postData.data[0].featureImage?.mime,
  };


  // hreflang only to the languages this post is published in
  const translations = (await getPublishedTranslations("posts", postData.data[0].documentId)) ?? {};
  const metaData = await generatePageMetadata({ type: "blog", path: "/blog/", params: metadataParams, lang: lang, translations });


  return metaData;
}


// app/[lang]/blog/[slug]/page.js

// Called once per language from the [lang] layout.
export async function generateStaticParams({ params: parentParams }) {

  try {
    const locales = parentParams?.lang ? [parentParams.lang] : i18n.locales;
    const params = [];

    for (const locale of locales) {
      //console.log(`→ fetching slugs for locale="${locale}"`);
      const response = await getAllPostSlug(locale);
      const posts = response.data || [];
      // console.log(`   ↳ got ${posts.length} posts for ${locale}`);

      for (const post of posts) {
        params.push({ lang: locale, slug: post.slug });
      }
    }

    // console.log(`✅ generateStaticParams done, total pages: ${params.length}`);
    return params;
  } catch (err) {
    console.error("❌ Error in generateStaticParams:", err);
    return [];
  }
}


const SingleBlogPage = async props => {
  const params = await props.params;
  const { lang } = await params || {};
  const dictionary = await getDictionary(lang);



  const postData = await cachedGeSinglePost(lang, params.slug);
  // Only entries with both a question and an answer; with none left, the FAQ section and the FAQ schema are left out
  const faq = (Array.isArray(postData.data[0]?.faq) ? postData.data[0].faq : []).filter(
    (item) => String(item?.question ?? "").trim() && String(item?.answer ?? "").trim()
  );



  if (!postData || !postData.data[0]) {
    notFound();
  }



  const breadcrumbsData = [
    { title: dictionary.navigation.home, url: `/${lang}/` },
    { title: dictionary.navigation.blog, url: `/${lang}/blog/` },
    { title: `${postData.data[0]?.title}` }
  ];

  /*
    console.log("-----------------------single post page--------------------------------------------------");
    console.dir(postData, { depth: null });
    console.log("---------------------------End-----single post------------------end-----------------------");
  */
  // description2 (CKEditor) only when description has no text
  const firstDescriptionText = getFirstDescriptionText(postData.data[0].description) || htmlToText(postData.data[0].description2).slice(0, 160);
  const seoDesctiption = postData.data[0]?.seo?.seoDesctiption?.trim() ? postData.data[0]?.seo?.seoDesctiption?.trim() : firstDescriptionText;

  // Own structured data; Strapi seo.schema is used only for other types or as fallback.
  const post = postData.data[0];

  const schemaNodes = [
    buildBlogPosting({
      post,
      lang,
      description: seoDesctiption,
      images: [
        getImageUrl(post.featureImage?.url),
        getImageUrl(post.featureImage?.formats?.thumbnail?.url),
      ],
    }),
    buildBreadcrumbList([
      { name: dictionary.navigation.home, url: pageUrl(lang) },
      { name: dictionary.navigation.blog, url: pageUrl(lang, "blog") },
      { name: post.title },
    ]),
    buildFaqPage(faq),
  ];


  return (



    <div className="relative z-10">

      <SEOSchema schemaList={post.seo?.schema} nodes={schemaNodes} />


      <div className="w-full  mt-5 h-[1px] bg-textBlue"></div>

      <PaddingContainer>

        <Breadcrumbs breadcrumbs={breadcrumbsData} />

        {/*  Post Area   2xl:w-3/4  */}
        <div className=" w-full  flex flex-col mt-20  justify-center  md:p-10 pt-0 space-y-7   ">

          <div className="W-full h-auto   " >
            <Image className="w-full h-auto " quality={100} src={getImageUrl(postData.data[0].featureImage.url)} height={1400} width={1400} alt={postData.data[0].title} />
          </div>
          <h1 className="   text-2xl md:text-3xl text-darkBlue  " >{postData.data[0].title}</h1>
          {/* description, then description2 (CKEditor); left out when both are empty */}
          <DescriptionContent
            blocks={postData.data[0].description}
            html={postData.data[0].description2}
            className="text-gray-800 font-light text-base mt-5   pr-5 md:pr-2 rich-text"
          />




          {!!faq?.length && <SingleTab heading={dictionary.navigation.faq} faqList={faq} defaultOpen />}


        </div>
      </PaddingContainer>

      <BlogContainer locale={lang} />

    </div>
  );
}

export default SingleBlogPage

import PaddingContainer from "../../components/layout/padding-container"

import SearchBar from "../../components/layout/search-bar";
import TopBanner from "../../components/layout/top-banner"
import Image from "next/image";
import { getCategoryPosts, getProductCategory, getProductsByCategory, getPublishedTranslations } from "../../data/loader";

import { PaginationComponent } from "../../components/elements/pagination";

import { generateMetadata as generatePageMetadata } from "@/libs/metadata";
import { getFirstDescriptionText, getImageUrl } from "@/libs/helper";
import { Suspense } from "react";
import SEOSchema from "../../components/elements/seo-schema";
import DescriptionContent from "../../components/elements/description-content";
import { htmlToText } from "@/libs/rich-content";
import { buildBreadcrumbList, buildCollectionPage, buildFaqPage, pageUrl } from "@/libs/schema/entity";

import FAQs from "../../components/layout/Faqs";
import CategoryTable from "../../components/layout/category-table";
import CTAcard from "../../components/layout/cta-card";
import BlogContainer from "../../components/layout/blog-container";
import { cache } from 'react';
import ProductCategoryMenuWrapper from "../../components/layout/ProductCategoryMenuWrapper";
import { notFound } from "next/navigation";
import { getDictionary } from "@/libs/getDictionary";
import { cookies } from "next/headers";
import Link from "next/link";

const pageSize = 12;

/* 
export const generateStaticParams = async () => {
 try {


   const pcategorySlugs = await geAllProductCategorySlug();
   const slugCount = pcategorySlugs?.data?.length || 0;
   let pages = Math.round(slugCount/ pageSize);
   
   if(slugCount <= pageSize)
   {
     pages = 0;
   }
   
   const paramsSlugs = pcategorySlugs?.data?.flatMap((pCat) => {
     const totalPages = pages;  

     return Array.from({ length: totalPages + 1 }, (_, i) => ({  // +1 to include the category page
       slug: pCat.slug + (i > 0 ?  "?page=" + i: ""),
      // ...(i > 0 && { page: i })   Include page only if i > 0
     }));
   });
   
 
   // console.log(paramsSlugs);
   return paramsSlugs || [];
 } catch (error) {
   console.log(error);
   throw new Error("Error Fetching generateStaticParams");
 }
}
*/




const cachedGetProductCategory = cache(getProductCategory);


export async function generateMetadata(props) {
  const params = await props.params;
  const lang = params?.lang || 'en';




  const categoryData = await cachedGetProductCategory(lang, params.pcategory);


  if (!categoryData || !categoryData.data[0]) {
    notFound();
  }

  const metadataParams = {
    pageTitle: categoryData.data[0].title,
    pageSlug: categoryData.data[0].slug,
    // description2 (CKEditor) only when description has no text
    pageDescription: getFirstDescriptionText(categoryData.data[0].description) || htmlToText(categoryData.data[0].description2).slice(0, 160),
    seoTitle: categoryData.data[0].seo?.seoTitle,
    seoDescription: categoryData.data[0].seo?.seoDesctiption,
    rebotStatus: categoryData.data[0].seo?.preventIndexing,
    canonicalLinks: categoryData.data[0].seo?.canonicalLinks,
    dataPublishedTime: categoryData.data[0].publishedAt,
    category: "",
    image: process.env.NEXT_PUBLIC_ADMIN_BASE_URL + categoryData.data[0].image?.url,
    imageAlternativeText: categoryData.data[0].image?.alternativeText,
    imageExt: categoryData.data[0].image?.mime,
  };

  // hreflang only to the languages this category is published in
  const translations = (await getPublishedTranslations("product-categories", categoryData.data[0].documentId)) ?? {};
  const metaData = await generatePageMetadata({ type: "category", path: "/product-category/", params: metadataParams, lang: lang, translations });

  // console.log("-------------------------Product Country--------------------------------");
  //console.log(metaData);

  return metaData;
}








const ProductCategory = async props => {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const { lang } = await params || {};
  const dictionary = await getDictionary(lang);




  const categoryData = await cachedGetProductCategory(lang, params.pcategory);  // use cache

  if (!categoryData || !categoryData.data[0]) {

    notFound();
  }

  const currentPage = Number(searchParams.page) || 1;
  // product show by category
  const productData = await getProductsByCategory(lang, params.pcategory, currentPage, pageSize);
  //const productData = await cachedGetingleProductCategory(params.pcategory, currentPage, pageSize);

  const categoryPosts = await getCategoryPosts(lang, params.pcategory);

  const PageCount = productData.meta.pagination.pageCount;
  const totalPage = productData.meta.pagination.total;

  const content = categoryData.data[0].description;
  // Only entries with both a question and an answer; with none left, the FAQ section and the FAQ schema are left out
  const faqs = (Array.isArray(categoryData.data[0].faq) ? categoryData.data[0].faq : []).filter(
    (item) => String(item?.question ?? "").trim() && String(item?.answer ?? "").trim()
  );

  // Structured data: category page with the products listed on this page, breadcrumb and FAQ.
  const pcategory = categoryData.data[0];

  const schemaNodes = [
    buildCollectionPage({
      lang,
      slug: pcategory.slug,
      name: pcategory.title,
      description: pcategory.seo?.seoDesctiption || getFirstDescriptionText(pcategory.description) || htmlToText(pcategory.description2).slice(0, 160),
      image: pcategory.image?.url ? getImageUrl(pcategory.image.url) : "",
      products: productData.data,
      startPosition: (currentPage - 1) * pageSize + 1,
    }),
    buildBreadcrumbList([
      { name: dictionary.navigation.home, url: pageUrl(lang) },
      { name: pcategory.title },
    ]),
    buildFaqPage(faqs),
  ];


  /*  of product category or product in arabic is missing dont show this page just move to 404 page */
  /****issue is some time arabic category not lin with arabic product that issue  hand this issue with conditions and reoslve it ** */


  // console.log("-----------------------products category--------------------------------------------------");
  //  console.dir(productData, { depth: null });
  //console.log(productData);
  //console.log("---------------------------End--------p category---------------end-----------------------");
  // console.log(productData);
  // if(productData.data.length === 0)  return  <NotFound />



  return (
    <div className=" z-10">

      <SEOSchema schemaList={pcategory.seo?.schema} nodes={schemaNodes} />

      {/* title={productData?.data[0]?.product_categories.data[0]?.title}  */}


      <TopBanner banner="/images/product-banner.jpg"
        title={productData?.data[0]?.product_categories[0]?.title || pcategory.title}
        title2={categoryData.data[0]?.seo?.seoDesctiption ? categoryData.data[0]?.seo?.seoDesctiption : ""}
        dictionary={dictionary} />



      <div className="w-full h-0 md:h-10 "></div>
      <PaddingContainer>

        {/* description, then description2 (CKEditor); left out when both are empty */}
        <DescriptionContent blocks={content} html={pcategory.description2} className="text-black font-normal text-sm  pb-10 rich-text" />

        <CategoryTable rows={pcategory.CategoryTabel} locale={lang} dictionary={dictionary} categorySlug={params.pcategory} />
        <div className="w-full h-auto flex flex-col md:flex-row     ">
          {/*  Left Menu Column  */}
          <div className="w-full md:w-3/12 lg:w-[22%] p-6 md:pl-0  overflow-hidden ">
            {/* <!-- Menu content goes here   */}
            <ProductCategoryMenuWrapper locale={lang} dictionary={dictionary} />

          </div>

          {/*  Content Area   */}
          <div className=" w-full md:w-9/12 lg:w-[78%]  flex flex-col   p-1 md:p-4 pb-3   ">
            {/*   Content area content goes here  */}
            <SearchBar locale={lang} />


            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4 gap-3 md:gap-4 mt-3   ">

              {productData.data.map((product) => (
                <div key={product.id} className=" pt-0 mt-10 relative text-center flex flex-col  justify-center">

                  <div className="w-full flex justify-center  ">
                    {product?.productImage?.url && (
                      <Link href={`/${lang}/product/${product.slug}/`}>
                        <Image
                          className="relative w-28 text-center"
                          src={getImageUrl(product.productImage.url)}
                          sizes="112px"
                          height={400}
                          width={400}
                          alt={product?.title || "Product"}
                        />
                      </Link>
                    )}

                  </div>
                  <div className="flex flex-col w-full h-full " >
                    <h2 className="uppercase text-base text-gray-700 mt-3 font-light "> <Link href={`/${lang}/product/${product.slug}/`} >
                      {product.title}</Link> </h2>

                  </div>


                </div>

              ))}

            </div>
            <Suspense fallback={null}>
              <PaginationComponent locale={lang} pageCount={PageCount} totalPage={totalPage} pageSize={pageSize} />
            </Suspense>
          </div>
        </div>

        <div className="flex flex-col w-full h-auto text-center my-20 2xl:px-[18%]">

          {faqs.length > 0 && (
            <>
              <h2 className="text-2xl text-textBlue font-semibold">{dictionary.navigation.faq}</h2>
              <FAQs dictionary={{ navigation: dictionary.navigation }} faqList={faqs} />
            </>
          )}

        </div>

      </PaddingContainer>


      <CTAcard locale={lang} />
      <BlogContainer locale={lang} posts={categoryPosts} />


    </div>


  )
}

export default ProductCategory

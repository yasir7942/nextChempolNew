import Image from "next/image";
import PaddingContainer from "../components/layout/padding-container";
import TopBanner from "../components/layout/top-banner";

import BodyDataParse from "../components/elements/data-parse-content";
import DescriptionContent from "../components/elements/description-content";
import HeaderQuoteButton from "../components/elements/header-quote-button";
import { getImageUrl } from "@/libs/helper";
import { hasBlocksContent } from "@/libs/rich-content";
import { cache } from 'react';
import { generateMetadata as generatePageMetadata } from "@/libs/metadata";
import SEOSchema from "../components/elements/seo-schema";
import { buildFaqPage } from "@/libs/schema/entity";
import SpeakableSchema from "../components/elements/speakable-schema";
import { getLubricantAddtivesSaudia } from "../data/loader";
import { FaPhone } from "react-icons/fa6";
import { MdEmail } from "react-icons/md";
import { SlNotebook } from "react-icons/sl";
import ProductCategoryGrid from "../components/layout/product-category-grid";
import { MdVerifiedUser } from "react-icons/md";
import * as Icons from 'react-icons/md';
import * as Icons2 from "react-icons/fa6";
import FAQs from "../components/layout/Faqs";
import siteConfig from "@/config/site";
import Link from "next/link";
import { getDictionary } from "@/libs/getDictionary";





const cachedGetLubricantAddtivesSaudia = cache(getLubricantAddtivesSaudia);

export async function generateMetadata(props) {
    const params = await props.params;
    const locale = params?.lang || 'en';



    const pageData = (await cachedGetLubricantAddtivesSaudia(locale)) || {};
    const dictionary = await getDictionary(locale);

    const metadataParams = {
        pageTitle: pageData.seo?.seoTitle ? pageData.seo?.seoTitle : pageData?.title,
        pageSlug: "lubricant-additives-supplier-in-saudi-arabia",
        // used when the Strapi SEO description is empty
        pageDescription: dictionary.meta?.saudiDescription,
        seoTitle: pageData.seo?.seoTitle,
        seoDescription: pageData.seo?.seoDesctiption,
        rebotStatus: pageData.seo?.preventIndexing,
        canonicalLinks: pageData.seo?.canonicalLinks ?? "lubricant-additives-supplier-in-saudi-arabia",
        dataPublishedTime: pageData.publishedAt,
        category: "",
        image: siteConfig.ogImage,
        imageAlternativeText: "",
        imageExt: siteConfig.ogImageExt,
    };

    return await generatePageMetadata({ type: "page", path: "", params: metadataParams, lang: locale });
}


const Company = async ({ params }) => {
    const { lang } = await params || {};
    const dictionary = await getDictionary(lang);



    const pageData = (await cachedGetLubricantAddtivesSaudia(lang)) || {};

    // console.log("-----------------------lubricant   page--------------------------------------------------");
    // console.dir(pageData, { depth: null });
    // console.log("---------------------------End-----lubricant ------------------end-----------------------");

    // Any Strapi field below can be missing or empty; each section only renders what it has.
    const text1 = pageData.text1 || {};
    const text2 = pageData.text2 || {};

    // textimage1: title, description (blocks) and image are each optional
    const textImage = pageData.textimage1 || {};
    const textImageHasDescription = hasBlocksContent(textImage.description);
    const textImageUrl = textImage.image?.url ? getImageUrl(textImage.image.url) : null;
    const textImageHasBody = textImageHasDescription || Boolean(textImageUrl);
    const showTextImage = Boolean(textImage.title) || textImageHasBody;

    // whyUs: on this Strapi type it is the FAQ component (question + plain-text answer); the UAE
    // shape (title + blocks description + icon) is read too, so either one displays.
    // Entries with neither a title nor a description are skipped.
    const whyUs = (Array.isArray(pageData.whyUs) ? pageData.whyUs : [])
        .filter(Boolean)
        .map((why) => ({
            id: why.id,
            icon: why.icon,
            title: why.title || why.question || "",
            blocks: hasBlocksContent(why.description) ? why.description : null,
            // plain text: a blank line starts a new paragraph
            paragraphs: typeof why.answer === "string"
                ? why.answer.split(/\n\s*\n/).map((text) => text.trim()).filter(Boolean)
                : [],
        }))
        .filter((why) => why.title || why.blocks || why.paragraphs.length > 0);
    const showWhyUs = Boolean(pageData.whyText1 || pageData.whyText2) || whyUs.length > 0;

    // faq: only complete question/answer pairs, for both the accordion and the FAQPage schema
    const faqs = (Array.isArray(pageData.faq) ? pageData.faq : [])
        .filter((faq) => faq?.question && faq?.answer);
    const showFaqs = Boolean(pageData.faqText2) || faqs.length > 0;



    return (
        <div>
            <SpeakableSchema pageTitle={pageData.title} locale={lang} pageUrl={pageData.seo?.canonicalLinks ?? "/lubricant-additives-supplier-in-saudi-arabia"} />
            {/* FAQPage is always built from the page's FAQs; a Strapi FAQ schema is only used when the page has none */}
            <SEOSchema schemaList={pageData.seo?.schema} nodes={[buildFaqPage(faqs)]} />


            <TopBanner banner="/images/product-banner.jpg" title={pageData.topBanner1} title2={pageData.topBanner2} dictionary={dictionary} />


            <div className="  w-full h-auto py-10 bg-gray-200">
                <PaddingContainer>
                    <div className="flex flex-col md:flex-row w-full items-center justify-center ">
                        <div className=" w-full md:w-[80%] ">
                            <h2 className="w-full text-textBlue text-xl font-semibold  headline">{pageData.contactText1}</h2>
                            <p className="font-light font-xl md:max-w-[90%] summary">{pageData.contactText2}</p>

                        </div>
                        <div className="w-full mt-5 md:mt-0 md:w-[20%]  "><Link href={`/${lang}/contact/`}
                            className="px-6 py-3 transition duration-300 ease-in-out hover:bg-textLightBlue bg-textBlue text-white">{pageData.contactBtnText}</Link> </div>
                    </div>
                </PaddingContainer>
            </div>

            <PaddingContainer>


                <div>

                    {text1.title && <h2 className="w-full text-textBlue mt-10 text-xl font-semibold headline ">{text1.title}</h2>}
                    {/* description, then description2 (CKEditor); left out when both are empty.
                        The header's Get a Quote button (same popup and tracking) follows on the last line. */}
                    <DescriptionContent
                        blocks={text1.description}
                        html={text1.description2}
                        className="text-black font-light py-0 summary text-lg  rich-text "
                        inlineEnd={<HeaderQuoteButton locale={lang} label={dictionary.topbar.customerSupport.button.getQuote} />}
                    />
                </div>

                <div className="flex flex-col-reverse   md:mt-10   md:flex-row  items-center w-full justify-center  ">

                    <div className="w-full md:w-[40%] flex flex-col items-center space-y-3  " dir={lang === 'ar' ? 'rtl' : 'ltr'}>

                        {/** block start */}
                        <div className="flex flex-row w-96 items-center rounded-md p-5 mt-5 md:mt-0  justify-start bg-textBlue" >
                            <div> <FaPhone className="text-white border-4 text-6xl rounded-full p-2 border-white rtl:ml-3 " /></div>
                            <div className="text-white pl-4 text-left flex flex-col items-left justify-start rtl:text-right ">
                                <div className="font-light">{pageData.blockText1}</div>
                                <div className="font-semibold rtl:text-right">
                                    <a href="tel:+966599175861" dir="ltr" className="text-white hover:underline">+966 59 917 5861</a>
                                </div>
                            </div>
                        </div>
                        {/** end block */}

                        {/** block start */}
                        <div className="flex flex-row w-96 items-center rounded-md  p-5 mt-5 md:mt-0  justify-start bg-textBlue">
                            <div> <MdEmail className="text-white border-4 text-6xl rounded-full p-2 border-white  rtl:ml-3 " /></div>
                            <div className="text-white pl-4 text-left flex flex-col items-left justify-start rtl:text-right ">
                                <div className="font-light">
                                    <a href="mailto:info@chempol.co.uk" className="hover:underline">{pageData.blockText2}</a>
                                </div>
                                <div className="font-semibold">
                                    <a href="mailto:info@chempol.co.uk" className="font-semibold text-white hover:underline" >info@chempol.co.uk</a>
                                </div>
                            </div>
                        </div>
                        {/** end block */}


                        {/** block start */}
                        <div className="flex flex-row w-96 items-center rounded-md  p-5 mt-5 md:mt-0  justify-start bg-textBlue">
                            <div> <SlNotebook className="text-white border-4 text-6xl rounded-full p-2 border-white  rtl:ml-3 " /></div>
                            <div className="text-white pl-4 text-left flex flex-col items-left justify-start rtl:text-right " dangerouslySetInnerHTML={{ __html: pageData.blockText3 || "" }}>



                            </div>
                        </div>
                        {/** end block */}


                    </div>
                    <div className="w-full md:w-[60%]">
                        {text2.title && <h2 className="w-full text-textBlue mt-10 text-xl font-semibold    ">{text2.title}</h2>}
                        <DescriptionContent blocks={text2.description} html={text2.description2} className="text-black font-light py-0 summary text-lg  rich-text" />
                    </div>
                </div>
            </PaddingContainer>

            <div className="w-full h-auto bg-gray-100">
                <ProductCategoryGrid locale={lang} />
            </div>


            {/* Benifit of Lubricant Additivies */}


            {showTextImage && (
                <div className="w-full mt-10     ">

                    <PaddingContainer >
                        {textImage.title && <h3 className="w-full text-textBlue text-left rtl:text-right md:text-center text-xl font-semibold  "  >{textImage.title}</h3>}

                        {textImageHasBody && (
                            <div className="w-full h-auto flex mt-8 flex-col md:flex-row justify-evenly items-center  ">
                                {textImageHasDescription && (
                                    <div className="text-black w-full md:w-3/6 font-light py-0 summary text-lg rich-text pr-5 md:pr-0 text-left rtl:text-right    ">
                                        <BodyDataParse content={textImage.description} />
                                    </div>
                                )}
                                {textImageUrl && (
                                    <div className="w-3/3 md:w-1/4 mt-3 md:mt-0">
                                        <Image
                                            className="rounded-xl"
                                            src={textImageUrl}
                                            width={740}
                                            height={544}
                                            alt={textImage.image?.alternativeText || textImage.title || ""}
                                        />
                                    </div>
                                )}
                            </div>
                        )}

                    </PaddingContainer>
                </div >
            )}

            {/** Why Choose Our Additives? */}
            {showWhyUs && (
                <div className="w-full mt-10 text-center h-auto">
                    <PaddingContainer>
                        {pageData.whyText1 && <h4 className="w-full text-textBlue text-left rtl:text-right md:text-center text-xl font-semibold"  >{pageData.whyText1}</h4>}
                        {pageData.whyText2 && <p className="text-gray-800 text-left md:text-center font-light rtl:text-right py-0 summary text-base md:text-lg ">{pageData.whyText2}</p>}
                        {whyUs.map((why, idx) => {
                            const IconComponent = (why.icon && (Icons[why.icon] || Icons2[why.icon])) || MdVerifiedUser;
                            return (
                                <div key={why.id ?? idx} className="w-full h-auto mt-5">
                                    {why.title && (
                                        <div className="flex flex-row justify-start items-center">
                                            <IconComponent className="text-textBlue text-6xl pr-2 rtl:pl-2 rtl:pr-0" />
                                            <h5 className="w-full text-black text-left rtl:text-right text-xl font-medium"  >{why.title}</h5>
                                        </div>
                                    )}
                                    {(why.blocks || why.paragraphs.length > 0) && (
                                        <div className="text-gray-800 text-left   font-light py-0 summary text-base md:text-base rich-text rtl:text-right ">
                                            {why.blocks
                                                ? <BodyDataParse content={why.blocks} />
                                                : why.paragraphs.map((text, index) => (
                                                    <p key={index} className="whitespace-pre-line">{text}</p>
                                                ))}
                                        </div>
                                    )}

                                </div>)
                        })}
                    </PaddingContainer>
                </div>
            )}

            {showFaqs && (
                <PaddingContainer>
                    <FAQs dictionary={{ navigation: dictionary?.navigation }} faqList={faqs} heading={pageData.faqText1} text={pageData.faqText2} />

                </PaddingContainer>
            )}



            <div className="relative w-full h-[200px] md:h-[300px] xl:h-[400px] mt-12     overflow-hidden">
                <div className="absolute inset-0 md:-top-44 w-full  pb-[56.25%] h-full">
                    <iframe className="video-bg absolute inset-0 w-full h-full"
                        src="https://www.youtube.com/embed/lMJXxhRFO1k?autoplay=1&mute=1&loop=1&controls=0&showinfo=0&modestbranding=0&iv_load_policy=3&rel=0&playlist=lMJXxhRFO1k&t=16"
                        allow="autoplay; encrypted-media"
                        frameBorder="0"
                        allowFullScreen>
                    </iframe>
                    <div className="absolute inset-0 bg-black opacity-50"></div>
                </div>

                <div className="absolute w-full z-10 flex flex-col text-white items-left md:text-center justify-center h-full px-6 ">
                    <PaddingContainer>
                        <h4 className="text-white   text-xl md:text-2xl xl:text-4xl font-semibold">{pageData.ctaText1}</h4>
                        <p className="text-sm md:text-base xl:text-xl xl:mt-2 font-light ">{pageData.ctaText2}</p>
                    </PaddingContainer>
                </div>
            </div>






        </div >
    )
}

export default Company

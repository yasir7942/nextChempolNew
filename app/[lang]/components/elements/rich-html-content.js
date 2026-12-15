import { prepareRichHtml } from "@/libs/rich-content";

// Renders a Strapi CKEditor field (HTML output) on the server: tables, headings, lists, links,
// images, font sizes, colours and alignment. Styles: .ck-content in app/[lang]/globals.css.
// Renders nothing when the field is empty, so no blank space is left on the page.
const RichHtmlContent = ({ html, className = "" }) => {
    const content = prepareRichHtml(html);
    if (!content) return null;

    return <div className={`ck-content ${className}`.trim()} dangerouslySetInnerHTML={{ __html: content }} />;
};

export default RichHtmlContent;

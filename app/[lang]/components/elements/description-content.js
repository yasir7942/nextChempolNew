import BodyDataParse from "./data-parse-content";
import RichHtmlContent from "./rich-html-content";
import { hasBlocksContent, prepareRichHtml } from "@/libs/rich-content";

// A Strapi "description" (blocks) followed by its "description2" (CKEditor HTML).
// Either one, both or none can be filled. With none, nothing is rendered, not even the wrapper
// with its spacing, so no blank space is left on the page.
// `inlineEnd` (optional, e.g. a button) is placed on the same line as the end of the last paragraph
// (styles: .description-inline-end in app/[lang]/globals.css). After a list or table it starts a new line.
// With no description at all it is shown on its own.
const DescriptionContent = ({ blocks, html, className = "", inlineEnd = null }) => {
    const hasBlocks = hasBlocksContent(blocks);
    const hasHtml = Boolean(prepareRichHtml(html));

    if (!hasBlocks && !hasHtml) {
        return inlineEnd ? <div className={className}>{inlineEnd}</div> : null;
    }

    return (
        <div className={inlineEnd ? `${className} description-inline-end`.trim() : className}>
            {hasBlocks && <BodyDataParse content={blocks} />}
            {hasHtml && <RichHtmlContent html={html} className={hasBlocks ? "mt-4" : ""} />}
            {inlineEnd && <span className="description-inline-end__item">{inlineEnd}</span>}
        </div>
    );
};

export default DescriptionContent;

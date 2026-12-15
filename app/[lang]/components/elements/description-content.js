import BodyDataParse from "./data-parse-content";
import RichHtmlContent from "./rich-html-content";
import { hasBlocksContent, prepareRichHtml } from "@/libs/rich-content";

// A Strapi "description" (blocks) followed by its "description2" (CKEditor HTML).
// Either one, both or none can be filled. With none, nothing is rendered, not even the wrapper
// with its spacing, so no blank space is left on the page.
const DescriptionContent = ({ blocks, html, className = "" }) => {
    const hasBlocks = hasBlocksContent(blocks);
    const hasHtml = Boolean(prepareRichHtml(html));
    if (!hasBlocks && !hasHtml) return null;

    return (
        <div className={className}>
            {hasBlocks && <BodyDataParse content={blocks} />}
            {hasHtml && <RichHtmlContent html={html} className={hasBlocks ? "mt-4" : ""} />}
        </div>
    );
};

export default DescriptionContent;

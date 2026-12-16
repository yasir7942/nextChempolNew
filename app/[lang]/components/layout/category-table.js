import Link from "next/link";
import CategoryQuoteCta from "../elements/category-quote-cta";

// Product table of a product category (Strapi: product-category → CategoryTabel).
// Wide screens: a normal table. Below md: every row becomes a card, each value with its column label.
// Rows without a linked product are skipped; with no rows nothing is shown.
// Column headings. The four Strapi fields (Chemistry, Form, SSI, MainUse) keep their names, but some
// categories show other data in them: those categories get their own headings here, by category slug.
// In Strapi, fill the fields in the same order as the headings.
const FIELDS = ["Chemistry", "Form", "SSI", "MainUse"];
const HEADINGS = {
  default: [
    ["chemistry", "Chemistry"],
    ["form", "Form"],
    ["ssi", "SSI (typical)"],
    ["mainUse", "Main use"],
  ],
  // PCMO / gasoline engine oil additive packages
  "pcmo-gasoline": [
    ["performanceLevels", "Performance levels"],
    ["saps", "SAPS"],
    ["dosage", "Dosage, wt%"],
    ["viscosityGrades", "Viscosity grades"],
  ],
  // Heavy duty / HDDEO additive packages (same slug in en, ar and es)
  "heavy-duty-hddeo": [
    ["performanceLevels", "Performance levels"],
    ["enginesAndUse", "Engines and use"],
    ["dosage", "Dosage, wt%"],
    ["viscosityGrades", "Viscosity grades"],
  ],
};

const CategoryTable = ({ rows = [], locale = "en", dictionary = {}, categorySlug = "" }) => {
  const labels = dictionary?.categoryTable || {};
  const list = (Array.isArray(rows) ? rows : []).filter((row) => row?.product?.slug && row?.product?.title);

  if (!list.length) return null;

  const columns = (HEADINGS[categorySlug] || HEADINGS.default).map(([labelKey, fallback], index) => ({
    key: FIELDS[index],
    label: labels[labelKey] ?? fallback,
  }));

  const head = "border border-textLightBlue bg-textLightBlue px-3 py-3 text-start font-semibold text-white align-top";

  /*
    Phones (below md): every row is a card on a 6-column grid. The product name is the card's header
    (tap target to the product page); a column with long values (Performance levels, Main use) takes the
    full width; columns with short values (SAPS, Dosage) sit side by side: 2 or 3 per line, the odd one out
    takes the full width, so a card never has an empty gap. Decided per column over the whole table, so
    every card has the same shape. Wide screens keep the normal table.
    One table for both, so search engines and screen readers read the same content.
  */
  const cell =
    "bg-white px-3 py-2.5 text-start md:table-cell md:bg-transparent md:border md:border-gray-300 md:py-3 md:align-top " +
    "before:content-[attr(data-label)] before:block before:mb-0.5 before:text-[11px] before:font-semibold before:uppercase before:tracking-wide before:text-gray-500 md:before:hidden";
  const SPAN = { 2: "col-span-2", 3: "col-span-3", 6: "col-span-6" };

  /*
    Column key -> grid span on phones, from the longest value of each column (in this language):
      up to 14 characters ("Full", "8.5", "Not stated"): fits 3 across
      up to 32 characters ("0W-20, 0W-30, 5W-30, 5W-40"): fits 2 across
      longer (performance levels, main use): full width
    Neighbouring short columns share a line; an odd one left over takes the full width.
  */
  const spans = (() => {
    const result = {};
    let run = []; // consecutive short columns: { key, tiny }
    const closeRun = () => {
      const allTiny = run.every((item) => item.tiny);
      run.forEach((item, index) => {
        if (run.length === 3 && allTiny) result[item.key] = 2;
        else if (run.length % 2 && index === run.length - 1) result[item.key] = 6;
        else result[item.key] = 3;
      });
      run = [];
    };
    for (const col of columns) {
      const longest = Math.max(...list.map((row) => String(row[col.key] ?? "").trim().length));
      if (longest > 32) {
        closeRun();
        result[col.key] = 6;
      } else {
        run.push({ key: col.key, tiny: longest <= 14 });
      }
    }
    closeRun();
    return result;
  })();

  // "Not stated" (en / es / ar) and empty values are shown muted, so the real figures stand out
  const isMissing = (value) =>
    !String(value ?? "").trim() || /^(not stated|n\/a|-|—|no se indica|غير مذكور|غير محدد)$/i.test(String(value).trim());

  return (
    <div className="w-full my-10">
      <table className="block md:table w-full border-collapse md:border border-gray-300 text-sm bg-white md:bg-white">
        <thead className="hidden md:table-header-group">
          <tr>
            <th scope="col" className={head}>{labels.product ?? "Product"}</th>
            {columns.map((col) => (
              <th key={col.key} scope="col" className={head}>{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody className="block space-y-4 md:space-y-0 md:table-row-group">
          {list.map((row, idx) => {
            return (
              <tr
                key={row.id ?? idx}
                className="grid grid-cols-6 gap-px overflow-hidden rounded-lg border border-gray-200 bg-gray-200 shadow-sm md:table-row md:overflow-visible md:rounded-none md:border-0 md:bg-transparent md:shadow-none"
              >
                <td className="col-span-6 bg-[#F1F6FA] px-3 py-3 text-start md:table-cell md:bg-transparent md:border md:border-gray-300 md:align-top">
                  <Link
                    href={`/${locale}/product/${row.product.slug}/`}
                    className="group flex items-start justify-between gap-3 font-semibold uppercase text-textLightBlue md:inline md:font-light md:underline hover:text-textBlue"
                  >
                    <span>{row.product.title}</span>
                    {/* mobile only: shows the card opens the product */}
                    <span aria-hidden="true" className="mt-0.5 shrink-0 text-lg leading-none transition-transform group-hover:translate-x-0.5 rtl:rotate-180 md:hidden">&rsaquo;</span>
                  </Link>
                </td>
                {columns.map((col) => {
                  const value = row[col.key];
                  const missing = isMissing(value);
                  return (
                    <td key={col.key} data-label={col.label} className={`${cell} ${SPAN[spans[col.key]]} ${missing ? "text-gray-400 font-light" : "text-gray-900 md:text-gray-800 md:font-light"}`}>
                      {String(value ?? "").trim() || "—"}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>

      <CategoryQuoteCta locale={locale} text={labels.ctaText} />
    </div>
  );
};

export default CategoryTable;

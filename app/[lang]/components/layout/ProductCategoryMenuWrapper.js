// app/components/ProductCategoryMenuWrapper.js
import ProductCategoryMenu from "./product-category-menu";
import { geProductCategoryLeftMenu } from "../../data/loader";

const ProductCategoryMenuWrapper = async ({ locale, dictionary }) => {

    const response = await geProductCategoryLeftMenu(locale);

    // The menu (a client component) shows only each category's link and title. Passing the full Strapi
    // categories copied every product of every category into the page HTML (about 600 KB).
    const menuData = (response?.data ?? []).map(({ id, slug, title }) => ({ id, slug, title }));

    return <ProductCategoryMenu locale={locale} menuData={menuData} />;
};

export default ProductCategoryMenuWrapper;

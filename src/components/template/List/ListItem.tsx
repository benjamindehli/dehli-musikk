import type { ReactNode } from "react";

// Stylesheets
import style from "components/template/List/ListItem.module.scss";

const ListItem = ({ article = false, compact = false, children }: { article?: boolean; compact?: boolean; children?: ReactNode }) => {
    const CustomTag = article ? "article" : "div";
    return <CustomTag className={`${style.listItem} ${compact ? style.compact : ""}`}>{children}</CustomTag>;
};

export default ListItem;

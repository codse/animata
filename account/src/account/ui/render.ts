import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

/** A full HTML document for a page element. The pages are static: no hydration, no inline code. */
export const renderPage = (page: ReactElement) => `<!doctype html>${renderToStaticMarkup(page)}`;

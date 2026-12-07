import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import { getComponentLibrary } from "@/lib/component-library";

export const getGallery = createServerFn({ method: "GET" })
  .middleware([staticFunctionMiddleware])
  .handler(async () => ({ items: getComponentLibrary() }));

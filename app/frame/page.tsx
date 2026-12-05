import type { Metadata } from "next";

import { DemoFrame } from "./demo-frame";

export const metadata: Metadata = {
  title: "Demo frame",
  robots: { index: false, follow: false },
};

/**
 * One component demo on a bare, transparent canvas: `/frame?id=<category>-<name>--<demo>`.
 * The social preview image script screenshots this page.
 */
export default function FramePage() {
  return <DemoFrame />;
}

import type { ReactNode } from "react";

import { DemoFrame } from "@/components/demo-frame";

export default function LibraryDemosLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <DemoFrame />
      {children}
    </>
  );
}

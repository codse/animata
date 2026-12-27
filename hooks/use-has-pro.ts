"use client";

import { useSyncExternalStore } from "react";
import { hasProHint } from "@/lib/pro-account";

// Signing in or out happens on the account site, so it can't change while a page is open.
const neverChanges = () => () => {};

/** Whether this visitor has Pro; false on the server and the first render. */
export const useHasPro = () => useSyncExternalStore(neverChanges, hasProHint, () => false);

"use client";

import { useEffect, useSyncExternalStore } from "react";

/** Carbon serves the live site only; local hosts get a placeholder instead. */
function isLocalHost() {
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1" || host.startsWith("100.");
}

const noSubscription = () => () => {};

export default function CarbonAds() {
  // The host never changes, so there is nothing to subscribe to; the server renders no ad.
  const local = useSyncExternalStore(noSubscription, isLocalHost, () => false);

  useEffect(() => {
    if (isLocalHost()) return;

    const script = document.createElement("script");
    script.src =
      "//cdn.carbonads.com/carbon.js?serve=CW7ITK77&placement=animatadesign&format=cover";
    script.id = "_carbonads_js";
    script.async = true;

    const container = document.getElementById("carbon-container");
    if (container && !document.getElementById("_carbonads_js")) {
      container.appendChild(script);
    }

    return () => {
      const existingScript = document.getElementById("_carbonads_js");
      if (existingScript?.parentNode) {
        existingScript.parentNode.removeChild(existingScript);
      }
    };
  }, []);

  return (
    <div id="carbon-container" className="min-h-40 mt-2">
      {/* Slots hide until #carbonads exists, so the placeholder takes its id to show the slot
          locally, where no ad ever loads. */}
      {local && (
        <div id="carbonads" className="ad-placeholder" aria-hidden="true">
          <span>Ad slot</span>
          <small>Carbon ads load on the live site</small>
        </div>
      )}
    </div>
  );
}

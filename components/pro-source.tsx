import { ProBadge } from "@/components/pro-badge";
import { ProInstall } from "@/components/registry-install";

/**
 * The Source tab of an Animata Pro component. The page and its preview are open to everyone; the
 * code is not in the page or its data at all. It installs from the token-gated registry.
 */
export function ProSource({ sourceId }: { sourceId: string }) {
  const [category, name] = sourceId.split("/");
  return (
    <div className="pro-source">
      <p className="pro-source-title">
        <ProBadge size="11px" />
        <span>The source comes with Animata Pro.</span>
      </p>
      <p className="pro-source-text">
        Add your Pro token to <code>components.json</code> once. Then you, or your coding agent,
        install it like any other component:
      </p>
      {category && name ? <ProInstall category={category} name={name} /> : null}
      <p className="pro-source-actions">
        <a className="pro-source-primary" href="/pro">
          Get Pro
        </a>
        <a className="pro-source-secondary" href="/pro#setup">
          Set up your token
        </a>
      </p>
    </div>
  );
}

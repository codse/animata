import fs from "node:fs";
import path from "node:path";
import {
  collectComponentFiles,
  extractExamplePackages,
  isProPage,
} from "../lib/component-files.mjs";

const ROOT = process.cwd();
const DOCS_DIR = path.join(ROOT, "content", "docs");
const OUT_DIR = path.join(ROOT, "public", "docs");
const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://animata.design").replace(/\/$/, "");

const SKIP_FILES = new Set(["index.mdx", "setup.mdx", "changelog.mdx"]);
const SKIP_DIRS = new Set(["contributing"]);

function walkMdx(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walkMdx(full, acc);
    } else if (entry.isFile() && entry.name.endsWith(".mdx")) {
      if (SKIP_FILES.has(entry.name)) continue;
      acc.push(full);
    }
  }
  return acc;
}

function parseFrontmatter(src) {
  const normalized = src.replace(/\r\n/g, "\n");
  const match = normalized.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return { data: {}, body: normalized };
  const data = {};
  for (const line of match[1].split("\n")) {
    const eq = line.indexOf(":");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (value.startsWith("[") && value.endsWith("]")) {
      value = value
        .slice(1, -1)
        .split(",")
        .map((s) => s.trim().replace(/^["']|["']$/g, ""))
        .filter(Boolean);
    } else {
      value = value.replace(/^["']|["']$/g, "");
    }
    data[key] = value;
  }
  return { data, body: normalized.slice(match[0].length).replace(/^\n+/, "") };
}

function docTitle(slug) {
  try {
    const src = fs.readFileSync(path.join(DOCS_DIR, `${slug}.mdx`), "utf8");
    return parseFrontmatter(src).data.title || slug;
  } catch {
    return slug;
  }
}

/**
 * The install steps as the page shows them: what to install, then every file under its install
 * path, as the CLI writes it. Links are absolute so the Markdown works anywhere it is pasted.
 */
function resolveComponentFiles(mdx, category, name, body = "") {
  if (!mdx.includes("<ComponentFiles")) return mdx;
  const collected = collectComponentFiles({ root: ROOT, category, name });
  if ("error" in collected) return mdx.replace(/<ComponentFiles\s*\/>/g, "");
  const packages = [
    ...new Set([...collected.packageDependencies, ...extractExamplePackages(body)]),
  ];
  const ui = [...collected.uiDependencies];
  const components = [...collected.componentDependencies];
  const sections = [];
  const commands = [
    packages.length ? `npm install ${packages.join(" ")}` : null,
    ui.length ? `npx shadcn@latest add ${ui.join(" ")}` : null,
  ].filter(Boolean);
  if (commands.length || components.length) {
    const lines = ["Install dependencies:"];
    if (commands.length) lines.push("", "```bash", ...commands, "```");
    if (components.length) {
      const links = components.map((slug) => `[${docTitle(slug)}](${SITE_URL}/docs/${slug})`);
      lines.push(
        "",
        `It also uses ${links.join(", ")}. Add ${components.length > 1 ? "them" : "it"} first, the same way.`,
      );
    }
    sections.push(lines.join("\n"));
  }
  const blocks = collected.files.map(({ target, installContent }) => {
    const longest = Math.max(0, ...(installContent.match(/`+/g) ?? []).map((run) => run.length));
    const fence = "`".repeat(Math.max(3, longest + 1));
    return `\`${target}\`\n\n${fence}${path.extname(target).slice(1)}\n${installContent.trimEnd()}\n${fence}`;
  });
  sections.push(`Create these files and paste in the code:\n\n${blocks.join("\n\n")}`);
  if (collected.usesUtils) {
    sections.push(
      `Uses \`cn()\` from \`@/lib/utils\`, which shadcn/ui projects already have. Otherwise see ${SITE_URL}/docs/setup#create-utilsts-file.`,
    );
  }
  const text = sections.join("\n\n");
  return mdx.replace(/<ComponentFiles\s*\/>/g, () => text);
}

function resolveSourceBlocks(mdx) {
  return mdx.replace(/```(\w+)\s+file=<rootDir>\/([^\s`]+)\s*\n([\s\S]*?)```/g, (_, lang, ref) => {
    const abs = path.join(ROOT, ref);
    try {
      const src = fs.readFileSync(abs, "utf8");
      return `\`\`\`${lang}\n${src.trimEnd()}\n\`\`\``;
    } catch {
      return `\`\`\`${lang}\n// source unavailable: ${ref}\n\`\`\``;
    }
  });
}

function readJsxAttr(attrs, name) {
  const quoted = attrs.match(new RegExp(`\\b${name}=(?:"([^"]*)"|'([^']*)')`));
  if (quoted) return quoted[1] ?? quoted[2] ?? "";
  if (new RegExp(`\\b${name}\\b`).test(attrs) && !attrs.includes(`${name}=`)) return true;
  return undefined;
}

function escapeTableCell(value) {
  return String(value).replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\n+/g, " ").trim();
}

function serializePropsTableBlock(_match, title, body) {
  const rows = [];
  const rowRe = /<PropsTable\.Row\s+([^>]+)>\s*([\s\S]*?)\s*<\/PropsTable\.Row>/g;
  for (const rowMatch of body.matchAll(rowRe)) {
    const attrs = rowMatch[1];
    const description = rowMatch[2].trim();
    const prop = readJsxAttr(attrs, "prop");
    const type = readJsxAttr(attrs, "type");
    const required = readJsxAttr(attrs, "required") === true;
    const defaultValue = readJsxAttr(attrs, "default");

    let defaultCell = "—";
    if (required) defaultCell = "Required";
    else if (defaultValue !== undefined && defaultValue !== "")
      defaultCell = `\`${escapeTableCell(defaultValue)}\``;

    rows.push(
      `| \`${escapeTableCell(prop)}\` | \`${escapeTableCell(type)}\` | ${defaultCell} | ${escapeTableCell(description)} |`,
    );
  }

  if (rows.length === 0) return "";

  const header = title ? `### ${title}\n\n` : "";
  return `${header}| Prop | Type | Default | Description |
|---|---|---|---|
${rows.join("\n")}`;
}

function serializePropsTables(mdx) {
  return mdx.replace(
    /<PropsTable(?:\s+title="([^"]*)")?\s*>([\s\S]*?)<\/PropsTable>/g,
    serializePropsTableBlock,
  );
}

/** The install line a Pro page gives: the gated registry, which needs a Pro token. */
function proInstall(category, name) {
  return `\`\`\`bash\npnpm dlx shadcn@latest add @animata-pro/${category}-${name}\n\`\`\`\n\nPart of Animata Pro. The source installs with a Pro token: see ${SITE_URL}/pro.`;
}

function stripJsx(mdx, { siteUrl }) {
  const stripped = mdx
    .replace(/<ComponentPreview[^/>]*\/>/g, "")
    .replace(/<ProInstall\s+category="([^"]+)"\s+name="([^"]+)"\s*\/>/g, (_, cat, n) =>
      proInstall(cat, n),
    )
    .replace(
      /<RegistryInstall\s+category="([^"]+)"\s+name="([^"]+)"\s*\/>/g,
      (_, cat, n) => `\`\`\`bash\npnpm dlx shadcn@latest add ${siteUrl}/r/${cat}/${n}.json\n\`\`\``,
    )
    .replace(/<Step>([\s\S]*?)<\/Step>/g, "**$1**")
    .replace(/<Steps>\s*/g, "")
    .replace(/\s*<\/Steps>/g, "")
    .replace(/\{" "\}/g, " ");

  return serializePropsTables(stripped)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function toMarkdown(mdxPath) {
  const raw = fs.readFileSync(mdxPath, "utf8");
  const { data, body } = parseFrontmatter(raw);
  if (data.published === "false") return null;

  const rel = path.relative(DOCS_DIR, mdxPath);
  const parts = rel.split(path.sep);
  if (parts.length < 2) return null;
  const category = parts[0];
  const name = parts[parts.length - 1].replace(/\.mdx$/, "");
  const slug = `${category}/${name}`;
  const pro = isProPage(ROOT, category, name, data);

  // The install steps go in after the JSX cleanup, so the code in them stays exactly as written.
  const marker = "\u0000COMPONENT_FILES\u0000";
  // A Pro page never carries its source: no files, no `file=` blocks, the gated install instead.
  const withMarker = (pro ? body : resolveSourceBlocks(body))
    .replace(/<RegistryInstall\s+category="([^"]+)"\s+name="([^"]+)"\s*\/>/g, (match, cat, n) =>
      pro ? `<ProInstall category="${cat}" name="${n}" />` : match,
    )
    .replace(/<ComponentFiles\s*\/>/g, marker);
  const installSteps = pro
    ? proInstall(category, name)
    : resolveComponentFiles("<ComponentFiles />", category, name, body);
  const stripped = stripJsx(withMarker, { siteUrl: SITE_URL }).replaceAll(
    marker,
    () => installSteps,
  );

  const header = [
    `# ${data.title || name}`,
    "",
    data.description ? `> ${data.description}` : null,
    "",
    `**URL**: ${SITE_URL}/docs/${slug}`,
    pro
      ? `**Registry**: \`@animata-pro/${category}-${name}\` (Animata Pro, needs a token)`
      : `**Registry**: \`${SITE_URL}/r/${slug}.json\``,
    data.author ? `**Author**: ${data.author}` : null,
    Array.isArray(data.labels) && data.labels.length
      ? `**Labels**: ${data.labels.join(", ")}`
      : null,
    "",
    "---",
    "",
  ]
    .filter((l) => l !== null)
    .join("\n");

  return { category, name, slug, data, markdown: `${header}${stripped}\n` };
}

function main() {
  if (fs.existsSync(OUT_DIR)) fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const mdxFiles = walkMdx(DOCS_DIR);
  let written = 0;
  for (const mdxPath of mdxFiles) {
    const result = toMarkdown(mdxPath);
    if (!result) continue;
    const outDir = path.join(OUT_DIR, result.category);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, `${result.name}.md`), result.markdown);
    written++;
  }
  console.log(`docs markdown: wrote ${written} files to public/docs/`);
}

main();

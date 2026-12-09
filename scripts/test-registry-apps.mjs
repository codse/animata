/**
 * Installs every registry item into fresh Next.js and Vite apps with the shadcn CLI,
 * then typechecks and builds each app. Slow (several minutes): run it before a release
 * or after changing how components or the registry are built.
 *
 *   pnpm test:registry               # both apps
 *   pnpm test:registry --app vite    # one app
 *   pnpm test:registry --keep        # keep the apps in the temp folder to inspect
 *
 * The registry is built for and served from localhost, so this tests the code in the
 * working tree, not the live site. `REGISTRY_URL` passes through to the shadcn CLI.
 */
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PUBLIC_DIR = path.join(ROOT, "public");
const PORT = Number(process.env.REGISTRY_PORT || 4310);
const ORIGIN = `http://localhost:${PORT}`;

const args = process.argv.slice(2);
const keep = args.includes("--keep");
const appArg = args.includes("--app") ? args[args.indexOf("--app") + 1] : null;

const UTILS = `import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
`;

function componentsJson({ rsc, css }) {
  return {
    $schema: "https://ui.shadcn.com/schema.json",
    style: "new-york",
    rsc,
    tsx: true,
    tailwind: { config: "", css, baseColor: "neutral", cssVariables: true, prefix: "" },
    iconLibrary: "lucide",
    aliases: {
      components: "@/components",
      utils: "@/lib/utils",
      ui: "@/components/ui",
      lib: "@/lib",
      hooks: "@/hooks",
    },
  };
}

/** The smallest app each framework's own starter would give, plus what `shadcn init` adds. */
const APPS = {
  next: {
    srcDir: ".",
    entry: "app/page.tsx",
    deps: ["next@latest", "react@latest", "react-dom@latest", "clsx", "tailwind-merge"],
    devDeps: [
      "typescript@^5",
      "@types/react",
      "@types/react-dom",
      "@types/node",
      "tailwindcss@^4",
      "@tailwindcss/postcss@^4",
    ],
    typecheck: ["tsc", "--noEmit"],
    build: ["next", "build"],
    files: {
      "tsconfig.json": {
        compilerOptions: {
          target: "ES2017",
          lib: ["dom", "dom.iterable", "esnext"],
          allowJs: true,
          skipLibCheck: true,
          strict: true,
          noEmit: true,
          esModuleInterop: true,
          module: "esnext",
          moduleResolution: "bundler",
          resolveJsonModule: true,
          isolatedModules: true,
          jsx: "react-jsx",
          incremental: true,
          plugins: [{ name: "next" }],
          paths: { "@/*": ["./*"] },
        },
        include: ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
        exclude: ["node_modules"],
      },
      "postcss.config.mjs": 'export default { plugins: { "@tailwindcss/postcss": {} } };\n',
      "app/globals.css": '@import "tailwindcss";\n',
      "app/layout.tsx": `import "./globals.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
`,
      "lib/utils.ts": UTILS,
      "components.json": componentsJson({ rsc: true, css: "app/globals.css" }),
    },
  },
  vite: {
    srcDir: "src",
    entry: "src/App.tsx",
    deps: ["react@latest", "react-dom@latest", "clsx", "tailwind-merge"],
    devDeps: [
      "vite@latest",
      "@vitejs/plugin-react@latest",
      "typescript@^5",
      "@types/react",
      "@types/react-dom",
      "@types/node",
      "tailwindcss@^4",
      "@tailwindcss/vite@^4",
    ],
    typecheck: ["tsc", "-b"],
    build: ["vite", "build"],
    files: {
      // Like Vite's react-ts template: browser types only, no Node globals.
      "tsconfig.json": {
        compilerOptions: {
          target: "ES2022",
          lib: ["ES2022", "DOM", "DOM.Iterable"],
          module: "ESNext",
          moduleResolution: "bundler",
          jsx: "react-jsx",
          strict: true,
          noEmit: true,
          skipLibCheck: true,
          isolatedModules: true,
          types: ["vite/client"],
          paths: { "@/*": ["./src/*"] },
        },
        include: ["src"],
      },
      "vite.config.ts": `import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
});
`,
      "index.html": `<!doctype html>
<html lang="en">
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`,
      "src/index.css": '@import "tailwindcss";\n',
      "src/main.tsx": `import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

createRoot(document.getElementById("root") as HTMLElement).render(<App />);
`,
      "src/lib/utils.ts": UTILS,
      "components.json": componentsJson({ rsc: false, css: "src/index.css" }),
    },
  },
};

/** Async, so the registry server in this process keeps answering while the CLI runs. */
function run(cmd, cmdArgs, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, cmdArgs, {
      cwd,
      stdio: "inherit",
      env: { ...process.env, CI: "true", NEXT_TELEMETRY_DISABLED: "1" },
    });
    child.on("error", reject);
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`${cmd} ${cmdArgs[0]} exited with ${code}`)),
    );
  });
}

function walk(dir, ext, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, ext, acc);
    else if (entry.name.endsWith(ext)) acc.push(full);
  }
  return acc;
}

function serve(dir) {
  const server = http.createServer((req, res) => {
    let file;
    try {
      file = path.join(dir, decodeURIComponent(new URL(req.url, ORIGIN).pathname));
    } catch {
      res.writeHead(400).end();
      return;
    }
    if (!file.startsWith(dir) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "content-type": "application/json" }).end(fs.readFileSync(file));
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(PORT, () => resolve(server));
  });
}

/** Imports every installed component so the bundler compiles all of them. */
function writeEntry(appDir, app) {
  const base = path.join(appDir, app.srcDir);
  const modules = walk(path.join(base, "components", "animata"), ".tsx")
    .map((file) => path.relative(base, file).replace(/\.tsx$/, ""))
    .sort();
  const imports = modules.map((mod, i) => `import * as M${i} from "@/${mod}";`).join("\n");
  const rows = modules.map((mod, i) => `  ["${mod}", Object.keys(M${i}).length],`).join("\n");
  fs.writeFileSync(
    path.join(appDir, app.entry),
    `${imports}

const modules: [string, number][] = [
${rows}
];

export default function Page() {
  return (
    <ul>
      {modules.map(([name, exports]) => (
        <li key={name}>
          {name} {exports}
        </li>
      ))}
    </ul>
  );
}
`,
  );
  return modules.length;
}

async function testApp(name, items) {
  const app = APPS[name];
  const appDir = fs.mkdtempSync(path.join(os.tmpdir(), `animata-registry-${name}-`));
  console.log(`\n[registry-apps] ${name}: ${appDir}`);

  fs.writeFileSync(
    path.join(appDir, "package.json"),
    `${JSON.stringify({ name: `animata-registry-${name}`, private: true, type: "module" }, null, 2)}\n`,
  );
  for (const [file, content] of Object.entries(app.files)) {
    const full = path.join(appDir, file);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(
      full,
      typeof content === "string" ? content : `${JSON.stringify(content, null, 2)}\n`,
    );
  }

  try {
    await run("npm", ["install", "--silent", ...app.deps], appDir);
    await run("npm", ["install", "--silent", "-D", ...app.devDeps], appDir);
    await run("npx", ["-y", "shadcn@latest", "add", "-y", "-o", ...items], appDir);

    const count = writeEntry(appDir, app);
    console.log(`[registry-apps] ${name}: ${count} component file(s) installed`);
    await run("npx", app.typecheck, appDir);
    await run("npx", app.build, appDir);
    console.log(`[registry-apps] ${name}: OK`);
  } finally {
    if (!keep) fs.rmSync(appDir, { recursive: true, force: true });
  }
}

async function main() {
  execFileSync("node", ["./scripts/build-registry.js"], {
    cwd: ROOT,
    stdio: "inherit",
    env: { ...process.env, NEXT_PUBLIC_APP_URL: ORIGIN },
  });

  const items = walk(path.join(PUBLIC_DIR, "r"), ".json")
    .map((file) => `${ORIGIN}/${path.relative(PUBLIC_DIR, file).split(path.sep).join("/")}`)
    .sort();
  console.log(`[registry-apps] ${items.length} registry item(s)`);

  let server;
  let failed = false;
  try {
    server = await serve(PUBLIC_DIR);
    for (const name of appArg ? [appArg] : Object.keys(APPS)) {
      try {
        await testApp(name, items);
      } catch (err) {
        console.error(`[registry-apps] ${name}: FAILED (${err.message})`);
        failed = true;
      }
    }
  } catch (err) {
    console.error(`[registry-apps] could not serve the registry on port ${PORT}: ${err.message}`);
    failed = true;
  } finally {
    server?.close();
    // Put the registry back to its normal URLs.
    execFileSync("node", ["./scripts/build-registry.js"], { cwd: ROOT, stdio: "ignore" });
  }
  process.exit(failed ? 1 : 0);
}

main();

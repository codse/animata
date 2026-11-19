// Animata MCP server: a stateless Streamable HTTP endpoint on Cloudflare Pages.
// It reads the static catalog and Markdown that the build writes to public/.

type Component = {
  slug: string;
  category: string;
  categoryTitle: string;
  title: string;
  description: string;
  docs: string;
  markdown: string;
  registry: string;
};

type Catalog = { site: string; components: Component[] };

type Context = {
  request: Request;
  env: { ASSETS: { fetch: (input: Request | string | URL) => Promise<Response> } };
};

type JsonRpcRequest = {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
};

type ToolResult = { content: { type: "text"; text: string }[]; isError?: boolean };

type Tool = {
  description: string;
  inputSchema: Record<string, unknown>;
  run: (args: Record<string, unknown>, assets: Assets) => Promise<ToolResult>;
};

const SERVER = { name: "animata", title: "Animata", version: "1.0.0" };
const PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const PACKAGE_MANAGERS = { pnpm: "pnpm dlx", npm: "npx", yarn: "yarn dlx", bun: "bunx --bun" };

const INSTRUCTIONS = `Animata is a free, MIT-licensed library of animated React components built with Tailwind CSS.
Find a component with search_components, read its full page with get_component, then install it with the shadcn command from get_install_command.
Components follow the host project's Tailwind theme in light and dark mode, and respect reduced motion.`;

class Assets {
  private catalog?: Promise<Catalog>;
  constructor(
    private readonly env: Context["env"],
    private readonly origin: string,
  ) {}

  private async get(path: string) {
    const response = await this.env.ASSETS.fetch(new URL(path, this.origin));
    if (!response.ok) throw new Error(`${path} returned ${response.status}`);
    return response;
  }

  components() {
    this.catalog ??= this.get("/r/catalog.json").then(
      (response) => response.json() as Promise<Catalog>,
    );
    return this.catalog.then((catalog) => catalog.components);
  }

  async find(slug: unknown) {
    const wanted = String(slug ?? "")
      .trim()
      .replace(/^\/?(docs\/)?/, "")
      .replace(/\.(md|json)$/, "");
    const components = await this.components();
    return (
      components.find((item) => item.slug === wanted) ??
      components.find((item) => item.slug.endsWith(`/${wanted}`))
    );
  }

  markdown(component: Component) {
    return this.get(`/docs/${component.slug}.md`).then((response) => response.text());
  }
}

function text(value: string, isError = false): ToolResult {
  return { content: [{ type: "text", text: value }], ...(isError ? { isError } : {}) };
}

function notFound(slug: unknown) {
  return text(
    `No component matches "${String(slug)}". Use search_components to find its slug, such as "text/bottom-up-letters".`,
    true,
  );
}

function score(component: Component, words: string[]) {
  const title = component.title.toLowerCase();
  const fields =
    `${component.slug} ${component.categoryTitle} ${component.description}`.toLowerCase();
  let total = 0;
  for (const word of words) {
    if (title.includes(word)) total += 3;
    else if (fields.includes(word)) total += 1;
    else return 0;
  }
  return total;
}

function line(component: Component) {
  return `- ${component.slug}: ${component.title}. ${component.description}`;
}

const TOOLS: Record<string, Tool> = {
  search_components: {
    description:
      "Search Animata components by name, category, or effect, such as 'gradient text', 'card hover', or 'loader'. Returns slugs to pass to get_component.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Words describing the component or effect." },
        category: {
          type: "string",
          description: "Optional category slug, such as 'text' or 'button'.",
        },
        limit: { type: "number", description: "Most results to return. Defaults to 10." },
      },
      required: ["query"],
    },
    async run(args, assets) {
      const words = String(args.query ?? "")
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean);
      const category = typeof args.category === "string" ? args.category : undefined;
      const limit = Math.min(Math.max(Number(args.limit) || 10, 1), 50);
      const matches = (await assets.components())
        .filter((item) => !category || item.category === category)
        .map((item) => ({ item, score: words.length ? score(item, words) : 1 }))
        .filter((match) => match.score > 0)
        .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title))
        .slice(0, limit);
      if (!matches.length)
        return text("No components match. Try fewer or broader words, or list_categories.");
      return text(matches.map((match) => line(match.item)).join("\n"));
    },
  },
  list_categories: {
    description: "List Animata component categories with their slugs and component counts.",
    inputSchema: { type: "object", properties: {} },
    async run(_args, assets) {
      const counts = new Map<string, { title: string; count: number }>();
      for (const item of await assets.components()) {
        const entry = counts.get(item.category) ?? { title: item.categoryTitle, count: 0 };
        entry.count += 1;
        counts.set(item.category, entry);
      }
      const lines = [...counts]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([slug, { title, count }]) => `- ${slug}: ${title} (${count})`);
      return text(lines.join("\n"));
    },
  },
  list_components: {
    description: "List every component in one Animata category.",
    inputSchema: {
      type: "object",
      properties: {
        category: { type: "string", description: "Category slug from list_categories." },
      },
      required: ["category"],
    },
    async run(args, assets) {
      const items = (await assets.components()).filter((item) => item.category === args.category);
      if (!items.length)
        return text(`No category "${String(args.category)}". Use list_categories.`, true);
      return text(items.map(line).join("\n"));
    },
  },
  get_component: {
    description:
      "Get a component's full page as Markdown: description, install command, props, usage, and complete source code.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Component slug, such as 'text/bottom-up-letters'." },
      },
      required: ["slug"],
    },
    async run(args, assets) {
      const component = await assets.find(args.slug);
      if (!component) return notFound(args.slug);
      return text(await assets.markdown(component));
    },
  },
  get_install_command: {
    description:
      "Get the shadcn CLI command that adds a component and its dependencies to a project.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Component slug, such as 'text/bottom-up-letters'." },
        packageManager: {
          type: "string",
          enum: Object.keys(PACKAGE_MANAGERS),
          description: "Defaults to pnpm.",
        },
      },
      required: ["slug"],
    },
    async run(args, assets) {
      const component = await assets.find(args.slug);
      if (!component) return notFound(args.slug);
      const runner =
        PACKAGE_MANAGERS[args.packageManager as keyof typeof PACKAGE_MANAGERS] ??
        PACKAGE_MANAGERS.pnpm;
      return text(`${runner} shadcn@latest add ${component.registry}`);
    },
  },
};

async function respond(message: JsonRpcRequest, assets: Assets) {
  const params = message.params ?? {};
  switch (message.method) {
    case "initialize": {
      const requested = String(params.protocolVersion ?? "");
      return {
        protocolVersion: PROTOCOL_VERSIONS.includes(requested) ? requested : PROTOCOL_VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER,
        instructions: INSTRUCTIONS,
      };
    }
    case "ping":
      return {};
    case "tools/list":
      return {
        tools: Object.entries(TOOLS).map(([name, tool]) => ({
          name,
          description: tool.description,
          inputSchema: tool.inputSchema,
          annotations: { readOnlyHint: true, openWorldHint: false },
        })),
      };
    case "tools/call": {
      const tool = TOOLS[String(params.name)];
      if (!tool) throw new RpcError(-32602, `Unknown tool: ${String(params.name)}`);
      try {
        return await tool.run((params.arguments as Record<string, unknown>) ?? {}, assets);
      } catch (error) {
        return text(`The tool failed: ${(error as Error).message}`, true);
      }
    }
    default:
      throw new RpcError(-32601, `Method not found: ${message.method}`);
  }
}

class RpcError extends Error {
  constructor(
    readonly code: number,
    message: string,
  ) {
    super(message);
  }
}

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

async function handle(message: JsonRpcRequest, assets: Assets) {
  // Notifications and responses carry no id and get no reply.
  if (message.id === undefined || message.id === null) return undefined;
  try {
    return { jsonrpc: "2.0", id: message.id, result: await respond(message, assets) };
  } catch (error) {
    const code = error instanceof RpcError ? error.code : -32603;
    return { jsonrpc: "2.0", id: message.id, error: { code, message: (error as Error).message } };
  }
}

export async function onRequest({ request, env }: Context) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method !== "POST") {
    return new Response("Animata MCP server. Send JSON-RPC over POST.", {
      status: 405,
      headers: { ...CORS, Allow: "POST, OPTIONS" },
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400);
  }

  const assets = new Assets(env, new URL(request.url).origin);
  const messages = (Array.isArray(body) ? body : [body]) as JsonRpcRequest[];
  const replies = (await Promise.all(messages.map((message) => handle(message, assets)))).filter(
    Boolean,
  );
  if (!replies.length) return new Response(null, { status: 202, headers: CORS });
  return json(Array.isArray(body) ? replies : replies[0]);
}

<div align="center">
  <a href="https://animata.design/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="public/animata-logo-smil-dark.svg" />
      <img alt="Animata" src="public/animata-logo-smil.svg" width="360" />
    </picture>
  </a>

  <h3>Animated React components for real products.<br />Copy one in, or let your agent do it.</h3>

  <p>167 free, open-source components, effects and sections built with React, Tailwind CSS and Motion.<br />
  Install with the shadcn CLI, read every page as Markdown, and own the code.</p>

  <p>
    <a href="https://github.com/codse/animata/stargazers">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/github/codse/animata/stars.svg?variant=secondary&size=sm&mode=dark" />
        <img alt="GitHub stars" src="https://shieldcn.dev/github/codse/animata/stars.svg?variant=secondary&size=sm&mode=light" />
      </picture>
    </a>
    <a href="https://github.com/codse/animata/blob/main/LICENSE.md">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/github/codse/animata/license.svg?variant=secondary&size=sm&mode=dark" />
        <img alt="MIT license" src="https://shieldcn.dev/github/codse/animata/license.svg?variant=secondary&size=sm&mode=light" />
      </picture>
    </a>
    <a href="https://animata.design/components">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/components-167-000.svg?variant=secondary&size=sm&mode=dark&logo=react" />
        <img alt="167 components" src="https://shieldcn.dev/badge/components-167-000.svg?variant=secondary&size=sm&mode=light&logo=react" />
      </picture>
    </a>
    <a href="https://animata.design/llms.txt">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/agents-llms.txt-000.svg?variant=secondary&size=sm&mode=dark&logo=markdown" />
        <img alt="llms.txt for agents" src="https://shieldcn.dev/badge/agents-llms.txt-000.svg?variant=secondary&size=sm&mode=light&logo=markdown" />
      </picture>
    </a>
    <a href="https://discord.gg/7wf528yXPq">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/Discord-join-000.svg?variant=secondary&size=sm&mode=dark&logo=discord" />
        <img alt="Join the Discord" src="https://shieldcn.dev/badge/Discord-join-000.svg?variant=secondary&size=sm&mode=light&logo=discord" />
      </picture>
    </a>
  </p>

  <p>
    <a href="https://animata.design/components"><b>Browse the library</b></a> ·
    <a href="https://animata.design/docs/setup">Get started</a> ·
    <a href="#install-in-one-command">Install</a> ·
    <a href="#built-for-agents">For agents</a> ·
    <a href="https://animata.design/docs/changelog">Changelog</a>
  </p>
</div>

<br />

## Why Animata

- **Made for apps, not only landing pages.** Dashboards, widgets, charts, inputs, navigation and
  loading states sit next to heroes and bento grids. The motion is there to explain what changed,
  not to decorate.
- **You own the code.** Every component is one or two plain files. No package to update, no runtime
  to learn, no lock-in. Change anything.
- **Agent-ready.** Every page is published as Markdown, the whole library is in `llms.txt`, and every
  component is a shadcn registry item. Point your coding agent at a URL and it installs the right
  files with the right dependencies.
- **Light and dark, out of the box.** Components follow your theme tokens, so they look at home in
  your product on day one.

## What's inside

| Group | Count | What you get |
| --- | --- | --- |
| [Components](https://animata.design/components) | 85 | Buttons, inputs, cards, widgets, charts, lists, navigation, overlays and loading states |
| [Effects](https://animata.design/effects) | 75 | Text animations, image effects, backgrounds, scroll, cursor and motion |
| [Sections](https://animata.design/sections) | 7 | Heroes, features and bento grids |

Every component has a live preview and its full source on its page.

## Install in one command

Pick a component on [animata.design](https://animata.design/components) and add it with the
shadcn CLI. The registry item brings its dependencies with it. New project? Run
`npx shadcn@latest init` first: it creates `components.json` and the `cn()` helper.

```sh
npx shadcn@latest add https://animata.design/r/text/bold-copy.json
```

Every component follows the same URL: `https://animata.design/r/{category}/{name}.json`.

Prefer to paste? Each page has the source and the exact `npm install` line. The
[setup guide](https://animata.design/docs/setup) covers the `cn()` helper and the folder layout the
code expects.

**Requirements:** React, [Tailwind CSS v4](https://tailwindcss.com/docs/installation), and
[Motion](https://motion.dev/) for the components that use it. Icons come from
[Lucide](https://lucide.dev/), and any icon set works.

## Built for agents

Animata is written to be read by people and by coding agents.

| Resource | URL |
| --- | --- |
| Index of every component | [`animata.design/llms.txt`](https://animata.design/llms.txt) |
| The whole library in one file | [`animata.design/llms-full.txt`](https://animata.design/llms-full.txt) |
| Any docs page as Markdown | `https://animata.design/docs/{category}/{name}.md` |
| Installable registry item | `https://animata.design/r/{category}/{name}.json` |

Give your agent a prompt like this:

```text
Read https://animata.design/llms.txt, pick a loading state that fits our dashboard,
and install it with the shadcn CLI.
```

Each component page also has a copy menu: copy the page as Markdown, copy the install command, or
open the component straight in your AI assistant.

## Built with

<p>
  <a href="https://nextjs.org/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/Next.js-16-000.svg?variant=secondary&size=sm&mode=dark&logo=nextdotjs" />
      <img alt="Next.js 16" src="https://shieldcn.dev/badge/Next.js-16-000.svg?variant=secondary&size=sm&mode=light&logo=nextdotjs" />
    </picture>
  </a>
  <a href="https://react.dev/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/React-19-000.svg?variant=secondary&size=sm&mode=dark&logo=react" />
      <img alt="React 19" src="https://shieldcn.dev/badge/React-19-000.svg?variant=secondary&size=sm&mode=light&logo=react" />
    </picture>
  </a>
  <a href="https://tailwindcss.com/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/Tailwind_CSS-v4-000.svg?variant=secondary&size=sm&mode=dark&logo=tailwindcss" />
      <img alt="Tailwind CSS v4" src="https://shieldcn.dev/badge/Tailwind_CSS-v4-000.svg?variant=secondary&size=sm&mode=light&logo=tailwindcss" />
    </picture>
  </a>
  <a href="https://motion.dev/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/Motion-12-000.svg?variant=secondary&size=sm&mode=dark&logo=framer" />
      <img alt="Motion 12" src="https://shieldcn.dev/badge/Motion-12-000.svg?variant=secondary&size=sm&mode=light&logo=framer" />
    </picture>
  </a>
  <a href="https://www.typescriptlang.org/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/TypeScript-5-000.svg?variant=secondary&size=sm&mode=dark&logo=typescript" />
      <img alt="TypeScript 5" src="https://shieldcn.dev/badge/TypeScript-5-000.svg?variant=secondary&size=sm&mode=light&logo=typescript" />
    </picture>
  </a>
  <a href="https://ui.shadcn.com/docs/registry">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/shadcn-registry-000.svg?variant=secondary&size=sm&mode=dark&logo=shadcnui" />
      <img alt="shadcn registry" src="https://shieldcn.dev/badge/shadcn-registry-000.svg?variant=secondary&size=sm&mode=light&logo=shadcnui" />
    </picture>
  </a>
</p>

## Contributing

New components, fixes and better demos are all welcome. Start with the
[contributing guide](https://animata.design/docs/contributing), then run the site and Storybook
locally:

```sh
pnpm install
pnpm dev
```

Questions or ideas? Join us on [Discord](https://discord.gg/7wf528yXPq). If Animata saves you time,
a [star](https://github.com/codse/animata/stargazers) helps other people find it.

<a href="https://github.com/codse/animata/graphs/contributors">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/contributors/codse/animata.svg?title=false&preset=transparent&border=false&mode=dark" />
    <img alt="Contributors" src="https://shieldcn.dev/contributors/codse/animata.svg?title=false&preset=transparent&border=false&mode=light" />
  </picture>
</a>

## Made by codse

Animata is built and maintained by [codse](https://codse.com), a product studio. We design and build
web and mobile apps, SaaS products, dashboards and full-stack systems that scale, and we review and
fix AI-generated code before it ships.

**Need a team for your next product?** [Talk to codse](https://codse.com).

## License

MIT. See [LICENSE](https://github.com/codse/animata/blob/main/LICENSE.md). Use it in personal and
commercial projects.

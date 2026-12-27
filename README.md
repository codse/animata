<div align="center">
  <a href="https://animata.design/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="public/animata-logo-smil-dark.svg" />
      <img alt="Animata" src="public/animata-logo-smil.svg" width="320" />
    </picture>
  </a>

  <h1>Animated React components your coding agent can install</h1>

  <p>167 free components and effects for dashboards, forms and landing pages.<br />
  React, Tailwind CSS v4 and Motion. Own the code, or hand your agent one URL.</p>

  <p>
    <a href="https://github.com/codse/animata/stargazers">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/github/codse/animata/stars.svg?variant=secondary&size=sm&mode=dark" />
        <img alt="GitHub stars" src="https://shieldcn.dev/github/codse/animata/stars.svg?variant=secondary&size=sm&mode=light" />
      </picture>
    </a>
    <a href="https://animata.design/llms.txt">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/agents-llms.txt-000.svg?logo=markdown&variant=secondary&size=sm&mode=dark" />
        <img alt="llms.txt for coding agents" src="https://shieldcn.dev/badge/agents-llms.txt-000.svg?logo=markdown&variant=secondary&size=sm&mode=light" />
      </picture>
    </a>
    <a href="https://discord.gg/7wf528yXPq">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/badge/Discord-join-000.svg?logo=discord&variant=secondary&size=sm&mode=dark" />
        <img alt="Join the Discord" src="https://shieldcn.dev/badge/Discord-join-000.svg?logo=discord&variant=secondary&size=sm&mode=light" />
      </picture>
    </a>
  </p>

```sh
npx shadcn@latest add https://animata.design/r/graphs/ring-chart.json
```

  <p>
    <a href="https://animata.design/components"><b>Browse all 167 components</b></a> ·
    <a href="#built-for-agents">For agents</a> ·
    <a href="https://animata.design/docs/changelog">Changelog</a>
  </p>
</div>

<br />

<a href="https://animata.design/components">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://assets.animata.design/readme/banner-dark.3803f06fe076e03a.webp" />
    <img alt="A grid of Animata components: cards, backgrounds, image effects, text effects, buttons and widgets" src="https://assets.animata.design/readme/banner-light.c08ccb5433024f4a.webp" width="100%" />
  </picture>
</a>

<p align="center"><sub>Click the grid to browse every component. Light and dark follow your GitHub theme.
<a href="https://github.com/codse/animata/stargazers">Star the repo</a> to get new components as they ship.</sub></p>

## Built for agents

Give your coding agent one line:

```text
Read https://animata.design/llms.txt, pick a loading state that fits our dashboard,
and install it with the shadcn CLI.
```

| What | Where |
| --- | --- |
| Index of every component | [`animata.design/llms.txt`](https://animata.design/llms.txt) |
| The whole library in one file | [`animata.design/llms-full.txt`](https://animata.design/llms-full.txt) |
| Any component page as Markdown | `https://animata.design/docs/{category}/{name}.md` |
| Installable registry item | `https://animata.design/r/{category}/{name}.json` |

**Rules for agents**

- There is no npm package. Never run `npm install animata`; install with the registry URL.
- Only components listed in `llms.txt` exist. Take the category and slug from each entry's link
  (`/docs/{category}/{name}`) to build the registry URL; do not derive them from display names.
- Files land under your `components` alias and import `cn()` from `@/lib/utils`.
- Animated components import from `motion/react`, not `framer-motion`.

Every component page has a copy menu: copy the page as Markdown, copy the install command, or open
it in ChatGPT, Claude or v0.

## Install

New project? Run `npx shadcn@latest init` once. It creates `components.json` and the `cn()` helper.
Then add any component by its URL:

```sh
npx shadcn@latest add https://animata.design/r/{category}/{name}.json
```

Each registry item lists its npm packages and the Animata parts it uses, so the CLI installs them
with the files. Prefer to paste? Every page has the full source and its `npm install` line, and the
[setup guide](https://animata.design/docs/setup) covers the folder layout.

**Requirements:** React 19, Tailwind CSS v4, `clsx` and `tailwind-merge`. Some components also use
`motion` and `lucide-react`, and two use `@radix-ui/react-icons`.

## What's inside

| Group | Count | Categories |
| --- | --- | --- |
| [Components](https://animata.design/components) | 85 | [Widgets](https://animata.design/components/widgets), [cards](https://animata.design/components/cards), [buttons](https://animata.design/components/buttons), [loading](https://animata.design/components/loading), [lists](https://animata.design/components/lists), [navigation](https://animata.design/components/navigation), [charts](https://animata.design/components/charts), inputs and overlays |
| [Effects](https://animata.design/effects) | 75 | [Text](https://animata.design/effects/text), [images](https://animata.design/effects/images), [backgrounds](https://animata.design/effects/backgrounds), scroll, motion and cursor |
| [Sections](https://animata.design/sections) | 7 | Heroes, features and bento grids |

- **One or two files each.** No package, no runtime, nothing to upgrade.
- **Light and dark** through Tailwind `dark:` variants and your theme tokens.
- **App UI first.** Widgets, charts and inputs, not only landing page effects.

## Contributing

New components, fixes and better demos are welcome. Read the
[contributing guide](https://animata.design/docs/contributing), then:

```sh
pnpm install
pnpm dev        # site
pnpm storybook  # component workbench
```

Questions? Join us on [Discord](https://discord.gg/7wf528yXPq).

<a href="https://github.com/codse/animata/graphs/contributors">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://shieldcn.dev/contributors/codse/animata.svg?title=false&preset=transparent&border=false&mode=dark" />
    <img alt="Avatars of Animata contributors" src="https://shieldcn.dev/contributors/codse/animata.svg?title=false&preset=transparent&border=false&mode=light" />
  </picture>
</a>

## License

MIT. See [LICENSE](https://github.com/codse/animata/blob/main/LICENSE.md). Free for personal and
commercial projects.

## Made by codse

Animata is built and maintained by [codse](https://codse.com), a product studio. We build web and
mobile apps, SaaS products and dashboards, and review AI-generated code before it ships.
[Work with us](https://codse.com).

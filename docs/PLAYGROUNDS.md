# Live component playgrounds

New components have four separate responsibilities:

| File | Responsibility | Distributed to consumers |
| --- | --- | --- |
| `name.tsx` and `.css` | Typed public props, accessible behavior, scoped styling | Yes |
| `name.stories.tsx` | Canonical gallery and Storybook examples, meaningful variants | No |
| `name.playground.tsx` | DialKit configuration, mapping controls to real props, demo callbacks | No |
| `content/docs/category/name.mdx` | Installation, public contract, boundaries and details | Documentation |

The published MDX catalog generates explicit story, component, and optional playground loaders. Only component detail pages load the playground. Gallery thumbnails continue to render clean stories. Existing components without a playground keep their current renderer.

## Add a playground

Use `createPlayground` from `components/playground/create-playground`. Define a stable ID, a `DialConfig`, a pure `getProps(values)` mapping, and a render function. Use `satisfies DialConfig` to preserve inference. The factory registers the panel and renders one inline DialRoot next to the canvas. Use `layout: "wide"` for complete sections; their controls follow the full-width specimen. Controls are enabled in production because this is a public component playground.

Group controls by purpose: content/state, appearance/material, and motion. Start with the component defaults. Use realistic ranges. Connect every control to a real prop. For controlled components, wire callbacks back through `controller.setValue` or `setValues` so the editor and the component remain in sync. Do not put DialKit hooks in installable source or canonical stories.

`getProps` returns serializable public props only. Copy code turns that object into a component snippet; functions must be connected by the consumer. If clipboard access fails, the stage shows the code as selectable text. Reset restores the editor defaults and remounts the example to reset its local state. The preview also remounts after a change finishes, unless the playground reports its own props through `reportProps`, which marks it as holding running state. Changes are local to the running preview and never rewrite source files.

For a simulated host with its own runtime state, use `render(controller, { reportProps })`. Report the serializable props currently rendered from an effect whenever they change. The factory uses them for Copy code, then clears the report on reset. Transfer Queue uses this path so retry, cancel, dismiss, and local file selection export the actual queue. Appearance changes preserve that queue; changing a queue preset replaces it. Select a `light`, `neutral`, or `dark` stage surface to frame the component; these colors do not enter the install bundle.

## Motion contract

Use the [app UI scale](./APP_UI.md) for labels, actions, and editor rows. Shared site tokens have exact fallbacks in published CSS; DialKit remains outside the consumer bundle.

Values and status copy change immediately. Motion belongs to each component: CSS selection transitions for Working Proof, CSS contours and gauge transforms for the instruments, and Motion position layout for File Desk. Keyboard interactions and reduced motion bypass spatial transitions. Configured durations cannot override those accessibility and input-method rules.

- Spectral Metric preserves the gauge ticks and the chart's positional bins between periods. Reading history stays mounted but inert while closed. Empty series is explicit. Invalid percentages clamp safely.
- Working Proof preserves the shared sheets and matching source/result IDs across examples. Measured connectors are supplementary to matching ordinal labels. There is no simulated generation delay.
- File Desk uses position layout to avoid stretching text. Completed files remain the same keyed item; DOM order follows the visible order. Retry and cancel share an action node, and dismissal restores focus. Its demo progresses only when explicitly advanced.
- Session Dock's header is the discoverable expand/collapse control. Press feedback occurs immediately; action commits on release. Hidden controls are inert. Mute is disabled outside a live session, and end/rejoin share a button to preserve focus. No gesture-only action. The host owns microphone permissions, the connection, and elapsed time.

## Verification gate

Check live controls, copy/reset, long text, phone/tablet/desktop layout, keyboard focus, repeated changes, and meaningful empty/connecting/ended states. Build the publication loaders and registry. The registry validator rejects playground/story files and DialKit imports in consumer bundles. Run the production build and representative shadcn install dry-runs.

DialKit 2.0.2 is integrated through its public React API: [official reference](https://github.com/joshpuckett/dialkit/blob/main/docs/reference.md).

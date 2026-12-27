# Design decisions

Settled decisions for the site and docs. Read this before changing site UI, then follow the code it points to. Add a decision here when one is made, and keep each one short.

When sources disagree, trust them in this order:

1. The code, for component APIs, props, and defaults.
2. This file, for design decisions.
3. [App UI scale](./APP_UI.md), [Playgrounds](./PLAYGROUNDS.md), and [Interaction quality](./INTERACTION_QUALITY.md), for detail.

## Principles

- **The component is the subject.** The interface stays quiet so motion leads. Remove anything that competes with a preview.
- **Show motion, not a finished state.** A still image of a component should show it mid-movement.
- **Every control earns its place.** If removing it makes nothing harder, remove it.
- **One click over hidden menus.** Keep common actions visible. Reserve menus for long lists.
- **Say what is true.** Use real props, real behavior, and real numbers.

## Color

- Use flat, solid color. No gradients or glows in site UI.
- Surfaces follow 60 / 30 / 10. The canvas (`--background`) is the 60. The shade family is the 30: `--shade` for the sidebar, panels and fields, `--shade-hover` for hover, `--shade-strong` for selected states and pills, `--border` for edges. Preview tiles and the stage use a softer step of the shade, because they cover most of the canvas. Ink and the brand yellow are the 10.
- Every surface step shares one warm hue, in light and dark. Use the shade tokens, not translucent foreground washes.
- Ink and warm neutrals carry the interface. Actions are ink.
- Yellow `#ffcc00` is for highlights and motion. Never use it for actions, focus, selected states, or large fields.
- Focus is a 2px ink ring with a 2px gap. Selected is a 1px ink outline with a neutral wash.
- Buttons are flat pills with Knile labels and no shadow. Text labels roll on hover with `RollText`, and buttons scale down slightly when pressed.
- Violet is for inline links only.
- Never use copper, rust, bronze, or brown-orange accents.

## Type

- `--font-display` is Knile, for titles and display text.
- `--font-sans` is Alcyone, for the interface and body text.
- `--font-mono` is Paper Mono, for values and prop names.
- `--font-brand` is Urbanist (Google Fonts, OFL), for the lowercase "animata" wordmark only, with no trailing period. Weight 600, tracking `-0.03em`.
- Wordmark lockup: the mark's ink is as tall as the wordmark's ascenders (0.69em) and drops 0.06em below the baseline, an optical offset so the tilted mark reads as centred on the lowercase. The gap is 0.1em. Use `BrandLockup`, not a hand-sized `Icons.logo`.
- Component page titles use Alcyone Medium (500) at 28px (24px on pages 600px and narrower), tracking `-0.015em`, 4px above a 16px regular description: one face for the pair, set apart by weight and size. Other display text still uses Knile Bold.
- Prefer one size and weight changes for hierarchy. Keep interface text near reading size.
- Knile and Alcyone are licensed web fonts. Keep them gitignored under `public/fonts/atipo/`, and load them with `@font-face`. Never install them on a system or commit them.

## Layout

- Group with space first, background shapes second, and lines last.
- The gap between groups is at least twice the gap within a group.
- Avoid a box inside a box. Use a container only when it has a job.
- Keep to a 4px rhythm.
- Icons are 14, 16, or 20px. Use Phosphor in new UI.

## Previews

- **Previews match the page mode.** Light page, light preview. Dark page, dark preview. Never invert a preview for contrast. Separate it with a surface step and a hairline instead.
- Preview cards carry no chrome: no progress lines, timecodes, or labels on the image. The name and category sit below the card.
- A preview shows the component at its best moment, mid-motion where that reads well.
- Code windows follow the page mode too. Each is one bordered box with square corners, like an editor pane: a shade bar on top, then the code panel. Nothing inside a code or terminal window is rounded. Props tables use the same frame: a shade header in mono, names, types and defaults in mono with syntax colors and no chips, and descriptions in body text. Section headings carry no underline.
- A code window for a file is named by its file name alone, highlighted by the file's extension. Files that belong together share one window with a tab per file, as in an editor: the component first, then its stylesheet and helpers. The open tab takes the panel color with a yellow top edge, a square dot marks the file type, and a row under the tabs shows where the open file goes in a project. A lone file shows that path in its bar. Files over 24 lines open folded and fade into a "Show all N lines" button.
- The Source tab is the one place for a component's code: every file the CLI installs, at its install path, in import order (a main file that only re-exports goes second), and nothing else above the code. Install is CLI | Manual tabs. The Manual steps are generated from the same imports: an install command, then the file paths, each opening that file in the Source tab. Installed code imports other components from `@/components/animata/...`, where they land. Copy all files sits in the Manual steps on wide screens only; every copy on the page gives all files with their needs on top as comments. Past six files, the tabs become a file list. Commands read `npx` / `npm` everywhere; the copy menu offers other package managers.

## Component page stage

`components/component-stage.tsx`. One stage serves every component, so it must hold up for small components, large ones, and any number of props.

- Controls sit in a reserved strip at the top of the stage, so they never cover a preview. Do not float controls over the canvas.
- There is no control bar and no dropdowns. Every option is one click.
- **A component page is one 800px column, with the sponsor beside it.** The title, description, preview, tabs and docs share one width from the gutter, so every edge lines up. The preview and its props are one object: a shade tray with 20px squircle corners, the preview sitting on the page color 4px inside it, and the props filling the tray under the preview at full width, with fields in the preview color so they read as part of the stage. They are absent when a component has no editable props.
- **The control strip sits on the tray, outside the canvas, like the props below it.** It has no frame of its own, and its edges line up with the canvas. Left: the view icons (window widths or scenes; the selected one is raised off the tray, the rest muted, names in tooltips), then the size the component renders at (W × H) and, when it is shrunk to fit, the zoom as a small tag. Right: Slow and Reduce motion when they apply, then Full screen, which lifts the stage into an overlay (Escape closes it), Replay, and Copy code (an icon that turns into a check once copied). The props are always shown under the preview, so there is no Props toggle. On a phone the bar keeps only the scenes and the actions: the width presets, drag grip, size and zoom are hidden, and the page frame fills the canvas without an outline of its own.
- **Window widths only where the layout changes.** A component whose layout changes at breakpoints sets `responsive: true` in its doc frontmatter and gets Desktop, Tablet (768px) and Phone (390px), and a grip on the frame's right edge that drags or steps (arrow keys) to any width. The preview renders in a same-origin iframe at full size, never zoomed, so its media queries answer to the frame and show the layout a visitor at that width gets. The frame is pinned to the stage's left edge, so a width change moves only its right side. Desktop fills the stage, and on a stage narrower than a preset the frame stops at the stage width, so Phone can show below 390px; the frame is as tall as the stage and scrolls like a page. The strip shows the width in pixels. Every other component has no width control: a button has no phone layout, and a narrower box around it said nothing. A plain box at 390px never worked, because breakpoints read the browser window, not the box. Scripts still run in the page, so code that reads `window` size or scroll reads the page's; flag only components whose layout change is in CSS.
- **Previews in context, chosen per category.** Next to Replay, an icon-only group (names in tooltips) shows the component where it is used: backgrounds as Canvas, Hero, Card and Mobile; buttons and loaders as Solo, Card and Form; cards as Single and Grid. The first choice is the component alone and is selected by default. Sample copy around it is page furniture in theme tokens, and a hero's copy sits on a soft panel so it reads in light and dark. A doc can replace its category's list with `previews` in frontmatter, and an empty list hides the group. The choice is kept in the address as `?preview=`, so a link opens the same view. Mobile renders in a 390px frame like the responsive widths.
- **Surfaces fill the stage, by opt-in.** A doc with `stage: fill` shows its demo edge to edge under the control bar: no inset, no centring, no scaling, at the stage's own size, so a background or hero reads as the page it would cover. Each doc opts in itself; there is no category default. Only the component-alone view fills; context scenes keep their own layout.
- **A narrow stage favors the component.** Below a 560px stage the canvas turns 4:5 (capped at `60svh`) with a 12px frame, and a responsive component opens at Phone width there. The playback toggles wrap under Replay so Copy code and Props keep the top right.
- On phone-width pages (500px and under) the preview follows the title and the sponsor sits under the preview, before the Guide tabs.
- **Reset appears only after a prop changes.**
- The scale shows only when a component has to shrink to fit.
- Previews replay after a change finishes, not on every step of a drag. Playgrounds with running state, such as an upload queue, keep that state and do not replay.
- If clipboard access fails, show the code as selectable text.
- Slow and Reduce motion appear only where they work. Declare support in `stageSupport` in `lib/component-preview-layout.ts`. A control that does nothing is worse than no control.
  - Slow needs CSS or Web Animations playback. It cannot slow JavaScript-driven Motion animations.
  - Browsers cannot force the reduced-motion media query, so Reduce motion cuts motion directly. A component's own reduced-motion design may differ.
- Pressed controls are raised: the raised surface with `--elevation-raise`, the same as a selected pill.
- **Back and Next live in a footer that stays on screen.** They are fixed-width (200px, 140px on phones), so the layout never moves with a neighbor's name, and they walk the categories in sidebar order without dead ends. ← and → page when no field has focus. Next uses the strong shade, not ink.
- The scrubber between them is a pointer shortcut only: one hairline per component in the category, growing from a shared baseline by pixel distance to the pointer, each on its own spring. It is hidden on touch and from screen readers, since the sidebar lists every component.
- **A component page is bar, content, pager.** The breadcrumb bar (48px, with GitHub on the right) and the pager live in the layout, outside the route frame. They stay mounted while pages change. On the click, the sidebar selection, the trail and the pager move to the next page at once; the current content stays on screen at full strength while the next page loads, and the next page replaces it in one frame, with no dimming or fade. Home has its own bar instead of the sidebar, so a move to or from home swaps the bar and the page together, never one ahead of the other. Pages and their demo code load on intent (pointer over, focus, touch) rather than for every link on screen, the pager's Previous and Next load ahead, and Home and Components load once the page on screen is idle, unless the browser asks to save data. `[` and `]` page to the previous and next component, shown as key hints on the pager; they do nothing while typing, inside the stage, in a dialog, or with a modifier held. Arrow keys stay with scrolling and the demos. The main tab is called Guide, since it holds install steps, usage, behavior notes and props. Smooth wheel scrolling is off when the system asks for reduced motion.
- **Every page but home opens with the same bar.** The breadcrumb sits on the left and GitHub on the right on component pages, galleries, docs, the blog and standalone pages alike; demos run full screen without it. Every group and category crumb carries its count token, on galleries and component pages alike. A gallery has no second row: its sort sits beside GitHub, which drops to its mark on phones, lined up under the phone bar's menu button. Icon-only on phones, the sort icon matches the GitHub mark: 16px, in the same ink. The theme switch lives in the sidebar, not the bar.
- The shared top row (wordmark, page titles, breadcrumbs) sits at y 8 to 40, set by `--top-row`. Bars around it are 8, 32, 8: 48px tall.
- **The gallery header is the top bar.** The trail names the view with its counts, and sort sits beside GitHub. Sort is one quiet picker (an icon, the current order, a chevron) that opens the browser's own list. There is no filter field; search lives in the sidebar. There is no description, and the heading stays for screen readers. The grid starts 16px under the bar, and so does the first line of every other page: component pages, docs, the blog and Resources.
- Sort has three orders. Featured puts the hand-picked components first, then takes one component from each category in turn, newest first, so the first screens show the range of the library. Newest uses the day each component was first added, kept in `config/component-dates.json`; run `pnpm sync:component-dates` after adding components (file times can't be used, since a fresh checkout stamps every file with the clone time). A–Z is by name.
- Once every tile has loaded, the gallery ends with a quiet mono sign-off ("You've reached the end", "That's the whole folder", "Want more? Make one"…), picked from a short list by hashing the view's title so each category keeps its own line, between two mirrored pen flourishes (a dot, a rolling wave, one loop). When the note scrolls in, each dot pops and its line draws in toward the note, then the words fade up. With reduced motion they are simply there.
- **A sidebar category opens into its components.** The chevron sits in the icon column, so category names line up with the icon links, and it opens or closes the list without navigating. The components hang off a 1px guide line under the chevron, A to Z, the same order Back and Next walk. The current component takes the selected pill and its stretch of the line turns ink; its category stays plain. A category is open while it holds the page or is selected, until its chevron says otherwise, and an open category's row sticks to the top while its list scrolls. Rows keep the 30px pitch of the other sidebar links.
- The sidebar is the navigation, so the gallery has no category tabs. The group step of the breadcrumb is the collection picker: it opens a menu of Components, Effects and Sections with their counts. On phones the 48px bar holds only the logo mark, lined up with the breadcrumb under it, and the menu, which opens the sidebar's categories; the breadcrumb bar under it is 44px.
- **A tile is one object, shaped like a folder.** A shade tab at the top left holds the name. The category is a small uppercase mono label that fades in at the body's bottom-left corner on hover or focus (only while the grid mixes categories). A round shade arrow sits in the notch to its right, and the preview fills the body below, centered. No edge and no description in the card. The tab, the curve and the body share one color, so hovering the name or the arrow steps the whole shape up one shade at once and the arrow turns to point right. Only the name and the arrow are links. The preview plays a recorded loop (or a still, for components that move only on hover or click) and stays a recording under the pointer: a live component mounted over a loop restarts from its first frame and jumps, so the interactive version lives on the docs page. The preview never opens the page, stays out of the tab order and the accessibility tree, and links inside a demo do not navigate. Recordings come in light and dark and are made from the live tile itself, so the two frame the component the same way; `pnpm previews:build` films them and `lib/preview-media.json` lists them. A tile with no recording stays live while on screen. Live tiles mount one at a time in idle moments, never while the page is scrolling, so a grid never runs every component at once.
- Each tile measures what its preview actually draws and scales that to the shared 84% fill, centered. Content wider than its canvas still counts, so it shrinks to fit instead of spilling out of the card; content above or below the canvas does not, since that is scroll length or an exit sliding away. Hidden shapes, such as a hover arrow parked to one side, are left out, while hidden text counts because it is about to appear. The tile samples a few times while entrances play and keeps the union. Canvas sizes in `lib/component-preview-layout.ts` are only a starting guess. Components still never grow past their real size. Backgrounds are the exception: they are surfaces, so they cover a window inset 12px from the tile body on every side, with 8px corners, cropping what overflows, so every background tile shows the same window. Heroes and bento grids stay fitted whole, because cropping a layout cuts off its content, and so does a background that is really a card (Moving Gradient).
- The desktop sidebar collapses to a 56px rail (toggle, search, theme) with the panel button or ⌘\. The choice is remembered and restored before first paint, so the page never jumps.
- **The home page has no sidebar.** It leads with the hero, so a 64px top bar takes its place, its content held to a 1280px frame so it lines up with the sections below. The wordmark sits left; Components, Effects, Sections and Docs sit centered on a shade pill, the hovered one lifting onto a raised pill; on the right, search folds to its icon and ⌘K, then the theme switch and a solid Star button, the only filled control in the row. Phones keep the menu bar and its drawer. Every other page keeps the sidebar.
- **Ads take a fixed box.** The home page and component pages show a classic unit in a 330 by 124px box; an ad, our own card, or a slow load all take the same space, so nothing below moves. Only the component page's wide rail holds a taller cover unit, and it sits beside the content, not above it.
- **Email sign-up is a corner card, not a pop-up.** It waits for 90 seconds of the site in view, counted across pages in a session, never takes focus or dims the page, and sits above the pager where there is one. Copy: "Get new components by email" / "One email when something ships. Unsubscribe anytime.", Subscribe beside the field, and on desktop a close button in the corner. Closing snoozes it for 30 days; subscribing ends it. Phones get a full-width card with Not now and Subscribe as two even buttons, since a corner × is a small target there.
- **The exit card gives, never asks.** On desktop only, after 15 seconds on the site, a pointer leaving through the top edge opens one card per session, never over another dialog or menu. It picks one of four at random: a slot reel of real component names that lands on one to open, the star count rolling up by one as the pointer or focus reaches Star on GitHub, the bookmark shortcut (⌘D or Ctrl+D, and pressing it closes the card), and a reel of the category glyphs with a Star button. Email stays with the corner card.
- **The browser remembers the visitor, and nothing leaves it.** `lib/visitor.ts` keeps two things in localStorage: that this browser subscribed (any form, or an already-subscribed reply), which retires the corner card, the home page's sign-up section, the gallery's closing sign-up and the email house ad; and the day of the last visit. The first page of a session pins the previous visit for the whole session and stamps today, so labels hold still while someone browses. Components added after that day, and never more than 30 days back, get a yellow New pill on gallery tabs and sidebar rows, and their category a yellow dot. A first visit has no day to go by, so it marks the last 30 days; someone back after months sees the last month, not half the library. Added dates come from `config/component-dates.json` and only from there, since an edit must never make an old component look new: run `pnpm sync:component-dates` when components land, and the build fails until every published component has one.
- **Menus share one style.** A dropdown has 12px corners and 4px padding, with 36px rows (40px on phones), 2px apart, 14px labels and 16px icons in one column. In light mode it is a white panel with a 1px `--border` edge and a soft shadow, so it lifts off the shaded sidebar and preview tiles; hover is a `--shade` fill and the current choice a `--shade-hover` fill. In dark mode it is a shade surface with `--elevation-float`, hover is a `--shade-hover` fill, and a menu that picks one of a few marks the current one as a raised pill. Never a checkmark alone. Groups get a small muted label, not a hairline. Radix moves focus with the pointer, so a focus ring shows only while the keyboard drives the menu.
- **Depth, not lines.** Regions are told apart by surface (sidebar shade, canvas, preview shade), never by a gray hairline. The breadcrumb bar ends in a 1px border line so it reads as the page's top bar while content scrolls under it; the pager sits on the canvas with no edge; content fades out above the pager. Gallery cards are borderless shade surfaces with 16px squircle corners, and the stage is a shade tray around the page-colored preview. Only what sits above the page casts a shadow: `--elevation-float` for floating menus, `--elevation-raise` for selected pills, pressed controls, and a focused field. Dark mode adds a faint light edge to both, since dark surfaces need one to separate. The only remaining lines are the breadcrumb bar's bottom edge, the tab baseline, and the sidebar's guide line under an open category.
- **Pages share one centered frame.** The docs pages, component pages and the gallery keep to one 1140px frame (`--page-max`) beside the sidebar, inset by `--page-inset`: the shared `--gutter` (24px, 16px on phones) until the window is wide enough, then centered. Bars and content use the same inset, so their edges line up. Long prose keeps a 760px measure, aligned left, with the docs outline on the right edge. In the gallery the frame holds at most four columns of tiles.
- **The blog shares that frame, with its posts beside the article.** The post list starts on the breadcrumb's left edge, the outline ends on GitHub's right edge, and all three columns start 16px under the bar. Posts and the pager run newest first. A title wraps to three lines and shows its date, because a title cut short in a narrow list says little. The list appears once the page area reaches 768px, the outline at 1024px.
- **Page content is container responsive.** The page area (`.library-route`) is a size container named `page`, and everything inside it lays out by that width with `@…/page:` variants or `@container page` rules, never the viewport. The sidebar changes the space by 184px, so viewport breakpoints would be wrong half the time. Chrome that belongs to the window (sidebar, phone header, gutter, pager) keeps viewport media queries. The docs outline appears once the page area reaches 1024px.
- **Star counts are live but never wait on GitHub.** `useGitHubStars()` renders the count saved in `config/github-stars.ts` at once, then swaps in the live count from the GitHub API once it arrives. Every count on a page shares one request. If GitHub fails or rate-limits, the saved count stays. Every star count on the site goes through this hook.
- **The Pro page shows components in use.** `/pro` opens with what a purchase covers and its price, then shows each component inside a screen it suits (a sign-in page, a music player, a 404), named in the caption. The screens sit in two rows that scroll sideways together, so the list stays short as it grows. Under them, one button opens `/pro/all`, which shows every Pro component in the same grid as `/components`, without ads and without a Pro badge on each tile, since all of them are Pro. Every screen is a still picture and the real component runs in one screen at a time: the one under the pointer or focus, or in the middle of the window on touch. Prototypes that are not in Pro yet sit in their own section with a violet edge and "Not in Pro yet"; violet means only that on this page. List them in `config/pro.ts`, with no dates, and only what will be finished.
- **The Pro price counts its 30 days.** The pricing section on `/pro` shows the launch price in ink and the price after it in grey, at the same display size. Under them, a bar has one strip for each day at the launch price: days left are cut from Reeded Glass, which runs while the bar is on screen, and days gone are empty. The end date is real and never moves. The higher price is never crossed out, because Pro has not sold at it. After the last day the page shows the regular price alone, cut from the same component. Until `checkoutOpened` has a date in `config/legal.ts`, every strip is lit, no date shows, and the buttons say "Create your account". The terms sit under the price as short pairs, and tax, refund and seller details go in one small paragraph.
- **Sidebar labels end on one edge.** Names start on the left; the Pro badge and the New pill sit at the right end of the row, in line with the category counts, and a long name is cut short before them. Where every component in a category is Pro, one badge beside the category's count stands for all of them.
- **Pro sits in the sidebar's Browse group.** It is a plain link after Components, with an icon like its neighbors and no badge, since the label already says Pro.
- **The account pages count with ten slats.** Every page on the account host is one 640px column: bar, slats, text and footer share both edges. Each slat is a strip of a Pro component and stands for one of ten: minutes left on a sign-in link, then tokens left to make. A used one drops out of the row, and a token shows the strip it took beside its name. The drop is the only motion. Type is Urbanist alone, 600 for titles and actions and 500 for the rest, because Knile and Alcyone are licensed for the docs site only. Links are ink with an underline.
- There is no site footer. Site links (Getting started, Changelog, Tools & resources, Contribute, GitHub) live in the sidebar, so pages end with their content or the pager.

## Word list

Use these exact words in the interface.

| Use | Not | Means |
| --- | --- | --- |
| Replay | Restart, Play again | Run the animation from the start |
| Slow | Slow-mo, Speed, Rate | Play the preview at quarter speed |
| Reduce motion | Accessibility mode, Calm mode | Show the reduced-motion version |
| Desktop, Tablet, Phone | Viewport, Device, Size, Mobile | The window width the preview renders at |
| Props | Settings, Controls, Customize | Show or hide the Props column |
| Preset | Template, Example, Variant | A saved set of props |
| Reset | Clear, Restore, Revert | Return every prop to its default |
| Copy code | Export, Get code, Use this | Copy the component with your props |

## Writing

- Lead with facts: counts, behavior, and what a thing does. Avoid slogans.
- Cut filler words. Say each thing once.
- Prop names keep their exact code spelling.

## Considered and rejected

Do not bring these back without a new reason.

| Idea | Why not |
| --- | --- |
| Inverted previews | They hide how a component ships in the current mode |
| A site-wide accent picker for previews | Components have their own styles, so a pick recolors only a few and looks broken on the rest. Color props are edited per component in the Props panel |
| Progress lines and timecodes on cards | Chrome that competes with the subject |
| Filmstrip of frames on the stage | Frames look identical when small, and thumbnails fail for very large or very small components |
| Speed and size dropdowns | Form fields in a playback area add weight and hide a one-click choice |
| One options button for all controls | Hides controls behind an unlabeled icon |
| Separate step buttons | Not needed to see, tune, or copy a component |

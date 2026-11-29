# App UI scale

App chrome, live controls, and the controls inside published components use the same scale.

User direction: never use copper, rust, bronze, or brown-orange accents. Prefer charcoal and cool neutral surfaces with blue interaction color. Use green for success and restrained red for errors. Avoid paper-folder styling for file transfers.

| Element | Specification |
| --- | --- |
| Title | 16px / 20px, 500 |
| Label | 13px / 16px, 500 |
| Body | 14px / 20px, 400 |
| Button | 32px tall, 10px corners |
| Data row | 40px minimum; grows when its content wraps |
| Store row | 44px minimum |
| Badge | 20px tall, 6px corners, `#CAFACE` fill, `#15B042` text |
| Switch | 24×14px track, 10px thumb, `#0077E6` when on |
| Text | `#333333` default, `#777777` subtle on light surfaces |

`styles/app-ui.css` defines the `--app-ui-*` tokens. Installable component CSS includes exact fallbacks, so copied components do not depend on the site stylesheet. Consumers should load Inter and can override the shared variables in their own scope. The site and Storybook load Inter locally.

Display headlines, metric readouts, illustration geometry, and circular participant controls retain their own scale. Sidebar navigation retains its 28px rows. Dark surfaces keep their existing contrast-aware text colors. Badges have secondary, destructive, and outline variants for states that should not imply success.

Signal Room uses a native button with `role="switch"`, a stable accessible name, and `aria-checked` to represent whether its microphone is enabled. The host still owns microphone state and permissions. Its switch responds immediately; pointer changes interpolate the thumb, while keyboard input and reduced motion have no spatial transition.

Transfer Queue (`FileDesk`) uses 40px file rows with an ellipsis and file size. Active progress and failure explanations add space only to the corresponding row. Native disclosures retain the full filename and metadata, with a height transition where the browser supports `::details-content`. Status and action columns reserve their space across state changes. Stable IDs, transfer progress, action callbacks, and focus restoration are independent of the visual scale.

See [Interaction quality](INTERACTION_QUALITY.md) for the motion and layout continuity requirements applied to every new component.

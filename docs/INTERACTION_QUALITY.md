# Interaction quality

Every visible change needs a reason. Use motion to explain an object's movement, reveal related content, or show a change in status. Feedback starts on press; actions commit on release. Never delay an action to finish an animation.

| Change | Intention | Behavior |
| --- | --- | --- |
| Collection and subsection filters | Preserve recognition of surviving examples | Stable keys and preview instances; position transitions, no scale. Column count follows viewport width. New and removed examples fade for 150ms. |
| Results and subsection bar height | Keep content and the footer from snapping | Measure natural contents and resize the containing space over 250ms, without scaling descendants. |
| Selected filter outside the scroll view | Keep the chosen subsection visible | Smooth recentering on pointer selection; immediate correction on resize and keyboard selection. |
| Native file disclosure | Connect metadata to its row | Reversible 250ms height and opacity transition through `::details-content`; preserve native disclosure semantics. Browsers without this CSS capability retain native disclosure behavior. |
| File progress and recovery | Explain the state of this transfer | Progress fill moves to the host's actual value. Progress and error space expand and collapse; filenames retain stable columns. No simulated wait or invented progress. |
| File added or dismissed | Explain where the row went | Collapse/expand its natural height, fade its contents, and retain the order of other keyed rows. Move focus to the next action after dismissal. |
| Live controls and copy feedback | Keep the specimen and actions anchored | Reserve the editor's scrolling area, copy-button width, and feedback lines. The specimen stays at the top of its canvas as content changes. Loading uses the same editor chrome. |
| Installation and Source tabs | Connect two views of the same component | Resize the panel wrapper while content slides 8px and fades. Keep both panels mounted; inactive content is inert and hidden to assistive technology. |
| Mobile navigation | Show where navigation lives | Enter from the left with no bounce; dismiss along the same path, faster than entry. Keep navigation interruptible. |

Use `cubic-bezier(0.22, 1, 0.36, 1)` for surface movement and resize. A duration is chosen for the operation, not because it happens to match another number. Keep copy-confirmation feedback long enough to read; its timeout never blocks another action.

Keyboard interactions and reduced motion suppress spatial movement. Reserve native focus, Escape dismissal, and visible status information. Never hide a delay with a loading animation.

An interrupted exit must restore the complete resting state, including pointer events. Test reversal while the exit is still running, not only after it settles.

Before publishing, check rapid filter reversal, sorting, search/clear, browser history, retained preview IDs and widths, pointer and keyboard disclosures, retry/cancel/dismiss focus, empty states, copy feedback dimensions, and mobile overflow. Inspect the production build as well as development: hot refresh is not evidence of an interaction defect.

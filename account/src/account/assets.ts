/** Scripts for the account pages, served by the Worker so the pages need no inline code. */

/** Runs before the page paints: follows the system's light or dark setting, like the site does. */
export const THEME_JS = `(() => {
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const apply = () => document.documentElement.classList.toggle("dark", dark.matches);
  apply();
  dark.addEventListener("change", apply);
})();
`;

/** Copy buttons: `data-copy="<id>"` copies the text of that element. */
export const APP_JS = `document.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-copy]");
  if (!button) return;
  const source = document.getElementById(button.dataset.copy);
  if (!source) return;
  try {
    await navigator.clipboard.writeText(source.textContent);
    button.dataset.label ??= button.textContent;
    button.textContent = "Copied";
    clearTimeout(button.copiedTimer);
    button.copiedTimer = setTimeout(() => (button.textContent = button.dataset.label), 1500);
  } catch {
    getSelection().selectAllChildren(source);
  }
});
`;

/** Checkout page: sets the payment script up; it opens the checkout for the transaction in the URL. */
export const PAY_JS = `(() => {
  const root = document.getElementById("pay");
  if (!root || !window.Paddle) return;
  const account = root.dataset.account;
  if (root.dataset.environment === "sandbox") Paddle.Environment.set("sandbox");
  Paddle.Initialize({
    token: root.dataset.token,
    checkout: { settings: { displayMode: "overlay", successUrl: account + "/?checkout=done", allowLogout: false } },
    eventCallback(event) {
      if (event.name === "checkout.closed") location.href = account + "/";
    },
  });
})();
`;

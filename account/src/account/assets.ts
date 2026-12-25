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

/** Offer page: opens the slat under the pointer. A finger can slide along the row, since closed slats
 * are too thin to tap on a phone. Without this script the slats still open by tap and arrow key. */
export const SLATS_JS = `(() => {
  const root = document.querySelector("[data-slats]");
  if (!root) return;
  const row = root.querySelector("fieldset");
  const inputs = [...row.querySelectorAll("input")];
  const [name, text] = root.querySelector("[data-slat-caption]").children;
  const caption = (input) => {
    name.textContent = input.getAttribute("aria-label").split(":")[0];
    text.textContent = input.dataset.caption;
  };
  const open = (input) => {
    if (!input || input.checked) return;
    input.checked = true;
    caption(input);
  };
  row.addEventListener("change", (event) => caption(event.target));
  row.addEventListener("pointerover", (event) => {
    if (event.pointerType === "mouse") open(event.target.closest("label")?.control);
  });
  let startX = null;
  row.addEventListener("pointerdown", (event) => {
    startX = event.pointerType === "mouse" ? null : event.clientX;
  });
  row.addEventListener("pointermove", (event) => {
    if (startX === null || Math.abs(event.clientX - startX) < 6) return;
    const { left, width } = row.getBoundingClientRect();
    const at = Math.floor(((event.clientX - left) / width) * inputs.length);
    open(inputs[Math.max(0, Math.min(inputs.length - 1, at))]);
  });
  for (const end of ["pointerup", "pointercancel"]) addEventListener(end, () => (startX = null));
  caption(inputs.find((input) => input.checked));
})();
`;

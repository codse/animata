/** Scripts for the account pages, served by the Worker so the pages need no inline code. */

/** Runs before the page paints: follows the system's light or dark setting, like the site does. */
export const THEME_JS = `(() => {
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const apply = () => document.documentElement.classList.toggle("dark", dark.matches);
  apply();
  dark.addEventListener("change", apply);
})();
`;

/** Account pages. A form's button is disabled and shows `data-busy` while the form is sent. Copy buttons: `data-copy="<id>"` copies the text of that element. The page after a
 * link was sent counts its minutes down, one slat each, and holds "Resend" back for a while.
 * The page after a payment waits for Pro to arrive. */
export const APP_JS = `(() => {
  let restore = null;
  document.addEventListener("submit", (event) => {
    // One form at a time: a second press, or the other sign-in button, does nothing.
    if (restore) return event.preventDefault();
    const button = event.submitter ?? event.target.querySelector("[data-busy]");
    if (!button?.dataset.busy) return;
    const inputs = [...event.target.querySelectorAll("input:not([type=hidden])")];
    const others = [...document.querySelectorAll("button[data-busy]")].filter((other) => !other.disabled);
    const status = document.querySelector("[data-busy-status]");
    const label = button.textContent;
    const minWidth = button.style.minWidth;
    // Keeps the button from getting narrower under the pointer.
    button.style.minWidth = button.offsetWidth + "px";
    button.setAttribute("aria-busy", "true");
    button.textContent = status.textContent = button.dataset.busy;
    for (const input of inputs) input.readOnly = true;
    for (const other of others) other.disabled = true;
    const timer = setTimeout(() => restore?.(), 20000);
    restore = () => {
      clearTimeout(timer);
      restore = null;
      button.style.minWidth = minWidth;
      button.removeAttribute("aria-busy");
      button.textContent = label;
      status.textContent = "";
      for (const input of inputs) input.readOnly = false;
      for (const other of others) other.disabled = false;
    };
  });
  // Back from the next page, the browser may show this one as it was left.
  addEventListener("pageshow", (event) => {
    if (event.persisted) restore?.();
  });
})();

document.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-copy]");
  if (!button) return;
  const source = document.getElementById(button.dataset.copy);
  if (!source) return;
  const status = document.querySelector('[data-copy-status="' + button.dataset.copy + '"]');
  try {
    await navigator.clipboard.writeText(source.textContent);
    button.dataset.label ??= button.textContent;
    button.textContent = status.textContent = "Copied";
    clearTimeout(button.copiedTimer);
    button.copiedTimer = setTimeout(() => {
      button.textContent = button.dataset.label;
      status.textContent = "";
    }, 1500);
  } catch {
    getSelection().selectAllChildren(source);
  }
});

(() => {
  const page = document.querySelector("[data-link-left]");
  if (!page) return;
  const opened = Date.now();
  const end = opened + Number(page.dataset.linkLeft);
  const text = page.querySelector("[data-minutes]");
  const row = document.querySelector("[data-minute-slats]");
  const again = page.querySelector("[data-cooldown]");
  const badge = again?.querySelector("[data-wait]");
  const ready = opened + Number(again?.dataset.cooldown ?? 0) * 1000;
  let shown = null;
  const tick = () => {
    const now = Date.now();
    const minutes = Math.ceil((end - now) / 60000);
    if (minutes <= 0) {
      clearInterval(timer);
      location.reload();
      return;
    }
    if (minutes !== shown) {
      shown = minutes;
      text.textContent = minutes === 1 ? "1 minute" : minutes + " minutes";
      row.setAttribute("aria-label", text.textContent + " left on this link");
      [...row.children].forEach((slat, i) => slat.toggleAttribute("data-down", i >= minutes));
    }
    if (badge?.isConnected) {
      const wait = Math.ceil((ready - now) / 1000);
      again.disabled = wait > 0;
      badge.hidden = false;
      badge.textContent = "0:" + String(wait).padStart(2, "0");
      if (wait <= 0) {
        // Keeps the link beside the button from moving.
        again.style.minWidth = again.getBoundingClientRect().width + "px";
        badge.remove();
      }
    }
  };
  const timer = setInterval(tick, 1000);
  tick();
})();

(() => {
  const waiting = document.querySelector("[data-paying]");
  if (!waiting) return;
  const slow = document.querySelector("[data-paying-slow]");
  const opened = Date.now();
  const check = async () => {
    try {
      // Signed out, this gets the sign-in page, which isn't JSON, so the wait goes on.
      const response = await fetch("/checkout/status?for=" + waiting.dataset.paying);
      if ((await response.json()).pro) return location.replace("/");
    } catch {}
    const passed = Date.now() - opened;
    if (passed > 60000) {
      waiting.hidden = true;
      slow.hidden = false;
    }
    if (passed < 1800000) setTimeout(check, passed > 60000 ? 15000 : 3000);
  };
  setTimeout(check, 3000);
})();
`;

/** Checkout page: sets the payment script up; it opens the checkout for the transaction in the URL. */
export const PAY_JS = `(() => {
  const root = document.getElementById("pay");
  if (!root) return;
  const failed = () => {
    root.querySelector("[data-opening]").hidden = true;
    root.querySelector("[data-failed]").hidden = false;
  };
  if (!window.Paddle) return failed();
  const account = root.dataset.account;
  if (root.dataset.environment === "sandbox") Paddle.Environment.set("sandbox");
  Paddle.Initialize({
    token: root.dataset.token,
    checkout: { settings: { displayMode: "overlay", successUrl: account + "/?checkout=done", allowLogout: false } },
    eventCallback(event) {
      if (event.name === "checkout.closed") location.href = account + "/";
      if (event.name === "checkout.error") failed();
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

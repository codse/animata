/** Static files for the account pages, served by the Worker so the pages need no inline code. */

export const APP_CSS = `:root{color-scheme:light dark;--bg:#fdfcfa;--ink:#333;--mute:#737373;--line:#e4e2de;--shade:#f3f2ef;--shade-hover:#edebe7;--err:#b42318;--link:#6d4aff;
font:14px/20px ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
@media (prefers-color-scheme:dark){:root{--bg:#171615;--ink:#e8e6e3;--mute:#9a9792;--line:#2e2c2a;--shade:#22211f;--shade-hover:#2a2927;--err:#f97066;--link:#a594ff}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink)}
.bar{display:flex;align-items:center;gap:12px;height:48px;padding:0 16px;border-bottom:1px solid var(--line)}
.brand{font-weight:600;color:var(--ink);text-decoration:none;letter-spacing:-.03em}.bar-end{margin-left:auto;display:flex;align-items:center;gap:12px}
main{max-width:760px;margin:0 auto;padding:32px 16px 64px}section{margin-bottom:40px}.narrow{max-width:400px}
h1{font-size:24px;line-height:32px;font-weight:500;margin:0 0 12px}h2{font-size:16px;font-weight:500;margin:24px 0 8px}
p{margin:0 0 12px}.mute{color:var(--mute)}.small{font-size:13px}.error{color:var(--err)}.notice{background:var(--shade);padding:8px 12px;border-radius:10px}
a{color:var(--link)}code,.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px}
button,.button{display:inline-flex;align-items:center;justify-content:center;height:32px;padding:0 14px;border-radius:999px;border:0;font:inherit;font-weight:500;cursor:pointer;text-decoration:none}
.primary{background:var(--ink);color:var(--bg)}.secondary{background:var(--shade);color:var(--ink)}.secondary:hover{background:var(--shade-hover)}
.ghost{background:none;color:var(--mute);padding:0 4px}.danger{background:var(--shade);color:var(--err)}.wide{width:100%}
input,select{height:36px;padding:0 12px;border:0;border-radius:10px;background:var(--shade);color:var(--ink);font:inherit;min-width:0}
input:focus-visible,select:focus-visible,button:focus-visible,a:focus-visible{outline:2px solid var(--ink);outline-offset:2px}
.stack{display:grid;gap:8px}.row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:16px}.row input{flex:1 1 220px}
.or{text-align:center;color:var(--mute);margin:12px 0}
table{width:100%;border-collapse:collapse}th,td{text-align:left;height:40px;padding:0 8px;border-bottom:1px solid var(--line);font-weight:400}th{color:var(--mute);font-size:13px}.end{text-align:right}
.empty{padding:24px;border:1px dashed var(--line);border-radius:14px;color:var(--mute)}
.code{display:flex;gap:8px;align-items:flex-start;background:var(--shade);border-radius:10px;padding:8px 8px 8px 12px;margin-bottom:12px}
.code pre{flex:1;margin:4px 0;white-space:pre-wrap;word-break:break-all}
@media (max-width:600px){th:nth-child(2),td:nth-child(2),th:nth-child(3),td:nth-child(3){display:none}}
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

/** The sign-in email, in the same frame as Animata's release emails: the bar, a headline over a quiet
 * field of controls, one tray for the thing to do, and a thread down to the last line. Email clients
 * need tables, inline styles and a picture for each theme. Every line still reads without pictures.
 * `fetchPriority="low"` keeps React from adding preload tags, which emails have no use for. */

import type { CSSProperties, ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { siteMedia } from "@/lib/site-media";
import { LINK_SECONDS } from "../sent-link.ts";

const FONT =
  "Urbanist, -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const LIGHT = {
  canvas: "#fdfcfb",
  tray: "#f2f1ee",
  ink: "#333333",
  soft: "#6b6965",
  thread: "#bdb9b0",
};
const DARK = {
  canvas: "#0b0b0a",
  tray: "#191816",
  ink: "#f2f1ee",
  soft: "#a09fa6",
  thread: "#45423e",
};
/** The space between the edge and the trays, and from there to the text. */
const EDGE = 16;
const TEXT = EDGE + 12;
const MINUTES = LINK_SECONDS / 60;

const css = (origin: string) => `
@font-face{font-family:Urbanist;src:url('${origin}/urbanist-500.woff2') format('woff2');font-weight:500}
@font-face{font-family:Urbanist;src:url('${origin}/urbanist-600.woff2') format('woff2');font-weight:600}
:root{color-scheme:light dark;supported-color-schemes:light dark}
body{margin:0;padding:0;-webkit-text-size-adjust:100%}
img{border:0;display:block}
.dk{display:none;max-height:0;overflow:hidden}
@media (max-width:620px){.h1{font-size:36px !important}}
@media (prefers-color-scheme:dark){
.canvas{background-color:${DARK.canvas} !important}
.tray{background-color:${DARK.tray} !important}
.ink{color:${DARK.ink} !important}
.soft{color:${DARK.soft} !important}
.button{background-color:${DARK.ink} !important}
.button a{color:${DARK.canvas} !important}
.thread{border-color:${DARK.thread} !important}
.field{background-image:url('${siteMedia("account/email/field-dark.png")}') !important}
.lt{display:none !important}
.dk{display:block !important;max-height:none !important;overflow:visible !important}
}`;

const Table = ({
  width = "100%",
  className,
  style,
  children,
}: {
  width?: string | number;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) => (
  <table
    role="presentation"
    width={width}
    cellPadding={0}
    cellSpacing={0}
    className={className}
    style={style}
  >
    <tbody>{children}</tbody>
  </table>
);

const type = (size: number, color: string, weight = 500, line = 1.55): CSSProperties => ({
  margin: 0,
  fontFamily: FONT,
  fontSize: size,
  lineHeight: line,
  fontWeight: weight,
  color,
});

export function SignInEmail({ url, origin }: { url: string; origin: string }) {
  /** A drawing with a version for each theme. */
  const drawing = (
    name: "lockup" | "thread-start" | "thread-end",
    width: number,
    height: number,
    alt = "",
  ) => {
    const text = { ...type(18, LIGHT.ink, 600, 1.2), width, height };
    const file = (theme: "light" | "dark") => siteMedia(`account/email/${name}-${theme}.png`);
    return (
      <>
        <img
          className="lt ink"
          src={file("light")}
          width={width}
          height={height}
          alt={alt}
          fetchPriority="low"
          style={text}
        />
        <img
          className="dk ink"
          src={file("dark")}
          width={width}
          height={height}
          alt={alt}
          fetchPriority="low"
          style={{ ...text, display: "none" }}
        />
      </>
    );
  };
  const bare: CSSProperties = { padding: 0, fontSize: 0, lineHeight: 0 };
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <meta name="color-scheme" content="light dark" />
        <meta name="supported-color-schemes" content="light dark" />
        <title>Your Animata sign-in link</title>
        <style>{css(origin)}</style>
      </head>
      <body className="canvas" style={{ margin: 0, padding: 0, backgroundColor: LIGHT.canvas }}>
        {/* The line inboxes show after the subject. */}
        <div style={{ display: "none", maxHeight: 0, overflow: "hidden", opacity: 0 }}>
          {`It works once, for the next ${MINUTES} minutes.${"\u2007\u034f".repeat(60)}`}
        </div>
        <Table className="canvas" style={{ backgroundColor: LIGHT.canvas }}>
          <tr>
            <td align="center">
              <Table width={600} style={{ width: "100%", maxWidth: 600, textAlign: "left" }}>
                <tr>
                  <td style={{ padding: `20px ${TEXT}px 14px` }}>
                    <a
                      href="https://animata.design/"
                      style={{ display: "inline-block", textDecoration: "none" }}
                    >
                      {drawing("lockup", 84, 23, "animata")}
                    </a>
                  </td>
                </tr>
                <tr>
                  <td
                    className="field"
                    style={{
                      padding: `28px ${TEXT}px 28px`,
                      backgroundImage: `url('${siteMedia("account/email/field-light.png")}')`,
                      backgroundSize: "600px auto",
                      backgroundPosition: "right top",
                      backgroundRepeat: "no-repeat",
                    }}
                  >
                    <p className="soft" style={{ ...type(14, LIGHT.soft, 600), marginBottom: 8 }}>
                      Account
                    </p>
                    <h1
                      className="ink h1"
                      style={{ ...type(44, LIGHT.ink, 600, 1.05), letterSpacing: "-0.035em" }}
                    >
                      Your sign-in link
                    </h1>
                  </td>
                </tr>
                <tr>
                  <td style={bare}>{drawing("thread-start", 260, 20)}</td>
                </tr>
                <tr>
                  <td style={{ padding: `0 ${EDGE}px` }}>
                    <Table>
                      <tr>
                        <td
                          className="tray"
                          style={{
                            padding: "0 4px 4px",
                            borderRadius: 20,
                            backgroundColor: LIGHT.tray,
                          }}
                        >
                          <p style={{ ...type(13, LIGHT.soft), padding: "11px 12px 10px" }}>
                            <span className="ink" style={{ color: LIGHT.ink, fontWeight: 600 }}>
                              Sign in
                            </span>
                            <span className="soft">{`\u00a0\u00a0Works once · ${MINUTES} minutes`}</span>
                          </p>
                          <Table>
                            <tr>
                              <td
                                className="canvas"
                                style={{ borderRadius: 16, backgroundColor: LIGHT.canvas }}
                              >
                                {/* The row of strips from the sign-in page. */}
                                <img
                                  src={siteMedia("account/email/slats.jpg")}
                                  width={560}
                                  alt=""
                                  fetchPriority="low"
                                  style={{
                                    width: "100%",
                                    maxWidth: 560,
                                    height: "auto",
                                    borderRadius: "16px 16px 0 0",
                                  }}
                                />
                                <div style={{ padding: 20 }}>
                                  <p
                                    className="ink"
                                    style={{ ...type(17, LIGHT.ink), marginBottom: 18 }}
                                  >
                                    Press the button to sign in to Animata on this device.
                                  </p>
                                  <Table width="auto">
                                    <tr>
                                      <td
                                        className="button"
                                        style={{ borderRadius: 999, backgroundColor: LIGHT.ink }}
                                      >
                                        <a
                                          href={url}
                                          style={{
                                            ...type(17, "#ffffff", 600, 1.3),
                                            display: "inline-block",
                                            padding: "13px 22px",
                                            textDecoration: "none",
                                          }}
                                        >
                                          Sign in to Animata
                                        </a>
                                      </td>
                                    </tr>
                                  </Table>
                                </div>
                              </td>
                            </tr>
                          </Table>
                        </td>
                      </tr>
                    </Table>
                  </td>
                </tr>
                <Thread />
                <tr>
                  <td style={{ padding: 0 }}>
                    <Table>
                      <tr>
                        <td width={39} style={{ width: 39, padding: 0 }} />
                        <td
                          className="thread"
                          style={{
                            padding: `10px ${TEXT}px 10px 24px`,
                            borderLeft: `1px solid ${LIGHT.thread}`,
                          }}
                        >
                          <p className="ink" style={type(15, LIGHT.ink, 600)}>
                            Didn’t ask to sign in? You can ignore this email.
                          </p>
                        </td>
                      </tr>
                    </Table>
                  </td>
                </tr>
                <Thread />
                <tr>
                  <td style={bare}>{drawing("thread-end", 260, 36)}</td>
                </tr>
                <tr>
                  <td style={{ padding: `24px ${TEXT}px 36px` }}>
                    <p className="soft" style={type(13, LIGHT.soft)}>
                      If the button doesn’t work, open this address:
                    </p>
                    <p style={{ ...type(13, LIGHT.soft), wordBreak: "break-all" }}>
                      <a
                        className="soft"
                        href={url}
                        style={{ color: LIGHT.soft, textDecoration: "underline" }}
                      >
                        {url}
                      </a>
                    </p>
                  </td>
                </tr>
              </Table>
            </td>
          </tr>
        </Table>
      </body>
    </html>
  );
}

/** The thread's straight part is a border, so it is there before the pictures load. */
const Thread = () => (
  <tr>
    <td style={{ padding: 0, fontSize: 0, lineHeight: 0 }}>
      <div
        className="thread"
        style={{ height: 24, marginLeft: 39, borderLeft: `1px solid ${LIGHT.thread}` }}
      />
    </td>
  </tr>
);

export const signInEmailHtml = (url: string, origin: string) =>
  `<!DOCTYPE html>${renderToStaticMarkup(<SignInEmail url={url} origin={origin} />)}`;

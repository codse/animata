// State pictures: an image made of real UI controls (toggles, checkboxes, sliders, buttons).
// The picture is which controls are on; the rest stay as quiet outlines. Used as the art on share
// cards for pages that have no single component to show (home, categories).
//
// statePictureScript() returns a browser script that draws one picture into a <canvas> and sets
// window.__ogReady when it is done, so the card can be screenshot.

const MARK = `<g transform="translate(.617 -5.527)"><rect data-c="green" width="15.875" height="89.958" x="-76.052" y="51.638" transform="scale(-1 1) rotate(17.213)" rx="7.938"/><rect data-c="lav" width="15.875" height="89.958" x="71.653" y="-48.84" transform="rotate(51.226)" rx="7.938"/><path data-c="vio" d="M100.778 69.553a49.995 49.995 0 0 1-23.928 4.418c-25.89-1.6-35.298-20.516-41.123-20.876a7.937 7.937 0 0 0-8.412 7.432c-.077 1.888.457 3.884 1.635 5.389 11.252 13.618 27.898 22.724 46.92 23.9 11.199.692 20.37-.765 29.912-5.114l7.41-12.201z"/></g>`;

// Each picture is an SVG drawn in four colour roles (data-c): ink, green, lav and vio.
export const PICTURES = {
  cursor: {
    vb: "0 0 160 100",
    svg: `<path data-c="ink" d="M44 10 L44 70 L58 57 L69 80 L80 75 L69 52 L88 52 Z" stroke-linejoin="round" stroke-width="5" data-stroke="ink"/><rect data-c="vio" x="80" y="64" width="62" height="22" rx="11"/>`,
  },
  bars: {
    vb: "0 0 160 100",
    svg: `<rect data-c="lav" x="28" y="54" width="20" height="40" rx="5"/><rect data-c="lav" x="58" y="28" width="20" height="66" rx="5"/><rect data-c="lav" x="88" y="42" width="20" height="52" rx="5"/><rect data-c="green" x="118" y="8" width="20" height="86" rx="5"/>`,
  },
  mark: { vb: "6 10 160 120", svg: `<g transform="translate(24 0)">${MARK}</g>` },
};

/** The picture a category shows. Categories without their own picture show the mark. */
export function pictureFor(category) {
  return { graphs: "bars", cursor: "cursor" }[category] || "mark";
}

const PALETTES = {
  light: {
    bg: "#fdfcfb",
    off: "#e2e0da",
    offk: "#c9c6bf",
    green: "#0f4637",
    lav: "#a993f5",
    vio: "#7c3aed",
    ink: "#333333",
    knob: "#fdfcfb",
  },
  dark: {
    bg: "#0b0b0a",
    off: "#2c2b28",
    offk: "#45423e",
    green: "#3fa37f",
    lav: "#c9b8ff",
    vio: "#8b5cf6",
    ink: "#f2f1ee",
    knob: "#0b0b0a",
  },
};

/**
 * A script that draws `picture` into the canvas with id `canvasId`. The canvas is CW x CH in its
 * own pixels; controls sit on a 56 x 40 grid. `seed` picks each cell's control type, so a picture
 * renders the same way every time.
 */
export function statePictureScript({ picture, theme = "light", canvasId = "sp", seed = 5 }) {
  const pic = PICTURES[picture] || PICTURES.mark;
  const P = PALETTES[theme] || PALETTES.light;
  return `(() => {
  const pic = ${JSON.stringify(pic)}, P = ${JSON.stringify(P)};
  const cv = document.getElementById(${JSON.stringify(canvasId)}), x = cv.getContext('2d');
  const CW = cv.width, CH = cv.height, W = 56, H = 40;
  const COLS = Math.floor(CW / W), ROWS = Math.floor(CH / H), OX = (CW - COLS * W) / 2, OY = (CH - ROWS * H) / 2;
  let s = ${Number(seed) || 5};
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const TYPES = ['toggle', 'toggle', 'check', 'toggle', 'check', 'slider', 'button'];
  const cells = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) cells.push({ r, c, type: TYPES[(rnd() * TYPES.length) | 0] });
  const marker = { green: '#ff0000', lav: '#00ff00', vio: '#0000ff', ink: '#ffff00' };
  const svg = pic.svg.replace(/data-c="(\\w+)"/g, (m, c) => 'fill="' + marker[c] + '"').replace(/data-stroke="ink"/g, 'stroke="#ffff00"');
  const [vx, vy, vw, vh] = pic.vb.split(' ').map(Number);
  const img = new Image();
  img.onload = () => {
    const o = document.createElement('canvas'); o.width = COLS * 4; o.height = ROWS * 4;
    const ox = o.getContext('2d');
    // Cells are wider than tall, so the sample canvas is squashed to match.
    const K = Math.min(CW / vw, CH / vh) * 0.86, dw = vw * K / (W / 4), dh = vh * K / (H / 4);
    ox.drawImage(img, (o.width - dw) / 2, (o.height - dh) / 2, dw, dh);
    const d = ox.getImageData(0, 0, o.width, o.height).data;
    x.fillStyle = P.bg; x.fillRect(0, 0, CW, CH);
    for (const cl of cells) {
      const cnt = {}; let cov = 0;
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const q = ((cl.r * 4 + j) * o.width + (cl.c * 4 + i)) * 4;
        if (d[q + 3] < 100) continue; cov++;
        const k = d[q] > 200 && d[q + 1] > 200 ? 'ink' : d[q] > 200 ? 'green' : d[q + 1] > 200 ? 'lav' : 'vio';
        cnt[k] = (cnt[k] || 0) + 1;
      }
      let best = null, b = 0; for (const k in cnt) if (cnt[k] > b) { b = cnt[k]; best = k; }
      draw(cl, cov >= 7 ? best : null);
    }
    window.__ogReady = true;
  };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + pic.vb + '" width="' + vw * 4 + '" height="' + vh * 4 + '">' + svg + '</svg>');
  function draw(cl, colour) {
    const cx = OX + cl.c * W + W / 2, cy = OY + cl.r * H + H / 2, on = !!colour, col = on ? P[colour] : P.off;
    x.lineCap = 'round'; x.lineJoin = 'round';
    if (cl.type === 'toggle') {
      const tw = 38, th = 20;
      x.fillStyle = col; x.beginPath(); x.roundRect(cx - tw / 2, cy - th / 2, tw, th, th / 2); x.fill();
      const kx = cx - tw / 2 + th / 2 + (on ? tw - th : 0);
      x.fillStyle = on ? P.knob : P.offk; x.beginPath(); x.arc(kx, cy, th / 2 - 3, 0, 7); x.fill();
    } else if (cl.type === 'check') {
      const b = 22;
      if (on) {
        x.fillStyle = col; x.beginPath(); x.roundRect(cx - b / 2, cy - b / 2, b, b, 6); x.fill();
        x.strokeStyle = P.knob; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - 6, cy + 0.5); x.lineTo(cx - 1.5, cy + 5); x.lineTo(cx + 6.5, cy - 5); x.stroke();
      } else { x.strokeStyle = P.offk; x.lineWidth = 2.5; x.beginPath(); x.roundRect(cx - b / 2, cy - b / 2, b, b, 6); x.stroke(); }
    } else if (cl.type === 'slider') {
      const L = 38; x.lineWidth = 5;
      x.strokeStyle = P.off; x.beginPath(); x.moveTo(cx - L / 2, cy); x.lineTo(cx + L / 2, cy); x.stroke();
      if (on) { x.strokeStyle = col; x.beginPath(); x.moveTo(cx - L / 2, cy); x.lineTo(cx + L / 2, cy); x.stroke(); }
      x.fillStyle = on ? col : P.offk; x.beginPath(); x.arc(on ? cx + L / 2 : cx - L / 2, cy, 7, 0, 7); x.fill();
    } else {
      const bw = 40, bh = 22;
      if (on) { x.fillStyle = col; x.beginPath(); x.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, bh / 2); x.fill(); x.fillStyle = P.knob; }
      else { x.strokeStyle = P.offk; x.lineWidth = 2; x.beginPath(); x.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, bh / 2); x.stroke(); x.fillStyle = P.offk; }
      x.fillRect(cx - 9, cy - 1.5, 18, 3);
    }
  }
})();`;
}

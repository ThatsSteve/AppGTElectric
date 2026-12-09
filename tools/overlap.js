/* Check of the rendered instruments, to run in the page (browser console, or the preview's script tool) on each
   screen and phone format. It returns the list of faults; an empty list means:
   - no numeral of a dial touches another numeral, a mark of the scale or the figure, and every numeral stands
     outside the marks (round 16: the lines make the gauge, the scale is outside them; HUB, TICK_IN and MAJOR are
     those of src/ui/gauges.tsx);
   - every numeral, the figure and its unit are inside their dial, the figure inside the hub the lines start from,
     and every dial is inside the screen;
   - nothing of the page's keys lies under the battery or the tab bar when the page is at rest. */
(() => {
  const out = [];
  const tight = el => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
  const hit = (a, b, pad = 0) => a.left < b.right + pad && b.left < a.right + pad && a.top < b.bottom + pad && b.top < a.bottom + pad;
  const inside = (p, r, pad = 0) => p.x > r.left - pad && p.x < r.right + pad && p.y > r.top - pad && p.y < r.bottom + pad;
  document.querySelectorAll('[data-testid="dial"]').forEach((dial, d) => {
    const box = dial.getBoundingClientRect();
    if (!dial.checkVisibility() || box.width === 0 || box.right <= 0 || box.left >= innerWidth) return; // only the screen in view
    if (box.left < 0 || box.right > innerWidth) out.push(`dial ${d}: wider than the screen`);
    const nums = [...dial.querySelectorAll('[data-testid="dial-num"]')].map(e => ({ t: e.textContent, r: tight(e) }));
    const fig = dial.querySelector('[data-testid="dial-fig"]'), fr = fig && (fig.children.length ? fig.getBoundingClientRect() : tight(fig)); // a counter is measured by its box: its outgoing digits are clipped
    const HUB = 0.205, TICK_IN = 0.342, MAJOR = 0.034;
    const cx = box.left + box.width / 2, cy = box.top + box.width / 2, band = box.width * (TICK_IN + MAJOR) - 0.5;
    if (fr) { const ink = fig.children.length ? fr : tight(fig), far = Math.hypot(Math.max(cx - ink.left, ink.right - cx), cy - (ink.top + ink.height * 0.16)); // the digits' ink starts about a sixth down their line box
      if (far > box.width * HUB + 0.5) out.push(`dial ${d}: the figure leaves the hub by ${Math.round(far - box.width * HUB)} px`); }
    nums.forEach((a, i) => {
      const near = Math.hypot(Math.max(a.r.left - cx, 0, cx - a.r.right), Math.max(a.r.top - cy, 0, cy - a.r.bottom));
      if (near < band && a.r.top < cy - 1) out.push(`dial ${d}: numeral ${a.t} lies on the marks`); // the two end numerals stand under their mark, below the foot of the dial
      if (a.r.left < box.left - 0.5 || a.r.right > box.right + 0.5 || a.r.top < box.top - 0.5 || a.r.bottom > box.bottom + 0.5) out.push(`dial ${d}: numeral ${a.t} leaves the dial`);
      nums.slice(i + 1).forEach(b => { if (hit(a.r, b.r, 1)) out.push(`dial ${d}: numerals ${a.t} and ${b.t} touch`); });
      if (fr && hit(a.r, fr, 1)) out.push(`dial ${d}: numeral ${a.t} touches the figure`);
    });
    if (fr && (fr.left < box.left || fr.right > box.right || fr.bottom > box.bottom + 0.5)) out.push(`dial ${d}: the figure leaves the dial`);
    dial.querySelectorAll('svg line').forEach(l => {
      const s = l.ownerSVGElement.getBoundingClientRect();
      const [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map(k => parseFloat(l.getAttribute(k)));
      for (let k = 0; k <= 6; k++) {
        const p = { x: s.left + x1 + ((x2 - x1) * k) / 6, y: s.top + y1 + ((y2 - y1) * k) / 6 };
        const n = nums.find(a => inside(p, a.r, 0.5));
        if (n) { out.push(`dial ${d}: a mark crosses numeral ${n.t}`); break; }
        if (fr && inside(p, fr)) { out.push(`dial ${d}: a mark crosses the figure`); break; }
      }
    });
  });
  const vis = e => e.checkVisibility() && e.getBoundingClientRect().left < innerWidth && e.getBoundingClientRect().right > 0;
  const bar = document.querySelector('[role="tablist"]'), dock = [...document.querySelectorAll('[role="progressbar"]')].find(vis);
  const floor = Math.min(bar ? bar.getBoundingClientRect().top : innerHeight, dock ? dock.getBoundingClientRect().top - 12 : innerHeight);
  [...document.querySelectorAll('[role="button"]')].filter(e => vis(e) && /^(Live readings|Drive modes)$/.test(e.textContent.trim())).forEach(e => {
    const r = e.getBoundingClientRect(); if (r.height && r.bottom > floor + 0.5) out.push(`key "${e.textContent.trim()}" ends ${Math.round(r.bottom - floor)} px under the battery`);
  });
  if (bar && dock && dock.getBoundingClientRect().bottom > bar.getBoundingClientRect().top + 0.5) out.push('the battery lies over the tab bar');
  return out;
})()

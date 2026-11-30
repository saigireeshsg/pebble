// Friendly alien avatars, ported from the SIYA growth & retention partner demo.
// Deterministic from the student's name: hue, body shape, antennae, eye count. Mood and ring show status.
export type Mood = 1 | 0 | -1;
function hash(s: string) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 3600; return h; }

export function alienSvg(seedName: string, s = 50, opts: { ring?: string | null; mood?: Mood } = {}) {
  const h = hash(seedName || "?");
  const hue = h % 360, shapeK = h % 3, eyesN = 1 + (Math.floor(h / 7) % 3), antK = Math.floor(h / 3) % 3;
  const body = `hsl(${hue},60%,75%)`, dark = `hsl(${hue},42%,46%)`, cx = s / 2, mood = opts.mood ?? 1;
  const shape = shapeK === 0 ? `<ellipse cx="${cx}" cy="${s * .58}" rx="${s * .3}" ry="${s * .28}" fill="${body}"/>`
    : shapeK === 1 ? `<path d="M${s * .22} ${s * .84} Q${s * .18} ${s * .3} ${cx} ${s * .28} Q${s * .82} ${s * .3} ${s * .78} ${s * .84} Z" fill="${body}"/>`
    : `<rect x="${s * .2}" y="${s * .32}" width="${s * .6}" height="${s * .52}" rx="${s * .24}" fill="${body}"/>`;
  const ant = [
    `<path d="M${s * .4} ${s * .34} L${s * .33} ${s * .16} M${s * .6} ${s * .34} L${s * .67} ${s * .16}" stroke="${dark}" stroke-width="${s * .035}" stroke-linecap="round"/><circle cx="${s * .33}" cy="${s * .15}" r="${s * .045}" fill="${dark}"/><circle cx="${s * .67}" cy="${s * .15}" r="${s * .045}" fill="${dark}"/>`,
    `<path d="M${cx} ${s * .3} L${cx} ${s * .13}" stroke="${dark}" stroke-width="${s * .035}" stroke-linecap="round"/><circle cx="${cx}" cy="${s * .12}" r="${s * .055}" fill="#F2C14E"/>`,
    `<path d="M${s * .3} ${s * .36} q-${s * .08} -${s * .12} ${s * .02} -${s * .16} M${s * .7} ${s * .36} q${s * .08} -${s * .12} -${s * .02} -${s * .16}" stroke="${dark}" stroke-width="${s * .04}" fill="none" stroke-linecap="round"/>`,
  ][antK];
  const ey = s * .52, er = s * (eyesN === 1 ? .1 : .065), xs = eyesN === 1 ? [cx] : eyesN === 2 ? [s * .4, s * .6] : [s * .34, cx, s * .66];
  const eyes = xs.map((x, i) => { const y = eyesN === 3 && i === 1 ? ey - s * .06 : ey;
    return `<circle cx="${x}" cy="${y}" r="${er}" fill="#fff"/><circle cx="${x + er * .2}" cy="${y + er * .1}" r="${er * .55}" fill="#16122A"/><circle cx="${x + er * .35}" cy="${y - er * .2}" r="${er * .2}" fill="#fff"/>`; }).join("");
  const my = s * .7;
  const mouth = mood > 0 ? `<path d="M${s * .42} ${my} q${s * .08} ${s * .07} ${s * .16} 0"` : mood < 0 ? `<path d="M${s * .42} ${my + s * .03} q${s * .08} -${s * .05} ${s * .16} 0"` : `<path d="M${s * .43} ${my + s * .01} L${s * .57} ${my + s * .01}"`;
  const ring = opts.ring ? `<circle cx="${cx}" cy="${cx}" r="${cx - 1.5}" fill="#fff" stroke="${opts.ring}" stroke-width="2.5"/>` : `<circle cx="${cx}" cy="${cx}" r="${cx}" fill="hsl(${hue},70%,96%)"/>`;
  return `<svg width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${ring}${ant}${shape}${eyes}<ellipse cx="${s * .32}" cy="${s * .64}" rx="${s * .045}" ry="${s * .025}" fill="#F59AB8" opacity=".55"/><ellipse cx="${s * .68}" cy="${s * .64}" rx="${s * .045}" ry="${s * .025}" fill="#F59AB8" opacity=".55"/>${mouth} stroke="#16122A" stroke-width="${s * .03}" fill="none" stroke-linecap="round"/></svg>`;
}

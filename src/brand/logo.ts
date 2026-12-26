// Comeback logo: two hands making a director's frame.
// One hand comes from the upper left (index along the top, thumb down the left side),
// the other is the same hand turned half a turn, coming from the lower right.
// Three colours only: orange, cream and ink.

export const LOGO_COLORS = { bg: '#FF6A1A', hand: '#FFF6EE', ink: '#1C0D03' }

/** Shapes for the upper-left hand, in a 512 x 512 box. */
function hand(c: typeof LOGO_COLORS): string {
  const line = `stroke="${c.ink}" stroke-width="10" stroke-linejoin="round"`
  return `
    <line x1="-60" y1="-60" x2="86" y2="86" stroke="${c.ink}" stroke-width="104" stroke-linecap="round"/>
    <line x1="74" y1="74" x2="118" y2="118" stroke="${c.hand}" stroke-width="92" stroke-linecap="round"/>
    <rect x="104" y="38" width="88" height="36" rx="18" fill="${c.hand}" ${line}/>
    <rect x="112" y="68" width="106" height="38" rx="19" fill="${c.hand}" ${line}/>
    <rect x="116" y="100" width="122" height="38" rx="19" fill="${c.hand}" ${line}/>
    <rect x="112" y="132" width="222" height="40" rx="20" fill="${c.hand}" ${line}/>
    <rect x="112" y="128" width="44" height="194" rx="22" fill="${c.hand}" ${line}/>
    <rect x="80" y="80" width="88" height="88" rx="36" fill="${c.hand}"/>
  `
}

export function logoSVG(size?: number, opts: { maskable?: boolean } = {}): string {
  const c = LOGO_COLORS
  const s = size ? ` width="${size}" height="${size}"` : ''
  const pad = opts.maskable ? 'transform="translate(51.2 51.2) scale(0.8)"' : ''
  const bg = opts.maskable ? `<rect width="512" height="512" fill="${c.bg}"/>` : `<rect width="512" height="512" rx="112" fill="${c.bg}"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"${s}>
  <defs><clipPath id="cb-clip"><rect width="512" height="512" rx="${opts.maskable ? 0 : 112}"/></clipPath></defs>
  ${bg}
  <g clip-path="url(#cb-clip)">
    <g ${pad}>
      <rect x="156" y="172" width="200" height="168" rx="8" fill="${c.ink}"/>
      <g>${hand(c)}</g>
      <g transform="rotate(180 256 256)">${hand(c)}</g>
    </g>
  </g>
</svg>`
}

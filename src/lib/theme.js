export const FONTS = ['Gabarito', 'Figtree', 'Bricolage Grotesque', 'Outfit', 'Nunito', 'Quicksand', 'Poppins', 'Montserrat', 'Work Sans',
  'Archivo', 'Space Grotesk', 'Syne', 'Unbounded', 'Fraunces', 'Playfair Display', 'Lora', 'Cormorant Garamond', 'Noto Sans KR']

const channel = (v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => channel(parseInt(hex.slice(i, i + 2), 16) / 255))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

export const readableOn = (color) => (contrast(color, '#FFFFFF') >= contrast(color, '#000000') ? '#FFFFFF' : '#000000')

export function contrastProblems(s) {
  const out = []
  if (contrast(s.colorText, s.colorBackground) < 4.5) out.push('Text is hard to read on the background color.')
  if (contrast(s.colorText, s.colorSurface) < 4.5) out.push('Text is hard to read on the panel color.')
  if (contrast(s.colorPrimary, s.colorBackground) < 3) out.push('The main color barely stands out from the background.')
  return out
}

const RADIUS = { square: ['0px', '0px'], soft: ['8px', '14px'], round: ['22px', '26px'] }

export function themeVars(s) {
  const [control, panel] = RADIUS[s.corners] || RADIUS.soft
  return {
    '--primary': s.colorPrimary,
    '--on-primary': readableOn(s.colorPrimary),
    '--accent': s.colorAccent,
    '--on-accent': readableOn(s.colorAccent),
    '--bg': s.colorBackground,
    '--surface': s.colorSurface,
    '--text': s.colorText,
    '--font-heading': `"${s.fontHeading}", system-ui, sans-serif`,
    '--font-body': `"${s.fontBody}", system-ui, sans-serif`,
    '--radius': control,
    '--radius-panel': panel
  }
}

export function loadFonts(...names) {
  for (const name of new Set(names)) {
    const id = `font-${name.replace(/ /g, '-')}`
    if (document.getElementById(id)) continue
    const link = document.createElement('link')
    link.id = id
    link.rel = 'stylesheet'
    link.href = `https://fonts.googleapis.com/css2?family=${name.replace(/ /g, '+')}:wght@400;500;600;700&display=swap`
    document.head.append(link)
  }
}

// One tint per drive, stepping from the main color to the accent.
export const driveColor = (i, count) =>
  `color-mix(in oklab, var(--primary) ${count < 2 ? 100 : Math.round(100 - (i * 100) / (count - 1))}%, var(--accent))`

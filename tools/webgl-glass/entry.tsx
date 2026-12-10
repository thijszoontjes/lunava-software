// Liquid Glass (WebGL2) on the homepage app tiles. Uses the unmodified GlassLayer from
// github.com/bilalgursen/liquid-glass (MIT). Build instructions: see README.md.
import { createRoot } from 'react-dom/client'
import { createPortal } from 'react-dom'
import { GlassLayer, type GlassLayerProps } from './liquid-glass/glass-layer'

const GLASS: GlassLayerProps = {
  tint: 0.24,
  blur: 2,
  pull: false,
  swell: false,
  optics: {
    // little inner shading and a white tint, so the glass does not turn grey
    inner: 0.2,
    fresnel: 0.6,
    tintColor: '#ffffff',
    shadow: 0.6,
    shadowFlush: true,
    saturation: 1.5,
    bendMode: 'bezel',
    rimShine: 1,
  },
}

const list = document.querySelector('[data-glass-tiles]')
const tiles = list ? [...list.querySelectorAll<HTMLElement>('.app-tile')] : []

// Without WebGL2, or when someone asks for less transparency, the CSS glass stays as it is.
const supported =
  !matchMedia('(prefers-reduced-transparency: reduce)').matches &&
  !!document.createElement('canvas').getContext('webgl2')

if (list && tiles.length && supported) {
  document.documentElement.classList.add('webgl-glass')
  tiles.forEach((tile) => tile.setAttribute('data-glass-host', ''))
  createRoot(document.createElement('div')).render(
    <>{tiles.map((tile, i) => createPortal(<GlassLayer {...GLASS} />, tile, String(i)))}</>,
  )

  // Tell the glass when a tile moves (assets/app-glass.js) or the page has settled.
  const measure = (tile: Element | null) => tile?.dispatchEvent(new Event('glass-measure'))
  new MutationObserver((records) => {
    for (const record of records) measure((record.target as Element).querySelector('.app-tile'))
  }).observe(list, { subtree: true, attributes: true, attributeFilter: ['style'] })
  const settle = () => [300, 1200].forEach((delay) => setTimeout(() => tiles.forEach(measure), delay))
  if (document.readyState === 'complete') settle()
  else addEventListener('load', settle)
}

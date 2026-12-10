// Liquid Glass (WebGL2) on the homepage (app tiles, Saluun, Other projects) and the contact tiles.
// Uses the unmodified GlassLayer from github.com/bilalgursen/liquid-glass (MIT). See README.md.
import { createRoot } from 'react-dom/client'
import { createPortal } from 'react-dom'
import { GlassLayer, type GlassLayerProps } from './liquid-glass/glass-layer'

// little inner shading and a white tint, so the glass does not turn grey
const optics: GlassLayerProps['optics'] = {
  inner: 0.2,
  fresnel: 0.6,
  tintColor: '#ffffff',
  shadow: 0.6,
  shadowFlush: true,
  saturation: 1.5,
  bendMode: 'bezel',
  rimShine: 1,
}

// large panels with running text: more frost, and no gel behaviour
const panel: GlassLayerProps = { tint: 0.45, blur: 11, pull: false, swell: false, optics }

const GROUPS: { select: string; props: GlassLayerProps }[] = [
  { select: '.saluun-band .project-copy', props: panel },
  { select: '.youtube-project .project-copy, .youtube-project-stat', props: panel },
  // the dark card: only a thin white film, so its white text stays readable
  { select: '.extension-project .project-copy', props: { ...panel, tint: 0.1 } },
  { select: '[data-glass-tiles] .app-tile', props: { tint: 0.24, blur: 2, pull: false, swell: false, optics } },
  // contact tiles carry text, so a little more tint and frost
  { select: '.contact-topic, .contact-app', props: { tint: 0.4, blur: 5, pull: false, swell: false, optics } },
]

const hosts = GROUPS.flatMap(({ select, props }) =>
  [...document.querySelectorAll<HTMLElement>(select)].map((el) => ({ el, props })),
)

// Without WebGL2, or when someone asks for less transparency, the CSS glass stays as it is.
const supported =
  !matchMedia('(prefers-reduced-transparency: reduce)').matches &&
  !!document.createElement('canvas').getContext('webgl2')

if (hosts.length && supported) {
  document.documentElement.classList.add('webgl-glass')
  hosts.forEach(({ el }) => el.setAttribute('data-glass-host', ''))
  // The glass cannot see ::before and ::after, so the coloured circles of "Other projects"
  // become real elements (assets/webgl-glass.css hides the originals).
  for (const card of document.querySelectorAll('.youtube-project, .extension-project')) {
    for (const side of ['a', 'b']) {
      const blob = document.createElement('span')
      blob.className = `webgl-blob webgl-blob--${side}`
      blob.setAttribute('aria-hidden', 'true')
      card.append(blob)
    }
  }
  createRoot(document.createElement('div')).render(
    <>{hosts.map(({ el, props }, i) => createPortal(<GlassLayer {...props} />, el, String(i)))}</>,
  )

  // Tell the glass when an element moves or the page has settled.
  const measure = (el: Element | null) => el?.dispatchEvent(new Event('glass-measure'))
  const measureAll = () => hosts.forEach(({ el }) => measure(el))
  const list = document.querySelector('[data-glass-tiles]')
  if (list) {
    // assets/app-glass.js moves the homepage tiles
    new MutationObserver((records) => {
      for (const record of records) measure((record.target as Element).querySelector('.app-tile'))
    }).observe(list, { subtree: true, attributes: true, attributeFilter: ['style'] })
  }
  // sections and tiles that slide in as you scroll
  document.addEventListener('transitionend', (event) => {
    const target = event.target as Element
    if (event.propertyName !== 'transform') return
    if (target.matches?.('[data-reveal], .contact-topic, .contact-app, .contact-topics, .contact-apps')) measureAll()
  })
  const settle = () => [300, 1200].forEach((delay) => setTimeout(measureAll, delay))
  if (document.readyState === 'complete') settle()
  else addEventListener('load', settle)
}

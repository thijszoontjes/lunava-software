// The Saluun FAQ as a GlassAccordion (github.com/bilalgursen/liquid-glass, MIT).
// The questions are read from the <details> in the page, which stay as the fallback.
import { useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { GlassAccordion, GlassAccordionContent, GlassAccordionItem, GlassAccordionTrigger } from './liquid-glass/glass-accordion'

type Question = { question: string; answer: string }

function Faq({ questions, original }: { questions: Question[]; original: HTMLElement }) {
  // Only hide the plain list once the accordion is really on the page.
  useEffect(() => {
    original.hidden = true
  }, [original])
  return (
    <GlassAccordion variant="tiles" tint={0.5} blur={9}>
      {questions.map(({ question, answer }, i) => (
        <GlassAccordionItem key={i} value={String(i)}>
          <GlassAccordionTrigger>{question}</GlassAccordionTrigger>
          <GlassAccordionContent>
            {/* the markup of this page itself */}
            <div dangerouslySetInnerHTML={{ __html: answer }} />
          </GlassAccordionContent>
        </GlassAccordionItem>
      ))}
    </GlassAccordion>
  )
}

const list = document.querySelector<HTMLElement>('.saluun-faq-list')
const supported =
  !matchMedia('(prefers-reduced-transparency: reduce)').matches &&
  !!document.createElement('canvas').getContext('webgl2')

if (list && supported) {
  const questions = [...list.querySelectorAll('details')].map((details) => ({
    question: details.querySelector('summary')!.textContent!.trim(),
    answer: details.querySelector('.saluun-faq-answer')!.innerHTML,
  }))
  const mount = document.createElement('div')
  mount.className = 'faq-glass'
  list.after(mount)
  createRoot(mount).render(<Faq questions={questions} original={list} />)
}

'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { createTela } from './tela'

type Props = { entrada: ReactNode; children: ReactNode }

const FONT = '--font-sansita'

// La pancarta tapa a `children` hasta que se baja por la página.
export function Telon({ entrada, children }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLDivElement>(null)
  const plain = useRef<HTMLDivElement>(null)
  const ticket = useRef<HTMLDivElement>(null)
  const behind = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const font = getComputedStyle(document.documentElement).getPropertyValue(FONT)
    const canvas = document.createElement('canvas')
    canvas.className = 'pointer-events-none absolute inset-0 size-full'
    canvas.setAttribute('aria-hidden', 'true')
    let tela: ReturnType<typeof createTela> = null
    let lift = 0
    let request = 0
    let visible = true
    let stopped = false

    const asked = () => {
      const { top, height } = root.current!.getBoundingClientRect()
      return Math.min(1, Math.max(0, (-top / (height - innerHeight)) * 1.2))
    }

    const paint = (ms: number) => {
      const target = asked()
      lift = still || Math.abs(target - lift) < 0.0005 ? target : lift + (target - lift) * 0.16
      if (tela) tela.draw(ms, lift)
      else plain.current!.style.transform = `translateY(${-lift * 115}%)`
      const sway = still ? -1.5 : -1.5 + Math.sin(ms / 1500) * 0.5
      ticket.current!.style.transform = `translateY(${-Math.max(0, lift * 132 - 8)}svh) rotate(${sway}deg)`
      ticket.current!.inert = lift > 0.5
      behind.current!.inert = lift < 0.7
    }
    const loop = (ms: number) => {
      paint(ms)
      if (visible) request = requestAnimationFrame(loop)
    }
    // Con movimiento reducido solo se pinta cuando algo cambia.
    const once = () => {
      cancelAnimationFrame(request)
      request = requestAnimationFrame(still ? paint : loop)
    }

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) once()
    })
    const sized = new ResizeObserver(() => {
      tela?.resize()
      once()
    })
    const point = (event: PointerEvent) => {
      const box = frame.current!.getBoundingClientRect()
      tela?.point(
        (event.clientX - box.left) / box.width,
        1 - (event.clientY - box.top) / box.height,
      )
    }
    const lost = () => {
      tela = null
      canvas.remove()
      plain.current!.style.opacity = ''
      once()
    }

    const box = frame.current!
    const fallback = plain.current!
    seen.observe(root.current!)
    sized.observe(box)
    addEventListener('scroll', once, { passive: true })
    box.addEventListener('pointermove', point)
    canvas.addEventListener('webglcontextlost', lost)

    document.fonts.load(`900 100px ${font}`, 'manquepierda').then(() => {
      if (stopped) return
      fallback.after(canvas)
      tela = createTela(canvas, font, still)
      if (!tela) return canvas.remove()
      tela.resize()
      paint(performance.now())
      fallback.style.opacity = '0'
      fallback.style.transform = ''
    })

    return () => {
      stopped = true
      cancelAnimationFrame(request)
      seen.disconnect()
      sized.disconnect()
      removeEventListener('scroll', once)
      box.removeEventListener('pointermove', point)
      canvas.removeEventListener('webglcontextlost', lost)
      tela?.dispose()
      canvas.remove()
      fallback.style.opacity = ''
    }
  }, [])

  return (
    <div ref={root} className="bg-noche relative h-[150svh]">
      <div ref={frame} className="sticky top-0 h-svh overflow-hidden">
        <div ref={behind} inert className="sobre-noche absolute inset-0">
          {children}
        </div>
        <div ref={plain} className="pancarta pointer-events-none absolute inset-0">
          <h1 className="text-verde-hondo mt-[10svh] bg-[#fbfdfb] text-center text-[25vw] leading-[0.95] landscape:text-[14vw] landscape:leading-[1.18]">
            manque
            <wbr />
            pierda
          </h1>
        </div>
        <div
          ref={ticket}
          className="px-margen absolute bottom-[calc(11rem+4svh)] left-0 max-w-full origin-top-left -rotate-[1.5deg] md:bottom-[13svh]"
        >
          {entrada}
        </div>
      </div>
    </div>
  )
}

'use client'

import Link from 'next/link'
import { useRouter, useSelectedLayoutSegment } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { letra } from '../letra'
import type { Escena } from './escena'

type Props = { trophies: { year: string; title: string }[] }

const path = (year?: string) => (year ? `/vitrina/${year}` : '/vitrina')

export function Sala({ trophies }: Props) {
  const router = useRouter()
  const segment = useSelectedLayoutSegment()
  const selected = trophies.findIndex((trophy) => trophy.year === segment)
  const holder = useRef<HTMLDivElement>(null)
  const escena = useRef<Escena | null>(null)
  const shown = useRef(selected)
  const [state, setState] = useState<'cargando' | 'lista' | 'fallo'>('cargando')

  useEffect(() => {
    const canvas = document.createElement('canvas')
    canvas.className = 'block size-full touch-pan-y'
    canvas.setAttribute('role', 'img')
    canvas.setAttribute('aria-label', 'Patio en 3D con los cuatro trofeos')
    holder.current!.append(canvas)
    let stopped = false
    const fail = () => {
      if (!stopped) setState('fallo')
    }
    canvas.addEventListener('webglcontextlost', fail)

    const start = async () => {
      const [{ createEscena }, font] = await Promise.all([
        import('./escena'),
        letra(trophies.map((trophy) => trophy.year).join('')),
      ])
      if (stopped) return
      escena.current = createEscena(canvas, {
        years: trophies.map((trophy) => trophy.year),
        font,
        still: matchMedia('(prefers-reduced-motion: reduce)').matches,
        onSelect: (index) => router.push(path(trophies[index]?.year), { scroll: false }),
      })
      escena.current.select(shown.current)
      setState('lista')
    }
    start().catch((error) => {
      console.error(error)
      fail()
    })

    return () => {
      stopped = true
      canvas.removeEventListener('webglcontextlost', fail)
      escena.current?.dispose()
      escena.current = null
      canvas.remove()
    }
  }, [router, trophies])

  useEffect(() => {
    if (shown.current === selected) return
    shown.current = selected
    escena.current?.select(selected)
    document.getElementById(selected >= 0 ? 'trofeo' : 'vitrina')?.focus({ preventScroll: true })
  }, [selected])

  useEffect(() => {
    if (selected < 0) return
    const key = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      const step = { ArrowRight: 1, ArrowLeft: trophies.length - 1 }[event.key]
      if (event.key === 'Escape') router.push(path(), { scroll: false })
      if (step) {
        router.push(path(trophies[(selected + step) % trophies.length].year), { scroll: false })
      }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [router, selected, trophies])

  return (
    <div className="relative h-[62svh] md:absolute md:inset-0 md:h-auto">
      <div
        ref={holder}
        data-estado={state}
        className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${state === 'lista' ? '' : 'opacity-0'}`}
      />
      {state !== 'lista' && (
        <p
          role="status"
          className="absolute inset-x-0 top-6 mx-auto w-fit rounded-[4px] bg-[#051a13] px-4 py-2 text-center"
        >
          {state === 'cargando' ? (
            'Encendiendo los farolillos…'
          ) : (
            <>
              La vista en 3D no se ha podido cargar.{' '}
              <Link href="/vitrina/lista" className="underline">
                Ver los títulos en una lista
              </Link>
            </>
          )}
        </p>
      )}
      <nav aria-label="Trofeos" className="absolute inset-x-0 bottom-5">
        <ul className="md:px-margen flex justify-center gap-1 sm:gap-1.5 md:justify-end">
          {trophies.map(({ year, title }, i) => (
            <li key={year}>
              <Link
                href={path(year)}
                scroll={false}
                aria-current={i === selected ? 'page' : undefined}
                className="font-display aria-[current=page]:bg-albero flex min-h-12 items-center rounded-[4px] bg-[#051a13] px-2.5 text-lg font-black hover:bg-[#0d4632] aria-[current=page]:text-[#1d1403] sm:px-4 sm:text-xl"
              >
                {year}
                <span className="sr-only">: {title}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

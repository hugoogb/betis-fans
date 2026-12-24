import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Trofeo } from '@/components/Trofeo'
import trophies from '@/data/trophies.json'

type Props = { params: Promise<{ ano: string }> }

const find = async (params: Props['params']) => {
  const { ano } = await params
  return trophies.find((trophy) => String(trophy.year) === ano)
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const trophy = await find(params)
  return trophy ? { title: trophy.title } : {}
}

export default async function TrofeoPage({ params }: Props) {
  const trophy = await find(params)
  if (!trophy) notFound()
  return (
    <article className="bg-superficie text-tinta rounded-[4px] p-6 md:max-h-full md:w-[25rem] md:overflow-y-auto md:p-7">
      <h1 id="trofeo" tabIndex={-1} className="text-[2rem] outline-none">
        {trophy.title}
      </h1>
      <Trofeo trophy={trophy} />
    </article>
  )
}

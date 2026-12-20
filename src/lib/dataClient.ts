import { useEffect, useState } from 'react'
import type { Dataset, IPO, Detail, Live } from '../types/data'
const cache = new Map<string, Promise<unknown>>()
function read<T>(file: string, refresh = false): Promise<T> {
  if (refresh || !cache.has(file))
    cache.set(
      file,
      fetch('data/' + file + '.json', { cache: 'no-cache' })
        .then((r) => {
          if (!r.ok) throw Error(file)
          return r.json()
        })
        .catch((e) => {
          cache.delete(file)
          throw e
        }),
    )
  return cache.get(file) as Promise<T>
}
export const refreshLive = () => read<Live>('live', true)
export async function load(): Promise<Dataset> {
  const [meta, live, index, bench, cases, rules] = await Promise.all([
    read<Dataset['meta']>('meta'),
    refreshLive(),
    read<IPO[]>('ipos_index'),
    read<Dataset['bench']>('benchmark'),
    read<Dataset['cases']>('cases'),
    read<Dataset['rules']>('rules'),
  ])
  return { meta, live, index, bench, cases, rules }
}
export function useDetail(ipo?: IPO) {
  const [result, set] = useState<{ code: string; data?: Detail; error?: boolean }>()
  useEffect(() => {
    if (!ipo) return
    let active = true
    read<Record<string, Detail>>('ipo_details/' + ipo.period)
      .then((data) => {
        if (!data[ipo.code]) throw Error()
        if (active) set({ code: ipo.code, data: data[ipo.code] })
      })
      .catch(() => {
        if (active) set({ code: ipo.code, error: true })
      })
    return () => {
      active = false
    }
  }, [ipo])
  return result?.code === ipo?.code ? result : undefined
}

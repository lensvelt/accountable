import { useQuery } from '@tanstack/react-query'
import { request } from './client'

export const KINDS = ['organizations', 'contacts', 'deals'] as const
export type Kind = (typeof KINDS)[number]

type Found = {
  /** The first few. `detail` tells records with the same name apart. */
  results: { id: number; name: string; detail: string | null }[]
  /** How many match altogether. */
  total: number
}
export type SearchResults = Record<Kind, Found>

/** Each text has results of its own, so a slow reply can't be taken for a later one's. */
export const useSearch = (text: string) =>
  useQuery({
    queryKey: ['search', text],
    queryFn: () => request<SearchResults>('GET', `/search?q=${encodeURIComponent(text)}`),
    enabled: text !== '',
  })

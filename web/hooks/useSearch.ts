import { useQuery } from '@tanstack/react-query'
import { searchApi } from '@/lib/api'
import { Language } from '@/types'
import { useDebounce } from './useDebounce'

export function useSearch(query: string, lang: Language, city?: string, category?: string) {
  const debouncedQuery = useDebounce(query, 500)
  return useQuery({
    queryKey: ['search', debouncedQuery, lang, city, category],
    queryFn: () => searchApi.search(debouncedQuery, lang, city, category),
    enabled: debouncedQuery.length > 0,
    staleTime: 5 * 60 * 1000,
  })
}
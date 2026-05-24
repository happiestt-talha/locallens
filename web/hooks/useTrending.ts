import { useQuery } from '@tanstack/react-query'
import { trendingApi } from '@/lib/api'
import { Language } from '@/types'

export function useTrending(lang: Language, city?: string) {
  return useQuery({
    queryKey: ['trending', lang, city],
    queryFn: () => trendingApi.getTrending(lang, city),
    staleTime: 10 * 60 * 1000, // 10 minutes
  })
}
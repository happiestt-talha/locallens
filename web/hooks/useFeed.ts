import { useInfiniteQuery } from '@tanstack/react-query'
import { feedApi } from '@/lib/api'
import { Language } from '@/types'

export function useFeed(city: string | null, category: string | null, lang: Language) {
  return useInfiniteQuery({
    queryKey: ['feed', city, category, lang],
    queryFn: ({ pageParam = 1 }) =>
      feedApi.getFeed({
        city: city || undefined,
        category: category || undefined,
        lang,
        page: pageParam,
        limit: 20,
      }),
    getNextPageParam: (lastPage) => {
      if (lastPage.meta.has_next) return lastPage.meta.page + 1
      return undefined
    },
    initialPageParam: 1,
  })
}
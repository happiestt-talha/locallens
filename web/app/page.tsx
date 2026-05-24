'use client'

import { useState } from 'react'
import { useFeed } from '@/hooks/useFeed'
import { ArticleCard } from '@/components/Feed/ArticleCard'
import { CityFilter } from '@/components/CityFilter'
import { CategoryFilter } from '@/components/CategoryFilter'
import { LanguageToggle } from '@/components/LanguageToggle'
import { BreakingBanner } from '@/components/BreakingBanner'
import { useLanguage } from '@/hooks/useLanguage'

export default function FeedPage() {
  const { lang, setLang } = useLanguage()
  const [selectedCity, setSelectedCity] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
  } = useFeed(selectedCity, selectedCategory, lang)

  const allArticles = data?.pages.flatMap(page => page.data) || []

  if (isLoading) return <div className="p-4 text-center">Loading news...</div>
  if (isError) return <div className="p-4 text-center text-danger">Failed to load feed.</div>

  return (
    <main className="max-w-7xl mx-auto px-4 py-4 pb-20">
      {/* Top bar */}
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold text-primary">LocalLens</h1>
        <LanguageToggle />
      </div>

      {/* Breaking banner */}
      <BreakingBanner lang={lang} />

      {/* Filters */}
      <div className="mt-4 space-y-3">
        <CityFilter selectedCity={selectedCity} onSelect={setSelectedCity} />
        <CategoryFilter selectedCategory={selectedCategory} onSelect={setSelectedCategory} />
      </div>

      {/* Feed grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
        {allArticles.map((article) => (
          <ArticleCard key={article._id} article={article} lang={lang} />
        ))}
      </div>

      {/* Load more */}
      {hasNextPage && (
        <div className="text-center mt-8">
          <button
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
            className="px-6 py-2 bg-primary text-white rounded-full hover:bg-opacity-90 disabled:opacity-50"
          >
            {isFetchingNextPage ? 'Loading...' : 'Load More'}
          </button>
        </div>
      )}
    </main>
  )
}
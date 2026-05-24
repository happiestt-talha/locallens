'use client'

import { useState } from 'react'
import { useSearch } from '@/hooks/useSearch'
import { useLanguage } from '@/hooks/useLanguage'
import { ArticleCard } from '@/components/Feed/ArticleCard'
import { CityFilter } from '@/components/CityFilter'
import { CategoryFilter } from '@/components/CategoryFilter'
import Link from 'next/link'

export default function SearchPage() {
  const { lang } = useLanguage()
  const [query, setQuery] = useState('')
  const [selectedCity, setSelectedCity] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  const { data, isLoading, isError } = useSearch(query, lang, selectedCity || undefined, selectedCategory || undefined)

  const articles = data?.data || []

  return (
    <main className="max-w-7xl mx-auto px-4 py-6 pb-20">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/" className="text-primary">← Back</Link>
        <h1 className="text-2xl font-bold text-primary">Search News</h1>
      </div>

      <input
        type="text"
        placeholder="Search articles..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full p-3 border border-border rounded-lg mb-4 focus:outline-none focus:ring-2 focus:ring-primary"
      />

      <div className="space-y-3 mb-6">
        <CityFilter selectedCity={selectedCity} onSelect={setSelectedCity} />
        <CategoryFilter selectedCategory={selectedCategory} onSelect={setSelectedCategory} />
      </div>

      {isLoading && <div className="text-center">Searching...</div>}
      {isError && <div className="text-center text-danger">Search failed.</div>}

      {!isLoading && !isError && articles.length === 0 && query && (
        <div className="text-center text-text-muted">No results found for &quot;{query}&quot;</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-4">
        {articles.map((article) => (
          <ArticleCard key={article._id} article={article} lang={lang} />
        ))}
      </div>
    </main>
  )
}
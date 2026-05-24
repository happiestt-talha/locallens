'use client'

import { useTrending } from '@/hooks/useTrending'
import { useLanguage } from '@/hooks/useLanguage'
import { ArticleCard } from '@/components/Feed/ArticleCard'
import Link from 'next/link'

export default function TrendingPage() {
  const { lang } = useLanguage()
  const { data, isLoading, isError } = useTrending(lang)

  if (isLoading) return <div className="p-8 text-center">Loading trending...</div>
  if (isError) return <div className="p-8 text-center text-danger">Failed to load trending.</div>

  const articles = data?.data || []

  return (
    <main className="max-w-7xl mx-auto px-4 py-6 pb-20">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/" className="text-primary">← Back</Link>
        <h1 className="text-2xl font-bold text-primary flex items-center gap-2">
          🔥 Trending Stories
        </h1>
      </div>

      <div className="space-y-4">
        {articles.map((article, idx) => (
          <div key={article._id} className="flex items-start gap-4">
            <div className="text-3xl font-bold text-primary-light w-12 text-right">{idx + 1}</div>
            <div className="flex-1">
              <ArticleCard article={article} lang={lang} />
            </div>
          </div>
        ))}
      </div>
    </main>
  )
}
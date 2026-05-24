'use client'

import { useParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { articleApi } from '@/lib/api'
import { useLanguage } from '@/hooks/useLanguage'
import Image from 'next/image'
import Link from 'next/link'
import { format } from 'date-fns'

export default function ArticlePage() {
  const { id } = useParams()
  const { lang } = useLanguage()
  const { data, isLoading, isError } = useQuery({
    queryKey: ['article', id, lang],
    queryFn: () => articleApi.getArticle(id as string, lang),
    enabled: !!id,
  })

  if (isLoading) return <div className="p-8 text-center">Loading article...</div>
  if (isError || !data?.data) return <div className="p-8 text-center text-danger">Article not found.</div>

  const article = data.data

  return (
    <main className="max-w-3xl mx-auto px-4 py-6 pb-20">
      <Link href="/" className="inline-flex items-center gap-1 text-primary mb-4">
        ← Back to feed
      </Link>

      {article.image_url && (
        <div className="relative w-full h-64 md:h-96 mb-6 rounded-lg overflow-hidden">
          <Image src={article.image_url} alt={article.title} fill className="object-cover" />
        </div>
      )}

      <div className="flex flex-wrap gap-2 text-sm text-text-muted mb-3">
        <span className="bg-primary-light text-primary px-2 py-1 rounded-full">{article.source_name}</span>
        {article.city_tags.length > 0 && <span>📍 {article.city_tags[0]}</span>}
        <span>📅 {format(new Date(article.published_at), 'PPP')}</span>
      </div>

      <h1 className={`text-3xl md:text-4xl font-bold mb-4 ${lang === 'ur' ? 'font-urdu' : 'font-serif'}`}>
        {article.title}
      </h1>

      {article.summary && (
        <div className="bg-primary-light p-4 rounded-lg mb-6 italic text-text-secondary border-l-4 border-primary">
          <p className={`${lang === 'ur' ? 'font-urdu-ui' : 'font-sans'}`}>{article.summary}</p>
        </div>
      )}

      <div className={`prose prose-lg max-w-none ${lang === 'ur' ? 'font-urdu' : 'font-serif'}`}>
        {article.body.split('\n').map((para, idx) => (
          <p key={idx} className="mb-4 leading-relaxed">{para}</p>
        ))}
      </div>

      <div className="mt-8 pt-4 border-t border-border">
        <a
          href={article.source_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-block px-6 py-3 bg-primary text-white rounded-lg hover:bg-opacity-90 transition"
        >
          Read full article on {article.source_name} →
        </a>
      </div>
    </main>
  )
}
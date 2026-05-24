import Image from 'next/image'
import Link from 'next/link'
import { Article } from '@/types'
import { formatDistanceToNow } from 'date-fns'

interface ArticleCardProps {
  article: Article
  lang: 'en' | 'ur'
}

export function ArticleCard({ article, lang }: ArticleCardProps) {
  const timeAgo = formatDistanceToNow(new Date(article.published_at), { addSuffix: true })

  // Estimate reading time (approx 200 words per minute)
  const readingTime = Math.max(1, Math.ceil((article.body?.length || 0) / 1000))

  return (
    <article className="bg-surface rounded-lg overflow-hidden shadow-sm border border-border hover:shadow-md transition">
      <Link href={`/article/${article._id}`} className="block">
        <div className="relative">
          {article.image_url ? (
            <div className="aspect-video relative">
              <Image
                src={article.image_url}
                alt={article.title}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
              />
            </div>
          ) : (
            <div className="aspect-video bg-gray-100 flex items-center justify-center text-text-muted">
              <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          )}
          <div className="absolute top-2 left-2">
            <span className="bg-primary text-white text-xs font-bold px-2 py-1 rounded-full">
              {article.source_name}
            </span>
          </div>
          {article.is_breaking && (
            <div className="absolute top-2 right-2">
              <span className="bg-danger text-white text-xs font-bold px-2 py-1 rounded-full animate-pulse">
                BREAKING
              </span>
            </div>
          )}
        </div>
        <div className="p-4">
          <h3 className={`text-lg font-bold line-clamp-2 mb-2 ${lang === 'ur' ? 'font-urdu' : 'font-serif'}`}>
            {article.title}
          </h3>
          {article.summary && (
            <p className={`text-text-secondary text-sm italic line-clamp-2 mb-3 ${lang === 'ur' ? 'font-urdu-ui' : 'font-sans'}`}>
              {article.summary}
            </p>
          )}
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-text-muted">
            {article.city_tags.length > 0 && (
              <span>📍 {article.city_tags[0]}</span>
            )}
            <span>📁 {article.category}</span>
            <span>🕒 {timeAgo}</span>
            <span>📖 {readingTime} min read</span>
          </div>
        </div>
      </Link>
    </article>
  )
}
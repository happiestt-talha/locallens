'use client'

import { useEffect, useState } from 'react'
import { breakingApi } from '@/lib/api'
import { Article } from '@/types'
import Link from 'next/link'

export function BreakingBanner({ lang }: { lang: 'en' | 'ur' }) {
  const [breaking, setBreaking] = useState<Article | null>(null)

  useEffect(() => {
    breakingApi.getBreaking(lang).then(res => {
      if (res.data && res.data.length > 0) {
        setBreaking(res.data[0])
      }
    })
  }, [lang])

  if (!breaking) return null

  return (
    <div className="bg-danger text-white px-4 py-2 flex items-center gap-3 overflow-x-auto">
      <div className="flex items-center gap-2 shrink-0">
        <span className="relative flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-white"></span>
        </span>
        <span className="font-bold text-sm uppercase">Breaking</span>
      </div>
      <Link href={`/article/${breaking._id}`} className="truncate hover:underline">
        {breaking.title}
      </Link>
    </div>
  )
}
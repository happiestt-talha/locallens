'use client'

import { useQuery } from '@tanstack/react-query'
import { categoriesApi } from '@/lib/api'

interface CategoryFilterProps {
  selectedCategory: string | null
  onSelect: (category: string | null) => void
}

export function CategoryFilter({ selectedCategory, onSelect }: CategoryFilterProps) {
  const { data, isLoading } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.getCategories(),
    staleTime: 60 * 60 * 1000,
  })

  const categories = data?.data || []
  const allCategories = ['All', ...categories]

  if (isLoading) return <div className="h-10 w-full animate-pulse bg-gray-200 rounded-full" />

  return (
    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
      {allCategories.map((cat) => (
        <button
          key={cat}
          onClick={() => onSelect(cat === 'All' ? null : cat)}
          className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition ${
            (cat === 'All' && !selectedCategory) || cat === selectedCategory
              ? 'bg-primary text-white'
              : 'bg-white text-text-primary border border-border hover:bg-gray-50'
          }`}
        >
          {cat.charAt(0).toUpperCase() + cat.slice(1)}
        </button>
      ))}
    </div>
  )
}
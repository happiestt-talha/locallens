'use client'

import { useQuery } from '@tanstack/react-query'
import { citiesApi } from '@/lib/api'

interface CityFilterProps {
  selectedCity: string | null
  onSelect: (city: string | null) => void
}

export function CityFilter({ selectedCity, onSelect }: CityFilterProps) {
  const { data, isLoading } = useQuery({
    queryKey: ['cities'],
    queryFn: () => citiesApi.getCities(),
    staleTime: 60 * 60 * 1000,
  })

  const cities = data?.data || []
  const allCities = ['All', ...cities]

  if (isLoading) return <div className="h-10 w-full animate-pulse bg-gray-200 rounded-full" />

  return (
    <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
      {allCities.map((city) => (
        <button
          key={city}
          onClick={() => onSelect(city === 'All' ? null : city)}
          className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition ${
            (city === 'All' && !selectedCity) || city === selectedCity
              ? 'bg-primary text-white'
              : 'bg-white text-text-primary border border-border hover:bg-gray-50'
          }`}
        >
          {city}
        </button>
      ))}
    </div>
  )
}
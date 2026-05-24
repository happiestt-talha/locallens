export interface Article {
  _id: string
  source_id: string
  source_name: string
  source_url: string
  image_url: string | null
  title: string
  body: string
  summary: string | null
  category: string
  city_tags: string[]
  is_breaking: boolean
  trending_score: number
  published_at: string
  scraped_at: string
}

export interface FeedResponse {
  success: boolean
  data: Article[]
  meta: {
    page: number
    limit: number
    total: number
    has_next: boolean
  }
}

export interface TrendingResponse {
  success: boolean
  data: Article[]
}

export interface BreakingResponse {
  success: boolean
  data: Article[]
}

export interface SearchResponse {
  success: boolean
  data: Article[]
  meta: { query: string }
}

export interface City {
  name: string
}

export interface Category {
  name: string
}

export type Language = 'en' | 'ur'
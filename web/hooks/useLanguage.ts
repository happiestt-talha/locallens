'use client'

import { useEffect, useState } from 'react'
import { Language } from '@/types'

export function useLanguage() {
  const [lang, setLang] = useState<Language>('en')

  useEffect(() => {
    const stored = localStorage.getItem('locallens-language') as Language | null
    if (stored === 'en' || stored === 'ur') setLang(stored)
  }, [])

  useEffect(() => {
    localStorage.setItem('locallens-language', lang)
    document.documentElement.dir = lang === 'ur' ? 'rtl' : 'ltr'
    document.documentElement.lang = lang
  }, [lang])

  return { lang, setLang }
}
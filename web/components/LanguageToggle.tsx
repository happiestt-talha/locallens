'use client'

import { useEffect, useState } from 'react'
import { Language } from '@/types'

export function LanguageToggle() {
  const [lang, setLang] = useState<Language>('en')

  useEffect(() => {
    const stored = localStorage.getItem('locallens-language') as Language | null
    if (stored && (stored === 'en' || stored === 'ur')) setLang(stored)
  }, [])

  const toggle = () => {
    const newLang = lang === 'en' ? 'ur' : 'en'
    setLang(newLang)
    localStorage.setItem('locallens-language', newLang)
    // Reload to apply RTL and refetch all data
    window.location.reload()
  }

  return (
    <button
      onClick={toggle}
      className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-primary-light text-primary text-sm font-medium transition hover:bg-primary hover:text-white"
      aria-label="Toggle language"
    >
      <span className="text-base">🌐</span>
      <span>{lang === 'en' ? 'Urdu' : 'English'}</span>
    </button>
  )
}
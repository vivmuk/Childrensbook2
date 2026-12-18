'use client'

import { useRouter } from 'next/navigation'
import { Icon } from '@/components/Icons'

interface HeaderProps {
  title?: string
  showHome?: boolean
  showBack?: boolean
}

/**
 * Shared back and home controls for inner screens.
 */
export function Header({ title, showHome = true, showBack = true }: HeaderProps) {
  const router = useRouter()

  return (
    <header className="kq-top-bar">
      <div className="flex items-center gap-2">
        {showBack && (
          <button
            onClick={() => router.back()}
            className="kq-icon-btn"
            aria-label="Go back"
          >
            <Icon name="chevron_left" size={20} />
          </button>
        )}
        {showHome && (
          <button
            onClick={() => router.push('/')}
            className="kq-icon-btn"
            aria-label="Home"
          >
            <Icon name="home" size={18} />
          </button>
        )}
      </div>

      <div className="min-w-0 flex-1 px-3 text-center">
        {title && (
          <span className="block truncate font-display text-lg text-kq-text">
            {title}
          </span>
        )}
      </div>
    </header>
  )
}

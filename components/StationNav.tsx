'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { TrainFront, LibraryBig, Clapperboard, Compass, Settings2, Tickets } from 'lucide-react'
export function StationNav() {
  const path = usePathname()
  return (
    <header className="depot">
      <Link className="brand" href="/">
        <TrainFront aria-hidden />
        Kinder<span>Quill</span>
      </Link>
      <nav aria-label="Main">
        {(
          [
            ['/', 'Create', Tickets],
            ['/library', 'My books', LibraryBig],
            ['/gallery', 'Explore', Compass],
            ['/video-studio', 'Video studio', Clapperboard],
          ] as const
        ).map(([url, label, Icon]) => (
          <Link
            key={url}
            href={url}
            aria-current={path === url || (url === '/' && path === '/generate') ? 'page' : undefined}
          >
            <Icon size={18} />
            {label}
          </Link>
        ))}
      </nav>
      <Link className="parents" aria-label="Parent settings" href="/parent">
        <Settings2 size={18} />
        <span>Parents</span>
      </Link>
    </header>
  )
}

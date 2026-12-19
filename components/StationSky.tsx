'use client'

import { useEffect, useRef } from 'react'
import { constellation } from '@/lib/constellations'
import { mountStardust } from '@/lib/stardust'

interface SkyProps {
  picks: number[]
  names: string[]
  labels: string[]
  locked: boolean[]
  spin: (row: number) => void
  writing: boolean
  moving: boolean
}

export function StationSky({ picks, names, labels, locked, spin, writing, moving }: SkyProps) {
  const sky = useRef<HTMLDivElement>(null)
  const engine = useRef<ReturnType<typeof mountStardust>>()
  const gesture = useRef<{ x: number; y: number; dragged: boolean } | null>(null)
  useEffect(() => {
    if (!moving) return
    engine.current = mountStardust(sky.current!)
    return () => {
      engine.current?.destroy()
      engine.current = undefined
    }
  }, [moving])
  useEffect(() => {
    engine.current?.retarget()
  }, [picks])

  return (
    <div className="station-sky" ref={sky}>
      <svg className="sky-rails" viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="sky-track">
            <stop stopColor="#ffbc54" stopOpacity="0" />
            <stop offset=".22" stopColor="#ffde8a" />
            <stop offset=".5" stopColor="#fff3b4" />
            <stop offset=".78" stopColor="#8ff9fb" />
            <stop offset="1" stopColor="#89caff" stopOpacity="0" />
          </linearGradient>
          <path id="rail-arc" d="M8 168 C158 257 207 -17 342 28 S580 68 685 19 S858 241 997 146" />
          <path id="rail-loop" d="M12 138 C122 285 241 -11 343 34 S617 53 685 27 S857 258 998 118" />
        </defs>
        <g fill="none" stroke="url(#sky-track)">
          <use href="#rail-arc" opacity=".48" />
          <use
            href="#rail-loop"
            strokeDasharray="1 5"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity=".72"
          />
          <use
            href="#rail-arc"
            className="sky-runner"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray="2 17 16 1120"
          />
        </g>
      </svg>
      {picks.map((pick, i) => (
        <button
          type="button"
          key={i}
          data-group={i}
          className={'sky-sign sky-sign-' + i}
          aria-label={
            labels[i] + ' constellation, ' + names[i] + (locked[i] ? ', locked' : '. Tap to change.')
          }
          aria-disabled={locked[i] || writing}
          tabIndex={writing ? -1 : 0}
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return
            gesture.current = { x: e.clientX, y: e.clientY, dragged: false }
            e.currentTarget.setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            const start = gesture.current
            if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 7) start.dragged = true
          }}
          onPointerCancel={() => {
            gesture.current = null
          }}
          onClick={(e) => {
            if (!writing && !locked[i] && (!e.detail || !gesture.current?.dragged)) spin(i)
          }}
        >
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path
              key={pick}
              className="sky-shape"
              d={constellation(i, pick)}
              stroke="currentColor"
              fill="none"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </svg>
        </button>
      ))}
      <canvas aria-hidden="true" />
    </div>
  )
}

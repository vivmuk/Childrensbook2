'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  Shuffle,
  Lock,
  LockOpen,
  ArrowRight,
  MessageCircle,
  PencilLine,
  Sparkles,
  ChevronRight,
  ImagePlus,
  RotateCw,
} from 'lucide-react'
import { StationNav } from '@/components/StationNav'
import samples from '@/data/sample-books/index.json'

const slots = [
  [
    'DRAGON',
    'BEAR',
    'KITTEN',
    'BABY DRAGON',
    'TINY BEAR',
    'CAT CHEF',
    'SHY DRAGON',
    'POLAR BEAR',
    'SPACE CAT',
  ],
  [
    'MOON CASTLE',
    'OUTER SPACE',
    'FAIRY WOODS',
    'ICE PALACE',
    'MARS',
    'RAIN FOREST',
    'SKY CASTLE',
    'SATURN',
    'TREEHOUSE',
  ],
  [
    'LOST GOLD',
    'ROCKET RACE',
    'SEA VOYAGE',
    'TREASURE',
    'LIFTOFF',
    'BOAT RACE',
    'SECRET MAP',
    'MOON RESCUE',
    'PAPER SHIP',
  ],
]
const labels = ['Hero', 'Place', 'Adventure']
const ideas = [
  'A little dragon blows bubbles instead of fire on the first day of dragon school.',
  'A young astronaut can hear the moon hiccup.',
  'A bear in a paper boat has to get a whale home before bedtime.',
  'A kitten bakes a cake so tall the clouds ask for a slice.',
  'A boy riding a giant snail enters the fastest race in the forest.',
  'The last little robot on the hill finds a flower that can sing.',
]
const titles = [
  'Bubble trouble',
  'Moon hiccups',
  'A whale of a ride',
  'Cake in the clouds',
  'The slowest racer',
  'The singing flower',
]
export default function Home() {
  const router = useRouter()
  const [picks, set] = useState([0, 0, 0])
  const [locked, lock] = useState([false, false, false])
  const [write, toggle] = useState(false)
  const [idea, type] = useState('')
  function spin(row = -1) {
    set(
      picks.map((v, i) =>
        locked[i] || (row >= 0 && i !== row)
          ? v
          : (v + 1 + (row === -1 ? Math.floor(Math.random() * 8) : 0)) % 9,
      ),
    )
  }
  const [hero, place, quest] = picks.map((v, i) => slots[i][v].toLowerCase())
  const seed = write ? idea.trim() : 'Hero: ' + hero + '. Setting: ' + place + '. Adventure: ' + quest + '.'
  function start(text: string, mode = '') {
    sessionStorage.setItem('kq-seed', text)
    router.push('/generate' + mode)
  }
  return (
    <>
      <StationNav />
      <main className="station">
        <section className="platform">
          <img className="passenger boy" alt="" src="/story/boy.webp" />
          <img className="passenger girl" alt="" src="/story/girl.webp" />
          <div className="destination">
            <h1>
              Imagination <span>Station</span>
            </h1>
            <p>Pick a hero, a place and an adventure. We’ll make the book.</p>
            <div className="board">
              {write ? (
                <textarea
                  autoFocus
                  aria-label="Your story idea"
                  maxLength={1800}
                  value={idea}
                  placeholder="What if a dragon sneezed and blew out all the stars?"
                  onChange={(e) => type(e.target.value)}
                />
              ) : (
                slots.map((options, i) => {
                  const word = options[picks[i]]
                  return (
                    <div className="slot" key={i}>
                      <button
                        className="reel"
                        disabled={locked[i]}
                        onClick={() => spin(i)}
                        aria-label={labels[i] + ': ' + word + '. Tap to change.'}
                      >
                        <img alt="" src={'/story/icon' + (3 * i + (picks[i] % 3)) + '.webp'} />
                        <small>{labels[i]}</small>
                        <span className="letters" key={word} aria-hidden>
                          {word
                            .padEnd(11)
                            .split('')
                            .map((c, j) => (
                              <b style={{ animationDelay: j * 18 + 'ms' }} key={j}>
                                {c}
                              </b>
                            ))}
                        </span>
                        <RotateCw size={17} />
                      </button>
                      <button
                        className="pin"
                        aria-label={(locked[i] ? 'Unlock ' : 'Lock ') + labels[i]}
                        aria-pressed={locked[i]}
                        onClick={() => lock(locked.map((x, j) => (j === i ? !x : x)))}
                      >
                        {locked[i] ? <Lock /> : <LockOpen />}
                      </button>
                    </div>
                  )
                })
              )}
              <div className="actions">
                {write ? (
                  <button className="secondary" onClick={() => toggle(false)}>
                    <Shuffle />
                    Flip-board
                  </button>
                ) : (
                  <button className="secondary" disabled={locked.every(Boolean)} onClick={() => spin()}>
                    <Shuffle />
                    Shuffle
                  </button>
                )}
                <button className="gold" onClick={() => start(seed)} disabled={!seed}>
                  <Sparkles />
                  Make my book
                  <ArrowRight />
                </button>
              </div>
            </div>
            <div className="shortcuts">
              {!write && (
                <button onClick={() => toggle(true)}>
                  <PencilLine />
                  My own idea
                </button>
              )}
              <button onClick={() => start(seed, '?cast=1')}>
                <ImagePlus />
                Add a character
              </button>
              <button onClick={() => start(seed, '?chat=1')}>
                <MessageCircle />
                Story chat
              </button>
            </div>
            <small>First book free · No card needed</small>
          </div>
        </section>
        <section className="tracks">
          <h2>Story starters</h2>
          <p>Pick a picture to make it your own.</p>
          <div className="covers">
            {ideas.map((x, i) => (
              <button key={x} onClick={() => start(x)}>
                <img src={'/story/' + i + '.webp'} loading="lazy" alt="" />
                {titles[i]}
              </button>
            ))}
          </div>
          <h2>
            Ready to read{' '}
            <Link href="/gallery">
              Explore all <ChevronRight size={18} />
            </Link>
          </h2>
          <div className="covers">
            {samples.map((x) => (
              <Link key={x.id} href={'/book/' + x.id}>
                <img loading="lazy" alt="" src={'/sample-books/' + x.id + '/cover.webp'} />
                {x.title}
              </Link>
            ))}
          </div>
          <footer>
            <Link href="/privacy-policy">Privacy</Link>
            <Link href="/ai-stories">AI stories</Link>
            <Link href="/parent">Parent settings</Link>
          </footer>
        </section>
      </main>
    </>
  )
}

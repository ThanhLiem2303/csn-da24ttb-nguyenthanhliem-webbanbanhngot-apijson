import { useEffect, useState } from 'react'
import './AnnouncementBar.css'

const rotationDelay = 4000
const announcements = [
  {
    parts: ['Bánh tươi mỗi ngày – ', 'Ngọt ngào trong từng khoảnh khắc', ''],
    icon: 'M4 13h16l-2.5 8h-11L4 13Zm0 0a3 3 0 0 1 2-5 3.5 3.5 0 0 1 4-3 2 2 0 0 1 4 0 3.5 3.5 0 0 1 4 3 3 3 0 0 1 2 5M9 16l.5 2.5m5.5-2.5-.5 2.5',
  },
  {
    parts: ['Khám phá những ', 'ưu đãi hấp dẫn', ' dành riêng cho bạn'],
    icon: 'M3 8h18v4H3zM5 12v8h14v-8M12 8v12m0-12H8.5a2.5 2.5 0 1 1 2.3-3.5L12 8Zm0 0h3.5a2.5 2.5 0 1 0-2.3-3.5L12 8Z',
  },
  {
    parts: ['Đặt bánh dễ dàng – ', 'Giao hàng tận nơi', ''],
    icon: 'M2 5h13v12H9m-4 0H2V5Zm13 4h4l3 4v4h-2m-4 0h-1M18 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  },
  {
    parts: ['', 'Đặt bánh theo yêu cầu', ' – Gửi trọn yêu thương'],
    icon: 'M12 20S3 14.5 3 9a4.7 4.7 0 0 1 9-1.9A4.7 4.7 0 0 1 21 9c0 5.5-9 11-9 11Z',
  },
]

function AnnouncementMessage({ announcement, motion, onAnimationEnd }) {
  const [before, highlight, after] = announcement.parts

  return (
    <p className="announcement-message" data-motion={motion} aria-hidden={motion === 'exit' || undefined} onAnimationEnd={onAnimationEnd}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={announcement.icon} />
      </svg>
      <span>{before}<strong>{highlight}</strong>{after}</span>
    </p>
  )
}

export default function AnnouncementBar() {
  const [{ index, previous, queued }, setSlide] = useState({ index: 0, previous: null, queued: null })
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [visible, setVisible] = useState(() => !document.hidden)
  const rotating = !reducedMotion && !hovered && !focused && visible

  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
    function updateMotion(event) {
      setReducedMotion(event.matches)
      if (event.matches) setSlide(current => ({
        index: current.queued ?? current.index, previous: null, queued: null,
      }))
    }
    function updateVisibility() {
      setVisible(!document.hidden)
    }
    motionPreference.addEventListener('change', updateMotion)
    document.addEventListener('visibilitychange', updateVisibility)
    return () => {
      motionPreference.removeEventListener('change', updateMotion)
      document.removeEventListener('visibilitychange', updateVisibility)
    }
  }, [])

  useEffect(() => {
    if (!rotating) return
    const timer = window.setTimeout(() => setSlide(current => ({
      index: (current.index + 1) % announcements.length,
      previous: current.index,
      queued: null,
    })), rotationDelay)
    return () => window.clearTimeout(timer)
  }, [index, rotating])

  function handleKeyDown(event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const direction = event.key === 'ArrowLeft' ? -1 : 1
    select(((queued ?? index) + direction + announcements.length) % announcements.length)
  }

  function select(position) {
    setSlide(current => {
      if (current.previous !== null) {
        return { ...current, queued: position === current.index ? null : position }
      }
      if (position === current.index) return current
      return { index: position, previous: reducedMotion ? null : current.index, queued: null }
    })
  }

  function finishTransition() {
    setSlide(current => ({
      index: current.queued ?? current.index,
      previous: current.queued === null ? null : current.index,
      queued: null,
    }))
  }

  return (
    <section
      className="site-announcement"
      aria-label="Thông báo của Góc Ngọt Bakery"
      aria-roledescription="băng chuyền"
      onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(true) }}
      onPointerLeave={event => { if (event.pointerType === 'mouse') setHovered(false) }}
      onFocus={() => setFocused(true)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}
      onKeyDown={handleKeyDown}
    >
      <div className="announcement-inner">
        <div className="announcement-content" aria-live={rotating ? 'off' : 'polite'} aria-atomic="true">
          {previous !== null && (
            <AnnouncementMessage key={previous} announcement={announcements[previous]} motion="exit"
              onAnimationEnd={finishTransition} />
          )}
          <AnnouncementMessage key={index} announcement={announcements[index]} motion={previous !== null ? 'enter' : undefined} />
        </div>

        <div className="announcement-dots" role="group" aria-label="Chọn thông báo">
          {announcements.map(({ parts }, position) => (
            <button
              key={parts[1]}
              type="button"
              aria-label={`Thông báo ${position + 1}. ${parts.join('')}`}
              aria-current={position === index ? 'true' : undefined}
              onClick={() => select(position)}
            >
              <span aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

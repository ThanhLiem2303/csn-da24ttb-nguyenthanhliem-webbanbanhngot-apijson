import { useEffect, useState } from 'react'
import './AnnouncementBar.css'

const rotationDelay = 5000
const announcements = [
  {
    message: 'Bánh tươi mỗi ngày – Ngọt ngào trong từng khoảnh khắc',
    icon: 'M2 21h20M4 21v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7M4 16c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5M7 12V9m5 3V9m5 3V9M7 6h.01M12 6h.01M17 6h.01',
  },
  {
    message: 'Khám phá những ưu đãi hấp dẫn dành riêng cho bạn',
    icon: 'M3 8h18v4H3zM5 12v8h14v-8M12 8v12m0-12H8.5a2.5 2.5 0 1 1 2.3-3.5L12 8Zm0 0h3.5a2.5 2.5 0 1 0-2.3-3.5L12 8Z',
  },
  {
    message: 'Đặt bánh dễ dàng – Giao hàng tận nơi',
    icon: 'M2 5h13v12H9m-4 0H2V5Zm13 4h4l3 4v4h-2m-4 0h-1M18 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z',
  },
  {
    message: 'Đặt bánh theo yêu cầu – Gửi trọn yêu thương',
    icon: 'M12 20S3 14.5 3 9a4.7 4.7 0 0 1 9-1.9A4.7 4.7 0 0 1 21 9c0 5.5-9 11-9 11Z',
  },
  {
    message: 'Khám phá những hương vị ngọt ngào tại Góc Ngọt Bakery',
    icon: 'M10 4a8 8 0 0 0 7 7 8 8 0 0 0-7 7 8 8 0 0 0-7-7 8 8 0 0 0 7-7Zm9-2v4m-2-2h4m-2 12v4m-2-2h4',
  },
]

export default function AnnouncementBar() {
  const [index, setIndex] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [visible, setVisible] = useState(() => !document.hidden)
  const rotating = !reducedMotion && !hovered && !focused && visible

  useEffect(() => {
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)')
    function updateMotion(event) {
      setReducedMotion(event.matches)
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
    const timer = window.setTimeout(() => setIndex(current => (current + 1) % announcements.length), rotationDelay)
    return () => window.clearTimeout(timer)
  }, [index, rotating])

  function handleKeyDown(event) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const direction = event.key === 'ArrowLeft' ? -1 : 1
    setIndex(current => (current + direction + announcements.length) % announcements.length)
  }

  const active = announcements[index]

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
          <p className="announcement-message" key={index}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={active.icon} />
            </svg>
            <span>{active.message}</span>
          </p>
        </div>

        <div className="announcement-dots" role="group" aria-label="Chọn thông báo">
          {announcements.map(({ message }, position) => (
            <button
              key={message}
              type="button"
              aria-label={`Thông báo ${position + 1}. ${message}`}
              aria-current={position === index ? 'true' : undefined}
              onClick={() => setIndex(position)}
            >
              <span aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

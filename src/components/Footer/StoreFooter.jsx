import './StoreFooter.css'
import { storeEmail } from './storeContact.js'

function DonutRibbonTail() {
  return (
    <svg className="footer-ribbon-tail" viewBox="0 0 64 14">
      <path d="M8 10C23 3 41 3 56 8" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx="2.5" cy="11" r="1.5" fill="currentColor" />
      <circle cx="61.5" cy="9" r="1.5" fill="currentColor" />
    </svg>
  )
}

export function CupcakeIcon() {
  return (
    <svg className="footer-ribbon-cupcake" viewBox="0 0 32 32" stroke="#A64465" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m6.5 20 3 10h13l3-10Z" fill="#E8ACC0" />
      <path d="M6 21c-4-2-2-6 2.5-8 1-3 4-4 7.5-4s6.5 1 7.5 4c4.5 2 6.5 6 2.5 8Z" fill="#F5D7E2" />
      <path d="M8.5 13c3.5 2.5 11.5 2.5 15 0" fill="none" />
      <path d="M16 5c0-2 1.5-3.5 3.5-3.5" fill="none" />
      <circle cx="16" cy="6.5" r="3" fill="#D47798" />
      <path d="m11.5 23 1 5m3.5-5v5m4.5-5-1 5" fill="none" stroke="#D092A7" />
    </svg>
  )
}

function CupcakeRibbon() {
  return (
    <span className="footer-quote-divider" aria-hidden="true">
      <DonutRibbonTail />
      <CupcakeIcon />
      <DonutRibbonTail />
    </span>
  )
}

const socialChannels = [
  {
    label: 'Facebook',
    url: import.meta.env.VITE_FACEBOOK_URL,
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M14 21v-8h2.7l.4-3H14V8.1c0-.9.3-1.5 1.6-1.5h1.7V4a21 21 0 0 0-2.4-.1C12.5 3.9 11 5.3 11 8v2H8.4v3H11v8Z" />
      </svg>
    ),
  },
  {
    label: 'Zalo',
    url: import.meta.env.VITE_ZALO_URL,
    icon: <span className="footer-zalo-wordmark" aria-hidden="true">Zalo</span>,
  },
  {
    label: 'Instagram',
    url: import.meta.env.VITE_INSTAGRAM_URL,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.4" cy="6.8" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    label: 'Messenger',
    url: import.meta.env.VITE_MESSENGER_URL,
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3.5c-5.3 0-9.5 3.7-9.5 8.4 0 2.6 1.3 4.9 3.4 6.5v3l3.2-1.7c.9.3 1.9.4 2.9.4 5.3 0 9.5-3.6 9.5-8.2S17.3 3.5 12 3.5Z" />
        <path d="m6.8 14.3 4-4.3 2.7 2 3.7-2-4 4.3-2.7-2-3.7 2Z" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
]

export default function StoreFooter({ onHome }) {
  return (
    <footer className="site-footer">
      <div className="footer-card">
        <div className="footer-inner">
          <div className="footer-brand-column">
            <a
              className="footer-brand"
              href="#home"
              onClick={(event) => {
                event.preventDefault()
                onHome()
              }}
            >
              <div className="footer-project">
                <span className="footer-project-label">ĐỒ ÁN CƠ SỞ NGÀNH</span>
                <strong>
                  <span>Xây dựng ứng dụng web đơn trang bán</span>{' '}
                  <span>bánh ngọt với dữ liệu động từ API JSON</span>
                </strong>
                <span className="footer-project-divider" aria-hidden="true" />
                <p className="footer-project-slogan"><span>Ngọt ngào</span> trong từng khoảnh khắc</p>
              </div>
            </a>
          </div>

          <section className="footer-contact" aria-labelledby="footer-contact-title">
            <h2 id="footer-contact-title">Thông tin đồ án &amp; liên hệ</h2>
            <ul className="footer-contact-list">
              <li className="footer-contact-row footer-contact-project">
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="m2 9 10-5 10 5-10 5L2 9Zm4 2v5c3 3 9 3 12 0v-5m4-2v6" />
                </svg>
                <span>Đồ án cơ sở ngành</span>
              </li>
              <li className="footer-contact-row">
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M3 4h18v12H3zM12 16v4m-4 0h8M7 12l3-3 3 2 4-4" />
                </svg>
                <span>GVHD: ThS. Phạm Thị Trúc Mai</span>
              </li>
              <li className="footer-contact-row">
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="7" r="3.5" />
                  <path d="M5 21v-1a7 7 0 0 1 14 0v1" />
                </svg>
                <span>Sinh viên thực hiện: <span className="footer-student-name">Nguyễn Thanh Liêm</span></span>
              </li>
              <li>
                <a className="footer-contact-row" href={`mailto:${storeEmail}`}>
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path d="m4 7 8 6 8-6" />
                  </svg>
                  <span>{storeEmail}</span>
                </a>
              </li>
            </ul>
          </section>

          <section className="footer-social" aria-labelledby="footer-social-title">
            <h2 id="footer-social-title">Kết nối với chúng tôi</h2>
            <ul className="footer-social-icons">
              {socialChannels.map(({ label, url, icon }) => (
                <li key={label}>
                  {url?.startsWith('https://') ? (
                    <a className="footer-social-icon" href={url} aria-label={label} title={label} target="_blank" rel="noopener noreferrer">
                      {icon}
                    </a>
                  ) : (
                    <span className="footer-social-icon" role="img" aria-label={label} title={label}>
                      {icon}
                    </span>
                  )}
                </li>
              ))}
            </ul>
            <p>Theo dõi Góc Ngọt mỗi ngày</p>
          </section>

          <p className="footer-quote">
            <span className="footer-quote-title">Mỗi chiếc bánh</span>
            <span className="footer-quote-message">gói ghém một chút yêu thương</span>
            <CupcakeRibbon />
          </p>
        </div>
      </div>
    </footer>
  )
}

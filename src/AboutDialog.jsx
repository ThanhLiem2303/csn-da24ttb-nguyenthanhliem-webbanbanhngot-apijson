import { ShopDialog } from './ShopActions.jsx'
import './AboutDialog.css'

const features = [
  { icon: 'cake', title: 'Đa dạng hương vị', description: 'Nhiều lựa chọn cho mọi sở thích.' },
  { icon: 'heart', title: 'Gửi trọn yêu thương', description: 'Một món quà ngọt ngào dành cho người thương.' },
  { icon: 'bag', title: 'Đặt bánh dễ dàng', description: 'Tìm bánh ưng ý hoặc đặt theo yêu cầu.' },
]

const iconPaths = {
  cake: 'M3 20h18M5 20v-7h14v7M5 16c2 0 2-1 4-1s2 1 3 1 2-1 4-1 1 1 3 1M8 13v-3m4 3V9m4 4v-3M8 7h.01M12 6h.01M16 7h.01',
  heart: 'M12 20S3 14.5 3 9a4.7 4.7 0 0 1 9-1.9A4.7 4.7 0 0 1 21 9c0 5.5-9 11-9 11Z',
  bag: 'M5 8h14l1 12H4L5 8Zm4 2V6a3 3 0 0 1 6 0v4',
}

function AboutIcon({ name }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={iconPaths[name]} />
    </svg>
  )
}

export default function AboutDialog({ onClose, onExplore, onCustomOrder }) {
  return (
    <ShopDialog
      className="about-modal"
      title={<><span className="about-kicker" aria-hidden="true">Chuyện của tiệm</span>Về Góc Ngọt Bakery</>}
      onClose={onClose}
    >
      <div className="about-story">
        <p className="about-tagline">Ngọt ngào trong từng khoảnh khắc.</p>
        <p>Ở Góc Ngọt, bạn có thể chọn một miếng mousse cho buổi chiều, vài chiếc bánh quy ăn cùng trà hay một chiếc bánh kem để cả nhà cùng chia.</p>
        <p>Nếu đang chọn bánh để tặng, cứ bắt đầu từ vị người ấy thích. Tiệm có bánh vị dâu, trà xanh và chocolate để bạn dễ chọn.</p>
        <div className="about-tip">
          <span className="about-feature-icon"><AboutIcon name="cake" /></span>
          <div>
            <strong>Gợi ý của tiệm</strong>
            <p>Bạn thử mousse cà phê caramel nhé. Bánh thơm mùi cà phê và có lớp caramel bên trên.</p>
          </div>
        </div>
      </div>

      <img
        className="about-photo"
        src="/products/1795768445149_252993183239088804_5324971217151427776_133327b61433ea6a567948cacbf2fc87.jpg"
        alt="Bánh kem dâu trên đĩa trắng bên cạnh ly sữa dâu và một cuốn sách"
        width="1200"
        height="2133"
        decoding="async"
      />

      <section className="about-features" aria-labelledby="about-features-title">
        <h3 id="about-features-title">Điều làm nên Góc Ngọt</h3>
        <ul>
          {features.map(({ icon, title, description }) => (
            <li key={title}>
              <span className="about-feature-icon"><AboutIcon name={icon} /></span>
              <div>
                <h4>{title}</h4>
                <p>{description}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <blockquote className="about-quote">
        <AboutIcon name="heart" />
        <p>“Mỗi chiếc bánh gói ghém một chút yêu thương.”</p>
      </blockquote>

      <div className="about-actions">
        <button className="button button-primary" type="button" onClick={onExplore}>
          <AboutIcon name="cake" />
          Khám phá thực đơn
        </button>
        <button className="button button-outline" type="button" onClick={onCustomOrder}>
          <AboutIcon name="bag" />
          Đặt bánh theo yêu cầu
        </button>
      </div>
    </ShopDialog>
  )
}

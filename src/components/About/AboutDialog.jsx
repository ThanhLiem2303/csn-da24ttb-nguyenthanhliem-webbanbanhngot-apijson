import { ShopDialog } from '../shop-actions/ShopActions.jsx'
import './AboutDialog.css'

const values = [
  ['cake', 'Đa dạng hương vị', 'Nhiều lựa chọn phù hợp với từng sở thích.'],
  ['heart', 'Trọn vẹn cảm xúc', 'Gửi gắm yêu thương qua từng chiếc bánh.'],
  ['person', 'Cá nhân hóa trải nghiệm', 'Gợi ý sản phẩm phù hợp với nhu cầu riêng.'],
  ['bag', 'Mua sắm thuận tiện', 'Dễ dàng lựa chọn, đặt bánh và theo dõi đơn hàng.'],
]

const iconPaths = {
  cake: 'M3 20h18M5 20v-7h14v7M5 16c2 0 2-1 4-1s2 1 3 1 2-1 4-1 1 1 3 1M8 13v-3m4 3V9m4 4v-3M8 7h.01M12 6h.01M16 7h.01',
  heart: 'M12 20S3 14.5 3 9a4.7 4.7 0 0 1 9-1.9A4.7 4.7 0 0 1 21 9c0 5.5-9 11-9 11Z',
  bag: 'M5 8h14l1 12H4L5 8Zm4 2V6a3 3 0 0 1 6 0v4',
  person: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 21v-2a7 7 0 0 1 14 0v2',
}

function AboutIcon({ name }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={iconPaths[name]} />
    </svg>
  )
}

function AboutValues() {
  return <ul className="about-values">
    {values.map(([icon, title, description]) => (
      <li key={title}>
        <span className="about-feature-icon"><AboutIcon name={icon} /></span>
        <div><h4>{title}</h4><p>{description}</p></div>
      </li>
    ))}
  </ul>
}

export default function AboutDialog({ onClose, onExplore, onSweetMatch }) {
  return (
    <ShopDialog
      className="about-modal"
      title="Về Góc Ngọt Bakery"
      onClose={onClose}
    >
      <div className="about-body">
        <div className="about-intro">
          <div className="about-story">
            <p className="about-tagline">Mỗi chiếc bánh gói ghém một chút yêu thương</p>
            <p>Tại <strong>Góc Ngọt Bakery</strong>, mỗi chiếc bánh không chỉ mang đến hương vị thơm ngon mà còn là cách gửi gắm tình cảm trong những khoảnh khắc đáng nhớ. Từ một buổi trà chiều thư giãn, một món quà dành tặng người thương đến những dịp sum họp, Góc Ngọt mang đến nhiều lựa chọn phù hợp với từng sở thích và nhu cầu.</p>
            <p>Bên cạnh sự đa dạng về sản phẩm, Góc Ngọt chú trọng xây dựng trải nghiệm mua sắm trực tuyến thuận tiện, trực quan và gần gũi. Việc ứng dụng công nghệ giúp khách hàng dễ dàng khám phá hương vị, lựa chọn sản phẩm và theo dõi hành trình đơn hàng.</p>
            <p>Với <strong>Sweet Match</strong>, hành trình tìm kiếm chiếc bánh yêu thích trở nên cá nhân hóa hơn, để mỗi lựa chọn đều phù hợp với sở thích, ngân sách và khoảnh khắc của riêng bạn.</p>
          </div>
          <img
            className="about-photo"
            src="/products/1797131633118_252993183239088804_5324971217151427776_01f271acabe6ff6b8f9e12d2b53c49f3.jpg"
            alt="Khay cupcake trang trí kem hồng và kem trắng bên cạnh ly sữa hồng"
            width="718"
            height="946"
            decoding="async"
          />
        </div>

        <section className="about-match" aria-labelledby="about-match-title">
          <span className="about-feature-icon"><AboutIcon name="cake" /></span>
          <div>
            <h3 id="about-match-title">Sweet Match</h3>
            <p>Gợi ý bánh thông minh dựa trên sở thích, dịp sử dụng, ngân sách và số người thưởng thức.</p>
          </div>
          <button className="button button-primary" type="button" aria-label="Khám phá Sweet Match" onClick={onSweetMatch}>Khám phá <span aria-hidden="true">→</span></button>
        </section>

        <section className="about-section" aria-labelledby="about-values-title">
          <h3 id="about-values-title">Điều làm nên Góc Ngọt</h3>
          <AboutValues />
        </section>

        <div className="about-actions">
          <button className="button button-primary" type="button" onClick={onExplore}>Khám phá thực đơn</button>
          <button className="button button-outline" type="button" onClick={onSweetMatch}>Tìm bánh cùng Sweet Match</button>
        </div>
      </div>
    </ShopDialog>
  )
}

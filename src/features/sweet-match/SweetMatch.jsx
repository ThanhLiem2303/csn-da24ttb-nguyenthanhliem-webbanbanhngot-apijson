import { useLayoutEffect, useRef, useState } from 'react'
import { ShopDialog } from '../../components/shop-actions/ShopActions.jsx'
import { flavors, occasions, palates, sweetMatch } from './sweetMatch.js'
import './SweetMatch.css'

export function SweetMatchTrigger({ onClick, buttonRef }) {
  return <button ref={buttonRef} type="button" className="sweet-match-trigger" aria-haspopup="dialog" onClick={onClick}>
    <span className="sweet-match-trigger-icon">
      <svg viewBox="0 0 24 24" stroke="#A54366" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <g transform="rotate(-8 12 12)">
          <rect x="2.25" y="5.5" width="19.5" height="13" rx="2" fill="#FAEAF0" />
          <path d="m2.8 6.4 9.2 6.2 9.2-6.2M2.9 17.8l6.8-6.7m4.6 0 6.8 6.7" fill="none" />
          <path d="M12 16.5c-1.8-1.1-4-2.9-4-4.9 0-2.3 2.7-2.8 4-.8 1.3-2 4-1.5 4 .8 0 2-2.2 3.8-4 4.9Z" fill="#D282A0" />
        </g>
      </svg>
    </span>
    <span className="sweet-match-trigger-copy"><small>SWEET MATCH</small><strong>Gợi ý bánh thông minh</strong>
      <span>Tìm vị ngọt dành riêng cho bạn</span></span>
    <svg className="sweet-match-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
      <path d="M4 12h15m-6-6 6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </button>
}

const steps = [
  ['Dịp sử dụng', 'Hôm nay có gì đặc biệt?', 'Mỗi khoảnh khắc đều xứng đáng với một vị ngọt riêng.', 'Khoảnh khắc của bạn'],
  ['Hương vị', 'Hương vị nào khiến bạn rung động?', 'Chọn một hoặc nhiều hương vị, rồi chọn khẩu vị bạn thích.', 'Gu bánh của bạn'],
  ['Ngân sách', 'Niềm vui trong tầm tay', 'Đặt mức chi tối đa cho cả nhóm theo giá niêm yết.', 'Ngân sách của bạn'],
  ['Số người', 'Vị ngọt sẽ được chia sẻ cùng ai?', null, 'Cùng nhau sẻ chia'],
]
const initial = { occasion: '', flavor: ['any'], palate: 'any', budget: '200000', people: '2' }
const quickBudgets = [
  [100000, 'Một chút ngọt ngào'], [250000, 'Khoảnh khắc yêu thương'], [500000, 'Trọn vẹn niềm vui'],
]
const occasionAdvice = {
  birthday: 'Góc Ngọt sẽ ưu tiên bánh kem và mousse cho dịp sinh nhật.',
  gift: 'Góc Ngọt sẽ ưu tiên những lựa chọn như bánh quy, canelé và bánh kem để bạn cân nhắc làm quà.',
  gathering: 'Góc Ngọt sẽ ưu tiên các loại bánh dễ chia như bánh su, bánh quy và donut.',
  everyday: 'Góc Ngọt sẽ ưu tiên những món để tự thưởng như pudding, bánh quy và bánh su.',
  any: 'Góc Ngọt sẽ tập trung vào hương vị, khẩu vị và ngân sách bạn chọn.',
}
const occasionCards = [
  ['birthday', 'Cho một ngày thật đặc biệt', 'cake'], ['gift', 'Gửi trao yêu thương', 'gift'],
  ['gathering', 'Cùng nhau chia sẻ niềm vui', 'people'], ['everyday', 'Một chút ngọt ngào cho mình', 'heart'],
  ['any', 'Chỉ đơn giản là yêu bánh', 'cake'],
]
const peopleCards = [
  ['1', 'Riêng mình', 'person'], ['2', 'Hai chúng ta', 'heart'],
  ['4', 'Nhóm bạn nhỏ', 'people'], ['6', 'Một buổi tiệc', 'gift'],
]
const flavorIcons = { chocolate: 'chocolate', fruity: 'fruit', matcha: 'leaf', cream: 'cake', coffee: 'coffee', any: 'heart' }
const iconPaths = {
  cake: 'M4 13h16v7H4zM6 13V9h12v4M12 5v4M4 16c2 2 4 2 6 0s4 2 6 1l4-1',
  gift: 'M3 8h18v4H3zM5 12v8h14v-8M12 8v12M12 8c-6 0-6-6-3-5 2 0 3 5 3 5s1-5 3-5c3-1 3 5-3 5',
  people: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2m2-7a5 5 0 0 1 6 5v2',
  person: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 21v-2a7 7 0 0 1 14 0v2',
  heart: 'M12 20 4.5 12.5a4.7 4.7 0 0 1 6.6-6.6l.9.9.9-.9a4.7 4.7 0 0 1 6.6 6.6Z',
  leaf: 'M5 18C3 9 10 6 20 4c0 9-5 16-13 14m-3 3 10-10',
  wallet: 'M20 8H5a2 2 0 0 1 0-4h13v4M3 6v13a1 1 0 0 0 1 1h16v-5m-4-4h5v4h-5a2 2 0 0 1 0-4Z',
  check: 'm5 12 4 4L19 6',
  chocolate: 'M5 3h14v18H5zM5 9h14M5 15h14M12 3v18',
  fruit: 'M6 13a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm12 0a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM7 13c4-2 5-6 5-10 1 4 4 6 6 10m-6-10c4-1 7 0 9 3-4 0-6-1-9-3Z',
  coffee: 'M4 9h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9Zm13 1h2a2 2 0 1 1 0 4h-2M8 3v3m4-3v3',
  arrow: 'M4 12h15m-6-6 6 6-6 6',
}

function Glyph({ name }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"
    strokeLinejoin="round" aria-hidden="true"><path d={iconPaths[name]} /></svg>
}

function Options({ name, label, options, selected, onChange, variant }) {
  return <fieldset className={`sweet-match-options ${variant || ''}`}>
    <legend className={name === 'palate' ? undefined : 'sr-only'}>{label}</legend>
    {options.map(({ id, text, description, icon }) => <label key={id} data-option={id} className="sweet-match-option">
      <input type={name === 'flavor' ? 'checkbox' : 'radio'} name={name} value={id} checked={selected.includes(id)} onChange={() => onChange(id)} />
      <span className="sweet-match-option-card">
        {icon && <span className="sweet-match-option-icon"><Glyph name={icon} /></span>}
        <span className="sweet-match-option-copy"><strong>{text}</strong>{description && <small>{description}</small>}</span>
        <span className="sweet-match-option-check"><Glyph name="check" /></span>
      </span>
    </label>)}
  </fieldset>
}

const labelFor = (options, key) => options.find(([id]) => id === key)?.[1] ?? ''
const namedOptions = (options, metadata) => metadata.map(([id, description, icon]) =>
  ({ id, description, icon, text: labelFor(options, id) }))

function SelectionSummary({ rows, pills = false }) {
  return <dl className={pills ? 'sweet-match-summary-pills' : 'sweet-match-summary'}>
    {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl>
}

function MatchStepper({ step, completedThrough, valid, values, onEdit }) {
  return <ol aria-label="Tiến trình gợi ý" className="sweet-match-stepper sweet-match-journey-stepper">
      {steps.map(([label], index) => {
        const current = index === step
        const done = index < completedThrough && valid[index]
        const editable = done && !current && valid.slice(0, index).every(Boolean)
        const Control = editable ? 'button' : 'span'
        return <li key={label} data-done={done} aria-current={current ? 'step' : undefined}>
          <Control className="sweet-match-step-control" type={editable ? 'button' : undefined}
            onClick={editable ? () => onEdit(index) : undefined}
            aria-label={editable ? `Chỉnh sửa ${label}. ${values[index]}` : undefined}>
            <span className="sweet-match-step-icon">
              {current || !done ? `0${index + 1}` : <Glyph name="check" />}
            </span>
            <span className="sweet-match-step-text">
              <strong>{label}</strong>
            </span>
          </Control>
        </li>
      })}
    </ol>
}

function Recommendation({ result, budget, labels, duplicate, formatPrice, onAdd, onSelect, comparison, featured = false }) {
  const { cake, quantity, total, available, servings, matchedFlavors, palateMatch, occasionMatch } = result
  const reasons = [
    ...(matchedFlavors.length ? [`Có hương vị ${matchedFlavors.map(key => labelFor(flavors, key)).join(', ')}`] : []),
    ...(palateMatch ? [`Hợp khẩu vị ${labels.palate.toLowerCase()}`] : []),
    ...(occasionMatch ? [`Loại bánh hợp với dịp ${labels.occasion.toLowerCase()}`] : []),
    'Trong ngân sách và đủ số lượng có thể thêm',
  ]
  return <article className={`sweet-match-recommendation${featured ? ' is-featured' : ''}`}>
    {featured && <div className="sweet-match-best-label">Lựa chọn phù hợp nhất</div>}
    <div className="sweet-match-recommendation-photo">{cake.imageUrl ? <img src={cake.imageUrl} alt="" loading="lazy" /> : <Glyph name="cake" />}</div>
    <div className="sweet-match-recommendation-info">
      <small>{cake.category}{duplicate && ` · Mã bánh #${cake.id}`}</small>
      <h4>{cake.name}</h4>
      {featured && cake.description && <p>{cake.description}</p>}
      <ul aria-label="Lý do gợi ý">{(featured ? reasons : reasons.slice(0, 1)).map(reason =>
        <li key={reason}><Glyph name="check" />{reason}</li>)}</ul>
      <div className="sweet-match-cost">
        <span>{quantity} chiếc · {formatPrice(cake.price)}/chiếc</span>
        <strong>{formatPrice(total)}</strong>
        {featured && <>
          <progress className="sweet-match-budget-meter" max={budget} value={total} aria-label="Ngân sách đã dùng"
            aria-valuetext={`${formatPrice(total)} trên ${formatPrice(budget)}`} />
          <small>Ngân sách còn lại {formatPrice(budget - total)}</small>
        </>}
      </div>
      {comparison && <label className="sweet-match-compare-choice">
        <input type="checkbox" checked={comparison.checked} disabled={comparison.disabled}
          aria-label={`So sánh ${cake.name}${duplicate ? ` #${cake.id}` : ''}`} onChange={comparison.onChange} />
        So sánh
      </label>}
      {featured && <small>Có thể thêm {available} chiếc{servings ? ` · ${servings} phần mỗi chiếc theo danh mục` : ''}</small>}
      <div className="sweet-match-actions">
        <button type="button" className="button button-outline" onClick={() => onSelect(cake)}>Xem chi tiết</button>
        <button type="button" className="button button-primary" onClick={() => onAdd(cake, quantity)}>Thêm {quantity} chiếc vào giỏ</button>
      </div>
    </div>
  </article>
}

function MatchComparison({ picks, budget, formatPrice }) {
  return <section className="sweet-match-summary-box sweet-match-comparison" aria-label="So sánh bánh">
    <h4>So sánh bánh ({picks.length}/3)</h4>
    <div>
      {picks.map(({ cake, quantity, total, available }) => <article key={cake.id}>
        <strong>{cake.name}</strong>
        <small>Mã bánh #{cake.id}</small>
        <SelectionSummary rows={[
          ['Đơn giá', formatPrice(cake.price)], ['Đề xuất', `${quantity} chiếc`],
          ['Tổng tiền', formatPrice(total)], ['Ngân sách còn lại', formatPrice(budget - total)],
          ['Có thể thêm', `${available} chiếc`],
        ]} />
      </article>)}
    </div>
  </section>
}

export default function SweetMatch({ cakes, cart, loading, loadError, onRetry, formatPrice, onAdd, onSelect, onClose }) {
  const [step, setStep] = useState(-1)
  const [completedThrough, setCompletedThrough] = useState(0)
  const [answers, setAnswers] = useState(initial)
  const [feedback, setFeedback] = useState(null)
  const [compareIds, setCompareIds] = useState([])
  const title = useRef(null)
  const stage = useRef(null)
  const budget = Number(answers.budget)
  const people = Number(answers.people)
  const validBudget = Number.isSafeInteger(budget) && budget > 0
  const validPeople = Number.isInteger(people) && people >= 1 && people <= 20
  const valid = [Boolean(answers.occasion), true, validBudget, validPeople]
  const canAdvance = valid.slice(0, step + 1).every(Boolean)
  const results = step === 4 && !loading && !loadError ? sweetMatch(cakes, cart, { ...answers, budget, people }) : []
  const picks = results.filter(result => compareIds.includes(result.cake.id))
  const labels = { occasion: labelFor(occasions, answers.occasion), palate: labelFor(palates, answers.palate),
    flavor: answers.flavor.map(key => labelFor(flavors, key)).join(', ') }
  const summary = [
    ['Dịp sử dụng', labels.occasion], ['Hương vị', labels.flavor], ['Khẩu vị', labels.palate],
    ['Ngân sách', formatPrice(budget)], ['Số người', `${answers.people || '—'} người`],
  ]
  const stepValues = [labels.occasion, `${labels.flavor} · ${labels.palate}`, summary[3][1], summary[4][1]]
  const isJourney = step >= 0 && step < 4
  const stepperProps = { step, completedThrough, valid, values: stepValues, onEdit: goTo }
  const sliderMaximum = Math.max(1000000, validBudget ? budget : 1)

  useLayoutEffect(() => {
    title.current?.focus({ preventScroll: true })
    if (stage.current) stage.current.scrollTop = 0
  }, [step])

  function setAnswer(key, value) {
    setAnswers(current => ({ ...current, [key]: value }))
  }

  function toggleFlavor(id) {
    setAnswers(current => {
      if (id === 'any') return { ...current, flavor: ['any'] }
      const flavor = current.flavor.includes(id) ? current.flavor.filter(key => key !== id)
        : [...current.flavor.filter(key => key !== 'any'), id]
      return { ...current, flavor: flavor.length ? flavor : ['any'] }
    })
  }

  function goTo(next) {
    setFeedback(null)
    setCompareIds([])
    setStep(next)
  }

  function add(cake, count) {
    const added = onAdd(cake, count)
    setFeedback(added ? `Đã thêm ${count} chiếc ${cake.name} vào giỏ.` : 'Không thể thêm số lượng này. Vui lòng kiểm tra giỏ hàng.')
  }

  function recommendation(result, featured = false) {
    const id = result.cake.id
    const selected = picks.some(pick => pick.cake.id === id)
    return <Recommendation key={result.cake.id} result={result} budget={budget} labels={labels} featured={featured}
      duplicate={cakes.some(cake => cake.id !== result.cake.id && cake.name === result.cake.name)}
      formatPrice={formatPrice} onAdd={add} onSelect={onSelect}
      comparison={results.length > 1 ? {
        checked: selected,
        disabled: !selected && picks.length >= 3,
        onChange: () => setCompareIds(current => {
          const active = current.filter(key => results.some(pick => pick.cake.id === key))
          return active.includes(id) ? active.filter(key => key !== id) : [...active, id].slice(0, 3)
        }),
      } : null} />
  }

  return <ShopDialog title={step < 0 ? 'Sweet Match' :
    <span className="sweet-match-dialog-title">Sweet <em>Match</em></span>}
    className={`sweet-match-dialog ${step < 0 ? 'sweet-match-immersive' : `sweet-match-journey${isJourney ? '' : ' sweet-match-reveal'}`}`} onClose={onClose}>
    {step < 0 ? <section className="sweet-match-welcome" aria-labelledby="sweet-match-welcome-title">
      <div className="sweet-match-welcome-art" aria-hidden="true" />
      <div className="sweet-match-welcome-copy">
        <p className="sweet-match-welcome-brand">Góc Ngọt Bakery</p>
        <h3 ref={title} id="sweet-match-welcome-title" tabIndex={-1}>Sweet <em>Match</em></h3>
        <span className="sweet-match-welcome-divider" aria-hidden="true"><Glyph name="heart" /></span>
        <p className="sweet-match-welcome-question">Vị ngọt nào dành cho bạn?</p>
        <div className="sweet-match-welcome-action">
          <button type="button" className="button button-primary" onClick={() => goTo(0)}>
            Bắt đầu khám phá <span aria-hidden="true">→</span>
          </button>
          <small>4 bước đơn giản · Dành riêng cho bạn</small>
        </div>
      </div>
    </section> : <div className="sweet-match-layout">
      <section className="sweet-match-panel" data-no-progress={step === 4 || undefined} aria-labelledby="sweet-match-stage-heading">
        {isJourney && <MatchStepper {...stepperProps} />}
        <div className="sweet-match-stage" ref={stage}>
          <div className="sweet-match-stage-content" key={step}>
            {isJourney && <p className="sweet-match-journey-kicker">0{step + 1} — {steps[step][3]}</p>}
            <h3 ref={title} id="sweet-match-stage-heading" tabIndex={-1}>{step < 4 ? steps[step][1] :
              'Vị ngọt dành riêng cho bạn'}</h3>
            {isJourney && steps[step][2] && <p className="sweet-match-caption">{steps[step][2]}</p>}
            {step === 0 && <>
              <Options name="occasion" label="Dịp sử dụng" variant="sweet-match-two sweet-match-occasions"
                options={namedOptions(occasions, occasionCards)}
                selected={[answers.occasion]} onChange={value => setAnswer('occasion', value)} />
              {answers.occasion && <p role="status" className="sweet-match-summary-box">{occasionAdvice[answers.occasion]}</p>}
            </>}
            {step === 1 && <>
              <Options name="flavor" label="Hương vị yêu thích" variant="sweet-match-flavors"
                options={[...flavors.slice(1), flavors[0]].map(([id, text]) => ({ id, text, icon: flavorIcons[id] }))}
                selected={answers.flavor} onChange={toggleFlavor} />
              <Options name="palate" label="Bạn thích khẩu vị như thế nào?" variant="sweet-match-palates"
                options={palates.map(([id, text]) => ({ id, text }))} selected={[answers.palate]} onChange={value => setAnswer('palate', value)} />
            </>}
            {step === 2 && <>
              <div className="sweet-match-budget">
                <span className="sweet-match-budget-label"><Glyph name="wallet" />Ngân sách tối đa cho cả nhóm</span>
                <strong>{validBudget ? formatPrice(budget) : '—'}</strong>
                <input type="range" min="1" max={sliderMaximum} step="1" value={validBudget ? budget : 1}
                  aria-label="Điều chỉnh ngân sách" aria-valuetext={validBudget ? formatPrice(budget) : 'Chưa nhập'}
                  onChange={event => setAnswer('budget', event.target.value)} />
                <div><small>{formatPrice(1)}</small><small>{formatPrice(sliderMaximum)}</small></div>
              </div>
              <label className="sweet-match-input">Nhập chính xác ngân sách (đ)
                <input type="number" min="1" step="1" inputMode="numeric" value={answers.budget}
                  aria-invalid={!validBudget} onChange={event => setAnswer('budget', event.target.value)} />
              </label>
              {!validBudget && <p className="form-error" role="status">Nhập ngân sách là một số nguyên dương.</p>}
              <div className="sweet-match-quick" aria-label="Mức ngân sách chọn nhanh">{quickBudgets.map(([value, label]) =>
                <button className="button button-outline" type="button" key={value}
                  aria-pressed={budget === value} onClick={() => setAnswer('budget', String(value))}>
                  <strong>{label}</strong><span>{formatPrice(value)}</span>
                </button>)}</div>
            </>}
            {step === 3 && <>
              <Options name="people" label="Chọn số người" variant="sweet-match-two sweet-match-people"
                options={peopleCards.map(([id, text, icon]) => ({ id, text, description: `${id} người`, icon }))}
                selected={[answers.people]} onChange={value => setAnswer('people', value)} />
              <div className="sweet-match-counter">
                <label className="sweet-match-input" htmlFor="sweet-match-guest-count">Số người cụ thể (1–20)</label>
                <button className="button button-outline" type="button" aria-label="Giảm số người" disabled={!validPeople || people <= 1}
                  onClick={() => setAnswer('people', String(people - 1))}>−</button>
                <input id="sweet-match-guest-count" type="number" min="1" max="20" step="1" inputMode="numeric"
                  value={answers.people} aria-invalid={!validPeople} onChange={event => setAnswer('people', event.target.value)} />
                <button className="button button-outline" type="button" aria-label="Tăng số người" disabled={!validPeople || people >= 20}
                  onClick={() => setAnswer('people', String(people + 1))}>+</button>
              </div>
              {!validPeople && <p className="form-error" role="status">Chọn từ 1 đến 20 người.</p>}
              <div className="sweet-match-summary-box"><h4>Góc Ngọt đã hiểu bạn!</h4><SelectionSummary rows={summary} /></div>
            </>}
            {step === 4 && <>
              <SelectionSummary rows={summary} pills />
              {loading ? <div role="status" className="sweet-match-empty sweet-match-loading">
                <span><Glyph name="cake" /></span><strong>Góc Ngọt đang tìm vị ngọt của bạn</strong>
                <p>Đang tải danh mục bánh để kiểm tra lựa chọn phù hợp.</p>
              </div> : loadError ? (
                <div className="sweet-match-empty"><p role="alert">Chưa tải được danh mục bánh hiện tại.</p>
                  <button className="button button-outline" type="button" onClick={onRetry}>Thử lại</button></div>
              ) : results.length ? <>
                <p className="sweet-match-caption">Tính theo giá niêm yết. Khi danh mục chưa có khẩu phần, số lượng ước tính là một chiếc mỗi người.</p>
                {recommendation(results[0], true)}
                {results.length > 1 && <section className="sweet-match-alternatives">
                  <h4>Khám phá thêm</h4>
                  <p className="sweet-match-caption">Khám phá thêm hoặc chọn tối đa 3 bánh để so sánh.</p>
                  <div>{results.slice(1).map(result => recommendation(result))}</div>
                </section>}
                {picks.length >= 2 && <MatchComparison picks={picks} budget={budget} formatPrice={formatPrice} />}
              </> : <p className="sweet-match-empty" role="status">Chưa có bánh đủ số lượng trong ngân sách này. Thử tăng ngân sách hoặc giảm số người.</p>}
            </>}
          </div>
        </div>
        <footer className="sweet-match-actions sweet-match-next">
          {feedback && <p role="status">{feedback}</p>}
          {step < 4 ? <>
            <button type="button" className="button button-outline" onClick={() => goTo(step - 1)}>Quay lại</button>
            <span className="sweet-match-step-count">Bước {step + 1}/4</span>
            <button type="button" className="button button-primary" disabled={!canAdvance} onClick={() => {
              setCompletedThrough(current => Math.max(current, step + 1))
              goTo(step + 1)
            }}>
              {step === 3 ? 'Khám phá Sweet Match của tôi' : 'Tiếp tục'}<Glyph name="arrow" />
            </button>
          </> : <>
            <button type="button" className="button button-outline" onClick={() => goTo(3)}>Chỉnh lựa chọn</button>
            <button type="button" className="button button-outline" onClick={() => {
              setAnswers(initial)
              setCompletedThrough(0)
              goTo(-1)
            }}>Bắt đầu lại</button>
          </>}
        </footer>
      </section>
    </div>}
  </ShopDialog>
}

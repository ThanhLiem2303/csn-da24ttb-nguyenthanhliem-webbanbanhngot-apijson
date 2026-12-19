import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import './styles/App.css'
import AboutDialog from './components/About/AboutDialog.jsx'
import AnnouncementBar from './components/AnnouncementBar/AnnouncementBar.jsx'
import StoreFooter from './components/Footer/StoreFooter.jsx'
import AdminStore from './admin/layout/AdminStore.jsx'
import ProductDetails from './features/catalog/ProductDetails.jsx'
import { ReviewRating } from './features/reviews/ProductReviews.jsx'
import CakeSearch from './features/catalog/CakeSearch.jsx'
import NotificationCenter from './features/notifications/NotificationCenter.jsx'
import CustomRequestManagement from './features/sweet-design/CustomRequestManagement.jsx'
import SweetMatch, { SweetMatchTrigger } from './features/sweet-match/SweetMatch.jsx'
import CatalogSidebar from './components/CatalogSidebar/CatalogSidebar.jsx'
import { CustomCakeDialog, PromotionsDialog, ShopDialog } from './components/shop-actions/ShopActions.jsx'
import { CustomerAccountMenu, CustomerOrders, OrderSuccessDialog } from './features/orders/CustomerOrders.jsx'
import { quoteOffers, saleRates } from './shopOffers.js'
import { isRetiredCake } from './retiredCakes.js'
import { getCakeLimit, getCartQuantity } from './inventory.js'

const API_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV
    ? 'http://localhost:3000'
    : 'https://goc-ngot-bakery-api.onrender.com')
const CART_STORAGE_KEY = 'tiem-banh-ngot-cart'
const SESSION_STORAGE_KEY = 'goc-ngot-server-session'
const ADMIN_SESSION_STORAGE_KEY = 'goc-ngot-admin-session'
const DEFAULT_ADMIN_NAME = 'Quản trị viên'
const FAVORITES_STORAGE_KEY = 'goc-ngot-favorite-cakes'
const favoriteHeartPath = 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z'
const defaultCatalogFilters = {
  keyword: '', category: '', minimumPrice: '', maximumPrice: '', onlyInStock: false, onlyOnSale: false, sortOrder: 'featured',
}
const catalogSortOptions = [
  ['featured', 'Mặc định'],
  ['price-asc', 'Giá thấp đến cao'],
  ['price-desc', 'Giá cao đến thấp'],
  ['newest', 'Sản phẩm mới nhất'],
  ['sales-desc', 'Bán chạy nhất'],
  ['sales-asc', 'Ít bán nhất'],
]
const PAGE_SIZE = 6
const DEFAULT_CATALOG_FIRST_PAGE_IDS = ['47', '50', '43', '35', '42', '41']
const FEATURED_CAKE_IDS = ['47', '50', '39', '38', '45', '23', '35', '37']
const SEARCH_SUGGESTED_CAKE_IDS = ['20', '25', '26', '31', '33', '34', '36']
const BANNER_IMAGES = [
  '/banners/banner-cupcakes.png',
  '/banners/banner-roll-cakes.png',
  '/banners/banner-strawberry-cupcakes.png',
]

const loadProductReviews = (cakeId, signal) => apiRequest('/cakes/' + encodeURIComponent(cakeId) + '/reviews', { signal })

async function apiRequest(path, { token, adminKey, ...options } = {}) {
  const headers = new Headers(options.headers || {})
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  if (adminKey) {
    headers.set('X-Admin-Key', adminKey)
  }

  const response = await fetch(`${API_URL}${path}`, { ...options, headers })
  if (!response.ok) {
    const data = await response.json().catch(() => null)
    throw Object.assign(
      new Error(data?.error || `Máy chủ trả về lỗi ${response.status}.`),
      { status: response.status }
    )
  }
  return response.json()
}

function cartLineKey(item) {
  return JSON.stringify([String(item.id), item.note || ''])
}

async function loadReorderCatalog(signal) {
  const catalog = await apiRequest('/cakes', { signal, cache: 'no-store' })
  if (!Array.isArray(catalog)) throw new Error('Danh mục bánh không hợp lệ.')
  return catalog.filter(cake => !isRetiredCake(cake.id))
}

function mergeCartLine(cart, product) {
  const key = cartLineKey(product)
  const existing = cart.find(item => cartLineKey(item) === key)
  return existing
    ? cart.map(item => item === existing ? { ...item, quantity: item.quantity + product.quantity } : item)
    : [...cart, product]
}

const descriptionFlavors = /(?<![\p{L}\p{M}\p{N}])(?:dâu tươi và vụn dâu|chocolate(?: đậm vị| chip)?|trà xanh|dâu tây|dâu tươi|kem tươi|kem trứng|vani(?:lla)?|phô mai|caramel|trái cây|cacao|matcha|ganache|nho xanh|cà phê|thạch xoài|cherry|chanh xanh|bơ)(?![\p{L}\p{M}\p{N}])/giu
const descriptionType = /^\s*(?:bánh\s+(?:quy|kem|su|mousse|chocolate|bông lan|donut|nướng|ngọt)(?:\s+(?:trà xanh|chocolate|cỡ nhỏ))?|croissant|canelé|pudding|mousse|donut)(?![\p{L}\p{M}\p{N}])/iu

function renderCakeDescription(description) {
  if (typeof description !== 'string') return description
  const type = description.match(descriptionType)?.[0]
  const emphasized = type ? [<span key={0} className="cake-description-type">{type}</span>] : []
  let end = type?.length ?? 0
  let remaining = type ? 1 : 2

  for (const match of description.matchAll(descriptionFlavors)) {
    if (match.index < end) continue
    emphasized.push(
      description.slice(end, match.index),
      <span key={match.index} className="cake-description-flavor">{match[0]}</span>,
    )
    end = match.index + match[0].length
    remaining -= 1
    if (remaining === 0) break
  }

  return <>{emphasized}{description.slice(end)}</>
}

function formatPrice(price) {
  return `${Number(price).toLocaleString('vi-VN')} đ`
}

function normalizeSearchText(value) {
  return String(value || '')
    .toLocaleLowerCase('vi-VN')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim()
    .replace(/\s+/g, ' ')
}

function cakeMatchesSearch(cake, terms) {
  if (!terms.length) return true
  const text = normalizeSearchText([
    cake.name, cake.category, cake.description, cake.detailDescription,
    ...(Array.isArray(cake.ingredients) ? cake.ingredients : []),
  ].join(' '))
  return terms.every(term => text.includes(term))
}

function readSavedCart(key) {
  try {
    const savedCart = JSON.parse(
      window.localStorage.getItem(key) || '[]'
    )
    return Array.isArray(savedCart)
      ? savedCart.filter(item => !isRetiredCake(item.id))
      : []
  } catch (error) {
    console.error('Không đọc được giỏ hàng đã lưu:', error)
    return []
  }
}

function readSavedFavorites(key) {
  try {
    const savedFavorites = JSON.parse(
      window.localStorage.getItem(key) || '[]'
    )
    return Array.isArray(savedFavorites)
      ? savedFavorites.map(String).filter(id => !isRetiredCake(id))
      : []
  } catch (error) {
    console.error('Không đọc được danh sách bánh yêu thích đã lưu:', error)
    return []
  }
}

function useScopedCollection(baseKey, scope, readSaved) {
  // The unsuffixed legacy keys have no owner. Leave them intact and unused.
  const key = scope ? `${baseKey}:${scope}` : null
  const saved = useMemo(() => key ? readSaved(key) : [], [key, readSaved])
  const [changes, setChanges] = useState(() => new Map())
  const persisted = useRef(changes)

  useEffect(() => {
    for (const [storageKey, value] of changes) {
      if (persisted.current.get(storageKey) === value) continue
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(value))
      } catch (error) {
        console.error('Không lưu được dữ liệu cửa hàng:', error)
      }
    }
    persisted.current = changes
  }, [changes])

  function update(next) {
    if (!key) return
    // Retain the originating key even if an async action finishes after logout.
    setChanges(current => {
      const value = current.get(key) ?? saved
      const updated = typeof next === 'function' ? next(value) : next
      return updated === value ? current : new Map(current).set(key, updated)
    })
  }

  return [changes.get(key) ?? saved, update]
}

function readSessionToken(key = SESSION_STORAGE_KEY) {
  try {
    return window.localStorage.getItem(key) || ''
  } catch (error) {
    console.error('Không đọc được phiên đăng nhập máy chủ:', error)
    return ''
  }
}

function writeSessionToken(key, token) {
  try {
    if (token) window.localStorage.setItem(key, token)
    else window.localStorage.removeItem(key)
  } catch (error) {
    console.error('Không cập nhật được phiên đăng nhập trong trình duyệt:', error)
  }
}

function FavoriteToast({ notice }) {
  return (
    <div className="favorite-toast-region" role="status" aria-atomic="true">
      {notice && (
        <div className="toast favorite-toast" data-saved={notice.saved}>
          <span className="favorite-toast-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d={favoriteHeartPath} /></svg>
          </span>
          <div>
            <strong>{notice.saved ? 'Đã thêm vào yêu thích' : 'Đã bỏ khỏi yêu thích'}</strong>
            <p>{notice.cakeName}</p>
          </div>
        </div>
      )}
    </div>
  )
}

function PasswordVisibilityIcon({ visible }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {visible ? (
        <>
          <path d="M3 3l18 18M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a15.9 15.9 0 0 1-2.5 3.3M6.2 6.7C3.5 8.6 2 12 2 12s3.6 7 10 7a9.8 9.8 0 0 0 4.1-.9" />
          <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
        </>
      ) : (
        <>
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  )
}

function AdminShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 2.5c2.5 1 5.2 2.2 7.6 3.6v5.6c0 4.5-2.9 7.7-7.6 9.8-4.7-2.1-7.6-5.3-7.6-9.8V6.1c2.4-1.4 5.1-2.6 7.6-3.6Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  )
}

function AccountPasswordField({ name, label, autoComplete, placeholder, visible, onToggle, visibilityLabel }) {
  const id = `account-${name}`

  return (
    <div className="account-password-field">
      <label htmlFor={id}>{label}</label>
      <div className="account-password-control">
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          minLength="8"
          required
          placeholder={placeholder}
        />
        <button
          className="account-password-toggle"
          type="button"
          aria-controls={id}
          aria-label={visibilityLabel}
          title={visibilityLabel}
          onClick={onToggle}
        >
          <PasswordVisibilityIcon visible={visible} />
        </button>
      </div>
    </div>
  )
}

function App() {
  const headerRef = useRef(null)
  const [activePage, setActivePage] = useState('catalog')
  const [activeBannerIndex, setActiveBannerIndex] = useState(0)
  const [sweetMatchOpen, setSweetMatchOpen] = useState(false)
  const sweetMatchButton = useRef(null)
  const [activeNavItem, setActiveNavItem] = useState('home')
  const [pendingScrollTarget, setPendingScrollTarget] = useState('')
  const [cakes, setCakes] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [catalogFilters, setCatalogFilters] = useState(defaultCatalogFilters)
  const { keyword, category, minimumPrice, maximumPrice, onlyInStock, onlyOnSale, sortOrder } = catalogFilters
  const [cakeSearchOpen, setCakeSearchOpen] = useState(false)
  const [shopDialog, setShopDialog] = useState('')
  const [customRequestTarget, setCustomRequestTarget] = useState('')
  const [lastPlacedOrder, setLastPlacedOrder] = useState(null)
  const [highlightedOrderId, setHighlightedOrderId] = useState('')
  const [shopNotice, setShopNotice] = useState('')
  const [shopFeatures, setShopFeatures] = useState({})
  const [reviewSummaries, setReviewSummaries] = useState({})
  const reviewsSupported = shopFeatures.reviews === true
  const [couponCode, setCouponCode] = useState('')
  const [couponInput, setCouponInput] = useState('')
  const [couponFeedback, setCouponFeedback] = useState('')
  const [resumeShopDialog, setResumeShopDialog] = useState('')
  const [customCakeDraft, setCustomCakeDraft] = useState({
    type: '', size: '', flavor: '', color: '#d57494', pickupDate: '', inscription: '', image: null,
  })
  const [categoryPanelOpen, setCategoryPanelOpen] = useState(() => !window.matchMedia('(max-width: 760px)').matches)
  const [currentPage, setCurrentPage] = useState(1)
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  const [cartModalOpen, setCartModalOpen] = useState(false)
  const [orderPreviewOpen, setOrderPreviewOpen] = useState(false)
  const [orderSubmitting, setOrderSubmitting] = useState(false)
  const [orderPreviewError, setOrderPreviewError] = useState('')
  const [aboutModalOpen, setAboutModalOpen] = useState(false)
  const [salesCounts, setSalesCounts] = useState({})
  const [selectedCake, setSelectedCake] = useState(null)
  const [message, setMessage] = useState('')
  const favoriteNotice = message?.kind === 'favorite' ? message : null
  const [accountModalOpen, setAccountModalOpen] = useState(false)
  const [accountMode, setAccountMode] = useState('login')
  const [visibleAccountPasswords, setVisibleAccountPasswords] = useState({})
  const [sessionToken, setSessionToken] = useState(readSessionToken)
  const [notificationVersion, setNotificationVersion] = useState(0)
  const [reopenNotifications, setReopenNotifications] = useState(0)
  const loadCustomerOrder = useCallback((id, signal) =>
    apiRequest('/orders/mine/' + encodeURIComponent(id), { token: sessionToken, signal }), [sessionToken])
  const loadCustomerOrders = useCallback(async signal => {
    const [orders, capabilities] = await Promise.all([
      apiRequest('/orders/mine', { token: sessionToken, signal }),
      apiRequest('/orders/capabilities', { signal }).catch(() => ({})),
    ])
    if (!Array.isArray(orders)) throw new Error('Dữ liệu đơn hàng không hợp lệ.')
    return { orders: [...orders].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)), canCancel: Boolean(capabilities.customerCancellation) }
  }, [sessionToken])
  const [demoUser, setDemoUser] = useState(null)
  const customerStorageScope = !sessionToken ? 'guest' :
    demoUser?.id != null && demoUser.id !== '' ? `user:${demoUser.id}` : null
  const [cart, setCart] = useScopedCollection(CART_STORAGE_KEY, customerStorageScope, readSavedCart)
  const [favoriteCakeIds, setFavoriteCakeIds] = useScopedCollection(FAVORITES_STORAGE_KEY, customerStorageScope, readSavedFavorites)
  const [accountError, setAccountError] = useState('')
  const [accountLoading, setAccountLoading] = useState(false)
  const [adminModalOpen, setAdminModalOpen] = useState(false)
  const [adminInitialTarget, setAdminInitialTarget] = useState(null)
  const [adminKey, setAdminKey] = useState('')
  const [adminToken, setAdminToken] = useState(() => readSessionToken(ADMIN_SESSION_STORAGE_KEY))
  const [adminUser, setAdminUser] = useState(null)
  const [adminRestoreError, setAdminRestoreError] = useState('')
  const [legacyAdminKey, setLegacyAdminKey] = useState('')
  const accountName = adminUser?.name || (adminToken ? DEFAULT_ADMIN_NAME : demoUser?.name)
  const adminCredentials = adminToken ? { token: adminToken } : { adminKey: legacyAdminKey }
  const loadCustomRequests = useCallback(signal => apiRequest('/admin/custom-cake-requests', {
    token: adminToken, adminKey: legacyAdminKey, signal,
  }), [adminToken, legacyAdminKey])
  const loadMyCustomRequests = useCallback(signal => apiRequest('/custom-cake-requests', {
    token: sessionToken, signal,
  }), [sessionToken])

  const canViewCustomRequests = shopFeatures.customRequestWorkflow === true
  function showCustomRequests(id = '') {
    setCustomRequestTarget(id)
    setShopDialog('custom-requests')
  }
  const loadAdminReviews = useCallback(signal => apiRequest('/admin/reviews', {
    token: adminToken, adminKey: legacyAdminKey, signal,
  }), [adminToken, legacyAdminKey])
  const requestCampaigns = useCallback((path, options) => apiRequest(path, {
    ...options, token: adminToken,
  }), [adminToken])
  const notificationRole = adminUser ? 'admin' : adminToken ? 'restoring' :
    demoUser && sessionToken ? 'customer' : sessionToken ? 'restoring' : 'guest'
  const [showAdminKey, setShowAdminKey] = useState(false)
  const [adminOrders, setAdminOrders] = useState([])
  const [orderWorkflow, setOrderWorkflow] = useState(null)
  const [adminError, setAdminError] = useState('')
  const [adminLoading, setAdminLoading] = useState(false)
  const adminRequest = useRef(null)
  const adminSessionVersion = useRef(0)
  const pendingAdminRevocations = useRef(new Set())

  useLayoutEffect(() => {
    const header = headerRef.current
    const page = document.documentElement
    function updateHeaderHeight() {
      page.style.setProperty('--site-header-height', header.getBoundingClientRect().height + 'px')
    }
    updateHeaderHeight()
    const observer = new ResizeObserver(updateHeaderHeight)
    observer.observe(header, { box: 'border-box' })
    return () => {
      observer.disconnect()
      page.style.removeProperty('--site-header-height')
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    apiRequest('/shop/features', { signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setShopFeatures(result) })
      .catch(error => { if (!controller.signal.aborted && error.status !== 404) console.error('Không tải được cấu hình cửa hàng:', error) })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!reviewsSupported) return
    const controller = new AbortController()
    apiRequest('/reviews/summary', { signal: controller.signal })
      .then(summaries => { if (!controller.signal.aborted) setReviewSummaries(current => ({ ...summaries, ...current })) })
      .catch(error => { if (!controller.signal.aborted) console.error('Không tải được điểm đánh giá:', error) })
    return () => controller.abort()
  }, [reviewsSupported])

  useEffect(() => {
    if (!adminUser) return
    const controller = new AbortController()
    const version = adminSessionVersion.current
    const isCurrent = () => !controller.signal.aborted && version === adminSessionVersion.current
    apiRequest('/orders/capabilities', { signal: controller.signal })
      .then(result => { if (isCurrent()) setOrderWorkflow(Boolean(result.orderWorkflow)) })
      .catch(() => { if (isCurrent()) setOrderWorkflow(false) })
    return () => controller.abort()
  }, [adminUser])

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setActiveBannerIndex(
        (currentIndex) => (currentIndex + 1) % BANNER_IMAGES.length
      )
    }, 5000)

    return () => window.clearInterval(intervalId)
  }, [])

  useEffect(() => {
    if (activePage !== 'catalog' || !pendingScrollTarget) {
      return undefined
    }

    const frameId = window.requestAnimationFrame(() => {
      if (pendingScrollTarget === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      } else {
        document.getElementById(pendingScrollTarget)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
      setPendingScrollTarget('')
    })

    return () => window.cancelAnimationFrame(frameId)
  }, [activePage, pendingScrollTarget])

  useEffect(() => {
    const controller = new AbortController()

    async function loadCakes() {
      setLoading(true)
      setLoadError('')

      try {
        const response = await fetch(`${API_URL}/cakes`, {
          signal: controller.signal,
        })
        if (!response.ok) {
          throw new Error(`Máy chủ trả về lỗi ${response.status}.`)
        }

        const data = await response.json()
        if (!Array.isArray(data)) {
          throw new Error('Dữ liệu bánh từ API không đúng định dạng.')
        }
        // Render may still serve the previous catalog until the backend is deployed.
        setCakes(data.filter(cake => !isRetiredCake(cake.id)))
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Không tải được danh sách bánh:', error)
          setLoadError(
            'Chưa kết nối được API cửa hàng tại cổng 3000. Hãy khởi động máy chủ rồi thử tải lại.'
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadCakes()
    return () => controller.abort()
  }, [reloadKey])

  useEffect(() => {
    if (!sessionToken) {
      return undefined
    }

    let active = true
    apiRequest('/auth/me', { token: sessionToken })
      .then(({ user }) => {
        if (active) {
          setDemoUser(user)
        }
      })
      .catch((error) => {
        if (active) {
          console.error('Không xác minh được phiên đăng nhập:', error)
          if (error.status === 401 || error.status === 403) {
            writeSessionToken(SESSION_STORAGE_KEY, '')
            setDemoUser(null)
            setSessionToken('')
          }
        }
      })

    return () => {
      active = false
    }
  }, [sessionToken])

  useEffect(() => {
    if (!adminToken || adminUser) return undefined

    const controller = new AbortController()
    const version = adminSessionVersion.current
    const isCurrent = () => !controller.signal.aborted && version === adminSessionVersion.current
    apiRequest('/admin/auth/me', { token: adminToken, signal: controller.signal })
      .then(({ user }) => {
        if (isCurrent()) setAdminUser(user)
      })
      .catch((error) => {
        if (!isCurrent()) return
        if (error.status === 401 || error.status === 403 || error.status === 404) {
          writeSessionToken(ADMIN_SESSION_STORAGE_KEY, '')
          setAdminToken('')
        } else {
          setAdminRestoreError('Chưa kết nối được để kiểm tra phiên quản trị.')
        }
      })

    return () => controller.abort()
  }, [adminToken, adminUser, accountModalOpen])

  useEffect(() => {
    let active = true
    refreshSalesCounts()
      .then((counts) => {
        if (active) {
          setSalesCounts(counts)
        }
      })
      .catch((error) => {
        console.error('Không tải được lượt bán từ máy chủ:', error)
      })

    return () => {
      active = false
    }
  }, [reloadKey])

  useEffect(() => {
    if (!message) {
      return undefined
    }
    const timeoutId = window.setTimeout(() => setMessage(''), 2800)
    return () => window.clearTimeout(timeoutId)
  }, [message])

  const categories = useMemo(
    () => [...new Set(cakes.map((cake) => cake.category).filter(Boolean))],
    [cakes]
  )
  const hasCatalogFilter = Boolean(keyword.trim() || category || minimumPrice || maximumPrice || onlyInStock || onlyOnSale || favoritesOnly)
  const filteredCakes = useMemo(() => {
    const searchTerms = normalizeSearchText(keyword).split(' ').filter(Boolean)
    const results = cakes.filter((cake) => {
      const price = Number(cake.price)

      return (
        cakeMatchesSearch(cake, searchTerms) &&
        (!category || cake.category === category) &&
        (minimumPrice === '' || price >= Number(minimumPrice)) &&
        (maximumPrice === '' || price <= Number(maximumPrice)) &&
        (!onlyInStock || Number(cake.stock) > 0) &&
        (!onlyOnSale || Object.hasOwn(saleRates, String(cake.id))) &&
        (!favoritesOnly || favoriteCakeIds.includes(String(cake.id)))
      )
    })

    if (sortOrder === 'price-asc') {
      return [...results].sort((a, b) => Number(a.price) - Number(b.price))
    }
    if (sortOrder === 'price-desc') {
      return [...results].sort((a, b) => Number(b.price) - Number(a.price))
    }
    if (sortOrder === 'newest') {
      return results.sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0))
    }
    if (sortOrder === 'sales-asc') {
      return [...results].sort(
        (a, b) =>
          (salesCounts[String(a.id)] || 0) - (salesCounts[String(b.id)] || 0)
      )
    }
    if (sortOrder === 'sales-desc') {
      return [...results].sort(
        (a, b) =>
          (salesCounts[String(b.id)] || 0) - (salesCounts[String(a.id)] || 0)
      )
    }
    if (sortOrder === 'featured' && !hasCatalogFilter) {
      DEFAULT_CATALOG_FIRST_PAGE_IDS.forEach((id, position) => {
        if (position >= results.length) return
        const currentPosition = results.findIndex(cake => String(cake.id) === id)
        if (currentPosition === -1 || currentPosition === position) return
        const displaced = results[position]
        results[position] = results[currentPosition]
        results[currentPosition] = displaced
      })
    }
    return results
  }, [
    cakes,
    category,
    favoriteCakeIds,
    favoritesOnly,
    hasCatalogFilter,
    keyword,
    maximumPrice,
    minimumPrice,
    onlyInStock,
    onlyOnSale,
    salesCounts,
    sortOrder,
  ])

  const totalPages = Math.max(1, Math.ceil(filteredCakes.length / PAGE_SIZE))
  const paginationPage = Math.min(currentPage, totalPages)
const visibleCakes = filteredCakes.slice(
  (paginationPage - 1) * PAGE_SIZE,
  paginationPage * PAGE_SIZE
)
  const findCatalogCake = id => cakes.find(cake => String(cake.id) === id)
  const featuredCakes = FEATURED_CAKE_IDS.map(findCatalogCake).filter(Boolean)
  const searchSuggestedCakes = SEARCH_SUGGESTED_CAKE_IDS.map(findCatalogCake).filter(Boolean)
  const bestSellingCakeIds = new Set(cakes
    .map(cake => String(cake.id))
    .filter(id => (salesCounts[id] || 0) > 0)
    .sort((a, b) => salesCounts[b] - salesCounts[a])
    .slice(0, 4))
  const newCakeIds = new Set(cakes
    .map(cake => String(cake.id))
    .filter(id => /^\d+$/.test(id))
    .sort((a, b) => Number(b) - Number(a))
    .slice(0, 4))
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0)
  const cartQuote = quoteOffers(cart, couponCode)
  const cartDiscount = shopFeatures.offers ? cartQuote.discount : 0
  const cartTotal = cartQuote.subtotal - cartDiscount
  const currentSelectedCake =
    cakes.find((cake) => String(cake.id) === String(selectedCake?.id)) ||
    selectedCake

  function openAccountModal() {
    setVisibleAccountPasswords({})
    setAccountError('')
    setResumeShopDialog('')
    setAdminRestoreError('')
    setAccountModalOpen(true)
  }

  async function submitCustomerReview(orderId, draft) {
    const result = await apiRequest('/orders/' + encodeURIComponent(orderId) + '/reviews', {
      token: sessionToken, method: 'POST', body: JSON.stringify(draft),
    })
    setReviewSummaries(current => ({ ...current, [result.cakeId]: result.summary }))
    return result
  }

  async function updateAdminReview(reviewId, action, data) {
    const result = await apiRequest('/admin/reviews/' + encodeURIComponent(reviewId) + '/' + action, {
      ...adminCredentials, method: 'POST', body: JSON.stringify(data),
    })
    setReviewSummaries(current => ({ ...current, [result.cakeId]: result.summary }))
    return result
  }

  function showCustomerOrders(orderId = '') {
    setLastPlacedOrder(null)
    setHighlightedOrderId(orderId)
    setShopDialog('history')
  }

  async function cancelCustomerOrder(orderId, reason) {
    const order = await apiRequest(`/orders/${encodeURIComponent(orderId)}/cancel`, {
      method: 'POST', token: sessionToken, body: JSON.stringify({ reason }),
    })
    setNotificationVersion(value => value + 1)
    return order
  }

  function reorderCustomerItems(products) {
    const byId = new Map(products.map(item => [String(item.id), item]))
    setCart(current => products.reduce(mergeCartLine, current.map(item => {
      const latest = byId.get(String(item.id))
      return latest ? { ...item, price: latest.price, stock: latest.stock } : item
    })))
    setShopDialog('')
    setCartModalOpen(true)
    setMessage('Đã thêm các món đã chọn vào giỏ theo giá hiện tại.')
  }

  function closeAccountModal() {
    setResumeShopDialog('')
    setAccountModalOpen(false)
  }

  function signInForShop(dialog) {
    setShopDialog('')
    setResumeShopDialog(dialog)
    changeAccountMode('login')
    setAccountModalOpen(true)
  }

  function changeAccountMode(mode) {
    setAccountMode(mode)
    setVisibleAccountPasswords({})
    setAccountError('')
  }

  function toggleAccountPassword(name) {
    setVisibleAccountPasswords(current => ({ ...current, [name]: !current[name] }))
  }

  function applyOfferCode(value) {
    if (!shopFeatures.offers) return
    const code = value.trim().toUpperCase()
    const quote = quoteOffers(cart, code)
    if (quote.couponError) {
      setCouponFeedback(quote.couponError)
      return
    }
    setCouponCode(code)
    setCouponInput(code)
    setCouponFeedback('')
  }

  function addComboToCart(products) {
    const canAdd = current => products.every(cake => getCartQuantity(current, cake.id) < getCakeLimit(cake))
    if (!canAdd(cart)) {
      setShopNotice('Không đủ bánh trong kho để thêm cả combo.')
      return false
    }
    setCart(current => canAdd(current)
      ? products.reduce((lines, cake) => mergeCartLine(lines, { ...cake, quantity: 1, note: '' }), current)
      : current)
    setMessage('Đã thêm combo vào giỏ hàng.')
    return true
  }

  function openShopDialog(dialog) {
    setShopNotice('')
    setShopDialog(dialog)
  }

  function renderShopMenuButtons() {
    return [['custom', 'Đặt bánh theo yêu cầu'], ['offers', 'Khuyến mãi']].map(([key, label]) => (
      <button key={key} type="button" aria-haspopup="dialog" onClick={() => openShopDialog(key)}>
        {label}
      </button>
    ))
  }

  function showCatalog(sectionId = 'home') {
    setActiveNavItem(sectionId === 'all-products-title' ? 'menu' : sectionId === 'featured' ? 'featured' : 'home')
    setPendingScrollTarget(sectionId)
    setActivePage('catalog')
  }

  function showAbout() {
    setActiveNavItem('about')
    setAboutModalOpen(true)
  }

  function closeAboutModal() {
    setAboutModalOpen(false)
    setActiveNavItem((current) => current === 'about' ? '' : current)
  }

  function closeOrderPreview() {
    setOrderPreviewError('')
    setOrderPreviewOpen(false)
    setActiveNavItem((current) =>
      current === 'order-preview' ? '' : current
    )
  }

  async function refreshSalesCounts(signal) {
    const metrics = await apiRequest('/catalog/metrics', { signal })
    if (!Array.isArray(metrics)) {
      throw new Error('Dữ liệu lượt bán từ máy chủ không đúng định dạng.')
    }
    return Object.fromEntries(
      metrics.map((item) => [
        String(item.cakeId),
        Number(item.salesCount) || 0,
      ])
    )
  }

  async function submitDemoOrder() {
    if (orderSubmitting) return
    if (!sessionToken || !demoUser) {
      closeOrderPreview()
      signInForShop('checkout')
      setAccountError('Vui lòng đăng nhập để đặt hàng.')
      return
    }

    setOrderSubmitting(true)
    setOrderPreviewError('')
    try {
      if (cartDiscount > 0) {
        try {
          const capabilities = await apiRequest('/shop/features')
          if (!capabilities.offers) throw new Error()
        } catch {
          setOrderPreviewError('Chưa thể xác nhận ưu đãi. Giỏ hàng vẫn được giữ để bạn thử lại.')
          return
        }
      }
      if (cart.some(item => item.note)) {
        try {
          const capabilities = await apiRequest('/orders/capabilities')
          if (!capabilities.itemNotes) throw new Error()
        } catch {
          setOrderPreviewError('Máy chủ chưa thể nhận ghi chú. Ghi chú vẫn được giữ trong giỏ. Bạn có thể thử lại hoặc quay về giỏ để xóa ghi chú trước khi tạo đơn.')
          return
        }
      }
      const order = await apiRequest('/orders', {
        method: 'POST',
        token: sessionToken,
        body: JSON.stringify({
          ...(shopFeatures.offers && couponCode ? { couponCode } : {}),
          items: cart.map((item) => ({
            cakeId: item.id,
            quantity: item.quantity,
            ...(item.note ? { note: item.note } : {}),
          })),
        }),
      })
      setCart([])
      setCouponCode('')
      setCouponInput('')
      setCouponFeedback('')
      closeOrderPreview()
      setLastPlacedOrder(order)
      setNotificationVersion(value => value + 1)
      setShopDialog('order-success')
    } catch (error) {
      console.error('Không tạo được đơn demo:', error)
      setOrderPreviewError(error.message)
    } finally {
      setOrderSubmitting(false)
    }
  }
  function openAdminModal(target) {
    setAdminInitialTarget(target?.section ? target : null)
    setResumeShopDialog('')
    setAccountModalOpen(false)
    setAdminModalOpen(true)
    setAdminError('')
    if (adminUser) loadAdminOrders()
  }

  function closeAdminModal() {
    if (adminLoading) return
    dismissAdminModal()
  }

  function dismissAdminModal() {
    setAdminModalOpen(false)
    setShowAdminKey(false)
    setAdminKey('')
  }

  function startAdminRequest() {
    if (adminRequest.current) return null
    const controller = new AbortController()
    adminRequest.current = controller
    setAdminLoading(true)
    setAdminError('')
    return controller
  }

  function finishAdminRequest(controller) {
    if (adminRequest.current !== controller) return
    adminRequest.current = null
    setAdminLoading(false)
  }

  function clearAdminSession() {
    adminSessionVersion.current += 1
    adminRequest.current?.abort()
    adminRequest.current = null
    setAdminLoading(false)
    writeSessionToken(ADMIN_SESSION_STORAGE_KEY, '')
    setAdminToken('')
    setAdminUser(null)
    setLegacyAdminKey('')
    setAdminOrders([])
    setOrderWorkflow(null)
    setAdminRestoreError('')
  }

  async function signOutAdmin() {
    const token = adminToken
    clearAdminSession()
    dismissAdminModal()
    setAdminInitialTarget(null)
    setAccountModalOpen(false)
    setAdminError('')
    const pending = pendingAdminRevocations.current
    if (token && !pending.has(token)) {
      pending.add(token)
      try {
        await apiRequest('/admin/auth/logout', { method: 'POST', token })
      } catch (error) {
        console.error('Không thể thu hồi phiên quản trị trên máy chủ:', error)
      } finally {
        pending.delete(token)
      }
    }
  }

  async function signInAdmin(event) {
    event.preventDefault()
    const controller = startAdminRequest()
    if (!controller) return
    const { signal } = controller

    try {
      let session
      try {
        session = await apiRequest('/admin/auth/login', { method: 'POST', adminKey, signal })
      } catch (error) {
        if (signal.aborted || error.status !== 404) throw error
        const orders = await apiRequest('/admin/orders', { adminKey, signal })
        if (signal.aborted) return
        setLegacyAdminKey(adminKey)
        setAdminUser({ name: DEFAULT_ADMIN_NAME })
        setAdminOrders(orders)
        return
      }

      if (signal.aborted) return
      const { token, user } = session
      writeSessionToken(ADMIN_SESSION_STORAGE_KEY, token)
      setAdminToken(token)
      setAdminUser(user)
      const orders = await apiRequest('/admin/orders', { token, signal })
      if (!signal.aborted) setAdminOrders(orders)
    } catch (error) {
      if (!signal.aborted) setAdminError(error.message)
    } finally {
      if (!signal.aborted) {
        setAdminKey('')
        setShowAdminKey(false)
      }
      finishAdminRequest(controller)
    }
  }

  async function loadAdminOrders() {
    const controller = startAdminRequest()
    if (!controller) return
    const { signal } = controller

    try {
      const orders = await apiRequest('/admin/orders', { ...adminCredentials, signal })
      if (!signal.aborted) setAdminOrders(orders)
    } catch (error) {
      if (signal.aborted) return
      if (error.status === 401 || error.status === 403) clearAdminSession()
      setAdminError(error.message)
    } finally {
      finishAdminRequest(controller)
    }
  }

  async function updateAdminOrder(orderId, status) {
    const controller = startAdminRequest()
    if (!controller) return
    const { signal } = controller
    try {
      const updatedOrder = await apiRequest(
        `/admin/orders/${encodeURIComponent(orderId)}/${orderWorkflow ? 'status' : 'complete'}`,
        { method: 'POST', ...adminCredentials, signal, ...(orderWorkflow ? { body: JSON.stringify({ status }) } : {}) }
      )
      if (signal.aborted) return
      setAdminOrders((orders) =>
        orders.map((order) => (order.id === updatedOrder.id ? updatedOrder : order))
      )
      setNotificationVersion(value => value + 1)
      if (updatedOrder.status === 'completed') {
        try {
          const counts = await refreshSalesCounts(signal)
          if (!signal.aborted) setSalesCounts(counts)
        } catch (error) {
          if (!signal.aborted) console.error('Không tải lại được lượt bán sau khi hoàn tất đơn:', error)
        }
      }
    } catch (error) {
      if (signal.aborted) return
      console.error('Không cập nhật được trạng thái đơn hàng:', error)
      if (error.status === 401 || error.status === 403) {
        clearAdminSession()
        setAdminError(error.message)
        return
      }
      if (error.status === 409) {
        try {
          const orders = await apiRequest('/admin/orders', { ...adminCredentials, signal })
          if (!signal.aborted) setAdminOrders(orders)
        } catch {
          // The existing refresh action remains available.
        }
      }
      if (!signal.aborted) setAdminError(error.message)
    } finally {
      finishAdminRequest(controller)
    }
  }

  function toggleFavorite(cake) {
    const cakeId = String(cake.id)
    const isFavorite = favoriteCakeIds.includes(cakeId)
    setFavoriteCakeIds((currentIds) =>
      isFavorite
        ? currentIds.filter((id) => id !== cakeId)
        : [...currentIds, cakeId]
    )
    setMessage({ kind: 'favorite', cakeName: cake.name, saved: !isFavorite })
  }

  function renderFavoriteButton(cake, isDuplicate = false) {
    const isFavorite = favoriteCakeIds.includes(String(cake.id))
    return (
      <button
        className={`cake-favorite-button${isFavorite ? ' is-favorite' : ''}`}
        type="button"
        onClick={() => toggleFavorite(cake)}
        aria-label={
          isFavorite
            ? `Bỏ ${cake.name} khỏi danh sách yêu thích`
            : `Thêm ${cake.name} vào danh sách yêu thích`
        }
        aria-pressed={isFavorite}
        title={isFavorite ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}
        tabIndex={isDuplicate ? -1 : undefined}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d={favoriteHeartPath} />
        </svg>
      </button>
    )
  }

  function renderCakeCard(cake, index, isDuplicate = false) {
    const cakeId = String(cake.id)
    const stock = Number(cake.stock)
    const inStock = Number.isInteger(stock) && stock > 0
    const isBestSeller = bestSellingCakeIds.has(cakeId)
    const isNew = newCakeIds.has(cakeId)
    const tabIndex = isDuplicate ? -1 : undefined

    return (
      <article
        className="cake-card"
        key={`${isDuplicate ? 'duplicate-' : ''}${cake.id}`}
        aria-hidden={isDuplicate || undefined}
      >
        <div className={`cake-visual cake-visual-${index % 4}`}>
          <button
            className="cake-photo-action"
            type="button"
            tabIndex={tabIndex}
            aria-label={`Xem chi tiết ${cake.name}`}
            onClick={() => setSelectedCake(cake)}
          >
            {cake.imageUrl ? (
              <img className="cake-photo" src={cake.imageUrl} alt="" loading="lazy" decoding="async" />
            ) : (
              <span className="cake-emoji" aria-hidden="true">{cake.icon || '🍰'}</span>
            )}
          </button>
          {(isBestSeller || isNew) && (
            <div className="cake-badges">
              {isBestSeller && <span className="cake-badge cake-badge-best">Bán chạy</span>}
              {isNew && <span className="cake-badge cake-badge-new">Sản phẩm mới</span>}
            </div>
          )}
          {renderFavoriteButton(cake, isDuplicate)}
        </div>

        <div className="cake-info">
          <div className="cake-meta">
            <span className="cake-category">{cake.category || 'Bánh nhà làm'}</span>
            <span className={`cake-stock${inStock ? '' : ' out-of-stock'}`}>
              {inStock ? `Còn ${stock} chiếc` : 'Hết hàng'}
            </span>
          </div>
          <h3>{cake.name}</h3>
          <ReviewRating summary={reviewSummaries[String(cake.id)]} />
          <p>{renderCakeDescription(cake.description)}</p>
          <div className="cake-buy-row">
            <strong className="cake-price">{formatPrice(cake.price)}</strong>
            <div className="cake-actions-row">
              <button
                className="cake-details-button"
                type="button"
                onClick={() => setSelectedCake(cake)}
                tabIndex={tabIndex}
                aria-label={`Xem chi tiết ${cake.name}`}
              >
                Xem chi tiết
              </button>
              <button
                className="add-button"
                type="button"
                onClick={() => addToCart(cake)}
                disabled={!inStock}
                tabIndex={tabIndex}
                aria-label={inStock ? `Thêm ${cake.name} vào giỏ hàng` : `${cake.name} hết hàng`}
                title={inStock ? 'Thêm vào giỏ hàng' : 'Hết hàng'}
              >
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M3 4h2l2.2 11.1a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 2-1.6L21 8H6" />
                  <path d="M9 20h.01M18 20h.01" />
                  <path d="M12 7v6m-3-3h6" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </article>
    )
  }

  function addToCart(cake, quantity = 1, rawNote = '') {
    const limit = getCakeLimit(cake)
    if (!Number.isInteger(quantity) || quantity < 1 || getCartQuantity(cart, cake.id) + quantity > limit) {
      setMessage(limit > 0
        ? `Bạn có thể đặt tối đa ${limit} chiếc ${cake.name}.`
        : `${cake.name} hiện đã hết hàng.`)
      return false
    }

    const note = rawNote.trim().slice(0, 200)
    const product = { ...cake, quantity, note }
    setCart(current => getCartQuantity(current, cake.id) + quantity > limit ? current : mergeCartLine(current, product))
    setMessage(`${cake.name} đã được thêm vào giỏ hàng.`)
    return true
  }

  function changeQuantity(item, amount) {
    const cake = cakes.find(cake => String(cake.id) === String(item.id)) || item
    const limit = getCakeLimit(cake)
    if (amount > 0 && getCartQuantity(cart, item.id) + amount > limit) {
      setMessage(`Bạn có thể đặt tối đa ${limit} chiếc ${cake.name}.`)
      return
    }

    const key = cartLineKey(item)
    setCart(current => {
      if (amount > 0 && getCartQuantity(current, item.id) + amount > limit) return current
      return current.map(line => cartLineKey(line) === key ? { ...line, quantity: line.quantity + amount } : line)
        .filter(line => line.quantity > 0)
    })
  }

  function removeFromCart(item) {
    const key = cartLineKey(item)
    setCart(current => current.filter(line => cartLineKey(line) !== key))
  }

  function clearCartNote(item) {
    const key = cartLineKey(item)
    const withoutNote = cartLineKey({ ...item, note: '' })
    setCart(current => {
      const noted = current.find(line => cartLineKey(line) === key)
      if (!noted) return current
      const plain = current.find(line => cartLineKey(line) === withoutNote)
      if (!plain) return current.map(line => line === noted ? { ...line, note: '' } : line)
      return current.filter(line => line !== noted)
        .map(line => line === plain ? { ...line, quantity: line.quantity + noted.quantity } : line)
    })
  }

  function applyCakeSearch(query) {
    resetFilters()
    setCatalogFilters({ ...defaultCatalogFilters, keyword: query })
    setCakeSearchOpen(false)
    scrollToCatalogResults()
  }

  function scrollToCatalogResults() {
    window.requestAnimationFrame(() => {
      const title = document.getElementById('all-products-title')
      title?.focus({ preventScroll: true })
      title?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  function resetFilters() {
    setCatalogFilters({ ...defaultCatalogFilters })
    setFavoritesOnly(false)
    setCurrentPage(1)
  }

  function applySidebarFilters(filters) {
    setCatalogFilters(filters)
    setCurrentPage(1)
    if (window.matchMedia('(max-width: 760px)').matches) setCategoryPanelOpen(false)
    scrollToCatalogResults()
  }

  async function submitAccountForm(event) {
    event.preventDefault()
    setAccountLoading(true)
    setAccountError('')

    const form = event.currentTarget
    const formData = new FormData(form)
    const name = String(formData.get('name') || '').trim()
    const email = String(formData.get('email') || '').trim().toLowerCase()
    const password = String(formData.get('password') || '')
    const confirmPassword = String(formData.get('confirmPassword') || '')

    try {
      if (accountMode === 'register') {
        if (password !== confirmPassword) {
          setAccountError('Mật khẩu xác nhận chưa khớp.')
          return
        }
      }

      const { token, user } = await apiRequest(
        accountMode === 'register' ? '/auth/register' : '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ name, email, password }),
        }
      )
      writeSessionToken(SESSION_STORAGE_KEY, token)
      setDemoUser(user)
      setSessionToken(token)
      setAccountError('')
      setAccountModalOpen(false)
      if (resumeShopDialog === 'checkout') {
        setOrderPreviewOpen(true)
      } else if (resumeShopDialog) {
        setShopDialog(resumeShopDialog)
      }
      setResumeShopDialog('')
      form.reset()
    } catch (error) {
      console.error('Không xử lý được tài khoản trên máy chủ:', error)
      setAccountError(error.message)
    } finally {
      setAccountLoading(false)
    }
  }

  async function signOutDemoUser() {
    const token = sessionToken
    writeSessionToken(SESSION_STORAGE_KEY, '')
    setDemoUser(null)
    setSessionToken('')
    setHighlightedOrderId('')
    setAccountError('')
    setAccountMode('login')
    setAccountModalOpen(false)

    if (token) {
      try {
        await apiRequest('/auth/logout', { method: 'POST', token })
      } catch (error) {
        console.error('Không thể thu hồi phiên khách hàng trên máy chủ:', error)
      }
    }
  }

  return (
    <div className="website">
      <header className="site-header" ref={headerRef}>
        <AnnouncementBar />
        <div className="header-inner">
          <a
            className="brand"
            href="#home"
            aria-label="Góc Ngọt Bakery"
            onClick={(event) => {
              event.preventDefault()
              showCatalog('home')
            }}
          >
            <img className="brand-mark" src="/logo-cake.svg" alt="" aria-hidden="true" />
            <span className="brand-name">Góc Ngọt <strong>Bakery</strong></span>
          </a>
          <nav className="main-nav" aria-label="Điều hướng chính">
            <button
              className={activeNavItem === 'home' ? 'is-active' : ''}
              type="button"
              aria-current={activeNavItem === 'home' ? 'page' : undefined}
              onClick={() => showCatalog('home')}
            >
              Trang chủ
            </button>
            <button
              className={activeNavItem === 'menu' ? 'is-active' : ''}
              type="button"
              aria-current={activeNavItem === 'menu' ? 'page' : undefined}
              onClick={() => showCatalog('all-products-title')}
            >
              Thực đơn
            </button>
            <button
              className={activeNavItem === 'about' ? 'is-active' : ''}
              type="button"
              aria-haspopup="dialog"
              onClick={showAbout}
            >
              Giới thiệu
            </button>
            <button
              className={shopDialog === 'lookup' ? 'is-active' : ''}
              type="button"
              aria-haspopup="dialog"
              onClick={() => { setHighlightedOrderId(''); setShopDialog('lookup') }}
            >
              Tra cứu đơn
            </button>
            {renderShopMenuButtons()}
          </nav>
          <div className="header-actions">
            <button
              className="header-search"
              type="button"
              aria-label="Tìm kiếm bánh ngọt"
              aria-haspopup="dialog"
              onClick={() => setCakeSearchOpen(true)}
            >
              <span className="cake-search-icon" aria-hidden="true" />
            </button>
            <NotificationCenter
              key={`${notificationRole}:${notificationRole === 'admin' ? adminToken : notificationRole === 'customer' ? sessionToken : ''}`}
              role={notificationRole}
              restoreError={adminRestoreError}
              token={notificationRole === 'admin' ? adminToken : notificationRole === 'customer' ? sessionToken : ''}
              refreshVersion={notificationVersion}
              reopenVersion={reopenNotifications}
              request={apiRequest}
              onAdminSelect={target => {
                if (target.section === 'offers') openShopDialog('offers')
                else openAdminModal(target)
              }}
              onSignIn={() => { setAccountMode('login'); openAccountModal() }}
              onOrder={orderId => { setHighlightedOrderId(orderId); setShopDialog('order-detail') }}
              onCustomRequest={showCustomRequests}
              onOffers={() => openShopDialog('offers')}
            />
            <button
              className="header-cart"
              type="button"
              onClick={() => setCartModalOpen(true)}
              aria-label={`Xem giỏ hàng, ${cartCount} sản phẩm`}
            >
              <svg className="header-cart-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M3 4h2l2.2 11.1a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 2-1.6L21 8H6" />
                <path d="M9 20h.01M18 20h.01" />
              </svg>
              <span className="cart-count">{cartCount}</span>
            </button>
            {demoUser && !adminUser && !adminToken ? (
              <CustomerAccountMenu
                user={demoUser}
                onProfile={openAccountModal}
                onOrders={showCustomerOrders}
                onCustomRequests={canViewCustomRequests ? () => showCustomRequests() : undefined}
                onFavorites={() => {
                  resetFilters()
                  setFavoritesOnly(true)
                  showCatalog('all-products-title')
                }}
                onSignOut={signOutDemoUser}
              />
            ) : (
              <button
                className={`header-account${accountName ? ' is-signed-in' : ''}`}
                type="button"
                onClick={openAccountModal}
                aria-label={
                  accountName
                    ? `Tài khoản ${accountName}`
                    : 'Đăng nhập hoặc đăng ký'
                }
              >
                <span className="header-account-label">
                  {accountName || 'Đăng nhập'}
                </span>
                <span className="header-account-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="8" r="3.5" />
                    <path d="M5 20c.5-3.5 3.2-5.5 7-5.5s6.5 2 7 5.5" />
                  </svg>
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main>
        {activePage === 'catalog' && (
          <section className="products-section" id="home">
          <div className={`catalog-layout${categoryPanelOpen ? '' : ' is-sidebar-collapsed'}`}>
            <CatalogSidebar
              open={categoryPanelOpen}
              onToggle={() => setCategoryPanelOpen(open => !open)}
              filters={catalogFilters}
              onApply={applySidebarFilters}
              onReset={resetFilters}
              cakes={cakes}
              categories={categories}
              sortOptions={catalogSortOptions}
              offersEnabled={Boolean(shopFeatures.offers)}
              formatPrice={formatPrice}
            />

            <div className="catalog-main">
              <div className="section-heading" id="products">
                {BANNER_IMAGES.map((banner, index) => (
                  <img
                    key={banner}
                    className={`section-heading-art section-heading-art--wide${
                      index === activeBannerIndex ? ' is-active' : ''
                    }${index === 0 ? ' section-heading-art--cupcakes' : ''}`}
                    src={banner}
                    alt=""
                    aria-hidden="true"
                  />
                ))}
                <div className="section-heading-copy">
                  <div className="section-heading-typography">
                    <h2>Góc Ngọt <em>Bakery</em></h2>
                    <p className="section-heading-slogan"><span>Ngọt ngào</span> trong từng khoảnh khắc</p>
                  </div>
                  <div className="sweet-match-hero-actions">
                  <div className="section-heading-actions">
                    <button
                      className="button button-primary explore-button"
                      type="button"
                      onClick={() => {
                        resetFilters()
                        window.requestAnimationFrame(() => {
                          document.getElementById('all-products-title')?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'start',
                          })
                        })
                      }}
                    >
                      Khám phá thực đơn
                    </button>
                    <button
                      className="button button-outline order-cake-button"
                      type="button"
                      onClick={() => {
                        if (cart.length > 0) {
                          setCartModalOpen(true)
                        } else {
                          resetFilters()
                          showCatalog('featured')
                        }
                      }}
                    >
                      Đặt bánh ngay
                    </button>
                  </div>
                  <SweetMatchTrigger buttonRef={sweetMatchButton} onClick={() => setSweetMatchOpen(true)} />
                  </div>
                </div>
              </div>

              <div className="catalog-toolbar">
                <button className="search-box cake-search-trigger" id="search-cakes" type="button" aria-haspopup="dialog" onClick={() => setCakeSearchOpen(true)}>
                  <span className="cake-search-icon" aria-hidden="true" />
                  <span className="cake-search-trigger-text">{keyword || 'Tìm kiếm bánh ngọt...'}</span>
                </button>
                <label className="sort-select">
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M3 5h11M3 10h8m-8 5h5m10-11v15m-4-4 4 4 4-4" />
                  </svg>
                  <span className="sort-select-copy" aria-hidden="true">
                    <span>Sắp xếp theo</span>
                    <strong>{catalogSortOptions.find(([value]) => value === sortOrder)?.[1]}</strong>
                  </span>
                  <select
                    aria-label="Sắp xếp bánh"
                    value={sortOrder}
                    onChange={(event) => {
                      setCatalogFilters(current => ({ ...current, sortOrder: event.target.value }))
                      setCurrentPage(1)
                    }}
                  >
                    {catalogSortOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                  </select>
                </label>
                <button
                  className={`favorites-filter${favoritesOnly ? ' is-active' : ''}`}
                  type="button"
                  aria-pressed={favoritesOnly}
                  onClick={() => {
                    setFavoritesOnly((current) => !current)
                    setCurrentPage(1)
                  }}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d={favoriteHeartPath} />
                  </svg>
                  <span>Yêu thích</span>
                  <strong className="favorites-filter-count">{favoriteCakeIds.length}</strong>
                </button>
              </div>

              {!hasCatalogFilter && (
              <section className="featured-section" id="featured" aria-labelledby="featured-title">
                <div className="featured-heading">
                  <span className="eyebrow">ĐƯỢC YÊU THÍCH</span>
                  <h2 id="featured-title">Sản phẩm nổi bật</h2>
                  <p>Những chiếc bánh được tiệm gợi ý dành riêng cho bạn.</p>
                </div>
                {loading && (
                  <div className="state-message" role="status">
                    <span className="loading-dot" /> Đang tải sản phẩm nổi bật...
                  </div>
                )}
                {!loading && !loadError && featuredCakes.length > 0 && (
                  <div
                    className="featured-viewport"
                    role="region"
                    aria-label="Sản phẩm nổi bật tự động chạy từ phải sang trái"
                  >
                    <div className="featured-track">
                      <div className="featured-grid">
                        {featuredCakes.map((cake, index) =>
                          renderCakeCard(cake, index)
                        )}
                      </div>
                      <div className="featured-grid" aria-hidden="true">
                        {featuredCakes.map((cake, index) =>
                          renderCakeCard(cake, index, true)
                        )}
                      </div>
                    </div>
                  </div>
                )}
                {!loading && !loadError && featuredCakes.length === 0 && (
                  <div className="state-message">
                    Hiện chưa có sản phẩm nổi bật.
                  </div>
                )}
              </section>
              )}

              <div className="all-products-heading">
                <div>
                  <span className="eyebrow">KHÁM PHÁ THÊM</span>
                  <h2 id="all-products-title" tabIndex={-1}>
                    {favoritesOnly
                      ? 'Bánh bạn yêu thích'
                      : keyword.trim()
                        ? 'Kết quả tìm kiếm'
                        : 'Tất cả loại bánh'}
                  </h2>
                  <p>
                    {favoritesOnly
                      ? 'Danh sách được lưu trên trình duyệt này.'
                      : keyword.trim()
                        ? `Các loại bánh phù hợp với “${keyword.trim()}”.`
                        : 'Chọn chiếc bánh yêu thích từ danh sách đầy đủ của tiệm.'}
                  </p>
                </div>
                {!loading && !loadError && (
                  <span className="all-products-count" aria-live="polite">
                    {filteredCakes.length} sản phẩm
                  </span>
                )}
              </div>

              {loading && (
                <div className="state-message" role="status">
                  <span className="loading-dot" /> Đang lấy bánh mới từ tiệm...
                </div>
              )}
              {!loading && loadError && (
                <div className="state-message error-message" role="alert">
                  <p>{loadError}</p>
                  <button
                    className="button button-outline"
                    type="button"
                    onClick={() => setReloadKey((key) => key + 1)}
                  >
                    Thử tải lại
                  </button>
                </div>
              )}
              {!loading && !loadError && cakes.length === 0 && (
                <div className="state-message">
                  Tiệm đang chuẩn bị thêm bánh mới, bạn quay lại sau nhé!
                </div>
              )}
              {!loading && !loadError && cakes.length > 0 && filteredCakes.length === 0 && (
                <div className="state-message">
                  {favoritesOnly && favoriteCakeIds.length === 0
                    ? 'Bạn chưa có bánh yêu thích. Hãy nhấn biểu tượng trái tim trên sản phẩm nhé!'
                    : favoritesOnly
                      ? 'Không có bánh yêu thích nào phù hợp với bộ lọc hiện tại.'
                      : 'Chưa tìm thấy chiếc bánh phù hợp. Thử từ khóa khác nhé!'}
                </div>
              )}

              {!loading && !loadError && visibleCakes.length > 0 && (
                <div className="cake-grid">
                  {visibleCakes.map((cake, index) => renderCakeCard(cake, index))}
                </div>
              )}

              {!loading && !loadError && filteredCakes.length > PAGE_SIZE && (
                <nav className="pagination" aria-label="Phân trang sản phẩm">
                  {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                    (page) => (
                      <button
                        className={`page-button ${paginationPage === page ? 'is-active' : ''}`}
                        key={page}
                        type="button"
                        aria-label={`Trang ${page}`}
                        aria-current={paginationPage === page ? 'page' : undefined}
                        onClick={() => {
                          setCurrentPage(page)
                          document.getElementById('all-products-title')?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'start',
                          })
                        }}
                      >
                        {page}
                      </button>
                    )
                  )}
                  <button
                    className="page-button pagination-next"
                    type="button"
                    disabled={paginationPage === totalPages}
                    onClick={() => setCurrentPage((page) => page + 1)}
                    aria-label="Trang tiếp theo"
                  >
                    ›
                  </button>
                </nav>
              )}
            </div>
          </div>
          </section>
        )}
      </main>
      {sweetMatchOpen && <SweetMatch cakes={cakes} cart={cart} loading={loading} loadError={loadError}
        onRetry={() => setReloadKey(key => key + 1)} formatPrice={formatPrice} onAdd={addToCart}
        onSelect={cake => { setSweetMatchOpen(false); setSelectedCake(cake) }}
        onClose={() => { setSweetMatchOpen(false); window.requestAnimationFrame(() => sweetMatchButton.current?.focus()) }} />}

      <StoreFooter onHome={() => showCatalog('home')} />

      {aboutModalOpen && (
        <AboutDialog
          onClose={closeAboutModal}
          onExplore={() => {
            closeAboutModal()
            showCatalog('all-products-title')
          }}
          onSweetMatch={() => {
            closeAboutModal()
            setSweetMatchOpen(true)
          }}
        />
      )}

      {cartModalOpen && (
        <div
          className="modal-backdrop cart-backdrop"
          onClick={() => setCartModalOpen(false)}
        >
          <section
            className="modal-card cart-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close cart-close"
              type="button"
              onClick={() => setCartModalOpen(false)}
              aria-label="Đóng giỏ hàng"
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
            <div className="cart-drawer-heading">
              <h2 id="cart-modal-title">Giỏ hàng của bạn</h2>
              <span>{cartCount} sản phẩm</span>
            </div>
            {cart.length === 0 ? (
              <div className="empty-cart">
                <span aria-hidden="true">🧺</span>
                <p>Giỏ hàng đang trống. Chọn một món bánh bạn yêu thích nhé!</p>
                <button
                  className="button button-outline"
                  type="button"
                  onClick={() => setCartModalOpen(false)}
                >
                  Tiếp tục xem bánh
                </button>
              </div>
            ) : (
              <>
                <div className="cart-list cart-drawer-list">
                  {cart.map((item) => (
                    <article className="cart-item" key={cartLineKey(item)}>
                      {item.imageUrl ? (
                        <img className="cart-item-emoji" src={item.imageUrl} alt={item.name} />
                      ) : (
                        <span className="cart-item-emoji" aria-hidden="true">
                          {item.icon || '🍰'}
                        </span>
                      )}
                      <div className="cart-item-details">
                        <div className="cart-item-name">
                          <strong>{item.name}</strong>
                          <span>{formatPrice(item.price)}</span>
                        </div>
                        {item.note && (
                          <div className="cart-item-note">
                            <p><strong>Ghi chú:</strong> {item.note}</p>
                            <button type="button" onClick={() => clearCartNote(item)}>Xóa ghi chú</button>
                          </div>
                        )}
                        <div className="quantity-control" aria-label={`Số lượng ${item.name}`}>
                          <button
                            type="button"
                            onClick={() => changeQuantity(item, -1)}
                            aria-label={`Giảm ${item.name}`}
                          >
                            −
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => changeQuantity(item, 1)}
                            aria-label={`Tăng ${item.name}`}
                          >
                            ＋
                          </button>
                        </div>
                      </div>
                      <button
                        className="remove-button"
                        type="button"
                        onClick={() => removeFromCart(item)}
                        aria-label={`Xóa ${item.name}`}
                      >
                        ×
                      </button>
                    </article>
                  ))}
                </div>
                <div className="cart-summary">
                  <span>Tạm tính</span>
                  <strong>{formatPrice(cartTotal)}</strong>
                  {cartDiscount > 0 && <small>Tiết kiệm {formatPrice(cartDiscount)}</small>}
                  <small>Giỏ hàng dùng để xem trước sản phẩm và tổng tiền.</small>
                  <button
                    className="button button-outline cart-continue"
                    type="button"
                    onClick={() => setCartModalOpen(false)}
                  >
                    Tiếp tục xem bánh
                  </button>
                  <button
                    className="button button-primary cart-preview-button"
                    type="button"
                    onClick={() => {
                      setCartModalOpen(false)
                      setActiveNavItem('order-preview')
                      setOrderPreviewOpen(true)
                    }}
                  >
                    Xem trước đơn hàng
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {orderPreviewOpen && (
        <div
          className="modal-backdrop"
          onClick={() => { if (!orderSubmitting) closeOrderPreview() }}
        >
          <section
            className="modal-card order-preview-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-preview-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              type="button"
              onClick={closeOrderPreview}
              disabled={orderSubmitting}
              aria-label="Đóng xem trước đơn hàng"
            >
              ×
            </button>
            <span className="eyebrow">GÓC NGỌT BAKERY</span>
            <h2 id="order-preview-title">Xem trước đơn hàng</h2>
            <p className="order-preview-note">
              Kiểm tra lại các món bánh và số lượng trong giỏ của bạn.
            </p>
            {cart.length === 0 ? (
              <div className="order-preview-empty">
                <p>Giỏ hàng đang trống nên chưa có đơn hàng để xem trước.</p>
                <button
                  className="button button-outline order-preview-back"
                  type="button"
                  disabled={orderSubmitting}
                  onClick={() => {
                    closeOrderPreview()
                    setCartModalOpen(true)
                  }}
                >
                  Mở giỏ hàng
                </button>
              </div>
            ) : (
              <>
                <div className="order-preview-items">
                  {cart.map((item) => (
                    <article className="order-preview-item" key={cartLineKey(item)}>
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt="" />
                      ) : (
                        <span className="order-preview-item-icon" aria-hidden="true">
                          {item.icon || '🍰'}
                        </span>
                      )}
                      <div className="order-preview-item-details">
                        <strong>{item.name}</strong>
                        <span>
                          {item.quantity} chiếc × {formatPrice(item.price)}
                        </span>
                        {item.note && <p className="order-preview-item-note"><strong>Ghi chú:</strong> {item.note}</p>}
                      </div>
                      <strong className="order-preview-line-total">
                        {formatPrice(Number(item.price) * item.quantity)}
                      </strong>
                    </article>
                  ))}
                </div>
                {shopFeatures.offers && (
                  <div className="shop-coupon-form">
                    <label htmlFor="checkout-coupon">Mã giảm giá</label>
                    <div>
                      <input id="checkout-coupon" value={couponInput} maxLength={30}
                        onChange={event => { setCouponInput(event.target.value); setCouponFeedback('') }}
                        onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); applyOfferCode(couponInput) } }}
                        placeholder="Nhập mã ưu đãi" />
                      <button type="button" className="button button-outline" disabled={!couponInput.trim()} onClick={() => applyOfferCode(couponInput)}>Áp dụng</button>
                      {couponCode && <button className="button button-outline" type="button" onClick={() => applyOfferCode('')}>Bỏ mã</button>}
                    </div>
                    {couponFeedback && <p className="shop-coupon-feedback" role="alert">{couponFeedback}</p>}
                    {couponCode && !couponFeedback && <p className="shop-coupon-feedback" role="status">Mã đã chọn: {couponCode}</p>}
                  </div>
                )}
                <div className="order-preview-total">
                  <span>Tổng số bánh</span>
                  <strong>{cartCount} chiếc</strong>
                  {cartDiscount > 0 && (
                    <>
                      <span>Tạm tính trước ưu đãi</span><strong>{formatPrice(cartQuote.subtotal)}</strong>
                      <span>Giảm giá</span><strong>−{formatPrice(cartDiscount)}</strong>
                    </>
                  )}
                  <span>Tổng tiền tạm tính</span>
                  <strong>{formatPrice(cartTotal)}</strong>
                </div>
                <p className="order-preview-disclaimer">
                  Tạo đơn demo để lưu đơn trên máy chủ; không có thanh toán thật.
                </p>
                <button
                  className="button button-outline order-preview-back"
                  type="button"
                  onClick={() => {
                    closeOrderPreview()
                    setCartModalOpen(true)
                  }}
                >
                  Quay lại giỏ hàng để chỉnh sửa
                </button>
                {orderPreviewError && <p className="form-error" role="alert">{orderPreviewError}</p>}
                <button
                  className="button button-primary order-preview-create"
                  type="button"
                  onClick={submitDemoOrder}
                  disabled={orderSubmitting}
                >
                  {orderSubmitting ? 'Đang tạo đơn...' : 'Tạo đơn hàng'}
                </button>
              </>
            )}
          </section>
        </div>
      )}

      {accountModalOpen && (
        <div className="modal-backdrop" onClick={closeAccountModal}>
          <section
            className="modal-card account-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="account-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              type="button"
              onClick={closeAccountModal}
              aria-label="Đóng"
            >
              ×
            </button>
            {!resumeShopDialog && (adminUser || adminToken) ? (
              <>
                <span className="eyebrow">GÓC NGỌT BAKERY</span>
                <h2 id="account-modal-title">Tài khoản quản trị</h2>
                <p className="account-name">{adminUser?.name || DEFAULT_ADMIN_NAME}</p>
                <div className="admin-account-actions">
                  {adminUser ? (
                    <button className="button button-primary account-submit" type="button" onClick={openAdminModal}>
                      Quản lý cửa hàng
                    </button>
                  ) : (
                    <p className="account-email" role="status">{adminRestoreError || 'Đang kiểm tra phiên quản trị…'}</p>
                  )}
                  <button className="button button-outline account-submit" type="button" onClick={signOutAdmin}>
                    Đăng xuất
                  </button>
                </div>
              </>
            ) : demoUser ? (
              <>
                <span className="eyebrow">GÓC NGỌT BAKERY</span>
                <h2 id="account-modal-title">Tài khoản của bạn</h2>
                <p className="account-name">{demoUser.name}</p>
                <p className="account-email">{demoUser.email}</p>
                <button
                  className="button button-outline account-submit"
                  type="button"
                  onClick={signOutDemoUser}
                >
                  Đăng xuất
                </button>
                <button
                  className="button button-outline account-submit"
                  type="button"
                  onClick={openAdminModal}
                >
                 Đăng nhập quản trị viên
                </button>
              </>
            ) : (
              <>
                <span className="eyebrow">GÓC NGỌT BAKERY</span>
                <h2 id="account-modal-title">
                  {accountMode === 'login' ? 'Chào mừng bạn' : 'Tạo tài khoản'}
                </h2>
                <div className="account-mode-switch" role="tablist" aria-label="Chọn hình thức tài khoản">
                  <button
                    className={accountMode === 'login' ? 'is-active' : ''}
                    type="button"
                    role="tab"
                    aria-selected={accountMode === 'login'}
                    onClick={() => changeAccountMode('login')}
                  >
                    Đăng nhập
                  </button>
                  <button
                    className={accountMode === 'register' ? 'is-active' : ''}
                    type="button"
                    role="tab"
                    aria-selected={accountMode === 'register'}
                    onClick={() => changeAccountMode('register')}
                  >
                    Đăng ký
                  </button>
                </div>
                <form className="account-form" onSubmit={submitAccountForm}>
                  {accountMode === 'register' && (
                    <label>
                      Họ và tên
                      <input
                        name="name"
                        autoComplete="name"
                        maxLength="60"
                        required
                        placeholder="Tên của bạn"
                      />
                    </label>
                  )}
                  <label>
                    Email
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      maxLength="254"
                      required
                      placeholder="ban@example.com"
                    />
                  </label>
                  <AccountPasswordField
                    name="password"
                    label="Mật khẩu"
                    autoComplete={accountMode === 'login' ? 'current-password' : 'new-password'}
                    placeholder="Ít nhất 8 ký tự"
                    visible={visibleAccountPasswords.password}
                    visibilityLabel={visibleAccountPasswords.password ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    onToggle={() => toggleAccountPassword('password')}
                  />
                  {accountMode === 'register' && (
                    <AccountPasswordField
                      name="confirmPassword"
                      label="Nhập lại mật khẩu"
                      autoComplete="new-password"
                      placeholder="Nhập lại mật khẩu"
                      visible={visibleAccountPasswords.confirmPassword}
                      visibilityLabel={visibleAccountPasswords.confirmPassword ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'}
                      onToggle={() => toggleAccountPassword('confirmPassword')}
                    />
                  )}
                  {accountError && (
                    <p className="account-error" role="alert">{accountError}</p>
                  )}
                  <button
                    className="button button-primary account-submit"
                    type="submit"
                    disabled={accountLoading}
                  >
                    {accountLoading
                      ? 'Đang xử lý...'
                      : accountMode === 'login'
                        ? 'Đăng nhập'
                        : 'Tạo tài khoản'}
                  </button>
                </form>
              </>
            )}
            {!demoUser && !adminUser && !adminToken && (
              <button
                className="button button-outline account-submit admin-open-button"
                type="button"
                onClick={openAdminModal}
              >
                Đăng nhập quản trị viên
              </button>
            )}
          </section>
        </div>
      )}

      {adminModalOpen && (
        <div className="modal-backdrop" onClick={closeAdminModal}>
          <section
            className={adminUser ? "modal-card admin-orders-modal" : "modal-card admin-orders-modal admin-login-modal"}
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-orders-title"
            aria-describedby={adminUser ? undefined : "admin-login-description"}
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="modal-close"
              type="button"
              onClick={closeAdminModal}
              disabled={adminLoading}
              aria-label={adminUser ? "Đóng quản lý cửa hàng" : "Đóng đăng nhập quản trị"}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
            {!adminUser && (
              <>
                <header className="admin-login-heading">
                  <span className="admin-login-emblem"><AdminShieldIcon /></span>
                  <span className="eyebrow">GÓC NGỌT BAKERY • ADMIN</span>
                  <h2 id="admin-orders-title">Đăng nhập quản trị</h2>
                  <p id="admin-login-description">
                    Chào mừng trở lại! Vui lòng xác thực để truy cập hệ thống quản lý.
                  </p>
                </header>
                <form className="admin-key-form" onSubmit={signInAdmin}>
                  <label htmlFor="admin-key">Khóa bảo mật quản trị</label>
                  <div className="admin-key-control">
                    <svg className="admin-key-lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="5" y="10" width="14" height="11" rx="2" />
                      <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" />
                    </svg>
                    <input
                      id="admin-key"
                      type={showAdminKey ? 'text' : 'password'}
                      value={adminKey}
                      onChange={(event) => setAdminKey(event.target.value)}
                      placeholder="Nhập khóa quản trị"
                      autoComplete="off"
                      spellCheck={false}
                      autoCapitalize="none"
                      aria-describedby={adminError ? "admin-login-error" : undefined}
                      required
                    />
                    <button
                      type="button"
                      className="admin-key-toggle"
                      aria-controls="admin-key"
                      aria-label={showAdminKey ? "Ẩn khóa quản trị" : "Hiện khóa quản trị"}
                      onClick={() => setShowAdminKey(visible => !visible)}
                    >
                      <PasswordVisibilityIcon visible={showAdminKey} />
                    </button>
                  </div>
                  {adminError && <p id="admin-login-error" className="form-error" role="alert">{adminError}</p>}
                  <button className="button button-primary admin-login-submit" type="submit" disabled={adminLoading}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M13 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5M4 12h10m-4-4 4 4-4 4" />
                    </svg>
                    {adminLoading ? 'Đang xác thực…' : 'Đăng nhập hệ thống'}
                  </button>
                </form>
                <p className="admin-login-footer">
                  <AdminShieldIcon />
                  Khu vực dành riêng cho quản trị viên
                </p>
              </>
            )}
            {adminUser && (
              <AdminStore
                adminName={adminUser.name}
                closeStore={closeAdminModal}
                signOut={signOutAdmin}
                ordersError={adminError}
                initialTarget={adminInitialTarget}
                requestCampaigns={adminToken ? requestCampaigns : undefined}
                orders={adminOrders}
                cakes={cakes}
                catalogLoading={loading}
                catalogError={loadError}
                salesCounts={salesCounts}
                refreshCatalog={() => setReloadKey(key => key + 1)}
                busy={adminLoading}
                refreshOrders={loadAdminOrders}
                customRequestsEnabled={Boolean(shopFeatures.customCakeRequests)}
                loadCustomRequests={loadCustomRequests}
                reviewsSupported={reviewsSupported}
                loadReviews={loadAdminReviews}
                updateReview={updateAdminReview}
                orderWorkflow={orderWorkflow}
                updateOrder={updateAdminOrder}
                formatPrice={formatPrice}
                normalizeSearchText={normalizeSearchText}
              />
            )}
          </section>
        </div>
      )}

      {shopDialog === 'order-success' && lastPlacedOrder && (
        <OrderSuccessDialog order={lastPlacedOrder} formatPrice={formatPrice} onViewOrders={showCustomerOrders}
          onClose={() => {
            setLastPlacedOrder(null)
            setShopDialog('')
          }}
        />
      )}

      {['history', 'lookup', 'order-detail'].includes(shopDialog) && (
        <CustomerOrders
          key={`${sessionToken}:${shopDialog}:${highlightedOrderId}`}
          mode={shopDialog}
          signedIn={Boolean(sessionToken && demoUser)}
          loadOrders={loadCustomerOrders}
          loadOrder={loadCustomerOrder}
          loadCatalog={loadReorderCatalog}
          cart={cart}
          cancelOrder={cancelCustomerOrder}
          submitReview={submitCustomerReview}
          cakes={cakes}
          formatPrice={formatPrice}
          highlightedOrderId={highlightedOrderId}
          onViewHistory={showCustomerOrders}
          onExplore={() => { setShopDialog(''); showCatalog('all-products-title') }}
          onReorder={reorderCustomerItems}
          onSignIn={() => {
            if (sessionToken && demoUser) {
              writeSessionToken(SESSION_STORAGE_KEY, '')
              setSessionToken('')
              setDemoUser(null)
            }
            signInForShop(shopDialog)
          }}
          onClose={() => {
            setShopDialog('')
            if (shopDialog === 'order-detail' && sessionToken && demoUser) setReopenNotifications(value => value + 1)
          }}
        />
      )}

      {shopDialog === 'custom-requests' && sessionToken && demoUser && (
        <ShopDialog title="Bánh đặt riêng" className="customer-custom-requests" onClose={() => setShopDialog('')}>
          <div className="shop-dialog-body">
            <CustomRequestManagement key={customRequestTarget} targetId={customRequestTarget}
              loadRequests={loadMyCustomRequests} />
          </div>
        </ShopDialog>
      )}

      {shopDialog === 'custom' && (
        <CustomCakeDialog
          draft={customCakeDraft}
          setDraft={setCustomCakeDraft}
          supported={Boolean(shopFeatures.customCakeRequests)}
          signedIn={Boolean(sessionToken && demoUser)}
          onSignIn={() => signInForShop('custom')}
          onViewRequest={canViewCustomRequests ? showCustomRequests : undefined}
          onSubmit={draft => apiRequest('/custom-cake-requests', {
            method: 'POST', token: sessionToken, body: JSON.stringify(draft),
          })}
          onClose={() => setShopDialog('')}
        />
      )}

      {shopDialog === 'offers' && (
        <PromotionsDialog
          cakes={cakes}
          formatPrice={formatPrice}
          supported={Boolean(shopFeatures.offers)}
          couponCode={couponCode}
          notice={shopNotice}
          onClose={() => setShopDialog('')}
          onSelect={cake => { setShopDialog(''); setSelectedCake(cake) }}
          onAdd={cake => {
            if (addToCart(cake)) setShopDialog('')
            else setShopNotice('Bạn đã thêm hết số bánh có sẵn.')
          }}
          onAddCombo={products => { if (addComboToCart(products)) setShopDialog('') }}
          onChooseCode={applyOfferCode}
        />
      )}

      {cakeSearchOpen && (
        <CakeSearch
          initialQuery={keyword}
          suggestions={categories.slice(0, 4)}
          featured={(searchSuggestedCakes.length ? searchSuggestedCakes : cakes).slice(0, 3)}
          findCakes={query => {
            const terms = normalizeSearchText(query).split(' ').filter(Boolean)
            return cakes.filter(cake => cakeMatchesSearch(cake, terms))
          }}
          loading={loading}
          error={loadError}
          formatPrice={formatPrice}
          onClose={() => setCakeSearchOpen(false)}
          onSelect={cake => {
            setCakeSearchOpen(false)
            setSelectedCake(cake)
          }}
          onApply={applyCakeSearch}
        />
      )}

      {currentSelectedCake && (
        <ProductDetails
          key={currentSelectedCake.id}
          cake={currentSelectedCake}
          reviewSummary={reviewSummaries[String(currentSelectedCake.id)]}
          reviewsSupported={reviewsSupported}
          loadReviews={loadProductReviews}
          available={Math.max(0, getCakeLimit(currentSelectedCake) - getCartQuantity(cart, currentSelectedCake.id))}
          favoriteButton={renderFavoriteButton(currentSelectedCake)}
          favoriteToast={<FavoriteToast notice={favoriteNotice} />}
          formatPrice={formatPrice}
          onAdd={addToCart}
          onClose={() => setSelectedCake(null)}
        />
      )}

      {!currentSelectedCake && <FavoriteToast notice={favoriteNotice} />}
      {typeof message === 'string' && message && <div className="toast" role="status">{message}</div>}
    </div>
  )
}

export default App

import { useState } from 'react'
import AdminOverview from '../overview/AdminOverview.jsx'
import AdminOrders from '../orders/AdminOrders.jsx'
import AdminCatalog from '../catalog/AdminCatalog.jsx'
import AdminReviews from '../reviews/AdminReviews.jsx'
import AdminNotificationCampaigns from '../notifications/AdminNotificationCampaigns.jsx'
import CustomRequestManagement from '../../features/sweet-design/CustomRequestManagement.jsx'
import '../styles/AdminPremium.css'

const defaultOrderFilters = { status: 'all', query: '', sort: 'newest', from: '', to: '' }

const defaultCatalogFilters = { stock: 'all', query: '', category: '', sort: 'default' }
const bellPath = 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0'
const sectionTitles = {
  overview: 'Tổng quan hoạt động',
  orders: 'Quản lý đơn hàng',
  catalog: 'Quản lý danh mục bánh',
  reviews: 'Quản lý đánh giá',
  'custom-requests': 'Quản lý bánh đặt riêng',
  notifications: 'Quản lý thông báo',
}

function AdminIcon({ path }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
}

const sections = [
  ['overview', 'Tổng quan', 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
  ['orders', 'Đơn hàng', 'M6 3h12v18H6zM9 8h6m-6 4h6m-6 4h4'],
  ['catalog', 'Danh mục bánh', 'M3 10l9-6 9 6v10H3zm0 1h18'],
  ['reviews', 'Đánh giá', 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z'],
]

export default function AdminStore({
  orders, cakes, catalogLoading, catalogError, salesCounts, refreshCatalog, busy, refreshOrders,
  customRequestsEnabled, loadCustomRequests, orderWorkflow, updateOrder, formatPrice, normalizeSearchText,
  reviewsSupported, loadReviews, updateReview, initialTarget, requestCampaigns,
  adminName, closeStore, signOut, ordersError,
}) {
  const [section, setSection] = useState(initialTarget?.section ?? 'overview')
  const [orderFilters, setOrderFilters] = useState(() => initialTarget?.section === 'orders'
    ? { ...defaultOrderFilters, query: initialTarget.id } : defaultOrderFilters)
  const [catalogFilters, setCatalogFilters] = useState(() => initialTarget?.section === 'catalog'
    ? { ...defaultCatalogFilters, query: initialTarget.id } : defaultCatalogFilters)

  const visibleSections = [
    ...sections,
    ...(customRequestsEnabled ? [['custom-requests', 'Bánh đặt riêng', 'M4 13h16v7H4zm2 0V9h12v4m-6-4V5']] : []),
    ...(requestCampaigns ? [['notifications', 'Thông báo', bellPath]] : []),
  ]
  const recent = [...orders].sort((first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt))

  function openOrders(status = 'all', query = '') {
    setOrderFilters(current => ({ ...defaultOrderFilters, sort: current.sort, status, query }))
    setSection('orders')
  }

  return (
    <div className="admin-store admin-premium">
      <aside className="admin-premium-sidebar">
        <div className="admin-premium-brand"><strong>Góc Ngọt Bakery</strong><span>Bakery Admin</span></div>
        <nav className="admin-store-nav" aria-label="Các mục quản trị">
        {visibleSections.map(([value, label, icon]) => (
          <button key={value} type="button" aria-current={section === value ? 'page' : undefined} onClick={() => setSection(value)}>
            <AdminIcon path={icon} />{label}
          </button>
        ))}
        </nav>
        <div className="admin-premium-account">
          <span aria-hidden="true">{adminName?.trim().charAt(0) || 'Q'}</span>
          <div><strong>{adminName || 'Quản trị viên'}</strong><button type="button" onClick={signOut}>Đăng xuất</button></div>
        </div>
      </aside>

      <div className="admin-premium-main">
        <header className="admin-premium-header">
          <div><span>Trung tâm quản trị</span><h2 id="admin-orders-title">{sectionTitles[section]}</h2><p>Xin chào, {adminName || 'quản trị viên'}.</p></div>
          <div className="admin-premium-header-actions">
            {requestCampaigns && <button className="button button-outline" type="button" aria-label="Thông báo quản trị" onClick={() => setSection('notifications')}><AdminIcon path={bellPath} /></button>}
            <button className="button button-outline" type="button" disabled={busy} onClick={closeStore}>Về cửa hàng</button>
          </div>
        </header>
      <div
        key={section}
        className={`admin-store-viewport${section === 'notifications' ? ' campaign-viewport' : ''}${section === 'custom-requests' ? ' request-viewport' : ''}`}
        role="region"
        aria-labelledby="admin-store-section-title"
        tabIndex={0}
      >
        {section === 'overview' && (
          <div className="admin-store-content">
            <AdminOverview
              orders={orders}
              recentOrders={recent.slice(0, 5)}
              cakes={cakes}
              catalogLoading={catalogLoading}
              catalogError={catalogError}
              busy={busy}
              ordersError={ordersError}
              refreshOrders={refreshOrders}
              openOrders={openOrders}
              openCatalog={() => setSection('catalog')}
              formatPrice={formatPrice}
            />
          </div>
        )}

        {section !== 'overview' && ordersError && <p className="form-error" role="alert">{ordersError}</p>}
        {section === 'orders' && (
          <AdminOrders
            orders={recent}
            targetId={initialTarget?.section === 'orders' ? initialTarget.id : undefined}
            cakes={cakes}
            filters={orderFilters}
            defaultFilters={defaultOrderFilters}
            setFilters={setOrderFilters}
            busy={busy}
            refreshOrders={refreshOrders}
            orderWorkflow={orderWorkflow}
            updateOrder={updateOrder}
            formatPrice={formatPrice}
            normalizeSearchText={normalizeSearchText}
          />
        )}

        {section === 'custom-requests' && <CustomRequestManagement admin loadRequests={loadCustomRequests}
          targetId={initialTarget?.section === 'custom-requests' ? initialTarget.id : undefined} />}

        {section === 'reviews' && (
          <AdminReviews supported={reviewsSupported} loadReviews={loadReviews} updateReview={updateReview}
            normalizeSearchText={normalizeSearchText} targetId={initialTarget?.section === 'reviews' ? initialTarget.id : undefined} />
        )}

        {section === 'notifications' && requestCampaigns && <AdminNotificationCampaigns request={requestCampaigns}
          initialView={initialTarget?.section === 'notifications' ? initialTarget.view : undefined} />}

        {section === 'catalog' && (
          <AdminCatalog
            cakes={cakes}
            targetId={initialTarget?.section === 'catalog' ? initialTarget.id : undefined}
            salesCounts={salesCounts}
            filters={catalogFilters}
            setFilters={setCatalogFilters}
            defaultFilters={defaultCatalogFilters}
            loading={catalogLoading}
            error={catalogError}
            refreshCatalog={refreshCatalog}
            formatPrice={formatPrice}
            normalizeSearchText={normalizeSearchText}
          />
        )}
      </div>
      </div>
    </div>
  )
}

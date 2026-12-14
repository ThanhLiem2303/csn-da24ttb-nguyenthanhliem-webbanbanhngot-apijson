import { useState } from 'react'
import AdminOverview from './AdminOverview.jsx'
import AdminOrders from './AdminOrders.jsx'
import AdminCatalog from './AdminCatalog.jsx'
import AdminReviews from './AdminReviews.jsx'
import AdminNotificationCampaigns from './AdminNotificationCampaigns.jsx'
import { Icon as NotificationIcon } from './NotificationCenter.jsx'
import CustomRequestManagement from './CustomRequestManagement.jsx'

const defaultOrderFilters = { status: 'all', query: '', sort: 'newest', from: '', to: '' }

const defaultCatalogFilters = { stock: 'all', query: '', category: '', sort: 'default' }

const sections = [
  ['overview', 'Tổng quan', '▦'],
  ['orders', 'Đơn hàng', '☷'],
  ['catalog', 'Danh mục bánh', '▤'],
  ['reviews', 'Đánh giá', '☆'],
]

export default function AdminStore({
  orders, cakes, catalogLoading, catalogError, salesCounts, refreshCatalog, busy, refreshOrders,
  customRequestsEnabled, loadCustomRequests, orderWorkflow, updateOrder, formatPrice, normalizeSearchText,
  reviewsSupported, loadReviews, updateReview, initialTarget, requestCampaigns,
}) {
  const [section, setSection] = useState(initialTarget?.section ?? 'overview')
  const [orderFilters, setOrderFilters] = useState(() => initialTarget?.section === 'orders'
    ? { ...defaultOrderFilters, query: initialTarget.id } : defaultOrderFilters)
  const [catalogFilters, setCatalogFilters] = useState(() => initialTarget?.section === 'catalog'
    ? { ...defaultCatalogFilters, query: initialTarget.id } : defaultCatalogFilters)

  const visibleSections = [
    ...sections,
    ...(customRequestsEnabled ? [['custom-requests', 'Bánh đặt riêng', '◇']] : []),
    ...(requestCampaigns ? [['notifications', 'Thông báo']] : []),
  ]
  const recent = [...orders].sort((first, second) => Date.parse(second.createdAt) - Date.parse(first.createdAt))

  function openOrders(status = 'all', query = '') {
    setOrderFilters(current => ({ ...defaultOrderFilters, sort: current.sort, status, query }))
    setSection('orders')
  }

  return (
    <div className="admin-store">
      <nav className="admin-store-nav" style={{ "--store-tab-count": visibleSections.length }} aria-label="Các mục quản trị">
        {visibleSections.map(([value, label, icon]) => (
          <button key={value} type="button" aria-current={section === value ? 'page' : undefined} onClick={() => setSection(value)}>
            <span aria-hidden="true">{value === 'notifications' ? <span className="campaign-nav-icon"><NotificationIcon name="bell" /></span> : icon}</span>{label}
          </button>
        ))}
      </nav>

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
              recentOrders={recent.slice(0, 3)}
              cakes={cakes}
              catalogLoading={catalogLoading}
              catalogError={catalogError}
              busy={busy}
              refreshOrders={refreshOrders}
              openOrders={openOrders}
              openCatalog={() => setSection('catalog')}
              formatPrice={formatPrice}
            />
          </div>
        )}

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
  )
}

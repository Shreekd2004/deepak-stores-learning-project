import { NavLink } from 'react-router-dom'

function tabClass({ isActive }: { isActive: boolean }) {
  return isActive ? 'shop-admin-tab-active' : undefined
}

export function StaffNavigation() {
  return (
    <nav className="shop-admin-tabs" aria-label="Operations navigation">
      <NavLink to="/dashboard" end className={tabClass}>
        Orders
      </NavLink>
      <NavLink to="/dashboard/service-requests" className={tabClass}>
        Service requests
      </NavLink>
      <NavLink to="/dashboard/enquiries" className={tabClass}>
        Enquiries
      </NavLink>
      <NavLink to="/dashboard/notifications" className={tabClass}>
        Notification log
      </NavLink>
      <NavLink to="/dashboard/audit-logs" className={tabClass}>
        Audit history
      </NavLink>
    </nav>
  )
}

export function AdminNavigation() {
  return (
    <nav className="shop-admin-tabs" aria-label="Catalogue administration">
      <NavLink to="/admin/products" className={tabClass}>
        Products
      </NavLink>
      <NavLink to="/admin/categories" className={tabClass}>
        Categories
      </NavLink>
      <NavLink to="/admin/services" className={tabClass}>
        Services
      </NavLink>
      <NavLink to="/admin/users" className={tabClass}>
        Users
      </NavLink>
      <NavLink to="/admin/audit-logs" className={tabClass}>
        Audit history
      </NavLink>
    </nav>
  )
}

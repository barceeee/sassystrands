import { Suspense, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth.jsx'
import { Loading } from './ui.jsx'
import ConfirmModal from './ConfirmModal.jsx'
import { ROLE_LABELS, ROLE_TONES } from '../lib/perms.js'
import { allowedPath } from '../lib/home.js'
import { useRealtimeSync } from '../lib/realtime.js'
import '../pages/station/Station.css'

const ICONS = {
  scanner: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/></svg>,
  overview: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>,
  dashboard: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>,
  stock: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/></svg>,
  movements: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4"/></svg>,
  counts: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 14l2 2 4-4"/></svg>,
  bundles: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>,
  orders: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M16 11V7a4 4 0 0 0-8 0v4"/><path d="M5 9h14l1 12H4L5 9z"/></svg>,
  receiving: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M12 4v16m8-8H4"/></svg>,
  production: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg>,
  qa: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9 12l2 2 4-4"/></svg>,
  or: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16v16l-3-2-3 2-2-2-2 2-3-2-3 2V4z"/><path d="M8 9h8M8 13h5"/></svg>,
  reports: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M18 20V10M12 20V4M6 20v-6"/></svg>,
  imports: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/></svg>,
  lookups: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>,
  users: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  archive: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="5" rx="1"/><path d="M4 9v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9"/><path d="M10 13h4"/></svg>,
  logs: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>,
}

// Navigation entries are hidden unless the signed-in role has the permission.
export const NAV = [
  { to: '/station', label: 'Scanner', perm: 'station.scan', end: true, group: 'Overview', icon: 'scanner' },
  { to: '/station/overview', label: 'Station overview', perm: 'station.lead', group: 'Overview', icon: 'overview' },
  { to: '/', label: 'Dashboard', perm: 'production.view', end: true, group: 'Overview', icon: 'dashboard' },
  { to: '/inventory', label: 'Stock', perm: 'inventory.view', group: 'Inventory', icon: 'stock' },
  { to: '/inventory/movements', label: 'Stock movements', perm: 'inventory.view', group: 'Inventory', icon: 'movements' },
  { to: '/inventory/counts', label: 'Counts & audit', perm: 'inventory.view', group: 'Inventory', icon: 'counts' },
  { to: '/inventory/bundles', label: 'Sale bundles', perm: 'inventory.view', group: 'Inventory', icon: 'bundles' },
  { to: '/orders', label: 'Client orders', perm: 'orders.view', group: 'Inventory', icon: 'orders' },
  { to: '/receiving', label: 'Receiving', perm: 'receiving.manage', group: 'Workshop', icon: 'receiving' },
  { to: '/production', label: 'Production', perm: 'production.view', group: 'Workshop', icon: 'production' },
  { to: '/qa', label: 'QA inspection', perm: 'qa.view', group: 'Workshop', icon: 'qa' },
  { to: '/or-numbers', label: 'OR numbers', perm: 'or.manage', group: 'Admin', icon: 'or' },
  { to: '/reports', label: 'Reports', perm: 'reports.view', group: 'Admin', icon: 'reports' },
  { to: '/imports', label: 'Spreadsheet import', perm: 'imports.manage', group: 'Admin', icon: 'imports' },
  { to: '/settings/lookups', label: 'Lists & locations', perm: 'lookups.manage', group: 'Admin', icon: 'lookups' },
  { to: '/users', label: 'Users', perm: 'users.manage', group: 'Superuser', icon: 'users' },
  { to: '/archive', label: 'Archive', perm: 'archive.manage', group: 'Superuser', icon: 'archive' },
  { to: '/logs', label: 'System logs', perm: 'logs.view', group: 'Superuser', icon: 'logs' },
]

const GROUP_ORDER = ['Overview', 'Inventory', 'Workshop', 'Admin', 'Superuser']

export default function Layout() {
  const { profile, role, can, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [confirmSignOut, setConfirmSignOut] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  useRealtimeSync(true)

  const toggleMenu = () => {
    if (window.innerWidth <= 860) setOpen((o) => !o)
    else setCollapsed((c) => !c)
  }

  const links = NAV.filter((n) => can(n.perm) && allowedPath(role, n.to))
  const groups = GROUP_ORDER
    .map((g) => ({ name: g, items: links.filter((l) => l.group === g) }))
    .filter((g) => g.items.length > 0)

  const roleClass = `role role-${ROLE_TONES[role] ?? 'station'}`

  const handleSignOut = async () => {
    setSigningOut(true)
    try {
      await signOut()
    } finally {
      setSigningOut(false)
      setConfirmSignOut(false)
    }
  }

  const signOutModal = (
    <ConfirmModal
      open={confirmSignOut}
      title="Sign out"
      message={`Are you sure you want to sign out${profile?.full_name ? ` of ${profile.full_name}` : ''}?`}
      confirmLabel="Sign out"
      cancelLabel="Stay signed in"
      danger
      busy={signingOut}
      onConfirm={handleSignOut}
      onClose={() => setConfirmSignOut(false)}
    />
  )

  if (role === 'STATION') {
    // Station users only ever see the scanner: no sidebar, just who and where.
    return (
      <div className="station-shell">
        <header className="station-bar">
          <div className="brand">
            <span className="brand-monogram" aria-hidden="true">SS</span>
            <span className="brand-text"><strong>Sassy Strands</strong></span>
          </div>
          <div className="who">
            <span>{profile?.full_name}</span>
            <span className={roleClass}>{ROLE_LABELS[role]}</span>
            <button type="button" className="signout-btn" onClick={() => setConfirmSignOut(true)}>Sign out</button>
          </div>
        </header>
        <main className="station-main"><Suspense fallback={<Loading />}><Outlet /></Suspense></main>
        {signOutModal}
      </div>
    )
  }

  return (
    <div className={`shell ${collapsed ? 'collapsed' : ''}`}>
      <header className="topbar">
        <button type="button" className="menu-btn" onClick={toggleMenu} aria-expanded={open || !collapsed} aria-label="Toggle navigation menu">☰</button>
        <div className="brand">
          <span className="brand-monogram" aria-hidden="true">SS</span>
          <span className="brand-text"><strong>Sassy Strands</strong></span>
        </div>
        <div className="who">
          <NavLink to="/account">{profile?.full_name}</NavLink>
          <span className={roleClass}>{ROLE_LABELS[role]}</span>
          <button type="button" className="signout-btn" onClick={() => setConfirmSignOut(true)}>Sign out</button>
        </div>
      </header>
      <nav className={`sidebar ${open ? 'open' : ''}`} onClick={() => setOpen(false)}>
        {groups.map((g) => (
          <div className="nav-section" key={g.name}>
            <div className="nav-section-label">{g.name}</div>
            {g.items.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end ?? n.to === '/inventory'}>
                {ICONS[n.icon]}
                <span>{n.label}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <main className="content">
        <Suspense fallback={<Loading />}><Outlet /></Suspense>
      </main>
      {signOutModal}
    </div>
  )
}

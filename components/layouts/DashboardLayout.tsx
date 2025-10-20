import React, { useMemo } from 'react'
import { SidebarNav, NavLink } from '../nav/SidebarNav'
import { Topbar } from '../nav/Topbar'
import { Separator } from '../ui/separator'
import { Role } from '../../lib/rbac'

export default function DashboardLayout({ role, children }: { role: Role, children: React.ReactNode }) {
  const base = role === 'admin' ? '/admin' : '/influencer'

  const links: NavLink[] = useMemo(() => [
    { title: 'Onboarding', href: `${base}/onboarding` },
    { title: 'Campaigns', href: `${base}/campaigns` },
    { title: 'Scripts', href: `${base}/scripts` },
    { title: 'Videos', href: `${base}/videos` },
    { title: 'Schedule', href: `${base}/schedule` },
  ], [base])

  const currentPath = typeof window !== 'undefined' ? window.location.pathname : undefined

  const onNavigate = (href: string) => {
    if (typeof window !== 'undefined') window.location.href = href
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#fafafa' }}>
      {/* Sidebar - hidden on small screens via inline style approach */}
      <aside className="sidebar" style={{ display: 'none', width: 260, borderRight: '1px solid #e5e7eb', background: 'white' }}>
        <div style={{ padding: 16, fontWeight: 700, fontSize: 18 }}>{role === 'admin' ? 'Admin' : 'Influencer'} Dashboard</div>
        <Separator />
        <SidebarNav links={links} currentPath={currentPath} onNavigate={onNavigate} />
      </aside>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Topbar title={(role === 'admin' ? 'Admin' : 'Influencer') + ' Dashboard'} mobileNav={{ links, currentPath, onNavigate }} />
        <main style={{ padding: 16 }}>
          {children}
        </main>
      </div>

      <style>
        {`
          @media (min-width: 768px) {
            .sidebar { display: block; }
            .md-hidden { display: none !important; }
          }
        `}
      </style>
    </div>
  )
}

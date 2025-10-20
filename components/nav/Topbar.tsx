import React from 'react'
import { Button } from '../ui/button'
import { Badge } from '../ui/badge'
import { Sheet, SheetContent, SheetTrigger } from '../ui/sheet'
import { SidebarNav, NavLink } from './SidebarNav'

export function Topbar({ title, mobileNav }: { title?: string, mobileNav?: { links: NavLink[], currentPath?: string, onNavigate?: (href: string) => void } }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderBottom: '1px solid #e5e7eb', background: 'white', position: 'sticky', top: 0, zIndex: 30 }}>
      {/* Mobile menu */}
      <div className="md-hidden" style={{ display: 'inline-flex', alignItems: 'center' }}>
        {mobileNav ? (
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" aria-label="Open menu">☰</Button>
            </SheetTrigger>
            <SheetContent>
              <SidebarNav title="Navigation" links={mobileNav.links} currentPath={mobileNav.currentPath} onNavigate={mobileNav.onNavigate} />
            </SheetContent>
          </Sheet>
        ) : null}
      </div>

      <div style={{ fontWeight: 600, fontSize: 16 }}>{title}</div>
      <div style={{ flex: 1 }} />
      {/* Notification badge placeholder */}
      <Button variant="ghost" aria-label="Notifications">
        🔔
        <Badge variant="destructive">0</Badge>
      </Button>
      {/* Profile placeholder */}
      <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#e5e7eb' }} />
    </div>
  )
}

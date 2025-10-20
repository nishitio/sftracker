import React from 'react'
import { ScrollArea } from '../ui/scroll-area'
import { Separator } from '../ui/separator'

export type NavLink = {
  title: string
  href: string
  icon?: React.ReactNode
}

export function SidebarNav({ title, links, currentPath, onNavigate }: {
  title?: string
  links: NavLink[]
  currentPath?: string
  onNavigate?: (href: string) => void
}) {
  const isActive = (href: string) => currentPath ? currentPath === href || currentPath.startsWith(href + '/') : false

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (onNavigate) {
      e.preventDefault()
      onNavigate(href)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {title ? (
        <div style={{ padding: '16px 12px', fontWeight: 600, fontSize: 14 }}>{title}</div>
      ) : null}
      <Separator />
      <ScrollArea style={{ padding: 8 }}>
        <nav style={{ display: 'grid', gap: 4 }}>
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleClick(e, link.href)}
              style={{
                display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 6,
                textDecoration: 'none', color: isActive(link.href) ? '#111827' : '#374151',
                background: isActive(link.href) ? '#e5e7eb' : 'transparent',
              }}
            >
              <span style={{ width: 18 }}>{link.icon}</span>
              <span style={{ fontSize: 14 }}>{link.title}</span>
            </a>
          ))}
        </nav>
      </ScrollArea>
    </div>
  )
}

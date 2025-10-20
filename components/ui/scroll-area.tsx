import React from 'react'

export function ScrollArea({ children, style, className }: { children: React.ReactNode, style?: React.CSSProperties, className?: string }) {
  return (
    <div className={className} style={{ overflowY: 'auto', ...style }}>
      {children}
    </div>
  )
}

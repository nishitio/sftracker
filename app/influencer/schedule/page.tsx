'use client'
import React, { useCallback, useEffect, useMemo, useState } from 'react'

import { useSearchParams } from 'next/navigation'
import { formatInTimeZone } from '../../../lib/time'
import type { PostingScheduleRecord } from '../../../lib/schedules/types'

function StatusBadge({ it }: { it: PostingScheduleRecord }) {
  const isCompleted = it.status === 'POSTED'
  const label = isCompleted ? 'Completed' : 'Pending'
  const color = isCompleted ? '#16a34a' : '#d97706'
  return <span style={{ background: color, color: 'white', borderRadius: 12, padding: '2px 8px', fontSize: 12 }}>{label}</span>
}

export default function InfluencerSchedulePage() {
  const params = useSearchParams()
  const userId = params.get('userId') || ''
  const [items, setItems] = useState<PostingScheduleRecord[]>([])
  const [loading, setLoading] = useState(false)

  const fetchItems = useCallback(async () => {
    if (!userId) return
    setLoading(true)
    try {
      const res = await fetch(`/api/schedules?userId=${encodeURIComponent(userId)}`, { cache: 'no-store' })
      const data = await res.json()
      setItems(data.items ?? [])
    } catch {} finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => { fetchItems() }, [fetchItems])

  const ack = async (id: string) => {
    try {
      await fetch(`/api/schedules/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ack: true, role: 'INFLUENCER' }) })
      await fetchItems()
    } catch {}
  }

  const content = (
    <div style={{ display: 'grid', gap: 12 }}>
      <div>
        <h1 style={{ margin: '8px 0' }}>Influencer • Posting Schedule</h1>
        <p style={{ color: '#6b7280' }}>Your assigned posting schedule with due dates in your timezone.</p>
      </div>
      {loading ? <div>Loading...</div> : null}
      <div style={{ display: 'grid', gap: 8 }}>
        {items.map((it) => (
          <div key={it.id} style={{ display: 'grid', gap: 6, padding: 12, border: '1px solid #e5e7eb', borderRadius: 8, background: 'white' }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <strong>{it.platform}</strong>
              <span style={{ color: '#6b7280' }}>{formatInTimeZone(it.scheduledAt)}</span>
              <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
                <StatusBadge it={it} />
                {it.acknowledgedAt ? <span style={{ color: '#6b7280', fontSize: 12 }}>Acknowledged</span> : (
                  <button onClick={() => ack(it.id)} style={{ padding: '6px 10px', borderRadius: 6, background: '#111827', color: 'white' }}>Acknowledge</button>
                )}
              </div>
            </div>
            {it.notes ? <div style={{ color: '#6b7280' }}>{it.notes}</div> : null}
          </div>
        ))}
        {items.length === 0 ? <div style={{ color: '#6b7280' }}>No schedules assigned.</div> : null}
      </div>
    </div>
  )

  return (
    <>
      {!userId ? (
        <div style={{ padding: 12, border: '1px dashed #e5e7eb', borderRadius: 8 }}>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>No user selected</div>
          <div style={{ color: '#6b7280' }}>Append ?userId=&lt;ObjectId&gt; to the URL to view your schedule.</div>
        </div>
      ) : content}
    </>
  )
}

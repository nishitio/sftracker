'use client'
import React, { useEffect, useMemo, useState } from 'react'

import { formatInTimeZone } from '../../../lib/time'
import type { PostingScheduleRecord } from '../../../lib/schedules/types'

const platforms = ['YOUTUBE', 'TIKTOK', 'INSTAGRAM', 'TWITTER', 'OTHER'] as const
const statuses = ['SCHEDULED', 'POSTED', 'MISSED', 'CANCELLED'] as const

export default function AdminSchedulePage() {
  const [form, setForm] = useState({
    campaignId: '',
    userId: '',
    platform: 'YOUTUBE',
    scheduledAt: '',
    notes: ''
  })
  const [items, setItems] = useState<PostingScheduleRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const canSubmit = useMemo(() => form.campaignId && form.userId && form.scheduledAt, [form])

  const fetchItems = async () => {
    try {
      const res = await fetch('/api/schedules', { cache: 'no-store' })
      const data = await res.json()
      setItems(data.items ?? [])
    } catch {}
  }

  useEffect(() => {
    fetchItems()
  }, [])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const payload = {
        campaignId: form.campaignId,
        userId: form.userId,
        platform: form.platform,
        scheduledAt: new Date(form.scheduledAt).toISOString(),
        notes: form.notes || undefined,
      }
      const res = await fetch('/api/schedules', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
      if (!res.ok) {
        const j = await res.json().catch(() => ({}))
        throw new Error(j.error || 'Failed to create')
      }
      setForm({ campaignId: '', userId: '', platform: 'YOUTUBE', scheduledAt: '', notes: '' })
      await fetchItems()
    } catch (e: any) {
      setError(e?.message || 'Failed to submit')
    } finally {
      setLoading(false)
    }
  }

  const updateItem = async (id: string, patch: Partial<PostingScheduleRecord>) => {
    try {
      const res = await fetch(`/api/schedules/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) })
      if (!res.ok) throw new Error('Failed to update')
      await fetchItems()
    } catch {}
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div>
        <h1 style={{ margin: '8px 0' }}>Admin • Posting Schedule</h1>
        <p style={{ color: '#6b7280' }}>Assign posting schedules to influencers with due dates and platform metadata.</p>
      </div>

      <form onSubmit={submit} style={{ display: 'grid', gap: 8, maxWidth: 520, padding: 12, border: '1px solid #e5e7eb', borderRadius: 8, background: 'white' }}>
        <div>
          <label>Campaign ID</label>
          <input value={form.campaignId} onChange={(e) => setForm((f) => ({ ...f, campaignId: e.target.value }))} placeholder="ObjectId" style={{ width: '100%', padding: 8, border: '1px solid #e5e7eb', borderRadius: 6 }} />
        </div>
        <div>
          <label>Influencer User ID</label>
          <input value={form.userId} onChange={(e) => setForm((f) => ({ ...f, userId: e.target.value }))} placeholder="ObjectId" style={{ width: '100%', padding: 8, border: '1px solid #e5e7eb', borderRadius: 6 }} />
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <div style={{ flex: 1 }}>
            <label>Platform</label>
            <select value={form.platform} onChange={(e) => setForm((f) => ({ ...f, platform: e.target.value as any }))} style={{ width: '100%', padding: 8, border: '1px solid #e5e7eb', borderRadius: 6 }}>
              {platforms.map((p) => (<option key={p} value={p}>{p}</option>))}
            </select>
          </div>
          <div style={{ flex: 1 }}>
            <label>Due date</label>
            <input type="datetime-local" value={form.scheduledAt} onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value }))} style={{ width: '100%', padding: 8, border: '1px solid #e5e7eb', borderRadius: 6 }} />
          </div>
        </div>
        <div>
          <label>Notes</label>
          <textarea value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder="Optional notes" style={{ width: '100%', padding: 8, border: '1px solid #e5e7eb', borderRadius: 6 }} />
        </div>
        {error ? <div style={{ color: '#b91c1c' }}>{error}</div> : null}
        <div>
          <button disabled={!canSubmit || loading} type="submit" style={{ padding: '8px 12px', borderRadius: 6, background: '#111827', color: 'white' }}>Create schedule</button>
        </div>
      </form>

      <div>
        <h2 style={{ margin: '8px 0' }}>Existing schedules</h2>
        <div style={{ display: 'grid', gap: 8 }}>
          {items.map((it) => (
            <div key={it.id} style={{ display: 'grid', gap: 6, padding: 12, border: '1px solid #e5e7eb', borderRadius: 8, background: 'white' }}>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <strong>{it.platform}</strong>
                <span style={{ color: '#6b7280' }}>{formatInTimeZone(it.scheduledAt)}</span>
                <span style={{ marginLeft: 'auto', color: '#6b7280' }}>Status: {it.status}</span>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <label>Update status</label>
                <select defaultValue={it.status} onChange={(e) => updateItem(it.id, { status: e.target.value as any })}>
                  {statuses.map((s) => (<option key={s} value={s}>{s}</option>))}
                </select>
                <label>Reschedule</label>
                <input type="datetime-local" onChange={(e) => updateItem(it.id, { scheduledAt: new Date(e.target.value).toISOString() as any })} />
              </div>
            </div>
          ))}
          {items.length === 0 ? <div style={{ color: '#6b7280' }}>No schedules yet.</div> : null}
        </div>
      </div>
    </div>
  )
}

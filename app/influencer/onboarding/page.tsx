"use client"
import React, { useEffect, useState } from 'react'
import { z } from 'zod'
import { updateInfluencerProfileSchema } from '../../../lib/validation/influencerProfile'

const clientSchema = updateInfluencerProfileSchema.extend({
  niches: z.array(z.string()).optional(),
  rateCardCents: z.coerce.number().int().min(0).optional(),
})

export default function InfluencerOnboardingPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [ok, setOk] = useState<string | null>(null)

  const [form, setForm] = useState<any>({
    displayName: '',
    bio: '',
    avatarUrl: '',
    nichesInput: '',
    rateCardCents: '' as any,
  })

  useEffect(() => {
    let mounted = true
    setLoading(true)
    fetch('/api/influencer/profile').then(async (r) => {
      if (!mounted) return
      if (r.ok) {
        const data = await r.json()
        if (data?.profile) {
          const p = data.profile
          setForm({
            displayName: p.displayName || '',
            bio: p.bio || '',
            avatarUrl: p.avatarUrl || '',
            nichesInput: Array.isArray(p.niches) ? p.niches.join(', ') : '',
            rateCardCents: p.rateCardCents ?? '',
          })
        }
      }
      setLoading(false)
    }).catch(() => setLoading(false))
    return () => { mounted = false }
  }, [])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setForm((prev: any) => ({ ...prev, [name]: value }))
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setOk(null)

    const payload = {
      displayName: form.displayName?.trim() || undefined,
      bio: form.bio?.trim() || undefined,
      avatarUrl: form.avatarUrl?.trim() || undefined,
      niches: (form.nichesInput || '')
        .split(',')
        .map((s: string) => s.trim())
        .filter((s: string) => s.length > 0),
      rateCardCents: form.rateCardCents === '' ? undefined : Number(form.rateCardCents),
    }

    const parsed = clientSchema.safeParse(payload)
    if (!parsed.success) {
      setError(parsed.error.errors?.[0]?.message || 'Please fix errors in the form')
      setSaving(false)
      return
    }

    const res = await fetch('/api/influencer/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed.data),
    })
    if (!res.ok) {
      const j = await res.json().catch(() => ({}))
      setError(j?.error || 'Failed to save')
    } else {
      setOk('Profile saved')
    }
    setSaving(false)
  }

  return (
    <div>
      <h1>Influencer • Onboarding</h1>
      <p>Complete your profile to join campaigns.</p>
      {loading ? (
        <p>Loading...</p>
      ) : (
        <form onSubmit={onSubmit} style={{ maxWidth: 560, marginTop: 16, display: 'grid', gap: 12 }}>
          {error && <div style={{ color: 'red' }}>{error}</div>}
          {ok && <div style={{ color: 'green' }}>{ok}</div>}
          <label>
            <div>Display Name</div>
            <input name="displayName" value={form.displayName} onChange={handleChange} required placeholder="e.g., Jane Creator" style={{ width: '100%' }} />
          </label>
          <label>
            <div>Bio</div>
            <textarea name="bio" value={form.bio} onChange={handleChange} rows={4} placeholder="Short bio" style={{ width: '100%' }} />
          </label>
          <label>
            <div>Avatar URL</div>
            <input name="avatarUrl" value={form.avatarUrl} onChange={handleChange} placeholder="https://..." style={{ width: '100%' }} />
          </label>
          <label>
            <div>Niches (comma separated)</div>
            <input name="nichesInput" value={form.nichesInput} onChange={handleChange} placeholder="tech, beauty, travel" style={{ width: '100%' }} />
          </label>
          <label>
            <div>Rate Card (in cents)</div>
            <input name="rateCardCents" type="number" min={0} value={form.rateCardCents} onChange={handleChange} placeholder="e.g., 50000" style={{ width: '100%' }} />
          </label>
          <div>
            <button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Profile'}</button>
          </div>
        </form>
      )}
    </div>
  )
}

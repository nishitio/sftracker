import React from 'react'
import DashboardLayout from '../../components/layouts/DashboardLayout'

export default function InfluencerLayout({ children }: { children: React.ReactNode }) {
  return (
    <DashboardLayout role="influencer">
      {children}
    </DashboardLayout>
  )
}

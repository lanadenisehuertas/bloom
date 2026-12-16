import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { Outlet, Navigate, useLocation } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import { BottomNav } from './components/BottomNav'
import { LoadingScreen } from './components/OpeningScreen'
import { ToastProvider } from './components/Toast'
import { WelcomeSplash } from './components/WelcomeSplash'
import { db } from './db'

// Distinct from `undefined` (Dexie's "no row found" result) so we can tell
// "still loading" apart from "confirmed there is no profile yet" — both of
// which useLiveQuery would otherwise report as `undefined`.
const LOADING = Symbol('loading')

/**
 * Each tab opens at the top with its blocks rising in (see .route-stage in
 * index.css). The scroll container is shared across tabs, so without the reset a
 * tab opened half-way down wherever the previous one was left.
 */
function RouteStage() {
  const { pathname } = useLocation()
  useEffect(() => {
    document.getElementById('main')?.scrollTo?.({ top: 0 })
  }, [pathname])
  return (
    <div key={pathname} className="route-stage">
      <Outlet />
    </div>
  )
}

export function AppLayout() {
  const profile = useLiveQuery(() => db.profile.get('default'), [], LOADING)

  if (profile === LOADING) return <LoadingScreen />
  if (!profile) return <Navigate to="/onboarding" replace />

  return (
    <ToastProvider>
      <AppShell>
        <main id="main" className="flex-1 overflow-y-auto px-4 pb-6 pt-5">
          <RouteStage />
        </main>
        <BottomNav />
        <WelcomeSplash />
      </AppShell>
    </ToastProvider>
  )
}

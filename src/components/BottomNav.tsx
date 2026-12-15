import { NavLink, useLocation } from 'react-router-dom'
import { Home, Dumbbell, Apple, CalendarHeart, LineChart, UserRound } from 'lucide-react'

const items = [
  { to: '/', label: 'Today', icon: Home },
  { to: '/workout', label: 'Workout', icon: Dumbbell },
  { to: '/nutrition', label: 'Food', icon: Apple },
  { to: '/cycle', label: 'Cycle', icon: CalendarHeart },
  { to: '/progress', label: 'Progress', icon: LineChart },
  { to: '/settings', label: 'You', icon: UserRound },
]

function activeIndex(pathname: string): number {
  if (pathname === '/') return 0
  return items.findIndex((item) => item.to !== '/' && pathname.startsWith(item.to))
}

export function BottomNav() {
  const index = activeIndex(useLocation().pathname)
  return (
    <nav
      aria-label="Primary"
      className="relative z-10 flex justify-between rounded-t-block bg-ink-900 px-2 pt-2"
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 0.5rem)' }}
    >
      {/* One sun block that slides to the active tab instead of blinking between
          tabs: it shows where you came from and where you went. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-2 top-2" style={{ bottom: 'max(env(safe-area-inset-bottom), 0.5rem)' }}>
        {index >= 0 && (
          <div
            className="h-full rounded-chip bg-sun transition-transform duration-300 [transition-timing-function:var(--ease-out)]"
            style={{ width: `${100 / items.length}%`, transform: `translateX(${index * 100}%)` }}
          />
        )}
      </div>
      {items.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            `relative flex min-h-[48px] flex-1 flex-col items-center justify-center gap-1 rounded-chip px-1 py-1.5 text-[11px] font-bold transition-colors duration-300 ${
              isActive ? 'text-ink-900' : 'text-white/75 active:text-white'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Icon
                size={19}
                strokeWidth={isActive ? 2.5 : 2}
                aria-hidden="true"
                className={`transition-transform duration-300 ${isActive ? '-translate-y-px scale-110' : ''}`}
              />
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}

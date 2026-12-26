import { useEffect, useState } from 'react'

export type Route = 'today' | 'calendar' | 'pullup' | 'food' | 'progress' | 'workout'
const ROUTES: Route[] = ['today', 'calendar', 'pullup', 'food', 'progress', 'workout']

function read(): Route {
  const h = window.location.hash.replace(/^#\/?/, '').split('?')[0] as Route
  return ROUTES.includes(h) ? h : 'today'
}

export function useRoute(): Route {
  const [r, setR] = useState<Route>(read)
  useEffect(() => {
    const on = () => setR(read())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return r
}

export function go(r: Route): void {
  if (read() !== r) window.location.hash = `#/${r}`
  window.scrollTo({ top: 0 })
}

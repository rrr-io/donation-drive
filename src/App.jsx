import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { isDemo, loadAsset, loadPublic } from './api/client.js'
import { loadFonts, themeVars } from './lib/theme.js'
import { Link, useRoute } from './lib/router.jsx'
import Shell from './components/Shell.jsx'
import { Notice } from './components/ui.jsx'
import Overview from './pages/Overview.jsx'
import Donations from './pages/Donations.jsx'
import Donate from './pages/Donate.jsx'
import Track from './pages/Track.jsx'
import Privacy from './pages/Privacy.jsx'

const Admin = lazy(() => import('./pages/Admin.jsx'))
const KEY = 'public-data'

function remembered() {
  if (isDemo) return null
  try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null }
}

export default function App() {
  const { path, query } = useRoute()
  // Last visit's data shows at once while the current data loads.
  const [data, setData] = useState(remembered)
  const [fresh, setFresh] = useState(false)
  const [error, setError] = useState('')

  const refresh = useCallback(async () => {
    setError('')
    try {
      const next = await loadPublic()
      setData(next)
      setFresh(true)
      try { if (!isDemo) localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* optional */ }
    } catch (err) {
      setError(err.message)
    }
  }, [])
  useEffect(() => { refresh() }, [refresh])

  const settings = data?.settings
  useEffect(() => {
    if (!settings) return
    for (const [k, v] of Object.entries(themeVars(settings))) document.documentElement.style.setProperty(k, v)
    loadFonts(settings.fontHeading, settings.fontBody)
    document.title = `${settings.siteName} donations`
    if (settings.logo) loadAsset(settings.logo).then((src) => { document.querySelector('link[rel=icon]').href = src }, () => {})
  }, [settings])

  const retry = error && <Notice kind="error">{error} <button className="link" onClick={refresh}>Try again</button></Notice>
  if (!data) return <main className="wrap splash">{retry || <p role="status">Loading donations</p>}</main>

  const page = {
    '/': <Overview data={data} fresh={fresh} />,
    '/donations': <Donations data={data} initialDrive={query.get('drive')} />,
    '/donate': <Donate data={data} fresh={fresh} preselected={query.get('drive')} />,
    '/privacy': <Privacy settings={settings} />,
    '/track': <Track settings={settings} initial={query.get('number')} />,
    '/admin': <Suspense fallback={<p role="status">Loading admin</p>}><Admin data={data} fresh={fresh} refresh={refresh} /></Suspense>
  }[path]
  return (
    <Shell settings={settings} path={path}>
      {retry}
      {page || <section className="page-head"><h1>Page not found</h1><p><Link to="/">Go to the overview</Link></p></section>}
    </Shell>
  )
}

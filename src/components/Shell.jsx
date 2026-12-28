import React from 'react'
import { isDemo } from '../api/client.js'
import { Link } from '../lib/router.jsx'
import { Asset } from './ui.jsx'

export function Header({ settings, path }) {
  const item = (to, label) => <Link to={to} aria-current={path === to ? 'page' : undefined}>{label}</Link>
  return (
    <header className={`header header-${settings.headerAlign}`}>
      {settings.headerImage && <Asset id={settings.headerImage} className="header-image" />}
      <div className="header-bar wrap">
        <Link to="/" className="brand">
          {settings.logo && <Asset id={settings.logo} />}
          <span>{settings.siteName}</span>
        </Link>
        <nav aria-label="Main">
          {item('/', 'Overview')}
          {item('/donations', 'Donations')}
          {item('/track', 'Track')}
          <Link to="/donate" className="button" aria-current={path === '/donate' ? 'page' : undefined}>Donate</Link>
        </nav>
      </div>
    </header>
  )
}

export default function Shell({ settings, path, children }) {
  return (
    <>
      {isDemo && <p className="demo">Demo: sample data, nothing is saved.</p>}
      {settings.announcement && <p className="announcement">{settings.announcement}</p>}
      <Header settings={settings} path={path} />
      <main className="wrap">{children}</main>
      <footer className="footer">
        <div className="wrap">
          {settings.footer && <p>{settings.footer}</p>}
          <ul>
            {settings.links.map((l) => <li key={l.url + l.label}><a href={l.url} target="_blank" rel="noreferrer">{l.label}</a></li>)}
            <li><Link to="/privacy">Privacy</Link></li>
            <li><Link to="/admin">Admin</Link></li>
          </ul>
        </div>
      </footer>
    </>
  )
}

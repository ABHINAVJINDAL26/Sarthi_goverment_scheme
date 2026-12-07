import { useEffect } from 'react'
import './components/layout/layout.css'
import AppHeader from './components/layout/AppHeader'
import AppFooter from './components/layout/AppFooter'
import BottomNav from './components/layout/BottomNav'
import ExplorePage from './features/explore/ExplorePage'
import HomePage from './features/home/HomePage'
import HelpPage from './features/help/HelpPage'
import LoginPage from './features/auth/LoginPage'
import ChatWidget from './features/chat/ChatWidget'
import { useAuth } from './features/auth/useAuth'
import { I18nProvider, useI18n } from './i18n'
import { useLocation } from './lib/router'

function routeFor(pathname: string): 'home' | 'explore' | 'help' | 'login' {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/explore') return 'explore'
  if (path === '/help') return 'help'
  if (path === '/login') return 'login'
  return 'home'
}

function Shell() {
  const location = useLocation()
  const { t } = useI18n()
  const { user, logout } = useAuth()
  const route = routeFor(location.pathname)

  useEffect(() => {
    const titles: Record<string, string> = {
      home: t('app.tagline'), explore: t('nav.explore'),
      help: t('nav.help'), login: 'Sign in',
    }
    document.title = `${titles[route]} | ${t('app.name')}`
  }, [route, t])

  return (
    <>
      <a href="#main-content" className="skip-link">{t('app.skip')}</a>
      <AppHeader active={route} user={user} onLogout={logout} />
      <main id="main-content">
        {route === 'explore' && <ExplorePage initialSearch={location.search} />}
        {route === 'help' && <HelpPage />}
        {route === 'login' && <LoginPage />}
        {route === 'home' && <HomePage />}
      </main>
      {route !== 'login' && <AppFooter />}
      {route !== 'login' && <BottomNav active={route} />}
      {route !== 'login' && <ChatWidget />}
    </>
  )
}

export default function App() {
  return (
    <I18nProvider>
      <Shell />
    </I18nProvider>
  )
}

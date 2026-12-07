import { useState, useEffect, useCallback } from 'react'

export interface AuthUser {
  id: string
  mobileNumber: string
}

const KEY_TOKEN = 's_token'
const KEY_USER = 's_user'

function readUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(KEY_USER)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

function readToken(): string | null {
  try { return localStorage.getItem(KEY_TOKEN) } catch { return null }
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(readUser)

  const login = useCallback((token: string, u: AuthUser) => {
    try {
      localStorage.setItem(KEY_TOKEN, token)
      localStorage.setItem(KEY_USER, JSON.stringify(u))
    } catch { /* storage blocked */ }
    setUser(u)
  }, [])

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(KEY_TOKEN)
      localStorage.removeItem(KEY_USER)
    } catch { /* storage blocked */ }
    setUser(null)
  }, [])

  return { user, token: readToken(), login, logout }
}

export { readToken }

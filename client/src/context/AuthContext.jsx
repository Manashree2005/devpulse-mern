import { useCallback, useEffect, useMemo, useState } from 'react'
import api, { TOKEN_KEY, USER_KEY } from '../services/api'
import { AuthContext } from './contextValue'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(USER_KEY) || 'null')
    } catch {
      localStorage.removeItem(USER_KEY)
      return null
    }
  })
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)))

  const saveSession = useCallback((data) => {
    localStorage.setItem(TOKEN_KEY, data.token)
    localStorage.setItem(USER_KEY, JSON.stringify(data.user))
    setUser(data.user)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setUser(null)
  }, [])

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return

    api.get('/auth/me')
      .then(({ data }) => {
        const currentUser = data.data.user
        localStorage.setItem(USER_KEY, JSON.stringify(currentUser))
        setUser(currentUser)
      })
      .catch(() => logout())
      .finally(() => setLoading(false))
  }, [logout])

  const login = useCallback(async (credentials) => {
    const { data } = await api.post('/auth/login', credentials)
    saveSession(data.data)
    return data.data.user
  }, [saveSession])

  const register = useCallback(async (details) => {
    const { data } = await api.post('/auth/register', details)
    saveSession(data.data)
    return data.data.user
  }, [saveSession])

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import {
  clearStoredToken,
  fetchCurrentUser,
  getStoredToken,
  loginUser,
  setStoredToken,
  setUnauthorizedHandler,
  signupUser,
} from '../services/api'

const WORKLOAD_STORAGE_KEY = 'cloudwise_active_analysis_v1'

const AuthContext = createContext(null)

function clearStoredWorkload() {
  try {
    sessionStorage.removeItem(WORKLOAD_STORAGE_KEY)
  } catch {
    // Ignore storage issues
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken())
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(() => Boolean(getStoredToken()))

  const clearSession = useCallback(() => {
    clearStoredToken()
    clearStoredWorkload()
    setToken(null)
    setUser(null)
  }, [])

  // Register global handler for 401 responses on protected requests (expired/invalid token)
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession()
    })
    return () => {
      setUnauthorizedHandler(null)
    }
  }, [clearSession])

  // Verify any existing sessionStorage token against GET /api/auth/me on initial load/refresh
  useEffect(() => {
    const existingToken = getStoredToken()
    if (!existingToken) {
      return undefined
    }

    let active = true
    fetchCurrentUser()
      .then((me) => {
        if (!active) return
        setUser(me)
        setToken(existingToken)
      })
      .catch(() => {
        if (!active) return
        clearSession()
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => {
      active = false
    }
  }, [clearSession])

  const login = useCallback(async ({ email, password }) => {
    const data = await loginUser({ email, password })
    setStoredToken(data.access_token)
    setToken(data.access_token)
    setUser(data.user)
    return data.user
  }, [])

  const signup = useCallback(async ({ name, email, password }) => {
    const data = await signupUser({ name, email, password })
    setStoredToken(data.access_token)
    setToken(data.access_token)
    setUser(data.user)
    return data.user
  }, [])

  const logout = useCallback(() => {
    clearSession()
  }, [clearSession])

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user && token),
        isLoading,
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}

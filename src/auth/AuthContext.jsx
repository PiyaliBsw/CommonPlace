import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './context'
import { api } from '../services/api'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const refreshUser = useCallback(() => {
    void Promise.resolve().then(async () => {
      setLoadError('')
      setIsLoading(true)
      try {
        const result = await api.me()
        setUser(result.user)
      } catch (error) {
        if (error.status === 401) {
          setUser(null)
        } else {
          setLoadError(error.message)
        }
      } finally {
        setIsLoading(false)
      }
    })
  }, [])

  useEffect(() => {
    refreshUser()
  }, [refreshUser])

  const signin = useCallback(async (fields) => {
    const result = await api.signin(fields)
    setUser(result.user)
    return result.user
  }, [])

  const signup = useCallback(async (fields) => {
    const result = await api.signup(fields)
    setUser(result.user)
    return result.user
  }, [])

  const signout = useCallback(async () => {
    await api.signout()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, isLoading, loadError, refreshUser, signin, signup, signout }),
    [user, isLoading, loadError, refreshUser, signin, signup, signout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

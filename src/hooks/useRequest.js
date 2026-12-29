import { useCallback, useState } from 'react'

export function useRequest() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const run = useCallback(async (operation) => {
    setIsLoading(true)
    setError('')
    try {
      return await operation()
    } catch (requestError) {
      setError(requestError.message)
      return null
    } finally {
      setIsLoading(false)
    }
  }, [])

  return { isLoading, error, setError, run }
}

import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'sail-christmas-snow'
const CHANGE_EVENT = 'sail-snow-change'

function readStoredSnowEnabled(): boolean {
  if (typeof window === 'undefined') return true
  try {
    const value = window.localStorage.getItem(STORAGE_KEY)
    return value === null ? true : value === 'true'
  } catch {
    return true
  }
}

export function setSnowEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, String(enabled))
  } catch {
    // Ignore storage quota or privacy mode errors
  }
  window.dispatchEvent(new CustomEvent<boolean>(CHANGE_EVENT, { detail: enabled }))
}

export function useSnowEffect(): [boolean, (enabled: boolean) => void] {
  const [enabled, setEnabled] = useState<boolean>(readStoredSnowEnabled)

  useEffect(() => {
    const handleCustomChange = (event: Event) => {
      const customEvent = event as CustomEvent<boolean>
      if (typeof customEvent.detail === 'boolean') {
        setEnabled(customEvent.detail)
      } else {
        setEnabled(readStoredSnowEnabled())
      }
    }

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) {
        setEnabled(readStoredSnowEnabled())
      }
    }

    window.addEventListener(CHANGE_EVENT, handleCustomChange)
    window.addEventListener('storage', handleStorageChange)
    return () => {
      window.removeEventListener(CHANGE_EVENT, handleCustomChange)
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])

  const updateEnabled = useCallback((next: boolean) => {
    setEnabled(next)
    setSnowEnabled(next)
  }, [])

  return [enabled, updateEnabled]
}

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Home } from '@grail/core'

/**
 * A JSON sidecar file in the home folder (settings, views, Read order) as React state. It is only
 * written back after an update, never just because it was loaded.
 */
export function useSidecar<T>(home: Home | null, name: string, fallback: T, normalize: (raw: unknown) => T) {
  const [value, setValue] = useState<T>(fallback)
  const [ready, setReady] = useState(false)
  const dirty = useRef(false)
  const normalizeRef = useRef(normalize)
  useEffect(() => {
    normalizeRef.current = normalize
  })
  useEffect(() => {
    if (!home) return
    let cancelled = false
    void home.readJson<unknown>(name, null).then((raw) => {
      if (cancelled) return
      setValue(normalizeRef.current(raw))
      setReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [home, name])
  useEffect(() => {
    if (!home || !dirty.current) return
    dirty.current = false
    void home.writeJson(name, value)
  }, [home, name, value])
  const update = useCallback((change: (current: T) => T) => {
    dirty.current = true
    setValue(change)
  }, [])
  return [value, update, ready] as const
}

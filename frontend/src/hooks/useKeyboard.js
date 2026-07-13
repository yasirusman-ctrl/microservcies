import { useEffect } from 'react'

const bindings = new Map()

export function useKeyboard(key, handler, deps = []) {
  useEffect(() => {
    const listener = (e) => {
      if (e.key === key && !e.target.matches('input,textarea,select')) {
        e.preventDefault()
        handler(e)
      }
    }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [key, handler, ...deps])
}

export function useKeyboardShortcuts(shortcuts) {
  useEffect(() => {
    const listener = (e) => {
      if (e.target.matches('input,textarea,select')) return
      const match = shortcuts.find(s => {
        if (s.ctrl && !e.ctrlKey) return false
        if (s.shift && !e.shiftKey) return false
        if (s.alt && !e.altKey) return false
        return e.key === s.key
      })
      if (match) {
        e.preventDefault()
        match.handler(e)
      }
    }
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [shortcuts])
}

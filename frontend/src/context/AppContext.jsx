import { createContext, useContext, useReducer, useEffect, useCallback } from 'react'

const AppContext = createContext(null)

const initialState = {
  theme: localStorage.getItem('theme') || 'light',
  sidebarOpen: false,
  toasts: [],
  activityLog: JSON.parse(localStorage.getItem('activity_log') || '[]'),
  settings: JSON.parse(localStorage.getItem('app_settings') || '{"notifications":true,"compactMode":false,"confirmDelete":true,"itemsPerPage":10}'),
}

function appReducer(state, action) {
  switch (action.type) {
    case 'SET_THEME':
      return { ...state, theme: action.payload }
    case 'TOGGLE_SIDEBAR':
      return { ...state, sidebarOpen: !state.sidebarOpen }
    case 'SET_SIDEBAR':
      return { ...state, sidebarOpen: action.payload }
    case 'ADD_TOAST':
      return { ...state, toasts: [...state.toasts, action.payload] }
    case 'REMOVE_TOAST':
      return { ...state, toasts: state.toasts.filter(t => t.id !== action.payload) }
    case 'ADD_ACTIVITY': {
      const log = [action.payload, ...state.activityLog].slice(0, 200)
      localStorage.setItem('activity_log', JSON.stringify(log))
      return { ...state, activityLog: log }
    }
    case 'CLEAR_ACTIVITY':
      localStorage.removeItem('activity_log')
      return { ...state, activityLog: [] }
    case 'SET_SETTINGS': {
      const s = { ...state.settings, ...action.payload }
      localStorage.setItem('app_settings', JSON.stringify(s))
      return { ...state, settings: s }
    }
    default:
      return state
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(appReducer, initialState)

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.theme)
    localStorage.setItem('theme', state.theme)
  }, [state.theme])

  const addToast = useCallback((message, type = 'success', duration = 3500) => {
    const id = Date.now() + Math.random()
    dispatch({ type: 'ADD_TOAST', payload: { id, message, type } })
    setTimeout(() => dispatch({ type: 'REMOVE_TOAST', payload: id }), duration)
  }, [])

  const addActivity = useCallback((action, detail, entityType = 'user', entityId = '') => {
    dispatch({
      type: 'ADD_ACTIVITY',
      payload: {
        id: crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`,
        action,
        detail,
        entityType,
        entityId,
        timestamp: new Date().toISOString(),
        user: 'admin',
      },
    })
  }, [])

  const value = { state, dispatch, addToast, addActivity }
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within AppProvider')
  return ctx
}

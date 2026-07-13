import { createContext, useContext, useState, useCallback } from 'react'

const AuthContext = createContext(null)

const DEMO_USERS = [
  { id: '1', name: 'Admin User', email: 'admin@example.com', role: 'admin', avatar: '' },
  { id: '2', name: 'Editor User', email: 'editor@example.com', role: 'editor', avatar: '' },
]

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem('auth_user')
    return stored ? JSON.parse(stored) : null
  })

  const login = useCallback((email, password) => {
    const found = DEMO_USERS.find(u => u.email === email)
    if (!found) throw new Error('Invalid credentials')
    if (password !== 'password' && email !== 'admin@example.com') throw new Error('Invalid credentials')
    localStorage.setItem('auth_user', JSON.stringify(found))
    setUser(found)
    return found
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('auth_user')
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

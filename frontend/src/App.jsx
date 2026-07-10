import { useState, useCallback } from 'react'
import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Toast from './components/Toast'
import Dashboard from './pages/Dashboard'
import UserList from './pages/UserList'
import UserCreate from './pages/UserCreate'
import UserEdit from './pages/UserEdit'
import UserDetail from './pages/UserDetail'
import NotFound from './pages/NotFound'

export default function App() {
  const [toasts, setToasts] = useState([])
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark')

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now()
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3500)
  }, [])

  const toggleDark = () => {
    setDark((prev) => {
      const next = !prev
      localStorage.setItem('theme', next ? 'dark' : 'light')
      return next
    })
  }

  return (
    <div className={dark ? 'dark' : ''}>
      <Layout toggleDark={toggleDark} dark={dark}>
        <Routes>
          <Route path="/" element={<Dashboard addToast={addToast} />} />
          <Route path="/users" element={<UserList addToast={addToast} />} />
          <Route path="/users/new" element={<UserCreate addToast={addToast} />} />
          <Route path="/users/:id/edit" element={<UserEdit addToast={addToast} />} />
          <Route path="/users/:id" element={<UserDetail addToast={addToast} />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Layout>
      <Toast toasts={toasts} />
    </div>
  )
}

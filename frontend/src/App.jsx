import { Routes, Route } from 'react-router-dom'
import { AppProvider } from './context/AppContext'
import { AuthProvider } from './context/AuthContext'
import Layout from './components/Layout'
import Toast from './components/Toast'
import ErrorBoundary from './components/ErrorBoundary'
import Dashboard from './pages/Dashboard'
import UserList from './pages/UserList'
import UserCreate from './pages/UserCreate'
import UserEdit from './pages/UserEdit'
import UserDetail from './pages/UserDetail'
import Settings from './pages/Settings'
import ActivityLog from './pages/ActivityLog'
import BulkOperations from './pages/BulkOperations'
import NotFound from './pages/NotFound'

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppProvider>
          <AppInner />
        </AppProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}

function AppInner() {
  return (
    <div className="app-shell">
      <Layout />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/users" element={<UserList />} />
          <Route path="/users/new" element={<UserCreate />} />
          <Route path="/users/:id/edit" element={<UserEdit />} />
          <Route path="/users/:id" element={<UserDetail />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/activity" element={<ActivityLog />} />
          <Route path="/bulk" element={<BulkOperations />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Toast />
    </div>
  )
}

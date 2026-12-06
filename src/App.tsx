import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import AuthProvider from './features/auth/AuthProvider'
import LoginPage from './features/auth/LoginPage'
import RequireAuth from './features/auth/RequireAuth'
import UsernamePage from './features/auth/UsernamePage'
import DashboardPage from './features/pieces/DashboardPage'
import NewPiecePage from './features/pieces/NewPiecePage'
import PieceDetailPage from './features/pieces/PieceDetailPage'
import SyncProvider from './features/sync/SyncProvider'
import ResetPasswordPage from './features/auth/ResetPasswordPage'

export default function App() {
  return (
    // SyncProvider needs to know who is logged in, so it goes inside AuthProvider.
    <AuthProvider>
      <SyncProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              {/* Public screens */}
              <Route path="login" element={<LoginPage />} />
              <Route path="username" element={<UsernamePage />} />

              {/* Private screens */}
              <Route element={<RequireAuth />}>
                <Route index element={<DashboardPage />} />
                <Route path="new" element={<NewPiecePage />} />
                <Route path="pieces/:id" element={<PieceDetailPage />} />
                <Route path="reset-password" element={<ResetPasswordPage />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </SyncProvider>
    </AuthProvider>
  )
}
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import AuthProvider from './features/auth/AuthProvider'
import LoginPage from './features/auth/LoginPage'
import RequireAuth from './features/auth/RequireAuth'
import UsernamePage from './features/auth/UsernamePage'
import DashboardPage from './features/pieces/DashBoardPage'
import NewPiecePage from './features/pieces/NewPiecePage'
import PieceDetailPage from './features/pieces/PieceDetailPage'

export default function App() {
  return (
    // AuthProvider is outside the routes, so every page can call useAuth().
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            {/* Public screens */}
            <Route path="login" element={<LoginPage />} />
            <Route path="username" element={<UsernamePage />} />

            {/* Private screens: RequireAuth only lets logged-in users through. */}
            <Route element={<RequireAuth />}>
              <Route index element={<DashboardPage />} />
              <Route path="new" element={<NewPiecePage />} />
              <Route path="pieces/:id" element={<PieceDetailPage />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
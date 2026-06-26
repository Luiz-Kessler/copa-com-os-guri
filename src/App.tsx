import { useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate, NavLink, Link, useNavigate } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { auth } from './lib/firebase'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { titleCase } from './lib/utils'
import RankingPage from './pages/RankingPage'
import ResultadosPage from './pages/ResultadosPage'
import AdminPage from './pages/AdminPage'
import LoginPage from './pages/LoginPage'
import MeusPalpitesPage from './pages/MeusPalpitesPage'
import HomePage from './pages/HomePage'

function SignOutModal({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onCancel} />
      <div className="relative bg-slate-800 border border-slate-700 rounded-2xl px-6 py-5 shadow-xl w-72 flex flex-col gap-4">
        <p className="text-white font-semibold text-center">Deseja mesmo sair?</p>
        <div className="flex gap-3">
          <button
            onClick={onConfirm}
            className="flex-1 bg-red-600 hover:bg-red-700 text-white font-medium py-2 rounded-lg text-sm transition-colors"
          >
            Sim
          </button>
          <button
            onClick={onCancel}
            className="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-medium py-2 rounded-lg text-sm transition-colors"
          >
            Não
          </button>
        </div>
      </div>
    </div>
  )
}

function Navbar() {
  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [showModal, setShowModal] = useState(false)

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
      isActive ? 'bg-green-600 text-white' : 'text-slate-300 hover:text-white hover:bg-slate-700'
    }`

  function handleConfirmSignOut() {
    signOut(auth)
    navigate('/ranking')
    setShowModal(false)
  }

  return (
    <>
      {showModal && (
        <SignOutModal onConfirm={handleConfirmSignOut} onCancel={() => setShowModal(false)} />
      )}
      <nav className="bg-slate-800 border-b border-slate-700 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-2 flex-wrap">
          <Link to="/" className="text-white font-bold text-lg mr-2 hover:text-green-400 transition-colors">⚽ Bolãozinho</Link>

          <NavLink to="/" className={linkClass} end>Home</NavLink>

          {user && (
            <>
              <NavLink to="/ranking" className={linkClass}>Ranking</NavLink>
              <NavLink to="/resultados" className={linkClass}>Resultados</NavLink>
              <NavLink to="/meus-palpites" className={linkClass}>Meus Palpites</NavLink>
              {isAdmin && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
            </>
          )}

          {user ? (
            <>
              <div className="ml-auto flex items-center gap-3">
                {user.displayName && (
                  <span className="text-white font-bold text-sm hidden sm:block">
                    {titleCase(user.displayName)}
                  </span>
                )}
                <button
                  onClick={() => setShowModal(true)}
                  className="bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-3 py-1.5 rounded-lg transition-colors"
                >
                  Sair
                </button>
              </div>
            </>
          ) : (
            <NavLink to="/login" className={({ isActive }) => `${linkClass({ isActive })} ml-auto`}>Entrar</NavLink>
          )}
        </div>
      </nav>
    </>
  )
}

function HomeOrRanking() {
  return <HomePage />
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <p className="text-slate-400 p-6">Carregando...</p>
  if (!user) return <Navigate to="/login" replace />
  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen bg-slate-900">
          <Navbar />
          <main className="max-w-4xl mx-auto px-4 py-6">
            <Routes>
              <Route path="/" element={<HomeOrRanking />} />
              <Route path="/ranking" element={<RequireAuth><RankingPage /></RequireAuth>} />
              <Route path="/resultados" element={<RequireAuth><ResultadosPage /></RequireAuth>} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/meus-palpites" element={
                <RequireAuth><MeusPalpitesPage /></RequireAuth>
              } />
              <Route path="/admin" element={<AdminPage />} />
            </Routes>
          </main>
        </div>
      </AuthProvider>
    </BrowserRouter>
  )
}

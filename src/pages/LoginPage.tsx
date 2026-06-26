import { useState } from 'react'
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from 'firebase/auth'
import { useNavigate } from 'react-router-dom'
import { auth } from '../lib/firebase'
import { createUserDoc } from '../lib/firestore'

type Mode = 'login' | 'register'

export default function LoginPage() {
  const [mode, setMode] = useState<Mode>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(e: React.SyntheticEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (mode === 'register') {
        const cred = await createUserWithEmailAndPassword(auth, email, password)
        await updateProfile(cred.user, { displayName: name.trim() })
        await createUserDoc(cred.user.uid, name.trim(), email)
      } else {
        await signInWithEmailAndPassword(auth, email, password)
      }
      navigate('/')
    } catch (err: unknown) {
      const code = (err as { code?: string }).code ?? ''
      if (code === 'auth/email-already-in-use') setError('Este email já está cadastrado.')
      else if (code === 'auth/invalid-credential') setError('Email ou senha incorretos.')
      else if (code === 'auth/weak-password') setError('Senha fraca — use ao menos 6 caracteres.')
      else setError('Algo deu errado. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  const tabClass = (m: Mode) =>
    `flex-1 py-2 text-sm font-medium transition-colors rounded-lg ${
      mode === m ? 'bg-green-600 text-white' : 'text-slate-400 hover:text-white'
    }`

  return (
    <div className="max-w-sm mx-auto mt-12">
      <div className="bg-slate-800 rounded-2xl p-8 border border-slate-700">
        <h1 className="text-white font-bold text-2xl mb-6 text-center">⚽ Bolãozinho da Copa</h1>

        <div className="flex gap-1 bg-slate-700 p-1 rounded-lg mb-6">
          <button className={tabClass('login')} onClick={() => { setMode('login'); setError('') }}>
            Entrar
          </button>
          <button className={tabClass('register')} onClick={() => { setMode('register'); setError('') }}>
            Criar conta
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="text-slate-400 text-xs block mb-1">Seu nome</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Como vai aparecer no ranking"
                className="w-full bg-slate-700 text-white rounded-lg px-3 py-2.5 border border-slate-600 focus:outline-none focus:border-green-500 text-sm"
                required
              />
            </div>
          )}
          <div>
            <label className="text-slate-400 text-xs block mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full bg-slate-700 text-white rounded-lg px-3 py-2.5 border border-slate-600 focus:outline-none focus:border-green-500 text-sm"
              required
            />
          </div>
          <div>
            <label className="text-slate-400 text-xs block mb-1">Senha</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full bg-slate-700 text-white rounded-lg px-3 py-2.5 border border-slate-600 focus:outline-none focus:border-green-500 text-sm"
              required
            />
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg transition-colors"
          >
            {loading ? '...' : mode === 'login' ? 'Entrar' : 'Criar conta'}
          </button>
        </form>
      </div>
    </div>
  )
}

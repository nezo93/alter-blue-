import React, { useState, useEffect } from 'react'
import { Truck } from 'lucide-react'
import { supabase } from './supabaseClient'
import LandingPage from './components/LandingPage'
import AuthScreen from './components/AuthScreen'
import Dashboard from './components/Dashboard'
import AdminDashboard from './components/AdminDashboard'

export default function App() {
  const [view, setView] = useState('landing')
  const [authMode, setAuthMode] = useState('register')
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    checkSession()
    const { data: sub } = supabase.auth.onAuthStateChange((_ev, session) => {
      if (session?.user) {
        fetchProfile(session.user.id)
      } else {
        setProfile(null)
        setView('landing')
        setLoading(false)
      }
    })
    return () => sub?.subscription?.unsubscribe()
  }, [])

  const checkSession = async () => {
    const { data } = await supabase.auth.getSession()
    if (data.session?.user) {
      await fetchProfile(data.session.user.id)
    } else {
      setLoading(false)
    }
  }

  const fetchProfile = async (userId) => {
    try {
      const { data, error } = await supabase
        .from('profiles').select('*')
        .eq('id', userId).single()
      if (error) throw error
      setProfile(data)
      setView(data.role === 'admin' ? 'admin' : 'dashboard')
    } catch (err) {
      console.error('profile error:', err)
    } finally {
      setLoading(false)
    }
  }

  const navigate = (target, mode) => {
    if (mode) setAuthMode(mode)
    setView(target)
  }

  const onAuthSuccess = async (userId) => {
    await fetchProfile(userId)
  }

  const logout = async () => {
    await supabase.auth.signOut()
    setProfile(null)
    setView('landing')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white" dir="rtl">
        <div className="text-center">
          <Truck size={48} className="animate-bounce text-sky-400 mx-auto mb-3" />
          <p className="text-sm font-bold">جاري تحميل المنصة...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans" dir="rtl">
      {view === 'landing' && (
        <LandingPage onNavigate={navigate} />
      )}

      {view === 'auth' && (
        <AuthScreen
          initialMode={authMode}
          onNavigate={navigate}
          onAuthSuccess={onAuthSuccess}
        />
      )}

      {view === 'dashboard' && profile && (
        <Dashboard
          profile={profile}
          onLogout={logout}
          onRefreshProfile={() => fetchProfile(profile.id)}
        />
      )}

      {view === 'admin' && (
        <AdminDashboard onNavigate={navigate} />
      )}
    </div>
  )
}

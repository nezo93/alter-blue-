import React, { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'

export default function App() {
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setLoading(false)
    })
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
        <p className="text-sm font-bold">جاري تحميل المنصة...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans" dir="rtl">
      <div className="flex flex-col items-center justify-center h-screen p-6">
        <h1 className="text-2xl font-black text-slate-900 mb-4">تريلا الذكية</h1>
        <p className="text-sm text-slate-500">المنصة تعمل بنجاح ✓</p>
      </div>
    </div>
  )
}

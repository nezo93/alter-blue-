import React, { useState } from 'react'
import { ArrowLeft, ArrowRight, AlertTriangle, Camera } from 'lucide-react'
import { supabase } from '../supabaseClient'

export default function AuthScreen({ initialMode, onNavigate, onAuthSuccess }) {
  const [authMode, setAuthMode] = useState(initialMode || 'register')
  const [role, setRole] = useState('customer')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    fullName: '', phone: '', email: '', password: '',
    vehicleType: 'medium', licenseFile: null, idCardFile: null, selfieFile: null
  })

  const [preview, setPreview] = useState({ license: null, idCard: null, selfie: null })

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleFile = (e, type) => {
    const file = e.target.files[0]
    if (!file) return
    setForm({ ...form, [type + 'File']: file })
    setPreview({ ...preview, [type]: URL.createObjectURL(file) })
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const { data, error: err } = await supabase.auth.signInWithPassword({
        email: form.email, password: form.password
      })
      if (err) throw err
      onAuthSuccess(data.user.id)
    } catch (err) {
      setError(err.message === 'Invalid login credentials'
        ? 'البريد أو كلمة المرور غير صحيحة'
        : err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      if (role === 'driver' && (!form.licenseFile || !form.idCardFile || !form.selfieFile)) {
        throw new Error('يرجى إرفاق جميع صور السائق (سيلفي، رخصة، هوية)')
      }

      const { data: auth, error: authErr } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
      })
      if (authErr) throw authErr
      const userId = auth.user.id

      let licenseUrl = '', idCardUrl = '', selfieUrl = ''

      if (role === 'driver') {
        const lExt = form.licenseFile.name.split('.').pop()
        const lPath = `drivers/${userId}/license.${lExt}`
        const { error: lErr } = await supabase.storage.from('driver-documents')
          .upload(lPath, form.licenseFile, { upsert: true })
        if (lErr) throw lErr
        const { data: lRes } = supabase.storage.from('driver-documents').getPublicUrl(lPath)
        licenseUrl = lRes.publicUrl

        const iExt = form.idCardFile.name.split('.').pop()
        const iPath = `drivers/${userId}/idcard.${iExt}`
        const { error: iErr } = await supabase.storage.from('driver-documents')
          .upload(iPath, form.idCardFile, { upsert: true })
        if (iErr) throw iErr
        const { data: iRes } = supabase.storage.from('driver-documents').getPublicUrl(iPath)
        idCardUrl = iRes.publicUrl

        const sExt = form.selfieFile.name.split('.').pop()
        const sPath = `drivers/${userId}/selfie.${sExt}`
        const { error: sErr } = await supabase.storage.from('driver-documents')
          .upload(sPath, form.selfieFile, { upsert: true })
        if (sErr) throw sErr
        const { data: sRes } = supabase.storage.from('driver-documents').getPublicUrl(sPath)
        selfieUrl = sRes.publicUrl
      }

      const { error: profErr } = await supabase.from('profiles').insert([{
        id: userId,
        full_name: form.fullName,
        phone: form.phone,
        email: form.email,
        role: role,
        is_verified: role === 'customer',
        driver_status: role === 'customer' ? 'approved' : 'pending',
        license_url: licenseUrl,
        id_card_url: idCardUrl,
        selfie_url: selfieUrl,
      }])
      if (profErr) throw profErr

      if (role === 'driver') {
        await supabase.from('vehicles').insert([{
          driver_id: userId,
          v_type: form.vehicleType,
          plate_number: 'قيد المراجعة',
        }])
      }

      onAuthSuccess(userId)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex-1 flex flex-col justify-center items-center p-4 min-h-screen">
      <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-slate-200 shadow-xl">

        <button
          onClick={() => onNavigate('landing')}
          className="text-xs text-slate-400 hover:text-slate-700 font-bold mb-4 inline-flex items-center gap-1"
        >
          <ArrowLeft size={14} className="rotate-180" />
          العودة للرئيسية
        </button>

        <div className="text-center mb-6">
          <h2 className="text-2xl font-black text-slate-900 mb-1">
            {authMode === 'register' ? 'تسجيل حساب جديد' : 'تسجيل الدخول'}
          </h2>
          <p className="text-xs text-slate-500">
            {authMode === 'register'
              ? 'اختر صفتك في المنصة وأدخل بياناتك'
              : 'أهلاً بك مجدداً! ادخل بيانات حسابك'}
          </p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs p-3 rounded-xl mb-4 font-bold flex items-center gap-2">
            <AlertTriangle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {authMode === 'register' && (
          <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-2xl mb-5">
            <button
              type="button"
              onClick={() => setRole('customer')}
              className={`py-2.5 rounded-xl text-xs font-bold transition-all ${role === 'customer' ? 'bg-white text-sky-600 shadow-sm' : 'text-slate-600'}`}
            >
              عميل (شاحن)
            </button>
            <button
              type="button"
              onClick={() => setRole('driver')}
              className={`py-2.5 rounded-xl text-xs font-bold transition-all ${role === 'driver' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-600'}`}
            >
              سائق (ناقل)
            </button>
          </div>
        )}

        <form onSubmit={authMode === 'register' ? handleRegister : handleLogin} className="space-y-4">

          {authMode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {role === 'driver' ? 'الاسم الرباعي (كما في الأوراق الثبوتية)' : 'الاسم الكامل'}
                </label>
                <input
                  type="text" name="fullName" required
                  value={form.fullName} onChange={handleChange}
                  placeholder={role === 'driver' ? 'محمد أحمد إبراهيم علي' : 'محمد أحمد'}
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">رقم الهاتف</label>
                <input
                  type="tel" name="phone" required
                  value={form.phone} onChange={handleChange}
                  placeholder="0912345678"
                  className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-sky-500"
                />
              </div>
              {role === 'driver' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">نوع المركبة</label>
                  <select
                    name="vehicleType" value={form.vehicleType} onChange={handleChange}
                    className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-sky-500 bg-white"
                  >
                    <option value="light">خفيفة (وانيت / بوكس)</option>
                    <option value="medium">متوسطة (دفار / 5-10 طن)</option>
                    <option value="heavy">ثقيلة (تريلا / قلاب)</option>
                  </select>
                </div>
              )}
            </>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">البريد الإلكتروني</label>
            <input
              type="email" name="email" required
              value={form.email} onChange={handleChange}
              placeholder="name@example.com"
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">كلمة المرور</label>
            <input
              type="password" name="password" required minLength={6}
              value={form.password} onChange={handleChange}
              placeholder="••••••••"
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-sky-500"
            />
          </div>

          {authMode === 'register' && role === 'driver' && (
            <div className="space-y-4 pt-3 border-t border-slate-100">
              <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl text-[11px] text-amber-800">
                ⚠️ يتطلب توثيق السائق مطابقة ثلاثية (سيلفي، رخصة، هوية)
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                  <Camera size={14} className="text-sky-600" />
                  صورة شخصية (سيلفي)
                </label>
                <input
                  type="file" accept="image/*" required
                  onChange={(e) => handleFile(e, 'selfie')}
                  className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-sky-50 file:text-sky-700"
                />
                {preview.selfie && (
                  <div className="mt-2 rounded-xl overflow-hidden border border-slate-200 h-24">
                    <img src={preview.selfie} className="w-full h-full object-cover" alt="سيلفي" />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">رخصة القيادة</label>
                <input
                  type="file" accept="image/*" required
                  onChange={(e) => handleFile(e, 'license')}
                  className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700"
                />
                {preview.license && (
                  <div className="mt-2 rounded-xl overflow-hidden border border-slate-200 h-24">
                    <img src={preview.license} className="w-full h-full object-cover" alt="رخصة" />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">البطاقة القومية / الهوية</label>
                <input
                  type="file" accept="image/*" required
                  onChange={(e) => handleFile(e, 'idCard')}
                  className="w-full text-xs text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-emerald-50 file:text-emerald-700"
                />
                {preview.idCard && (
                  <div className="mt-2 rounded-xl overflow-hidden border border-slate-200 h-24">
                    <img src={preview.idCard} className="w-full h-full object-cover" alt="هوية" />
                  </div>
                )}
              </div>
            </div>
          )}

          <button
            type="submit" disabled={loading}
            className="w-full bg-sky-600 hover:bg-sky-700 text-white font-extrabold py-3.5 rounded-2xl text-xs transition-all shadow-md flex items-center justify-center gap-2 mt-4 disabled:opacity-50"
          >
            {loading ? 'جاري المعالجة...' : authMode === 'register' ? 'إنشاء الحساب' : 'تسجيل الدخول'}
            <ArrowRight size={16} />
          </button>
        </form>

        <div className="text-center mt-6 pt-4 border-t border-slate-100">
          {authMode === 'register' ? (
            <p className="text-xs text-slate-500">
              هل لديك حساب؟{' '}
              <button onClick={() => { setAuthMode('login'); setError('') }} className="text-sky-600 font-bold hover:underline">
                تسجيل الدخول
              </button>
            </p>
          ) : (
            <p className="text-xs text-slate-500">
              ليس لديك حساب؟{' '}
              <button onClick={() => { setAuthMode('register'); setError('') }} className="text-sky-600 font-bold hover:underline">
                إنشاء حساب جديد
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

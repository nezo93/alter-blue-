import React, { useState } from 'react'
import { Truck, LogOut, Clock, CheckCircle, UserX, Ban, RefreshCw } from 'lucide-react'
import { supabase } from '../supabaseClient'

export default function Dashboard({ profile, onLogout, onRefreshProfile }) {
  const [loading, setLoading] = useState(false)

  const isDriverPending = profile.role === 'driver' && (!profile.is_verified || profile.driver_status !== 'approved')

  const handleReupload = async (file, type) => {
    if (!file || !profile) return
    setLoading(true)
    try {
      const ext = file.name.split('.').pop()
      const path = `drivers/${profile.id}/${type}.${ext}`
      const { error: upErr } = await supabase.storage.from('driver-documents')
        .upload(path, file, { upsert: true })
      if (upErr) throw upErr
      const { data: res } = supabase.storage.from('driver-documents').getPublicUrl(path)

      const field = type === 'license' ? 'license_url' : type === 'idcard' ? 'id_card_url' : 'selfie_url'
      await supabase.from('profiles').update({
        [field]: res.publicUrl,
        driver_status: 'pending',
        rejection_reason: null,
      }).eq('id', profile.id)

      alert('تم التحديث بنجاح، مستنداتك قيد المراجعة مجدداً')
      onRefreshProfile()
    } catch (err) {
      alert('خطأ: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex-1 flex flex-col min-h-screen">
      <header className="bg-white border-b border-slate-200 px-6 py-4 sticky top-0 z-30 shadow-sm">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-sky-600 text-white p-2 rounded-xl"><Truck size={22} /></div>
            <span className="font-black text-slate-900">تريلا الذكية</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-left">
              <p className="text-xs font-bold text-slate-900">{profile.full_name}</p>
              <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-bold">
                {profile.role === 'customer' ? 'عميل شاحن' : 'كابتن شاحنة'}
              </span>
            </div>
            <button onClick={onLogout}
              className="bg-rose-50 text-rose-600 hover:bg-rose-100 px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5">
              <LogOut size={14} /> خروج
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto p-6 flex flex-col justify-center">

        {isDriverPending ? (
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm text-center">

            {profile.driver_status === 'rejected' ? (
              <>
                <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <UserX size={32} />
                </div>
                <h2 className="text-xl font-black text-rose-900 mb-2">تم رفض طلب التوثيق</h2>
                {profile.rejection_reason && (
                  <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl max-w-lg mx-auto mb-6 text-xs text-rose-800 font-bold">
                    📌 سبب الرفض: {profile.rejection_reason}
                  </div>
                )}
              </>
            ) : profile.driver_status === 'suspended' ? (
              <>
                <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Ban size={32} />
                </div>
                <h2 className="text-xl font-black text-rose-900 mb-2">تم تجميد الحساب</h2>
                {profile.rejection_reason && (
                  <div className="bg-rose-50 border border-rose-200 p-4 rounded-2xl max-w-lg mx-auto mb-6 text-xs text-rose-800 font-bold">
                    📌 السبب: {profile.rejection_reason}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Clock size={32} className="animate-pulse" />
                </div>
                <h2 className="text-xl font-black text-slate-900 mb-2">مستنداتك قيد التدقيق</h2>
                <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl max-w-lg mx-auto mb-6 text-xs text-amber-900">
                  سيتم مطابقة السيلفي مع الرخصة والهوية وتفعيل حسابك خلال 24 ساعة.
                </div>
              </>
            )}

            <div className="flex flex-col sm:flex-row justify-center gap-3 mb-8 opacity-50 cursor-not-allowed">
              <button disabled className="bg-slate-200 text-slate-500 font-bold text-xs px-6 py-3 rounded-xl">
                البحث عن شحنات (معطل)
              </button>
              <button disabled className="bg-slate-200 text-slate-500 font-bold text-xs px-6 py-3 rounded-xl">
                استقبال الطلبات (معطل)
              </button>
            </div>

            <div className="border-t border-slate-100 pt-6 max-w-md mx-auto text-right">
              <p className="text-xs font-bold text-slate-700 mb-3 flex items-center gap-1">
                <RefreshCw size={14} className="text-sky-600" />
                إعادة رفع المستندات:
              </p>
              <div className="space-y-3">
                <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-xs text-slate-600">الصورة الشخصية (سيلفي)</span>
                  <label className="bg-white border border-slate-300 text-slate-700 text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer">
                    تعديل
                    <input type="file" accept="image/*" className="hidden" disabled={loading}
                      onChange={(e) => handleReupload(e.target.files[0], 'selfie')} />
                  </label>
                </div>
                <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-xs text-slate-600">رخصة القيادة</span>
                  <label className="bg-white border border-slate-300 text-slate-700 text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer">
                    تعديل
                    <input type="file" accept="image/*" className="hidden" disabled={loading}
                      onChange={(e) => handleReupload(e.target.files[0], 'license')} />
                  </label>
                </div>
                <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200">
                  <span className="text-xs text-slate-600">الهوية الشخصية</span>
                  <label className="bg-white border border-slate-300 text-slate-700 text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer">
                    تعديل
                    <input type="file" accept="image/*" className="hidden" disabled={loading}
                      onChange={(e) => handleReupload(e.target.files[0], 'idcard')} />
                  </label>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm text-center">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <CheckCircle size={32} />
            </div>
            <h2 className="text-2xl font-black text-slate-900 mb-2">
              مرحباً بك، {profile.full_name}!
            </h2>
            <p className="text-xs text-slate-500 mb-6">
              {profile.role === 'customer'
                ? 'أنت جاهز الآن لطلب شحنات جديدة والتفاوض مع السائقين.'
                : 'حسابك موثق! يمكنك الآن استقبال طلبات الشحن.'}
            </p>
            <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 inline-block text-right text-xs space-y-2 min-w-[260px]">
              <p><span className="font-bold">الهاتف:</span> {profile.phone || 'غير مسجل'}</p>
              <p><span className="font-bold">البريد:</span> {profile.email}</p>
              <p><span className="font-bold">الحالة:</span> <span className="text-emerald-600 font-bold">موثق ✓</span></p>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

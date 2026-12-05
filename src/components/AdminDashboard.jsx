import React, { useState, useEffect } from 'react'
import {
  ShieldAlert, RefreshCw, ZoomIn, Send, UserCheck, UserX,
  MessageCircle, Search, Ban, Clock, CheckCircle,
  Phone, Mail, X, Truck
} from 'lucide-react'
import { supabase } from '../supabaseClient'

function EyeIcon({ size = 14 }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size}
      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export default function AdminDashboard({ onNavigate }) {
  const [drivers, setDrivers] = useState([])
  const [tab, setTab] = useState('pending')
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState(null)
  const [rejectTpl, setRejectTpl] = useState('')
  const [customR, setCustomR] = useState('')
  const [showR, setShowR] = useState(false)
  const [zoom, setZoom] = useState(null)
  const [ld, setLd] = useState(false)

  const tpls = [
    'صورة الرخصة غير واضحة',
    'الهوية منتهية أو غير مكتملة',
    'السيلفي غير مطابق للهوية',
    'المستندات لا تخص صاحب الطلب',
    'سبب مخصص...'
  ]

  useEffect(() => { load() }, [])

  const load = async () => {
    setLd(true)
    try {
      const { data, error } = await supabase
        .from('profiles').select('*')
        .eq('role', 'driver')
        .order('created_at', { ascending: false })
      if (error) throw error
      setDrivers(data || [])
    } catch (e) { console.error(e) }
    finally { setLd(false) }
  }

  const approve = async (id) => {
    setLd(true)
    try {
      const { error } = await supabase.from('profiles')
        .update({ is_verified: true, driver_status: 'approved', rejection_reason: null })
        .eq('id', id)
      if (error) throw error
      alert('تم الاعتماد')
      setSelected(null); load()
    } catch (e) { alert(e.message) }
    finally { setLd(false) }
  }

  const reject = async (id) => {
    const r = rejectTpl === 'سبب مخصص...' ? customR : rejectTpl
    if (!r?.trim()) { alert('حدد السبب'); return }
    setLd(true)
    try {
      const { error } = await supabase.from('profiles')
        .update({ is_verified: false, driver_status: 'rejected', rejection_reason: r })
        .eq('id', id)
      if (error) throw error
      alert('تم الرفض')
      setShowR(false); setSelected(null); setRejectTpl(''); setCustomR(''); load()
    } catch (e) { alert(e.message) }
    finally { setLd(false) }
  }

  const suspend = async (id) => {
    const r = prompt('سبب التجميد:')
    if (!r) return
    setLd(true)
    try {
      const { error } = await supabase.from('profiles')
        .update({ is_verified: false, driver_status: 'suspended', rejection_reason: r })
        .eq('id', id)
      if (error) throw error
      alert('تم التجميد')
      setSelected(null); load()
    } catch (e) { alert(e.message) }
    finally { setLd(false) }
  }

  const wa = (d) => {
    if (!d.phone) { alert('لا يوجد رقم'); return }
    let p = d.phone.replace(/[^0-9]/g, '')
    if (p.startsWith('0')) p = '249' + p.slice(1)
    window.open(`https://wa.me/${p}?text=${encodeURIComponent(`مرحباً كابتن ${d.full_name}، معك إدارة تريلا الذكية.`)}`, '_blank')
  }

  const flt = drivers.filter(d => {
    const tm = tab === 'pending'
      ? (d.driver_status === 'pending' || (!d.is_verified && d.driver_status !== 'rejected' && d.driver_status !== 'suspended'))
      : tab === 'approved'
      ? (d.driver_status === 'approved' || d.is_verified)
      : (d.driver_status === 'rejected' || d.driver_status === 'suspended')
    const sm = !search ||
      (d.full_name?.toLowerCase().includes(search.toLowerCase())) ||
      (d.phone?.includes(search)) ||
      (d.email?.toLowerCase().includes(search.toLowerCase()))
    return tm && sm
  })

  const st = {
    p: drivers.filter(d => d.driver_status === 'pending' || (!d.is_verified && d.driver_status !== 'rejected' && d.driver_status !== 'suspended')).length,
    a: drivers.filter(d => d.driver_status === 'approved' || d.is_verified).length,
    r: drivers.filter(d => d.driver_status === 'rejected' || d.driver_status === 'suspended').length
  }

  return (    <div className="flex-1 flex flex-col bg-slate-100 min-h-screen">
      <header className="bg-slate-900 text-white px-6 py-4 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-amber-500 p-2 rounded-xl text-slate-950"><ShieldAlert size={22} /></div>
            <div>
              <h1 className="text-base font-black">لوحة الإشراف</h1>
              <p className="text-[10px] text-slate-400">توثيق السائقين</p>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={load} className="bg-slate-800 text-slate-300 text-xs px-3 py-1.5 rounded-lg flex items-center gap-1">
              <RefreshCw size={14} className={ld ? 'animate-spin' : ''} /> تحديث
            </button>
            <button onClick={() => onNavigate('landing')} className="bg-rose-600 text-white text-xs font-bold px-3 py-1.5 rounded-lg">إغلاق</button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl w-full mx-auto p-6 space-y-6">
        <div className="grid grid-cols-3 gap-4">
          <button onClick={() => setTab('pending')} className={`p-4 rounded-2xl border text-right ${tab==='pending'?'bg-amber-50 border-amber-300':'bg-white border-slate-200'}`}>
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-500">بانتظار التدقيق</span>
              <Clock size={16} className="text-amber-500" />
            </div>
            <p className="text-2xl font-black mt-1">{st.p}</p>
          </button>
          <button onClick={() => setTab('approved')} className={`p-4 rounded-2xl border text-right ${tab==='approved'?'bg-emerald-50 border-emerald-300':'bg-white border-slate-200'}`}>
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-500">معتمدون</span>
              <CheckCircle size={16} className="text-emerald-500" />
            </div>
            <p className="text-2xl font-black mt-1">{st.a}</p>
          </button>
          <button onClick={() => setTab('rejected')} className={`p-4 rounded-2xl border text-right ${tab==='rejected'?'bg-rose-50 border-rose-300':'bg-white border-slate-200'}`}>
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-slate-500">مرفوضون/مجمدون</span>
              <UserX size={16} className="text-rose-500" />
            </div>
            <p className="text-2xl font-black mt-1">{st.r}</p>
          </button>
        </div>

        <div className="bg-white p-4 rounded-2xl border flex flex-col sm:flex-row justify-between gap-3">
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button onClick={() => setTab('pending')} className={`px-4 py-2 text-xs font-bold rounded-lg ${tab==='pending'?'bg-white shadow-sm':'text-slate-500'}`}>قيد التدقيق</button>
            <button onClick={() => setTab('approved')} className={`px-4 py-2 text-xs font-bold rounded-lg ${tab==='approved'?'bg-white shadow-sm':'text-slate-500'}`}>المعتمدون</button>
            <button onClick={() => setTab('rejected')} className={`px-4 py-2 text-xs font-bold rounded-lg ${tab==='rejected'?'bg-white shadow-sm':'text-slate-500'}`}>مرفوضون</button>
          </div>
          <div className="relative">
            <Search size={14} className="absolute right-3 top-2 text-slate-400" />
            <input value={search} onChange={e=>setSearch(e.target.value)}
              placeholder="ابحث بالاسم أو الهاتف..."
              className="bg-slate-50 border rounded-xl pr-8 pl-3 py-2 text-xs w-48 focus:outline-none focus:border-sky-500" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 text-slate-500 font-bold border-b">
              <tr>
                <th className="p-3">الاسم</th>
                <th className="p-3">الهاتف</th>
                <th className="p-3">البريد</th>
                <th className="p-3">الحالة</th>
                <th className="p-3 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {flt.length===0
                ? <tr><td colSpan="5" className="p-6 text-center text-slate-400">لا توجد سجلات</td></tr>
                : flt.map(d => (
                  <tr key={d.id} className="hover:bg-slate-50">
                    <td className="p-3 font-bold text-slate-900">{d.full_name}</td>
                    <td className="p-3 font-mono">{d.phone||'-'}</td>
                    <td className="p-3 font-mono text-[10px] text-slate-500">{d.email}</td>
                    <td className="p-3">
                      {d.is_verified||d.driver_status==='approved'
                        ? <span className="text-emerald-600 font-bold">معتمد</span>
                        : d.driver_status==='rejected'
                        ? <span className="text-rose-600 font-bold">مرفوض</span>
                        : d.driver_status==='suspended'
                        ? <span className="text-rose-600 font-bold">مجمد</span>
                        : <span className="text-amber-600 font-bold">قيد التدقيق</span>}
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex justify-center gap-2">
                        <button onClick={()=>wa(d)} className="bg-emerald-50 text-emerald-600 p-2 rounded-xl" title="واتساب">
                          <MessageCircle size={14}/>
                        </button>
                        <button onClick={()=>{setSelected(d);setShowR(false)}}
                          className="bg-sky-600 text-white px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1">
                          <EyeIcon/> معاينة
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </main>      {selected && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={()=>setSelected(null)}>
          <div className="bg-white max-w-4xl w-full max-h-[90vh] rounded-2xl overflow-hidden flex flex-col" onClick={e=>e.stopPropagation()}>
            <div className="p-4 border-b bg-slate-50 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-sky-100 text-sky-600 rounded-xl flex items-center justify-center"><Truck size={18}/></div>
                <div>
                  <h3 className="font-black text-sm text-slate-900">{selected.full_name}</h3>
                  <p className="text-xs text-slate-500">{selected.phone} | {selected.email}</p>
                </div>
              </div>
              <button onClick={()=>{setSelected(null);setShowR(false)}} className="text-slate-400 hover:text-slate-700"><X size={20}/></button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="text-center">
                  <p className="text-xs font-bold text-sky-700 mb-1.5">1. السيلفي</p>
                  <div className="h-36 bg-slate-100 rounded-xl overflow-hidden relative">
                    {selected.selfie_url
                      ? <><img src={selected.selfie_url} className="w-full h-full object-cover"/>
                        <button onClick={()=>setZoom(selected.selfie_url)} className="absolute inset-0 bg-black/30 text-white flex items-center justify-center opacity-0 hover:opacity-100 transition-all"><ZoomIn size={20}/></button></>
                      : <span className="text-xs text-slate-400 flex h-full items-center justify-center">غير متوفرة</span>}
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-xs font-bold text-slate-700 mb-1.5">2. الهوية</p>
                  <div className="h-36 bg-slate-100 rounded-xl overflow-hidden relative">
                    {selected.id_card_url
                      ? <><img src={selected.id_card_url} className="w-full h-full object-cover"/>
                        <button onClick={()=>setZoom(selected.id_card_url)} className="absolute inset-0 bg-black/30 text-white flex items-center justify-center opacity-0 hover:opacity-100 transition-all"><ZoomIn size={20}/></button></>
                      : <span className="text-xs text-slate-400 flex h-full items-center justify-center">غير متوفرة</span>}
                  </div>
                </div>
                <div className="text-center">
                  <p className="text-xs font-bold text-slate-700 mb-1.5">3. الرخصة</p>
                  <div className="h-36 bg-slate-100 rounded-xl overflow-hidden relative">
                    {selected.license_url
                      ? <><img src={selected.license_url} className="w-full h-full object-cover"/>
                        <button onClick={()=>setZoom(selected.license_url)} className="absolute inset-0 bg-black/30 text-white flex items-center justify-center opacity-0 hover:opacity-100 transition-all"><ZoomIn size={20}/></button></>
                      : <span className="text-xs text-slate-400 flex h-full items-center justify-center">غير متوفرة</span>}
                  </div>
                </div>
              </div>

              {selected.rejection_reason && (
                <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl text-xs text-amber-900 font-bold">
                  📌 ملاحظة سابقة: {selected.rejection_reason}
                </div>
              )}

              {showR && (
                <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl space-y-3">
                  <label className="text-xs font-bold text-rose-900 block">اختر سبب الرفض:</label>
                  <select value={rejectTpl} onChange={e=>setRejectTpl(e.target.value)}
                    className="w-full border border-rose-200 rounded-xl p-2 text-xs bg-white">
                    <option value="">-- اختر --</option>
                    {tpls.map((t,i)=><option key={i} value={t}>{t}</option>)}
                  </select>
                  {rejectTpl==='سبب مخصص...' && (
                    <textarea rows="2" value={customR} onChange={e=>setCustomR(e.target.value)}
                      placeholder="اكتب السبب هنا..." className="w-full border border-rose-200 rounded-xl p-2 text-xs"/>
                  )}
                  <div className="flex justify-end gap-2">
                    <button onClick={()=>setShowR(false)} className="text-xs text-slate-600 px-3 py-1.5">إلغاء</button>
                    <button onClick={()=>reject(selected.id)} disabled={ld}
                      className="bg-rose-600 text-white text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1 disabled:opacity-50">
                      <Send size={12}/> تأكيد الرفض
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t flex flex-col sm:flex-row justify-between items-center gap-3">
              <button onClick={()=>wa(selected)}
                className="text-emerald-700 bg-emerald-50 border border-emerald-200 text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-2">
                <MessageCircle size={14}/> واتساب
              </button>
              <div className="flex gap-2">
                {selected.is_verified && selected.driver_status==='approved' && (
                  <button onClick={()=>suspend(selected.id)}
                    className="bg-slate-200 hover:bg-rose-100 text-slate-700 text-xs font-bold px-4 py-2 rounded-xl">
                    تجميد
                  </button>
                )}
                {!showR && !selected.is_verified && (
                  <button onClick={()=>setShowR(true)}
                    className="bg-white border border-rose-200 text-rose-600 text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-1">
                    <UserX size={14}/> رفض
                  </button>
                )}
                {(!selected.is_verified || selected.driver_status!=='approved') && (
                  <button onClick={()=>approve(selected.id)} disabled={ld}
                    className="bg-emerald-600 text-white text-xs font-bold px-5 py-2 rounded-xl flex items-center gap-1 disabled:opacity-50">
                    <UserCheck size={14}/> اعتماد وتفعيل
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
          {zoom && (
        <div className="fixed inset-0 bg-black/90 z-[60] flex items-center justify-center p-4 cursor-pointer" onClick={()=>setZoom(null)}>
          <div className="relative max-w-3xl max-h-[85vh]">
            <img src={zoom} className="max-w-full max-h-[85vh] object-contain rounded-xl" />
            <p className="absolute top-3 right-3 bg-black/70 text-white text-xs px-3 py-1 rounded-full">انقر للإغلاق</p>
          </div>
        </div>
      )}
    </div>
  )
}

import React, { useState } from 'react';
import { ArrowLeft, AlertTriangle, Camera, ArrowRight } from 'lucide-react';
import { supabase } from '../supabaseClient';

export default function AuthScreen({ initialMode = 'login', onNavigate, onAuthSuccess }) {
  const [authMode, setAuthMode] = useState(initialMode); // 'login', 'register'
  const [role, setRole] = useState('customer'); // 'customer', 'driver'
  const [actionLoading, setActionLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // حقلاته المبسطة: الاسم، الهاتف، الإيميل، كلمة المرور فقط
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    password: '',
  });

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // عملية تسجيل الدخول
  const handleLogin = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setErrorMsg('');

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password
      });

      if (error) throw error;
      if (onAuthSuccess) onAuthSuccess(data.user.id);
    } catch (err) {
      setErrorMsg(err.message === 'Invalid login credentials'
        ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة'
        : err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // عملية إنشاء حساب جديد
  const handleRegister = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setErrorMsg('');

    try {
      // لا نطلب رفع الصور الآن، يتم التسجيل بالبيانات الأساسية فقط
      const { data, error } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
      });

      if (error) throw error;
      const userId = authData.user.id;

      // حفظ البيانات الأساسية في جدول profiles
      // نترك مجالات المستندات فارغة (null) لتتم إضافتها لاحقًا
      const { error: profErr } = await supabase.from('profiles').insert([{
        id: userId,
        full_name: formData.fullName,
        phone: formData.phone,
        email: formData.email,
        role: role,
        is_verified: role === 'customer', // العملاء يُفعّلون فورًا
        license_url: null,      // سيتم إضافته لاحقًا
        id_card_url: null,      // سيتم إضافته لاحقًا
        selfie_url: null,       // سيتم إضافته لاحقًا
      }]);

      if (profErr) throw profErr;

      if (onAuthSuccess) onAuthSuccess(userId);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-center items-center p-4">
      <div className="max-w-md w-full bg-white p-8 rounded-3xl border border-slate-200 shadow-xl shadow-slate-200/50">
        
        {/* زر العودة للرئيسية */}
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
              ? 'املأ البيانات أدناه للإنضمام للمنصة'
              : 'أهلاً بك مجدداً! أدخل بيانات دخولك'}
          </p>
        </div>

        {/* رسالة الخطأ */}
        {errorMsg && (
          <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs p-3 rounded-xl mb-4 font-bold flex items-center gap-2">
            <AlertTriangle size={16} className="shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* تبديل نوع الحساب (اختياري) */}
        {authMode === 'register' && (
          <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-2xl mb-5">
            <button
              type="button"
              onClick={() => setRole('customer')}
              className={`py-2.5 rounded-xl text-xs font-bold transition-all ${role === 'customer' ? 'bg-white text-sky-600 shadow-sm' : 'text-slate-600'}`}
            >
              عميل (الشاحن)
            </button>
            <button
              type="button"
              onClick={() => setRole('driver')}
              className={`py-2.5 rounded-xl text-xs font-bold transition-all ${role === 'driver' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-600'}`}
            >
              سائق (الناقل)
            </button>
          </div>
        )}

        {/* النموذج المبسط: الاسم، الهاتف، الإيميل، كلمة المرور */}
        <form onSubmit={authMode === 'register' ? handleRegister : handleLogin} className="space-y-4">
          
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">الاسم الكامل</label>
            <input
              type="text" 
              name="fullName"
              required
              value={formData.fullName}
              onChange={handleInputChange}
              placeholder="اسم كامل"
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">رقم الهاتف (مفتاح التواصل)</label>
            <input
              type="tel" 
              name="phone"
              required
              value={formData.phone}
              onChange={handleInputChange}
              placeholder="0912345678"
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">البريد الإلكتروني</label>
            <input
              type="email" 
              name="email"
              required
              value={formData.email}
              onChange={handleInputChange}
              placeholder="name@example.com"
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-sky-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">كلمة المرور</label>
            <input
              type="password" 
              name="password"
              required minLength={6}
              value={formData.password}
              onChange={handleInputChange}
              placeholder="••••••••"
              className="w-full border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-sky-500"
            />
          </div>

          {/* تم إزالة حقول upload الصور (السيلفي، الرخصة، الهوية) من هذه الشاشة */}
          {/* سيتم Uploadها في صفحة/profile منفصلة لاحقًا */}

          <button
            type="submit"
            disabled={actionLoading}
            className="w-full bg-sky-600 hover:bg-sky-700 text-white font-extrabold py-3.5 rounded-2xl text-xs transition-all shadow-md flex items-center justify-center gap-2 mt-4"
          >
            {actionLoading ? 'جاري المعالجة...' : authMode === 'register' ? 'إنشاء الحساب' : 'تسجيل الدخول'}
            <ArrowRight size={16} />
          </button>
        </form>

        {/* التبديل بين التسجيل والدخول */}
        <div className="text-center mt-6 pt-4 border-t border-slate-100">
          {authMode === 'register' ? (
            <p className="text-xs text-slate-500">
              هل لديك حساب بالفعل؟{' '}
              <button 
                onClick={() => { setAuthMode('login'); setErrorMsg(''); }}
                className="text-sky-600 font-extrabold hover:underline"
              >
                تسجيل الدخول
              </button>
            </p>
          ) : (
            <p className="text-xs text-slate-500">
              ليس لديك حساب بعد؟{' '}
              <button 
                onClick={() => { setAuthMode('register'); setErrorMsg(''); }}
                className="text-sky-600 font-extrabold hover:underline"
              >
                تسجيل حساب جديد
              </button>
            </p>
          )}
        </div>

      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Sparkles, Shield, Lock, Mail, ArrowRight, UserCheck, ArrowLeft } from 'lucide-react';
import { useSalon } from '../../context/SalonContext';

export default function AdminLoginPage() {
  const { login } = useSalon();
  const navigate = useNavigate();

  const [email, setEmail] = useState('admin@aurasalon.in');
  const [password, setPassword] = useState('salonadmin2026');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const res = login(email, password);
    if (res.success) {
      // Check if logged in with common staff credentials
      if (email.toLowerCase().includes('staff') || email.toLowerCase() === 'staff@aurasalon.in') {
        navigate('/staff/attendance');
      } else {
        navigate('/admin');
      }
    } else {
      setError('Invalid email or password.');
    }
  };

  const handleQuickLogin = (roleEmail) => {
    login(roleEmail, 'salonadmin2026');
    if (roleEmail.includes('staff')) {
      navigate('/staff/attendance');
    } else {
      navigate('/admin');
    }
  };

  return (
    <div className="min-h-screen bg-charcoal-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/3 w-96 h-96 bg-gold-400/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/3 w-96 h-96 bg-gold-600/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-md w-full bg-charcoal-900 border border-gold-400/30 rounded-3xl p-8 sm:p-10 shadow-2xl relative z-10 text-sand-100 space-y-6">
        {/* Brand header */}
        <div className="text-center space-y-3">
          <div className="w-14 h-14 rounded-full bg-charcoal-950 border border-gold-400/60 flex items-center justify-center mx-auto shadow-inner">
            <Sparkles className="w-7 h-7 text-gold-400" />
          </div>
          <h1 className="font-serif text-3xl font-bold tracking-widest text-white uppercase">
            AURA
          </h1>
          <p className="text-xs uppercase tracking-[0.25em] text-gold-400 font-semibold">
            Administrative Management Portal
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/50 text-red-300 text-xs text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wider font-semibold text-charcoal-400 mb-1">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-charcoal-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-charcoal-950 border border-charcoal-700 rounded-xl text-xs text-white focus:outline-none focus:border-gold-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider font-semibold text-charcoal-400 mb-1">
              Security Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-charcoal-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 bg-charcoal-950 border border-charcoal-700 rounded-xl text-xs text-white focus:outline-none focus:border-gold-400"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3.5 rounded-full bg-gold-500 hover:bg-gold-400 text-charcoal-950 font-bold text-xs uppercase tracking-widest transition-all shadow-lg flex items-center justify-center space-x-2 mt-2"
          >
            <span>Sign In to Console</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* 1-Click Instant Demo Login Buttons */}
        <div className="pt-4 border-t border-charcoal-800 space-y-2">
          <span className="text-[10px] uppercase tracking-wider text-charcoal-400 block text-center font-semibold">
            Instant 1-Click Fast Access:
          </span>
          <button
            type="button"
            onClick={() => handleQuickLogin('admin@aurasalon.in')}
            className="w-full py-2.5 px-3 rounded-xl bg-charcoal-800 hover:bg-charcoal-700 text-gold-300 text-xs font-semibold tracking-wide border border-charcoal-700 transition flex items-center justify-center space-x-1.5"
          >
            <Shield className="w-3.5 h-3.5 text-gold-400" />
            <span>Super Admin</span>
          </button>

          {/* Dedicated Staff Face Attendance Quick Link */}
          <button
            type="button"
            onClick={() => {
              setEmail('staff@aurasalon.in');
              setPassword('salonstaff2026');
              login('staff@aurasalon.in', 'salonstaff2026');
              navigate('/staff/attendance');
            }}
            className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-emerald-950 via-charcoal-800 to-emerald-950 hover:from-emerald-900 hover:to-emerald-900 text-emerald-300 text-xs font-bold tracking-wider uppercase border border-emerald-500/40 transition flex items-center justify-center space-x-2 shadow"
          >
            <Sparkles className="w-4 h-4 text-emerald-400" />
            <span>Staff Face Attendance Portal (All Staff Login)</span>
          </button>
        </div>

        {/* Link back to public client website */}
        <div className="text-center pt-2">
          <Link
            to="/"
            className="text-xs text-charcoal-400 hover:text-gold-400 inline-flex items-center space-x-1.5 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Public Customer Website</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

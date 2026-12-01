import React, { useState, useEffect, useRef } from 'react';
import { Menu, Bell, Clock, Search, Plus, Calendar, Check, ExternalLink, Sparkles, Palette } from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import { Link } from 'react-router-dom';

const ADMIN_THEMES = [
  { id: 'gold', name: 'Royal Gold & Ivory', swatch: '#b89224', bgSwatch: '#F6F5F2' },
  { id: 'dark', name: 'Obsidian Dark', swatch: '#d4af37', bgSwatch: '#0b0e14' },
  { id: 'rose', name: 'Rose Gold & Blush', swatch: '#be5a79', bgSwatch: '#fdf6f7' },
  { id: 'emerald', name: 'Emerald & Jade', swatch: '#059669', bgSwatch: '#f3faf7' },
  { id: 'sapphire', name: 'Sapphire & Slate', swatch: '#2563eb', bgSwatch: '#f4f7fb' }
];

export default function AdminTopbar({ setIsSidebarOpen, onOpenNewBooking, adminTheme = 'gold', setAdminTheme }) {
  const { appointments, settings } = useSalon();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState('');
  const themeMenuRef = useRef(null);

  useEffect(() => {
    if (!themeMenuOpen) return;
    const handleOutside = (e) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target)) {
        setThemeMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [themeMenuOpen]);

  // Live Kolkata Time Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('en-US', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      });
      setCurrentTime(timeStr);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const pendingAppointments = appointments.filter(a => a.status === 'pending');

  return (
    <header className="fixed top-0 right-0 left-0 lg:left-64 z-30 bg-white/95 backdrop-blur-md border-b border-sand-200 h-16 sm:h-20 px-4 sm:px-6 lg:px-8 flex items-center justify-between min-w-0">
      {/* Left: Mobile hamburger & Kolkata clock */}
      <div className="flex items-center space-x-2 sm:space-x-4 min-w-0">
        <button
          onClick={() => setIsSidebarOpen(true)}
          className="p-2 rounded-lg text-charcoal-700 hover:bg-sand-100 lg:hidden shrink-0"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        <div className="hidden sm:flex items-center space-x-2 text-xs font-medium text-charcoal-500 bg-sand-50 border border-sand-200 px-3.5 py-2 rounded-xl">
          <Clock className="w-4 h-4 text-gold-600 animate-pulse" />
          <span>Kolkata: <strong className="text-charcoal-900">{currentTime || '10:00:00 AM'}</strong> </span>
        </div>
      </div>

      {/* Right: Actions, Theme Switcher & Notifications */}
      <div className="flex items-center space-x-2 sm:space-x-3 shrink-0">
        {/* Admin Color Theme Switcher */}
        <div className="relative" ref={themeMenuRef}>
          <button
            type="button"
            onClick={() => {
              setThemeMenuOpen(prev => !prev);
              setNotificationsOpen(false);
            }}
            className="inline-flex items-center space-x-1.5 px-2.5 sm:px-3.5 py-2 rounded-xl bg-sand-100 hover:bg-sand-200 text-charcoal-800 text-xs font-semibold uppercase tracking-wider transition border border-sand-200"
            title="Change Admin & Public Portal Color Theme"
            aria-label="Change Admin & Public Portal Color Theme"
          >
            <Palette className="w-3.5 h-3.5 text-gold-600 shrink-0" />
            <span className="hidden sm:inline">Theme</span>
            <span
              className="w-2.5 h-2.5 rounded-full border border-white shadow-xs shrink-0"
              style={{ backgroundColor: (ADMIN_THEMES.find(t => t.id === adminTheme) || ADMIN_THEMES[0]).swatch }}
            />
          </button>

          {themeMenuOpen && (
            <div className="absolute right-0 mt-3 w-60 bg-white rounded-2xl shadow-2xl border border-sand-200 py-2.5 z-50 animate-in fade-in zoom-in-95">
              <div className="px-3.5 py-1.5 border-b border-sand-100">
                <span className="font-serif font-bold text-xs uppercase tracking-wider text-charcoal-900 block">
                  Portal Color Theme
                </span>
                <span className="text-[10px] text-charcoal-400 font-medium block mt-0.5">
                  Updates Admin &amp; Public Portal
                </span>
              </div>
              <div className="p-1.5 space-y-1">
                {ADMIN_THEMES.map((theme) => {
                  const isActive = adminTheme === theme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => {
                        if (setAdminTheme) setAdminTheme(theme.id);
                        setThemeMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition ${isActive
                        ? 'bg-sand-100 text-charcoal-950 font-bold'
                        : 'text-charcoal-700 hover:bg-sand-50'
                        }`}
                    >
                      <span className="flex items-center space-x-2.5 min-w-0">
                        <span className="flex items-center -space-x-1 shrink-0">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-charcoal-300"
                            style={{ backgroundColor: theme.bgSwatch }}
                          />
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-white"
                            style={{ backgroundColor: theme.swatch }}
                          />
                        </span>
                        <span className="truncate">{theme.name}</span>
                      </span>
                      {isActive && <Check className="w-3.5 h-3.5 text-gold-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Open QR Customer Link */}
        <Link
          to="/admin/qr-booking"
          className="hidden md:inline-flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-sand-100 hover:bg-sand-200 text-charcoal-800 text-xs font-semibold uppercase tracking-wider transition border border-sand-200"
          title="Open QR Code Booking Settings"
        >
          <Sparkles className="w-3.5 h-3.5 text-gold-600" />
          <span>QR Booking</span>
        </Link>

        {/* Notifications Dropdown */}
        <div className="relative">
          <button
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            className="p-2 sm:p-2.5 rounded-xl bg-sand-50 hover:bg-sand-100 text-charcoal-700 relative transition border border-sand-200"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {pendingAppointments.length > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-gold-500 text-charcoal-950 text-[10px] font-bold flex items-center justify-center shadow">
                {pendingAppointments.length}
              </span>
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 mt-3 w-80 bg-white rounded-2xl shadow-2xl border border-sand-200 py-3 z-50 animate-in fade-in zoom-in-95">
              <div className="px-4 py-2 border-b border-sand-100 flex items-center justify-between">
                <span className="font-serif font-bold text-xs uppercase tracking-wider text-charcoal-900">
                  Salon Activity
                </span>
                <span className="text-[10px] text-gold-600 font-semibold">
                  {pendingAppointments.length} Pending Approval
                </span>
              </div>

              <div className="max-h-64 overflow-y-auto divide-y divide-sand-100">
                {pendingAppointments.length === 0 ? (
                  <div className="p-4 text-center text-xs text-charcoal-400">
                    No pending bookings requiring attention.
                  </div>
                ) : (
                  pendingAppointments.map((apt) => (
                    <div key={apt.id} className="p-3.5 hover:bg-sand-50 transition space-y-1">
                      <div className="flex items-center justify-between text-xs font-semibold text-charcoal-900">
                        <span>{apt.customerName}</span>
                        <span className="text-gold-600 font-mono text-[10px]">{apt.startTime}</span>
                      </div>
                      <p className="text-[11px] text-charcoal-500 truncate">
                        {apt.serviceName} with {apt.staffName}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <div className="px-4 pt-2 border-t border-sand-100 text-center">
                <Link
                  to="/admin"
                  onClick={() => setNotificationsOpen(false)}
                  className="text-xs text-gold-600 hover:text-gold-700 font-semibold uppercase tracking-wider"
                >
                  View Salon Overview →
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

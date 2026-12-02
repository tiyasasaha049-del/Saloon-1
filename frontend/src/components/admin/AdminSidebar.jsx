import React, { useState } from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, CalendarDays, Scissors, Users, UserCheck, Receipt,
  Package, BarChart3, Settings, LogOut, Sparkles, ExternalLink, X, QrCode
} from 'lucide-react';
import { useSalon } from '../../context/SalonContext';

export default function AdminSidebar({ isOpen, setIsOpen }) {
  const { settings, logout, currentUser } = useSalon();
  const navigate = useNavigate();

  const navItems = [
    { name: 'Dashboard', path: '/admin', icon: LayoutDashboard, exact: true },
    ...(settings?.adminAppointmentsPageEnabled
      ? [{ name: 'Appointments', path: '/admin/appointments', icon: CalendarDays }]
      : []),
    { name: 'Services & Menu', path: '/admin/services', icon: Scissors },
    { name: 'Staff Management', path: '/admin/staff', icon: UserCheck },
    { name: 'Customers', path: '/admin/customers', icon: Users },
    { name: 'Billing & POS', path: '/admin/billing', icon: Receipt },
    { name: 'Inventory & Stock', path: '/admin/inventory', icon: Package },
    { name: 'Reports & Analytics', path: '/admin/reports', icon: BarChart3 },
    { name: 'QR Code Booking', path: '/admin/qr-booking', icon: QrCode },
    { name: 'Salon Settings', path: '/admin/settings', icon: Settings },
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-charcoal-950/70 backdrop-blur-sm lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-charcoal-950 text-sand-100 border-r border-charcoal-800 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
        <div className="h-20 px-6 border-b border-charcoal-800/80 flex items-center justify-between">
          <Link to="/" className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-charcoal-900 border border-gold-400/60 flex items-center justify-center overflow-hidden shrink-0">
              {settings.logoImage
                ? <img src={settings.logoImage} alt="logo" className="w-full h-full object-contain" />
                : <Sparkles className="w-5 h-5 text-gold-400" />
              }
            </div>
            <div>
              <span className="font-serif text-xl tracking-[0.2em] font-semibold text-white uppercase">
                {settings.logoName || settings.shortName || 'AURA'}
              </span>
              <span className="block text-[8px] tracking-[0.25em] uppercase text-gold-400 font-medium">
                Admin Console
              </span>
            </div>
          </Link>
          <button
            onClick={() => setIsOpen(false)}
            className="text-charcoal-400 hover:text-white lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto py-5 px-3 space-y-1">
          <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.2em] text-charcoal-500">
            Management Modules
          </div>

          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.exact}
              onClick={() => setIsOpen(false)}
              className={({ isActive }) =>
                `flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-medium tracking-wide transition-all ${
                  isActive
                    ? 'bg-gold-500 text-charcoal-950 font-bold shadow-md shadow-gold-500/10'
                    : 'text-charcoal-300 hover:bg-charcoal-900 hover:text-gold-300'
                }`
              }
            >
              {({ isActive }) => {
                const Icon = item.icon;
                return (
                  <>
                    <Icon className={`w-4 h-4 ${isActive ? 'text-charcoal-950' : 'text-gold-500'}`} />
                    <span className="flex-1">{item.name}</span>
                    {item.badge && (
                      <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-gold-400 text-charcoal-950">
                        {item.badge}
                      </span>
                    )}
                  </>
                );
              }}
            </NavLink>
          ))}
        </div>

        {/* Bottom User & Logout */}
        <div className="p-4 border-t border-charcoal-800/80 space-y-2 bg-[#0B0D12]">
          <a
            href={`#/book-qr/${settings?.qrBookingToken || 'aura-kolkata-main'}?from=admin`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between px-3 py-2 rounded-xl bg-gold-500/10 hover:bg-gold-500/20 border border-gold-400/30 text-[11px] text-gold-300 hover:text-gold-200 font-semibold transition"
            title="Open Public Booking Portal in new tab"
          >
            <span className="flex items-center space-x-2">
              <Sparkles className="w-3.5 h-3.5 text-gold-400" />
              <span>Open Public Portal</span>
            </span>
            <ExternalLink className="w-3 h-3 text-gold-400" />
          </a>

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center space-x-2.5 min-w-0">
              <img
                src={currentUser?.avatar || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=100&q=80'}
                alt="Admin avatar"
                className="w-8 h-8 rounded-full border border-gold-400/50 object-cover"
              />
              <div className="min-w-0">
                <span className="block text-xs font-semibold text-white truncate">
                  {currentUser?.name || 'Administrator'}
                </span>
                <span className="block text-[10px] text-gold-400 truncate">
                  {currentUser?.role || 'Super Admin'}
                </span>
              </div>
            </div>

            <button
              onClick={handleLogout}
              title="Logout"
              className="p-1.5 rounded-lg text-charcoal-400 hover:text-red-400 hover:bg-charcoal-900 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

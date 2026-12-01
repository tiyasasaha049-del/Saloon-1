import React, { useState, useRef } from 'react';
import {
  Settings, Save, RefreshCw, CheckCircle2, AlertTriangle, Building, Clock,
  FileText, ShieldCheck, MapPin, Phone, Mail, QrCode, ArrowRight, UserX, Eye, EyeOff,
  ImageIcon, Trash2, Upload
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSalon } from '../../context/SalonContext';

export default function SettingsPage() {
  const { settings, updateSettings, resetToDefaultDemo } = useSalon();

  const [formData, setFormData] = useState({ ...settings });
  const [savedSuccess, setSavedSuccess] = useState(false);
  const logoInputRef = useRef(null);

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target.result;
      handleChange('logoImage', dataUrl);
      updateSettings({ logoImage: dataUrl });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    handleChange('logoImage', '');
    updateSettings({ logoImage: '' });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleSave = (e) => {
    e.preventDefault();
    updateSettings({ ...formData, portalTheme: settings.portalTheme });
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  const handleResetDemo = () => {
    if (confirm('Reset entire salon database to initial default demo data? All temporary test entries will be cleared.')) {
      resetToDefaultDemo();
      window.location.reload();
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="font-serif text-lg sm:text-2xl md:text-3xl font-bold text-charcoal-900 truncate sm:whitespace-normal">
          Salon Rules &amp; Branding Settings
        </h1>

        {savedSuccess && (
          <div className="flex items-center space-x-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold uppercase">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Settings Saved</span>
          </div>
        )}
      </div>

      {/* Public Portal Scheduled Appointment Booking Toggle */}
      <div className="bg-white p-6 rounded-3xl border border-sand-200 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 rounded-2xl bg-gold-50 border border-gold-200 flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6 text-gold-600" />
          </div>
          <div>
            <h3 className="font-serif text-lg font-bold text-charcoal-900">
              Public Portal Time Schedule Appointment Booking
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              const updatedVal = !settings.publicScheduleBookingEnabled;
              setFormData(prev => ({ ...prev, publicScheduleBookingEnabled: updatedVal }));
              updateSettings({ publicScheduleBookingEnabled: updatedVal });
              setSavedSuccess(true);
              setTimeout(() => setSavedSuccess(false), 3000);
            }}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition shadow-sm ${settings.publicScheduleBookingEnabled
              ? 'bg-gold-50 text-gold-700 border border-gold-200 hover:bg-gold-100'
              : 'bg-gold-500 text-charcoal-950 hover:bg-gold-400'
              }`}
          >
            {settings.publicScheduleBookingEnabled ? <EyeOff className="w-4 h-4 text-gold-600" /> : <Eye className="w-4 h-4" />}
            <span>{settings.publicScheduleBookingEnabled ? 'Turn Off Schedule Booking' : 'Turn On Schedule Booking'}</span>
          </button>

          {settings.publicScheduleBookingEnabled && (
            <Link
              to="/admin/appointments"
              className="px-5 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-charcoal-950 font-bold text-xs uppercase tracking-wider transition-all flex items-center space-x-2 shrink-0 shadow"
            >
              <span>Appointments Calendar</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>

      {/* QR Code Booking Quick Launcher Banner */}
      <div className="bg-white p-6 rounded-3xl border border-sand-200 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center space-x-4">
          <div className="w-12 h-12 rounded-2xl bg-gold-50 border border-gold-200 flex items-center justify-center shrink-0">
            <QrCode className="w-6 h-6 text-gold-600" />
          </div>
          <div>
            <h3 className="font-serif text-lg font-bold text-charcoal-900">
              QR Code Customer Booking System
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              const updatedActive = settings.qrBookingActive === false;
              setFormData(prev => ({ ...prev, qrBookingActive: updatedActive }));
              updateSettings({ qrBookingActive: updatedActive });
              setSavedSuccess(true);
              setTimeout(() => setSavedSuccess(false), 3000);
            }}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition shadow-sm ${settings.qrBookingActive !== false
              ? 'bg-gold-50 text-gold-700 border border-gold-200 hover:bg-gold-100'
              : 'bg-gold-500 text-charcoal-950 hover:bg-gold-400'
              }`}
          >
            {settings.qrBookingActive !== false ? <EyeOff className="w-4 h-4 text-gold-600" /> : <Eye className="w-4 h-4" />}
            <span>{settings.qrBookingActive !== false ? 'Deactivate QR Service' : 'Activate QR Service'}</span>
          </button>

          <Link
            to="/admin/qr-booking"
            className="px-5 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-charcoal-950 font-bold text-xs uppercase tracking-wider transition-all flex items-center space-x-2 shrink-0 shadow"
          >
            <span>Manage QR Codes</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Logo & Brand Name Card */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-sand-200 shadow-sm space-y-5">
          <h3 className="font-serif text-lg font-bold text-charcoal-900 flex items-center space-x-2 border-b border-sand-100 pb-3">
            <ImageIcon className="w-4 h-4 text-gold-600" />
            <span>Portal Logo & Brand Name</span>
          </h3>


          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            {/* Logo Preview */}
            <div className="flex flex-col items-center gap-3">
              <div className="w-24 h-24 rounded-2xl border-2 border-dashed border-sand-300 bg-sand-50 flex items-center justify-center overflow-hidden shrink-0">
                {settings.logoImage ? (
                  <img src={settings.logoImage} alt="Logo" className="w-full h-full object-contain" />
                ) : (
                  <ImageIcon className="w-10 h-10 text-sand-400" />
                )}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="flex items-center space-x-1 px-3 py-1.5 bg-gold-500 hover:bg-gold-400 text-charcoal-950 text-[10px] font-bold uppercase tracking-wider rounded-lg transition"
                >
                  <Upload className="w-3 h-3" />
                  <span>Upload</span>
                </button>
                {settings.logoImage && (
                  <button
                    type="button"
                    onClick={handleRemoveLogo}
                    className="flex items-center space-x-1 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-bold uppercase tracking-wider rounded-lg border border-rose-200 transition"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleLogoUpload}
              />

            </div>

            {/* Logo Display Name */}
            <div className="flex-1 w-full">
              <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                Portal Display Name (shown next to logo)
              </label>
              <input
                type="text"
                value={formData.logoName ?? (formData.shortName || formData.salonName || 'AURA')}
                onChange={(e) => handleChange('logoName', e.target.value)}
                placeholder="e.g. AURA"
                className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900 font-bold uppercase tracking-widest"
              />

              {/* Live Preview */}
              <div className="mt-4 p-4 bg-charcoal-950 rounded-2xl flex items-center space-x-3 max-w-xs">
                <div className="w-10 h-10 rounded-full bg-charcoal-900 border border-gold-400/60 flex items-center justify-center overflow-hidden shrink-0">
                  {settings.logoImage
                    ? <img src={settings.logoImage} alt="logo" className="w-full h-full object-contain" />
                    : <span className="text-gold-400 text-lg">✦</span>
                  }
                </div>
                <div>
                  <span className="font-serif text-base tracking-[0.2em] font-semibold text-white uppercase block">
                    {formData.logoName || formData.shortName || formData.salonName || 'AURA'}
                  </span>
                  <span className="text-[8px] tracking-[0.25em] uppercase text-gold-400 font-medium">Admin Console</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Section 1: Salon Identity */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-sand-200 shadow-sm space-y-4">
          <h3 className="font-serif text-lg font-bold text-charcoal-900 flex items-center space-x-2 border-b border-sand-100 pb-3">
            <Building className="w-4 h-4 text-gold-600" />
            <span>Salon Branding & Identity</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                Full Registered Salon Name *
              </label>
              <input
                type="text"
                required
                value={formData.salonName}
                onChange={(e) => handleChange('salonName', e.target.value)}
                className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                Display Brand Short Name
              </label>
              <input
                type="text"
                value={formData.shortName}
                onChange={(e) => handleChange('shortName', e.target.value)}
                className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
              Brand Tagline
            </label>
            <input
              type="text"
              value={formData.tagline}
              onChange={(e) => handleChange('tagline', e.target.value)}
              className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
              Sanctuary Physical Address *
            </label>
            <input
              type="text"
              required
              value={formData.address}
              onChange={(e) => handleChange('address', e.target.value)}
              className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                Primary Hotline
              </label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => handleChange('phone', e.target.value)}
                className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                Alternate Phone
              </label>
              <input
                type="text"
                value={formData.alternatePhone}
                onChange={(e) => handleChange('alternatePhone', e.target.value)}
                className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                Concierge Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Operating Hours & Booking Scheduling Engine */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-sand-200 shadow-sm space-y-4">
          <h3 className="font-serif text-lg font-bold text-charcoal-900 flex items-center space-x-2 border-b border-sand-100 pb-3">
            <Clock className="w-4 h-4 text-gold-600" />
            <span>Operating Hours & Scheduling Engine Parameters</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                Salon Opens (IST)
              </label>
              <input
                type="time"
                value={formData.openingTime}
                onChange={(e) => handleChange('openingTime', e.target.value)}
                className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                Salon Closes (IST)
              </label>
              <input
                type="time"
                value={formData.closingTime}
                onChange={(e) => handleChange('closingTime', e.target.value)}
                className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                Check-In Opens Before Shift
              </label>
              <select
                value={formData.shiftEarlyCheckInMinutes !== undefined ? formData.shiftEarlyCheckInMinutes : 15}
                onChange={(e) => handleChange('shiftEarlyCheckInMinutes', Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl font-mono text-charcoal-900"
              >
                <option value={0}>No (0 Mins)</option>
                {Array.from({ length: 60 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    {m} {m === 1 ? 'Min' : 'Mins'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                Auto-Late After Shift Start
              </label>
              <select
                value={formData.shiftLateGraceMinutes !== undefined ? formData.shiftLateGraceMinutes : 10}
                onChange={(e) => handleChange('shiftLateGraceMinutes', Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl font-mono text-charcoal-900"
              >
                <option value={0}>No (0 Mins)</option>
                {Array.from({ length: 60 }, (_, i) => i + 1).map((m) => (
                  <option key={m} value={m}>
                    {m} {m === 1 ? 'Min' : 'Mins'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                Half Day Work Threshold (Hours)
              </label>
              <select
                value={formData.halfDayMaxWorkHours !== undefined && formData.halfDayMaxWorkHours !== null ? formData.halfDayMaxWorkHours : ''}
                onChange={(e) => {
                  const val = e.target.value === '' ? '' : Number(e.target.value);
                  handleChange('halfDayMaxWorkHours', val);
                }}
                className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl font-mono text-charcoal-900 cursor-pointer"
              >
                <option value="">-- Select Hours --</option>
                {[1, 2, 3, 4, 5, 6].map((h) => (
                  <option key={h} value={h}>
                    Up to {h} {h === 1 ? 'Hour' : 'Hours'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                Auto On Leave After Late
              </label>
              <select
                value={formData.autoLeaveAfterLateMinutes !== undefined ? formData.autoLeaveAfterLateMinutes : 120}
                onChange={(e) => handleChange('autoLeaveAfterLateMinutes', Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl font-mono text-charcoal-900"
              >
                <option value={0}>No (Disabled)</option>
                <option value={60}>60 Mins (1 Hour)</option>
                <option value={90}>90 Mins (1.5 Hours)</option>
                <option value={120}>120 Mins (2 Hours)</option>
                <option value={180}>180 Mins (3 Hours)</option>
                <option value={240}>240 Mins (4 Hours)</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                Minimum Working Hours (Full Day)
              </label>
              <select
                value={formData.minFullDayWorkHours !== undefined ? formData.minFullDayWorkHours : 8}
                onChange={(e) => handleChange('minFullDayWorkHours', Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl font-mono text-charcoal-900"
              >
                {[5, 6, 7, 8, 9, 10].map((h) => (
                  <option key={h} value={h}>
                    {h} Hours Minimum
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                Check-In Rule (Window Enforcement)
              </label>
              <select
                value={formData.strictShiftCheckInWindow ? 'strict' : 'flexible'}
                onChange={(e) => handleChange('strictShiftCheckInWindow', e.target.value === 'strict')}
                className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl font-mono text-charcoal-900"
              >
                <option value="flexible">Allow All-Day Check-In</option>
                <option value="strict">Enforce Early Window Only</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                Check-Out Rule (Break Calculation)
              </label>
              <select
                value={formData.autoDeductBreakOnCheckOut ? 'deduct' : 'gross'}
                onChange={(e) => handleChange('autoDeductBreakOnCheckOut', e.target.value === 'deduct')}
                className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl font-mono text-charcoal-900"
              >
                <option value="gross">Total Shift Hours (Gross)</option>
                <option value="deduct">Deduct Break Duration (Net)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 3: Tax & GST Billing Rules */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-sand-200 shadow-sm space-y-4">
          <h3 className="font-serif text-lg font-bold text-charcoal-900 flex items-center space-x-2 border-b border-sand-100 pb-3">
            <FileText className="w-4 h-4 text-gold-600" />
            <span>Goods & Services Tax (GST) Compliance</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                Salon GSTIN *
              </label>
              <input
                type="text"
                required
                value={formData.gstNumber}
                onChange={(e) => handleChange('gstNumber', e.target.value)}
                placeholder="19AAACA8492C1ZP"
                className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl font-mono uppercase"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                Standard GST Rate (%) *
              </label>
              <input
                type="number"
                min="0"
                max="28"
                value={formData.gstRate}
                onChange={(e) => handleChange('gstRate', Number(e.target.value))}
                className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl font-bold"
              />
              <span className="text-[10px] text-charcoal-500 mt-1 block">
                Calculated automatically as CGST ({formData.gstRate / 2}%) + SGST ({formData.gstRate / 2}%)
              </span>
            </div>
          </div>

          {/* Billing Tax Mode Buttons */}
          <div className="pt-4 border-t border-sand-100">
            <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-2">
              Salon Billing Tax Mode
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  const updated = { ...formData, includeTaxInBills: true };
                  setFormData(updated);
                  updateSettings(updated);
                }}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition flex items-center space-x-2 border ${formData.includeTaxInBills !== false
                  ? 'bg-gold-500 text-charcoal-950 border-gold-500 shadow-sm'
                  : 'bg-sand-50 text-charcoal-600 border-sand-200 hover:bg-sand-100'
                  }`}
              >
                <span>Tax Include Bill Create</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const updated = { ...formData, includeTaxInBills: false };
                  setFormData(updated);
                  updateSettings(updated);
                }}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition flex items-center space-x-2 border ${formData.includeTaxInBills === false
                  ? 'bg-gold-500 text-charcoal-950 border-gold-500 shadow-sm'
                  : 'bg-sand-50 text-charcoal-600 border-sand-200 hover:bg-sand-100'
                  }`}
              >
                <span>Only Bill Create (No Tax)</span>
              </button>
            </div>
            <p className="text-[11px] text-charcoal-500 mt-2">
              {formData.includeTaxInBills !== false
                ? 'Active: All new bills & QR bookings will automatically include GST.'
                : 'Active: All new bills & QR bookings will be created without adding any tax (0% GST).'}
            </p>
          </div>
        </div>

        {/* Section 4: Staff Absent Day Salary Deduction (Same For All Staff Members) */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-sand-200 shadow-sm space-y-4">
          <h3 className="font-serif text-lg font-bold text-charcoal-900 flex items-center space-x-2 border-b border-sand-100 pb-3">
            <UserX className="w-4 h-4 text-rose-600" />
            <span>Staff Absent Day Salary Cut (All Staff Same Rule)</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                Salary Cut Amount Per Absent Day ({formData.currencySymbol || '₹'}) *
              </label>
              <input
                type="number"
                min="0"
                step="50"
                value={formData.absentDeductionPerDay !== undefined ? formData.absentDeductionPerDay : 0}
                onChange={(e) => handleChange('absentDeductionPerDay', Math.max(0, Number(e.target.value)))}
                placeholder="e.g. 500"
                className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl font-mono font-bold text-charcoal-900 focus:border-gold-500"
              />
            </div>

            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => {
                  const updated = {
                    ...formData,
                    portalTheme: settings.portalTheme,
                    absentDeductionPerDay: Math.max(0, Number(formData.absentDeductionPerDay || 0))
                  };
                  setFormData(updated);
                  updateSettings(updated);
                  setSavedSuccess(true);
                  setTimeout(() => setSavedSuccess(false), 3000);
                }}
                className="px-4 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-charcoal-950 text-xs font-bold uppercase tracking-wider transition shadow-sm"
              >
                Apply To All Staff Salary
              </button>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between pt-4">
          <button
            type="button"
            onClick={handleResetDemo}
            className="px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold uppercase tracking-wider transition flex items-center space-x-1.5"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Reset Demo Database</span>
          </button>

          <button
            type="submit"
            className="px-8 py-3 rounded-full bg-gold-500 hover:bg-gold-400 text-charcoal-950 text-xs font-bold uppercase tracking-widest transition shadow-lg flex items-center space-x-2"
          >
            <Save className="w-4 h-4" />
            <span>Save Settings</span>
          </button>
        </div>
      </form>
    </div>
  );
}

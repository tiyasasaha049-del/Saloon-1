import React, { useState, useRef } from 'react';
import {
  Settings, Save, RefreshCw, CheckCircle2, AlertTriangle, Building, Clock,
  FileText, ShieldCheck, MapPin, Phone, Mail, QrCode, ArrowRight, UserX, Eye, EyeOff,
  ImageIcon, Trash2, Upload, SlidersHorizontal, Plus, X, RotateCcw
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSalon } from '../../context/SalonContext';
import { getConfiguredSlotRanges, minutesToTime, timeToMinutes } from '../../services/schedulingEngine';

export default function SettingsPage() {
  const { settings, updateSettings, resetToDefaultDemo } = useSalon();

  const [formData, setFormData] = useState({ ...settings });
  const [savedSuccess, setSavedSuccess] = useState(false);
  const logoInputRef = useRef(null);

  const [isSlotModalOpen, setIsSlotModalOpen] = useState(false);
  const [slotDraft, setSlotDraft] = useState({
    startTime: settings.bookingSlotStartTime || settings.openingTime || '10:00',
    endTime: settings.bookingSlotEndTime || settings.closingTime || '21:00',
    intervalMinutes: Number(settings.slotIntervalMinutes) || 15,
    useCustomTimeSlots: Boolean(settings.useCustomTimeSlots),
    customTimeSlots: Array.isArray(settings.customTimeSlots) ? settings.customTimeSlots : []
  });
  const [newCustomSlotStart, setNewCustomSlotStart] = useState('10:00');
  const [newCustomSlotEnd, setNewCustomSlotEnd] = useState('10:30');

  const handleOpenSlotModal = () => {
    const startVal = formData.bookingSlotStartTime || formData.openingTime || settings.openingTime || '10:00';
    const endVal = formData.bookingSlotEndTime || formData.closingTime || settings.closingTime || '21:00';
    const intervalVal = Number(formData.slotIntervalMinutes || settings.slotIntervalMinutes) || 15;
    setSlotDraft({
      startTime: startVal,
      endTime: endVal,
      intervalMinutes: intervalVal,
      useCustomTimeSlots: Boolean(formData.useCustomTimeSlots),
      customTimeSlots: Array.isArray(formData.customTimeSlots) && formData.customTimeSlots.length > 0
        ? [...formData.customTimeSlots]
        : getConfiguredSlotRanges({ ...settings, ...formData }).map(r => r.key)
    });
    setNewCustomSlotStart(startVal);
    setNewCustomSlotEnd(minutesToTime(timeToMinutes(startVal) + intervalVal));
    setIsSlotModalOpen(true);
  };

  const getDraftPreviewSlots = (draft = slotDraft) =>
    getConfiguredSlotRanges({
      bookingSlotStartTime: draft.startTime,
      bookingSlotEndTime: draft.endTime,
      slotIntervalMinutes: Math.max(5, Number(draft.intervalMinutes) || 15),
      useCustomTimeSlots: draft.useCustomTimeSlots,
      customTimeSlots: draft.customTimeSlots
    });

  const handleSaveSlotSettings = () => {
    const cleanInterval = Math.max(5, Number(slotDraft.intervalMinutes) || 15);
    const cleanedCustom = slotDraft.useCustomTimeSlots
      ? getConfiguredSlotRanges({
          slotIntervalMinutes: cleanInterval,
          useCustomTimeSlots: true,
          customTimeSlots: slotDraft.customTimeSlots
        }).map(r => r.key)
      : [];

    const slotUpdate = {
      bookingSlotStartTime: slotDraft.startTime,
      bookingSlotEndTime: slotDraft.endTime,
      slotIntervalMinutes: cleanInterval,
      useCustomTimeSlots: Boolean(slotDraft.useCustomTimeSlots && cleanedCustom.length > 0),
      customTimeSlots: cleanedCustom
    };

    setFormData(prev => ({ ...prev, ...slotUpdate }));
    updateSettings(slotUpdate);
    setIsSlotModalOpen(false);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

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

      <form onSubmit={handleSave} className="space-y-6">
        {/* Logo, Brand Name & Salon Identity Unified Card */}
        <div className="bg-white p-4 sm:p-8 rounded-3xl border border-sand-200 shadow-sm space-y-5 sm:space-y-6">
          <div className="space-y-4 sm:space-y-5">
            <h3 className="font-serif text-base sm:text-lg font-bold text-charcoal-900 flex items-center space-x-2 border-b border-sand-100 pb-2.5 sm:pb-3">
              <ImageIcon className="w-4 h-4 text-gold-600 shrink-0" />
              <span>Portal Logo &amp; Brand Name</span>
            </h3>

            <div className="grid grid-cols-[auto_1fr] gap-x-3.5 sm:gap-x-6 gap-y-3 sm:gap-y-4 items-center sm:items-start">
              {/* Logo Preview + Upload Actions */}
              <div className="sm:row-span-2 flex flex-col items-center gap-2 sm:gap-3">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border-2 border-dashed border-sand-300 bg-sand-50 flex items-center justify-center overflow-hidden shrink-0">
                  {settings.logoImage ? (
                    <img src={settings.logoImage} alt="Logo" className="w-full h-full object-contain" />
                  ) : (
                    <ImageIcon className="w-8 h-8 sm:w-10 sm:h-10 text-sand-400" />
                  )}
                </div>
                <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="flex items-center space-x-1 px-2.5 sm:px-3 py-1 sm:py-1.5 bg-gold-500 hover:bg-gold-400 text-charcoal-950 text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider rounded-lg transition"
                  >
                    <Upload className="w-3 h-3 shrink-0" />
                    <span>Upload</span>
                  </button>
                  {settings.logoImage && (
                    <button
                      type="button"
                      onClick={handleRemoveLogo}
                      className="flex items-center space-x-1 px-2.5 sm:px-3 py-1 sm:py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider rounded-lg border border-rose-200 transition"
                    >
                      <Trash2 className="w-3 h-3 shrink-0" />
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

              {/* Portal Display Name Input */}
              <div className="min-w-0">
                <label className="block text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1 leading-snug">
                  Portal Display Name <span className="hidden sm:inline">(shown next to logo)</span>
                </label>
                <input
                  type="text"
                  value={formData.logoName ?? (formData.shortName || formData.salonName || 'AURA')}
                  onChange={(e) => handleChange('logoName', e.target.value)}
                  placeholder="e.g. AURA"
                  className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900 font-bold uppercase tracking-widest"
                />
              </div>

              {/* Live Preview Card */}
              <div className="col-span-2 sm:col-span-1 p-3 sm:p-4 bg-charcoal-950 rounded-2xl flex items-center space-x-3 w-full sm:max-w-xs">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-charcoal-900 border border-gold-400/60 flex items-center justify-center overflow-hidden shrink-0">
                  {settings.logoImage
                    ? <img src={settings.logoImage} alt="logo" className="w-full h-full object-contain" />
                    : <span className="text-gold-400 text-base sm:text-lg">✦</span>
                  }
                </div>
                <div className="min-w-0">
                  <span className="font-serif text-sm sm:text-base tracking-[0.18em] sm:tracking-[0.2em] font-semibold text-white uppercase block truncate">
                    {formData.logoName || formData.shortName || formData.salonName || 'AURA'}
                  </span>
                  <span className="text-[7.5px] sm:text-[8px] tracking-[0.25em] uppercase text-gold-400 font-medium block">Admin Console</span>
                </div>
              </div>
            </div>
          </div>

          {/* Salon Identity Fields (Joined in Same Card) */}
          <div className="pt-6 border-t border-sand-100 space-y-4">
            <h3 className="font-serif text-lg font-bold text-charcoal-900 flex items-center space-x-2 border-b border-sand-100 pb-3">
              <Building className="w-4 h-4 text-gold-600" />
              <span>Salon Branding &amp; Identity</span>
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

        {/* Staff Absent Day Salary Deduction (Same For All Staff Members) */}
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

          <div className="grid grid-cols-2 gap-2.5 w-full sm:w-auto shrink-0">
            <button
              type="button"
              onClick={() => {
                const updatedVal = !settings.publicScheduleBookingEnabled;
                setFormData(prev => ({ ...prev, publicScheduleBookingEnabled: updatedVal }));
                updateSettings({ publicScheduleBookingEnabled: updatedVal });
                setSavedSuccess(true);
                setTimeout(() => setSavedSuccess(false), 3000);
              }}
              className={`col-span-2 sm:col-span-1 flex items-center justify-center space-x-2 px-3.5 sm:px-4 py-2.5 rounded-xl text-[11px] sm:text-xs font-bold uppercase tracking-wider transition shadow-sm whitespace-nowrap ${settings.publicScheduleBookingEnabled
                ? 'bg-gold-50 text-gold-700 border border-gold-200 hover:bg-gold-100'
                : 'bg-gold-500 text-charcoal-950 hover:bg-gold-400'
                }`}
            >
              {settings.publicScheduleBookingEnabled ? <EyeOff className="w-4 h-4 text-gold-600 shrink-0" /> : <Eye className="w-4 h-4 shrink-0" />}
              <span>{settings.publicScheduleBookingEnabled ? 'Turn Off Schedule Booking' : 'Turn On Schedule Booking'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const updatedAdminVal = !settings.adminAppointmentsPageEnabled;
                setFormData(prev => ({ ...prev, adminAppointmentsPageEnabled: updatedAdminVal }));
                updateSettings({ adminAppointmentsPageEnabled: updatedAdminVal });
                setSavedSuccess(true);
                setTimeout(() => setSavedSuccess(false), 3000);
              }}
              className={`col-span-2 sm:col-span-1 flex items-center justify-center space-x-2 px-3.5 sm:px-4 py-2.5 rounded-xl text-[11px] sm:text-xs font-bold uppercase tracking-wider transition shadow-sm whitespace-nowrap ${settings.adminAppointmentsPageEnabled
                ? 'bg-gold-50 text-gold-700 border border-gold-200 hover:bg-gold-100'
                : 'bg-gold-500 text-charcoal-950 hover:bg-gold-400'
                }`}
            >
              {settings.adminAppointmentsPageEnabled ? <EyeOff className="w-4 h-4 text-gold-600 shrink-0" /> : <Eye className="w-4 h-4 shrink-0" />}
              <span>{settings.adminAppointmentsPageEnabled ? 'Turn Off Admin Appointments' : 'Turn On Admin Appointments'}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenSlotModal}
              className={`${settings.adminAppointmentsPageEnabled ? 'col-span-1' : 'col-span-2'} flex items-center justify-center space-x-1.5 sm:space-x-2 px-3 sm:px-4 py-2.5 rounded-xl bg-charcoal-900 hover:bg-charcoal-800 text-gold-300 border border-charcoal-700 text-[10.5px] sm:text-xs font-bold uppercase tracking-wider transition shadow-sm whitespace-nowrap`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gold-400 shrink-0" />
              <span>Slot Time Sets</span>
            </button>

            {settings.adminAppointmentsPageEnabled && (
              <Link
                to="/admin/appointments"
                className="col-span-1 px-3 sm:px-4 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-charcoal-950 font-bold text-[10.5px] sm:text-xs uppercase tracking-wider transition-all flex items-center justify-center space-x-1.5 sm:space-x-2 shadow whitespace-nowrap"
              >
                <span className="truncate">Appointments Calendar</span>
                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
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

      {/* Slot Time Sets Configuration Modal */}
      {isSlotModalOpen && (() => {
        const previewSlots = getDraftPreviewSlots(slotDraft);
        const intervalPresets = [15, 30, 45, 60, 90, 120];

        const handleIntervalSelect = (mins) => {
          setSlotDraft(prev => ({
            ...prev,
            intervalMinutes: mins,
            useCustomTimeSlots: false
          }));
        };

        const handleAddCustomSlot = () => {
          if (!newCustomSlotStart) return;
          const sMins = timeToMinutes(newCustomSlotStart);
          const fallbackEnd = minutesToTime(sMins + Math.max(5, Number(slotDraft.intervalMinutes) || 15));
          const resolvedEnd = newCustomSlotEnd && timeToMinutes(newCustomSlotEnd) > sMins
            ? newCustomSlotEnd
            : fallbackEnd;
          const entryKey = `${newCustomSlotStart}-${resolvedEnd}`;

          setSlotDraft(prev => {
            const baseRanges = prev.useCustomTimeSlots
              ? getConfiguredSlotRanges({ slotIntervalMinutes: prev.intervalMinutes, useCustomTimeSlots: true, customTimeSlots: prev.customTimeSlots })
              : getConfiguredSlotRanges({
                  bookingSlotStartTime: prev.startTime,
                  bookingSlotEndTime: prev.endTime,
                  slotIntervalMinutes: prev.intervalMinutes
                });
            const filtered = baseRanges.filter(r => r.startTime !== newCustomSlotStart).map(r => r.key);
            const merged = getConfiguredSlotRanges({
              slotIntervalMinutes: prev.intervalMinutes,
              useCustomTimeSlots: true,
              customTimeSlots: [...filtered, entryKey]
            }).map(r => r.key);
            return {
              ...prev,
              useCustomTimeSlots: true,
              customTimeSlots: merged
            };
          });
        };

        const handleRemovePreviewSlot = (startToRemove) => {
          setSlotDraft(prev => {
            const baseRanges = prev.useCustomTimeSlots
              ? getConfiguredSlotRanges({ slotIntervalMinutes: prev.intervalMinutes, useCustomTimeSlots: true, customTimeSlots: prev.customTimeSlots })
              : getConfiguredSlotRanges({
                  bookingSlotStartTime: prev.startTime,
                  bookingSlotEndTime: prev.endTime,
                  slotIntervalMinutes: prev.intervalMinutes
                });
            return {
              ...prev,
              useCustomTimeSlots: true,
              customTimeSlots: baseRanges.filter(r => r.startTime !== startToRemove).map(r => r.key)
            };
          });
        };

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal-950/60 backdrop-blur-sm">
            <div className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-7 shadow-2xl border border-sand-200 max-h-[90vh] flex flex-col space-y-5">
              {/* Modal Header */}
              <div className="flex items-start justify-between gap-3 border-b border-sand-100 pb-4 shrink-0">
                <div>
                  <h2 className="font-serif text-lg sm:text-xl font-bold text-charcoal-900 flex items-center space-x-2">
                    <SlidersHorizontal className="w-5 h-5 text-gold-600" />
                    <span>Booking Slot Time Settings</span>
                  </h2>
                  <p className="text-xs text-charcoal-500 mt-0.5">
                    Configure time slot intervals or customize individual customer booking slot buttons.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSlotModalOpen(false)}
                  className="p-1.5 rounded-xl bg-sand-100 hover:bg-sand-200 text-charcoal-700 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Scrollable Controls + Preview */}
              <div className="overflow-y-auto space-y-5 pr-1">
                {/* Start / End & Custom Interval */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[10.5px] font-bold uppercase tracking-wider text-charcoal-600 mb-1">
                      Slot Start Time
                    </label>
                    <input
                      type="time"
                      value={slotDraft.startTime}
                      onChange={(e) => setSlotDraft(prev => ({
                        ...prev,
                        startTime: e.target.value || '10:00',
                        useCustomTimeSlots: false
                      }))}
                      className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl font-mono font-bold text-charcoal-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-bold uppercase tracking-wider text-charcoal-600 mb-1">
                      Slot End Time
                    </label>
                    <input
                      type="time"
                      value={slotDraft.endTime}
                      onChange={(e) => setSlotDraft(prev => ({
                        ...prev,
                        endTime: e.target.value || '21:00',
                        useCustomTimeSlots: false
                      }))}
                      className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl font-mono font-bold text-charcoal-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[10.5px] font-bold uppercase tracking-wider text-charcoal-600 mb-1">
                      Slot Gap (Minutes)
                    </label>
                    <input
                      type="number"
                      min="5"
                      max="240"
                      step="5"
                      value={slotDraft.intervalMinutes}
                      onChange={(e) => setSlotDraft(prev => ({
                        ...prev,
                        intervalMinutes: Math.max(5, Number(e.target.value) || 5),
                        useCustomTimeSlots: false
                      }))}
                      className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl font-mono font-bold text-charcoal-900"
                    />
                  </div>
                </div>

                {/* Preset Interval Buttons */}
                <div>
                  <span className="block text-[10.5px] font-bold uppercase tracking-wider text-charcoal-600 mb-2">
                    Quick Slot Time Presets
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {intervalPresets.map((mins) => {
                      const isSelected = !slotDraft.useCustomTimeSlots && Number(slotDraft.intervalMinutes) === mins;
                      return (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => handleIntervalSelect(mins)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${isSelected
                            ? 'bg-charcoal-900 text-gold-300 border-gold-400 shadow-sm'
                            : 'bg-sand-50 text-charcoal-700 border-sand-200 hover:border-gold-400'
                            }`}
                        >
                          {mins === 60 ? '60 Min (1 Hr)' : mins === 120 ? '120 Min (2 Hr)' : `${mins} Min`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Add Specific Custom Time Slot */}
                <div className="pt-3 border-t border-sand-100">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2.5">
                    <div className="flex flex-wrap items-end gap-2">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-600 mb-1">
                          Slot Start
                        </label>
                        <input
                          type="time"
                          value={newCustomSlotStart}
                          onChange={(e) => {
                            const val = e.target.value;
                            setNewCustomSlotStart(val);
                            if (val) {
                              setNewCustomSlotEnd(
                                minutesToTime(timeToMinutes(val) + Math.max(5, Number(slotDraft.intervalMinutes) || 15))
                              );
                            }
                          }}
                          className="px-2.5 py-1.5 text-xs bg-sand-50 border border-sand-200 rounded-xl font-mono font-bold text-charcoal-900"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-600 mb-1">
                          Slot End
                        </label>
                        <input
                          type="time"
                          value={newCustomSlotEnd}
                          onChange={(e) => setNewCustomSlotEnd(e.target.value)}
                          className="px-2.5 py-1.5 text-xs bg-sand-50 border border-sand-200 rounded-xl font-mono font-bold text-charcoal-900"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleAddCustomSlot}
                        className="inline-flex items-center space-x-1 px-3.5 py-2 rounded-xl bg-gold-500 hover:bg-gold-400 text-charcoal-950 text-xs font-bold uppercase tracking-wider transition shadow-xs"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Slot</span>
                      </button>
                    </div>

                    {slotDraft.useCustomTimeSlots && (
                      <button
                        type="button"
                        onClick={() => setSlotDraft(prev => ({ ...prev, useCustomTimeSlots: false }))}
                        className="inline-flex items-center space-x-1 px-3 py-2 rounded-xl bg-sand-100 hover:bg-sand-200 text-charcoal-800 text-[11px] font-bold uppercase tracking-wider transition self-start sm:self-auto"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reset to Interval</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Live Slot Preview Grid */}
                <div className="bg-sand-50/70 rounded-2xl p-3.5 border border-sand-200 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-charcoal-700">
                      Customer Booking Slot Preview
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-gold-50 border border-gold-200 text-gold-800 text-[10.5px] font-bold">
                      {previewSlots.length} {previewSlots.length === 1 ? 'Slot' : 'Slots'}
                    </span>
                  </div>

                  {previewSlots.length === 0 ? (
                    <p className="text-xs text-rose-600 font-medium py-2">
                      No slots generated. Check start/end times or add custom slots.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-52 overflow-y-auto p-1">
                      {previewSlots.map((slot) => (
                        <div
                          key={slot.key}
                          className="flex items-center justify-between gap-1 py-1.5 px-2.5 rounded-xl bg-white border border-sand-200 text-[10.5px] sm:text-[11px] font-bold text-charcoal-800 shadow-2xs"
                        >
                          <span className="truncate">{slot.formattedRange}</span>
                          <button
                            type="button"
                            onClick={() => handleRemovePreviewSlot(slot.startTime)}
                            className="p-0.5 rounded-md text-charcoal-400 hover:text-rose-600 hover:bg-rose-50 transition shrink-0"
                            title="Remove this time slot"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-sand-100 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsSlotModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-sand-100 hover:bg-sand-200 text-charcoal-700 text-xs font-bold uppercase tracking-wider transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveSlotSettings}
                  className="inline-flex items-center space-x-1.5 px-5 py-2.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-charcoal-950 text-xs font-bold uppercase tracking-wider transition shadow-md"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Slot Times</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

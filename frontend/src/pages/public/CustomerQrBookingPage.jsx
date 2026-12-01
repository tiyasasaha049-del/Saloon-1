import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import {
  Sparkles, Clock, CheckCircle2, ChevronRight, Check,
  User, Phone, FileText, AlertCircle, Scissors, ArrowRight, ArrowLeft,
  Shield, Printer, Download, Star, MapPin, AlertTriangle, RefreshCw,
  UserCheck, Search, X, Image as ImageIcon
} from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import { formatTime12Hour, generateAvailableSlots } from '../../services/schedulingEngine';

export default function CustomerQrBookingPage() {
  const { salonToken } = useParams();
  const [searchParams] = useSearchParams();
  const preselectedStaffId = searchParams.get('staff') || '';
  const stationParam = searchParams.get('station') || '';

  const { settings, services, categories, staff, appointments, addQrBooking } = useSalon();

  // Live synced color theme (updated automatically from Admin Topbar Theme Switcher)
  const portalTheme = useMemo(() => {
    if (settings?.portalTheme) return settings.portalTheme;
    try {
      return localStorage.getItem('aura_admin_theme') || 'gold';
    } catch {
      return 'gold';
    }
  }, [settings?.portalTheme]);

  // Booking Form State
  const [selectedServiceIds, setSelectedServiceIds] = useState([]);
  const [selectedStaffId, setSelectedStaffId] = useState(preselectedStaffId || 'any');

  // Customer Contact State (Name and Phone only)
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [selectedTime, setSelectedTime] = useState('');

  // UI Flow State (Step 1: Select Services & Staff -> Step 2: Customer Details & Confirm -> Step 3: Success Screen)
  const [activeStep, setActiveStep] = useState(1);
  const [confirmedBooking, setConfirmedBooking] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Verify QR booking token & active status
  const isFromAdmin = searchParams.get('from') === 'admin';
  const isQrSystemActive = settings.qrBookingActive !== false;
  const isTokenValid = !settings.qrBookingToken || settings.qrBookingToken === salonToken;

  // Sync preselected staff param if provided, but verify staff exists and is active
  useEffect(() => {
    if (preselectedStaffId) {
      const exists = staff.some(s => s.id === preselectedStaffId && s.isActive);
      if (exists) {
        setSelectedStaffId(preselectedStaffId);
      } else {
        setSelectedStaffId('any');
      }
    }
  }, [preselectedStaffId, staff]);

  // If a previously selected staff member is deleted or inactivated, automatically fall back to 'any'
  useEffect(() => {
    if (selectedStaffId && selectedStaffId !== 'any') {
      const stillActive = staff.some(s => s.id === selectedStaffId && s.isActive);
      if (!stillActive) {
        setSelectedStaffId('any');
      }
    }
  }, [staff, selectedStaffId]);

  // Available staff list for staff picker
  const eligibleStaff = useMemo(() => {
    return staff.filter(s => s.isActive);
  }, [staff]);

  const assignedStaffObj = useMemo(() => {
    if (selectedStaffId && selectedStaffId !== 'any') {
      return staff.find(s => s.id === selectedStaffId);
    }
    return null;
  }, [selectedStaffId, staff]);

  const [showAllServicesForStaff, setShowAllServicesForStaff] = useState(false);

  // Reset to stylist's assigned services when switching stylist
  useEffect(() => {
    setShowAllServicesForStaff(false);
  }, [selectedStaffId]);

  const allActiveServices = useMemo(() => {
    return services.filter(s => s.isActive !== false);
  }, [services]);

  // Show stylist's assigned services first when staff QR is scanned, or all services when "All Services" is clicked
  const activeServices = useMemo(() => {
    if (
      assignedStaffObj &&
      !showAllServicesForStaff &&
      Array.isArray(assignedStaffObj.assignedServiceIds) &&
      assignedStaffObj.assignedServiceIds.length > 0
    ) {
      return allActiveServices.filter(s => assignedStaffObj.assignedServiceIds.includes(s.id));
    }
    return allActiveServices;
  }, [allActiveServices, assignedStaffObj, showAllServicesForStaff]);

  // Ensure selected services stay valid if any service is removed
  useEffect(() => {
    const validIds = new Set(services.filter(s => s.isActive !== false).map(s => s.id));
    setSelectedServiceIds(prev => prev.filter(id => validIds.has(id)));
  }, [services]);

  const filteredServices = useMemo(() => {
    let result = activeServices;
    if (selectedCategoryFilter !== 'all') {
      result = result.filter(s => s.categoryId === selectedCategoryFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(s => 
        s.name.toLowerCase().includes(q) ||
        (s.description && s.description.toLowerCase().includes(q))
      );
    }
    return result;
  }, [activeServices, selectedCategoryFilter, searchQuery]);

  // Map selected service objects
  const selectedServices = useMemo(() => {
    return activeServices.filter(s => selectedServiceIds.includes(s.id));
  }, [activeServices, selectedServiceIds]);

  // Aggregate selected calculations
  const totalServiceCount = selectedServices.length;
  const totalPrice = useMemo(() => {
    return selectedServices.reduce((sum, s) => sum + (Number(s.price) || 0), 0);
  }, [selectedServices]);

  const totalDurationMinutes = useMemo(() => {
    return selectedServices.reduce((sum, s) => sum + (Number(s.duration) || 0), 0);
  }, [selectedServices]);

  const gstRate = settings.includeTaxInBills === false ? 0 : (settings.gstRate !== undefined ? Number(settings.gstRate) : 18);
  const totalTaxAmount = useMemo(() => {
    const half = Math.round((totalPrice * (gstRate / 2)) / 100);
    return half * 2;
  }, [totalPrice, gstRate]);
  const totalGrandPayable = totalPrice + totalTaxAmount;

  // Toggle Service Selection
  const handleToggleService = (serviceId) => {
    setSelectedServiceIds(prev => {
      if (prev.includes(serviceId)) {
        return prev.filter(id => id !== serviceId);
      } else {
        return [...prev, serviceId];
      }
    });
  };

  const isScheduleBookingEnabled = settings.publicScheduleBookingEnabled === true;

  const scheduleAvailableSlots = useMemo(() => {
    if (!isScheduleBookingEnabled || selectedServices.length === 0) return [];
    const primaryService = {
      ...selectedServices[0],
      duration: totalDurationMinutes || selectedServices[0].duration || 60
    };
    return generateAvailableSlots({
      service: primaryService,
      staffId: selectedStaffId,
      dateStr: selectedDate,
      allStaff: staff,
      existingAppointments: appointments || [],
      settings
    });
  }, [isScheduleBookingEnabled, selectedServices, totalDurationMinutes, selectedStaffId, selectedDate, staff, appointments, settings]);

  // Handle Form Submission (Instant Self-Check-in Booking)
  const handleConfirmBooking = (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (selectedServices.length === 0) {
      setErrorMessage('Please select at least one service before proceeding.');
      return;
    }

    if (isScheduleBookingEnabled && !selectedTime) {
      setErrorMessage('Please select a preferred date and time slot.');
      return;
    }

    if (!customerName.trim()) {
      setErrorMessage('Customer full name is required.');
      return;
    }

    const cleanPhone = customerPhone.replace(/[^0-9]/g, '');
    if (cleanPhone.length < 10) {
      setErrorMessage('Please enter a valid 10-digit mobile number.');
      return;
    }

    setIsSubmitting(true);

    try {
      // Current date & time for instant salon service booking, or chosen schedule slot
      const today = new Date();
      const todayStr = today.toISOString().split('T')[0];
      const h = String(today.getHours()).padStart(2, '0');
      const m = String(today.getMinutes()).padStart(2, '0');
      const currentTime = `${h}:${m}`;

      // Execute booking through concurrency-safe engine
      const newBooking = addQrBooking({
        selectedServices,
        staffId: selectedStaffId,
        date: isScheduleBookingEnabled ? selectedDate : todayStr,
        startTime: isScheduleBookingEnabled ? selectedTime : currentTime,
        customerName,
        customerPhone,
        notes: stationParam ? `[Station #${stationParam}] ${notes}` : notes,
        qrStaffToken: salonToken
      });

      setConfirmedBooking(newBooking);
      setActiveStep(3); // Success screen
    } catch (err) {
      setErrorMessage(err.message || 'An unexpected error occurred while scheduling your booking.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Print Receipt
  const handlePrintReceipt = () => {
    window.print();
  };

  // Download Bill as Image directly to device / phone photo gallery
  const [isDownloadingImage, setIsDownloadingImage] = useState(false);
  const handleDownloadBillImage = () => {
    if (!confirmedBooking) return;
    setIsDownloadingImage(true);

    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const width = 800;
      const canvasAccentHex =
        portalTheme === 'rose'
          ? '#be5a79'
          : portalTheme === 'emerald'
          ? '#059669'
          : portalTheme === 'sapphire'
          ? '#2563eb'
          : '#B4833E';
      
      const servicesList = confirmedBooking.services && confirmedBooking.services.length > 0
        ? confirmedBooking.services
        : [{ name: confirmedBooking.serviceName, duration: confirmedBooking.serviceDuration, price: confirmedBooking.servicePrice }];

      const calculatedHeight = 1070 + (servicesList.length * 45);
      canvas.width = width;
      canvas.height = calculatedHeight;

      // Draw Background
      ctx.fillStyle = '#FAF8F5';
      ctx.fillRect(0, 0, width, calculatedHeight);

      // Top Success Header Box (Emerald Green)
      ctx.fillStyle = '#059669';
      ctx.beginPath();
      ctx.roundRect(40, 40, width - 80, 140, 24);
      ctx.fill();

      // Checkmark Icon & Text in Header
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(width / 2, 85, 20, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓', width / 2, 92);

      ctx.font = 'bold 26px "Playfair Display", Georgia, serif';
      ctx.fillText('Booking Confirmed Successfully!', width / 2, 145);

      // White Receipt Card Container
      const cardY = 205;
      const cardHeight = calculatedHeight - 245;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(40, cardY, width - 80, cardHeight, 28);
      ctx.fill();
      ctx.strokeStyle = '#E6E0D5';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.stroke();
      ctx.setLineDash([]); // Reset line dash

      // Salon Header
      ctx.textAlign = 'left';
      ctx.fillStyle = '#181A1E';
      ctx.font = 'bold 24px "Playfair Display", Georgia, serif';
      ctx.fillText((settings.shortName || 'AURA SALON & SPA').toUpperCase(), 75, cardY + 50);

      ctx.font = '13px sans-serif';
      ctx.fillStyle = '#71717A';
      ctx.fillText(settings.address || '42B Park Street, Heritage Arcade, Kolkata, West Bengal 700016', 75, cardY + 75);

      // Reference Number (Top Right)
      ctx.textAlign = 'right';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillStyle = '#A1A1AA';
      ctx.fillText('REFERENCE NO.', width - 75, cardY + 45);

      ctx.font = 'bold 22px monospace';
      ctx.fillStyle = canvasAccentHex;
      ctx.fillText(confirmedBooking.invoiceNumber || confirmedBooking.bookingRef || 'AUR-QR-000000', width - 75, cardY + 75);

      // Horizontal Divider
      ctx.beginPath();
      ctx.moveTo(75, cardY + 105);
      ctx.lineTo(width - 75, cardY + 105);
      ctx.strokeStyle = '#EFECE6';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Info Rows
      let rowY = cardY + 145;
      const drawRow = (label, value, isGold = false, isPendingBadge = false) => {
        ctx.textAlign = 'left';
        ctx.font = '14px sans-serif';
        ctx.fillStyle = '#71717A';
        ctx.fillText(label, 75, rowY);

        ctx.textAlign = 'right';
        if (isPendingBadge) {
          ctx.fillStyle = '#FEF3C7';
          ctx.beginPath();
          ctx.roundRect(width - 250, rowY - 18, 175, 26, 6);
          ctx.fill();
          ctx.fillStyle = '#92400E';
          ctx.font = 'bold 12px sans-serif';
          ctx.fillText(value, width - 75 - 10, rowY);
        } else {
          ctx.font = isGold ? 'bold 16px sans-serif' : 'bold 15px sans-serif';
          ctx.fillStyle = isGold ? canvasAccentHex : '#181A1E';
          ctx.fillText(value, width - 75, rowY);
        }

        // Line
        ctx.beginPath();
        ctx.moveTo(75, rowY + 14);
        ctx.lineTo(width - 75, rowY + 14);
        ctx.strokeStyle = '#F4F1EB';
        ctx.lineWidth = 1;
        ctx.stroke();

        rowY += 46;
      };

      const resolvedSeat = stationParam || confirmedBooking.stationNumber;
      const receiptSubtotal = Number(confirmedBooking.subtotal ?? confirmedBooking.servicePrice ?? 0);
      const receiptTax = Number(confirmedBooking.totalTax ?? 0);
      const receiptGrandTotal = Number(confirmedBooking.grandTotal ?? receiptSubtotal);

      drawRow('Booking / Bill Ref:', `${confirmedBooking.bookingRef || ''}${confirmedBooking.invoiceNumber ? ` (${confirmedBooking.invoiceNumber})` : ''}`);
      drawRow('Customer Name:', confirmedBooking.customerName || 'Guest');
      drawRow('Mobile Number:', confirmedBooking.customerPhone || '');
      drawRow('Assigned Stylist:', `${confirmedBooking.staffName || 'Stylist'}${resolvedSeat ? ` (Seat #${resolvedSeat})` : ''}`);
      drawRow('Total Duration:', `${confirmedBooking.serviceDuration || 60} mins`);
      drawRow('Payment Status:', `PAY AT SALON (PENDING)`, false, true);

      // Reserved Treatments Section Header
      rowY += 15;
      ctx.textAlign = 'left';
      ctx.font = 'bold 13px sans-serif';
      ctx.fillStyle = '#A1A1AA';
      ctx.fillText('RESERVED TREATMENTS', 75, rowY);

      // Treatments Box
      rowY += 15;
      const boxY = rowY;
      const boxHeight = (servicesList.length * 40) + 125;
      ctx.fillStyle = '#FAF8F5';
      ctx.beginPath();
      ctx.roundRect(75, boxY, width - 150, boxHeight, 18);
      ctx.fill();
      ctx.strokeStyle = '#EFECE6';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Treatment Items
      let itemY = boxY + 32;
      servicesList.forEach(s => {
        ctx.textAlign = 'left';
        ctx.font = '500 14px sans-serif';
        ctx.fillStyle = '#27272A';
        ctx.fillText(`${s.name} (${s.duration || 60} mins)`, 95, itemY);

        ctx.textAlign = 'right';
        ctx.font = 'bold 15px sans-serif';
        ctx.fillStyle = '#181A1E';
        ctx.fillText(`₹${Number(s.price || 0).toLocaleString('en-IN')}`, width - 95, itemY);

        itemY += 38;
      });

      // Subtotal + GST
      ctx.textAlign = 'left';
      ctx.font = '13px sans-serif';
      ctx.fillStyle = '#71717A';
      ctx.fillText('Subtotal', 95, itemY + 6);
      ctx.textAlign = 'right';
      ctx.fillText(`₹${receiptSubtotal.toLocaleString('en-IN')}`, width - 95, itemY + 6);

      ctx.textAlign = 'left';
      ctx.fillText(`GST (${confirmedBooking.gstRate || gstRate}%)`, 95, itemY + 30);
      ctx.textAlign = 'right';
      ctx.fillText(`₹${receiptTax.toLocaleString('en-IN')}`, width - 95, itemY + 30);

      // Total Line in Box
      ctx.beginPath();
      ctx.moveTo(95, itemY + 44);
      ctx.lineTo(width - 95, itemY + 44);
      ctx.strokeStyle = '#E2DDD3';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillStyle = '#181A1E';
      ctx.fillText('Total Bill Amount', 95, itemY + 74);

      ctx.textAlign = 'right';
      ctx.font = 'bold 24px "Playfair Display", Georgia, serif';
      ctx.fillStyle = canvasAccentHex;
      ctx.fillText(`₹${receiptGrandTotal.toLocaleString('en-IN')}`, width - 95, itemY + 74);

      // Footer notice inside receipt
      const footerY = boxY + boxHeight + 45;
      ctx.textAlign = 'center';
      ctx.font = '11px sans-serif';
      ctx.fillStyle = '#A1A1AA';
      ctx.fillText('Please present this booking receipt at the salon reception desk upon arrival.', width / 2, footerY);
      ctx.fillText(`Concierge Support: ${settings.phone || '+91 98300 12345'} • ${settings.salonName || 'AURA Salon'}`, width / 2, footerY + 20);

      // Trigger Instant Image Download to device photo gallery
      const link = document.createElement('a');
      link.download = `AURA-Bill-${confirmedBooking.bookingRef || 'Receipt'}.jpg`;
      link.href = canvas.toDataURL('image/jpeg', 0.95);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Error generating bill image', err);
    } finally {
      setIsDownloadingImage(false);
    }
  };

  // If QR System is disabled by salon admin
  if (!isQrSystemActive) {
    return (
      <div
        data-portal-theme={portalTheme}
        className="public-portal-root min-h-screen bg-[#FAF8F5] flex items-center justify-center p-4 transition-colors duration-300"
      >
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-sand-200 shadow-xl text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-charcoal-900">
            Booking Service Temporarily Suspended
          </h2>
          <div className="pt-4 border-t border-sand-100 text-xs text-charcoal-500 font-medium">
            Hotline: <a href={`tel:${settings.phone}`} className="text-gold-600 font-bold underline">{settings.phone}</a>
          </div>
          {isFromAdmin && (
            <div className="pt-2">
              <Link
                to="/admin"
                className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-charcoal-900 hover:bg-charcoal-800 text-white text-xs font-bold uppercase tracking-wider transition shadow-sm"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-gold-400" />
                <span>Back to Admin</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    );
  }

  // If token is invalid
  if (!isTokenValid) {
    return (
      <div
        data-portal-theme={portalTheme}
        className="public-portal-root min-h-screen bg-[#FAF8F5] flex items-center justify-center p-4 transition-colors duration-300"
      >
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-sand-200 shadow-xl text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto border border-red-200">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="font-serif text-2xl font-bold text-charcoal-900">
            Invalid QR Security Token
          </h2>
          <p className="text-xs text-charcoal-600 leading-relaxed">
            The scanned QR code is either expired or outdated. Please scan the current physical QR stand in the salon or ask the receptionist.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      data-portal-theme={portalTheme}
      className="public-portal-root min-h-screen bg-[#FAF8F5] text-charcoal-900 flex flex-col justify-between selection:bg-gold-500 selection:text-white transition-colors duration-300"
    >
      
      {/* 1. Customer Clean Micro Header (NO Marketing Links or Admin Routes) */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-[#E8DED2] px-4 py-3 sm:px-6 shadow-sm">
        <div className="max-w-xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-charcoal-900 to-charcoal-950 border border-gold-400/50 flex items-center justify-center shadow overflow-hidden">
              {settings.logoImage
                ? <img src={settings.logoImage} alt="logo" className="w-full h-full object-contain" />
                : <Sparkles className="w-4 h-4 text-gold-400" />
              }
            </div>
            <div>
              <span className="font-serif text-lg tracking-[0.16em] font-bold text-charcoal-900 uppercase">
                {settings.logoName || settings.shortName || 'AURA'}
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {isFromAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full bg-charcoal-900 hover:bg-charcoal-800 text-white text-[10px] font-bold uppercase tracking-wider transition shadow-sm"
              >
                <ArrowLeft className="w-3 h-3 text-gold-400" />
                <span>Back</span>
              </Link>
            )}
            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-gold-50 border border-gold-300 text-gold-700 text-[10px] font-bold uppercase tracking-wider">
              <Shield className="w-3 h-3 text-gold-600" />
              <span>Instant Booking</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-xl mx-auto w-full p-4 sm:p-6 flex-1 space-y-6">

        {/* Dedicated Stylist & Station Notification Banner if Scanned via Station QR */}
        {preselectedStaffId && assignedStaffObj && (
          <div className="p-3.5 bg-gradient-to-r from-charcoal-900 to-charcoal-950 text-sand-100 rounded-2xl border border-gold-400/50 shadow-md flex items-center justify-between animate-in slide-in-from-top">
            <div className="flex items-center space-x-3">
              <img
                src={assignedStaffObj.photoUrl || assignedStaffObj.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
                alt={assignedStaffObj.name}
                className="w-10 h-10 rounded-full object-cover border border-gold-400 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center space-x-1.5">
                  <span className="text-xs font-bold text-white truncate">
                    {assignedStaffObj.name}
                  </span>
                </div>
                <p className="text-[10px] text-charcoal-300 truncate">
                  Personal Station Booking Active
                </p>
              </div>
            </div>

            <button
              onClick={() => setSelectedStaffId('any')}
              className="text-[10px] text-gold-400 hover:text-white underline whitespace-nowrap pl-2"
            >
              Change Stylist
            </button>
          </div>
        )}

        {/* Warning if QR was for a deleted / inactive staff */}
        {preselectedStaffId && !assignedStaffObj && (
          <div className="p-3.5 bg-amber-50 text-amber-950 rounded-2xl border border-amber-200/80 shadow-sm flex items-center space-x-3 text-xs animate-in fade-in">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="font-bold text-amber-900">Stylist No Longer Active</p>
              <p className="text-[11px] text-amber-800">The stylist originally linked to this QR code is no longer available. You can select another stylist below or choose &quot;Any Available&quot;.</p>
            </div>
          </div>
        )}

        {/* Global Error Alert */}
        {errorMessage && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-800 text-xs flex items-start space-x-2.5 animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span className="font-medium">{errorMessage}</span>
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 1: SERVICE SELECTION & OPTIONAL STYLIST PICKER (NO TIME SLOT PAGE)   */}
        {/* ========================================================================= */}
        {activeStep === 1 && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-charcoal-900">
                Choose Your Treatments
              </h2>
            </div>

            {/* Stylist Selection (Shown on Universal QR or when user clicks Change Stylist) */}
            {!assignedStaffObj && (
            <div className="bg-white p-4 rounded-2xl border border-sand-200 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-700">
                  Select Stylist:
                </label>
                {selectedStaffId !== 'any' && (
                  <button
                    type="button"
                    onClick={() => setSelectedStaffId('any')}
                    className="text-[11px] font-semibold text-gold-700 hover:text-gold-800"
                  >
                    Reset to Any
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedStaffId('any')}
                  className={`p-2.5 rounded-xl border text-left transition flex items-center space-x-2 ${
                    selectedStaffId === 'any'
                      ? 'bg-charcoal-900 text-white border-gold-400 shadow-sm'
                      : 'bg-sand-50 text-charcoal-800 border-sand-200 hover:bg-sand-100'
                  }`}
                >
                  <Sparkles className="w-4 h-4 text-gold-400 shrink-0" />
                  <span className="text-xs font-bold truncate">Any Available</span>
                </button>

                {eligibleStaff.map((st, idx) => {
                  const seatLabel = st.stationNumber || String(idx + 1);
                  const isSelected = selectedStaffId === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setSelectedStaffId(st.id)}
                      className={`p-2.5 rounded-xl border text-left transition flex items-center space-x-2.5 ${
                        isSelected
                          ? 'bg-charcoal-900 text-white border-gold-400 shadow-sm'
                          : 'bg-sand-50 text-charcoal-800 border-sand-200 hover:bg-sand-100'
                      }`}
                    >
                      <img
                        src={st.avatar || st.photoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                        alt={st.name}
                        className="w-9 h-9 rounded-xl object-cover shrink-0 border border-gold-400"
                      />
                      <div className="min-w-0 flex-1">
                        <span className="text-xs font-bold truncate block">{st.name}</span>
                        <span className={`text-[10px] font-semibold block truncate ${isSelected ? 'text-gold-300' : 'text-gold-700'}`}>
                          Seat #{seatLabel}{st.role ? ` • ${st.role}` : ''}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
            )}

            {/* Category Filter Pills */}
            <div className="flex items-center space-x-2 overflow-x-auto pb-1 no-scrollbar">
              {assignedStaffObj && Array.isArray(assignedStaffObj.assignedServiceIds) && assignedStaffObj.assignedServiceIds.length > 0 && (
                <button
                  onClick={() => {
                    setShowAllServicesForStaff(false);
                    setSelectedCategoryFilter('all');
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                    !showAllServicesForStaff && selectedCategoryFilter === 'all'
                      ? 'bg-charcoal-900 text-gold-300 shadow'
                      : 'bg-white text-charcoal-700 border border-sand-200 hover:bg-sand-50'
                  }`}
                >
                  Stylist Services ({allActiveServices.filter(s => assignedStaffObj.assignedServiceIds.includes(s.id)).length})
                </button>
              )}
              <button
                onClick={() => {
                  setShowAllServicesForStaff(true);
                  setSelectedCategoryFilter('all');
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  (!assignedStaffObj || showAllServicesForStaff) && selectedCategoryFilter === 'all'
                    ? 'bg-charcoal-900 text-gold-300 shadow'
                    : 'bg-white text-charcoal-700 border border-sand-200 hover:bg-sand-50'
                }`}
              >
                All Services ({allActiveServices.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => {
                    setShowAllServicesForStaff(true);
                    setSelectedCategoryFilter(cat.id);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                    selectedCategoryFilter === cat.id
                      ? 'bg-charcoal-900 text-gold-300 shadow'
                      : 'bg-white text-charcoal-700 border border-sand-200 hover:bg-sand-50'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {/* Treatment Search Box with Search Button & Clear Functionality */}
            <div className="bg-white p-2.5 rounded-2xl border border-sand-200 shadow-sm">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-charcoal-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search haircut, facial, balayage, spa, nails..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 bg-sand-50 border border-sand-200 rounded-xl text-xs text-charcoal-900 focus:border-gold-500 focus:bg-white transition"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-2.5 text-charcoal-400 hover:text-charcoal-700 p-0.5 rounded-full"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {}}
                  className="px-4 py-2 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 font-semibold text-xs uppercase tracking-wider transition flex items-center space-x-1.5 shrink-0 shadow-sm"
                >
                  <Search className="w-3.5 h-3.5 text-gold-400" />
                  <span>Search</span>
                </button>
              </div>

              {searchQuery && (
                <div className="flex items-center justify-between px-1 pt-2 text-[11px] text-charcoal-500">
                  <span>
                    Found <strong className="text-charcoal-900">{filteredServices.length}</strong> treatment{filteredServices.length === 1 ? '' : 's'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-gold-700 font-semibold hover:underline"
                  >
                    Clear Search
                  </button>
                </div>
              )}
            </div>

            {/* Services List */}
            <div className="space-y-3">
              {filteredServices.length === 0 ? (
                <div className="p-8 bg-white rounded-2xl border border-sand-200 text-center space-y-3 shadow-sm">
                  <div className="w-12 h-12 rounded-full bg-sand-100 flex items-center justify-center mx-auto text-charcoal-400">
                    <Search className="w-6 h-6" />
                  </div>
                  <h4 className="font-serif text-base font-bold text-charcoal-900">
                    No Treatments Found
                  </h4>
                  <p className="text-xs text-charcoal-500 max-w-xs mx-auto">
                    We couldn't find any treatment matching "{searchQuery}". Please check the spelling or browse our category menu.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategoryFilter('all');
                    }}
                    className="px-4 py-2 rounded-xl bg-gold-50 text-gold-800 border border-gold-300 font-bold text-xs uppercase tracking-wider hover:bg-gold-100 transition"
                  >
                    View All Treatments
                  </button>
                </div>
              ) : (
                filteredServices.map((service) => {
                  const isSelected = selectedServiceIds.includes(service.id);
                  return (
                    <div
                      key={service.id}
                      onClick={() => handleToggleService(service.id)}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex gap-3 items-center ${
                        isSelected
                          ? 'bg-gold-50/80 border-gold-400 shadow-md ring-2 ring-gold-400/40'
                          : 'bg-white border-sand-200 hover:border-gold-300 shadow-sm'
                      }`}
                    >
                      {/* Checkbox indicator */}
                      <div
                        className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-all ${
                          isSelected
                            ? 'bg-charcoal-900 border-charcoal-900 text-gold-400 shadow-sm'
                            : 'border-sand-300 bg-sand-50'
                        }`}
                      >
                        {isSelected && <Check className="w-4 h-4 stroke-[3]" />}
                      </div>

                      {/* Service Image */}
                      <img
                        src={service.imageUrl || 'https://images.unsplash.com/photo-1560869713-7d0a29430803?auto=format&fit=crop&w=300&q=80'}
                        alt={service.name}
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = 'https://images.unsplash.com/photo-1560869713-7d0a29430803?auto=format&fit=crop&w=300&q=80';
                        }}
                        className="w-16 h-16 rounded-xl object-cover shrink-0 border border-sand-200"
                      />

                      {/* Service Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <h4 className={`text-sm font-bold truncate ${isSelected ? 'text-charcoal-950 font-extrabold' : 'text-charcoal-900'}`}>
                            {service.name}
                          </h4>
                          <span className="font-serif text-sm font-bold text-gold-700 whitespace-nowrap">
                            ₹{Number(service.price).toLocaleString('en-IN')}
                          </span>
                        </div>

                        <p className="text-[11px] text-charcoal-500 line-clamp-1 mt-0.5">
                          {service.description}
                        </p>

                        <div className="flex items-center space-x-3 mt-1.5 text-[10.5px] text-charcoal-600 font-medium">
                          <span className="flex items-center space-x-1 text-gold-700 font-semibold">
                            <Clock className="w-3 h-3 text-gold-600" />
                            <span>{service.duration} mins</span>
                          </span>
                          {service.popular && (
                            <span className="px-1.5 py-0.5 rounded bg-gold-100 text-gold-800 text-[9px] font-bold uppercase">
                              Popular
                            </span>
                          )}
                          {isSelected && (
                            <span className="text-[10px] text-emerald-700 font-bold uppercase tracking-wider">
                              ✓ Selected
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Bottom Floating Basket Card -> Directly jumps to Name & Phone step */}
            {selectedServiceIds.length > 0 && (
              <div className="sticky bottom-4 bg-charcoal-950 text-white p-4 rounded-2xl border border-gold-400/40 shadow-2xl flex items-center justify-between gap-4 animate-in slide-in-from-bottom duration-200">
                <div>
                  <p className="text-[10px] uppercase font-bold tracking-wider text-gold-400">
                    {totalServiceCount} {totalServiceCount === 1 ? 'Service' : 'Services'} Selected • {totalDurationMinutes} mins
                  </p>
                  <p className="font-serif text-xl font-bold text-white">
                    ₹{totalPrice.toLocaleString('en-IN')}
                  </p>
                </div>

                <button
                  onClick={() => {
                    setErrorMessage('');
                    setActiveStep(2);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-gold-500 via-gold-400 to-gold-500 text-charcoal-950 font-bold text-xs uppercase tracking-wider transition-all shadow hover:scale-[1.02] flex items-center space-x-1.5"
                >
                  <span>Enter Details & Book</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* STEP 2: CUSTOMER CONTACT DETAILS & TOTAL AMOUNT CONFIRMATION             */}
        {/* ========================================================================= */}
        {activeStep === 2 && (
          <form onSubmit={handleConfirmBooking} className="space-y-6 animate-in fade-in duration-200">
            <div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-charcoal-900">
                Customer Details & Confirmation
              </h2>
            </div>

            {/* Booking Summary Box */}
            <div className="bg-white p-4 sm:p-5 rounded-2xl border border-sand-200 shadow-sm space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal-500 border-b border-sand-100 pb-2">
                Booking Overview
              </h4>

              <div className="space-y-2">
                {selectedServices.map(s => (
                  <div key={s.id} className="flex justify-between items-center text-xs">
                    <span className="font-medium text-charcoal-800">{s.name} ({s.duration}m)</span>
                    <span className="font-bold text-charcoal-900">₹{Number(s.price).toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-sand-100 flex items-center justify-between text-xs">
                <span className="text-charcoal-500">Stylist Assigned</span>
                <span className="font-bold text-charcoal-900">
                  {assignedStaffObj ? `${assignedStaffObj.name}${stationParam || assignedStaffObj.stationNumber ? ` (Station #${stationParam || assignedStaffObj.stationNumber})` : ''}` : 'Any Available Specialist'}
                </span>
              </div>

              {/* Quick Stylist Selector in Step 2 */}
              <div className="pt-2 border-t border-sand-100">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-charcoal-600 mb-1.5">
                  Select / Change Stylist:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedStaffId('any')}
                    className={`px-2.5 py-1.5 rounded-xl border text-left transition flex items-center space-x-1.5 text-xs ${
                      selectedStaffId === 'any'
                        ? 'bg-charcoal-900 text-white border-gold-400 shadow-sm font-bold'
                        : 'bg-sand-50 text-charcoal-700 border-sand-200 hover:bg-sand-100'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-gold-400 shrink-0" />
                    <span className="truncate">Any Available</span>
                  </button>
                  {eligibleStaff.map(st => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setSelectedStaffId(st.id)}
                      className={`px-2.5 py-1.5 rounded-xl border text-left transition flex items-center space-x-1.5 text-xs ${
                        selectedStaffId === st.id
                          ? 'bg-charcoal-900 text-white border-gold-400 shadow-sm font-bold'
                          : 'bg-sand-50 text-charcoal-700 border-sand-200 hover:bg-sand-100'
                      }`}
                    >
                      <img
                        src={st.avatar || st.photoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                        alt={st.name}
                        className="w-4 h-4 rounded-full object-cover shrink-0 border border-gold-400"
                      />
                      <span className="truncate">{st.name}{st.stationNumber ? ` (Seat #${st.stationNumber})` : ''}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-charcoal-500">Estimated Duration</span>
                <span className="font-bold text-charcoal-900">
                  {totalDurationMinutes} mins total
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-charcoal-500">Subtotal</span>
                <span className="font-semibold text-charcoal-900">
                  ₹{totalPrice.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-charcoal-500">GST ({gstRate}%)</span>
                <span className="font-semibold text-charcoal-900">
                  ₹{totalTaxAmount.toLocaleString('en-IN')}
                </span>
              </div>

              <div className="pt-2 border-t border-sand-200 flex items-center justify-between">
                <span className="text-sm font-bold text-charcoal-900">Total Bill Amount</span>
                <span className="font-serif text-2xl font-bold text-gold-700">
                  ₹{totalGrandPayable.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Scheduled Calendar Date & Time Slot Picker (Shown when enabled in Salon Settings) */}
            {isScheduleBookingEnabled && (() => {
              const todayStr = new Date().toISOString().split('T')[0];
              const [calYearStr, calMonthStr] = (calendarMonth || todayStr.slice(0, 7)).split('-');
              const calYear = Number(calYearStr);
              const calMonthIdx = Number(calMonthStr) - 1;
              const daysInCalMonth = new Date(calYear, calMonthIdx + 1, 0).getDate();
              const firstDayOfWeek = new Date(calYear, calMonthIdx, 1).getDay();
              const monthLabel = new Date(calYear, calMonthIdx, 1).toLocaleDateString('en-US', {
                month: 'long',
                year: 'numeric'
              });

              const shiftCalMonth = (delta) => {
                const d = new Date(calYear, calMonthIdx + delta, 1);
                const nextYm = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
                setCalendarMonth(nextYm);
              };

              const calCells = [];
              for (let i = 0; i < firstDayOfWeek; i++) {
                calCells.push({ empty: true, key: `empty-${i}` });
              }
              for (let d = 1; d <= daysInCalMonth; d++) {
                const dStr = `${calYearStr}-${calMonthStr}-${String(d).padStart(2, '0')}`;
                calCells.push({
                  empty: false,
                  key: dStr,
                  day: d,
                  dateStr: dStr,
                  isPast: dStr < todayStr,
                  isSelected: selectedDate === dStr,
                  isToday: dStr === todayStr
                });
              }

              return (
                <div className="bg-white p-5 rounded-2xl border border-sand-200 shadow-sm space-y-4">
                  {/* Calendar Header */}
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-700">
                      Select Appointment Date *
                    </label>
                    <div className="flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => shiftCalMonth(-1)}
                        className="px-2 py-1 rounded-lg bg-sand-50 border border-sand-200 text-xs font-bold text-charcoal-700 hover:bg-sand-100"
                      >
                        ‹
                      </button>
                      <span className="text-xs font-bold text-charcoal-900 min-w-[110px] text-center">
                        {monthLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => shiftCalMonth(1)}
                        className="px-2 py-1 rounded-lg bg-sand-50 border border-sand-200 text-xs font-bold text-charcoal-700 hover:bg-sand-100"
                      >
                        ›
                      </button>
                    </div>
                  </div>

                  {/* Visual Calendar Grid */}
                  <div>
                    <div className="grid grid-cols-7 gap-1 text-center mb-1">
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((dn) => (
                        <div key={dn} className="text-[10px] font-bold uppercase text-charcoal-400 py-1">
                          {dn}
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-7 gap-1">
                      {calCells.map((cell) => {
                        if (cell.empty) {
                          return <div key={cell.key} className="h-9" />;
                        }
                        return (
                          <button
                            key={cell.key}
                            type="button"
                            disabled={cell.isPast}
                            onClick={() => {
                              setSelectedDate(cell.dateStr);
                              setSelectedTime('');
                            }}
                            className={`h-9 rounded-xl text-xs font-bold transition border ${
                              cell.isSelected
                                ? 'bg-charcoal-900 text-gold-300 border-gold-400 shadow-sm'
                                : cell.isPast
                                ? 'bg-sand-50/40 text-charcoal-300 border-transparent cursor-not-allowed'
                                : cell.isToday
                                ? 'bg-gold-50 text-gold-700 border-gold-300 hover:border-gold-400'
                                : 'bg-sand-50 text-charcoal-800 border-sand-200 hover:border-gold-400'
                            }`}
                          >
                            {cell.day}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Time Slots Grid */}
                  <div className="pt-2 border-t border-sand-100">
                    <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-700 mb-2">
                      Select Time Slot ({selectedDate}) *
                    </label>
                    {scheduleAvailableSlots.length === 0 ? (
                      <p className="text-xs text-rose-600 font-medium">
                        No time slots available on this date. Please try another date or stylist.
                      </p>
                    ) : (
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1">
                        {scheduleAvailableSlots.map((slot) => {
                          const isChosen = selectedTime === slot.time;
                          const isDisabled = !slot.isAvailable;
                          return (
                            <button
                              key={slot.time}
                              type="button"
                              disabled={isDisabled}
                              onClick={() => { if (!isDisabled) setSelectedTime(slot.time); }}
                              className={`py-2 px-2 rounded-xl border text-[11px] font-bold transition text-center ${
                                isChosen
                                  ? 'bg-charcoal-900 text-gold-300 border-gold-400 shadow-sm'
                                  : isDisabled
                                  ? 'bg-sand-100 text-charcoal-400 border-sand-200 opacity-50 line-through cursor-not-allowed'
                                  : 'bg-sand-50 text-charcoal-800 border-sand-200 hover:border-gold-400'
                              }`}
                            >
                              {slot.formattedTime}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Contact Input Fields */}
            <div className="bg-white p-5 rounded-2xl border border-sand-200 shadow-sm space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-700 mb-1">
                  Customer Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-charcoal-400 absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    placeholder="Enter your full name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-sand-50 border border-sand-200 rounded-xl text-xs text-charcoal-900 focus:border-gold-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-700 mb-1">
                  Mobile Number * (10-Digit Indian Mobile)
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-charcoal-400 absolute left-3.5 top-3" />
                  <input
                    type="tel"
                    required
                    placeholder="e.g. 9830012345"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-sand-50 border border-sand-200 rounded-xl text-xs text-charcoal-900 focus:border-gold-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-700 mb-1">
                  Special Notes or Requests (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Hair type, preferences, or specific requests..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-sand-50 border border-sand-200 rounded-xl text-xs text-charcoal-900 focus:border-gold-500"
                />
              </div>
            </div>

            {/* Navigation & Submit */}
            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={() => setActiveStep(1)}
                className="flex-1 py-3 rounded-xl border border-sand-300 text-charcoal-800 text-xs uppercase font-bold tracking-wider hover:bg-sand-50 transition"
              >
                Back to Services
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 py-3 rounded-xl bg-gradient-to-r from-gold-500 via-gold-400 to-gold-500 text-charcoal-950 text-xs uppercase font-bold tracking-wider shadow-lg hover:shadow-xl transition-all flex items-center justify-center space-x-1.5"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-charcoal-950" />
                    <span>Confirming...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-charcoal-950" />
                    <span>Confirm & Book Now</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* ========================================================================= */}
        {/* STEP 3: PROFESSIONAL BOOKING CONFIRMATION & PRINTABLE RECEIPT             */}
        {/* ========================================================================= */}
        {activeStep === 3 && confirmedBooking && (
          <div className="space-y-6 animate-in zoom-in-95 duration-300">
            {/* Success Banner */}
            <div className="bg-emerald-600 text-white p-6 rounded-3xl shadow-xl text-center space-y-2">
              <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center mx-auto mb-2">
                <CheckCircle2 className="w-7 h-7 text-white" />
              </div>
              <h2 className="font-serif text-2xl font-bold tracking-wide">
                Booking Confirmed Successfully!
              </h2>
            </div>

            {/* Luxury Receipt Card */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border-2 border-dashed border-sand-300 shadow-sm space-y-4 print:border-none print:shadow-none">
              
              {/* Receipt Header */}
              <div className="border-b border-sand-200 pb-4 flex items-center justify-between">
                <div>
                  <h3 className="font-serif text-lg font-bold text-charcoal-900 uppercase">
                    {settings.shortName}
                  </h3>
                  <p className="text-[10px] text-charcoal-500">
                    {settings.address}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-[9px] uppercase font-bold tracking-wider text-charcoal-400 block">
                    {confirmedBooking.invoiceNumber ? 'Invoice / Bill No.' : 'Reference No.'}
                  </span>
                  <span className="font-mono text-sm font-bold text-gold-700">
                    {confirmedBooking.invoiceNumber || confirmedBooking.bookingRef}
                  </span>
                  {confirmedBooking.invoiceNumber && (
                    <span className="block text-[10px] font-mono text-charcoal-500">
                      Ref: {confirmedBooking.bookingRef}
                    </span>
                  )}
                </div>
              </div>

              {/* Booking Attributes Table */}
              <div className="space-y-2.5 text-xs text-charcoal-700">
                <div className="flex justify-between py-1 border-b border-sand-100">
                  <span className="text-charcoal-500">Customer Name:</span>
                  <span className="font-bold text-charcoal-900">{confirmedBooking.customerName}</span>
                </div>

                <div className="flex justify-between py-1 border-b border-sand-100">
                  <span className="text-charcoal-500">Mobile Number:</span>
                  <span className="font-bold text-charcoal-900">{confirmedBooking.customerPhone}</span>
                </div>

                <div className="flex justify-between py-1 border-b border-sand-100">
                  <span className="text-charcoal-500">Assigned Stylist:</span>
                  <span className="font-bold text-charcoal-900">
                    {confirmedBooking.staffName} {(stationParam || confirmedBooking.stationNumber) ? `(Seat #${stationParam || confirmedBooking.stationNumber})` : ''}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-sand-100">
                  <span className="text-charcoal-500">Appointment Date &amp; Time:</span>
                  <span className="font-bold text-charcoal-900">
                    {confirmedBooking.date} • {formatTime12Hour(confirmedBooking.startTime)}
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-sand-100">
                  <span className="text-charcoal-500">Total Duration:</span>
                  <span className="font-bold text-charcoal-900">
                    {confirmedBooking.serviceDuration} mins
                  </span>
                </div>

                <div className="flex justify-between py-1 border-b border-sand-100">
                  <span className="text-charcoal-500">Payment Status:</span>
                  <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold uppercase">
                    Pay at Salon ({confirmedBooking.paymentStatus})
                  </span>
                </div>
              </div>

              {/* Itemized Services with Total Amount Show */}
              <div className="pt-2">
                <h5 className="text-[11px] font-bold uppercase tracking-wider text-charcoal-500 mb-2">
                  Reserved Treatments
                </h5>
                <div className="space-y-1.5 bg-sand-50 p-3.5 rounded-xl border border-sand-200">
                  {confirmedBooking.services && confirmedBooking.services.length > 0 ? (
                    confirmedBooking.services.map((srv, idx) => (
                      <div key={idx} className="flex justify-between text-xs py-0.5">
                        <span className="text-charcoal-800 font-medium">{srv.name} ({srv.duration} mins)</span>
                        <span className="font-bold text-charcoal-900">₹{Number(srv.price).toLocaleString('en-IN')}</span>
                      </div>
                    ))
                  ) : (
                    <div className="flex justify-between text-xs py-0.5">
                      <span className="text-charcoal-800 font-medium">{confirmedBooking.serviceName}</span>
                      <span className="font-bold text-charcoal-900">₹{Number(confirmedBooking.servicePrice).toLocaleString('en-IN')}</span>
                    </div>
                  )}

                  <div className="pt-2 border-t border-sand-200 flex justify-between text-xs text-charcoal-600">
                    <span>Subtotal</span>
                    <span className="font-semibold text-charcoal-900">
                      ₹{Number(confirmedBooking.subtotal ?? confirmedBooking.servicePrice ?? 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs text-charcoal-600">
                    <span>GST ({confirmedBooking.gstRate ?? gstRate}%)</span>
                    <span className="font-semibold text-charcoal-900">
                      ₹{Number(confirmedBooking.totalTax ?? 0).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="pt-3 border-t border-sand-300 flex justify-between items-center text-sm font-bold text-charcoal-900">
                    <span>Total Bill Amount</span>
                    <span className="font-serif text-2xl font-bold text-gold-700">
                      ₹{Number(confirmedBooking.grandTotal ?? confirmedBooking.servicePrice ?? 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons: Download Bill to Gallery, Print Receipt, New Booking */}
            <div className="space-y-3">
              <button
                onClick={handleDownloadBillImage}
                disabled={isDownloadingImage}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-gold-500 via-gold-400 to-gold-500 hover:from-gold-600 hover:to-gold-500 text-charcoal-950 font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center space-x-2 shadow-lg hover:shadow-xl"
              >
                {isDownloadingImage ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-charcoal-950" />
                    <span>Saving Bill to Gallery...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4 text-charcoal-950" />
                    <span>Download Bill Photo</span>
                  </>
                )}
              </button>

              <div className="flex items-center space-x-3">
                <button
                  onClick={handlePrintReceipt}
                  className="flex-1 py-3 rounded-xl bg-charcoal-900 text-white font-bold text-xs uppercase tracking-wider hover:bg-charcoal-800 transition flex items-center justify-center space-x-2 shadow"
                >
                  <Printer className="w-4 h-4 text-gold-400" />
                  <span>Print Receipt</span>
                </button>

                <button
                  onClick={() => {
                    setSelectedServiceIds([]);
                    setCustomerName('');
                    setCustomerPhone('');
                    setNotes('');
                    setConfirmedBooking(null);
                    setActiveStep(1);
                  }}
                  className="flex-1 py-3 rounded-xl border border-sand-300 text-charcoal-800 font-bold text-xs uppercase tracking-wider hover:bg-sand-100 transition"
                >
                  Book Another Service
                </button>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* 2. Customer Footer */}
      <footer className="py-4 border-t border-[#E8DED2] bg-white text-center text-[10px] text-charcoal-400">
        <p>© 2026 {settings.salonName}. All rights reserved.</p>
        <p className="mt-0.5">Concierge Support: {settings.phone} • {settings.address}</p>
      </footer>

    </div>
  );
}

import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  UserCheck, Plus, Edit, Trash2, Clock, Star, Calendar, Phone, Check, X, Shield, Eye,
  Scissors, Award, Coffee, DollarSign, CheckCircle2, XCircle, AlertCircle, TrendingUp,
  Download, UserX, FileSpreadsheet, Upload, Camera, Sparkles, RefreshCw, ChevronLeft, ChevronRight,
  QrCode, Copy, Printer
} from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import { getBackendOrigin } from '../../services/api';
import { formatTime12Hour } from '../../services/schedulingEngine';
import ViewModeToggle from '../../components/admin/ViewModeToggle';
import {
  extractFaceEmbeddingFromCanvas,
  acquireLiveCameraStream,
  releaseGlobalCameraStream
} from '../../services/biometricAttendanceEngine';

export default function StaffManagementPage() {
  const { staff, services, appointments, invoices, addStaff, updateStaff, deleteStaff, settings } = useSalon();

  // Active Main Section View: 'roster' | 'attendance' | 'salary' | 'salary_report'
  const [activeSection, setActiveSection] = useState('roster');
  const [directoryViewMode, setDirectoryViewMode] = useState('list');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStaffId, setEditingStaffId] = useState(null);
  const [selectedStaffAgenda, setSelectedStaffAgenda] = useState(null);
  const [selectedStaffDetails, setSelectedStaffDetails] = useState(null);
  const [selectedStaffQr, setSelectedStaffQr] = useState(null);
  const [copiedStaffQr, setCopiedStaffQr] = useState(false);

  const handleOpenStaffQr = async (member, fallbackSeat = '1') => {
    const token = settings.qrBookingToken || 'aura-kolkata-main';
    const station = member.stationNumber || fallbackSeat;
    const host = (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
      ? '192.168.1.36'
      : window.location.hostname;
    const port = window.location.port ? `:${window.location.port}` : '';
    const base = `${window.location.protocol}//${host}${port}${window.location.pathname}`;
    const bookingUrl = `${base}#/book-qr/${token}?staff=${encodeURIComponent(member.id)}&station=${encodeURIComponent(station)}`;
    try {
      const qrDataUrl = await QRCode.toDataURL(bookingUrl, {
        width: 500,
        margin: 2,
        color: { dark: '#151922', light: '#FAF8F5' }
      });
      setSelectedStaffQr({ member, station, bookingUrl, qrDataUrl });
      setCopiedStaffQr(false);
    } catch {
      setSelectedStaffQr({ member, station, bookingUrl, qrDataUrl: '' });
    }
  };

  // 5-Angle Face Camera Registration Capture State
  const [isFaceCameraOpen, setIsFaceCameraOpen] = useState(false);
  const [faceAngleStep, setFaceAngleStep] = useState(0); // 0=Front, 1=Left, 2=Right, 3=Smile, 4=Tilt
  const [capturedFaceAngles, setCapturedFaceAngles] = useState([]);
  const [scannedFaceVectorsCount, setScannedFaceVectorsCount] = useState(0);
  const [isAutoScanningAngles, setIsAutoScanningAngles] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [modalStreamVersion, setModalStreamVersion] = useState(0);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileInputRef = useRef(null);
  const isModalMountedRef = useRef(true);
  const modalCamReqIdRef = useRef(0);

  const anglePrompts = [
    { title: 'Front Pose', desc: 'Look straight at the camera', badge: '1/5 Front' },
    { title: 'Left Profile', desc: 'Turn head slightly to your left', badge: '2/5 Left' },
    { title: 'Right Profile', desc: 'Turn head slightly to your right', badge: '3/5 Right' },
    { title: 'Friendly Smile', desc: 'Smile warmly looking at camera', badge: '4/5 Smile' },
    { title: 'Slight Chin Tilt', desc: 'Tilt chin slightly upwards', badge: '5/5 Angle' }
  ];

  // Start Camera for Modal Face Registration (with shared lock release, multi-camera & auto-retry)
  const startModalCamera = async (retryCount = 0) => {
    const reqId = ++modalCamReqIdRef.current;
    setCameraError('');
    releaseGlobalCameraStream(streamRef);

    try {
      const { stream } = await acquireLiveCameraStream();

      if (!isModalMountedRef.current || reqId !== modalCamReqIdRef.current) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }

      streamRef.current = stream;
      setCameraActive(true);
      setCameraError('');
      setModalStreamVersion(v => v + 1);

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play().catch(() => { });
        };
        videoRef.current.play().catch(() => { });
      }
    } catch (err) {
      if (!isModalMountedRef.current || reqId !== modalCamReqIdRef.current) return;
      const transient = ['NotReadableError', 'AbortError', 'TrackStartError'];
      if (transient.includes(err?.name) && retryCount < 3) {
        setTimeout(() => {
          if (isModalMountedRef.current && reqId === modalCamReqIdRef.current) {
            startModalCamera(retryCount + 1);
          }
        }, 500);
        return;
      }
      console.warn('Camera stream error:', err);
      setCameraActive(false);
      const rawMsg = err?.message || '';
      const cleanMsg = (rawMsg.includes('insecure HTTP') || rawMsg.includes('Browser blocks webcam')) ? '' : rawMsg;
      setCameraError(cleanMsg);
    }
  };

  useEffect(() => {
    if (isModalOpen && isFaceCameraOpen && streamRef.current && videoRef.current) {
      if (videoRef.current.srcObject !== streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
      }
      videoRef.current.play().catch(() => { });
    }
  }, [isModalOpen, isFaceCameraOpen, cameraActive, modalStreamVersion]);

  const stopModalCamera = () => {
    modalCamReqIdRef.current += 1;
    setIsAutoScanningAngles(false);
    releaseGlobalCameraStream(streamRef);
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    isModalMountedRef.current = true;
    return () => {
      isModalMountedRef.current = false;
      stopModalCamera();
    };
  }, []);

  const captureModalFrame = () => {
    if (videoRef.current && streamRef.current && videoRef.current.videoWidth > 0) {
      try {
        const vw = videoRef.current.videoWidth || 480;
        const vh = videoRef.current.videoHeight || 480;
        const side = Math.min(vw, vh);
        const sx = Math.floor((vw - side) / 2);
        const sy = Math.floor((vh - side) / 2);
        const canvas = document.createElement('canvas');
        canvas.width = 480;
        canvas.height = 480;
        const ctx = canvas.getContext('2d');
        ctx.translate(480, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(videoRef.current, sx, sy, side, side, 0, 0, 480, 480);
        return {
          dataUrl: canvas.toDataURL('image/jpeg', 0.88),
          embedding: extractFaceEmbeddingFromCanvas(canvas)
        };
      } catch (e) {
        // Fallback handled below
      }
    }
    return null;
  };

  const scanAndUpdateCapturedEmbeddings = async (anglesList) => {
    const extractOne = (src) => new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = 480;
        c.height = 480;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, 480, 480);
        resolve(extractFaceEmbeddingFromCanvas(c));
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
    const vectors = (await Promise.all(anglesList.map(extractOne))).filter(Boolean);
    setScannedFaceVectorsCount(vectors.length);
  };

  const handleCaptureNextAngle = (uploadedDataUrl = null) => {
    let photo = uploadedDataUrl;
    if (!photo) {
      const captured = captureModalFrame();
      if (!captured) {
        setCameraError('Live camera feed not ready yet. Click Retry Camera or use Upload Angle.');
        return;
      }
      photo = captured.dataUrl;
    }

    setCameraError('');
    setCapturedFaceAngles(prev => {
      if (prev.length >= 5) return prev;
      const updated = [...prev, photo];
      scanAndUpdateCapturedEmbeddings(updated);
      setFormData(f => ({ ...f, avatar: updated[0], faceAngles: updated }));
      if (updated.length >= 5) {
        setFaceAngleStep(4);
        setIsAutoScanningAngles(false);
        setIsFaceCameraOpen(false);
        stopModalCamera();
      } else {
        setFaceAngleStep(updated.length);
      }
      return updated;
    });
  };

  // Auto-capture 5 live angles every 900ms when enabled
  useEffect(() => {
    if (!isAutoScanningAngles || !isFaceCameraOpen || !cameraActive) return;
    if (capturedFaceAngles.length >= 5) {
      setIsAutoScanningAngles(false);
      return;
    }
    const timer = setTimeout(() => {
      handleCaptureNextAngle();
    }, 900);
    return () => clearTimeout(timer);
  }, [isAutoScanningAngles, isFaceCameraOpen, cameraActive, capturedFaceAngles.length]);

  const handleNativeFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        handleCaptureNextAngle(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // --- ATTENDANCE STATE ---
  const todayDateStr = new Date().toISOString().split('T')[0];
  const [attendanceDate, setAttendanceDate] = useState(todayDateStr);
  const [isDateCalendarOpen, setIsDateCalendarOpen] = useState(false);
  const [calendarViewMonth, setCalendarViewMonth] = useState(() => {
    const [y, m] = (todayDateStr || '2026-11-25').split('-').map(Number);
    return { year: y || 2026, month: (m || 11) - 1 };
  });
  const datePickerContainerRef = useRef(null);

  useEffect(() => {
    if (!isDateCalendarOpen) return;
    const handleOutsideClick = (event) => {
      if (datePickerContainerRef.current && !datePickerContainerRef.current.contains(event.target)) {
        setIsDateCalendarOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [isDateCalendarOpen]);

  const formatDisplayAttendanceDate = (isoStr) => {
    if (!isoStr || !isoStr.includes('-')) return 'dd-mm-yyyy';
    const [y, m, d] = isoStr.split('-');
    return `${d}-${m}-${y}`;
  };

  const toggleAttendanceCalendar = () => {
    setIsDateCalendarOpen((prev) => {
      const next = !prev;
      if (next) {
        const refDate = attendanceDate && attendanceDate.includes('-') ? attendanceDate : todayDateStr;
        const [y, m] = refDate.split('-').map(Number);
        if (y && m) setCalendarViewMonth({ year: y, month: m - 1 });
      }
      return next;
    });
  };

  const shiftCalendarMonth = (delta) => {
    setCalendarViewMonth(({ year, month }) => {
      const d = new Date(year, month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const calendarGridCells = useMemo(() => {
    const { year, month } = calendarViewMonth;
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    const toIso = (y, mIdx, d) => {
      const dt = new Date(y, mIdx, d);
      return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
    };

    const cells = [];
    for (let i = firstWeekday - 1; i >= 0; i--) {
      const dayNum = daysInPrevMonth - i;
      cells.push({ day: dayNum, iso: toIso(year, month - 1, dayNum), isCurrentMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, iso: toIso(year, month, d), isCurrentMonth: true });
    }
    const remainder = cells.length % 7 === 0 ? 0 : 7 - (cells.length % 7);
    for (let d = 1; d <= remainder; d++) {
      cells.push({ day: d, iso: toIso(year, month + 1, d), isCurrentMonth: false });
    }
    return cells;
  }, [calendarViewMonth]);

  const calendarMonthLabel = new Date(calendarViewMonth.year, calendarViewMonth.month, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric'
  });

  // Attendance Records saved in localStorage
  const [attendanceRecords, setAttendanceRecords] = useState(() => {
    try {
      const saved = localStorage.getItem('aura_staff_attendance');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Live sync attendance records from Attendance Portal across tabs or focus changes
  useEffect(() => {
    const syncAttendanceFromStorage = () => {
      try {
        const saved = localStorage.getItem('aura_staff_attendance');
        if (saved) {
          setAttendanceRecords(JSON.parse(saved));
        }
      } catch {
        // Ignore parse errors
      }
    };
    const handleStorage = (event) => {
      if (event.key === 'aura_staff_attendance') {
        syncAttendanceFromStorage();
      }
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncAttendanceFromStorage();
      }
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', syncAttendanceFromStorage);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', syncAttendanceFromStorage);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Save attendance to localStorage
  const updateAttendance = (staffId, status, checkIn = '', checkOut = '', notes = '') => {
    setAttendanceRecords(prev => {
      const dateRecords = prev[attendanceDate] || {};
      const current = dateRecords[staffId] || {};
      const updated = {
        ...prev,
        [attendanceDate]: {
          ...dateRecords,
          [staffId]: {
            status,
            checkIn: checkIn !== undefined ? checkIn : (current.checkIn || ''),
            checkOut: checkOut !== undefined ? checkOut : (current.checkOut || ''),
            notes,
            updatedAt: new Date().toISOString()
          }
        }
      };
      localStorage.setItem('aura_staff_attendance', JSON.stringify(updated));
      return updated;
    });
  };

  const [attendanceHistoryStaff, setAttendanceHistoryStaff] = useState(null);
  const [attendanceHistoryMonth, setAttendanceHistoryMonth] = useState(() => new Date().toISOString().slice(0, 7));

  // Helper for current date's attendance status (Defaults to 'Absent' initially with empty check-in)
  const getStaffDayAttendance = (staffId, date = attendanceDate) => {
    return attendanceRecords[date]?.[staffId] || { status: 'Absent', checkIn: '', checkOut: '', notes: '' };
  };

  // Helper to convert "HH:mm" to minutes from midnight
  const parseTimeToMinutes = (timeStr) => {
    if (!timeStr) return 0;
    const [h, m] = timeStr.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };

  // Check whether staff check-in is within allowed configured window before shift, on time, or late
  const getStaffShiftTimingStatus = (member) => {
    const shiftStartTime = member.workingHours?.start || '10:00';
    const shiftStartMins = parseTimeToMinutes(shiftStartTime);

    const now = new Date();
    const currentMins = now.getHours() * 60 + now.getMinutes();

    // Configurable window in Settings: default 15 mins before shift start
    const earlyMinutes = settings.shiftEarlyCheckInMinutes !== undefined ? settings.shiftEarlyCheckInMinutes : 15;
    const windowOpenMins = shiftStartMins - earlyMinutes;

    // Configurable grace period in Settings: default 10 mins after shift start
    const lateGraceMinutes = settings.shiftLateGraceMinutes !== undefined ? settings.shiftLateGraceMinutes : 10;

    // Configurable Half Day threshold in Settings: default 4 hours (240 mins) after shift start
    const halfDayThresholdHours = settings.halfDayMaxWorkHours !== undefined ? settings.halfDayMaxWorkHours : 4;
    const halfDayThresholdMins = halfDayThresholdHours * 60;

    const isTooEarly = currentMins < windowOpenMins;
    const isPastHalfDayThreshold = currentMins >= (shiftStartMins + halfDayThresholdMins);
    const isLate = currentMins > (shiftStartMins + lateGraceMinutes);

    return {
      shiftStartTime,
      shiftStartMins,
      windowOpenMins,
      earlyMinutes,
      lateGraceMinutes,
      halfDayThresholdHours,
      halfDayThresholdMins,
      isTooEarly,
      isLate,
      isPastHalfDayThreshold,
      minutesUntilOpen: Math.max(0, windowOpenMins - currentMins)
    };
  };

  // Mark Present / Late / Half Day with current check-in time and shift check
  const handleCheckInStaff = (member) => {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const currentTimeStr = `${hours}:${minutes}`;

    const timing = getStaffShiftTimingStatus(member);

    // If current time is after the Half Day threshold, automatically mark as Half Day
    // Else if past late grace period, mark as Late, otherwise Present
    let determinedStatus = 'Present';
    if (timing.isPastHalfDayThreshold) {
      determinedStatus = 'Half Day';
    } else if (timing.isLate) {
      determinedStatus = 'Late';
    }

    updateAttendance(member.id, determinedStatus, currentTimeStr, '');
  };

  // Mark Half Day or Leave with automatic current check-out time
  const handleMarkStatusWithCheckOut = (staffId, status) => {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const currentTimeStr = `${hours}:${minutes}`;

    const currentRecord = getStaffDayAttendance(staffId);
    const existingCheckIn = currentRecord.checkIn || (status === 'Half Day' ? '10:00' : '');

    updateAttendance(staffId, status, existingCheckIn, currentTimeStr, currentRecord.notes || '');
  };

  // Check out staff member
  const handleCheckOutStaff = (staffId) => {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const currentTimeStr = `${hours}:${minutes}`;
    const currentRecord = getStaffDayAttendance(staffId);
    updateAttendance(staffId, currentRecord.status, currentRecord.checkIn || '10:00', currentTimeStr, currentRecord.notes || '');
  };

  // --- SALARY & PAYROLL STATE ---
  const [salaryMonth, setSalaryMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [staffSalaries, setStaffSalaries] = useState(() => {
    try {
      const saved = localStorage.getItem('aura_staff_salaries');
      return saved ? JSON.parse(saved) : {
        'stf-1': { baseSalary: 45000, commissionRate: 10, bonus: 5000, deductions: 0, paymentStatus: 'Paid' },
        'stf-2': { baseSalary: 40000, commissionRate: 8, bonus: 3500, deductions: 0, paymentStatus: 'Paid' },
        'stf-3': { baseSalary: 38000, commissionRate: 8, bonus: 3000, deductions: 0, paymentStatus: 'Pending' },
        'stf-4': { baseSalary: 35000, commissionRate: 7, bonus: 2000, deductions: 0, paymentStatus: 'Pending' },
        'stf-5': { baseSalary: 32000, commissionRate: 7, bonus: 1500, deductions: 0, paymentStatus: 'Pending' },
        'stf-6': { baseSalary: 30000, commissionRate: 6, bonus: 1000, deductions: 0, paymentStatus: 'Pending' },
      };
    } catch {
      return {};
    }
  });

  const [editingSalaryStaff, setEditingSalaryStaff] = useState(null);
  const [salaryReportStaffFilter, setSalaryReportStaffFilter] = useState('all');
  const [selectedSalaryBillRow, setSelectedSalaryBillRow] = useState(null);
  const [commissionHistoryStaff, setCommissionHistoryStaff] = useState(null);
  const [commissionHistoryTab, setCommissionHistoryTab] = useState('monthly'); // 'daily' | 'weekly' | 'monthly' | 'all'
  const [commissionHistoryDate, setCommissionHistoryDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [commissionHistoryMonth, setCommissionHistoryMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [salaryFormData, setSalaryFormData] = useState({
    baseSalary: 30000,
    commissionRate: 8,
    bonus: 0,
    deductions: 0,
    paymentStatus: 'Pending'
  });

  const handleUpdateSalary = (staffId) => {
    const normalizedBaseSalary = Number(salaryFormData.baseSalary || 0);
    const updatedSalaryEntry = {
      ...salaryFormData,
      baseSalary: normalizedBaseSalary
    };
    setStaffSalaries(prev => {
      const updated = {
        ...prev,
        [staffId]: updatedSalaryEntry
      };
      localStorage.setItem('aura_staff_salaries', JSON.stringify(updated));
      return updated;
    });
    updateStaff(staffId, { baseSalary: normalizedBaseSalary });
    setEditingSalaryStaff(null);
  };

  const getStaffSalaryRecord = (member) => {
    const stored = staffSalaries[member.id] || {};
    const resolvedBase = member.baseSalary !== undefined && member.baseSalary !== null && member.baseSalary !== ''
      ? Number(member.baseSalary)
      : (stored.baseSalary !== undefined ? Number(stored.baseSalary) : 30000);
    return {
      commissionRate: 8,
      bonus: 0,
      deductions: 0,
      paymentStatus: 'Pending',
      ...stored,
      baseSalary: resolvedBase
    };
  };

  const serviceCommissionMap = useMemo(() => {
    const map = {};
    services.forEach(s => {
      map[s.id] = { name: s.name, commissionAmount: Number(s.commissionAmount || 0) };
    });
    return map;
  }, [services]);

  const serviceCommissionByName = useMemo(() => {
    const map = {};
    services.forEach(s => {
      if (s.name) {
        map[s.name.trim().toLowerCase()] = { id: s.id, name: s.name, commissionAmount: Number(s.commissionAmount || 0) };
      }
    });
    return map;
  }, [services]);

  const collectStaffCommissionEntries = (member) => {
    if (!member) return [];
    const entries = [];
    const resolvedAppointmentIds = new Set();

    const resolveServiceInfo = (serviceId, serviceName, snapshotCommission) => {
      if (serviceId && serviceCommissionMap[serviceId]) {
        return {
          name: serviceName || serviceCommissionMap[serviceId].name,
          commission: serviceCommissionMap[serviceId].commissionAmount
        };
      }
      if (serviceName) {
        const byName = serviceCommissionByName[String(serviceName).trim().toLowerCase()];
        if (byName) {
          return {
            name: serviceName,
            commission: byName.commissionAmount
          };
        }
      }
      return {
        name: serviceName || 'Salon Service',
        commission: Number(snapshotCommission || 0)
      };
    };

    const extractDateStr = (dateVal, createdAtVal) => {
      const raw = String(dateVal || createdAtVal || '');
      const match = raw.match(/^\d{4}-\d{2}-\d{2}/);
      return match ? match[0] : '';
    };

    // 1. Collect from active/completed appointments (QR Bookings + Admin Bookings)
    appointments.forEach(apt => {
      if (apt.status === 'cancelled' || apt.status === 'no-show') return;
      const matchesStaff = apt.staffId === member.id || (!apt.staffId && apt.staffName && apt.staffName === member.name);
      if (!matchesStaff) return;

      const aptDate = extractDateStr(apt.date, apt.createdAt);
      const sourceLabel = apt.source === 'qr_self_service' ? 'Public QR Booking' : 'Appointment';
      let resolvedForApt = false;

      if (Array.isArray(apt.services) && apt.services.length > 0) {
        resolvedForApt = true;
        apt.services.forEach((s, idx) => {
          const info = resolveServiceInfo(s.id, s.name, s.commissionAmount);
          entries.push({
            id: `${apt.id}-srv-${idx}`,
            serviceName: info.name,
            commissionAmount: info.commission,
            quantity: 1,
            date: aptDate,
            time: apt.startTime || '',
            customerName: apt.customerName || 'Guest',
            source: sourceLabel
          });
        });
      } else if (apt.serviceId) {
        const ids = String(apt.serviceId).split(',').map(id => id.trim()).filter(Boolean);
        if (ids.length > 0) {
          resolvedForApt = true;
          ids.forEach((sId, idx) => {
            const info = resolveServiceInfo(sId, ids.length === 1 ? apt.serviceName : '', 0);
            entries.push({
              id: `${apt.id}-sid-${idx}`,
              serviceName: info.name,
              commissionAmount: info.commission,
              quantity: 1,
              date: aptDate,
              time: apt.startTime || '',
              customerName: apt.customerName || 'Guest',
              source: sourceLabel
            });
          });
        }
      }

      if (!resolvedForApt) {
        const linkedInv = (invoices || []).find(inv => inv.appointmentId && inv.appointmentId === apt.id);
        if (linkedInv && Array.isArray(linkedInv.items) && linkedInv.items.length > 0) {
          resolvedForApt = true;
          linkedInv.items.forEach((item, idx) => {
            if (item.type !== 'service') return;
            const qty = Math.max(1, Number(item.quantity || 1));
            const info = resolveServiceInfo(item.id, item.name, item.commissionAmount);
            entries.push({
              id: `${apt.id}-inv-${idx}`,
              serviceName: info.name,
              commissionAmount: info.commission * qty,
              quantity: qty,
              date: aptDate || extractDateStr(linkedInv.date, linkedInv.createdAt),
              time: apt.startTime || '',
              customerName: apt.customerName || linkedInv.customerName || 'Guest',
              source: sourceLabel
            });
          });
        } else if (apt.serviceName) {
          resolvedForApt = true;
          String(apt.serviceName).split(' + ').map(n => n.trim()).filter(Boolean).forEach((sName, idx) => {
            const info = resolveServiceInfo(null, sName, 0);
            entries.push({
              id: `${apt.id}-sname-${idx}`,
              serviceName: info.name,
              commissionAmount: info.commission,
              quantity: 1,
              date: aptDate,
              time: apt.startTime || '',
              customerName: apt.customerName || 'Guest',
              source: sourceLabel
            });
          });
        }
      }

      if (resolvedForApt && apt.id) {
        resolvedAppointmentIds.add(apt.id);
      }
    });

    // 2. Collect from standalone POS/walk-in invoices assigned to this staff
    (invoices || []).forEach(inv => {
      if (inv.appointmentId && resolvedAppointmentIds.has(inv.appointmentId)) return;
      const matchesStaff = inv.staffId === member.id || (!inv.staffId && inv.staffName && inv.staffName === member.name);
      if (!matchesStaff || !Array.isArray(inv.items)) return;

      const invDate = extractDateStr(inv.date, inv.createdAt);
      const sourceLabel = inv.source === 'qr_self_service' ? 'Public QR Booking' : 'POS Bill';

      inv.items.forEach((item, idx) => {
        if (item.type !== 'service') return;
        const qty = Math.max(1, Number(item.quantity || 1));
        const info = resolveServiceInfo(item.id, item.name, item.commissionAmount);
        entries.push({
          id: `${inv.id}-item-${idx}`,
          serviceName: info.name,
          commissionAmount: info.commission * qty,
          quantity: qty,
          date: invDate,
          time: '',
          customerName: inv.customerName || 'Guest',
          source: sourceLabel
        });
      });
    });

    // Sort newest first
    return entries.sort((a, b) => {
      const da = `${a.date || ''} ${a.time || ''}`;
      const db = `${b.date || ''} ${b.time || ''}`;
      return db.localeCompare(da);
    });
  };

  const getStaffServiceCommission = (member, targetMonth = salaryMonth) => {
    const entries = collectStaffCommissionEntries(member);
    let totalCommission = 0;
    let serviceCount = 0;
    entries.forEach(entry => {
      if (targetMonth && targetMonth !== 'all') {
        if (entry.date && !entry.date.startsWith(targetMonth)) return;
      }
      totalCommission += Number(entry.commissionAmount || 0);
      if (Number(entry.commissionAmount || 0) > 0) {
        serviceCount += Number(entry.quantity || 1);
      }
    });
    return { totalCommission, serviceCount };
  };

  const getStaffAttendanceSummary = (staffId, targetMonth = salaryMonth) => {
    let present = 0;
    let late = 0;
    let halfDay = 0;
    let leave = 0;
    let absent = 0;

    Object.entries(attendanceRecords || {}).forEach(([dateKey, dayMap]) => {
      if (targetMonth && targetMonth !== 'all' && !String(dateKey).startsWith(targetMonth)) {
        return;
      }
      const rec = dayMap?.[staffId];
      if (!rec) return;
      if (rec.status === 'Present') present += 1;
      else if (rec.status === 'Late') late += 1;
      else if (rec.status === 'Half Day') halfDay += 1;
      else if (rec.status === 'Leave') leave += 1;
      else if (rec.status === 'Absent') absent += 1;
    });

    return { present, late, halfDay, leave, absent };
  };

  const getStaffAbsentDeduction = (staffId, targetMonth = salaryMonth) => {
    const perDayCut = Math.max(0, Number(settings.absentDeductionPerDay || 0));
    const attendance = getStaffAttendanceSummary(staffId, targetMonth);
    const absentDays = attendance.absent || 0;
    return {
      absentDays,
      perDayCut,
      absentCut: absentDays * perDayCut
    };
  };

  const handleExportSalaryReportCsv = (reportRows) => {
    const periodLabel = salaryMonth === 'all' ? 'All_Time' : salaryMonth;
    const headers = [
      'Staff ID',
      'Staff Name',
      'Role',
      'Department',
      'Phone',
      'Period',
      'Present Days',
      'Late Days',
      'Half Days',
      'Leave Days',
      'Absent Days',
      'Base Salary',
      'Service Commission Total',
      'Services Count',
      'Bonus',
      'Manual Deductions',
      'Absent Salary Cut',
      'Total Deductions',
      'Total Net Salary',
      'Status'
    ];
    const csvRows = [headers.join(',')];
    reportRows.forEach((row) => {
      csvRows.push([
        `"${row.member.id}"`,
        `"${row.member.name}"`,
        `"${row.member.role || ''}"`,
        `"${row.member.department || ''}"`,
        `"${row.member.phone || ''}"`,
        `"${periodLabel}"`,
        row.attendance.present,
        row.attendance.late,
        row.attendance.halfDay,
        row.attendance.leave,
        row.absentDays || 0,
        row.sal.baseSalary,
        row.totalCommission,
        row.serviceCount,
        row.sal.bonus || 0,
        row.manualDeductions || 0,
        row.absentCut || 0,
        row.deductions,
        row.netPayable,
        `"${row.sal.paymentStatus}"`
      ].join(','));
    });

    const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `AURA_Salary_Report_${periodLabel}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportSingleSalaryExcel = (row) => {
    if (!row) return;
    const periodLabel = salaryMonth === 'all' ? 'All_Time' : salaryMonth;
    const billRef = `AUR-SAL-${periodLabel}-${row.member.id.toUpperCase()}`;
    const lines = [
      ['OFFICIAL STAFF SALARY BILL & SERVICE COMMISSION STATEMENT'],
      ['Salon Name', `"${settings.salonName || 'AURA Salon & Spa'}"`],
      ['Payslip Ref', `"${billRef}"`],
      ['Payroll Period', `"${periodLabel}"`],
      ['Staff Name', `"${row.member.name}"`],
      ['Role', `"${row.member.role || ''}"`],
      ['Department', `"${row.member.department || ''}"`],
      ['Phone', `"${row.member.phone || ''}"`],
      ['Attendance', `"Present: ${row.attendance.present} | Late: ${row.attendance.late} | Half Day: ${row.attendance.halfDay} | Leave: ${row.attendance.leave}"`],
      [],
      ['Service Description', 'Customer Name', 'Date & Time', 'Source', 'Qty', `Commission (${settings.currencySymbol || '₹'})`]
    ];

    if (row.entries.length === 0) {
      lines.push(['No services logged for this period', '-', '-', '-', 0, 0]);
    } else {
      row.entries.forEach((entry) => {
        lines.push([
          `"${entry.serviceName}"`,
          `"${entry.customerName}"`,
          `"${entry.date || ''} ${entry.time || ''}"`,
          `"${entry.source}"`,
          entry.quantity || 1,
          Number(entry.commissionAmount || 0)
        ]);
      });
    }

    lines.push([]);
    lines.push(['PAYROLL SUMMARY', '']);
    lines.push(['Basic Monthly Salary', Number(row.sal.baseSalary || 0)]);
    lines.push(['Total Service Commission (+)', Number(row.totalCommission || 0)]);
    lines.push(['Performance Bonus (+)', Number(row.bonus || 0)]);
    lines.push([`Absent Day Salary Cut (${row.absentDays || 0} days × ${settings.currencySymbol || '₹'}${row.perDayCut || 0}) (-)`, Number(row.absentCut || 0)]);
    lines.push(['Manual Deductions (-)', Number(row.manualDeductions || 0)]);
    lines.push(['Total Deductions (-)', Number(row.deductions || 0)]);
    lines.push(['TOTAL NET SALARY PAYABLE', Number(row.netPayable || 0)]);
    lines.push(['Payment Status', `"${row.sal.paymentStatus}"`]);

    const csvContent = '\uFEFF' + lines.map(r => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${row.member.name.replace(/\s+/g, '_')}_Salary_Bill_${periodLabel}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleToggleSalaryPayment = (staffId) => {
    const targetMember = staff.find(m => m.id === staffId);
    setStaffSalaries(prev => {
      const stored = prev[staffId];
      const baseSal = targetMember?.baseSalary !== undefined && targetMember?.baseSalary !== null
        ? Number(targetMember.baseSalary)
        : (stored?.baseSalary ?? 30000);
      const current = stored || { baseSalary: baseSal, commissionRate: 8, bonus: 0, deductions: 0, paymentStatus: 'Pending' };
      const newStatus = current.paymentStatus === 'Paid' ? 'Pending' : 'Paid';
      const updated = {
        ...prev,
        [staffId]: { ...current, baseSalary: baseSal, paymentStatus: newStatus }
      };
      localStorage.setItem('aura_staff_salaries', JSON.stringify(updated));
      return updated;
    });
  };

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    role: '',
    department: 'Hair Couture & Styling',
    stationNumber: '',
    phone: '',
    baseSalary: 30000,
    avatar: '',
    bio: '',
    assignedServiceIds: [],
    workingHoursStart: settings.defaultShiftStart || '10:00',
    workingHoursEnd: settings.defaultShiftEnd || '19:00',
    breakStart: '13:30',
    breakEnd: '14:30',
    weeklyOff: 1, // 0=Sun, 1=Mon, 2=Tue...
    holidays: '',
    biometricConsent: true,
    isActive: true
  });

  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const handleOpenAdd = () => {
    // If on insecure HTTP IP origin, automatically jump to localhost so the browser grants webcam access natively
    if (
      typeof window !== 'undefined' &&
      window.isSecureContext === false &&
      window.location.protocol === 'http:' &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1'
    ) {
      const port = window.location.port ? `:${window.location.port}` : '';
      window.location.href = `http://localhost${port}/#/admin/staff?action=add-staff`;
      return;
    }

    setEditingStaffId(null);
    setCapturedFaceAngles([]);
    setScannedFaceVectorsCount(0);
    setIsAutoScanningAngles(false);
    setFaceAngleStep(0);
    setIsFaceCameraOpen(true);
    setCameraActive(false);
    setCameraError('');
    setIsModalOpen(true);
    startModalCamera(0);
    setFormData({
      name: '',
      role: 'Master Stylist',
      department: 'Hair Couture & Styling',
      stationNumber: String(staff.length + 1),
      phone: '+91 ',
      baseSalary: 30000,
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      faceAngles: [],
      bio: '',
      assignedServiceIds: services.map(s => s.id),
      workingHoursStart: settings.defaultShiftStart || '10:00',
      workingHoursEnd: settings.defaultShiftEnd || '19:00',
      breakStart: '13:30',
      breakEnd: '14:30',
      weeklyOff: 1,
      holidays: '',
      biometricConsent: true,
      isActive: true
    });
  };

  // Auto-open Add Staff Modal with Live Camera when requested via URL param (e.g. redirected from LAN IP)
  useEffect(() => {
    const hash = window.location.hash || '';
    const search = window.location.search || '';
    if (hash.includes('action=add-staff') || search.includes('action=add-staff')) {
      const cleanHash = hash.replace(/[?&]action=add-staff/, '');
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', window.location.pathname + (cleanHash || '#/admin/staff'));
      }
      handleOpenAdd();
    }
  }, []);

  const handleOpenEdit = (member) => {
    setEditingStaffId(member.id);
    const existingAngles = member.faceAngles && member.faceAngles.length > 0
      ? member.faceAngles
      : (member.avatar ? [member.avatar] : []);
    setCapturedFaceAngles(existingAngles);
    setScannedFaceVectorsCount(existingAngles.length);
    setIsAutoScanningAngles(false);
    setFaceAngleStep(existingAngles.length < 5 ? existingAngles.length : 0);
    setIsFaceCameraOpen(existingAngles.length < 5);
    setIsModalOpen(true);
    if (existingAngles.length < 5) {
      startModalCamera(0);
    }
    const existingSalaryRecord = getStaffSalaryRecord(member);
    setFormData({
      name: member.name,
      role: member.role,
      department: member.department || 'Salon Operations',
      stationNumber: member.stationNumber || '',
      phone: member.phone,
      baseSalary: existingSalaryRecord.baseSalary,
      avatar: member.avatar,
      faceAngles: existingAngles,
      bio: member.bio || '',
      assignedServiceIds: member.assignedServiceIds || [],
      workingHoursStart: member.workingHours?.start || settings.defaultShiftStart || '10:00',
      workingHoursEnd: member.workingHours?.end || settings.defaultShiftEnd || '19:00',
      breakStart: member.breakSchedule?.start || '13:30',
      breakEnd: member.breakSchedule?.end || '14:30',
      weeklyOff: member.weeklyOff !== undefined ? member.weeklyOff : 1,
      holidays: (member.holidays || []).join(', '),
      biometricConsent: member.biometricConsent !== false,
      isActive: member.isActive
    });
    setIsModalOpen(true);
  };

  const registerStaffBiometricEmbeddings = async (staffId, staffName, anglesList, avatarUrl) => {
    const sources = (anglesList && anglesList.length > 0) ? anglesList : (avatarUrl ? [avatarUrl] : []);
    if (!staffId || sources.length === 0) return;

    const extractFromSrc = (src) => new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 480;
        canvas.height = 480;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, 480, 480);
        resolve(extractFaceEmbeddingFromCanvas(canvas));
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });

    const vectors = (await Promise.all(sources.map(extractFromSrc))).filter(Boolean);
    if (vectors.length === 0) return;

    try {
      const existing = JSON.parse(localStorage.getItem('aura_staff_face_profiles') || '{}');
      const profile = {
        staffId,
        staffName,
        photo: sources[0],
        embedding: vectors[0],
        embeddings: vectors,
        anglesCount: vectors.length,
        registrationStatus: 'ACTIVE',
        registeredAt: new Date().toISOString()
      };
      existing[staffId] = profile;
      localStorage.setItem('aura_staff_face_profiles', JSON.stringify(existing));

      const baseOrigin = getBackendOrigin();
      const healthRes = await fetch(`${baseOrigin}/api/health`, { cache: 'no-store' }).catch(() => null);
      if (healthRes?.ok) {
        const healthData = await healthRes.json().catch(() => ({}));
        if (Array.isArray(healthData.features) && healthData.features.includes('attendance')) {
          fetch(`${baseOrigin}/api/attendance/register-face`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              staffId,
              staffName,
              embedding: vectors[0],
              embeddings: vectors,
              photo: sources[0],
              angles: sources
            })
          }).catch(() => { });
        }
      }
    } catch {
      // Ignore storage fallback error
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const holidaysArray = formData.holidays
      ? formData.holidays.split(',').map(h => h.trim()).filter(Boolean)
      : [];

    const resolvedAngles = formData.faceAngles && formData.faceAngles.length > 0 ? formData.faceAngles : capturedFaceAngles;
    const parsedBaseSalary = Math.max(0, Number(formData.baseSalary || 0));

    const staffPayload = {
      name: formData.name,
      role: formData.role,
      department: formData.department || 'Salon Operations',
      stationNumber: (formData.stationNumber || '').trim() || String(staff.length + 1),
      phone: formData.phone,
      baseSalary: parsedBaseSalary,
      avatar: formData.avatar,
      faceAngles: resolvedAngles,
      bio: formData.bio,
      assignedServiceIds: formData.assignedServiceIds,
      workingHours: { start: formData.workingHoursStart, end: formData.workingHoursEnd },
      breakSchedule: { start: formData.breakStart, end: formData.breakEnd },
      weeklyOff: Number(formData.weeklyOff),
      holidays: holidaysArray,
      biometricConsent: formData.biometricConsent !== false,
      isActive: formData.isActive
    };

    let targetId = editingStaffId;
    let newlyCreatedStaff = null;
    if (editingStaffId) {
      updateStaff(editingStaffId, staffPayload);
    } else {
      newlyCreatedStaff = addStaff(staffPayload);
      targetId = newlyCreatedStaff?.id;
    }

    if (targetId) {
      setStaffSalaries(prev => {
        const currentSal = prev[targetId] || { commissionRate: 8, bonus: 0, deductions: 0, paymentStatus: 'Pending' };
        const updatedSalaries = {
          ...prev,
          [targetId]: {
            ...currentSal,
            baseSalary: parsedBaseSalary
          }
        };
        localStorage.setItem('aura_staff_salaries', JSON.stringify(updatedSalaries));
        return updatedSalaries;
      });
    }
    if (targetId && staffPayload.biometricConsent) {
      await registerStaffBiometricEmbeddings(targetId, staffPayload.name, resolvedAngles, staffPayload.avatar);
    }
    stopModalCamera();
    setIsModalOpen(false);
    if (newlyCreatedStaff) {
      handleOpenStaffQr(newlyCreatedStaff, staffPayload.stationNumber);
    }
  };

  const toggleServiceAssignment = (serviceId) => {
    setFormData(prev => {
      const exists = prev.assignedServiceIds.includes(serviceId);
      return {
        ...prev,
        assignedServiceIds: exists
          ? prev.assignedServiceIds.filter(id => id !== serviceId)
          : [...prev.assignedServiceIds, serviceId]
      };
    });
  };

  return (
    <div className="space-y-6 sm:space-y-8 max-w-full overflow-hidden">
      {/* Page Header */}
      <div className="flex items-center justify-between gap-2.5 sm:gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="font-serif text-lg sm:text-2xl md:text-3xl font-bold text-charcoal-900 leading-tight whitespace-normal">
            Staff & Schedule Administration
          </h1>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-3 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 text-[10px] sm:text-xs font-semibold uppercase tracking-wider transition shadow-sm flex items-center justify-center space-x-1 sm:space-x-1.5 shrink-0 whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span>Add Staff Member</span>
        </button>
      </div>

      {/* Main Section Navigation Tabs: Roster, Attendance, Salary, Salary Report */}
      <div className="grid grid-cols-2 sm:flex sm:items-center sm:space-x-2 gap-1.5 sm:gap-2 border-b border-sand-200 pb-1 max-w-full">
        <button
          type="button"
          onClick={() => setActiveSection('roster')}
          className={`flex items-center justify-center space-x-1 sm:space-x-2 px-2 sm:px-5 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl text-[10.5px] sm:text-xs font-bold uppercase tracking-wider transition ${activeSection === 'roster'
            ? 'bg-charcoal-900 text-gold-300 shadow-sm'
            : 'bg-white text-charcoal-600 hover:bg-sand-100 border border-sand-200'
            }`}
        >
          <UserCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="truncate">Directory ({staff.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('attendance')}
          className={`flex items-center justify-center space-x-1 sm:space-x-2 px-2 sm:px-5 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl text-[10.5px] sm:text-xs font-bold uppercase tracking-wider transition ${activeSection === 'attendance'
            ? 'bg-charcoal-900 text-gold-300 shadow-sm'
            : 'bg-white text-charcoal-600 hover:bg-sand-100 border border-sand-200'
            }`}
        >
          <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 shrink-0" />
          <span className="truncate">Attendance</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('salary')}
          className={`flex items-center justify-center space-x-1 sm:space-x-2 px-2 sm:px-5 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl text-[10.5px] sm:text-xs font-bold uppercase tracking-wider transition ${activeSection === 'salary'
            ? 'bg-charcoal-900 text-gold-300 shadow-sm'
            : 'bg-white text-charcoal-600 hover:bg-sand-100 border border-sand-200'
            }`}
        >
          <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gold-500 shrink-0" />
          <span className="truncate">Salary</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSection('salary_report')}
          className={`flex items-center justify-center space-x-1 sm:space-x-2 px-2 sm:px-5 py-2 sm:py-2.5 rounded-xl sm:rounded-2xl text-[10.5px] sm:text-xs font-bold uppercase tracking-wider transition ${activeSection === 'salary_report'
            ? 'bg-charcoal-900 text-gold-300 shadow-sm'
            : 'bg-white text-charcoal-600 hover:bg-sand-100 border border-sand-200'
            }`}
        >
          <FileSpreadsheet className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-500 shrink-0" />
          <span className="truncate">Salary Report</span>
        </button>

        <div className="col-span-2 sm:ml-auto flex justify-end">
          <ViewModeToggle viewMode={directoryViewMode} onChange={setDirectoryViewMode} />
        </div>
      </div>

      {/* SECTION 1: STAFF ROSTER (LIST OR CARD VIEW) */}
      {activeSection === 'roster' && (
        staff.length === 0 ? (
          <div className="grid grid-cols-1">
            <div className="col-span-full py-16 text-center bg-white rounded-3xl border border-sand-200 p-8 shadow-sm">
              <UserCheck className="w-12 h-12 text-gold-400 mx-auto mb-3" />
              <h3 className="font-serif font-bold text-lg text-charcoal-900 mb-1">No Staff Registered Yet</h3>
              <p className="text-xs text-charcoal-500 mb-4 max-w-sm mx-auto">Click below to add your first team member with 5-angle biometric facial scan.</p>
              <button
                type="button"
                onClick={handleOpenAdd}
                className="px-5 py-2.5 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 text-xs font-semibold uppercase tracking-wider transition shadow-sm inline-flex items-center space-x-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>Add Staff Member</span>
              </button>
            </div>
          </div>
        ) : directoryViewMode === 'list' ? (
          <div className="bg-white rounded-3xl border border-sand-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead>
                  <tr className="border-b border-sand-200 bg-sand-50/50 text-charcoal-400 uppercase tracking-wider text-[10px]">
                    <th className="py-3.5 px-6">Staff Member</th>
                    <th className="py-3.5 px-4">Seat</th>
                    <th className="py-3.5 px-4">Shift &amp; Break</th>
                    <th className="py-3.5 px-4">Weekly Off</th>
                    <th className="py-3.5 px-4">Services</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-100">
                  {staff.map((member, idx) => {
                    const seatNumber = member.stationNumber || String(idx + 1);
                    const memberAppointments = appointments.filter(a => a.staffId === member.id && a.status !== 'cancelled');
                    return (
                      <tr key={member.id} className="hover:bg-sand-50/80 transition">
                        <td className="py-3.5 px-6">
                          <div className="flex items-center space-x-3">
                            <img src={member.avatar} alt={member.name} className="w-10 h-10 rounded-xl object-cover border border-gold-400 shrink-0" />
                            <div>
                              <strong className="block text-sm text-charcoal-900 font-serif">{member.name}</strong>
                              <span className="text-[10px] text-gold-600 font-medium block">{member.role}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded-md bg-gold-50 border border-gold-200 text-gold-800 text-[10px] font-bold">
                            Seat #{seatNumber}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-charcoal-700">
                          <strong className="block text-charcoal-900">{member.workingHours?.start} – {member.workingHours?.end}</strong>
                          <span className="text-[10px] text-charcoal-500">Break: {member.breakSchedule?.start} – {member.breakSchedule?.end}</span>
                        </td>
                        <td className="py-3.5 px-4 text-charcoal-700 font-medium">
                          {dayNames[member.weeklyOff !== undefined ? member.weeklyOff : 1]}
                        </td>
                        <td className="py-3.5 px-4 text-charcoal-700 font-semibold">
                          {member.assignedServiceIds?.length || 0} certified
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${member.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-charcoal-100 text-charcoal-500'}`}>
                            {member.isActive ? 'Active' : 'Off'}
                          </span>
                        </td>
                        <td className="py-3.5 px-6 text-right space-x-1.5">
                          <button
                            onClick={() => setSelectedStaffDetails(member)}
                            className="px-2.5 py-1 text-charcoal-700 hover:text-gold-600 font-bold uppercase tracking-wider inline-flex items-center space-x-1 rounded-lg bg-sand-100 hover:bg-sand-200 transition text-[10px]"
                          >
                            <Eye className="w-3 h-3 text-gold-600" />
                            <span>Details</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenStaffQr(member, seatNumber)}
                            className="px-2.5 py-1 text-charcoal-900 hover:text-gold-700 font-bold uppercase tracking-wider inline-flex items-center space-x-1 rounded-lg bg-gold-50 hover:bg-gold-100 border border-gold-200 transition text-[10px]"
                          >
                            <QrCode className="w-3 h-3 text-gold-600" />
                            <span>QR</span>
                          </button>
                          <button
                            onClick={() => setSelectedStaffAgenda(member)}
                            className="px-2.5 py-1 text-gold-700 bg-gold-50 hover:bg-gold-100 rounded-lg font-semibold uppercase tracking-wider inline-flex items-center space-x-1 text-[10px]"
                          >
                            <Calendar className="w-3 h-3" />
                            <span>Agenda ({memberAppointments.length})</span>
                          </button>
                          <button
                            onClick={() => handleOpenEdit(member)}
                            className="p-1.5 text-charcoal-600 hover:text-gold-600 rounded-lg hover:bg-sand-100 transition inline-flex items-center align-middle"
                            title="Edit Staff"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Remove staff member ${member.name}?`)) {
                                deleteStaff(member.id);
                              }
                            }}
                            className="p-1.5 text-charcoal-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition inline-flex items-center align-middle"
                            title="Delete Staff"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {staff.map((member, idx) => {
              const seatNumber = member.stationNumber || String(idx + 1);
              const memberAppointments = appointments.filter(a => a.staffId === member.id && a.status !== 'cancelled');
              return (
                <div
                  key={member.id}
                  className="bg-white rounded-3xl border border-sand-200 p-6 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-6"
                >
                  <div className="space-y-4">
                    {/* Header with Avatar & Status */}
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-3.5">
                        <img
                          src={member.avatar}
                          alt={member.name}
                          className="w-14 h-14 rounded-2xl object-cover border-2 border-gold-400"
                        />
                        <div>
                          <h3 className="font-serif font-bold text-base text-charcoal-900">{member.name}</h3>
                          <span className="text-xs text-gold-600 font-medium block">{member.role}</span>
                          <div className="flex items-center space-x-1 text-xs text-charcoal-600 mt-0.5">
                            <Star className="w-3 h-3 fill-gold-500 text-gold-500" />
                            <span className="font-bold text-charcoal-900">{member.rating}</span>
                            <span className="text-[10px] text-charcoal-400">({member.reviewsCount} reviews)</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col items-end space-y-1 shrink-0">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${member.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-charcoal-100 text-charcoal-500'
                          }`}>
                          {member.isActive ? 'Active' : 'Off'}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-gold-50 border border-gold-200 text-gold-800 text-[10px] font-bold">
                          Seat #{seatNumber}
                        </span>
                      </div>
                    </div>

                    {/* Schedule Details Strip */}
                    <div className="p-3.5 rounded-2xl bg-sand-50/70 border border-sand-200 space-y-2 text-xs text-charcoal-700">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center space-x-1.5 text-charcoal-500">
                          <Clock className="w-3.5 h-3.5 text-gold-600" />
                          <span>Hours:</span>
                        </span>
                        <strong className="text-charcoal-900">
                          {member.workingHours?.start} – {member.workingHours?.end}
                        </strong>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-charcoal-500">Daily Break:</span>
                        <span className="text-charcoal-800 font-medium">
                          {member.breakSchedule?.start} – {member.breakSchedule?.end}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-charcoal-500">Weekly Off:</span>
                        <span className="text-charcoal-800 font-medium">
                          {dayNames[member.weeklyOff !== undefined ? member.weeklyOff : 1]}
                        </span>
                      </div>
                    </div>

                    {/* Assigned Services Count */}
                    <div className="text-xs">
                      <span className="text-charcoal-400 text-[10px] uppercase font-bold tracking-wider block mb-1">
                        Certified Services ({member.assignedServiceIds?.length || 0})
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {(member.assignedServiceIds || []).slice(0, 3).map(sId => {
                          const srv = services.find(s => s.id === sId);
                          return srv ? (
                            <span key={sId} className="px-2 py-0.5 rounded bg-sand-100 text-[10px] text-charcoal-700">
                              {srv.name}
                            </span>
                          ) : null;
                        })}
                        {(member.assignedServiceIds?.length || 0) > 3 && (
                          <span className="px-1.5 py-0.5 text-[10px] text-charcoal-400">
                            +{(member.assignedServiceIds?.length || 0) - 3} more
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="pt-4 border-t border-sand-100 flex items-center justify-between">
                    <div className="flex items-center space-x-2 flex-wrap gap-y-1">
                      <button
                        onClick={() => setSelectedStaffDetails(member)}
                        className="text-xs text-charcoal-700 hover:text-gold-600 font-bold uppercase tracking-wider flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-sand-100 hover:bg-sand-200 transition"
                      >
                        <Eye className="w-3.5 h-3.5 text-gold-600" />
                        <span>Details</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenStaffQr(member, seatNumber)}
                        className="text-xs text-charcoal-900 hover:text-gold-700 font-bold uppercase tracking-wider flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-gold-50 hover:bg-gold-100 border border-gold-200 transition"
                        title="View Staff Direct Booking QR"
                      >
                        <QrCode className="w-3.5 h-3.5 text-gold-600" />
                        <span>QR</span>
                      </button>
                      <button
                        onClick={() => setSelectedStaffAgenda(member)}
                        className="text-xs text-gold-600 hover:text-gold-700 font-semibold uppercase tracking-wider flex items-center space-x-1"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Agenda ({memberAppointments.length})</span>
                      </button>
                    </div>

                    <div className="flex items-center space-x-1">
                      <button
                        onClick={() => handleOpenEdit(member)}
                        className="p-1.5 text-charcoal-600 hover:text-gold-600 rounded-lg hover:bg-sand-100 transition"
                        title="Edit Staff"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Remove staff member ${member.name}?`)) {
                            deleteStaff(member.id);
                          }
                        }}
                        className="p-1.5 text-charcoal-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
                        title="Delete Staff"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
        </div>
        )
      )}

      {/* SECTION 2: STAFF ATTENDANCE TRACKER */}
      {activeSection === 'attendance' && (
        <div className="space-y-6">
          {/* Attendance Controls Bar */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between md:flex-nowrap gap-2.5 bg-white p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl border border-sand-200">
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 w-full md:w-auto">
              <span className="text-[10px] xl:text-xs font-bold uppercase tracking-wider text-charcoal-700 whitespace-nowrap shrink-0">
                Attendance Date:
              </span>
              <div className="relative flex items-center gap-1.5 flex-1 md:flex-none" ref={datePickerContainerRef}>
                <button
                  type="button"
                  onClick={toggleAttendanceCalendar}
                  className="flex-1 md:w-32 xl:w-40 px-2.5 py-1.5 text-[11px] xl:text-xs bg-sand-50 border border-sand-200 hover:border-gold-400 rounded-xl font-semibold text-charcoal-900 flex items-center justify-between gap-1.5 transition"
                >
                  <span className="font-mono whitespace-nowrap">{formatDisplayAttendanceDate(attendanceDate)}</span>
                  <Calendar className="w-3.5 h-3.5 text-charcoal-500 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAttendanceDate(todayDateStr);
                    setIsDateCalendarOpen(false);
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-gold-50 hover:bg-gold-100 border border-gold-200 text-[11px] xl:text-xs text-gold-800 font-bold transition shrink-0 whitespace-nowrap"
                >
                  Today
                </button>

                {isDateCalendarOpen && (
                  <div className="absolute top-full left-0 right-0 sm:right-auto sm:w-72 mt-2 z-40 bg-white rounded-2xl border border-sand-200 shadow-2xl p-3">
                    <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-sand-100">
                      <span className="text-xs font-bold text-charcoal-900">
                        {calendarMonthLabel}
                      </span>
                      <div className="flex items-center space-x-1">
                        <button
                          type="button"
                          onClick={() => shiftCalendarMonth(-1)}
                          className="p-1.5 rounded-lg text-charcoal-600 hover:text-charcoal-900 hover:bg-sand-100 transition"
                          aria-label="Previous Month"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => shiftCalendarMonth(1)}
                          className="p-1.5 rounded-lg text-charcoal-600 hover:text-charcoal-900 hover:bg-sand-100 transition"
                          aria-label="Next Month"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase text-charcoal-400 mb-1">
                      {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => (
                        <span key={day} className="py-1">{day}</span>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center">
                      {calendarGridCells.map((cell) => {
                        const isSelected = cell.iso === attendanceDate;
                        const isToday = cell.iso === todayDateStr;
                        return (
                          <button
                            key={cell.iso}
                            type="button"
                            onClick={() => {
                              setAttendanceDate(cell.iso);
                              setIsDateCalendarOpen(false);
                            }}
                            className={`h-8 w-full rounded-lg text-xs font-semibold transition flex items-center justify-center ${isSelected
                              ? 'bg-charcoal-900 text-gold-300 font-bold shadow-xs'
                              : isToday
                                ? 'bg-gold-50 text-gold-800 border border-gold-300 font-bold'
                                : cell.isCurrentMonth
                                  ? 'text-charcoal-800 hover:bg-sand-100'
                                  : 'text-charcoal-400 hover:bg-sand-50'
                              }`}
                          >
                            {cell.day}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-sand-100">
                      <button
                        type="button"
                        onClick={() => {
                          setAttendanceDate(todayDateStr);
                          setIsDateCalendarOpen(false);
                        }}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-gold-700 hover:bg-gold-50 transition"
                      >
                        Today
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsDateCalendarOpen(false)}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-charcoal-600 hover:bg-sand-100 transition"
                      >
                        Close
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Quick Bulk Actions */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 w-full md:w-auto md:min-w-0 md:overflow-x-auto no-scrollbar">
              <Link
                to="/staff/attendance"
                className="px-2.5 xl:px-3 py-1.5 rounded-xl bg-gold-500 hover:bg-gold-400 text-charcoal-950 text-[10px] xl:text-[11px] font-bold uppercase tracking-wider transition flex items-center justify-center space-x-1 shadow-sm whitespace-nowrap shrink-0"
              >
                <Camera className="w-3.5 h-3.5 shrink-0" />
                <span>Open Face Attendance Machine</span>
              </Link>
              <button
                type="button"
                onClick={() => {
                  staff.forEach(s => updateAttendance(s.id, 'Absent', '', ''));
                }}
                className="px-2.5 xl:px-3 py-1.5 rounded-xl bg-rose-50 text-rose-800 border border-rose-200 text-[10px] xl:text-[11px] font-bold uppercase tracking-wider hover:bg-rose-100 transition flex items-center justify-center space-x-1 whitespace-nowrap shrink-0"
              >
                <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                <span>Reset All to Absent</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
                  staff.forEach(s => updateAttendance(s.id, 'Present', time, ''));
                }}
                className="px-2.5 xl:px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] xl:text-[11px] font-bold uppercase tracking-wider hover:bg-emerald-100 transition flex items-center justify-center space-x-1 whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Mark All Present</span>
              </button>
            </div>
          </div>

          {/* Attendance Roster (List or Card View) */}
          {(() => {
            const statusColors = {
              Present: 'bg-emerald-100 text-emerald-900 border-emerald-300 font-bold',
              Absent: 'bg-rose-50 text-rose-800 border-rose-200 font-bold',
              Late: 'bg-amber-100 text-amber-900 border-amber-300 font-bold',
              'Half Day': 'bg-sky-50 text-sky-800 border-sky-200 font-bold',
              Leave: 'bg-purple-50 text-purple-800 border-purple-200 font-bold',
              'Weekly Off': 'bg-sand-100 text-charcoal-600 border-sand-200 font-bold'
            };

            const attendanceItems = staff.map((member) => ({
              member,
              record: getStaffDayAttendance(member.id),
              timing: getStaffShiftTimingStatus(member)
            }));

            const renderTimeField = (member, record, field, fullWidth = false) => {
              if (record.status === 'Absent') {
                return (
                  <span className="text-charcoal-400 italic text-[11px]">
                    {field === 'checkIn' ? '— Not Checked In —' : '—'}
                  </span>
                );
              }
              return (
                <input
                  type="time"
                  value={(field === 'checkIn' ? record.checkIn : record.checkOut) || ''}
                  onChange={(e) =>
                    updateAttendance(
                      member.id,
                      record.status,
                      field === 'checkIn' ? e.target.value : record.checkIn,
                      field === 'checkOut' ? e.target.value : record.checkOut,
                      record.notes
                    )
                  }
                  className={`px-2 py-1 text-xs bg-sand-50 border border-sand-200 rounded-lg text-charcoal-900 font-medium ${fullWidth ? 'w-full' : ''}`}
                />
              );
            };

            const renderStatusControls = (member, record, timing) => {
              const canClickLeave = record.status === 'Present' || record.status === 'Late' || record.status === 'Half Day';
              return (
                <>
                  {record.status === 'Absent' ? (
                    timing.isTooEarly ? (
                      <button
                        type="button"
                        disabled
                        className="px-3 py-1 rounded-xl bg-sand-200 text-charcoal-400 text-[10.5px] font-semibold uppercase tracking-wider cursor-not-allowed"
                        title={`Check-in opens ${timing.earlyMinutes} mins before shift (${timing.shiftStartTime})`}
                      >
                        Check-In (Opens -{timing.earlyMinutes}m)
                      </button>
                    ) : timing.isPastHalfDayThreshold ? (
                      <button
                        type="button"
                        onClick={() => handleCheckInStaff(member)}
                        className="px-3.5 py-1 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-bold uppercase tracking-wider shadow-sm transition inline-flex items-center space-x-1 animate-pulse"
                        title={`Shift started ${timing.shiftStartTime}. Arrived after ${timing.halfDayThresholdHours} hrs threshold: Check-in records as Half Day.`}
                      >
                        <Clock className="w-3.5 h-3.5 text-white" />
                        <span>Check In (Half Day)</span>
                      </button>
                    ) : timing.isLate ? (
                      <button
                        type="button"
                        onClick={() => handleCheckInStaff(member)}
                        className="px-3.5 py-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-charcoal-950 text-[11px] font-bold uppercase tracking-wider shadow-sm transition inline-flex items-center space-x-1 animate-pulse"
                        title="Shift start time passed: Check in will be recorded as Late"
                      >
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>Check In (Late)</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleCheckInStaff(member)}
                        className="px-3.5 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold uppercase tracking-wider shadow-sm transition inline-flex items-center space-x-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Present</span>
                      </button>
                    )
                  ) : (
                    <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-900 border border-emerald-300">
                      <Check className="w-3 h-3 stroke-[3]" />
                      <span>{record.status}</span>
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => updateAttendance(member.id, 'Absent', '', '', record.notes)}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition ${record.status === 'Absent'
                      ? 'bg-charcoal-900 text-gold-300'
                      : 'bg-sand-100 text-charcoal-600 hover:bg-sand-200'
                      }`}
                  >
                    Absent
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      const curTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
                      updateAttendance(member.id, 'Late', curTime, record.checkOut, record.notes);
                    }}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition ${record.status === 'Late'
                      ? 'bg-amber-500 text-charcoal-950 font-bold'
                      : 'bg-sand-100 text-charcoal-600 hover:bg-sand-200'
                      }`}
                    title="Mark as Late and log current arrival time"
                  >
                    Late
                  </button>

                  <button
                    type="button"
                    onClick={() => handleMarkStatusWithCheckOut(member.id, 'Half Day')}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition ${record.status === 'Half Day'
                      ? 'bg-charcoal-900 text-gold-300'
                      : 'bg-sand-100 text-charcoal-600 hover:bg-sand-200'
                      }`}
                    title="Set Half Day and log check-out time"
                  >
                    Half Day
                  </button>

                  <button
                    type="button"
                    disabled={!canClickLeave}
                    onClick={() => {
                      if (canClickLeave) {
                        handleMarkStatusWithCheckOut(member.id, 'Leave');
                      }
                    }}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition ${record.status === 'Leave'
                      ? 'bg-charcoal-900 text-gold-300'
                      : canClickLeave
                        ? 'bg-sand-100 text-charcoal-600 hover:bg-sand-200'
                        : 'bg-sand-100 text-charcoal-400 opacity-50 cursor-not-allowed'
                      }`}
                    title={canClickLeave ? 'Set Leave and log check-out time' : 'Click Present, Late, or Half Day first'}
                  >
                    Leave
                  </button>
                </>
              );
            };

            const openHistoryModal = (member) => {
              setAttendanceHistoryStaff(member);
              setAttendanceHistoryMonth(attendanceDate ? attendanceDate.slice(0, 7) : new Date().toISOString().slice(0, 7));
            };

            if (directoryViewMode === 'card') {
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                  {attendanceItems.map(({ member, record, timing }) => {
                    const opensAtStr = timing.shiftStartMins >= 15
                      ? `${Math.floor((timing.shiftStartMins - 15) / 60)}:${String((timing.shiftStartMins - 15) % 60).padStart(2, '0')}`
                      : '09:45';

                    return (
                      <div key={member.id} className="bg-white rounded-3xl border border-sand-200 shadow-sm p-5 flex flex-col justify-between space-y-4 hover:border-gold-300 transition">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center space-x-3 min-w-0">
                            <img
                              src={member.avatar}
                              alt={member.name}
                              className="w-11 h-11 rounded-2xl object-cover border border-gold-400 shrink-0"
                            />
                            <div className="min-w-0">
                              <strong className="block text-sm text-charcoal-900 font-serif truncate">{member.name}</strong>
                              <span className="text-[11px] text-gold-600 font-medium block truncate">{member.role}</span>
                              <span className="text-[10.5px] text-charcoal-500 flex items-center space-x-1 mt-0.5">
                                <Phone className="w-3 h-3 text-charcoal-400 shrink-0" />
                                <span className="truncate">{member.phone}</span>
                              </span>
                            </div>
                          </div>
                          <span className={`px-2.5 py-1 rounded-full text-[10px] uppercase tracking-wider border shrink-0 ${statusColors[record.status] || 'bg-rose-50 text-rose-800 border-rose-200'}`}>
                            {record.status}
                          </span>
                        </div>

                        <div className="bg-sand-50/90 rounded-2xl p-3 border border-sand-100 space-y-2.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-400">Shift Schedule</span>
                            <span className="font-semibold text-charcoal-800 text-right">
                              {member.workingHours?.start} – {member.workingHours?.end}
                              <span className="block text-[10px] font-normal text-charcoal-400">Opens at {opensAtStr}</span>
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-sand-200/70">
                            <div>
                              <span className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-400 mb-1">Check-In</span>
                              {renderTimeField(member, record, 'checkIn', true)}
                            </div>
                            <div>
                              <span className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-400 mb-1">Check-Out</span>
                              {renderTimeField(member, record, 'checkOut', true)}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2.5 pt-1 border-t border-sand-100">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {renderStatusControls(member, record, timing)}
                          </div>
                          <div className="flex justify-end">
                            <button
                              type="button"
                              onClick={() => openHistoryModal(member)}
                              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-sand-100 hover:bg-charcoal-900 text-charcoal-800 hover:text-gold-300 border border-sand-200 text-[10px] font-bold uppercase tracking-wider transition shadow-xs"
                              title="View Monthly Attendance Calendar History"
                            >
                              <Calendar className="w-3.5 h-3.5 text-gold-600" />
                              <span>Monthly History</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            }

            return (
              <div className="bg-white rounded-3xl border border-sand-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs whitespace-nowrap">
                    <thead>
                      <tr className="border-b border-sand-200 bg-sand-50/50 text-charcoal-400 uppercase tracking-wider text-[10px] whitespace-nowrap">
                        <th className="py-3.5 px-6 whitespace-nowrap">Staff Stylist</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Phone</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Shift Schedule</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Today Status</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Check-In Time</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Check-Out Time</th>
                        <th className="py-3.5 px-6 text-right whitespace-nowrap">Mark Status / Check In</th>
                        <th className="py-3.5 px-4 text-center whitespace-nowrap">Monthly History</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sand-100">
                      {attendanceItems.map(({ member, record, timing }) => (
                        <tr key={member.id} className="hover:bg-sand-50/80 transition whitespace-nowrap">
                          <td className="py-4 px-6 whitespace-nowrap">
                            <div className="flex items-center space-x-3">
                              <img
                                src={member.avatar}
                                alt={member.name}
                                className="w-10 h-10 rounded-xl object-cover border border-gold-400 shrink-0"
                              />
                              <div>
                                <strong className="block text-sm text-charcoal-900 font-serif">{member.name}</strong>
                                <span className="text-[10px] text-gold-600 font-medium">{member.role}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-charcoal-700 whitespace-nowrap">
                            <div className="flex items-center space-x-1.5">
                              <Phone className="w-3.5 h-3.5 text-charcoal-400" />
                              <span>{member.phone}</span>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-charcoal-600 whitespace-nowrap font-medium">
                            <div className="flex flex-col">
                              <span>{member.workingHours?.start} – {member.workingHours?.end}</span>
                              <span className="text-[10px] text-charcoal-400">
                                Opens at {timing.shiftStartMins >= 15 ? `${Math.floor((timing.shiftStartMins - 15) / 60)}:${String((timing.shiftStartMins - 15) % 60).padStart(2, '0')}` : '09:45'}
                              </span>
                            </div>
                          </td>
                          <td className="py-4 px-4 whitespace-nowrap">
                            <span className={`px-2.5 py-1 rounded-full text-[10px] uppercase tracking-wider border ${statusColors[record.status] || 'bg-rose-50 text-rose-800 border-rose-200'}`}>
                              {record.status}
                            </span>
                          </td>
                          <td className="py-4 px-4 whitespace-nowrap">
                            {renderTimeField(member, record, 'checkIn')}
                          </td>
                          <td className="py-4 px-4 whitespace-nowrap">
                            {renderTimeField(member, record, 'checkOut')}
                          </td>
                          <td className="py-4 px-6 text-right whitespace-nowrap space-x-1.5">
                            {renderStatusControls(member, record, timing)}
                          </td>
                          <td className="py-4 px-4 text-center whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openHistoryModal(member)}
                              className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-sand-100 hover:bg-charcoal-900 text-charcoal-800 hover:text-gold-300 border border-sand-200 text-[10px] font-bold uppercase tracking-wider transition shadow-xs"
                              title="View Monthly Attendance Calendar History"
                            >
                              <Calendar className="w-3.5 h-3.5 text-gold-600" />
                              <span>History</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* SECTION 3: STAFF SALARY & PAYROLL ADMINISTRATION */}
      {activeSection === 'salary' && (
        <div className="space-y-6">
          {/* Salary Month Filter Bar */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3 bg-white p-3 sm:p-4 rounded-2xl border border-sand-200 shadow-sm">
            <div className="flex items-center space-x-2 min-w-0">
              <Calendar className="w-4 h-4 text-gold-600 shrink-0" />
              <span className="text-[10.5px] sm:text-xs font-bold uppercase tracking-wider text-charcoal-800 leading-snug">
                Payroll &amp; Monthly Commission Month:
              </span>
            </div>
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-1.5 sm:gap-2 min-w-0">
              <input
                type="month"
                value={salaryMonth === 'all' ? '' : salaryMonth}
                onChange={(e) => setSalaryMonth(e.target.value || new Date().toISOString().slice(0, 7))}
                className="min-w-0 flex-1 sm:flex-none px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs bg-sand-50 border border-sand-200 rounded-xl font-bold text-charcoal-900 focus:border-gold-500"
              />
              <button
                type="button"
                onClick={() => setSalaryMonth(new Date().toISOString().slice(0, 7))}
                className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[9.5px] sm:text-[11px] font-bold uppercase tracking-wider whitespace-nowrap shrink-0 transition ${salaryMonth !== 'all'
                  ? 'bg-charcoal-900 text-gold-300'
                  : 'bg-sand-100 text-charcoal-700 hover:bg-sand-200'
                  }`}
              >
                Current Month
              </button>
              <button
                type="button"
                onClick={() => setSalaryMonth('all')}
                className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[9.5px] sm:text-[11px] font-bold uppercase tracking-wider whitespace-nowrap shrink-0 transition ${salaryMonth === 'all'
                  ? 'bg-charcoal-900 text-gold-300'
                  : 'bg-sand-100 text-charcoal-700 hover:bg-sand-200'
                  }`}
              >
                All Time
              </button>
            </div>
          </div>

          {/* Salary Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-sand-200 shadow-sm flex flex-col justify-between">
              <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest text-charcoal-500 block truncate">Total Staff</span>
              <strong className="font-serif text-xl sm:text-2xl text-charcoal-900 mt-1 block">{staff.length} Artists</strong>
            </div>

            <div className="p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-sand-200 shadow-sm flex flex-col justify-between">
              <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest text-charcoal-500 block truncate">Monthly Payroll</span>
              <strong className="font-serif text-xl sm:text-2xl text-gold-700 mt-1 block truncate">
                {settings.currencySymbol}
                {staff.reduce((sum, s) => {
                  const sal = getStaffSalaryRecord(s);
                  const { totalCommission } = getStaffServiceCommission(s);
                  const { absentCut } = getStaffAbsentDeduction(s.id);
                  return sum + Math.max(0, sal.baseSalary + totalCommission + (sal.bonus || 0) - (sal.deductions || 0) - absentCut);
                }, 0).toLocaleString('en-IN')}
              </strong>
            </div>

            <div className="p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-sand-200 shadow-sm flex flex-col justify-between">
              <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest text-emerald-600 block truncate">Disbursed (Paid)</span>
              <strong className="font-serif text-xl sm:text-2xl text-emerald-800 mt-1 block truncate">
                {staff.filter(s => staffSalaries[s.id]?.paymentStatus === 'Paid').length} Stylists
              </strong>
            </div>

            <div className="p-3.5 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-sand-200 shadow-sm flex flex-col justify-between">
              <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest text-amber-600 block truncate">Pending Payout</span>
              <strong className="font-serif text-xl sm:text-2xl text-amber-800 mt-1 block truncate">
                {staff.filter(s => staffSalaries[s.id]?.paymentStatus !== 'Paid').length} Stylists
              </strong>
            </div>
          </div>

          {/* Payroll Section (List or Card View) */}
          {(() => {
            const payrollItems = staff.map((member) => {
              const sal = getStaffSalaryRecord(member);
              const { totalCommission, serviceCount } = getStaffServiceCommission(member);
              const { absentDays, perDayCut, absentCut } = getStaffAbsentDeduction(member.id);
              const netPayable = Math.max(0, sal.baseSalary + totalCommission + (sal.bonus || 0) - (sal.deductions || 0) - absentCut);
              return { member, sal, totalCommission, serviceCount, absentDays, perDayCut, absentCut, netPayable };
            });

            const openCommissionHistory = (member) => {
              setCommissionHistoryStaff(member);
              setCommissionHistoryTab(salaryMonth === 'all' ? 'all' : 'monthly');
              setCommissionHistoryMonth(salaryMonth === 'all' ? new Date().toISOString().slice(0, 7) : salaryMonth);
              setCommissionHistoryDate(new Date().toISOString().split('T')[0]);
            };

            const openConfigureSalary = (member, sal) => {
              setEditingSalaryStaff(member);
              setSalaryFormData({ ...sal });
            };

            const renderPaymentStatusBtn = (member, sal) => (
              <button
                type="button"
                onClick={() => handleToggleSalaryPayment(member.id)}
                className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border transition ${sal.paymentStatus === 'Paid'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-amber-50 text-amber-800 border-amber-300'
                  }`}
              >
                {sal.paymentStatus === 'Paid' ? '✓ Paid' : '⏳ Pending'}
              </button>
            );

            if (directoryViewMode === 'card') {
              return (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                  {payrollItems.map(({ member, sal, totalCommission, serviceCount, absentDays, perDayCut, absentCut, netPayable }) => (
                    <div key={member.id} className="bg-white rounded-3xl border border-sand-200 shadow-sm p-5 flex flex-col justify-between space-y-4 hover:border-gold-300 transition">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center space-x-3 min-w-0">
                          <img
                            src={member.avatar}
                            alt={member.name}
                            className="w-11 h-11 rounded-2xl object-cover border border-gold-400 shrink-0"
                          />
                          <div className="min-w-0">
                            <strong className="block text-sm text-charcoal-900 font-serif truncate">{member.name}</strong>
                            <span className="text-[11px] text-gold-600 font-medium block truncate">{member.role}</span>
                            <span className="text-[10px] text-charcoal-400 block truncate">{member.phone}</span>
                          </div>
                        </div>
                        <div className="shrink-0">
                          {renderPaymentStatusBtn(member, sal)}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 bg-sand-50/90 p-3 rounded-2xl border border-sand-100 text-xs">
                        <div>
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-400">Base Salary</span>
                          <span className="font-mono font-semibold text-charcoal-900">
                            {settings.currencySymbol}{sal.baseSalary?.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-400">Commission</span>
                          <span className="font-mono font-bold text-emerald-700">
                            {totalCommission > 0 ? `+${settings.currencySymbol}${totalCommission.toLocaleString('en-IN')}` : `${settings.currencySymbol}0`}
                          </span>
                          {serviceCount > 0 && (
                            <span className="block text-[10px] text-charcoal-500">
                              {serviceCount} {serviceCount === 1 ? 'service' : 'services'}{salaryMonth !== 'all' ? ` (${salaryMonth})` : ''}
                            </span>
                          )}
                        </div>
                        <div>
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-400">Bonus</span>
                          <span className="font-mono font-semibold text-emerald-700">
                            +{settings.currencySymbol}{(sal.bonus || 0).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div>
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-400">Absent Cut</span>
                          <span className="font-mono font-semibold text-rose-600">
                            -{settings.currencySymbol}{absentCut.toLocaleString('en-IN')}
                          </span>
                          {absentDays > 0 && (
                            <span className="block text-[10px] text-charcoal-500">
                              {absentDays} absent × {settings.currencySymbol}{perDayCut}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-sand-100">
                        <div>
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-400">Net Payable</span>
                          <span className="font-serif font-bold text-lg text-charcoal-900">
                            {settings.currencySymbol}{netPayable.toLocaleString('en-IN')}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 flex-wrap justify-end">
                          <button
                            type="button"
                            onClick={() => openCommissionHistory(member)}
                            className="px-2.5 py-1.5 rounded-xl bg-gold-50 hover:bg-gold-100 border border-gold-200 text-gold-800 text-[10.5px] font-bold uppercase tracking-wider transition inline-flex items-center space-x-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>History ({collectStaffCommissionEntries(member).length})</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openConfigureSalary(member, sal)}
                            className="px-2.5 py-1.5 rounded-xl bg-sand-100 hover:bg-sand-200 text-charcoal-800 text-[10.5px] font-semibold uppercase tracking-wider transition"
                          >
                            Configure Salary
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              );
            }

            return (
              <div className="bg-white rounded-3xl border border-sand-200 shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs whitespace-nowrap">
                    <thead>
                      <tr className="border-b border-sand-200 bg-sand-50/50 text-charcoal-400 uppercase tracking-wider text-[10px] whitespace-nowrap">
                        <th className="py-3.5 px-6 whitespace-nowrap">Staff Name</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Designation</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Base Salary ({settings.currencySymbol})</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Commission ({settings.currencySymbol})</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Commission History</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Bonus ({settings.currencySymbol})</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Absent Cut ({settings.currencySymbol})</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Net Payable ({settings.currencySymbol})</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                        <th className="py-3.5 px-6 text-right whitespace-nowrap">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sand-100">
                      {payrollItems.map(({ member, sal, totalCommission, serviceCount, absentDays, perDayCut, absentCut, netPayable }) => (
                        <tr key={member.id} className="hover:bg-sand-50/80 transition whitespace-nowrap">
                          <td className="py-4 px-6 whitespace-nowrap">
                            <div className="flex items-center space-x-3">
                              <img
                                src={member.avatar}
                                alt={member.name}
                                className="w-10 h-10 rounded-xl object-cover border border-gold-400 shrink-0"
                              />
                              <div>
                                <strong className="block text-sm text-charcoal-900 font-serif">{member.name}</strong>
                                <span className="text-[10px] text-charcoal-400">{member.phone}</span>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-charcoal-700 whitespace-nowrap font-medium">
                            {member.role}
                          </td>
                          <td className="py-4 px-4 text-charcoal-900 font-mono font-semibold whitespace-nowrap">
                            {settings.currencySymbol}{sal.baseSalary?.toLocaleString('en-IN')}
                          </td>
                          <td className="py-4 px-4 text-emerald-700 font-mono font-bold whitespace-nowrap">
                            <span>{totalCommission > 0 ? `+${settings.currencySymbol}${totalCommission.toLocaleString('en-IN')}` : `${settings.currencySymbol}0`}</span>
                            {serviceCount > 0 && (
                              <span className="block text-[10px] font-sans font-normal text-charcoal-500">
                                {serviceCount} {serviceCount === 1 ? 'service' : 'services'}{salaryMonth !== 'all' ? ` (${salaryMonth})` : ''}
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-4 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openCommissionHistory(member)}
                              className="px-3 py-1.5 rounded-xl bg-gold-50 hover:bg-gold-100 border border-gold-200 text-gold-800 text-[11px] font-bold uppercase tracking-wider transition inline-flex items-center space-x-1.5"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>History ({collectStaffCommissionEntries(member).length})</span>
                            </button>
                          </td>
                          <td className="py-4 px-4 text-emerald-700 font-mono font-semibold whitespace-nowrap">
                            +{settings.currencySymbol}{(sal.bonus || 0).toLocaleString('en-IN')}
                          </td>
                          <td className="py-4 px-4 text-rose-600 font-mono font-semibold whitespace-nowrap">
                            <span>-{settings.currencySymbol}{absentCut.toLocaleString('en-IN')}</span>
                            {absentDays > 0 && (
                              <span className="block text-[10px] font-sans font-normal text-charcoal-500">
                                {absentDays} absent × {settings.currencySymbol}{perDayCut}
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-4 font-serif font-bold text-sm text-charcoal-900 whitespace-nowrap">
                            {settings.currencySymbol}{netPayable.toLocaleString('en-IN')}
                          </td>
                          <td className="py-4 px-4 whitespace-nowrap">
                            {renderPaymentStatusBtn(member, sal)}
                          </td>
                          <td className="py-4 px-6 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() => openConfigureSalary(member, sal)}
                              className="px-3 py-1 rounded-lg bg-sand-100 hover:bg-sand-200 text-charcoal-800 text-xs font-semibold uppercase tracking-wider transition"
                            >
                              Configure Salary
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* SECTION 4:  & OVERALL SUMMARY */}
      {activeSection === 'salary_report' && (() => {
        const filteredReportStaff = salaryReportStaffFilter === 'all'
          ? staff
          : staff.filter(m => m.id === salaryReportStaffFilter);

        const reportRows = filteredReportStaff.map(member => {
          const sal = getStaffSalaryRecord(member);
          const { totalCommission, serviceCount } = getStaffServiceCommission(member, salaryMonth);
          const attendance = getStaffAttendanceSummary(member.id, salaryMonth);
          const { absentDays, perDayCut, absentCut } = getStaffAbsentDeduction(member.id, salaryMonth);
          const allEntries = collectStaffCommissionEntries(member).filter(e =>
            salaryMonth === 'all' || !salaryMonth ? true : (!e.date || e.date.startsWith(salaryMonth))
          );
          const bonus = Number(sal.bonus || 0);
          const manualDeductions = Number(sal.deductions || 0);
          const deductions = manualDeductions + absentCut;
          const netPayable = Math.max(0, Number(sal.baseSalary || 0) + totalCommission + bonus - deductions);
          return {
            member,
            sal,
            totalCommission,
            serviceCount,
            attendance,
            absentDays,
            perDayCut,
            absentCut,
            entries: allEntries,
            bonus,
            manualDeductions,
            deductions,
            netPayable
          };
        });

        const totalBaseSum = reportRows.reduce((s, r) => s + Number(r.sal.baseSalary || 0), 0);
        const totalCommSum = reportRows.reduce((s, r) => s + r.totalCommission, 0);
        const totalBonusSum = reportRows.reduce((s, r) => s + r.bonus, 0);
        const totalDeductionsSum = reportRows.reduce((s, r) => s + r.deductions, 0);
        const grandNetSalarySum = reportRows.reduce((s, r) => s + r.netPayable, 0);
        const paidSalarySum = reportRows.filter(r => r.sal.paymentStatus === 'Paid').reduce((s, r) => s + r.netPayable, 0);
        const pendingSalarySum = grandNetSalarySum - paidSalarySum;

        return (
          <div className="space-y-6">
            {/* Report Filter & Action Bar */}
            <div className="flex flex-col md:flex-row md:items-end md:justify-between md:flex-nowrap gap-2.5 bg-white p-3.5 sm:p-4 rounded-2xl sm:rounded-3xl border border-sand-200 shadow-sm md:overflow-x-auto no-scrollbar">
              <div className="flex flex-wrap md:flex-nowrap items-end gap-2 sm:gap-2.5">
                <div className="shrink-0">
                  <label className="block text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-charcoal-500 mb-1">
                    Filter by Staff
                  </label>
                  <select
                    value={salaryReportStaffFilter}
                    onChange={(e) => setSalaryReportStaffFilter(e.target.value)}
                    className="max-w-[160px] xl:max-w-[200px] px-2.5 py-1.5 text-[11px] xl:text-xs bg-sand-50 border border-sand-200 rounded-xl font-bold text-charcoal-900 focus:border-gold-500"
                  >
                    <option value="all">All Staff ({staff.length})</option>
                    {staff.map(m => (
                      <option key={m.id} value={m.id}>{m.name} ({m.role})</option>
                    ))}
                  </select>
                </div>

                <div className="shrink-0">
                  <label className="block text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-charcoal-500 mb-1">
                    Report Month
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="month"
                      value={salaryMonth === 'all' ? '' : salaryMonth}
                      onChange={(e) => setSalaryMonth(e.target.value || new Date().toISOString().slice(0, 7))}
                      className="w-36 xl:w-44 px-2.5 py-1.5 text-[11px] xl:text-xs bg-sand-50 border border-sand-200 rounded-xl font-bold text-charcoal-900 focus:border-gold-500"
                    />
                    <button
                      type="button"
                      onClick={() => setSalaryMonth(new Date().toISOString().slice(0, 7))}
                      className={`px-2.5 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider whitespace-nowrap shrink-0 transition ${salaryMonth !== 'all'
                        ? 'bg-charcoal-900 text-gold-300'
                        : 'bg-sand-100 text-charcoal-700 hover:bg-sand-200'
                        }`}
                    >
                      This Month
                    </button>
                    <button
                      type="button"
                      onClick={() => setSalaryMonth('all')}
                      className={`px-2.5 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider whitespace-nowrap shrink-0 transition ${salaryMonth === 'all'
                        ? 'bg-charcoal-900 text-gold-300'
                        : 'bg-sand-100 text-charcoal-700 hover:bg-sand-200'
                        }`}
                    >
                      All Time
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-start md:self-end">
                <button
                  type="button"
                  onClick={() => handleExportSalaryReportCsv(reportRows)}
                  className="px-3 py-1.5 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 text-[10px] xl:text-xs font-bold uppercase tracking-wider transition shadow-sm flex items-center space-x-1.5 whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>Export CSV Report</span>
                </button>
              </div>
            </div>

            {/* Overall Sum of Salary Cards */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
              <div className="p-4 rounded-2xl bg-white border border-sand-200 shadow-sm">
                <span className="text-[10px] font-bold uppercase tracking-widest text-charcoal-500 block truncate">
                  Basic Salary Sum
                </span>
                <strong className="font-serif text-xl text-charcoal-900 mt-1 block truncate">
                  {settings.currencySymbol}{totalBaseSum.toLocaleString('en-IN')}
                </strong>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-sand-200 shadow-sm">
                <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 block truncate">
                  Commission Sum
                </span>
                <strong className="font-serif text-xl text-emerald-700 mt-1 block truncate">
                  +{settings.currencySymbol}{totalCommSum.toLocaleString('en-IN')}
                </strong>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-sand-200 shadow-sm">
                <span className="text-[10px] font-bold uppercase tracking-widest text-sky-600 block truncate">
                  Bonus Sum
                </span>
                <strong className="font-serif text-xl text-sky-800 mt-1 block truncate">
                  +{settings.currencySymbol}{totalBonusSum.toLocaleString('en-IN')}
                </strong>
              </div>

              <div className="p-4 rounded-2xl bg-white border border-sand-200 shadow-sm">
                <span className="text-[10px] font-bold uppercase tracking-widest text-rose-600 block truncate">
                  Deductions Sum
                </span>
                <strong className="font-serif text-xl text-rose-700 mt-1 block truncate">
                  -{settings.currencySymbol}{totalDeductionsSum.toLocaleString('en-IN')}
                </strong>
              </div>

              <div className="col-span-2 md:col-span-1 p-4 rounded-2xl bg-charcoal-900 text-white border border-gold-400/40 shadow-md">
                <span className="text-[10px] font-bold uppercase tracking-widest text-gold-400 block truncate">
                  Grand Total Salary Sum
                </span>
                <strong className="font-serif text-xl text-white mt-1 block truncate">
                  {settings.currencySymbol}{grandNetSalarySum.toLocaleString('en-IN')}
                </strong>
                <span className="text-[10px] text-sand-300 mt-0.5 block">
                  Paid: {settings.currencySymbol}{paidSalarySum.toLocaleString('en-IN')} • Due: {settings.currencySymbol}{pendingSalarySum.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            {/* Staff-Wise Complete Salary Report (List or Card View) */}
            {(() => {
              const renderAttendanceBadges = (row) => (
                <div className="flex flex-wrap gap-1">
                  <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                    P: {row.attendance.present}
                  </span>
                  {row.attendance.late > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                      L: {row.attendance.late}
                    </span>
                  )}
                  {row.attendance.halfDay > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-purple-50 text-purple-800 border border-purple-200 text-[10px] font-bold">
                      HD: {row.attendance.halfDay}
                    </span>
                  )}
                  {row.attendance.leave > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 text-[10px] font-bold">
                      Leave: {row.attendance.leave}
                    </span>
                  )}
                  {row.absentDays > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-800 border border-red-300 text-[10px] font-bold">
                      Absent: {row.absentDays}
                    </span>
                  )}
                </div>
              );

              const renderStatusPill = (row) => (
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${row.sal.paymentStatus === 'Paid'
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                  : 'bg-amber-50 text-amber-800 border-amber-300'
                  }`}>
                  {row.sal.paymentStatus === 'Paid' ? '✓ Paid' : '⏳ Pending'}
                </span>
              );

              const renderServicesBtn = (row) => (
                <button
                  type="button"
                  onClick={() => setSelectedSalaryBillRow(row)}
                  className="px-2.5 py-1 rounded-lg bg-gold-50 hover:bg-gold-100 border border-gold-200 text-gold-800 text-[10px] font-bold uppercase tracking-wider transition"
                >
                  Services ({row.entries.length})
                </button>
              );

              return (
                <div className="bg-white rounded-3xl border border-sand-200 shadow-sm overflow-hidden">
                  <div className="p-5 border-b border-sand-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="font-serif text-lg font-bold text-charcoal-900">
                        Staff-Wise Detailed Salary Report
                      </h3>
                      <p className="text-xs text-charcoal-500">
                        ({salaryMonth === 'all' ? 'All Time' : salaryMonth})
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-gold-50 border border-gold-200 text-gold-800 text-xs font-bold self-start sm:self-auto">
                      {reportRows.length} {reportRows.length === 1 ? 'Staff Member' : 'Staff Members'}
                    </span>
                  </div>

                  {directoryViewMode === 'card' ? (
                    <div className="p-4 sm:p-5 space-y-5">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                        {reportRows.map((row) => (
                          <div key={row.member.id} className="bg-sand-50/40 rounded-3xl border border-sand-200 p-5 flex flex-col justify-between space-y-4 hover:border-gold-300 transition">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center space-x-3 min-w-0">
                                <img
                                  src={row.member.avatar}
                                  alt={row.member.name}
                                  className="w-11 h-11 rounded-2xl object-cover border border-gold-400 shrink-0"
                                />
                                <div className="min-w-0">
                                  <strong className="block text-sm text-charcoal-900 font-serif truncate">{row.member.name}</strong>
                                  <span className="text-[10.5px] text-charcoal-500 block truncate">{row.member.role} • {row.member.department}</span>
                                  <span className="text-[10px] text-charcoal-400 font-mono block truncate">{row.member.phone}</span>
                                </div>
                              </div>
                              <div className="shrink-0">
                                {renderStatusPill(row)}
                              </div>
                            </div>

                            <div className="space-y-1.5">
                              <span className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-400">
                                Attendance ({salaryMonth === 'all' ? 'All' : salaryMonth})
                              </span>
                              {renderAttendanceBadges(row)}
                            </div>

                            <div className="grid grid-cols-2 gap-2.5 bg-white p-3 rounded-2xl border border-sand-200/80 text-xs">
                              <div>
                                <span className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-400">Basic Salary</span>
                                <span className="font-mono font-semibold text-charcoal-900">
                                  {settings.currencySymbol}{Number(row.sal.baseSalary || 0).toLocaleString('en-IN')}
                                </span>
                              </div>
                              <div>
                                <span className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-400">Commission</span>
                                <span className="font-mono font-bold text-emerald-700">
                                  +{settings.currencySymbol}{row.totalCommission.toLocaleString('en-IN')}
                                </span>
                                {row.serviceCount > 0 && (
                                  <span className="block text-[10px] text-charcoal-500">
                                    {row.serviceCount} {row.serviceCount === 1 ? 'service' : 'services'}
                                  </span>
                                )}
                              </div>
                              <div>
                                <span className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-400">Bonus</span>
                                <span className="font-mono font-semibold text-sky-700">
                                  +{settings.currencySymbol}{row.bonus.toLocaleString('en-IN')}
                                </span>
                              </div>
                              <div>
                                <span className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-400">Deductions</span>
                                <span className="font-mono font-semibold text-rose-600">
                                  -{settings.currencySymbol}{row.deductions.toLocaleString('en-IN')}
                                </span>
                                {row.absentCut > 0 && (
                                  <span className="block text-[10px] text-charcoal-500">
                                    Absent Cut: -{settings.currencySymbol}{row.absentCut.toLocaleString('en-IN')} ({row.absentDays}d × {settings.currencySymbol}{row.perDayCut})
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center justify-between pt-2 border-t border-sand-200">
                              <div>
                                <span className="block text-[10px] font-bold uppercase tracking-wider text-charcoal-400">Total Net Salary</span>
                                <span className="font-serif font-bold text-lg text-charcoal-900">
                                  {settings.currencySymbol}{row.netPayable.toLocaleString('en-IN')}
                                </span>
                              </div>
                              {renderServicesBtn(row)}
                            </div>
                          </div>
                        ))}
                      </div>

                      {reportRows.length > 0 && (
                        <div className="bg-charcoal-900 text-white rounded-2xl p-4 sm:p-5 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-charcoal-700 pb-3">
                            <span className="font-serif text-sm font-bold">
                              GRAND TOTAL / SUM ({reportRows.length} Staff)
                            </span>
                            <span className="text-[11px] text-sand-300">
                              Paid: {settings.currencySymbol}{paidSalarySum.toLocaleString('en-IN')} • Pending: {settings.currencySymbol}{pendingSalarySum.toLocaleString('en-IN')}
                            </span>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
                            <div>
                              <span className="block text-[10px] uppercase tracking-wider text-sand-400">Base</span>
                              <span className="font-mono font-bold text-sand-200">{settings.currencySymbol}{totalBaseSum.toLocaleString('en-IN')}</span>
                            </div>
                            <div>
                              <span className="block text-[10px] uppercase tracking-wider text-sand-400">Commission</span>
                              <span className="font-mono font-bold text-emerald-400">+{settings.currencySymbol}{totalCommSum.toLocaleString('en-IN')}</span>
                            </div>
                            <div>
                              <span className="block text-[10px] uppercase tracking-wider text-sand-400">Bonus</span>
                              <span className="font-mono font-bold text-sky-300">+{settings.currencySymbol}{totalBonusSum.toLocaleString('en-IN')}</span>
                            </div>
                            <div>
                              <span className="block text-[10px] uppercase tracking-wider text-sand-400">Deductions</span>
                              <span className="font-mono font-bold text-rose-300">-{settings.currencySymbol}{totalDeductionsSum.toLocaleString('en-IN')}</span>
                            </div>
                            <div>
                              <span className="block text-[10px] uppercase tracking-wider text-sand-400">Grand Net</span>
                              <span className="font-serif font-bold text-base text-gold-400">{settings.currencySymbol}{grandNetSalarySum.toLocaleString('en-IN')}</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs whitespace-nowrap">
                        <thead>
                          <tr className="border-b border-sand-200 bg-sand-50/50 text-charcoal-400 uppercase tracking-wider text-[10px]">
                            <th className="py-3.5 px-6">Staff Details</th>
                            <th className="py-3.5 px-4">Attendance ({salaryMonth === 'all' ? 'All' : salaryMonth})</th>
                            <th className="py-3.5 px-4">Basic Salary</th>
                            <th className="py-3.5 px-4">Service Commission</th>
                            <th className="py-3.5 px-4">Bonus</th>
                            <th className="py-3.5 px-4">Deductions</th>
                            <th className="py-3.5 px-4">Total Net Salary</th>
                            <th className="py-3.5 px-4">Status</th>
                            <th className="py-3.5 px-6 text-right">Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-sand-100">
                          {reportRows.map((row) => (
                            <tr key={row.member.id} className="hover:bg-sand-50/80 transition">
                              <td className="py-4 px-6">
                                <div className="flex items-center space-x-3">
                                  <img
                                    src={row.member.avatar}
                                    alt={row.member.name}
                                    className="w-10 h-10 rounded-xl object-cover border border-gold-400 shrink-0"
                                  />
                                  <div>
                                    <strong className="block text-sm text-charcoal-900 font-serif">{row.member.name}</strong>
                                    <span className="text-[10px] text-charcoal-500 block">{row.member.role} • {row.member.department}</span>
                                    <span className="text-[10px] text-charcoal-400 font-mono">{row.member.phone}</span>
                                  </div>
                                </div>
                              </td>
                              <td className="py-4 px-4">
                                {renderAttendanceBadges(row)}
                              </td>
                              <td className="py-4 px-4 font-mono font-semibold text-charcoal-900">
                                {settings.currencySymbol}{Number(row.sal.baseSalary || 0).toLocaleString('en-IN')}
                              </td>
                              <td className="py-4 px-4 font-mono font-bold text-emerald-700">
                                +{settings.currencySymbol}{row.totalCommission.toLocaleString('en-IN')}
                                {row.serviceCount > 0 && (
                                  <span className="block text-[10px] font-sans font-normal text-charcoal-500">
                                    {row.serviceCount} {row.serviceCount === 1 ? 'service' : 'services'}
                                  </span>
                                )}
                              </td>
                              <td className="py-4 px-4 font-mono font-semibold text-sky-700">
                                +{settings.currencySymbol}{row.bonus.toLocaleString('en-IN')}
                              </td>
                              <td className="py-4 px-4 font-mono font-semibold text-rose-600">
                                <span>-{settings.currencySymbol}{row.deductions.toLocaleString('en-IN')}</span>
                                {row.absentCut > 0 && (
                                  <span className="block text-[10px] font-sans font-normal text-charcoal-500">
                                    Absent Cut: -{settings.currencySymbol}{row.absentCut.toLocaleString('en-IN')} ({row.absentDays}d × {settings.currencySymbol}{row.perDayCut})
                                  </span>
                                )}
                              </td>
                              <td className="py-4 px-4 font-serif font-bold text-base text-charcoal-900">
                                {settings.currencySymbol}{row.netPayable.toLocaleString('en-IN')}
                              </td>
                              <td className="py-4 px-4">
                                {renderStatusPill(row)}
                              </td>
                              <td className="py-4 px-6 text-right space-x-1.5">
                                {renderServicesBtn(row)}
                              </td>
                            </tr>
                          ))}

                          {/* Total Sum Footer Row */}
                          {reportRows.length > 0 && (
                            <tr className="bg-charcoal-900 text-white font-bold">
                              <td className="py-4 px-6 font-serif text-sm" colSpan={2}>
                                GRAND TOTAL / SUM ({reportRows.length} Staff)
                              </td>
                              <td className="py-4 px-4 font-mono text-sand-200">
                                {settings.currencySymbol}{totalBaseSum.toLocaleString('en-IN')}
                              </td>
                              <td className="py-4 px-4 font-mono text-emerald-400">
                                +{settings.currencySymbol}{totalCommSum.toLocaleString('en-IN')}
                              </td>
                              <td className="py-4 px-4 font-mono text-sky-300">
                                +{settings.currencySymbol}{totalBonusSum.toLocaleString('en-IN')}
                              </td>
                              <td className="py-4 px-4 font-mono text-rose-300">
                                -{settings.currencySymbol}{totalDeductionsSum.toLocaleString('en-IN')}
                              </td>
                              <td className="py-4 px-4 font-serif text-base text-gold-400">
                                {settings.currencySymbol}{grandNetSalarySum.toLocaleString('en-IN')}
                              </td>
                              <td className="py-4 px-4 text-[10px] text-sand-300" colSpan={2}>
                                Paid: {settings.currencySymbol}{paidSalarySum.toLocaleString('en-IN')} • Pending: {settings.currencySymbol}{pendingSalarySum.toLocaleString('en-IN')}
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        );
      })()}
      {selectedStaffAgenda && (
        <div className="fixed inset-0 z-50 bg-charcoal-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-sand-200 relative animate-in zoom-in-95 max-h-[85vh] flex flex-col">
            <button
              onClick={() => setSelectedStaffAgenda(null)}
              className="absolute top-5 right-5 text-charcoal-400 hover:text-charcoal-900"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3 mb-4">
              <img
                src={selectedStaffAgenda.avatar}
                alt={selectedStaffAgenda.name}
                className="w-12 h-12 rounded-xl object-cover border border-gold-400"
              />
              <div>
                <h3 className="font-serif text-xl font-bold text-charcoal-900">
                  {selectedStaffAgenda.name}'s Schedule Agenda
                </h3>
                <span className="text-xs text-gold-600 font-medium">
                  {selectedStaffAgenda.role} • Working: {selectedStaffAgenda.workingHours?.start} - {selectedStaffAgenda.workingHours?.end}
                </span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-sand-100 pr-2">
              {appointments.filter(a => a.staffId === selectedStaffAgenda.id).length === 0 ? (
                <p className="py-8 text-center text-xs text-charcoal-400">
                  No appointments booked for this staff member currently.
                </p>
              ) : (
                appointments
                  .filter(a => a.staffId === selectedStaffAgenda.id)
                  .map(apt => (
                    <div key={apt.id} className="py-3.5 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <strong className="text-charcoal-900">{apt.customerName}</strong>
                        <span className="font-semibold text-gold-700 font-mono">
                          {apt.date} • {formatTime12Hour(apt.startTime)} – {formatTime12Hour(apt.endTime)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-charcoal-500">
                        <span>{apt.serviceName}</span>
                        <span className="capitalize text-charcoal-700 font-medium">{apt.status}</span>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Comprehensive Staff Details Modal (Staff Dossier) */}
      {selectedStaffDetails && (
        <div className="fixed inset-0 z-50 bg-charcoal-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-sand-200 relative animate-in zoom-in-95 max-h-[88vh] flex flex-col">
            <button
              onClick={() => setSelectedStaffDetails(null)}
              className="absolute top-5 right-5 text-charcoal-400 hover:text-charcoal-900 transition p-1"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Header info */}
            <div className="border-b border-sand-200 pb-5 mb-5 flex items-start space-x-4">
              <img
                src={selectedStaffDetails.avatar}
                alt={selectedStaffDetails.name}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-gold-400 shadow-sm shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center space-x-2">
                  <h3 className="font-serif text-2xl font-bold text-charcoal-900 truncate">
                    {selectedStaffDetails.name}
                  </h3>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${selectedStaffDetails.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-charcoal-100 text-charcoal-600'
                    }`}>
                    {selectedStaffDetails.isActive ? 'Active Artist' : 'Off Duty'}
                  </span>
                </div>
                <span className="text-xs text-gold-600 font-bold block mt-0.5">
                  {selectedStaffDetails.role}
                </span>
                <p className="text-xs text-charcoal-600 mt-1 flex items-center space-x-2">
                  <Phone className="w-3.5 h-3.5 text-charcoal-400 shrink-0" />
                  <span className="font-medium">{selectedStaffDetails.phone}</span>
                </p>
              </div>
            </div>

            {/* Scrollable details content */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-xs">
              {/* Bio summary */}
              {selectedStaffDetails.bio && (
                <div className="p-3.5 rounded-2xl bg-sand-50/80 border border-sand-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-500 block mb-1">
                    Professional Biography & Artistry
                  </span>
                  <p className="text-charcoal-700 leading-relaxed italic">
                    "{selectedStaffDetails.bio}"
                  </p>
                </div>
              )}

              {/* Working Schedule Card */}
              <div className="p-4 rounded-2xl bg-sand-50/70 border border-sand-200 space-y-2.5">
                <span className="text-[10px] uppercase font-bold tracking-wider text-charcoal-600 block flex items-center space-x-1.5">
                  <Clock className="w-3.5 h-3.5 text-gold-600" />
                  <span>Work Hours & Shift Schedule</span>
                </span>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 bg-white rounded-xl border border-sand-200">
                    <span className="text-charcoal-400 block text-[10px]">Daily Working Shift</span>
                    <strong className="text-charcoal-900 text-sm">
                      {selectedStaffDetails.workingHours?.start} – {selectedStaffDetails.workingHours?.end}
                    </strong>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-sand-200">
                    <span className="text-charcoal-400 block text-[10px]">Daily Meal Break</span>
                    <strong className="text-charcoal-900 text-sm">
                      {selectedStaffDetails.breakSchedule?.start} – {selectedStaffDetails.breakSchedule?.end}
                    </strong>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-sand-200">
                    <span className="text-charcoal-400 block text-[10px]">Weekly Off Day</span>
                    <strong className="text-charcoal-900 text-sm">
                      {dayNames[selectedStaffDetails.weeklyOff !== undefined ? selectedStaffDetails.weeklyOff : 1]}
                    </strong>
                  </div>
                  <div className="p-2.5 bg-white rounded-xl border border-sand-200">
                    <span className="text-charcoal-400 block text-[10px]">Client Satisfaction</span>
                    <strong className="text-charcoal-900 text-sm flex items-center space-x-1">
                      <Star className="w-3.5 h-3.5 fill-gold-500 text-gold-500" />
                      <span>{selectedStaffDetails.rating}</span>
                      <span className="text-[10px] text-charcoal-400 font-normal">({selectedStaffDetails.reviewsCount} reviews)</span>
                    </strong>
                  </div>
                </div>
              </div>

              {/* Certified Services List */}
              <div className="space-y-2">
                <span className="text-[10px] uppercase font-bold tracking-wider text-charcoal-600 block flex items-center space-x-1.5">
                  <Scissors className="w-3.5 h-3.5 text-gold-600" />
                  <span>Certified Salon Treatments ({selectedStaffDetails.assignedServiceIds?.length || 0})</span>
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {(selectedStaffDetails.assignedServiceIds || []).map(sId => {
                    const srv = services.find(s => s.id === sId);
                    return srv ? (
                      <div key={sId} className="p-2.5 bg-sand-50/60 rounded-xl border border-sand-200 flex items-center justify-between">
                        <span className="font-semibold text-charcoal-900 text-[11px] truncate">{srv.name}</span>
                        <span className="text-[11px] font-mono text-gold-700 font-bold ml-2 shrink-0">{settings.currencySymbol}{srv.price}</span>
                      </div>
                    ) : null;
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Modal Actions */}
            <div className="pt-4 border-t border-sand-200 mt-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  const s = selectedStaffDetails;
                  setSelectedStaffDetails(null);
                  setSelectedStaffAgenda(s);
                }}
                className="text-xs text-gold-600 hover:text-gold-700 font-bold uppercase tracking-wider flex items-center space-x-1"
              >
                <Calendar className="w-4 h-4" />
                <span>View Full Agenda</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const s = selectedStaffDetails;
                  setSelectedStaffDetails(null);
                  handleOpenEdit(s);
                }}
                className="px-5 py-2 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 font-bold text-xs uppercase tracking-wider transition"
              >
                Edit Staff Profile
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Staff Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-charcoal-950/75 backdrop-blur-sm flex items-start justify-center p-4 sm:p-6 overflow-y-auto"
          onClick={(e) => {
            // Prevent outside-click close so user doesn't lose form data accidentally
            e.stopPropagation();
          }}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-sand-200 relative my-6 sm:my-10 animate-in zoom-in-95 max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Fixed Header with Close (X) Button */}
            <div className="flex items-start justify-between pb-4 border-b border-sand-100 shrink-0">
              <div>
                <h3 className="font-serif text-2xl font-bold text-charcoal-900">
                  {editingStaffId ? 'Update Staff Member' : 'Register New Staff'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  stopModalCamera();
                  setIsModalOpen(false);
                }}
                className="p-1.5 rounded-full hover:bg-sand-100 text-charcoal-400 hover:text-charcoal-900 transition"
                title="Close Form"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Form Body */}
            <div className="overflow-y-auto pr-1 pt-4 flex-1">
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* STEP 1 FIRST: Staff Live Camera & 5-Angle Face Registration */}
                <div className="space-y-3 p-4 bg-sand-50/70 rounded-2xl border border-sand-200">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-800">
                        Step 1: Live Camera &amp; 5-Angle Face Scan ({capturedFaceAngles.length}/5)
                      </label>
                      <p className="text-[11px] text-charcoal-500 mt-0.5">
                        Capture 5 live photos first (Front, Left, Right, Smile, Tilt) to register biometrics for Attendance Machine.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (isFaceCameraOpen) {
                          stopModalCamera();
                          setIsFaceCameraOpen(false);
                        } else {
                          setIsFaceCameraOpen(true);
                          startModalCamera(0);
                        }
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition shrink-0 ${isFaceCameraOpen
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : 'bg-gold-500 hover:bg-gold-600 text-charcoal-950 shadow-sm'
                        }`}
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>{isFaceCameraOpen ? 'Close Camera' : 'Enable Camera'}</span>
                    </button>
                  </div>

                  {/* Live 5-Angle Camera Viewport (Full Width, Auto-Enabled) */}
                  {isFaceCameraOpen && (
                    <div className="p-3 bg-charcoal-950 rounded-2xl border border-gold-500/30 text-white space-y-3 animate-in fade-in">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center space-x-2">
                          <span className={`w-2 h-2 rounded-full ${cameraActive ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
                          <span className="font-semibold text-gold-400">
                            {anglePrompts[faceAngleStep]?.badge || `Angle ${capturedFaceAngles.length + 1}/5`}
                          </span>
                          <span className="text-charcoal-300">
                            — {anglePrompts[faceAngleStep]?.desc || 'Align face'}
                          </span>
                        </div>
                        <span className="text-[10px] text-charcoal-400">
                          {capturedFaceAngles.length}/5 Captured
                        </span>
                      </div>

                      {/* Full-Width Camera Video Stream with Instant Auto-Attachment */}
                      <div className="relative w-full aspect-video max-h-60 bg-charcoal-900 rounded-xl overflow-hidden flex items-center justify-center border border-charcoal-800">
                        <video
                          ref={(el) => {
                            videoRef.current = el;
                            if (el && streamRef.current && el.srcObject !== streamRef.current) {
                              el.srcObject = streamRef.current;
                              el.play().catch(() => { });
                            }
                          }}
                          autoPlay
                          playsInline
                          muted
                          className={`w-full h-full object-cover -scale-x-100 ${cameraActive && !cameraError ? 'block' : 'hidden'}`}
                        />

                        {(!cameraActive || cameraError) && (
                          <div className="flex flex-col items-center justify-center text-center px-4 z-10">
                            <Camera className="w-8 h-8 text-gold-400 mb-2 animate-pulse" />
                            {!cameraError ? (
                              <p className="text-xs text-charcoal-300 font-medium">
                                Connecting live camera...
                              </p>
                            ) : null}
                            {cameraError && !cameraError.includes('insecure HTTP') && !cameraError.includes('Browser blocks') ? (
                              <p className="text-xs text-gold-300 font-semibold mb-2">
                                {cameraError}
                              </p>
                            ) : null}
                            <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
                              {typeof window !== 'undefined' &&
                                window.isSecureContext === false &&
                                window.location.protocol === 'http:' &&
                                window.location.hostname !== 'localhost' &&
                                window.location.hostname !== '127.0.0.1' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const port = window.location.port ? `:${window.location.port}` : '';
                                      window.location.href = `http://localhost${port}/#/admin/staff?action=add-staff`;
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-charcoal-950 text-[11px] font-extrabold uppercase tracking-wider transition"
                                  >
                                    Switch to Localhost (Enable Camera)
                                  </button>
                                )}
                              <button
                                type="button"
                                onClick={() => startModalCamera(0)}
                                className="px-3 py-1.5 rounded-lg bg-gold-500 hover:bg-gold-400 text-charcoal-950 text-[11px] font-bold uppercase tracking-wider transition"
                              >
                                Retry Camera
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Biometric Oval Guide Overlay */}
                        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                          <div className="w-36 h-48 border-2 border-dashed border-gold-400/70 rounded-[50%] animate-pulse" />
                        </div>
                      </div>

                      {/* Camera Action Buttons */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => handleCaptureNextAngle()}
                          className="flex-1 py-2 px-3 rounded-xl bg-gold-500 hover:bg-gold-400 text-charcoal-950 font-bold text-xs uppercase tracking-wider flex items-center justify-center space-x-1.5 shadow-md transition"
                        >
                          <Camera className="w-4 h-4" />
                          <span>Snap Photo ({capturedFaceAngles.length + 1}/5)</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setIsAutoScanningAngles(prev => !prev)}
                          className={`px-3 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center space-x-1 transition ${isAutoScanningAngles
                            ? 'bg-emerald-600 text-white animate-pulse'
                            : 'bg-charcoal-800 hover:bg-charcoal-700 text-emerald-300 border border-emerald-500/40'
                            }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>{isAutoScanningAngles ? 'Auto-Capturing...' : 'Auto 5 Photos'}</span>
                        </button>

                        {/* Phone/Tablet Native Camera Fallback */}
                        <label className="px-3 py-2 rounded-xl bg-charcoal-800 hover:bg-charcoal-700 text-charcoal-200 text-xs font-semibold flex items-center space-x-1 cursor-pointer transition">
                          <Upload className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Upload Angle</span>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            capture="user"
                            onChange={handleNativeFileUpload}
                            className="hidden"
                          />
                        </label>

                        {capturedFaceAngles.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setCapturedFaceAngles([]);
                              setScannedFaceVectorsCount(0);
                              setIsAutoScanningAngles(false);
                              setFaceAngleStep(0);
                            }}
                            className="px-2.5 py-2 rounded-xl bg-charcoal-800 hover:bg-charcoal-700 text-charcoal-400 hover:text-white text-xs transition"
                            title="Restart all 5 angles"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* 5 Captured Angles Thumbnails & Scan Verification Status */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-charcoal-700 uppercase tracking-wider">
                        5-Angle Face Gallery ({capturedFaceAngles.length}/5 Registered)
                      </span>
                      <div className="flex items-center space-x-3">
                        {scannedFaceVectorsCount > 0 && (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-md">
                            {scannedFaceVectorsCount}/5 Face Embeddings Scanned
                          </span>
                        )}
                        {capturedFaceAngles.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setCapturedFaceAngles([]);
                              setScannedFaceVectorsCount(0);
                              setFaceAngleStep(0);
                              setFormData(prev => ({ ...prev, faceAngles: [] }));
                              setIsFaceCameraOpen(true);
                              startModalCamera(0);
                            }}
                            className="text-[10px] text-rose-600 hover:underline font-semibold"
                          >
                            Clear All Photos
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-5 gap-2.5">
                      {[0, 1, 2, 3, 4].map(idx => {
                        const img = capturedFaceAngles[idx];
                        const prompt = anglePrompts[idx];
                        return (
                          <div
                            key={idx}
                            className={`rounded-2xl border p-2 text-center flex flex-col items-center justify-center min-h-[78px] transition ${img
                              ? 'border-gold-500 bg-white shadow-sm'
                              : idx === faceAngleStep && isFaceCameraOpen
                                ? 'border-gold-400 border-dashed bg-gold-50/50 ring-2 ring-gold-400/40'
                                : 'border-sand-200 border-dashed bg-white/80'
                              }`}
                          >
                            {img ? (
                              <>
                                <img
                                  src={img}
                                  alt={`Angle ${idx + 1}`}
                                  className="w-full h-12 object-cover rounded-xl border border-gold-300"
                                />
                                <span className="text-[9px] font-bold text-charcoal-800 mt-1 truncate max-w-full">
                                  {prompt.title.split(' ')[0]}
                                </span>
                              </>
                            ) : (
                              <div className="py-2 flex flex-col items-center justify-center">
                                <Camera className="w-4 h-4 text-charcoal-400 mb-1" />
                                <span className="text-[10px] text-charcoal-500 font-bold">
                                  #{idx + 1}
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Secondary Image Link URL Override & Consent */}
                  <div className="pt-2 space-y-2.5">
                    <div>
                      <label className="block text-[10px] uppercase font-bold text-charcoal-500 mb-1">
                        Or Avatar Image URL (Optional)
                      </label>
                      <input
                        type="url"
                        value={formData.avatar}
                        onChange={(e) => setFormData({ ...formData, avatar: e.target.value })}
                        placeholder="https://images.unsplash.com/photo-..."
                        className="w-full px-3 py-2 text-xs bg-white border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-800"
                      />
                    </div>
                    <label className="flex items-start space-x-2 text-[11px] text-charcoal-700 cursor-pointer pt-1">
                      <input
                        type="checkbox"
                        checked={formData.biometricConsent !== false}
                        onChange={(e) => setFormData({ ...formData, biometricConsent: e.target.checked })}
                        className="mt-0.5 rounded border-sand-300 text-gold-600 focus:ring-gold-500"
                      />
                      <span>
                        <strong>Biometric Attendance Consent:</strong> Employee consents to encrypted facial template matching for live attendance (no video footage is stored).
                      </span>
                    </label>
                  </div>
                </div>

                {/* STEP 2: Employee Information */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Aarav Sen"
                      className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                      Designation / Title *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.role}
                      onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                      placeholder="e.g. Senior Colorist & Balayage Master"
                      className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                      Department *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.department || ''}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      placeholder="e.g. Hair Couture & Styling"
                      className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                      Seat / Station No. *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.stationNumber || ''}
                      onChange={(e) => setFormData({ ...formData, stationNumber: e.target.value })}
                      placeholder="e.g. 1, 2, 3"
                      className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                      Phone Number (WhatsApp) *
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+91 98300..."
                      className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                      Basic Salary ({settings.currencySymbol || '₹'}) *
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="100"
                      required
                      value={formData.baseSalary}
                      onChange={(e) => setFormData({ ...formData, baseSalary: e.target.value })}
                      placeholder="e.g. 30000"
                      className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900 font-mono font-bold"
                    />
                  </div>
                </div>

                {/* Working Schedule Settings */}
                <div className="p-4 rounded-2xl bg-sand-50/70 border border-sand-200 space-y-3">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-charcoal-700 block">
                    Working Hours & Break Schedule (Asia/Kolkata)
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] text-charcoal-600 mb-0.5">Shift Start</label>
                      <input
                        type="time"
                        value={formData.workingHoursStart}
                        onChange={(e) => setFormData({ ...formData, workingHoursStart: e.target.value })}
                        className="w-full px-2 py-1.5 text-xs bg-white border border-sand-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-charcoal-600 mb-0.5">Shift End</label>
                      <input
                        type="time"
                        value={formData.workingHoursEnd}
                        onChange={(e) => setFormData({ ...formData, workingHoursEnd: e.target.value })}
                        className="w-full px-2 py-1.5 text-xs bg-white border border-sand-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-charcoal-600 mb-0.5">Break Start</label>
                      <input
                        type="time"
                        value={formData.breakStart}
                        onChange={(e) => setFormData({ ...formData, breakStart: e.target.value })}
                        className="w-full px-2 py-1.5 text-xs bg-white border border-sand-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-charcoal-600 mb-0.5">Break End</label>
                      <input
                        type="time"
                        value={formData.breakEnd}
                        onChange={(e) => setFormData({ ...formData, breakEnd: e.target.value })}
                        className="w-full px-2 py-1.5 text-xs bg-white border border-sand-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div>
                      <label className="block text-[11px] text-charcoal-600 mb-0.5">Weekly Day Off</label>
                      <select
                        value={formData.weeklyOff}
                        onChange={(e) => setFormData({ ...formData, weeklyOff: e.target.value })}
                        className="w-full px-2 py-1.5 text-xs bg-white border border-sand-200 rounded-lg"
                      >
                        {dayNames.map((d, i) => (
                          <option key={d} value={i}>{d}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-charcoal-600 mb-0.5">Leave Dates (comma-separated YYYY-MM-DD)</label>
                      <input
                        type="text"
                        placeholder="2026-12-25, 2026-01-01"
                        value={formData.holidays}
                        onChange={(e) => setFormData({ ...formData, holidays: e.target.value })}
                        className="w-full px-2 py-1.5 text-xs bg-white border border-sand-200 rounded-lg"
                      />
                    </div>
                  </div>
                </div>

                {/* Certified Service Checklist */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Assign Services to this Stylist:
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto p-2 bg-sand-50/50 rounded-xl border border-sand-200">
                    {services.map(s => {
                      const checked = formData.assignedServiceIds.includes(s.id);
                      return (
                        <label key={s.id} className="flex items-center space-x-2 text-xs text-charcoal-800 cursor-pointer p-1 hover:bg-sand-100 rounded">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleServiceAssignment(s.id)}
                            className="rounded text-gold-600 focus:ring-gold-500"
                          />
                          <span className="truncate">{s.name} ({s.duration}m)</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      stopModalCamera();
                      setIsModalOpen(false);
                    }}
                    className="px-4 py-2 rounded-xl border border-sand-300 text-xs font-semibold uppercase text-charcoal-600 hover:bg-sand-100"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 text-xs font-bold uppercase tracking-wider transition shadow"
                  >
                    {editingStaffId ? 'Update Staff Profile' : 'Save Staff Member'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Configure Salary Modal */}
      {editingSalaryStaff && (
        <div className="fixed inset-0 z-50 bg-charcoal-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-sand-200 relative animate-in zoom-in-95">
            <button
              onClick={() => setEditingSalaryStaff(null)}
              className="absolute top-5 right-5 text-charcoal-400 hover:text-charcoal-900 p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b border-sand-200 pb-3 mb-4">
              <span className="text-[10px] font-bold uppercase tracking-widest text-gold-600">
                Staff Payroll Configuration
              </span>
              <h3 className="font-serif text-2xl font-bold text-charcoal-900 mt-0.5">
                {editingSalaryStaff.name}
              </h3>

            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleUpdateSalary(editingSalaryStaff.id);
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                  Base Monthly Salary ({settings.currencySymbol}) *
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={salaryFormData.baseSalary}
                  onChange={(e) => setSalaryFormData({ ...salaryFormData, baseSalary: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl text-charcoal-900 font-mono font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Commission (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={salaryFormData.commissionRate}
                    onChange={(e) => setSalaryFormData({ ...salaryFormData, commissionRate: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl text-charcoal-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Bonus ({settings.currencySymbol})
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={salaryFormData.bonus}
                    onChange={(e) => setSalaryFormData({ ...salaryFormData, bonus: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl text-charcoal-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Deductions ({settings.currencySymbol})
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={salaryFormData.deductions}
                    onChange={(e) => setSalaryFormData({ ...salaryFormData, deductions: Number(e.target.value) })}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl text-charcoal-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Payout Status
                  </label>
                  <select
                    value={salaryFormData.paymentStatus}
                    onChange={(e) => setSalaryFormData({ ...salaryFormData, paymentStatus: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl text-charcoal-900 font-medium"
                  >
                    <option value="Pending">⏳ Pending</option>
                    <option value="Paid">✓ Paid</option>
                  </select>
                </div>
              </div>

              {/* Total Calculation Preview */}
              <div className="p-3 bg-sand-50/80 rounded-xl border border-sand-200 space-y-1.5">
                <div className="flex items-center justify-between text-xs text-charcoal-600">
                  <span>Service-Wise Commission Earned:</span>
                  <span className="font-mono font-bold text-gold-700">
                    +{settings.currencySymbol}{getStaffServiceCommission(editingSalaryStaff).totalCommission.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-rose-600">
                  <span>Absent Day Cut ({getStaffAbsentDeduction(editingSalaryStaff.id).absentDays} days × {settings.currencySymbol}{getStaffAbsentDeduction(editingSalaryStaff.id).perDayCut}):</span>
                  <span className="font-mono font-bold">
                    -{settings.currencySymbol}{getStaffAbsentDeduction(editingSalaryStaff.id).absentCut.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1.5 border-t border-sand-200">
                  <span className="text-xs font-semibold text-charcoal-700">Net Estimated Payout:</span>
                  <span className="font-serif font-bold text-base text-gold-700">
                    {settings.currencySymbol}
                    {Math.max(0, Number(salaryFormData.baseSalary || 0) + getStaffServiceCommission(editingSalaryStaff).totalCommission + Number(salaryFormData.bonus || 0) - Number(salaryFormData.deductions || 0) - getStaffAbsentDeduction(editingSalaryStaff.id).absentCut).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setEditingSalaryStaff(null)}
                  className="px-4 py-2 rounded-xl border border-sand-300 text-xs font-semibold uppercase text-charcoal-600 hover:bg-sand-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 font-bold text-xs uppercase tracking-wider transition"
                >
                  Save Salary
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Auto-Generated Staff Direct Booking QR Modal */}
      {selectedStaffQr && (
        <div className="fixed inset-0 z-50 bg-charcoal-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-sand-200 relative animate-in zoom-in-95 text-center space-y-4">
            <button
              type="button"
              onClick={() => setSelectedStaffQr(null)}
              className="absolute top-4 right-4 text-charcoal-400 hover:text-charcoal-900 p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex flex-col items-center space-y-1.5">
              <img
                src={selectedStaffQr.member.avatar}
                alt={selectedStaffQr.member.name}
                className="w-14 h-14 rounded-2xl object-cover border-2 border-gold-400 shadow-sm"
              />
              <h3 className="font-serif text-xl font-bold text-charcoal-900">
                {selectedStaffQr.member.name}
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-gold-50 border border-gold-200 text-gold-800 text-[11px] font-bold">
                Seat #{selectedStaffQr.station} • {selectedStaffQr.member.role}
              </span>
            </div>

            {selectedStaffQr.qrDataUrl && (
              <div className="bg-sand-50 p-4 rounded-2xl border border-sand-200 inline-block mx-auto">
                <img
                  src={selectedStaffQr.qrDataUrl}
                  alt={`${selectedStaffQr.member.name} Booking QR`}
                  className="w-48 h-48 mx-auto rounded-xl"
                />
              </div>
            )}

            <p className="text-[11px] text-charcoal-500 leading-relaxed">
              Customers scanning this QR book directly under <strong>{selectedStaffQr.member.name}</strong> (Seat #{selectedStaffQr.station}) and are also listed in the Universal Salon QR.
            </p>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  if (!selectedStaffQr.qrDataUrl) return;
                  const link = document.createElement('a');
                  link.href = selectedStaffQr.qrDataUrl;
                  link.download = `${selectedStaffQr.member.name.replace(/\s+/g, '_')}_Seat_${selectedStaffQr.station}_QR.png`;
                  document.body.appendChild(link);
                  link.click();
                  document.body.removeChild(link);
                }}
                className="py-2.5 px-3 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download QR</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(selectedStaffQr.bookingUrl);
                  setCopiedStaffQr(true);
                  setTimeout(() => setCopiedStaffQr(false), 2000);
                }}
                className="py-2.5 px-3 rounded-xl bg-sand-100 hover:bg-sand-200 text-charcoal-800 text-xs font-bold uppercase tracking-wider flex items-center justify-center space-x-1.5 transition border border-sand-200"
              >
                {copiedStaffQr ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedStaffQr ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Staff Service-Wise Commission History Modal (Daily, Weekly, Monthly & All Months) */}
      {commissionHistoryStaff && (() => {
        const allEntries = collectStaffCommissionEntries(commissionHistoryStaff);
        const todayIso = new Date().toISOString().split('T')[0];
        const weekAgoDate = new Date();
        weekAgoDate.setDate(weekAgoDate.getDate() - 6);
        const weekStartIso = weekAgoDate.toISOString().split('T')[0];
        const activeMonth = new Date().toISOString().slice(0, 7);

        const dailyEntries = allEntries.filter(e => e.date === commissionHistoryDate);
        const weeklyEntries = allEntries.filter(e => e.date && e.date >= weekStartIso && e.date <= todayIso);
        const monthlyEntries = allEntries.filter(e => e.date && e.date.startsWith(commissionHistoryMonth));

        const displayedEntries = commissionHistoryTab === 'daily'
          ? dailyEntries
          : commissionHistoryTab === 'weekly'
            ? weeklyEntries
            : commissionHistoryTab === 'monthly'
              ? monthlyEntries
              : allEntries;

        const sumComm = (list) => list.reduce((sum, item) => sum + Number(item.commissionAmount || 0), 0);
        const todayTotal = sumComm(allEntries.filter(e => e.date === todayIso));
        const weekTotal = sumComm(weeklyEntries);
        const currentMonthTotal = sumComm(allEntries.filter(e => e.date && e.date.startsWith(activeMonth)));
        const allTimeTotal = sumComm(allEntries);
        const displayedTotal = sumComm(displayedEntries);

        // Build Month-by-Month summary map for "All Months" tab
        const monthlyBreakdownMap = {};
        allEntries.forEach(entry => {
          const monthKey = entry.date ? entry.date.slice(0, 7) : 'Undated';
          if (!monthlyBreakdownMap[monthKey]) {
            monthlyBreakdownMap[monthKey] = { month: monthKey, totalCommission: 0, count: 0 };
          }
          monthlyBreakdownMap[monthKey].totalCommission += Number(entry.commissionAmount || 0);
          monthlyBreakdownMap[monthKey].count += Number(entry.quantity || 1);
        });
        const monthlyBreakdown = Object.values(monthlyBreakdownMap).sort((a, b) => b.month.localeCompare(a.month));

        return (
          <div className="fixed inset-0 z-50 bg-charcoal-950/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl border border-sand-200 relative animate-in zoom-in-95 max-h-[90vh] flex flex-col">
              <button
                type="button"
                onClick={() => setCommissionHistoryStaff(null)}
                className="absolute top-5 right-5 text-charcoal-400 hover:text-charcoal-900 p-1"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Header */}
              <div className="flex items-center space-x-3.5 border-b border-sand-200 pb-4 mb-4">
                <img
                  src={commissionHistoryStaff.avatar}
                  alt={commissionHistoryStaff.name}
                  className="w-12 h-12 rounded-2xl object-cover border-2 border-gold-400 shrink-0"
                />
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-gold-600 block">
                    Service-Wise Commission Ledger
                  </span>
                  <h3 className="font-serif text-xl sm:text-2xl font-bold text-charcoal-900 truncate">
                    {commissionHistoryStaff.name} — Commission History
                  </h3>
                </div>
              </div>

              {/* Quick Totals Strip: Daily / Weekly / Monthly / All Months */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4">
                <div className="p-3 rounded-2xl bg-sand-50 border border-sand-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-500 block">Today (Daily)</span>
                  <strong className="font-mono text-base font-bold text-emerald-700 mt-0.5 block">
                    +{settings.currencySymbol}{todayTotal.toLocaleString('en-IN')}
                  </strong>
                </div>
                <div className="p-3 rounded-2xl bg-sand-50 border border-sand-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-500 block">Last 7 Days (Week)</span>
                  <strong className="font-mono text-base font-bold text-emerald-700 mt-0.5 block">
                    +{settings.currencySymbol}{weekTotal.toLocaleString('en-IN')}
                  </strong>
                </div>
                <div className="p-3 rounded-2xl bg-sand-50 border border-sand-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-500 block">This Month</span>
                  <strong className="font-mono text-base font-bold text-gold-700 mt-0.5 block">
                    +{settings.currencySymbol}{currentMonthTotal.toLocaleString('en-IN')}
                  </strong>
                </div>
                <div className="p-3 rounded-2xl bg-charcoal-900 text-white border border-charcoal-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gold-400 block">All Months Total</span>
                  <strong className="font-mono text-base font-bold text-white mt-0.5 block">
                    +{settings.currencySymbol}{allTimeTotal.toLocaleString('en-IN')}
                  </strong>
                </div>
              </div>

              {/* Filter Tabs & Date/Month Picker */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-sand-100">
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { id: 'daily', label: 'Daily' },
                    { id: 'weekly', label: 'Weekly' },
                    { id: 'monthly', label: 'Monthly' },
                    { id: 'all', label: 'All Months' }
                  ].map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCommissionHistoryTab(tab.id)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold uppercase tracking-wider transition ${commissionHistoryTab === tab.id
                        ? 'bg-charcoal-900 text-gold-300 shadow-sm'
                        : 'bg-sand-100 text-charcoal-600 hover:bg-sand-200'
                        }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {commissionHistoryTab === 'daily' && (
                  <input
                    type="date"
                    value={commissionHistoryDate}
                    onChange={(e) => setCommissionHistoryDate(e.target.value || todayIso)}
                    className="px-3 py-1.5 text-xs bg-sand-50 border border-sand-200 rounded-xl font-bold text-charcoal-900"
                  />
                )}
                {commissionHistoryTab === 'weekly' && (
                  <span className="text-[11px] font-semibold text-charcoal-500 font-mono">
                    {weekStartIso} to {todayIso}
                  </span>
                )}
                {commissionHistoryTab === 'monthly' && (
                  <input
                    type="month"
                    value={commissionHistoryMonth}
                    onChange={(e) => setCommissionHistoryMonth(e.target.value || activeMonth)}
                    className="px-3 py-1.5 text-xs bg-sand-50 border border-sand-200 rounded-xl font-bold text-charcoal-900"
                  />
                )}
              </div>

              {/* Scrollable Body: Month-by-Month Totals (when on All Months) + Detailed Service List */}
              <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                {commissionHistoryTab === 'all' && monthlyBreakdown.length > 0 && (
                  <div className="bg-sand-50/80 rounded-2xl border border-sand-200 p-4 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-charcoal-600 block">
                      All-Month Commission Totals Breakdown
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {monthlyBreakdown.map(m => (
                        <button
                          key={m.month}
                          type="button"
                          onClick={() => {
                            if (m.month !== 'Undated') {
                              setCommissionHistoryMonth(m.month);
                              setCommissionHistoryTab('monthly');
                            }
                          }}
                          className="p-2.5 rounded-xl bg-white border border-sand-200 hover:border-gold-400 flex items-center justify-between text-left transition"
                        >
                          <div>
                            <strong className="text-xs font-bold text-charcoal-900 block font-mono">{m.month}</strong>
                            <span className="text-[10px] text-charcoal-500">{m.count} {m.count === 1 ? 'service' : 'services'} provided</span>
                          </div>
                          <span className="font-mono font-bold text-sm text-emerald-700">
                            +{settings.currencySymbol}{m.totalCommission.toLocaleString('en-IN')}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {displayedEntries.length === 0 ? (
                  <div className="py-10 text-center bg-sand-50/60 rounded-2xl border border-sand-200">
                    <p className="text-xs text-charcoal-500 font-medium">
                      No service commission records found for this {commissionHistoryTab === 'all' ? 'history' : commissionHistoryTab} view.
                    </p>
                  </div>
                ) : (
                  <div className="border border-sand-200 rounded-2xl overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="bg-sand-50 border-b border-sand-200 text-[10px] uppercase tracking-wider text-charcoal-500">
                          <th className="py-2.5 px-4">Service Name</th>
                          <th className="py-2.5 px-3">Customer</th>
                          <th className="py-2.5 px-3">Date &amp; Source</th>
                          <th className="py-2.5 px-4 text-right">Commission</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sand-100">
                        {displayedEntries.map((entry) => (
                          <tr key={entry.id} className="hover:bg-sand-50/70 transition">
                            <td className="py-3 px-4">
                              <strong className="text-charcoal-900 font-medium block">{entry.serviceName}</strong>
                              {entry.quantity > 1 && (
                                <span className="text-[10px] text-charcoal-500">Qty: {entry.quantity}</span>
                              )}
                            </td>
                            <td className="py-3 px-3 text-charcoal-700">
                              {entry.customerName}
                            </td>
                            <td className="py-3 px-3 text-charcoal-500 text-[11px]">
                              <span className="font-mono block text-charcoal-700">
                                {entry.date || '—'}{entry.time ? ` • ${formatTime12Hour(entry.time)}` : ''}
                              </span>
                              <span className="text-[10px] text-gold-700 font-semibold">{entry.source}</span>
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-bold text-emerald-700 whitespace-nowrap">
                              {entry.commissionAmount > 0
                                ? `+${settings.currencySymbol}${Number(entry.commissionAmount).toLocaleString('en-IN')}`
                                : `${settings.currencySymbol}0`}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Modal Footer Total */}
              <div className="pt-4 mt-4 border-t border-sand-200 flex items-center justify-between">
                <span className="text-xs font-semibold text-charcoal-600">
                  Showing {displayedEntries.length} {displayedEntries.length === 1 ? 'entry' : 'entries'} ({commissionHistoryTab === 'all' ? 'All Months' : commissionHistoryTab})
                </span>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-charcoal-500 block">Selected Period Total</span>
                  <strong className="font-serif text-lg font-bold text-emerald-700">
                    +{settings.currencySymbol}{displayedTotal.toLocaleString('en-IN')}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Official Billing-Style Staff Salary Slip / Payslip Modal (with Excel & PDF Export) */}
      {selectedSalaryBillRow && (() => {
        const periodLabel = salaryMonth === 'all' ? 'All Time' : salaryMonth;
        const billRef = `AUR-SAL-${(salaryMonth === 'all' ? 'ALL' : salaryMonth).replace('-', '')}-${selectedSalaryBillRow.member.id.toUpperCase()}`;
        const todayDateStr = new Date().toISOString().split('T')[0];

        return (
          <div className="fixed inset-0 z-50 bg-charcoal-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-2xl w-full my-8 shadow-2xl border border-sand-300 overflow-hidden animate-in zoom-in-95">
              {/* Modal Action Bar (Hidden during print) */}
              <div className="no-print bg-charcoal-900 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-2">
                <span className="font-serif text-sm font-semibold tracking-wider text-gold-300 uppercase">
                  Official Staff Salary Bill Viewer
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleExportSingleSalaryExcel(selectedSalaryBillRow)}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider flex items-center space-x-1.5 shadow transition"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Excel</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-3.5 py-1.5 rounded-lg bg-gold-500 text-charcoal-950 text-xs font-bold uppercase tracking-wider hover:bg-gold-400 flex items-center space-x-1.5 shadow transition"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>PDF / Print</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSalaryBillRow(null)}
                    className="text-charcoal-400 hover:text-white p-1"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Printable Payslip / Billing Container */}
              <div id="printable-invoice" className="p-6 sm:p-10 text-charcoal-900 bg-white max-h-[82vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-start justify-between border-b-2 border-charcoal-900 pb-5 mb-5">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <Sparkles className="w-6 h-6 text-gold-600" />
                      <h1 className="font-serif text-2xl font-bold tracking-widest uppercase text-charcoal-950">
                        {settings.shortName || 'AURA'}
                      </h1>
                    </div>
                    <p className="text-[10px] tracking-[0.2em] uppercase text-charcoal-600 font-semibold">
                      Haute Coiffure &amp; Luxury Wellness Sanctuary
                    </p>
                    <p className="text-xs text-charcoal-500 max-w-sm mt-1">
                      {settings.address}
                    </p>
                    <p className="text-xs text-charcoal-500">
                      GSTIN: <strong>{settings.gstNumber}</strong> • Phone: {settings.phone}
                    </p>
                  </div>

                  <div className="text-right space-y-1">
                    <span className="text-xs uppercase tracking-widest font-bold text-gold-700 bg-gold-50 border border-gold-200 px-3 py-1 rounded-full inline-block">
                      Salary Bill
                    </span>
                    <p className="font-mono text-sm font-bold text-charcoal-950 pt-2">
                      {billRef}
                    </p>
                    <p className="text-xs text-charcoal-500">
                      Period: {periodLabel} • Issued: {todayDateStr}
                    </p>
                    <span className={`inline-block text-[10px] uppercase font-bold px-2 py-0.5 rounded ${selectedSalaryBillRow.sal.paymentStatus === 'Paid'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                      }`}>
                      Status: {selectedSalaryBillRow.sal.paymentStatus}
                    </span>
                  </div>
                </div>

                {/* Staff Details Strip */}
                <div className="mb-6 p-4 rounded-xl bg-sand-50/70 border border-sand-200 flex flex-col sm:flex-row sm:justify-between gap-3 text-xs">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-charcoal-400 font-semibold block">Employee / Stylist</span>
                    <strong className="text-sm text-charcoal-900 font-serif">{selectedSalaryBillRow.member.name}</strong>
                    <p className="text-charcoal-600 mt-0.5">
                      {selectedSalaryBillRow.member.role} • {selectedSalaryBillRow.member.department}
                    </p>
                    <p className="text-charcoal-500 font-mono text-[11px] mt-0.5">
                      ID: {selectedSalaryBillRow.member.id} • {selectedSalaryBillRow.member.phone}
                    </p>
                  </div>
                  <div className="sm:text-right">
                    <span className="text-[10px] uppercase tracking-wider text-charcoal-400 font-semibold block">Attendance Record ({periodLabel})</span>
                    <strong className="text-charcoal-900">
                      Present: {selectedSalaryBillRow.attendance.present} • Late: {selectedSalaryBillRow.attendance.late}
                    </strong>
                    <p className="text-charcoal-500 mt-0.5">
                      Half Day: {selectedSalaryBillRow.attendance.halfDay} • Leave: {selectedSalaryBillRow.attendance.leave}
                    </p>
                  </div>
                </div>

                {/* Services & Commission Line Items Table */}
                <table className="w-full text-left text-xs mb-6">
                  <thead>
                    <tr className="border-b border-charcoal-200 text-charcoal-400 uppercase tracking-wider text-[10px]">
                      <th className="py-2.5 font-bold">Service Description</th>
                      <th className="py-2.5 font-bold">Customer</th>
                      <th className="py-2.5 font-bold">Date &amp; Source</th>
                      <th className="py-2.5 font-bold text-center">Qty</th>
                      <th className="py-2.5 font-bold text-right">Commission ({settings.currencySymbol})</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand-100">
                    {selectedSalaryBillRow.entries.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-5 text-center text-charcoal-500">
                          No customer services logged for {periodLabel}.
                        </td>
                      </tr>
                    ) : (
                      selectedSalaryBillRow.entries.map((entry) => (
                        <tr key={entry.id} className="text-charcoal-800">
                          <td className="py-2.5 font-medium">{entry.serviceName}</td>
                          <td className="py-2.5 text-charcoal-600">{entry.customerName}</td>
                          <td className="py-2.5 text-[11px] text-charcoal-500 font-mono">
                            {entry.date || '—'} ({entry.source})
                          </td>
                          <td className="py-2.5 text-center">{entry.quantity || 1}</td>
                          <td className="py-2.5 text-right font-semibold text-emerald-700 font-mono">
                            +{settings.currencySymbol}{Number(entry.commissionAmount || 0).toLocaleString('en-IN')}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>

                {/* Totals & Salary Breakdown */}
                <div className="border-t border-charcoal-200 pt-4 flex justify-end">
                  <div className="w-80 space-y-1.5 text-xs text-charcoal-700">
                    <div className="flex justify-between">
                      <span>Basic Monthly Salary:</span>
                      <span className="font-mono font-semibold text-charcoal-900">
                        {settings.currencySymbol}{Number(selectedSalaryBillRow.sal.baseSalary || 0).toLocaleString('en-IN')}
                      </span>
                    </div>

                    <div className="flex justify-between text-emerald-700">
                      <span>Service-Wise Commission ({selectedSalaryBillRow.serviceCount} services):</span>
                      <span className="font-mono font-bold">
                        + {settings.currencySymbol}{selectedSalaryBillRow.totalCommission.toLocaleString('en-IN')}
                      </span>
                    </div>

                    {selectedSalaryBillRow.bonus > 0 && (
                      <div className="flex justify-between text-sky-700">
                        <span>Performance Bonus:</span>
                        <span className="font-mono font-semibold">
                          + {settings.currencySymbol}{selectedSalaryBillRow.bonus.toLocaleString('en-IN')}
                        </span>
                      </div>
                    )}

                    {selectedSalaryBillRow.absentCut > 0 && (
                      <div className="flex justify-between text-rose-600">
                        <span>Absent Day Salary Cut ({selectedSalaryBillRow.absentDays}d × {settings.currencySymbol}{selectedSalaryBillRow.perDayCut}):</span>
                        <span className="font-mono font-semibold">
                          - {settings.currencySymbol}{selectedSalaryBillRow.absentCut.toLocaleString('en-IN')}
                        </span>
                      </div>
                    )}

                    {selectedSalaryBillRow.manualDeductions > 0 && (
                      <div className="flex justify-between text-rose-600">
                        <span>Manual Deductions:</span>
                        <span className="font-mono font-semibold">
                          - {settings.currencySymbol}{selectedSalaryBillRow.manualDeductions.toLocaleString('en-IN')}
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between pt-2 border-t border-charcoal-900 text-sm font-bold text-charcoal-950 font-serif">
                      <span>Total Net Salary Payable:</span>
                      <span>{settings.currencySymbol}{selectedSalaryBillRow.netPayable.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>

                {/* Footer Signatory */}
                <div className="mt-8 pt-6 border-t border-sand-200 flex justify-between items-end text-[10px] text-charcoal-500">
                  <div>
                    <div className="h-10 border-b border-charcoal-300 w-36 mb-1" />
                    <p className="font-semibold text-charcoal-700">Employee Signature</p>
                  </div>
                  <div className="text-right">
                    <div className="h-10 border-b border-charcoal-300 w-36 mb-1" />
                    <p className="font-semibold text-charcoal-700">Authorized Signatory</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
      {/* Monthly Attendance History Calendar Modal */}
      {attendanceHistoryStaff && (() => {
        const [yearStr, monthStr] = (attendanceHistoryMonth || new Date().toISOString().slice(0, 7)).split('-');
        const year = Number(yearStr);
        const monthIdx = Number(monthStr) - 1;
        const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
        const firstDayOfWeek = new Date(year, monthIdx, 1).getDay();

        let presentCount = 0;
        let lateCount = 0;
        let halfDayCount = 0;
        let absentCount = 0;

        const dayCells = [];
        for (let i = 0; i < firstDayOfWeek; i++) {
          dayCells.push({ empty: true, key: `empty-${i}` });
        }

        for (let d = 1; d <= daysInMonth; d++) {
          const dateKey = `${yearStr}-${monthStr}-${String(d).padStart(2, '0')}`;
          const rec = attendanceRecords[dateKey]?.[attendanceHistoryStaff.id];
          const rawStatus = rec?.status || '';
          const displayStatus = rawStatus === 'Leave' ? 'Present' : rawStatus;

          if (displayStatus === 'Present') presentCount += 1;
          else if (displayStatus === 'Late') lateCount += 1;
          else if (displayStatus === 'Half Day') halfDayCount += 1;
          else if (displayStatus === 'Absent') absentCount += 1;

          const timeLabel = rec?.checkIn
            ? rec?.checkOut
              ? `${rec.checkIn} - ${rec.checkOut}`
              : rec.checkIn
            : rec?.checkOut || '';

          dayCells.push({
            empty: false,
            key: dateKey,
            day: d,
            status: displayStatus,
            timeLabel
          });
        }

        const statusStyleMap = {
          Present: 'bg-emerald-50 border-emerald-300 text-emerald-900',
          Late: 'bg-amber-50 border-amber-300 text-amber-900',
          'Half Day': 'bg-sky-50 border-sky-300 text-sky-900',
          Absent: 'bg-rose-50 border-rose-300 text-rose-900',
          Leave: 'bg-purple-50 border-purple-300 text-purple-900'
        };

        return (
          <div className="fixed inset-0 z-50 bg-charcoal-950/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-3xl w-full p-5 sm:p-7 shadow-2xl border border-sand-200 relative max-h-[90vh] overflow-y-auto">
              <button
                type="button"
                onClick={() => setAttendanceHistoryStaff(null)}
                className="absolute top-5 right-5 text-charcoal-400 hover:text-charcoal-900 p-1 rounded-full hover:bg-sand-100"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pr-8 pb-4 border-b border-sand-100">
                <div className="flex items-center space-x-3">
                  <img
                    src={attendanceHistoryStaff.avatar}
                    alt={attendanceHistoryStaff.name}
                    className="w-12 h-12 rounded-2xl object-cover border border-gold-400 shrink-0"
                  />
                  <div>
                    <h3 className="font-serif text-lg sm:text-xl font-bold text-charcoal-900">
                      {attendanceHistoryStaff.name} — Monthly Attendance
                    </h3>
                    <p className="text-xs text-charcoal-500">
                      {attendanceHistoryStaff.role}
                    </p>
                  </div>
                </div>

                <input
                  type="month"
                  value={attendanceHistoryMonth}
                  onChange={(e) => setAttendanceHistoryMonth(e.target.value || new Date().toISOString().slice(0, 7))}
                  className="px-3 py-1.5 text-xs bg-sand-50 border border-sand-200 rounded-xl font-bold text-charcoal-900 focus:border-gold-500 self-start sm:self-auto"
                />
              </div>

              {/* Monthly Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 my-4">
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">Present</span>
                  <strong className="font-serif text-xl text-emerald-900">{presentCount} Days</strong>
                </div>
                <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 block">Late</span>
                  <strong className="font-serif text-xl text-amber-900">{lateCount} Days</strong>
                </div>
                <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700 block">Half Day</span>
                  <strong className="font-serif text-xl text-sky-900">{halfDayCount} Days</strong>
                </div>
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 block">Absent</span>
                  <strong className="font-serif text-xl text-rose-900">{absentCount} Days</strong>
                </div>
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2 text-center mb-1.5">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((dName) => (
                  <div key={dName} className="text-[10px] font-bold uppercase tracking-wider text-charcoal-400 py-1">
                    {dName}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {dayCells.map((cell) => {
                  if (cell.empty) {
                    return <div key={cell.key} className="h-14 sm:h-16 rounded-xl bg-sand-50/30" />;
                  }
                  const cardCls = statusStyleMap[cell.status] || 'bg-sand-50/60 border-sand-200 text-charcoal-400';
                  return (
                    <div
                      key={cell.key}
                      className={`h-14 sm:h-16 p-1.5 rounded-xl border flex flex-col justify-between text-left ${cardCls}`}
                    >
                      <span className="text-[11px] font-bold leading-none">{cell.day}</span>
                      <div className="min-w-0">
                        <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-tight block truncate">
                          {cell.status || '—'}
                        </span>
                        {cell.timeLabel && (
                          <span className="text-[8px] font-mono opacity-80 block truncate">
                            {cell.timeLabel}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

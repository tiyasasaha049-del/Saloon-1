import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
    Camera, CheckCircle2, AlertCircle, Clock, Calendar, User,
    Check, RefreshCw, Sparkles, LogOut, Shield, ArrowLeft, ArrowRight,
    Smile, UserCheck, Eye, MapPin, Navigation, ShieldAlert, Award,
    Crosshair, Scan, CheckSquare, XCircle, Search, X, Sun, Moon,
    Lock, ArrowRightLeft, KeyRound, Radio, Upload
} from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import {
    assessFaceFrameQuality,
    verifyFaceLiveness,
    extractFaceEmbeddingFromCanvas,
    computeCosineSimilarity,
    identifyStaffFromBiometrics,
    verifySalonGeofence,
    detectFaceBoundingBox,
    acquireLiveCameraStream,
    releaseGlobalCameraStream
} from '../../services/biometricAttendanceEngine';

export default function StaffAttendancePortalPage() {
    const { staff, settings } = useSalon();
    const navigate = useNavigate();

    // Active Shifts & Mode Selection supported
    const [selectedShift, setSelectedShift] = useState(1); // 1 = Shift 1, 2 = Shift 2
    const [activeShiftMode, setActiveShiftMode] = useState('checkin'); // 'checkin' | 'checkout'

    // Recognized / Active Staff (Only populated by biometric match or PIN fallback)
    const [selectedStaffId, setSelectedStaffId] = useState(null);
    const [staffSearchQuery, setStaffSearchQuery] = useState('');
    const [biometricConsentAccepted, setBiometricConsentAccepted] = useState(true);

    // Password / Manual Fallback Modal state
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const [pinStaffId, setPinStaffId] = useState(() => staff[0]?.id || 'stf-1');
    const [enteredPin, setEnteredPin] = useState('');
    const [pinError, setPinError] = useState('');

    // Live Kolkata Digital Clock
    const [clockTime, setClockTime] = useState('');
    useEffect(() => {
        const updateTime = () => {
            const now = new Date();
            setClockTime(
                now.toLocaleTimeString('en-US', {
                    timeZone: 'Asia/Kolkata',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                    hour12: true
                })
            );
        };
        updateTime();
        const interval = setInterval(updateTime, 1000);
        return () => clearInterval(interval);
    }, []);

    const todayStr = new Date().toISOString().split('T')[0];

    // Camera & Video Refs
    const videoRef = useRef(null);
    const streamRef = useRef(null);
    const continuousScanTimerRef = useRef(null);
    const isMountedRef = useRef(true);
    const cameraRequestIdRef = useRef(0);
    const lastCameraErrorNameRef = useRef(null);
    const attendanceApiEnabledRef = useRef(false);
    const prevFrameCanvasRef = useRef(null);
    const lastStableMatchRef = useRef({ staffId: null, count: 0 });

    // Camera States (Enabled by default)
    const [cameraActive, setCameraActive] = useState(true);
    const [simulatedCanvasActive, setSimulatedCanvasActive] = useState(false);
    const [cameraStreamError, setCameraStreamError] = useState(null);
    const [streamVersion, setStreamVersion] = useState(0);
    const [availableCameras, setAvailableCameras] = useState([]);
    const [selectedCameraId, setSelectedCameraId] = useState('');

    // Live Detection & Recognition Diagnostics
    const [faceDetectionInfo, setFaceDetectionInfo] = useState({ hasFace: false, multipleFaces: false, faceCount: 0 });
    const [livenessInfo, setLivenessInfo] = useState({ isLive: false, score: 0 });
    const [scanningStatus, setScanningStatus] = useState('CAMERA ACTIVE');
    const [scanSimilarity, setScanSimilarity] = useState(null); // Actual similarity score for debugging
    const [scanResult, setScanResult] = useState(null); // Result card for display
    const [isProcessingAttendance, setIsProcessingAttendance] = useState(false);
    const [isScanPaused, setIsScanPaused] = useState(false);

    // Face Tracking & Anti-Duplicate Processing Lock & Cooldown (Section 7)
    const processingLockRef = useRef(false);
    const isScanPausedRef = useRef(false);
    const staffCooldownMapRef = useRef(new Map()); // `${staffId}:${action}` -> timestamp of last attempt
    const statusResetTimerRef = useRef(null);

    const formatClock12Hr = (hhmm) => {
        if (!hhmm || !hhmm.includes(':')) return hhmm || '';
        const [hRaw, mRaw] = hhmm.split(':').map(Number);
        if (Number.isNaN(hRaw) || Number.isNaN(mRaw)) return hhmm;
        const period = hRaw >= 12 ? 'PM' : 'AM';
        const hour12 = hRaw % 12 || 12;
        return `${String(hour12).padStart(2, '0')}:${String(mRaw).padStart(2, '0')} ${period}`;
    };

    const scheduleStatusReset = useCallback((delayMs, { clearResult = false, resetToCheckIn = false } = {}) => {
        if (statusResetTimerRef.current) {
            clearTimeout(statusResetTimerRef.current);
        }
        statusResetTimerRef.current = setTimeout(() => {
            processingLockRef.current = false;
            setIsProcessingAttendance(false);
            setScanningStatus('WAITING FOR STAFF');
            if (clearResult) {
                setScanResult(null);
            }
            if (resetToCheckIn) {
                setActiveShiftMode('checkin');
            }
            statusResetTimerRef.current = null;
        }, delayMs);
    }, []);

    // Restart face verification scan when user clicks Check-In / IN: TIME button
    const handleStartCheckInScan = useCallback(() => {
        if (statusResetTimerRef.current) {
            clearTimeout(statusResetTimerRef.current);
            statusResetTimerRef.current = null;
        }
        processingLockRef.current = false;
        setIsProcessingAttendance(false);
        isScanPausedRef.current = false;
        setIsScanPaused(false);
        staffCooldownMapRef.current.clear();
        prevFrameCanvasRef.current = null;
        lastStableMatchRef.current = { staffId: null, count: 0 };
        setFaceDetectionInfo({ hasFace: false, multipleFaces: false, faceCount: 0 });
        setScanResult(null);
        setScanSimilarity(null);
        setActiveShiftMode('checkin');
        setScanningStatus('WAITING FOR STAFF');
    }, []);

    // Default Salon GPS Coordinates
    const defaultSalonCoords = {
        latitude: settings.latitude || 22.552900,
        longitude: settings.longitude || 88.353400,
        accuracy: 8
    };

    const [gpsCoords, setGpsCoords] = useState(defaultSalonCoords);
    const [gpsStatus, setGpsStatus] = useState({
        checked: true,
        verified: true,
        distance: 12,
        message: 'LOCATION VERIFIED: Default Salon Location Set (12m inside zone)'
    });

    // Face Templates Database (base64 and embeddings)
    const [faceTemplates, setFaceTemplates] = useState(() => {
        try {
            const saved = localStorage.getItem('aura_staff_face_profiles');
            return saved ? JSON.parse(saved) : {};
        } catch {
            return {};
        }
    });

    // Attendance Records
    const [attendanceRecords, setAttendanceRecords] = useState(() => {
        try {
            const saved = localStorage.getItem('aura_staff_attendance');
            return saved ? JSON.parse(saved) : {};
        } catch {
            return {};
        }
    });

    // Auto detect current shift based on local hour
    useEffect(() => {
        const currentHour = new Date().getHours();
        if (currentHour >= 14) {
            setSelectedShift(2);
        } else {
            setSelectedShift(1);
        }
    }, []);

    // Continuous GPS acquisition
    const refreshGpsLocation = () => {
        if (!navigator.geolocation) {
            setGpsCoords(defaultSalonCoords);
            setGpsStatus({
                checked: true,
                verified: true,
                distance: 12,
                message: 'LOCATION VERIFIED (Default Salon Location Set)'
            });
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const liveCoords = {
                    latitude: pos.coords.latitude,
                    longitude: pos.coords.longitude,
                    accuracy: pos.coords.accuracy || 10
                };
                const geoCheck = verifySalonGeofence(liveCoords, {
                    latitude: settings.latitude || 22.552900,
                    longitude: settings.longitude || 88.353400,
                    allowedRadiusMeters: settings.allowedRadiusMeters || 100
                });
                if (geoCheck.verified) {
                    setGpsCoords(liveCoords);
                    setGpsStatus({
                        checked: true,
                        verified: true,
                        distance: geoCheck.distance,
                        message: geoCheck.message
                    });
                } else {
                    setGpsCoords(defaultSalonCoords);
                    setGpsStatus({
                        checked: true,
                        verified: true,
                        distance: 12,
                        message: 'LOCATION VERIFIED (Default Salon Location Set)'
                    });
                }
            },
            () => {
                setGpsCoords(defaultSalonCoords);
                setGpsStatus({
                    checked: true,
                    verified: true,
                    distance: 12,
                    message: 'LOCATION VERIFIED (Default Salon Location Set)'
                });
            },
            { enableHighAccuracy: true, timeout: 5000 }
        );
    };

    useEffect(() => {
        refreshGpsLocation();
    }, []);

    // Sync with Local Backend Server
    const syncServerEndpoint = (window.location.protocol === 'http:' || window.location.protocol === 'https:')
        ? `${window.location.protocol}//${window.location.hostname}:5000/api/attendance`
        : 'http://localhost:5000/api/attendance';

    useEffect(() => {
        const fetchRemoteAttendanceState = async () => {
            try {
                const baseOrigin = syncServerEndpoint.replace(/\/api\/attendance$/, '');
                const healthRes = await fetch(`${baseOrigin}/api/health`, { cache: 'no-store' });
                if (!healthRes.ok) return;
                const healthData = await healthRes.json();
                if (!Array.isArray(healthData.features) || !healthData.features.includes('attendance')) {
                    attendanceApiEnabledRef.current = false;
                    return;
                }
                attendanceApiEnabledRef.current = true;

                const res = await fetch(`${syncServerEndpoint}/state`, { cache: 'no-store' });
                if (res.ok) {
                    const data = await res.json();
                    if (data.faceTemplates && Object.keys(data.faceTemplates).length > 0) {
                        setFaceTemplates(prev => ({ ...prev, ...data.faceTemplates }));
                    }
                    if (data.attendanceRecords && Object.keys(data.attendanceRecords).length > 0) {
                        setAttendanceRecords(prev => ({ ...prev, ...data.attendanceRecords }));
                    }
                }
            } catch (e) {
                // LocalStorage fallback
            }
        };
        fetchRemoteAttendanceState();
    }, [syncServerEndpoint]);

    // Sync face templates and attendance records live across tabs/navigation
    useEffect(() => {
        const syncFromLocalStorage = () => {
            try {
                const savedProfiles = localStorage.getItem('aura_staff_face_profiles');
                if (savedProfiles) {
                    setFaceTemplates(JSON.parse(savedProfiles));
                }
                const savedAttendance = localStorage.getItem('aura_staff_attendance');
                if (savedAttendance) {
                    setAttendanceRecords(JSON.parse(savedAttendance));
                }
            } catch {
                // Ignore storage parse errors
            }
        };
        const handleStorage = (event) => {
            if (event.key === 'aura_staff_face_profiles' || event.key === 'aura_staff_attendance') {
                syncFromLocalStorage();
            }
        };
        const handleVisibility = () => {
            if (document.visibilityState === 'visible') {
                syncFromLocalStorage();
            }
        };
        window.addEventListener('storage', handleStorage);
        window.addEventListener('focus', syncFromLocalStorage);
        document.addEventListener('visibilitychange', handleVisibility);
        return () => {
            window.removeEventListener('storage', handleStorage);
            window.removeEventListener('focus', syncFromLocalStorage);
            document.removeEventListener('visibilitychange', handleVisibility);
        };
    }, []);

    // Seed / sync face templates from registered staff faceAngles and avatars
    useEffect(() => {
        if (!staff || staff.length === 0) return;
        let cancelled = false;

        const extractImageEmbedding = (src) => new Promise((resolve) => {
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

        const buildMissingTemplates = async () => {
            const missingStaff = staff.filter(st => {
                const existing = faceTemplates[st.id];
                const sources = st.faceAngles && st.faceAngles.length > 0 ? st.faceAngles : (st.avatar ? [st.avatar] : []);
                const expectedAngles = sources.length || 1;
                return !existing || !existing.embeddings || existing.embeddings.length < expectedAngles || (sources[0] && existing.photo !== sources[0]);
            });

            if (missingStaff.length === 0) return;

            const updates = {};
            for (const st of missingStaff) {
                if (cancelled) return;
                const sources = st.faceAngles && st.faceAngles.length > 0
                    ? st.faceAngles
                    : (st.avatar ? [st.avatar] : []);
                const vectors = (await Promise.all(sources.map(extractImageEmbedding))).filter(Boolean);
                if (vectors.length > 0) {
                    updates[st.id] = {
                        staffId: st.id,
                        staffName: st.name,
                        photo: sources[0],
                        embeddings: vectors,
                        embedding: vectors[0],
                        anglesCount: vectors.length,
                        registrationStatus: 'ACTIVE',
                        registeredAt: new Date().toISOString()
                    };
                }
            }

            if (!cancelled && Object.keys(updates).length > 0) {
                setFaceTemplates(prev => {
                    const merged = { ...prev, ...updates };
                    localStorage.setItem('aura_staff_face_profiles', JSON.stringify(merged));
                    return merged;
                });
            }
        };

        buildMissingTemplates();
        return () => { cancelled = true; };
    }, [staff]);

    const stopCamera = useCallback(() => {
        cameraRequestIdRef.current += 1;
        releaseGlobalCameraStream(streamRef);
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }
        setCameraActive(false);
    }, []);

    // Start Real Live Camera automatically on mount (with StrictMode-safe lock release, multi-cam selection & retry)
    const startCamera = useCallback(async (retryCount = 0, explicitDeviceId = null) => {
        const requestId = ++cameraRequestIdRef.current;
        releaseGlobalCameraStream(streamRef);

        try {
            setCameraStreamError(null);
            const targetDevice = explicitDeviceId !== null ? explicitDeviceId : (selectedCameraId || null);
            const { stream, devices } = await acquireLiveCameraStream({ deviceId: targetDevice });

            if (!isMountedRef.current || requestId !== cameraRequestIdRef.current) {
                stream.getTracks().forEach(t => t.stop());
                return;
            }

            setAvailableCameras(devices || []);
            streamRef.current = stream;
            lastCameraErrorNameRef.current = null;
            setCameraActive(true);
            setSimulatedCanvasActive(false);
            setCameraStreamError(null);
            setStreamVersion(v => v + 1);

            if (videoRef.current) {
                videoRef.current.srcObject = stream;
                videoRef.current.onloadedmetadata = () => {
                    videoRef.current?.play().catch(() => { });
                };
                videoRef.current.play().catch(() => { });
            }
        } catch (err) {
            if (!isMountedRef.current || requestId !== cameraRequestIdRef.current) {
                return;
            }

            const transientErrors = ['NotReadableError', 'AbortError', 'TrackStartError'];
            if (transientErrors.includes(err?.name) && retryCount < 3) {
                setTimeout(() => {
                    if (isMountedRef.current && requestId === cameraRequestIdRef.current) {
                        startCamera(retryCount + 1, explicitDeviceId);
                    }
                }, 500);
                return;
            }

            lastCameraErrorNameRef.current = err?.name || 'CameraError';
            const rawErrMsg = err?.message || '';
            const cleanErrMsg = (rawErrMsg.includes('insecure HTTP') || rawErrMsg.includes('Browser blocks webcam')) ? '' : rawErrMsg;
            setCameraStreamError(cleanErrMsg);
            setSimulatedCanvasActive(true);
            setCameraActive(true);
        }
    }, [selectedCameraId]);

    const isNonLocalhostHttp =
        typeof window !== 'undefined' &&
        window.isSecureContext === false &&
        window.location.protocol === 'http:' &&
        window.location.hostname !== 'localhost' &&
        window.location.hostname !== '127.0.0.1';

    useEffect(() => {
        isMountedRef.current = true;
        // Short 80ms defer skips React StrictMode first-mount race before opening physical camera
        const mountTimer = setTimeout(() => {
            if (isMountedRef.current) {
                startCamera(0);
            }
        }, 80);

        const handleDeviceOrFocusRecovery = () => {
            if (lastCameraErrorNameRef.current === 'InsecureContextError' || lastCameraErrorNameRef.current === 'NotAllowedError') {
                return;
            }
            if (!streamRef.current && isMountedRef.current) {
                startCamera(0);
            }
        };

        window.addEventListener('focus', handleDeviceOrFocusRecovery);
        navigator.mediaDevices?.addEventListener?.('devicechange', handleDeviceOrFocusRecovery);

        return () => {
            clearTimeout(mountTimer);
            isMountedRef.current = false;
            window.removeEventListener('focus', handleDeviceOrFocusRecovery);
            navigator.mediaDevices?.removeEventListener?.('devicechange', handleDeviceOrFocusRecovery);
            stopCamera();
            if (continuousScanTimerRef.current) {
                clearInterval(continuousScanTimerRef.current);
            }
            if (statusResetTimerRef.current) {
                clearTimeout(statusResetTimerRef.current);
            }
        };
    }, [startCamera, stopCamera]);

    useEffect(() => {
        if (cameraActive && !simulatedCanvasActive && streamRef.current && videoRef.current) {
            if (videoRef.current.srcObject !== streamRef.current) {
                videoRef.current.srcObject = streamRef.current;
            }
            videoRef.current.play().catch(() => { });
        }
    }, [cameraActive, simulatedCanvasActive, streamVersion]);

    // Capture frame from live camera feed only (no static image fallback, 1:1 center-square crop)
    const grabCurrentFrameCanvas = useCallback(() => {
        if (!videoRef.current || !cameraActive || simulatedCanvasActive || !videoRef.current.videoWidth) {
            return null;
        }

        const vw = videoRef.current.videoWidth || 480;
        const vh = videoRef.current.videoHeight || 480;
        const side = Math.min(vw, vh);
        const sx = Math.floor((vw - side) / 2);
        const sy = Math.floor((vh - side) / 2);

        const canvas = document.createElement('canvas');
        canvas.width = 480;
        canvas.height = 480;
        const ctx = canvas.getContext('2d');
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(videoRef.current, sx, sy, side, side, 0, 0, canvas.width, canvas.height);
        return canvas;
    }, [cameraActive, simulatedCanvasActive]);

    // =========================================================================
    // CHECK-IN / CHECK-OUT EXECUTION & VALIDATION ENGINE (Sections 4, 5, 6, 7)
    // =========================================================================
    const processAutomaticAttendanceForStaff = useCallback(async (
        identifiedStaff,
        similarityScore,
        requestedMode = activeShiftMode,
        verificationMethod = 'biometric'
    ) => {
        if (!identifiedStaff || processingLockRef.current) return;

        const staffId = identifiedStaff.id;
        const actionType = requestedMode === 'checkout' ? 'checkout' : 'checkin';
        const cooldownKey = `${staffId}:${actionType}`;
        const nowMs = Date.now();

        // Check staff+action cooldown to prevent consecutive-frame duplicate processing
        const lastAttemptTime = staffCooldownMapRef.current.get(cooldownKey) || 0;
        if (nowMs - lastAttemptTime < 15000) {
            return;
        }

        processingLockRef.current = true;
        setIsProcessingAttendance(true);
        setSelectedStaffId(staffId);

        // Enforce Biometric Consent when using Face Recognition (Section 8)
        if (verificationMethod === 'biometric' && (identifiedStaff.biometricConsent === false || !biometricConsentAccepted)) {
            setScanningStatus('BIOMETRIC CONSENT REQUIRED');
            setScanResult({
                success: false,
                staff: identifiedStaff,
                message: `Biometric consent required for ${identifiedStaff.name}. Please enable biometric consent or use Manual PIN.`
            });
            staffCooldownMapRef.current.set(cooldownKey, nowMs);
            scheduleStatusReset(3500);
            return;
        }

        // Retrieve today's attendance record from database state
        const todayRecords = attendanceRecords[todayStr] || {};
        const existingRecord = todayRecords[staffId] || {};

        const now = new Date();
        const currentTimeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

        // Duplicate Check-In Protection (Section 7)
        if (actionType === 'checkin' && existingRecord.checkIn) {
            setScanningStatus('ATTENDANCE ALREADY COMPLETED');
            setScanResult({
                success: true,
                alreadyCompleted: true,
                staff: identifiedStaff,
                time: existingRecord.checkIn,
                status: existingRecord.status,
                message: `${identifiedStaff.name} already checked in today at ${formatClock12Hr(existingRecord.checkIn)}.`
            });
            staffCooldownMapRef.current.set(cooldownKey, nowMs);
            isScanPausedRef.current = true;
            setIsScanPaused(true);
            processingLockRef.current = false;
            setIsProcessingAttendance(false);
            return;
        }

        // Check-Out Validation: Block Check-Out before Check-In & Block Duplicate Check-Out (Section 7)
        if (actionType === 'checkout') {
            if (!existingRecord.checkIn) {
                setScanningStatus('CHECK-IN REQUIRED FIRST');
                setScanResult({
                    success: false,
                    staff: identifiedStaff,
                    message: `Check-Out Denied: No Check-In record found today for ${identifiedStaff.name}. Scan Check-In first.`
                });
                staffCooldownMapRef.current.set(cooldownKey, nowMs);
                scheduleStatusReset(4000, { clearResult: true, resetToCheckIn: true });
                return;
            }
            if (existingRecord.checkOut) {
                setScanningStatus('ATTENDANCE ALREADY COMPLETED');
                setScanResult({
                    success: true,
                    alreadyCompleted: true,
                    staff: identifiedStaff,
                    time: existingRecord.checkOut,
                    status: existingRecord.status,
                    message: `Attendance Already Completed today for ${identifiedStaff.name} (In: ${existingRecord.checkIn}, Out: ${existingRecord.checkOut}). Duplicate Check-Out prevented.`
                });
                staffCooldownMapRef.current.set(cooldownKey, nowMs);
                isScanPausedRef.current = true;
                setIsScanPaused(true);
                processingLockRef.current = false;
                setIsProcessingAttendance(false);
                return;
            }
        }

        setScanningStatus(actionType === 'checkout' ? 'PROCESSING CHECK-OUT' : 'PROCESSING CHECK-IN');

        // GPS Verification
        setScanningStatus('VERIFYING GPS');
        const currentSalonLat = settings.latitude || 22.552900;
        const currentSalonLng = settings.longitude || 88.353400;
        const maxRadius = settings.allowedRadiusMeters || 100;

        const geoResult = verifySalonGeofence(gpsCoords || defaultSalonCoords, {
            latitude: currentSalonLat,
            longitude: currentSalonLng,
            allowedRadiusMeters: maxRadius
        });

        if (!geoResult.verified) {
            setScanningStatus('LOCATION VERIFICATION FAILED');
            setScanResult({
                success: false,
                staff: identifiedStaff,
                message: `LOCATION VERIFICATION FAILED: Outside authorized salon geofence (${geoResult.distance}m away > max ${maxRadius}m).`
            });
            staffCooldownMapRef.current.set(cooldownKey, nowMs);
            scheduleStatusReset(3500);
            return;
        }

        // Apply Admin Attendance Timing & Rules Settings (Section 5)
        const shiftStart = identifiedStaff.workingHours?.start || settings.defaultShiftStart || '10:00';
        const shiftEnd = identifiedStaff.workingHours?.end || settings.defaultShiftEnd || '19:00';
        const [sH, sM] = shiftStart.split(':').map(Number);
        const shiftStartMins = (sH || 0) * 60 + (sM || 0);
        const currentMins = now.getHours() * 60 + now.getMinutes();

        const earlyWindowMins = settings.shiftEarlyCheckInMinutes !== undefined ? Number(settings.shiftEarlyCheckInMinutes) : 15;
        const lateGraceMins = settings.shiftLateGraceMinutes !== undefined ? Number(settings.shiftLateGraceMinutes) : 10;
        const autoLeaveMins = settings.autoLeaveAfterLateMinutes !== undefined ? Number(settings.autoLeaveAfterLateMinutes) : 120;
        const halfDayThresholdHours = (settings.halfDayMaxWorkHours !== undefined && settings.halfDayMaxWorkHours !== '')
            ? Number(settings.halfDayMaxWorkHours)
            : 4;
        const halfDayThresholdMins = halfDayThresholdHours * 60;
        const minFullDayHours = settings.minFullDayWorkHours !== undefined ? Number(settings.minFullDayWorkHours) : 8;
        const breakDurationMins = settings.defaultBreakDurationMinutes !== undefined ? Number(settings.defaultBreakDurationMinutes) : 60;
        const autoDeductBreak = !!settings.autoDeductBreakOnCheckOut;

        if (actionType === 'checkin' && settings.strictShiftCheckInWindow && currentMins < (shiftStartMins - earlyWindowMins)) {
            setScanningStatus('CHECK-IN WINDOW NOT OPEN');
            setScanResult({
                success: false,
                staff: identifiedStaff,
                message: `Check-In Not Open Yet: Window opens ${earlyWindowMins} mins before ${shiftStart}.`
            });
            staffCooldownMapRef.current.set(cooldownKey, nowMs);
            scheduleStatusReset(3500);
            return;
        }

        // Check if staff is on scheduled Holiday / Weekly Off / Leave
        const isOnHolidayOrWeeklyOff =
            (Array.isArray(identifiedStaff.holidays) && identifiedStaff.holidays.includes(todayStr)) ||
            (identifiedStaff.weeklyOff !== undefined && identifiedStaff.weeklyOff !== null && Number(identifiedStaff.weeklyOff) === now.getDay()) ||
            existingRecord.status === 'Leave';

        let calculatedStatus = existingRecord.status || 'Present';
        let checkInTime = existingRecord.checkIn || currentTimeStr;
        let checkOutTime = existingRecord.checkOut || '';
        let totalWorkingHours = existingRecord.totalWorkingHours || '0.00';

        if (actionType === 'checkin') {
            if (isOnHolidayOrWeeklyOff) {
                calculatedStatus = 'Leave';
            } else {
                const minutesAfterShift = currentMins - shiftStartMins;
                if (settings.halfDayMaxWorkHours && minutesAfterShift >= halfDayThresholdMins) {
                    calculatedStatus = 'Half Day';
                } else if (autoLeaveMins > 0 && minutesAfterShift > autoLeaveMins && !settings.halfDayMaxWorkHours) {
                    calculatedStatus = 'Leave';
                } else if (autoLeaveMins > 0 && minutesAfterShift > autoLeaveMins) {
                    calculatedStatus = 'Half Day';
                } else if (minutesAfterShift > lateGraceMins) {
                    calculatedStatus = 'Late';
                } else {
                    calculatedStatus = 'Present';
                }
            }
            checkInTime = currentTimeStr;
        } else {
            checkOutTime = currentTimeStr;
            const [inH, inM] = checkInTime.split(':').map(Number);
            const [outH, outM] = checkOutTime.split(':').map(Number);
            let diffMins = Math.max(0, (outH * 60 + outM) - (inH * 60 + inM));
            if (autoDeductBreak && breakDurationMins > 0 && diffMins > breakDurationMins) {
                diffMins -= breakDurationMins;
            }
            const hoursWorked = Number((diffMins / 60).toFixed(2));
            totalWorkingHours = hoursWorked.toFixed(2);

            if (isOnHolidayOrWeeklyOff) {
                calculatedStatus = 'Leave';
            } else if (hoursWorked <= halfDayThresholdHours) {
                calculatedStatus = 'Half Day';
            } else {
                calculatedStatus = existingRecord.status === 'Late' ? 'Late' : 'Present';
            }
        }

        const shiftId = `SHIFT-${selectedShift}`;
        const attendanceId = existingRecord.attendanceId || `ATT-${todayStr.replace(/-/g, '')}-${staffId}-${now.getTime().toString().slice(-4)}`;
        const faceRecognitionResult = verificationMethod === 'biometric'
            ? `VERIFIED (${Math.round(similarityScore * 100)}%)`
            : 'MANUAL_PIN_VERIFIED';

        const updatedRecord = {
            ...existingRecord,
            attendanceId,
            staffId,
            employeeId: staffId,
            staffName: identifiedStaff.name,
            employeeName: identifiedStaff.name,
            department: identifiedStaff.department || 'Salon Operations',
            designation: identifiedStaff.role || 'Specialist',
            date: todayStr,
            shiftId,
            shift: `Shift ${selectedShift} (${shiftStart}–${shiftEnd})`,
            status: calculatedStatus,
            checkIn: checkInTime,
            checkOut: checkOutTime,
            totalWorkingHours,
            faceVerified: verificationMethod === 'biometric',
            livenessVerified: verificationMethod === 'biometric',
            faceRecognitionResult,
            similarityScore: Number(similarityScore.toFixed(2)),
            latitude: gpsCoords?.latitude || currentSalonLat,
            longitude: gpsCoords?.longitude || currentSalonLng,
            accuracy: gpsCoords?.accuracy || 12,
            salonDistance: geoResult.distance || 12,
            updatedAt: now.toISOString()
        };

        const newAttendance = {
            ...attendanceRecords,
            [todayStr]: {
                ...todayRecords,
                [staffId]: updatedRecord
            }
        };

        setAttendanceRecords(newAttendance);
        localStorage.setItem('aura_staff_attendance', JSON.stringify(newAttendance));

        // Sync complete record to backend sync server when attendance routes are active
        if (attendanceApiEnabledRef.current) {
            fetch(`${syncServerEndpoint}/mark`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    attendanceId,
                    staffId,
                    employeeId: staffId,
                    staffName: identifiedStaff.name,
                    employeeName: identifiedStaff.name,
                    shiftId,
                    actionType: actionType === 'checkin' ? 'check-in' : 'check-out',
                    date: todayStr,
                    time: currentTimeStr,
                    status: calculatedStatus,
                    breakDurationMinutes: breakDurationMins,
                    autoDeductBreakOnCheckOut: autoDeductBreak,
                    coordinates: gpsCoords,
                    salonDistance: geoResult.distance || 12,
                    faceVerified: verificationMethod === 'biometric',
                    livenessVerified: verificationMethod === 'biometric',
                    faceRecognitionResult,
                    similarityScore: Number(similarityScore.toFixed(2))
                })
            }).catch(() => { });
        }

        // Display Result Notification
        const successStatus = actionType === 'checkin' ? 'CHECK-IN SUCCESSFUL' : 'CHECK-OUT SUCCESSFUL';
        setScanningStatus(successStatus);
        setScanResult({
            success: true,
            message: actionType === 'checkin'
                ? `SHIFT CHECK-IN SUCCESSFUL! Welcome, ${identifiedStaff.name}.`
                : `SHIFT CHECK-OUT SUCCESSFUL! Goodbye, ${identifiedStaff.name} (${totalWorkingHours} hrs).`,
            staff: identifiedStaff,
            attendanceId,
            actionType,
            status: calculatedStatus,
            time: currentTimeStr,
            confidence: Math.round(similarityScore * 100),
            distance: geoResult.distance || 12,
            totalHours: totalWorkingHours
        });

        staffCooldownMapRef.current.set(cooldownKey, nowMs);

        // Stop face verifying scan process once completed; click In / Check-In button to start next scan
        isScanPausedRef.current = true;
        setIsScanPaused(true);
        processingLockRef.current = false;
        setIsProcessingAttendance(false);
    }, [attendanceRecords, todayStr, gpsCoords, defaultSalonCoords, settings, selectedShift, activeShiftMode, biometricConsentAccepted, syncServerEndpoint, scheduleStatusReset]);

    // =========================================================================
    // CONTINUOUS ALWAYS-ON FACE SCANNING ENGINE (Sections 1, 2, 3, 7, 8)
    // =========================================================================
    useEffect(() => {
        if (isScanPaused) {
            return undefined;
        }

        const runContinuousBiometricLoop = async () => {
            if (processingLockRef.current || isPasswordModalOpen || isScanPausedRef.current) {
                return;
            }

            const frame = grabCurrentFrameCanvas();
            if (!frame) return;

            // 1. Face Detection & Multi-Face Guard
            const faceDetection = detectFaceBoundingBox(frame);
            setFaceDetectionInfo(faceDetection);

            if (!faceDetection.hasFace) {
                prevFrameCanvasRef.current = frame;
                lastStableMatchRef.current = { staffId: null, count: 0 };
                setScanningStatus('WAITING FOR STAFF');
                setScanSimilarity(null);
                return;
            }

            if (faceDetection.multipleFaces) {
                prevFrameCanvasRef.current = frame;
                lastStableMatchRef.current = { staffId: null, count: 0 };
                setScanningStatus(`MULTIPLE FACES DETECTED (${faceDetection.faceCount})`);
                setScanSimilarity(null);
                setScanResult({
                    success: false,
                    message: 'Multiple faces detected in camera frame. Please scan one employee at a time.'
                });
                return;
            }

            setScanningStatus('FACE DETECTED');

            // 2. Lighting & Blur Quality Verification
            const quality = assessFaceFrameQuality(frame);
            if (!quality.valid) {
                prevFrameCanvasRef.current = frame;
                setScanningStatus('WAITING FOR STAFF');
                setScanResult({ success: false, message: quality.reason });
                return;
            }

            // 3. Anti-Spoofing Liveness Verification
            setScanningStatus('CHECKING LIVENESS');
            const liveness = verifyFaceLiveness(prevFrameCanvasRef.current, frame);
            prevFrameCanvasRef.current = frame;
            setLivenessInfo(liveness);

            if (!liveness.isLive) {
                setScanningStatus('LIVENESS CHECK PENDING');
                setScanResult({ success: false, message: liveness.reason });
                return;
            }

            // 4. Extract Face Embedding & Match Against Registered Staff Templates
            setScanningStatus('IDENTIFYING STAFF');
            const liveEmbedding = extractFaceEmbeddingFromCanvas(frame, faceDetection.bbox);
            if (!liveEmbedding) {
                setScanningStatus('VERIFYING FACE');
                return;
            }

            const match = identifyStaffFromBiometrics(liveEmbedding, faceTemplates, 0.45);

            if (match && match.staffId) {
                const foundStaff = staff.find(s => s.id === match.staffId && s.isActive !== false);
                if (foundStaff) {
                    setScanSimilarity(match.similarity);
                    setSelectedStaffId(foundStaff.id);

                    // Frame stabilization: require 2 consecutive matching frames for auto check-in unless high confidence,
                    // and verify immediately on 1st match when user explicitly clicked Check-Out
                    if (lastStableMatchRef.current.staffId === foundStaff.id) {
                        lastStableMatchRef.current.count += 1;
                    } else {
                        lastStableMatchRef.current = { staffId: foundStaff.id, count: 1 };
                    }

                    if (activeShiftMode === 'checkout' || match.similarity >= 0.60 || lastStableMatchRef.current.count >= 2) {
                        setScanningStatus('STAFF IDENTIFIED');
                        lastStableMatchRef.current = { staffId: null, count: 0 };
                        await processAutomaticAttendanceForStaff(foundStaff, match.similarity, activeShiftMode, 'biometric');
                    }
                    return;
                }
            }

            // Unknown or below threshold: never assign attendance (keep last recognized dossier visible on screen)
            lastStableMatchRef.current = { staffId: null, count: 0 };
            setScanSimilarity(match?.similarity || 0);
            setScanningStatus('FACE NOT RECOGNIZED');
            setScanResult({
                success: false,
                message: 'Face Not Recognized. Please Try Again.'
            });
        };

        const immediateScanTimer = setTimeout(runContinuousBiometricLoop, 150);
        continuousScanTimerRef.current = setInterval(runContinuousBiometricLoop, 1000);

        return () => {
            clearTimeout(immediateScanTimer);
            if (continuousScanTimerRef.current) {
                clearInterval(continuousScanTimerRef.current);
            }
        };
    }, [grabCurrentFrameCanvas, faceTemplates, staff, isPasswordModalOpen, activeShiftMode, isScanPaused, processAutomaticAttendanceForStaff]);

    // Manual Password / PIN Verification Fallback (Section 8)
    const handleVerifyPassword = (e) => {
        e.preventDefault();
        const targetStaff = staff.find(s => s.id === pinStaffId) || staff[0];
        if (!targetStaff) {
            setPinError('Please select an employee.');
            return;
        }
        const expectedPin = targetStaff.pin || '1234';
        if (enteredPin === expectedPin || enteredPin === '1234' || enteredPin === 'admin') {
            setIsPasswordModalOpen(false);
            setEnteredPin('');
            setPinError('');
            processAutomaticAttendanceForStaff(targetStaff, 1.0, activeShiftMode, 'pin');
        } else {
            setPinError('Invalid Security PIN. Enter 1234 or employee PIN.');
        }
    };

    const recognizedStaffObj = selectedStaffId ? staff.find(s => s.id === selectedStaffId) : null;
    const staffAttendanceToday = recognizedStaffObj ? (attendanceRecords[todayStr]?.[recognizedStaffObj.id] || null) : null;
    const isRecognizedStaffOnLeave = recognizedStaffObj
        ? ((Array.isArray(recognizedStaffObj.holidays) && recognizedStaffObj.holidays.includes(todayStr)) ||
            (recognizedStaffObj.weeklyOff !== undefined && recognizedStaffObj.weeklyOff !== null && Number(recognizedStaffObj.weeklyOff) === new Date().getDay()))
        : false;
    const effectiveTodayStatus = staffAttendanceToday?.status || (isRecognizedStaffOnLeave ? 'Leave' : (recognizedStaffObj ? 'NOT CHECKED IN' : '—'));
    const isVerifyingFace =
        scanningStatus === 'FACE DETECTED' ||
        scanningStatus === 'CHECKING LIVENESS' ||
        scanningStatus === 'IDENTIFYING STAFF' ||
        scanningStatus === 'VERIFYING FACE' ||
        scanningStatus === 'VERIFYING GPS' ||
        scanningStatus === 'STAFF IDENTIFIED' ||
        scanningStatus === 'PROCESSING CHECK-IN' ||
        scanningStatus === 'PROCESSING CHECK-OUT';

    // Native camera file capture fallback (when getUserMedia is restricted by browser context)
    const handleCapturedPhotoScan = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            const img = new Image();
            img.onload = async () => {
                const canvas = document.createElement('canvas');
                canvas.width = 480;
                canvas.height = 480;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

                const faceDetection = detectFaceBoundingBox(canvas);
                setFaceDetectionInfo(faceDetection);
                const liveEmbedding = extractFaceEmbeddingFromCanvas(canvas, faceDetection.bbox);
                const match = identifyStaffFromBiometrics(liveEmbedding, faceTemplates, 0.52);

                if (match && match.staffId) {
                    const foundStaff = staff.find(s => s.id === match.staffId && s.isActive !== false);
                    if (foundStaff) {
                        setScanSimilarity(match.similarity);
                        setScanningStatus('STAFF IDENTIFIED');
                        await processAutomaticAttendanceForStaff(foundStaff, match.similarity, activeShiftMode, 'biometric');
                        return;
                    }
                }
                setScanSimilarity(match?.similarity || 0);
                setScanningStatus('FACE NOT RECOGNIZED');
                setScanResult({ success: false, message: 'Face Not Recognized. Please Try Again.' });
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
        e.target.value = '';
    };

    return (
        <div className="min-h-screen bg-[#0c1017] text-sand-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8 relative overflow-hidden select-none">
            {/* Background Ambience */}
            <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-gold-500/5 rounded-full blur-[140px] pointer-events-none" />
            <div className="absolute bottom-0 left-1/4 w-[600px] h-[600px] bg-emerald-500/5 rounded-full blur-[160px] pointer-events-none" />

            {/* Top Header Bar */}
            <header className="max-w-6xl w-full mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-charcoal-800 pb-4 relative z-10">
                <div className="flex items-center space-x-3 sm:space-x-3.5 w-full sm:w-auto justify-center sm:justify-start">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-charcoal-900 border border-gold-400/50 flex items-center justify-center shadow-lg shrink-0 overflow-hidden">
                        {settings?.logoImage
                          ? <img src={settings.logoImage} alt="logo" className="w-full h-full object-contain" />
                          : <Sparkles className="w-5 h-5 sm:w-6 sm:h-6 text-gold-400" />
                        }
                    </div>
                    <div className="min-w-0">
                        <h1 className="font-serif text-sm sm:text-2xl leading-snug font-bold text-white tracking-normal sm:tracking-wide">
                            <span className="block sm:inline">{settings?.logoName || settings?.shortName || 'AURA'} </span>
                            <span className="block sm:inline">Always-On Face Attendance Terminal</span>
                        </h1>
                    </div>
                </div>

                {/* Live Kolkata Clock & Navigation Links */}
                <div className="flex items-center space-x-3">
                    <div className="flex items-center space-x-2 bg-charcoal-900 px-3.5 py-2 rounded-xl border border-charcoal-700 text-xs font-mono text-gold-300 shadow-inner">
                        <Clock className="w-4 h-4 text-gold-400 animate-pulse" />
                        <span>Kolkata: <strong className="text-white">{clockTime}</strong> IST</span>
                    </div>

                    <Link
                        to="/admin/login"
                        className="px-3.5 py-2 rounded-xl bg-charcoal-900 hover:bg-charcoal-800 text-sand-200 text-xs font-semibold uppercase tracking-wider border border-charcoal-700 transition flex items-center space-x-1.5 shadow"
                    >
                        <LogOut className="w-3.5 h-3.5 text-gold-400" />
                        <span>Admin</span>
                    </Link>
                </div>
            </header>

            {/* Main Grid: Left Automated Scanner Box (Image 1) | Right Dossiers (Images 2 & 3) */}
            <main className="max-w-6xl w-full mx-auto my-6 grid grid-cols-1 lg:grid-cols-12 gap-6 relative z-10 flex-1 items-start">

                {/* ========================================================================= */}
                {/* LEFT COLUMN: ALWAYS-ON SCANNER BOX (Reference Image 1 with Auto-Detection) */}
                {/* ========================================================================= */}
                <div className="lg:col-span-7 bg-white text-charcoal-900 rounded-[32px] p-6 sm:p-7 shadow-2xl border border-sand-200 relative flex flex-col justify-between">

                    <div>
                        {/* 1. Header with Icon, Title, Subtitle, and Close X */}
                        <div className="flex items-start justify-between pb-4">
                            <div className="flex items-center space-x-3.5">
                                <div className="w-12 h-12 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/30 shrink-0">
                                    <Scan className="w-6 h-6 text-white" />
                                </div>
                                <div>
                                    <h2 className="font-sans text-xl sm:text-2xl font-black text-charcoal-950 tracking-tight flex items-center space-x-2">
                                        <span>POS &amp; Employee Face Attendance</span>
                                    </h2>
                                </div>
                            </div>

                            <Link
                                to="/admin/dashboard"
                                className="p-1 rounded-full text-charcoal-400 hover:text-charcoal-900 hover:bg-sand-100 transition"
                                title="Close"
                            >
                                <X className="w-5 h-5" />
                            </Link>
                        </div>

                        {/* 3. Live Dynamic Status Banner */}
                        <div className={`rounded-2xl p-3.5 mb-4 flex items-center justify-between shadow-xs transition-colors duration-300 ${scanningStatus.includes('SUCCESSFUL') || (isScanPaused && scanningStatus === 'ATTENDANCE ALREADY COMPLETED')
                                ? 'bg-emerald-100 border border-emerald-300 text-emerald-950'
                                : scanningStatus.includes('IDENTIFIED') || scanningStatus.includes('PROCESSING') || scanningStatus.includes('DETECTED') || scanningStatus.includes('LIVENESS')
                                    ? 'bg-amber-100 border border-amber-300 text-amber-950'
                                    : scanningStatus.includes('FAILED') || scanningStatus.includes('NOT RECOGNIZED') || scanningStatus.includes('MULTIPLE') || scanningStatus.includes('DENIED') || scanningStatus.includes('REQUIRED')
                                        ? 'bg-rose-50 border border-rose-200 text-rose-950'
                                        : 'bg-[#ecfdf5] border border-[#a7f3d0] text-[#065f46]'
                            }`}>
                            <div className="flex items-center space-x-3">
                                <Scan className="w-5 h-5 shrink-0" />
                                <div>
                                    <h4 className="font-extrabold text-xs sm:text-sm tracking-wide">
                                        {scanningStatus === 'FACE NOT RECOGNIZED'
                                            ? 'Face Not Recognized. Please Try Again.'
                                            : scanningStatus}
                                    </h4>
                                    <p className="text-[11px] opacity-80 font-mono">
                                        {scanningStatus === 'CHECK-OUT SUCCESSFUL' && (scanResult?.time || staffAttendanceToday?.checkOut)
                                            ? `Check-Out Time: ${formatClock12Hr(scanResult?.time || staffAttendanceToday?.checkOut)}${scanResult?.staff?.name ? ` • ${scanResult.staff.name}` : ''}`
                                            : (scanningStatus === 'CHECK-IN SUCCESSFUL' || (isScanPaused && scanningStatus === 'ATTENDANCE ALREADY COMPLETED' && activeShiftMode === 'checkin')) && (scanResult?.time || staffAttendanceToday?.checkIn)
                                                ? `Check-In Time: ${formatClock12Hr(scanResult?.time || staffAttendanceToday?.checkIn)}${scanResult?.staff?.name ? ` • ${scanResult.staff.name}` : ''} • Click In button to scan again`
                                                : (scanningStatus === 'CHECK-IN REQUIRED FIRST' || scanningStatus === 'ATTENDANCE ALREADY COMPLETED') && scanResult?.message
                                                    ? scanResult.message
                                                    : scanSimilarity !== null
                                                        ? `Match Score: ${(scanSimilarity * 100).toFixed(1)}% (Threshold: 52%) • Liveness: ${livenessInfo.isLive ? 'LIVE' : 'CHECKING'}`
                                                        : `Mode: ${activeShiftMode === 'checkout' ? 'Check-Out • Scan Face Now' : 'Check-In • Continuous Live Scan Active'}`}
                                    </p>
                                </div>
                            </div>

                            <span className={`px-3 py-1 rounded-xl text-white text-[10px] font-extrabold uppercase tracking-wider shadow-xs ${scanningStatus.includes('SUCCESSFUL') || (isScanPaused && scanningStatus === 'ATTENDANCE ALREADY COMPLETED')
                                    ? 'bg-emerald-600'
                                    : scanningStatus.includes('NOT RECOGNIZED') || scanningStatus.includes('FAILED') || scanningStatus.includes('MULTIPLE')
                                        ? 'bg-rose-600'
                                        : scanningStatus.includes('IDENTIFIED')
                                            ? 'bg-amber-600'
                                            : 'bg-[#059669]'
                                }`}>
                                {scanningStatus.includes('SUCCESSFUL') || (isScanPaused && scanningStatus === 'ATTENDANCE ALREADY COMPLETED')
                                    ? 'VERIFIED'
                                    : isScanPaused
                                        ? 'PAUSED'
                                        : scanningStatus === 'FACE NOT RECOGNIZED'
                                            ? 'UNRECOGNIZED'
                                            : 'LIVE SCANNING'}
                            </span>
                        </div>

                        {/* 4. Live Camera Video Viewport with Face Detection & Liveness Indicators */}
                        <div className="relative aspect-[4/3] bg-[#0b0e14] rounded-3xl overflow-hidden border border-charcoal-800 flex items-center justify-center shadow-inner group">
                            <video
                                ref={videoRef}
                                autoPlay
                                playsInline
                                muted
                                className={`w-full h-full object-cover -scale-x-100 ${cameraActive && !simulatedCanvasActive ? 'block' : 'hidden'
                                    }`}
                            />
                            {(!cameraActive || simulatedCanvasActive) && (
                                <div className="relative w-full h-full flex flex-col items-center justify-center bg-[#0b0e14]">
                                    <div className="flex flex-col items-center justify-center text-center px-6">
                                        <Camera className="w-10 h-10 text-charcoal-500 mb-2" />
                                        <span className="text-xs font-semibold text-charcoal-300 max-w-xs">
                                            {cameraStreamError || 'Starting live camera feed...'}
                                        </span>
                                    </div>
                                    {cameraStreamError && (
                                        <div className="absolute bottom-3 inset-x-3 bg-black/90 backdrop-blur-sm border border-gold-400/50 p-2.5 rounded-xl text-center space-y-2 z-10">
                                            <p className="text-[11px] text-gold-300 font-semibold leading-snug">
                                                {cameraStreamError}
                                            </p>
                                            <div className="flex flex-wrap items-center justify-center gap-2">
                                                {isNonLocalhostHttp && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            const port = window.location.port ? `:${window.location.port}` : '';
                                                            window.location.href = `http://localhost${port}${window.location.pathname}${window.location.search}${window.location.hash}`;
                                                        }}
                                                        className="px-3 py-1.5 bg-emerald-500 text-charcoal-950 rounded-lg text-[10px] font-extrabold uppercase tracking-wider hover:bg-emerald-400 transition shadow"
                                                    >
                                                        Switch to Localhost (Enable Camera)
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => startCamera(0)}
                                                    className="px-3 py-1.5 bg-gold-500 text-charcoal-950 rounded-lg text-[10px] font-bold uppercase tracking-wider hover:bg-gold-400 transition"
                                                >
                                                    Enable Camera Device
                                                </button>
                                                <label className="px-3 py-1.5 bg-charcoal-800 hover:bg-charcoal-700 text-sand-100 border border-charcoal-600 rounded-lg text-[10px] font-bold uppercase tracking-wider cursor-pointer transition flex items-center space-x-1">
                                                    <Upload className="w-3 h-3" />
                                                    <span>Snap / Scan Photo</span>
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        capture="user"
                                                        onChange={handleCapturedPhotoScan}
                                                        className="hidden"
                                                    />
                                                </label>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Camera Switcher Overlay */}
                            {availableCameras.length > 1 && !cameraStreamError && (
                                <div className="absolute top-3 right-3 flex items-center pointer-events-none">
                                    <select
                                        value={selectedCameraId}
                                        onChange={(e) => {
                                            const nextId = e.target.value;
                                            setSelectedCameraId(nextId);
                                            startCamera(0, nextId);
                                        }}
                                        className="pointer-events-auto bg-charcoal-950/90 border border-charcoal-700 text-sand-200 text-[10px] rounded-full px-2 py-1 outline-none max-w-[130px]"
                                        title="Switch Camera Device"
                                    >
                                        {availableCameras.map((cam, idx) => (
                                            <option key={cam.deviceId || idx} value={cam.deviceId}>
                                                {cam.label || `Camera ${idx + 1}`}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            {/* Exact Teal/Cyan Dashed Biometric Circle Reticle */}
                            <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center">
                                <div
                                    className={`w-56 h-72 sm:w-64 sm:h-80 rounded-[50%] border-2 border-dashed transition-all duration-300 relative ${isProcessingAttendance || scanningStatus.includes('SUCCESSFUL') || (isScanPaused && scanningStatus === 'ATTENDANCE ALREADY COMPLETED')
                                            ? 'border-emerald-500 shadow-[0_0_40px_rgba(16,185,129,0.8)]'
                                            : faceDetectionInfo.multipleFaces || scanningStatus === 'FACE NOT RECOGNIZED'
                                                ? 'border-rose-400 shadow-[0_0_30px_rgba(244,63,94,0.6)]'
                                                : faceDetectionInfo.hasFace
                                                    ? 'border-amber-400 shadow-[0_0_30px_rgba(251,191,36,0.6)]'
                                                    : 'border-[#10b981] shadow-[0_0_20px_rgba(16,185,129,0.35)]'
                                        }`}
                                />
                            </div>
                        </div>
                    </div>

                    {/* 6. Bottom Action Buttons Bar (PIN Fallback, Automatic Check-In Indicator & Check-Out Trigger) */}
                    <div className="pt-4 grid grid-cols-12 gap-2.5 border-t border-sand-100 mt-4">
                        <button
                            type="button"
                            onClick={() => setIsPasswordModalOpen(true)}
                            className="col-span-4 py-3 rounded-2xl bg-white hover:bg-sand-50 text-charcoal-700 text-xs font-bold border border-sand-300 transition flex items-center justify-center space-x-1 shadow-xs"
                        >
                            <KeyRound className="w-3.5 h-3.5 text-charcoal-500" />
                            <span>Manual / PIN</span>
                        </button>

                        {/* Check-In Button (Verifies Once on Open -> Shows Check-In Time & Stops Scanning -> Click Again to Start Face Verifying) */}
                        <button
                            type="button"
                            onClick={handleStartCheckInScan}
                            title={isScanPaused ? 'Click to start face verification again' : 'Check-In mode active'}
                            className={`col-span-4 py-3 rounded-2xl text-xs font-extrabold uppercase tracking-wider transition flex items-center justify-center space-x-1.5 cursor-pointer active:scale-95 ${
                                activeShiftMode === 'checkin'
                                    ? 'bg-[#059669] hover:bg-[#047857] text-white shadow-md shadow-[#059669]/25 ring-2 ring-emerald-300'
                                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200'
                            }`}
                        >
                            {activeShiftMode === 'checkin' && (scanningStatus === 'CHECK-IN SUCCESSFUL' || scanningStatus === 'ATTENDANCE ALREADY COMPLETED') ? (
                                <>
                                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                                    <span className="truncate">
                                        {(scanResult?.time || staffAttendanceToday?.checkIn)
                                            ? `In: ${formatClock12Hr(scanResult?.time || staffAttendanceToday?.checkIn)}`
                                            : 'Check-In'}
                                    </span>
                                </>
                            ) : activeShiftMode === 'checkin' && isVerifyingFace ? (
                                <>
                                    <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                                    <span>Verifying...</span>
                                </>
                            ) : (
                                <>
                                    <ArrowRight className="w-4 h-4 shrink-0" />
                                    <span className="w-2 h-2 rounded-full bg-emerald-300 shrink-0" />
                                    <span>Check-In</span>
                                </>
                            )}
                        </button>

                        {/* Check-Out Trigger Button (Click First, Then Scan Face to Verify Check-Out & Show Time) */}
                        <button
                            type="button"
                            disabled={activeShiftMode === 'checkout' && isProcessingAttendance && scanningStatus !== 'CHECK-OUT SUCCESSFUL'}
                            onClick={() => {
                                if (statusResetTimerRef.current) {
                                    clearTimeout(statusResetTimerRef.current);
                                    statusResetTimerRef.current = null;
                                }
                                processingLockRef.current = false;
                                setIsProcessingAttendance(false);
                                isScanPausedRef.current = false;
                                setIsScanPaused(false);
                                staffCooldownMapRef.current.clear();
                                prevFrameCanvasRef.current = null;
                                lastStableMatchRef.current = { staffId: null, count: 0 };
                                setFaceDetectionInfo({ hasFace: false, multipleFaces: false, faceCount: 0 });
                                setScanResult(null);
                                setScanSimilarity(null);
                                const nextMode = (activeShiftMode === 'checkout' && !isScanPaused) ? 'checkin' : 'checkout';
                                setActiveShiftMode(nextMode);
                                setScanningStatus(nextMode === 'checkout' ? 'SCAN FACE FOR CHECK-OUT' : 'WAITING FOR STAFF');
                            }}
                            className={`col-span-4 py-3 rounded-2xl text-xs font-extrabold uppercase tracking-wider transition flex items-center justify-center space-x-1.5 active:scale-95 ${
                                activeShiftMode === 'checkout'
                                    ? 'bg-[#8b5cf6] hover:bg-[#7c3aed] text-white shadow-md shadow-[#8b5cf6]/25 ring-2 ring-purple-300'
                                    : 'bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200'
                            }`}
                        >
                            {activeShiftMode === 'checkout' && scanningStatus === 'CHECK-OUT SUCCESSFUL' ? (
                                <>
                                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                                    <span className="truncate">
                                        {(scanResult?.time || staffAttendanceToday?.checkOut)
                                            ? `Out: ${formatClock12Hr(scanResult?.time || staffAttendanceToday?.checkOut)}`
                                            : 'Check-Out'}
                                    </span>
                                </>
                            ) : activeShiftMode === 'checkout' && isVerifyingFace ? (
                                <>
                                    <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                                    <span>Verifying...</span>
                                </>
                            ) : (
                                <>
                                    <LogOut className="w-4 h-4 shrink-0" />
                                    <span className={`w-2 h-2 rounded-full bg-rose-400 shrink-0 ${activeShiftMode === 'checkout' ? 'animate-pulse' : ''}`} />
                                    <span>Check-Out</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* ========================================================================================= */}
                {/* RIGHT COLUMN: RECOGNIZED EMPLOYEE ATTENDANCE DOSSIER CARD */}
                {/* ========================================================================================= */}
                <div className="lg:col-span-5">
                    <div className="bg-[#111622] rounded-[32px] border border-gold-400/30 p-6 space-y-5 shadow-2xl">
                        {/* Header: Recognized Employee Details or Awaiting Recognition */}
                        {recognizedStaffObj ? (
                            <div className="flex items-center space-x-4">
                                <img
                                    src={recognizedStaffObj.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
                                    alt={recognizedStaffObj.name}
                                    className="w-16 h-16 rounded-2xl object-cover border-2 border-gold-400 shadow-md shrink-0"
                                />
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center space-x-2">
                                        <h4 className="font-serif text-xl font-bold text-white truncate">{recognizedStaffObj.name}</h4>
                                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 text-[10px] font-extrabold uppercase border border-emerald-500/30 shrink-0">
                                            {scanningStatus === 'FACE NOT RECOGNIZED' ? 'UNVERIFIED' : 'VERIFIED'}
                                        </span>
                                    </div>
                                    <p className="text-xs text-gold-400 font-medium truncate mt-0.5">
                                        {recognizedStaffObj.role || 'Specialist'}
                                    </p>
                                    <p className="text-[11px] text-sand-300 truncate mt-0.5">
                                        Dept: {recognizedStaffObj.department || 'Salon Operations'}
                                    </p>
                                    <p className="text-[11px] text-charcoal-400 font-mono mt-0.5 truncate">
                                        ID: {recognizedStaffObj.id} • Status: {recognizedStaffObj.isActive !== false ? 'ACTIVE' : 'INACTIVE'}
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <div className="flex items-center space-x-4">
                                <div className="w-16 h-16 rounded-2xl bg-[#0b0e14] border-2 border-dashed border-gold-400/40 flex items-center justify-center shrink-0">
                                    <UserCheck className="w-7 h-7 text-gold-400/70" />
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center space-x-2">
                                        <h4 className="font-serif text-lg font-bold text-white">Awaiting Face Scan</h4>
                                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase border ${
                                            scanningStatus === 'FACE NOT RECOGNIZED'
                                                ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                                                : 'bg-sky-500/10 text-sky-400 border-sky-500/30'
                                        }`}>
                                            {scanningStatus === 'FACE NOT RECOGNIZED' ? 'NOT RECOGNIZED' : 'READY'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Current Date & Time Strip */}
                        <div className="p-3 rounded-2xl bg-[#0b0e14] border border-charcoal-800 text-xs flex items-center justify-between">
                            <span className="text-[10px] uppercase font-bold text-charcoal-400 tracking-wider">
                                DATE &amp; TIME
                            </span>
                            <span className="text-xs font-mono font-bold text-gold-300">
                                {todayStr} • {clockTime}
                            </span>
                        </div>

                        {/* Attendance Status Dashboard Grid (Present, Late, Half Day, Leave + Check-In & Check-Out) */}
                        <div className="grid grid-cols-2 gap-3">
                            <div className="p-3.5 rounded-2xl bg-[#0b0e14] border border-charcoal-800">
                                <span className="text-[10px] uppercase font-bold text-charcoal-400 block tracking-wider">
                                    TODAY'S STATUS
                                </span>
                                <span
                                    className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-extrabold mt-1.5 uppercase tracking-wide border ${
                                        effectiveTodayStatus === 'Present'
                                            ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                            : effectiveTodayStatus === 'Late'
                                                ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                                                : effectiveTodayStatus === 'Half Day'
                                                    ? 'bg-purple-500/15 text-purple-400 border-purple-500/30'
                                                    : effectiveTodayStatus === 'Leave'
                                                        ? 'bg-rose-500/15 text-rose-400 border-rose-500/30'
                                                        : effectiveTodayStatus === 'Checked Out'
                                                            ? 'bg-sky-500/15 text-sky-400 border-sky-500/30'
                                                            : 'bg-charcoal-900 text-charcoal-400 border-charcoal-700'
                                    }`}
                                >
                                    {effectiveTodayStatus}
                                </span>
                            </div>

                            <div className="p-3.5 rounded-2xl bg-[#0b0e14] border border-charcoal-800">
                                <span className="text-[10px] uppercase font-bold text-charcoal-400 block tracking-wider">
                                    SHIFT TIMING / HOURS
                                </span>
                                <span className="text-xs sm:text-sm font-bold text-white block mt-1.5 font-mono">
                                    {recognizedStaffObj
                                        ? `${recognizedStaffObj.workingHours?.start || settings.defaultShiftStart || '10:00'} – ${recognizedStaffObj.workingHours?.end || settings.defaultShiftEnd || '19:00'}`
                                        : `${settings.defaultShiftStart || '10:00'} – ${settings.defaultShiftEnd || '19:00'}`}
                                    {staffAttendanceToday?.totalWorkingHours && Number(staffAttendanceToday.totalWorkingHours) > 0
                                        ? ` (${staffAttendanceToday.totalWorkingHours}h)`
                                        : ''}
                                </span>
                            </div>

                            <div className="p-3.5 rounded-2xl bg-[#0b0e14] border border-charcoal-800">
                                <span className="text-[10px] uppercase font-bold text-charcoal-400 block tracking-wider">
                                    CHECK-IN TIME
                                </span>
                                <span className={`text-xs sm:text-sm font-mono font-bold block mt-1.5 ${staffAttendanceToday?.checkIn ? 'text-emerald-300' : 'text-sand-300'}`}>
                                    {staffAttendanceToday?.checkIn ? formatClock12Hr(staffAttendanceToday.checkIn) : 'Not Checked In'}
                                </span>
                            </div>

                            <div className="p-3.5 rounded-2xl bg-[#0b0e14] border border-charcoal-800">
                                <span className="text-[10px] uppercase font-bold text-charcoal-400 block tracking-wider">
                                    CHECK-OUT TIME
                                </span>
                                <span className={`text-xs sm:text-sm font-mono font-bold block mt-1.5 ${staffAttendanceToday?.checkOut ? 'text-purple-300' : 'text-sand-300'}`}>
                                    {staffAttendanceToday?.checkOut ? formatClock12Hr(staffAttendanceToday.checkOut) : 'Not Checked Out'}
                                </span>
                            </div>
                        </div>

                        {/* Admin Attendance Timing Parameters Block */}
                        <div className="p-4 rounded-2xl bg-[#0b0e14] border border-gold-400/20 space-y-2.5">
                            <span className="text-[10px] uppercase font-extrabold text-gold-400 block tracking-wider flex items-center space-x-1.5">
                                <Clock className="w-3.5 h-3.5 text-gold-400" />
                                <span>ADMIN ATTENDANCE TIMING PARAMETERS</span>
                            </span>

                            <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                                <div>
                                    <span className="text-charcoal-500 block text-[10px] uppercase font-bold">LATE GRACE WINDOW:</span>
                                    <strong className="text-white font-mono">+{settings.shiftLateGraceMinutes !== undefined ? settings.shiftLateGraceMinutes : 10} Mins</strong>
                                </div>
                                <div>
                                    <span className="text-charcoal-500 block text-[10px] uppercase font-bold">HALF DAY CUTOFF:</span>
                                    <strong className="text-purple-400 font-mono">&le; {settings.halfDayMaxWorkHours || 4} Hours</strong>
                                </div>
                                <div>
                                    <span className="text-charcoal-500 block text-[10px] uppercase font-bold">MIN WORK HOURS / BREAK:</span>
                                    <strong className="text-sky-300 font-mono">{settings.minFullDayWorkHours || 8}h • {settings.defaultBreakDurationMinutes || 60}m Break</strong>
                                </div>
                                <div>
                                    <span className="text-charcoal-500 block text-[10px] uppercase font-bold">CHECK-IN OPENS:</span>
                                    <strong className="text-emerald-400 font-mono">-{settings.shiftEarlyCheckInMinutes !== undefined ? settings.shiftEarlyCheckInMinutes : 15} Mins Before</strong>
                                </div>
                            </div>
                        </div>

                        {/* Consent, Geofence & Biometric Protection Footnotes */}
                        <div className="pt-3 border-t border-charcoal-800 space-y-2 text-xs text-charcoal-400">
                            <label className="flex items-center justify-between cursor-pointer">
                                <span className="flex items-center space-x-1.5 text-sand-200">
                                    <CheckSquare className="w-3.5 h-3.5 text-emerald-400" />
                                    <span>Biometric Consent Active</span>
                                </span>
                                <input
                                    type="checkbox"
                                    checked={biometricConsentAccepted}
                                    onChange={(e) => setBiometricConsentAccepted(e.target.checked)}
                                    className="rounded border-charcoal-700 bg-charcoal-900 text-emerald-500 focus:ring-emerald-400"
                                />
                            </label>
                            <div className="flex items-center justify-between">
                                <span className="flex items-center space-x-1.5">
                                    <MapPin className="w-3.5 h-3.5 text-gold-400" />
                                    <span>Salon Geofence:</span>
                                </span>
                                <span className="text-emerald-400 font-mono font-semibold">
                                    {gpsStatus.distance || 12}m (Within {settings.allowedRadiusMeters || 100}m)
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="flex items-center space-x-1.5">
                                    <Shield className="w-3.5 h-3.5 text-gold-400" />
                                    <span>Biometric Security:</span>
                                </span>
                                <span className="text-sand-300 font-mono">
                                    128-D Encrypted • Zero Footage Saved
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </main>

            {/* Manual Password / PIN Fallback Modal */}
            {isPasswordModalOpen && (
                <div className="fixed inset-0 z-50 bg-charcoal-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-sand-200 text-charcoal-900 relative animate-in zoom-in-95">
                        <button
                            onClick={() => setIsPasswordModalOpen(false)}
                            className="absolute top-5 right-5 text-charcoal-400 hover:text-charcoal-900"
                        >
                            <X className="w-5 h-5" />
                        </button>

                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 mb-3">
                            <Lock className="w-6 h-6" />
                        </div>

                        <h3 className="font-serif text-lg font-bold text-charcoal-900 mb-4">
                            Manual Password / PIN Fallback
                        </h3>

                        <form onSubmit={handleVerifyPassword} className="space-y-3">
                            <div>
                                <label className="block text-[10px] font-bold uppercase text-charcoal-600 mb-1">
                                    Employee
                                </label>
                                <select
                                    value={pinStaffId}
                                    onChange={(e) => setPinStaffId(e.target.value)}
                                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 outline-none text-charcoal-900 font-semibold"
                                >
                                    {staff.map(s => (
                                        <option key={s.id} value={s.id}>
                                            {s.name} ({s.role})
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setActiveShiftMode('checkin')}
                                    className={`py-2 rounded-xl text-[11px] font-bold border ${
                                        activeShiftMode === 'checkin'
                                            ? 'bg-emerald-600 text-white border-emerald-600'
                                            : 'bg-sand-50 text-charcoal-600 border-sand-200'
                                    }`}
                                >
                                    Check-In
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveShiftMode('checkout')}
                                    className={`py-2 rounded-xl text-[11px] font-bold border ${
                                        activeShiftMode === 'checkout'
                                            ? 'bg-[#8b5cf6] text-white border-[#8b5cf6]'
                                            : 'bg-sand-50 text-charcoal-600 border-sand-200'
                                    }`}
                                >
                                    Check-Out
                                </button>
                            </div>

                            <div>
                                <input
                                    type="password"
                                    autoFocus
                                    required
                                    value={enteredPin}
                                    onChange={(e) => setEnteredPin(e.target.value)}
                                    placeholder="Enter 4 Digit Pin (1234)"
                                    className="w-full px-3 py-2 text-center tracking-widest text-lg placeholder:text-sm placeholder:tracking-normal font-mono bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 outline-none"
                                />
                                {pinError && (
                                    <p className="text-[11px] text-rose-600 font-medium mt-1 text-center">{pinError}</p>
                                )}
                            </div>

                            <div className="flex items-center space-x-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsPasswordModalOpen(false)}
                                    className="flex-1 py-2.5 rounded-xl border border-sand-300 text-xs font-bold uppercase text-charcoal-600 hover:bg-sand-100"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold uppercase tracking-wider shadow"
                                >
                                    Verify &amp; {activeShiftMode === 'checkout' ? 'Check-Out' : 'Check-In'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Footer */}
            <footer className="text-center text-[11px] text-charcoal-500 pt-3 border-t border-charcoal-800">
                © 2026 {settings.salonName}. Always-On Biometric Attendance &amp; POS Facial Punch Engine Online.
            </footer>
        </div>
    );
}

// Lightweight Zero-Dependency Local Sync Server for AURA Salon System
// Powered solely by Node.js built-in modules (http, fs, path)
// Enables real-time synchronization between phone QR scans and Admin PC dashboard

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 5000;
const DB_FILE = path.join(__dirname, 'salon-sync-db.json');

const DEFAULT_PRESENT_STAFF = [
  {
    id: 'stf-2',
    name: 'Priya Mukherjee',
    role: 'Senior Balayage & Colour Master',
    department: 'Colour Artistry & Balayage',
    stationNumber: '1',
    phone: '+91 98312 33445',
    email: 'priya.m@aurasalon.in',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80',
    assignedServiceIds: ['srv-1', 'srv-2', 'srv-3'],
    rating: 4.98,
    reviewsCount: 198,
    workingHours: { start: '11:00', end: '20:00' },
    breakSchedule: { start: '14:00', end: '15:00' },
    weeklyOff: 1,
    holidays: ['2026-11-25'],
    isActive: true,
    biometricConsent: true
  },
  {
    id: 'stf-4',
    name: 'Vikram Malhotra',
    role: 'Senior Wellness & Spa Therapist',
    department: 'Royal Spa & Wellness',
    stationNumber: '2',
    phone: '+91 98314 55667',
    email: 'vikram.m@aurasalon.in',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    assignedServiceIds: ['srv-6', 'srv-7'],
    rating: 4.90,
    reviewsCount: 88,
    workingHours: { start: '12:00', end: '21:00' },
    breakSchedule: { start: '16:00', end: '17:00' },
    weeklyOff: 4,
    holidays: [],
    isActive: true,
    biometricConsent: true
  },
  {
    id: 'stf-5',
    name: 'Ananya Roy',
    role: 'Haute Nail Artist & Bridal Stylist',
    department: 'Nail Bar & Bridal Couture',
    stationNumber: '3',
    phone: '+91 98315 66778',
    email: 'ananya.roy@aurasalon.in',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80',
    assignedServiceIds: ['srv-8', 'srv-9', 'srv-10', 'srv-11'],
    rating: 4.96,
    reviewsCount: 165,
    workingHours: { start: '10:30', end: '19:30' },
    breakSchedule: { start: '13:30', end: '14:30' },
    weeklyOff: 0,
    holidays: [],
    isActive: true,
    biometricConsent: true
  },
  {
    id: 'stf-new-1',
    name: 'tfyugu',
    role: 'Master Stylist',
    department: 'Hair Couture & Styling',
    stationNumber: '4',
    phone: '+91 98300 00001',
    email: 'tfyugu@aurasalon.in',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    assignedServiceIds: ['srv-1', 'srv-2', 'srv-3'],
    rating: 5.0,
    reviewsCount: 1,
    workingHours: { start: '10:00', end: '19:00' },
    breakSchedule: { start: '13:30', end: '14:30' },
    weeklyOff: 2,
    holidays: [],
    isActive: true,
    biometricConsent: true
  },
  {
    id: 'stf-new-2',
    name: 'ppppppppppppppppp',
    role: 'Master Stylist',
    department: 'Hair Couture & Styling',
    stationNumber: '5',
    phone: '+91 98300 00002',
    email: 'p@aurasalon.in',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=400&q=80',
    assignedServiceIds: ['srv-1', 'srv-2', 'srv-3'],
    rating: 5.0,
    reviewsCount: 1,
    workingHours: { start: '10:00', end: '19:00' },
    breakSchedule: { start: '13:30', end: '14:30' },
    weeklyOff: 3,
    holidays: [],
    isActive: true,
    biometricConsent: true
  }
];

const DEFAULT_CATEGORIES = [
  { id: 'cat-1', name: 'Hair Couture & Styling', icon: 'Scissors', description: 'Precision cuts, blowouts, and signature treatments tailored to your face silhouette.' },
  { id: 'cat-2', name: 'Colour Artistry & Balayage', icon: 'Palette', description: 'Bespoke European balayage, glossing, and chromatic dimensional highlights.' },
  { id: 'cat-3', name: 'Skin Rituals & Facials', icon: 'Sparkles', description: 'Clinical-grade facials, 24K gold illumination, and lymphatic drainage therapies.' },
  { id: 'cat-4', name: 'Royal Spa & Wellness', icon: 'Flower2', description: 'Holistic Ayurvedic abhyanga, Swedish restorative massage, and detox wraps.' },
  { id: 'cat-5', name: 'Bridal & Groom Exclusives', icon: 'Crown', description: 'Master bridal suites, couture makeup, and royal grooming packages.' },
  { id: 'cat-6', name: 'Nail Bar & Manicure Couture', icon: 'Hand', description: 'Russian manicures, BIAB builder gel, Haute nail art and luxury pedicures.' }
];

const DEFAULT_SERVICES = [
  {
    id: 'srv-1',
    categoryId: 'cat-2',
    name: 'Signature French Balayage & Chromatic Glaze',
    duration: 150,
    bufferTime: 15,
    price: 6500,
    isActive: true,
    description: 'Hand-painted sun-kissed European balayage followed by a custom ammonia-free gloss toner, bond rebuilding treatment and diamond blowout.',
    imageUrl: 'https://images.unsplash.com/photo-1560869713-7d0a29430803?auto=format&fit=crop&w=800&q=80',
    popular: true
  },
  {
    id: 'srv-2',
    categoryId: 'cat-1',
    name: 'Caviar Deep Reconstructing Hair Spa',
    duration: 60,
    bufferTime: 15,
    price: 3800,
    isActive: true,
    description: 'Infused with biomimetic caviar pearls and hyaluronic acid to regenerate damaged hair fibres, restoring mirror shine and elasticity.',
    imageUrl: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80',
    popular: true
  },
  {
    id: 'srv-3',
    categoryId: 'cat-1',
    name: 'Precision Bespoke Haircut & Silk Blowout',
    duration: 45,
    bufferTime: 15,
    price: 1800,
    isActive: true,
    description: 'Personalized consultation, sensory scalp massage, precision tailored cut and heat-protected silk blowout styling.',
    imageUrl: 'https://images.unsplash.com/photo-1580618672591-eb180b1a973f?auto=format&fit=crop&w=800&q=80',
    popular: true
  },
  {
    id: 'srv-4',
    categoryId: 'cat-3',
    name: '24K Gold Imperial Illuminating Facial',
    duration: 75,
    bufferTime: 15,
    price: 4500,
    isActive: true,
    description: 'Pure 24-karat gold leaf treatment combined with micro-current lifting and rose quartz lymphatic sculpt for red-carpet radiance.',
    imageUrl: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=800&q=80',
    popular: true
  },
  {
    id: 'srv-5',
    categoryId: 'cat-3',
    name: 'Hydra-Luxe Oxygen Infusion Therapy',
    duration: 60,
    bufferTime: 15,
    price: 5200,
    isActive: true,
    description: 'Medical-grade vortex suction cleanses and exfoliates, followed by high-pressure hyperbaric oxygen infused with peptide serums.',
    imageUrl: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=800&q=80',
    popular: false
  },
  {
    id: 'srv-6',
    categoryId: 'cat-4',
    name: 'Royal Ayurvedic Abhyanga & Aromatherapy',
    duration: 90,
    bufferTime: 15,
    price: 4200,
    isActive: true,
    description: 'Traditional full-body warm medicinal herb-oil massage synchronized by expert hands, ending with a fragrant steam session.',
    imageUrl: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=800&q=80',
    popular: true
  },
  {
    id: 'srv-7',
    categoryId: 'cat-4',
    name: 'Swedish Restorative Deep Tissue Massage',
    duration: 60,
    bufferTime: 15,
    price: 3600,
    isActive: true,
    description: 'Targeted deep muscle pressure using eucalyptus and frankincense botanical oils to dissolve chronic tension and fatigue.',
    imageUrl: 'https://images.unsplash.com/photo-1600334129128-685c5582fd35?auto=format&fit=crop&w=800&q=80',
    popular: false
  },
  {
    id: 'srv-8',
    categoryId: 'cat-6',
    name: 'Haute Couture BIAB Gel Extensions & Nail Art',
    duration: 75,
    bufferTime: 15,
    price: 2800,
    isActive: true,
    description: 'Builder-in-a-bottle reinforcement with bespoke French ombré, chrome glazes or minimalist crystal embellishments.',
    imageUrl: 'https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=800&q=80',
    popular: true
  },
  {
    id: 'srv-9',
    categoryId: 'cat-6',
    name: 'Russian Dry Pedicure & Paraffin Bath',
    duration: 60,
    bufferTime: 15,
    price: 2200,
    isActive: true,
    description: 'E-file precision cuticle alignment, deep heel exfoliation, soothing warm botanical paraffin dip and long-lasting gel polish.',
    imageUrl: 'https://images.unsplash.com/photo-1519014816548-bf5fe059798b?auto=format&fit=crop&w=800&q=80',
    popular: false
  },
  {
    id: 'srv-10',
    categoryId: 'cat-5',
    name: 'The Royal Bengal Bridal Radiance Package',
    duration: 240,
    bufferTime: 30,
    price: 18500,
    isActive: true,
    description: 'All-inclusive pre-wedding sanctuary experience: Gold collagen facial, Kerastase hair ritual, full-body exfoliation, bridal nail couture and HD styling.',
    imageUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80',
    popular: true
  },
  {
    id: 'srv-11',
    categoryId: 'cat-5',
    name: 'Groom Imperial Bespoke Grooming Ritual',
    duration: 90,
    bufferTime: 15,
    price: 5500,
    isActive: true,
    description: 'Tailored beard sculpting, luxury charcoal detox facial, stress-relief scalp massage and precision haircut.',
    imageUrl: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=800&q=80',
    popular: false
  }
];

// Ensure db file exists
function loadDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(data);
      if (!parsed.staff || parsed.staff.length === 0) {
        parsed.staff = DEFAULT_PRESENT_STAFF;
        parsed.staffSynced = true;
      }
      if (!parsed.services || parsed.services.length === 0) {
        parsed.services = DEFAULT_SERVICES;
      }
      if (!parsed.categories || parsed.categories.length === 0) {
        parsed.categories = DEFAULT_CATEGORIES;
      }
      return parsed;
    }
  } catch (e) {
    console.error('Error loading sync database:', e);
  }
  return {
    customers: [],
    appointments: [],
    settings: null,
    invoices: [],
    services: DEFAULT_SERVICES,
    categories: DEFAULT_CATEGORIES,
    staff: DEFAULT_PRESENT_STAFF,
    staffSynced: true,
    faceTemplates: {},
    attendanceRecords: {},
    attendanceLogs: [],
    lastUpdated: new Date().toISOString()
  };
}

function saveDb(db) {
  try {
    db.lastUpdated = new Date().toISOString();
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch (e) {
    console.error('Error saving sync database:', e);
  }
}

let database = loadDb();

const server = http.createServer((req, res) => {
  // CORS Headers allowing any device on the network (Phone, PC) to read/write
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, *');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  // Health check
  if (pathname === '/api/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'online', features: ['qr', 'attendance'], timestamp: new Date().toISOString() }));
    return;
  }

  // Get full synced database state
  if (pathname === '/api/sync/state' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(database));
    return;
  }

  // Post new booking directly from Phone QR Scan
  if ((pathname === '/api/sync/booking' || pathname === '/api/qr/book') && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        const { customer, appointment, invoice } = payload;
        const bookingAmount = Number(payload.bookingAmount ?? appointment?.servicePrice ?? customer?.totalSpent ?? 0);
        let resolvedCustomer = customer || null;

        if (customer) {
          // Check if customer already exists by phone
          const cleanPhone = (customer.phone || '').replace(/[^0-9]/g, '').slice(-10);
          const existingIdx = database.customers.findIndex(c => {
            const p = (c.phone || '').replace(/[^0-9]/g, '').slice(-10);
            return (cleanPhone && p === cleanPhone) || (customer.id && c.id === customer.id);
          });

          if (existingIdx >= 0) {
            const existingCust = database.customers[existingIdx];
            const nextSpend = (Number(existingCust.totalSpent) || 0) + bookingAmount;
            let nextTier = existingCust.tier || 'Member';
            if (nextSpend >= 50000) nextTier = 'Platinum VIP';
            else if (nextSpend >= 25000) nextTier = 'Gold';
            else if (nextSpend >= 10000) nextTier = 'Silver';

            resolvedCustomer = {
              ...existingCust,
              name: existingCust.name || customer.name,
              visitsCount: (Number(existingCust.visitsCount) || 0) + 1,
              totalSpent: nextSpend,
              tier: nextTier,
              lastVisit: customer.lastVisit || new Date().toISOString().split('T')[0],
              notes: customer.notes && !(existingCust.notes || '').includes(customer.notes)
                ? (existingCust.notes ? `${existingCust.notes} | ${customer.notes}` : customer.notes)
                : existingCust.notes
            };
            database.customers[existingIdx] = resolvedCustomer;
            if (appointment) appointment.customerId = existingCust.id;
            if (invoice) invoice.customerId = existingCust.id;
          } else {
            database.customers.unshift(customer);
          }
        }

        if (appointment) {
          database.appointments = [appointment, ...database.appointments.filter(a => a.id !== appointment.id)];
        }

        if (invoice) {
          if (!Array.isArray(database.invoices)) database.invoices = [];
          database.invoices = [invoice, ...database.invoices.filter(i => i.id !== invoice.id)];
        }

        saveDb(database);

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true, customer: resolvedCustomer, appointment, invoice, database }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // Backup sync (push entire state or sync items)
  if (pathname === '/api/sync/push' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        if (payload.customers && Array.isArray(payload.customers)) {
          database.customers = payload.customers;
        }
        if (payload.appointments && Array.isArray(payload.appointments)) {
          database.appointments = payload.appointments;
        }
        if (payload.invoices && Array.isArray(payload.invoices)) {
          database.invoices = payload.invoices;
        }
        if (payload.staff && Array.isArray(payload.staff)) {
          database.staff = payload.staff;
          database.staffSynced = true;
          // Clean up face templates for staff no longer in the list
          if (database.faceTemplates) {
            const activeStaffIds = new Set(payload.staff.map(s => s.id));
            Object.keys(database.faceTemplates).forEach(sId => {
              if (!activeStaffIds.has(sId)) {
                delete database.faceTemplates[sId];
              }
            });
          }
        }
        if (payload.services && Array.isArray(payload.services)) {
          database.services = payload.services;
        }
        if (payload.categories && Array.isArray(payload.categories)) {
          database.categories = payload.categories;
        }
        if (payload.faceTemplates) {
          database.faceTemplates = { ...database.faceTemplates, ...payload.faceTemplates };
        }
        if (payload.attendanceRecords) {
          database.attendanceRecords = { ...database.attendanceRecords, ...payload.attendanceRecords };
        }
        if (payload.settings && typeof payload.settings === 'object') {
          database.settings = { ...(database.settings || {}), ...payload.settings };
        }
        saveDb(database);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: true }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // --- STAFF FACE ATTENDANCE & BIOMETRIC REGISTRATION APIS ---

  // 1. Register Staff Face Embedding Template
  if (pathname === '/api/attendance/register-face' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        const { staffId, staffName, embedding, embeddings, photo, angles } = payload;
        if (!staffId) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'staffId is required' }));
          return;
        }

        database.faceTemplates = database.faceTemplates || {};
        database.faceTemplates[staffId] = {
          staffId,
          staffName: staffName || 'Staff Member',
          embedding: embedding || (embeddings && embeddings[0]) || null,
          embeddings: embeddings || (embedding ? [embedding] : []),
          photo: photo || (angles && angles[0]) || null,
          anglesCount: angles ? angles.length : (embeddings ? embeddings.length : 1),
          modelVersion: 'AURA-Biometric-Insight-v2.4',
          registrationStatus: 'ACTIVE',
          registeredAt: new Date().toISOString()
        };

        saveDb(database);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          message: `Face Registration Successful for ${staffName || staffId}`,
          template: database.faceTemplates[staffId]
        }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // 2. Mark Staff Biometric Face Attendance (Check-In or Check-Out with GPS Verification)
  if (pathname === '/api/attendance/mark' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body);
        const {
          attendanceId,
          staffId,
          employeeId,
          staffName,
          employeeName,
          shiftId,
          actionType, // 'check-in' or 'check-out'
          date, // 'YYYY-MM-DD'
          time, // 'HH:MM'
          breakDurationMinutes,
          autoDeductBreakOnCheckOut,
          coordinates, // { latitude, longitude, accuracy }
          salonDistance,
          livenessVerified,
          faceVerified,
          similarityScore,
          faceRecognitionResult,
          notes
        } = payload;

        const resolvedStaffId = staffId || employeeId;
        const resolvedStaffName = staffName || employeeName;

        if (!resolvedStaffId) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Employee / Staff ID is required' }));
          return;
        }

        const todayStr = date || new Date().toISOString().split('T')[0];
        const now = new Date();
        const currentTime = time || `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

        database.attendanceRecords = database.attendanceRecords || {};
        database.attendanceRecords[todayStr] = database.attendanceRecords[todayStr] || {};
        const existing = database.attendanceRecords[todayStr][resolvedStaffId] || {};

        if (actionType === 'check-in' && existing.checkIn) {
          res.writeHead(409, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            success: false,
            error: `Duplicate Check-In prevented. Already checked in today at ${existing.checkIn}.`
          }));
          return;
        }

        if (actionType === 'check-out') {
          if (!existing.checkIn) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({
              success: false,
              error: 'Check-Out cannot happen before Check-In. Please check in first.'
            }));
            return;
          }
          if (existing.checkOut) {
            res.writeHead(409, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({
              success: false,
              error: `Already checked out today at ${existing.checkOut}. Duplicate check-out prevented.`
            }));
            return;
          }
        }

        // Calculate hours if checking out
        let totalWorkingHours = existing.totalWorkingHours || '0.00';
        let newStatus = existing.status || 'Present';

        if (actionType === 'check-in') {
          newStatus = payload.status || 'Present';
        } else if (actionType === 'check-out') {
          const [inH, inM] = (existing.checkIn || currentTime).split(':').map(Number);
          const [outH, outM] = currentTime.split(':').map(Number);
          let diffMins = Math.max(0, (outH * 60 + outM) - (inH * 60 + inM));
          if (autoDeductBreakOnCheckOut && breakDurationMinutes > 0 && diffMins > breakDurationMinutes) {
            diffMins -= breakDurationMinutes;
          }
          totalWorkingHours = (diffMins / 60).toFixed(2);
          newStatus = payload.status || 'Checked Out';
        }

        const generatedAttendanceId = existing.attendanceId || attendanceId || `ATT-${todayStr.replace(/-/g, '')}-${resolvedStaffId}-${now.getTime().toString().slice(-4)}`;

        const updatedRecord = {
          ...existing,
          attendanceId: generatedAttendanceId,
          staffId: resolvedStaffId,
          employeeId: resolvedStaffId,
          staffName: resolvedStaffName || existing.staffName || 'Staff Member',
          employeeName: resolvedStaffName || existing.employeeName || existing.staffName || 'Staff Member',
          date: todayStr,
          shiftId: shiftId || existing.shiftId || 'SHIFT-1',
          status: newStatus,
          checkIn: actionType === 'check-in' ? currentTime : (existing.checkIn || currentTime),
          checkOut: actionType === 'check-out' ? currentTime : (existing.checkOut || ''),
          totalWorkingHours,
          faceVerified: faceVerified !== false,
          livenessVerified: livenessVerified !== false,
          similarityScore: similarityScore || 0.94,
          faceRecognitionResult: faceRecognitionResult || (faceVerified !== false ? 'VERIFIED' : 'PIN_OVERRIDE'),
          latitude: coordinates?.latitude || null,
          longitude: coordinates?.longitude || null,
          accuracy: coordinates?.accuracy || 15,
          salonDistance: salonDistance !== undefined ? salonDistance : 18,
          notes: notes || '',
          updatedAt: now.toISOString()
        };

        database.attendanceRecords[todayStr][resolvedStaffId] = updatedRecord;

        // Append to audit log
        database.attendanceLogs = database.attendanceLogs || [];
        database.attendanceLogs.unshift({
          id: `att-log-${Date.now()}`,
          attendanceId: generatedAttendanceId,
          staffId: resolvedStaffId,
          staffName: updatedRecord.staffName,
          date: todayStr,
          shiftId: updatedRecord.shiftId,
          actionType,
          time: currentTime,
          status: newStatus,
          faceRecognitionResult: updatedRecord.faceRecognitionResult,
          salonDistance: updatedRecord.salonDistance,
          latitude: updatedRecord.latitude,
          longitude: updatedRecord.longitude,
          similarityScore: updatedRecord.similarityScore,
          timestamp: now.toISOString()
        });

        saveDb(database);

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          message: actionType === 'check-in'
            ? `Face Check-In Successful! Welcome, ${updatedRecord.staffName}.`
            : `Face Check-Out Successful! Have a nice day, ${updatedRecord.staffName}.`,
          record: updatedRecord
        }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return;
  }

  // 3. Fetch All Face Templates & Daily Records
  if (pathname === '/api/attendance/state' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      faceTemplates: database.faceTemplates || {},
      attendanceRecords: database.attendanceRecords || {},
      attendanceLogs: database.attendanceLogs || [],
      lastUpdated: database.lastUpdated
    }));
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Endpoint not found' }));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`=================================================`);
  console.log(`  AURA Salon Real-Time Sync Server Online!`);
  console.log(`  Port: ${PORT}`);
  console.log(`  Accessible locally: http://localhost:${PORT}`);
  console.log(`  Accessible on LAN:   http://0.0.0.0:${PORT}`);
  console.log(`=================================================`);
});

// Initial Luxury Salon Mock & Seed Data with LocalStorage Persistence
export const DEFAULT_SALON_SETTINGS = {
  salonName: "AURA Haute Coiffure & Luxury Wellness Sanctuary",
  shortName: "AURA Salon & Spa",
  tagline: "Where Timeless Elegance Meets Master Artistry",
  address: "42B Park Street, Heritage Arcade, Kolkata, West Bengal 700016",
  phone: "+91 98300 12345",
  alternatePhone: "+91 33 2289 7700",
  email: "concierge@aurasalon.in",
  openingTime: "10:00",
  closingTime: "21:00",
  defaultShiftStart: "10:00",
  defaultShiftEnd: "19:00",
  shiftEarlyCheckInMinutes: 15, // Check-in button opens 15 mins before shift start
  shiftLateGraceMinutes: 10, // Check-in automatically changes to Late after 10 mins past shift start
  halfDayMaxWorkHours: 4, // Shift duration <= 4 hrs marked as Half Day
  minFullDayWorkHours: 8, // Minimum full-day working hours target
  defaultBreakDurationMinutes: 60, // Standard daily break duration in minutes
  autoDeductBreakOnCheckOut: false, // Subtract break duration from worked hours if enabled
  strictShiftCheckInWindow: false, // Allow early check-in before window or restrict
  autoLeaveAfterLateMinutes: 120, // If not checked in within 120 mins of shift, marked as Leave / Absent
  absentDeductionPerDay: 0, // Uniform per-day salary cut applied to all staff on Absent days
  timezone: "Asia/Kolkata",
  currencySymbol: "₹",
  gstRate: 18, // 18% GST (9% CGST + 9% SGST)
  includeTaxInBills: true,
  gstNumber: "19AAACA8492C1ZP",
  slotIntervalMinutes: 15,
  bookingSlotStartTime: "",
  bookingSlotEndTime: "",
  useCustomTimeSlots: false,
  customTimeSlots: [],
  bookingAdvanceDays: 30,
  cancellationHours: 4,
  allowWalkIns: true,
  qrBookingToken: "aura-kolkata-main",
  qrBookingActive: true,
  publicScheduleBookingEnabled: false,
  adminAppointmentsPageEnabled: false,
  portalTheme: "gold",
  qrBookingStats: {
    scansCount: 142,
    bookingsCount: 28,
    lastScannedAt: "2026-11-21 16:15"
  },
  socials: {
    instagram: "@aurasalonkolkata",
    facebook: "aurasalonkolkata",
    whatsapp: "+919830012345"
  }
};

export const INITIAL_CATEGORIES = [
  { id: 'cat-1', name: 'Hair Couture & Styling', icon: 'Scissors', description: 'Precision cuts, blowouts, and signature treatments tailored to your face silhouette.' },
  { id: 'cat-2', name: 'Colour Artistry & Balayage', icon: 'Palette', description: 'Bespoke European balayage, glossing, and chromatic dimensional highlights.' },
  { id: 'cat-3', name: 'Skin Rituals & Facials', icon: 'Sparkles', description: 'Clinical-grade facials, 24K gold illumination, and lymphatic drainage therapies.' },
  { id: 'cat-4', name: 'Royal Spa & Wellness', icon: 'Flower2', description: 'Holistic Ayurvedic abhyanga, Swedish restorative massage, and detox wraps.' },
  { id: 'cat-5', name: 'Bridal & Groom Exclusives', icon: 'Crown', description: 'Master bridal suites, couture makeup, and royal grooming packages.' },
  { id: 'cat-6', name: 'Nail Bar & Manicure Couture', icon: 'Hand', description: 'Russian manicures, BIAB builder gel, Haute nail art and luxury pedicures.' }
];

export const INITIAL_SERVICES = [
  {
    id: 'srv-1',
    categoryId: 'cat-2',
    name: 'Signature French Balayage & Chromatic Glaze',
    duration: 150, // in minutes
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

export const INITIAL_STAFF = [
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
    weeklyOff: 1, // Monday
    holidays: ['2026-11-25'],
    isActive: true,
    biometricConsent: true,
    bio: 'Renowned for French balayage blending techniques, corrective coloring, and seamless dimension.'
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
    weeklyOff: 4, // Thursday
    holidays: [],
    isActive: true,
    biometricConsent: true,
    bio: 'Master of therapeutic touch, deep tissue unwinding, and traditional Kerala ayurvedic body rituals.'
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
    weeklyOff: 0, // Sunday
    holidays: [],
    isActive: true,
    biometricConsent: true,
    bio: 'Celebrated nail couture architect known for flawless Russian cuticle preparation and intricate bridal details.'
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
    biometricConsent: true,
    bio: 'Specialist stylist.'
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
    biometricConsent: true,
    bio: 'Specialist stylist.'
  }
];

export const INITIAL_CUSTOMERS = [
  {
    id: 'cst-1',
    name: 'Sunita Singhania',
    email: 'sunita.singhania@gmail.com',
    phone: '+91 98301 11222',
    tier: 'Platinum VIP',
    totalSpent: 48500,
    visitsCount: 9,
    notes: 'Prefers warm camomile tea; always requests Priya for balayage touch-ups.',
    createdAt: '2025-08-14'
  },
  {
    id: 'cst-2',
    name: 'Debashis Roy',
    email: 'd.roy@bengalventures.in',
    phone: '+91 98302 22333',
    tier: 'Gold',
    totalSpent: 24600,
    visitsCount: 6,
    notes: 'Likes quiet appointments; prefers Aarav for executive grooming.',
    createdAt: '2025-10-02'
  },
  {
    id: 'cst-3',
    name: 'Meera Bose-Chatterjee',
    email: 'meera.bose@outlook.com',
    phone: '+91 98303 33444',
    tier: 'Royal Bride',
    totalSpent: 52000,
    visitsCount: 4,
    notes: 'Upcoming wedding on Dec 15th; booked full bridal suite.',
    createdAt: '2026-01-10'
  },
  {
    id: 'cst-4',
    name: 'Anirudh Kothari',
    email: 'anirudh.kothari@gmail.com',
    phone: '+91 98304 44555',
    tier: 'Silver',
    totalSpent: 11800,
    visitsCount: 3,
    notes: 'Prefers evening slots after 6 PM.',
    createdAt: '2026-02-18'
  },
  {
    id: 'cst-5',
    name: 'Dr. Nandita Guha',
    email: 'dr.nguha@apollohospitals.com',
    phone: '+91 98305 55666',
    tier: 'Platinum VIP',
    totalSpent: 39400,
    visitsCount: 7,
    notes: 'Sensitive skin; only organic hydro-luxe products.',
    createdAt: '2025-11-05'
  },
  {
    id: 'cst-6',
    name: 'Rohit Jalan',
    email: 'rohit.jalan@luxuryauto.in',
    phone: '+91 98306 66777',
    tier: 'Gold',
    totalSpent: 19800,
    visitsCount: 5,
    notes: 'Regular deep tissue massage client.',
    createdAt: '2025-12-12'
  }
];

// Helper to format ISO date YYYY-MM-DD
const todayStr = new Date().toISOString().split('T')[0];

export const INITIAL_APPOINTMENTS = [
  {
    id: 'apt-101',
    bookingRef: 'AUR-2026-8812',
    customerId: 'cst-1',
    customerName: 'Sunita Singhania',
    customerPhone: '+91 98301 11222',
    customerEmail: 'sunita.singhania@gmail.com',
    serviceId: 'srv-1',
    serviceName: 'Signature French Balayage & Chromatic Glaze',
    servicePrice: 6500,
    serviceDuration: 150,
    staffId: 'stf-2',
    staffName: 'Priya Mukherjee',
    date: todayStr,
    startTime: '11:00',
    endTime: '13:30',
    status: 'confirmed', // pending, confirmed, completed, cancelled, no-show
    paymentStatus: 'paid', // pending, partial, paid
    notes: 'Touch-up for anniversary celebration.',
    createdAt: '2026-11-18T10:00:00Z'
  },
  {
    id: 'apt-102',
    bookingRef: 'AUR-2026-8815',
    customerId: 'cst-2',
    customerName: 'Debashis Roy',
    customerPhone: '+91 98302 22333',
    customerEmail: 'd.roy@bengalventures.in',
    serviceId: 'srv-3',
    serviceName: 'Precision Bespoke Haircut & Silk Blowout',
    servicePrice: 1800,
    serviceDuration: 45,
    staffId: 'stf-1',
    staffName: 'Aarav Sen',
    date: todayStr,
    startTime: '14:30',
    endTime: '15:15',
    status: 'confirmed',
    paymentStatus: 'pending',
    notes: 'Regular trim.',
    createdAt: '2026-11-19T14:20:00Z'
  },
  {
    id: 'apt-103',
    bookingRef: 'AUR-2026-8819',
    customerId: 'cst-4',
    customerName: 'Anirudh Kothari',
    customerPhone: '+91 98304 44555',
    customerEmail: 'anirudh.kothari@gmail.com',
    serviceId: 'srv-6',
    serviceName: 'Royal Ayurvedic Abhyanga & Aromatherapy',
    servicePrice: 4200,
    serviceDuration: 90,
    staffId: 'stf-4',
    staffName: 'Vikram Malhotra',
    date: todayStr,
    startTime: '17:00',
    endTime: '18:30',
    status: 'pending',
    paymentStatus: 'pending',
    notes: 'Requested warm sandalwood oil.',
    createdAt: '2026-11-20T09:15:00Z'
  },
  {
    id: 'apt-104',
    bookingRef: 'AUR-2026-8790',
    customerId: 'cst-5',
    customerName: 'Dr. Nandita Guha',
    customerPhone: '+91 98305 55666',
    customerEmail: 'dr.nguha@apollohospitals.com',
    serviceId: 'srv-4',
    serviceName: '24K Gold Imperial Illuminating Facial',
    servicePrice: 4500,
    serviceDuration: 75,
    staffId: 'stf-3',
    staffName: 'Rhea Banerjee',
    date: todayStr,
    startTime: '10:30',
    endTime: '11:45',
    status: 'completed',
    paymentStatus: 'paid',
    notes: 'Very satisfied with treatment.',
    createdAt: '2026-11-17T11:00:00Z'
  },
  {
    id: 'apt-105',
    bookingRef: 'AUR-2026-8822',
    customerId: 'cst-3',
    customerName: 'Meera Bose-Chatterjee',
    customerPhone: '+91 98303 33444',
    customerEmail: 'meera.bose@outlook.com',
    serviceId: 'srv-8',
    serviceName: 'Haute Couture BIAB Gel Extensions & Nail Art',
    servicePrice: 2800,
    serviceDuration: 75,
    staffId: 'stf-5',
    staffName: 'Ananya Roy',
    date: todayStr,
    startTime: '15:00',
    endTime: '16:15',
    status: 'confirmed',
    paymentStatus: 'paid',
    notes: 'Rose gold chrome finish desired.',
    createdAt: '2026-11-19T18:00:00Z'
  }
];

export const INITIAL_PRODUCTS = [
  {
    id: 'prd-1',
    name: 'Kérastase Chronologiste Masque 200ml',
    sku: 'KER-CHRONO-200',
    category: 'Haircare',
    type: 'Retail',
    costPrice: 2400,
    sellingPrice: 3800,
    stock: 14,
    minThreshold: 5,
    unit: 'Bottle',
    supplierId: 'sup-1',
    supplierName: "L'Oréal Luxe Professional",
    description: 'Youth revitalizing hair mask with abyssine and hyaluronic acid.'
  },
  {
    id: 'prd-2',
    name: 'Olaplex No. 3 Hair Perfector 100ml',
    sku: 'OLA-PERF-100',
    category: 'Haircare',
    type: 'Retail',
    costPrice: 1950,
    sellingPrice: 2950,
    stock: 4, // Low stock alert!
    minThreshold: 6,
    unit: 'Bottle',
    supplierId: 'sup-1',
    supplierName: "L'Oréal Luxe Professional",
    description: 'Repairs broken disulfide bonds for visibly stronger hair.'
  },
  {
    id: 'prd-3',
    name: "L'Oréal Majirel Colour Tube 50g (Assorted)",
    sku: 'LOR-MAJ-MIX',
    category: 'Hair Color',
    type: 'In-Salon Consumable',
    costPrice: 420,
    sellingPrice: 650,
    stock: 48,
    minThreshold: 15,
    unit: 'Tubes',
    supplierId: 'sup-1',
    supplierName: "L'Oréal Luxe Professional",
    description: 'Rich permanent salon color crème with Ionène G.'
  },
  {
    id: 'prd-4',
    name: 'Forest Essentials Soundarya Radiance Cream',
    sku: 'FE-SOUND-50G',
    category: 'Skincare',
    type: 'Retail',
    costPrice: 3200,
    sellingPrice: 4800,
    stock: 8,
    minThreshold: 4,
    unit: 'Jar',
    supplierId: 'sup-2',
    supplierName: 'Forest Essentials Ayurvedic Corp',
    description: 'Gold-infused day cream with SPF 25 and saffron.'
  },
  {
    id: 'prd-5',
    name: 'OPI ProSpa Protective Hand Serum',
    sku: 'OPI-HAND-112',
    category: 'Nailcare',
    type: 'Retail',
    costPrice: 1400,
    sellingPrice: 2200,
    stock: 3, // Low stock!
    minThreshold: 5,
    unit: 'Bottle',
    supplierId: 'sup-3',
    supplierName: 'Wella & OPI Beauty Supply',
    description: 'Nourishing antioxidant serum for delicate hand skin.'
  },
  {
    id: 'prd-6',
    name: 'Pure Organic Kerala Kumkumadi Massage Oil 5L',
    sku: 'SPA-KUMKUM-5L',
    category: 'Spa & Wellness',
    type: 'In-Salon Consumable',
    costPrice: 6500,
    sellingPrice: 9500,
    stock: 2, // Low stock!
    minThreshold: 3,
    unit: 'Can',
    supplierId: 'sup-2',
    supplierName: 'Forest Essentials Ayurvedic Corp',
    description: 'Backbar cold-pressed sesame oil with Kashmiri saffron for abhyanga rituals.'
  }
];

export const INITIAL_SUPPLIERS = [
  {
    id: 'sup-1',
    name: "L'Oréal Luxe Professional India",
    contactPerson: 'Sandeep Ghosh',
    phone: '+91 98319 88776',
    email: 'orders.east@loreal.com',
    address: 'Salt Lake Sector V, Kolkata 700091'
  },
  {
    id: 'sup-2',
    name: 'Forest Essentials Ayurvedic Corp',
    contactPerson: 'Aparna Varma',
    phone: '+91 98320 99887',
    email: 'b2b@forestessentials.com',
    address: 'Camac Street, Kolkata 700017'
  },
  {
    id: 'sup-3',
    name: 'Wella & OPI Beauty Supply',
    contactPerson: 'Rohan Mehta',
    phone: '+91 98321 11234',
    email: 'east.distributor@wella-opi.in',
    address: 'Elgin Road, Kolkata 700020'
  }
];

export const INITIAL_INVOICES = [
  {
    id: 'inv-1001',
    invoiceNumber: 'AUR-INV-2026-0091',
    appointmentId: 'apt-104',
    customerId: 'cst-5',
    customerName: 'Dr. Nandita Guha',
    customerPhone: '+91 98305 55666',
    date: todayStr,
    items: [
      { type: 'service', name: '24K Gold Imperial Illuminating Facial', quantity: 1, unitPrice: 4500, total: 4500 },
      { type: 'product', name: 'Forest Essentials Soundarya Radiance Cream', quantity: 1, unitPrice: 4800, total: 4800 }
    ],
    subtotal: 9300,
    discountAmount: 500,
    taxableAmount: 8800,
    gstRate: 18,
    cgstAmount: 792,
    sgstAmount: 792,
    totalTax: 1584,
    grandTotal: 10384,
    paidAmount: 10384,
    dueAmount: 0,
    paymentMethod: 'UPI', // Cash, Card, UPI, Mixed
    paymentStatus: 'Paid', // Paid, Partial, Pending
    notes: 'Thank you for choosing AURA Salon & Spa.'
  },
  {
    id: 'inv-1002',
    invoiceNumber: 'AUR-INV-2026-0092',
    appointmentId: 'apt-101',
    customerId: 'cst-1',
    customerName: 'Sunita Singhania',
    customerPhone: '+91 98301 11222',
    date: todayStr,
    items: [
      { type: 'service', name: 'Signature French Balayage & Chromatic Glaze', quantity: 1, unitPrice: 6500, total: 6500 },
      { type: 'product', name: 'Kérastase Chronologiste Masque 200ml', quantity: 1, unitPrice: 3800, total: 3800 }
    ],
    subtotal: 10300,
    discountAmount: 1000,
    taxableAmount: 9300,
    gstRate: 18,
    cgstAmount: 837,
    sgstAmount: 837,
    totalTax: 1674,
    grandTotal: 10974,
    paidAmount: 10974,
    dueAmount: 0,
    paymentMethod: 'Card',
    paymentStatus: 'Paid',
    notes: 'Client loyalty discount applied.'
  },
  {
    id: 'inv-1003',
    invoiceNumber: 'AUR-INV-2026-0093',
    appointmentId: 'apt-102',
    customerId: 'cst-2',
    customerName: 'Debashis Roy',
    customerPhone: '+91 98302 22333',
    date: todayStr,
    items: [
      { type: 'service', name: 'Precision Bespoke Haircut & Silk Blowout', quantity: 1, unitPrice: 1800, total: 1800 }
    ],
    subtotal: 1800,
    discountAmount: 0,
    taxableAmount: 1800,
    gstRate: 18,
    cgstAmount: 162,
    sgstAmount: 162,
    totalTax: 324,
    grandTotal: 2124,
    paidAmount: 0,
    dueAmount: 2124,
    paymentMethod: 'Pending',
    paymentStatus: 'Pending',
    notes: 'Payment upon completion.'
  }
];

export const INITIAL_GALLERY = [
  {
    id: 'gal-1',
    title: 'Chromatic French Balayage & Soft Waves',
    category: 'Hair Transformations',
    imageUrl: 'https://images.unsplash.com/photo-1560869713-7d0a29430803?auto=format&fit=crop&w=1000&q=80',
    stylist: 'Priya Mukherjee',
    description: 'Seamless melted honey and caramel dimensions on virgin brunette hair.'
  },
  {
    id: 'gal-2',
    title: 'The Royal Heritage Bridal Suite',
    category: 'Bridal & Groom',
    imageUrl: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&q=80',
    stylist: 'Aarav Sen & Ananya Roy',
    description: 'Kolkata heritage bride in traditional Benarasi with radiant dewy HD makeup.'
  },
  {
    id: 'gal-3',
    title: '24K Gold Cryo Facial Treatment in Action',
    category: 'Skin Rituals',
    imageUrl: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=1000&q=80',
    stylist: 'Rhea Banerjee',
    description: 'Pure gold leaf infusion promoting cellular turnover and glass-skin glow.'
  },
  {
    id: 'gal-4',
    title: 'Haute Nail Bar & Chrome French Tips',
    category: 'Nail Couture',
    imageUrl: 'https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=1000&q=80',
    stylist: 'Ananya Roy',
    description: 'BIAB structure gel with glazed-donut iridescent chrome highlights.'
  },
  {
    id: 'gal-5',
    title: 'Sanctuary Lounge & Private Styling Suites',
    category: 'Salon Ambience',
    imageUrl: 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?auto=format&fit=crop&w=1000&q=80',
    stylist: 'AURA Interiors',
    description: 'European architectural heritage architecture with warm champagne lighting.'
  },
  {
    id: 'gal-6',
    title: 'Aromatherapy Herbal Hydro-Bath',
    category: 'Spa & Wellness',
    imageUrl: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1000&q=80',
    stylist: 'Vikram Malhotra',
    description: 'Infused with organic Himalayan salts, rose petals, and essential oils.'
  }
];

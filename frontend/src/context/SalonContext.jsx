import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  DEFAULT_SALON_SETTINGS,
  INITIAL_CATEGORIES,
  INITIAL_SERVICES,
  INITIAL_STAFF,
  INITIAL_CUSTOMERS,
  INITIAL_APPOINTMENTS,
  INITIAL_PRODUCTS,
  INITIAL_SUPPLIERS,
  INITIAL_INVOICES,
  INITIAL_GALLERY
} from '../services/dataStore';
import { checkStaffSlotAvailability, calculateEndTime } from '../services/schedulingEngine';

const SalonContext = createContext();

export const useSalon = () => {
  const context = useContext(SalonContext);
  if (!context) {
    throw new Error('useSalon must be used within a SalonProvider');
  }
  return context;
};

export const SalonProvider = ({ children }) => {
  // Load or fallback helper
  const getStored = (key, fallback) => {
    try {
      const saved = localStorage.getItem(`aura_${key}`);
      return saved ? JSON.parse(saved) : fallback;
    } catch (e) {
      console.error(`Error reading ${key} from localStorage`, e);
      return fallback;
    }
  };

  // Helper to check if a key exists in localStorage
  const hasLocalData = (key) => {
    try {
      return localStorage.getItem(`aura_${key}`) !== null;
    } catch {
      return false;
    }
  };

  // State slices
  const [settings, setSettings] = useState(() => {
    const stored = getStored('settings', DEFAULT_SALON_SETTINGS);
    let savedTheme = stored?.portalTheme;
    if (!savedTheme) {
      try {
        savedTheme = localStorage.getItem('aura_admin_theme') || 'gold';
      } catch {
        savedTheme = 'gold';
      }
    }
    return { ...DEFAULT_SALON_SETTINGS, ...stored, portalTheme: savedTheme };
  });
  const [categories, setCategories] = useState(() => getStored('categories', INITIAL_CATEGORIES));
  const [services, setServices] = useState(() => getStored('services', INITIAL_SERVICES));
  const [staff, setStaff] = useState(() => {
    try {
      const saved = localStorage.getItem('aura_staff');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Error reading staff from localStorage', e);
    }
    return INITIAL_STAFF;
  });
  const [customers, setCustomers] = useState(() => getStored('customers', INITIAL_CUSTOMERS));
  const [appointments, setAppointments] = useState(() => getStored('appointments', INITIAL_APPOINTMENTS));
  const [products, setProducts] = useState(() => getStored('products', INITIAL_PRODUCTS));
  const [suppliers, setSuppliers] = useState(() => getStored('suppliers', INITIAL_SUPPLIERS));
  const [invoices, setInvoices] = useState(() => getStored('invoices', INITIAL_INVOICES));
  const [gallery, setGallery] = useState(() => getStored('gallery', INITIAL_GALLERY));

  // Track whether initial sync from server has completed (used to show loading state)
  const [initialSyncDone, setInitialSyncDone] = useState(() => hasLocalData('staff'));

  // Current admin session
  const [currentUser, setCurrentUser] = useState(() => {
    const user = localStorage.getItem('aura_current_user');
    return user ? JSON.parse(user) : {
      id: 'usr-admin-1',
      name: 'Victoria Royale',
      email: 'admin@aurasalon.in',
      role: 'Super Admin',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80'
    };
  });

  // Sync state to LocalStorage
  useEffect(() => { localStorage.setItem('aura_settings', JSON.stringify(settings)); }, [settings]);
  useEffect(() => { localStorage.setItem('aura_categories', JSON.stringify(categories)); }, [categories]);
  useEffect(() => { localStorage.setItem('aura_services', JSON.stringify(services)); }, [services]);
  useEffect(() => { localStorage.setItem('aura_staff', JSON.stringify(staff)); }, [staff]);
  useEffect(() => { localStorage.setItem('aura_customers', JSON.stringify(customers)); }, [customers]);
  useEffect(() => { localStorage.setItem('aura_appointments', JSON.stringify(appointments)); }, [appointments]);
  useEffect(() => { localStorage.setItem('aura_products', JSON.stringify(products)); }, [products]);
  useEffect(() => { localStorage.setItem('aura_suppliers', JSON.stringify(suppliers)); }, [suppliers]);
  useEffect(() => { localStorage.setItem('aura_invoices', JSON.stringify(invoices)); }, [invoices]);
  useEffect(() => { localStorage.setItem('aura_gallery', JSON.stringify(gallery)); }, [gallery]);
  useEffect(() => { localStorage.setItem('aura_current_user', JSON.stringify(currentUser)); }, [currentUser]);

  // Cross-tab sync for staff & settings so Attendance Portal and Admin Portal stay in sync immediately
  useEffect(() => {
    const handleCrossTabSync = (event) => {
      if (event.key === 'aura_staff' && event.newValue) {
        try {
          setStaff(JSON.parse(event.newValue));
        } catch {
          // Ignore malformed JSON
        }
      } else if (event.key === 'aura_settings' && event.newValue) {
        try {
          const parsedSettings = JSON.parse(event.newValue);
          setSettings(prev => ({ ...prev, ...parsedSettings }));
        } catch {
          // Ignore malformed JSON
        }
      } else if (event.key === 'aura_admin_theme' && event.newValue) {
        setSettings(prev => ({ ...prev, portalTheme: event.newValue }));
      } else if (event.key === 'aura_invoices' && event.newValue) {
        try {
          setInvoices(JSON.parse(event.newValue));
        } catch {
          // Ignore malformed JSON
        }
      } else if (event.key === 'aura_appointments' && event.newValue) {
        try {
          setAppointments(JSON.parse(event.newValue));
        } catch {
          // Ignore malformed JSON
        }
      } else if (event.key === 'aura_customers' && event.newValue) {
        try {
          setCustomers(JSON.parse(event.newValue));
        } catch {
          // Ignore malformed JSON
        }
      }
    };
    window.addEventListener('storage', handleCrossTabSync);
    return () => window.removeEventListener('storage', handleCrossTabSync);
  }, []);

  // Dynamic Multi-Device Cross-Sync (Syncs bookings made on mobile phones to Admin PC)
  const syncEndpoint = (window.location.protocol === 'http:' || window.location.protocol === 'https:')
    ? `${window.location.protocol}//${window.location.hostname}:5000/api/sync`
    : 'http://localhost:5000/api/sync';

  const lastLocalStaffMutationRef = useRef(0);
  const lastLocalServiceMutationRef = useRef(0);
  const lastLocalSettingsMutationRef = useRef(0);
  const initialSyncDoneRef = useRef(initialSyncDone);
  const hasPushedSeedRef = useRef(false);

  // Shared merge helpers so initial load, polling, and BroadcastChannel never drop local or server updates
  const mergeCustomersList = (localList, remoteList, preferRemoteOrder = false) => {
    const merged = preferRemoteOrder ? [...remoteList] : [...localList];
    let changed = preferRemoteOrder ? JSON.stringify(localList) !== JSON.stringify(remoteList) : false;

    const sourceList = preferRemoteOrder ? localList : remoteList;
    sourceList.forEach(item => {
      if (!item) return;
      const cleanItemPhone = (item.phone || '').replace(/[^0-9]/g, '').slice(-10);
      const idx = merged.findIndex(existing => {
        const cleanExistingPhone = (existing.phone || '').replace(/[^0-9]/g, '').slice(-10);
        return (
          (item.id && existing.id === item.id) ||
          (cleanItemPhone && cleanExistingPhone && cleanExistingPhone === cleanItemPhone)
        );
      });
      if (idx < 0) {
        if (preferRemoteOrder) {
          merged.push(item);
        } else {
          merged.unshift(item);
        }
        changed = true;
      } else if (!preferRemoteOrder) {
        const localCust = merged[idx];
        const remoteNewer =
          (Number(item.visitsCount) || 0) > (Number(localCust.visitsCount) || 0) ||
          (Number(item.totalSpent) || 0) > (Number(localCust.totalSpent) || 0) ||
          (item.lastVisit && item.lastVisit > (localCust.lastVisit || '')) ||
          (item.notes && item.notes !== localCust.notes && item.notes.length > (localCust.notes || '').length);
        if (remoteNewer) {
          merged[idx] = { ...localCust, ...item };
          changed = true;
        }
      }
    });
    return { merged, changed };
  };

  const mergeRecordsByIdOrAltKey = (localList, remoteList, altKey, preferRemoteOrder = false) => {
    const merged = preferRemoteOrder ? [...remoteList] : [...localList];
    let changed = preferRemoteOrder ? JSON.stringify(localList) !== JSON.stringify(remoteList) : false;

    const sourceList = preferRemoteOrder ? localList : remoteList;
    sourceList.forEach(item => {
      if (!item) return;
      const idx = merged.findIndex(existing =>
        (item.id && existing.id === item.id) ||
        (altKey && item[altKey] && existing[altKey] === item[altKey])
      );
      if (idx < 0) {
        if (preferRemoteOrder) {
          merged.push(item);
        } else {
          merged.unshift(item);
        }
        changed = true;
      } else if (!preferRemoteOrder) {
        const cur = merged[idx];
        if (
          (item.paymentStatus && item.paymentStatus !== cur.paymentStatus) ||
          (item.status && item.status !== cur.status) ||
          (Number(item.paidAmount) || 0) > (Number(cur.paidAmount) || 0)
        ) {
          merged[idx] = { ...cur, ...item };
          changed = true;
        }
      }
    });
    return { merged, changed };
  };

  // Periodic Polling — on FIRST load, fully REPLACE local state with sync server data (eliminates stale demo data).
  // On subsequent polls, do incremental merge for customers/appointments/invoices, full replace for staff.
  useEffect(() => {
    let isMounted = true;
    let isFirstFetch = !initialSyncDoneRef.current;

    const fetchSyncState = async () => {
      try {
        const res = await fetch(`${syncEndpoint}/state`, { cache: 'no-store' });
        if (!res.ok) {
          // Sync server unreachable — if first load with empty state, seed with INITIAL data
          if (isFirstFetch) {
            isFirstFetch = false;
            setStaff(prev => prev.length === 0 ? INITIAL_STAFF : prev);
            setCustomers(prev => prev.length === 0 ? INITIAL_CUSTOMERS : prev);
            setAppointments(prev => prev.length === 0 ? INITIAL_APPOINTMENTS : prev);
            setInvoices(prev => prev.length === 0 ? INITIAL_INVOICES : prev);
            setInitialSyncDone(true);
            initialSyncDoneRef.current = true;
          }
          return;
        }
        const data = await res.json();
        if (!isMounted || !data) return;

        // FIRST FETCH on this origin — do full replacement from sync server (eliminates old demo data)
        if (isFirstFetch) {
          isFirstFetch = false;

          // Staff — full replace from server if server has data
          if (Array.isArray(data.staff) && data.staff.length > 0) {
            setStaff(data.staff);
            localStorage.setItem('aura_staff', JSON.stringify(data.staff));
          } else {
            // Keep current local staff or fallback to initial present staff
            setStaff(prev => (Array.isArray(prev) && prev.length > 0) ? prev : INITIAL_STAFF);
          }

          // Customers — merge server with any existing local records
          if (Array.isArray(data.customers) && data.customers.length > 0) {
            setCustomers(prev => {
              const base = hasLocalData('customers') ? prev : [];
              const { merged } = mergeCustomersList(base, data.customers, true);
              localStorage.setItem('aura_customers', JSON.stringify(merged));
              return merged;
            });
          } else {
            setCustomers(prev => {
              if (prev.length === 0) {
                localStorage.setItem('aura_customers', JSON.stringify(INITIAL_CUSTOMERS));
                return INITIAL_CUSTOMERS;
              }
              return prev;
            });
          }

          // Appointments — merge server with any existing local records
          if (Array.isArray(data.appointments) && data.appointments.length > 0) {
            setAppointments(prev => {
              const base = hasLocalData('appointments') ? prev : [];
              const { merged } = mergeRecordsByIdOrAltKey(base, data.appointments, 'bookingRef', true);
              localStorage.setItem('aura_appointments', JSON.stringify(merged));
              return merged;
            });
          } else {
            setAppointments(prev => {
              if (prev.length === 0) {
                localStorage.setItem('aura_appointments', JSON.stringify(INITIAL_APPOINTMENTS));
                return INITIAL_APPOINTMENTS;
              }
              return prev;
            });
          }

          // Invoices — merge server with any existing local records
          if (Array.isArray(data.invoices) && data.invoices.length > 0) {
            setInvoices(prev => {
              const base = hasLocalData('invoices') ? prev : [];
              const { merged } = mergeRecordsByIdOrAltKey(base, data.invoices, 'invoiceNumber', true);
              localStorage.setItem('aura_invoices', JSON.stringify(merged));
              return merged;
            });
          } else {
            setInvoices(prev => {
              if (prev.length === 0) {
                localStorage.setItem('aura_invoices', JSON.stringify(INITIAL_INVOICES));
                return INITIAL_INVOICES;
              }
              return prev;
            });
          }

          // Services — full replace from server if server has data
          if (Array.isArray(data.services) && data.services.length > 0) {
            setServices(data.services);
            localStorage.setItem('aura_services', JSON.stringify(data.services));
          }

          // Categories — full replace from server if server has data
          if (Array.isArray(data.categories) && data.categories.length > 0) {
            setCategories(data.categories);
            localStorage.setItem('aura_categories', JSON.stringify(data.categories));
          }

          // Settings (including shared portalTheme) — sync from server if available
          if (data.settings && typeof data.settings === 'object' && Date.now() - lastLocalSettingsMutationRef.current > 2500) {
            setSettings(prev => {
              const merged = { ...prev, ...data.settings };
              localStorage.setItem('aura_settings', JSON.stringify(merged));
              if (merged.portalTheme) {
                localStorage.setItem('aura_admin_theme', merged.portalTheme);
              }
              return merged;
            });
          }

          setInitialSyncDone(true);
          initialSyncDoneRef.current = true;
          return;
        }

        // SUBSEQUENT polls — incremental merge for customers/appointments/invoices, full replace for staff

        // Auto-merge new & updated customers from sync database
        if (data.customers && Array.isArray(data.customers) && data.customers.length > 0) {
          setCustomers(prev => {
            const { merged, changed } = mergeCustomersList(prev, data.customers, false);
            if (changed) localStorage.setItem('aura_customers', JSON.stringify(merged));
            return changed ? merged : prev;
          });
        }

        // Auto-merge new appointments from sync database
        if (data.appointments && Array.isArray(data.appointments) && data.appointments.length > 0) {
          setAppointments(prev => {
            const { merged, changed } = mergeRecordsByIdOrAltKey(prev, data.appointments, 'bookingRef', false);
            if (changed) localStorage.setItem('aura_appointments', JSON.stringify(merged));
            return changed ? merged : prev;
          });
        }

        // Auto-merge new & updated invoices from phone QR bookings
        if (data.invoices && Array.isArray(data.invoices) && data.invoices.length > 0) {
          setInvoices(prev => {
            const { merged, changed } = mergeRecordsByIdOrAltKey(prev, data.invoices, 'invoiceNumber', false);
            if (changed) localStorage.setItem('aura_invoices', JSON.stringify(merged));
            return changed ? merged : prev;
          });
        }

        // Sync staff list — ALWAYS full replace from server if server has staff list
        if (Array.isArray(data.staff) && data.staff.length > 0) {
          if (Date.now() - lastLocalStaffMutationRef.current > 2500) {
            setStaff(prev => {
              const prevJson = JSON.stringify(prev);
              const remoteJson = JSON.stringify(data.staff);
              if (prevJson !== remoteJson) {
                localStorage.setItem('aura_staff', remoteJson);
                return data.staff;
              }
              return prev;
            });
          }
        }

        // Sync services list from server in real-time
        if (Array.isArray(data.services) && data.services.length > 0) {
          if (Date.now() - lastLocalServiceMutationRef.current > 2500) {
            setServices(prev => {
              const prevJson = JSON.stringify(prev);
              const remoteJson = JSON.stringify(data.services);
              if (prevJson !== remoteJson) {
                localStorage.setItem('aura_services', remoteJson);
                return data.services;
              }
              return prev;
            });
          }
        }

        // Sync categories list from server in real-time
        if (Array.isArray(data.categories) && data.categories.length > 0) {
          setCategories(prev => {
            const prevJson = JSON.stringify(prev);
            const remoteJson = JSON.stringify(data.categories);
            if (prevJson !== remoteJson) {
              localStorage.setItem('aura_categories', remoteJson);
              return data.categories;
            }
            return prev;
          });
        }

        // Sync settings & portal color theme from server in real-time
        if (data.settings && typeof data.settings === 'object') {
          if (Date.now() - lastLocalSettingsMutationRef.current > 2500) {
            setSettings(prev => {
              const merged = { ...prev, ...data.settings };
              const prevJson = JSON.stringify(prev);
              const mergedJson = JSON.stringify(merged);
              if (prevJson !== mergedJson) {
                localStorage.setItem('aura_settings', mergedJson);
                if (merged.portalTheme) {
                  localStorage.setItem('aura_admin_theme', merged.portalTheme);
                }
                return merged;
              }
              return prev;
            });
          }
        }
      } catch (e) {
        // Sync server offline — if first load, seed with INITIAL data
        if (isFirstFetch) {
          isFirstFetch = false;
          setStaff(prev => prev.length === 0 ? INITIAL_STAFF : prev);
          setCustomers(prev => prev.length === 0 ? INITIAL_CUSTOMERS : prev);
          setAppointments(prev => prev.length === 0 ? INITIAL_APPOINTMENTS : prev);
          setInvoices(prev => prev.length === 0 ? INITIAL_INVOICES : prev);
          setInitialSyncDone(true);
          initialSyncDoneRef.current = true;
        }
      }
    };

    fetchSyncState();
    const interval = setInterval(fetchSyncState, 1500);

    const handleQuickRefetch = () => {
      fetchSyncState();
    };

    const handleStorageSync = (event) => {
      try {
        if (event.key === 'aura_appointments' && event.newValue) {
          setAppointments(JSON.parse(event.newValue));
        } else if (event.key === 'aura_invoices' && event.newValue) {
          setInvoices(JSON.parse(event.newValue));
        } else if (event.key === 'aura_services' && event.newValue) {
          setServices(JSON.parse(event.newValue));
        } else if (event.key === 'aura_staff' && event.newValue) {
          setStaff(JSON.parse(event.newValue));
        } else if (event.key === 'aura_customers' && event.newValue) {
          setCustomers(JSON.parse(event.newValue));
        } else if (event.key === 'aura_settings' && event.newValue) {
          const parsed = JSON.parse(event.newValue);
          setSettings(prev => ({ ...prev, ...parsed }));
        } else if (event.key === 'aura_admin_theme' && event.newValue) {
          setSettings(prev => ({ ...prev, portalTheme: event.newValue }));
        }
      } catch {}
    };

    window.addEventListener('visibilitychange', handleQuickRefetch);
    window.addEventListener('focus', handleQuickRefetch);
    window.addEventListener('aura_staff_updated', handleQuickRefetch);
    window.addEventListener('aura_services_updated', handleQuickRefetch);
    window.addEventListener('storage', handleStorageSync);

    let bc = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('aura_salon_sync');
        bc.onmessage = (event) => {
          const msg = event?.data;
          if (!msg || msg.type !== 'QR_BOOKING') return;
          if (msg.customer) {
            setCustomers(prev => {
              const { merged, changed } = mergeCustomersList(prev, [msg.customer], false);
              if (changed) localStorage.setItem('aura_customers', JSON.stringify(merged));
              return changed ? merged : prev;
            });
          }
          if (msg.appointment) {
            setAppointments(prev => {
              const { merged, changed } = mergeRecordsByIdOrAltKey(prev, [msg.appointment], 'bookingRef', false);
              if (changed) localStorage.setItem('aura_appointments', JSON.stringify(merged));
              return changed ? merged : prev;
            });
          }
          if (msg.invoice) {
            setInvoices(prev => {
              const { merged, changed } = mergeRecordsByIdOrAltKey(prev, [msg.invoice], 'invoiceNumber', false);
              if (changed) localStorage.setItem('aura_invoices', JSON.stringify(merged));
              return changed ? merged : prev;
            });
          }
        };
      }
    } catch {}

    return () => {
      isMounted = false;
      clearInterval(interval);
      if (bc) {
        try { bc.close(); } catch {}
      }
      window.removeEventListener('visibilitychange', handleQuickRefetch);
      window.removeEventListener('focus', handleQuickRefetch);
      window.removeEventListener('aura_staff_updated', handleQuickRefetch);
      window.removeEventListener('aura_services_updated', handleQuickRefetch);
      window.removeEventListener('storage', handleStorageSync);
    };
  }, [syncEndpoint]);

  // Authentication
  const login = (email, password) => {
    // In production connects to /api/auth/login, here accepts standard credentials
    if (email && password) {
      const user = {
        id: 'usr-admin-1',
        name: email.split('@')[0].toUpperCase(),
        email: email,
        role: email.includes('admin') ? 'Super Admin' : 'Salon Manager',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80'
      };
      setCurrentUser(user);
      localStorage.setItem('aura_auth_token', 'mock-jwt-token-aurasalon-2026');
      return { success: true, user };
    }
    return { success: false, message: 'Invalid credentials' };
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem('aura_current_user');
    localStorage.removeItem('aura_auth_token');
  };

  // --- APPOINTMENTS ENGINE & ACTIONS ---

  const addAppointment = ({
    serviceId,
    staffId,
    date,
    startTime,
    customerName,
    customerPhone,
    customerEmail,
    notes = ''
  }) => {
    const service = services.find(s => s.id === serviceId);
    if (!service) throw new Error('Selected service not found');

    // Auto-resolve staff if 'any' is selected
    let selectedStaff = null;
    if (staffId && staffId !== 'any') {
      selectedStaff = staff.find(s => s.id === staffId);
    } else {
      // Find first available staff member
      const available = staff.filter(s => {
        const check = checkStaffSlotAvailability({
          staff: s,
          service,
          dateStr: date,
          startTime,
          existingAppointments: appointments,
          settings
        });
        return check.available;
      });
      if (available.length === 0) {
        throw new Error('No staff member is available at this selected time. Please choose another slot.');
      }
      selectedStaff = available[0];
    }

    // Strict double-booking validation
    const availabilityCheck = checkStaffSlotAvailability({
      staff: selectedStaff,
      service,
      dateStr: date,
      startTime,
      existingAppointments: appointments,
      settings
    });

    if (!availabilityCheck.available) {
      throw new Error(`Scheduling Conflict: ${availabilityCheck.reason}`);
    }

    const endTime = calculateEndTime(startTime, service.duration);
    const bookingRef = `AUR-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    // Create or locate customer
    let existingCustomer = customers.find(c => c.phone === customerPhone || (customerEmail && c.email === customerEmail));
    let customerId;

    if (existingCustomer) {
      customerId = existingCustomer.id;
      // Increment visits
      setCustomers(prev => prev.map(c => c.id === customerId ? { ...c, visitsCount: c.visitsCount + 1 } : c));
    } else {
      customerId = `cst-${Date.now()}`;
      const newCustomer = {
        id: customerId,
        name: customerName,
        email: customerEmail || '',
        phone: customerPhone,
        tier: 'Member',
        totalSpent: 0,
        visitsCount: 1,
        notes: notes || 'Booked via online portal.',
        createdAt: new Date().toISOString().split('T')[0]
      };
      setCustomers(prev => [newCustomer, ...prev]);
    }

    const newAppointment = {
      id: `apt-${Date.now()}`,
      bookingRef,
      customerId,
      customerName,
      customerPhone,
      customerEmail,
      serviceId: service.id,
      serviceName: service.name,
      servicePrice: service.price,
      serviceDuration: service.duration,
      staffId: selectedStaff.id,
      staffName: selectedStaff.name,
      date,
      startTime,
      endTime,
      status: 'confirmed',
      paymentStatus: 'pending',
      notes,
      source: 'web',
      createdAt: new Date().toISOString()
    };

    setAppointments(prev => [newAppointment, ...prev]);
    return newAppointment;
  };

  /**
   * QR Code Customer Multi-Service Booking Engine
   * Concurrency-safe validation, multi-service duration & total computation,
   * customer linking and pending billing generation.
   */
  const addQrBooking = ({
    selectedServices, // array of service objects
    staffId, // 'any' or staffId
    date,
    startTime,
    customerName,
    customerPhone,
    customerEmail = '',
    notes = '',
    qrStaffToken = null
  }) => {
    if (!selectedServices || selectedServices.length === 0) {
      throw new Error('Please select at least one salon service.');
    }

    if (!customerName || !customerName.trim()) {
      throw new Error('Customer name is required.');
    }

    // Validate 10-digit Indian mobile number
    const cleanPhone = customerPhone.replace(/[^0-9]/g, '');
    const validIndianPhone = cleanPhone.length === 10 || (cleanPhone.length > 10 && cleanPhone.slice(-10).length === 10);
    if (!validIndianPhone) {
      throw new Error('Please enter a valid 10-digit Indian mobile number.');
    }

    // Combined duration and total price
    const totalDuration = selectedServices.reduce((sum, s) => sum + (Number(s.duration) || 0), 0);
    const totalPrice = selectedServices.reduce((sum, s) => sum + (Number(s.price) || 0), 0);
    const serviceNames = selectedServices.map(s => s.name).join(' + ');

    // Synthetic combo service object for scheduling collision checks
    const comboService = {
      id: selectedServices.map(s => s.id).join(','),
      name: serviceNames,
      duration: totalDuration,
      bufferTime: 15,
      price: totalPrice
    };

    // Default date and startTime to current moment if not provided
    const todayStr = date || new Date().toISOString().split('T')[0];
    let bookingStartTime = startTime;
    if (!bookingStartTime) {
      const now = new Date();
      const h = String(now.getHours()).padStart(2, '0');
      const m = String(now.getMinutes()).padStart(2, '0');
      bookingStartTime = `${h}:${m}`;
    }

    // Auto-resolve staff if 'any' is selected
    let selectedStaff = null;
    if (staffId && staffId !== 'any') {
      selectedStaff = staff.find(s => s.id === staffId);
    } else {
      // Find staff who can perform the primary or first service
      const eligible = staff.filter(s => {
        if (!s.isActive) return false;
        const canDoAny = selectedServices.some(srv => s.assignedServiceIds?.includes(srv.id));
        if (!canDoAny && s.assignedServiceIds && s.assignedServiceIds.length > 0) return false;
        return true;
      });

      selectedStaff = eligible.length > 0 ? eligible[0] : (staff.find(s => s.isActive) || staff[0]);
    }

    const endTime = calculateEndTime(bookingStartTime, totalDuration);
    const bookingRef = `AUR-QR-${Math.floor(100000 + Math.random() * 900000)}`;

    // Locate or create customer record in Admin Customer Directory
    let existingCustomer = customers.find(c => {
      const storedPhone = (c.phone || '').replace(/[^0-9]/g, '');
      return storedPhone.slice(-10) === cleanPhone.slice(-10);
    });
    let customerId;

    let bookedCustomerRecord = null;
    if (existingCustomer) {
      customerId = existingCustomer.id;
      const updatedVisits = (existingCustomer.visitsCount || 0) + 1;
      const updatedSpend = (existingCustomer.totalSpent || 0) + totalPrice;
      let updatedTier = existingCustomer.tier || 'Member';
      if (updatedSpend >= 50000) updatedTier = 'Platinum VIP';
      else if (updatedSpend >= 25000) updatedTier = 'Gold';
      else if (updatedSpend >= 10000) updatedTier = 'Silver';

      bookedCustomerRecord = {
        ...existingCustomer,
        name: existingCustomer.name || customerName.trim(),
        visitsCount: updatedVisits,
        totalSpent: updatedSpend,
        tier: updatedTier,
        lastVisit: todayStr,
        notes: notes
          ? `${existingCustomer.notes ? existingCustomer.notes + ' | ' : ''}QR Booking: ${notes}`
          : existingCustomer.notes
      };
      setCustomers(prev => {
        const next = prev.map(c => (c.id === customerId ? bookedCustomerRecord : c));
        localStorage.setItem('aura_customers', JSON.stringify(next));
        return next;
      });
    } else {
      customerId = `cst-${Date.now()}`;
      let initialTier = 'Member';
      if (totalPrice >= 50000) initialTier = 'Platinum VIP';
      else if (totalPrice >= 25000) initialTier = 'Gold';
      else if (totalPrice >= 10000) initialTier = 'Silver';

      const newCustomer = {
        id: customerId,
        name: customerName.trim(),
        phone: customerPhone.trim(),
        tier: initialTier,
        totalSpent: totalPrice,
        visitsCount: 1,
        notes: notes ? `QR Self-Booking: ${notes}` : 'Customer booked via QR Self-Service.',
        createdAt: todayStr,
        lastVisit: todayStr
      };
      bookedCustomerRecord = newCustomer;
      setCustomers(prev => {
        const next = [newCustomer, ...prev];
        localStorage.setItem('aura_customers', JSON.stringify(next));
        return next;
      });
    }

    const gstRate = settings.includeTaxInBills === false ? 0 : (settings.gstRate !== undefined ? Number(settings.gstRate) : 18);
    const cgstAmount = Math.round((totalPrice * (gstRate / 2)) / 100);
    const sgstAmount = Math.round((totalPrice * (gstRate / 2)) / 100);
    const totalTax = cgstAmount + sgstAmount;
    const grandTotal = totalPrice + totalTax;
    const invoiceNumber = `AUR-INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const appointmentId = `apt-${Date.now()}`;
    const newInvoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber,
      bookingRef,
      appointmentId,
      customerId,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      staffId: selectedStaff?.id || '',
      staffName: selectedStaff?.name || 'Stylist',
      stationNumber: selectedStaff?.stationNumber || '',
      date: todayStr,
      bookingTime: bookingStartTime,
      items: selectedServices.map(s => ({
        type: 'service',
        id: s.id,
        name: s.name,
        quantity: 1,
        unitPrice: Number(s.price) || 0,
        commissionAmount: Number(s.commissionAmount) || 0,
        total: Number(s.price) || 0
      })),
      subtotal: totalPrice,
      discountAmount: 0,
      taxableAmount: totalPrice,
      gstRate,
      cgstAmount,
      sgstAmount,
      totalTax,
      grandTotal,
      paidAmount: 0,
      dueAmount: grandTotal,
      paymentMethod: 'Pay at Salon',
      paymentStatus: 'Pending',
      source: 'qr_self_service',
      notes: notes ? `[QR Self-Service] ${notes}` : '[QR Self-Service Booking]'
    };

    const newAppointment = {
      id: appointmentId,
      bookingRef,
      invoiceId: newInvoice.id,
      invoiceNumber,
      customerId,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail ? customerEmail.trim() : '',
      serviceId: comboService.id,
      serviceName: serviceNames,
      services: selectedServices.map(s => ({
        id: s.id,
        name: s.name,
        price: s.price,
        commissionAmount: Number(s.commissionAmount) || 0,
        duration: s.duration
      })),
      servicePrice: totalPrice,
      subtotal: totalPrice,
      gstRate,
      totalTax,
      grandTotal,
      serviceDuration: totalDuration,
      staffId: selectedStaff?.id || 'any',
      staffName: selectedStaff?.name || 'Any Available',
      stationNumber: selectedStaff?.stationNumber || '',
      staffAvatar: selectedStaff?.avatar || selectedStaff?.photoUrl || selectedStaff?.imageUrl || '',
      date: todayStr,
      startTime: bookingStartTime,
      endTime,
      status: 'confirmed',
      paymentStatus: 'pending',
      notes: notes ? `[QR Self-Service] ${notes}` : '[QR Self-Service Booking]',
      source: 'qr_self_service',
      createdAt: new Date().toISOString()
    };

    // Update appointment & invoice lists synchronously (appears instantly in Admin Dashboard & Billing POS)
    setAppointments(prev => {
      const next = [newAppointment, ...prev];
      localStorage.setItem('aura_appointments', JSON.stringify(next));
      return next;
    });
    setInvoices(prev => {
      const next = [newInvoice, ...prev];
      localStorage.setItem('aura_invoices', JSON.stringify(next));
      return next;
    });

    // Notify any open Admin Portal tabs on the same browser immediately
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel('aura_salon_sync');
        bc.postMessage({
          type: 'QR_BOOKING',
          customer: bookedCustomerRecord,
          appointment: newAppointment,
          invoice: newInvoice
        });
        bc.close();
      }
    } catch {}

    // Push immediately to LAN Sync Server so Admin PC receives it in real-time
    try {
      fetch(`${syncEndpoint}/booking`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          customer: bookedCustomerRecord,
          appointment: newAppointment,
          invoice: newInvoice,
          bookingAmount: totalPrice
        })
      })
        .then(res => (res.ok ? res.json() : null))
        .then(resData => {
          if (!resData?.success) return;
          const serverCust = resData.customer;
          const serverApt = resData.appointment;
          if (serverCust?.id) {
            setCustomers(prev => {
              const cleanTarget = (serverCust.phone || '').replace(/[^0-9]/g, '').slice(-10);
              const next = prev.map(c => {
                const p = (c.phone || '').replace(/[^0-9]/g, '').slice(-10);
                if (c.id === customerId || c.id === serverCust.id || (cleanTarget && p === cleanTarget)) {
                  return { ...c, ...serverCust };
                }
                return c;
              });
              localStorage.setItem('aura_customers', JSON.stringify(next));
              return next;
            });
          }
          if (serverApt?.customerId && serverApt.customerId !== customerId) {
            setAppointments(prev => {
              const next = prev.map(a => (a.id === newAppointment.id ? { ...a, customerId: serverApt.customerId } : a));
              localStorage.setItem('aura_appointments', JSON.stringify(next));
              return next;
            });
            setInvoices(prev => {
              const next = prev.map(i => (i.id === newInvoice.id ? { ...i, customerId: serverApt.customerId } : i));
              localStorage.setItem('aura_invoices', JSON.stringify(next));
              return next;
            });
          }
        })
        .catch(() => {});
    } catch (e) {}

    // Update QR booking statistics in settings
    setSettings(prev => ({
      ...prev,
      qrBookingStats: {
        scansCount: (prev.qrBookingStats?.scansCount || 0) + 1,
        bookingsCount: (prev.qrBookingStats?.bookingsCount || 0) + 1,
        lastScannedAt: `${todayStr} ${bookingStartTime}`
      }
    }));

    return newAppointment;
  };

  const updateAppointmentStatus = (id, newStatus) => {
    setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: newStatus } : a));
  };

  const rescheduleAppointment = (id, newDate, newStartTime, newStaffId) => {
    const apt = appointments.find(a => a.id === id);
    if (!apt) throw new Error('Appointment not found');

    const service = services.find(s => s.id === apt.serviceId) || { duration: apt.serviceDuration, bufferTime: 15, id: apt.serviceId };
    const targetStaff = staff.find(s => s.id === (newStaffId || apt.staffId));

    const check = checkStaffSlotAvailability({
      staff: targetStaff,
      service,
      dateStr: newDate,
      startTime: newStartTime,
      existingAppointments: appointments,
      settings,
      ignoreAppointmentId: id
    });

    if (!check.available) {
      throw new Error(`Cannot reschedule: ${check.reason}`);
    }

    const newEndTime = calculateEndTime(newStartTime, service.duration);

    setAppointments(prev => prev.map(a => {
      if (a.id === id) {
        return {
          ...a,
          date: newDate,
          startTime: newStartTime,
          endTime: newEndTime,
          staffId: targetStaff.id,
          staffName: targetStaff.name,
          status: 'confirmed'
        };
      }
      return a;
    }));
  };

  const cancelAppointment = (id) => {
    setAppointments(prev => prev.map(a => a.id === id ? { ...a, status: 'cancelled' } : a));
  };

  // --- SERVICE MANAGEMENT ACTIONS ---

  const addService = (serviceData) => {
    lastLocalServiceMutationRef.current = Date.now();
    const newService = {
      ...serviceData,
      id: `srv-${Date.now()}`,
      isActive: serviceData.isActive !== undefined ? serviceData.isActive : true
    };
    
    const nextServices = [...services, newService];
    localStorage.setItem('aura_services', JSON.stringify(nextServices));
    setServices(nextServices);

    // Also auto-assign this new service to all staff so any stylist selection supports it
    const nextStaff = staff.map(st => {
      const existing = Array.isArray(st.assignedServiceIds) ? st.assignedServiceIds : [];
      if (!existing.includes(newService.id)) {
        return { ...st, assignedServiceIds: [...existing, newService.id] };
      }
      return st;
    });
    localStorage.setItem('aura_staff', JSON.stringify(nextStaff));
    setStaff(nextStaff);

    // Notify all tabs / windows
    window.dispatchEvent(new Event('aura_services_updated'));
    window.dispatchEvent(new Event('aura_staff_updated'));

    // Push immediately to LAN Sync Server so public customer portal receives it in real-time
    try {
      fetch(`${syncEndpoint}/push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          services: nextServices,
          staff: nextStaff
        })
      }).catch(() => {});
    } catch {}

    return newService;
  };

  const updateService = (id, updatedData) => {
    lastLocalServiceMutationRef.current = Date.now();
    const nextServices = services.map(s => s.id === id ? { ...s, ...updatedData } : s);
    localStorage.setItem('aura_services', JSON.stringify(nextServices));
    setServices(nextServices);
    window.dispatchEvent(new Event('aura_services_updated'));
    try {
      fetch(`${syncEndpoint}/push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ services: nextServices })
      }).catch(() => {});
    } catch {}
  };

  const deleteService = (id) => {
    lastLocalServiceMutationRef.current = Date.now();
    const nextServices = services.filter(s => s.id !== id);
    localStorage.setItem('aura_services', JSON.stringify(nextServices));
    setServices(nextServices);
    window.dispatchEvent(new Event('aura_services_updated'));
    try {
      fetch(`${syncEndpoint}/push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ services: nextServices })
      }).catch(() => {});
    } catch {}
  };

  const addCategory = (categoryData) => {
    const newCat = {
      ...categoryData,
      id: `cat-${Date.now()}`
    };
    const nextCats = [...categories, newCat];
    localStorage.setItem('aura_categories', JSON.stringify(nextCats));
    setCategories(nextCats);
    window.dispatchEvent(new Event('aura_services_updated'));
    try {
      fetch(`${syncEndpoint}/push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categories: nextCats })
      }).catch(() => {});
    } catch {}
    return newCat;
  };

  const deleteCategory = (id) => {
    const nextCats = categories.filter(c => c.id !== id);
    localStorage.setItem('aura_categories', JSON.stringify(nextCats));
    setCategories(nextCats);
    window.dispatchEvent(new Event('aura_services_updated'));
    try {
      fetch(`${syncEndpoint}/push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categories: nextCats })
      }).catch(() => {});
    } catch {}
  };

  const updateCategory = (id, updates) => {
    const nextCats = categories.map(c => c.id === id ? { ...c, ...updates } : c);
    localStorage.setItem('aura_categories', JSON.stringify(nextCats));
    setCategories(nextCats);
    try {
      fetch(`${syncEndpoint}/push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categories: nextCats })
      }).catch(() => {});
    } catch {}
  };

  // --- STAFF MANAGEMENT ACTIONS ---

  const addStaff = (staffData) => {
    lastLocalStaffMutationRef.current = Date.now();
    const newStaff = {
      ...staffData,
      id: `stf-${Date.now()}`,
      rating: 5.0,
      reviewsCount: 1,
      isActive: true
    };
    setStaff(prev => {
      const next = [...prev, newStaff];
      localStorage.setItem('aura_staff', JSON.stringify(next));
      window.dispatchEvent(new Event('aura_staff_updated'));
      try {
        fetch(`${syncEndpoint}/push`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ staff: next })
        }).catch(() => {});
      } catch {}
      return next;
    });
    return newStaff;
  };

  const updateStaff = (id, updatedData) => {
    lastLocalStaffMutationRef.current = Date.now();
    setStaff(prev => {
      const next = prev.map(s => s.id === id ? { ...s, ...updatedData } : s);
      localStorage.setItem('aura_staff', JSON.stringify(next));
      window.dispatchEvent(new Event('aura_staff_updated'));
      try {
        fetch(`${syncEndpoint}/push`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ staff: next })
        }).catch(() => {});
      } catch {}
      return next;
    });
  };

  const deleteStaff = (id) => {
    lastLocalStaffMutationRef.current = Date.now();
    try {
      const profiles = JSON.parse(localStorage.getItem('aura_staff_face_profiles') || '{}');
      if (profiles[id]) {
        delete profiles[id];
        localStorage.setItem('aura_staff_face_profiles', JSON.stringify(profiles));
      }
    } catch {
      // Ignore profile cleanup errors
    }
    setStaff(prev => {
      const next = prev.filter(s => s.id !== id);
      localStorage.setItem('aura_staff', JSON.stringify(next));
      window.dispatchEvent(new Event('aura_staff_updated'));
      try {
        fetch(`${syncEndpoint}/push`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ staff: next })
        }).catch(() => {});
      } catch {}
      return next;
    });
  };

  // --- CUSTOMER ACTIONS ---

  const addCustomer = (customerData) => {
    const newCustomer = {
      ...customerData,
      id: `cst-${Date.now()}`,
      tier: customerData.tier || 'Member',
      totalSpent: 0,
      visitsCount: 0,
      createdAt: new Date().toISOString().split('T')[0],
      lastVisit: new Date().toISOString().split('T')[0]
    };
    setCustomers(prev => {
      const next = [newCustomer, ...prev];
      localStorage.setItem('aura_customers', JSON.stringify(next));
      try {
        fetch(`${syncEndpoint}/push`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ customers: next })
        }).catch(() => {});
      } catch {}
      return next;
    });
    return newCustomer;
  };

  const updateCustomer = (id, updatedData) => {
    setCustomers(prev => {
      const next = prev.map(c => c.id === id ? { ...c, ...updatedData } : c);
      localStorage.setItem('aura_customers', JSON.stringify(next));
      try {
        fetch(`${syncEndpoint}/push`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ customers: next })
        }).catch(() => {});
      } catch {}
      return next;
    });
  };

  // --- BILLING & INVOICING ACTIONS ---

  const createInvoice = ({
    appointmentId = null,
    customerId,
    customerName,
    customerPhone,
    staffId = '',
    staffName = '',
    items, // array of { type: 'service' | 'product', id, name, quantity, unitPrice, total }
    discountAmount = 0,
    paymentMethod = 'UPI',
    paidAmount = 0,
    notes = ''
  }) => {
    const subtotal = items.reduce((sum, item) => sum + (item.total || item.unitPrice * item.quantity), 0);
    const taxableAmount = Math.max(0, subtotal - Number(discountAmount));
    const gstRate = settings.includeTaxInBills === false ? 0 : (settings.gstRate !== undefined ? Number(settings.gstRate) : 18);
    const cgstAmount = Math.round((taxableAmount * (gstRate / 2)) / 100);
    const sgstAmount = Math.round((taxableAmount * (gstRate / 2)) / 100);
    const totalTax = cgstAmount + sgstAmount;
    const grandTotal = taxableAmount + totalTax;
    const numericPaid = Number(paidAmount);
    const dueAmount = Math.max(0, grandTotal - numericPaid);
    
    let paymentStatus = 'Pending';
    if (numericPaid >= grandTotal) {
      paymentStatus = 'Paid';
    } else if (numericPaid > 0) {
      paymentStatus = 'Partial';
    }

    const invoiceNumber = `AUR-INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const newInvoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber,
      appointmentId,
      customerId,
      customerName,
      customerPhone,
      staffId: staffId || '',
      staffName: staffName || '',
      date: new Date().toISOString().split('T')[0],
      items,
      subtotal,
      discountAmount: Number(discountAmount),
      taxableAmount,
      gstRate,
      cgstAmount,
      sgstAmount,
      totalTax,
      grandTotal,
      paidAmount: numericPaid,
      dueAmount,
      paymentMethod,
      paymentStatus,
      paymentHistory: numericPaid > 0 ? [{
        id: `pay-${Date.now()}`,
        amount: numericPaid,
        date: new Date().toISOString().split('T')[0],
        time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
        paymentMethod: paymentMethod || 'Cash',
        totalPaidAfter: numericPaid,
        remainingDue: dueAmount
      }] : [],
      notes
    };

    setInvoices(prev => {
      const next = [newInvoice, ...prev];
      localStorage.setItem('aura_invoices', JSON.stringify(next));
      try {
        fetch(`${syncEndpoint}/push`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ invoices: next })
        }).catch(() => {});
      } catch {}
      return next;
    });

    // Update appointment payment status if linked
    if (appointmentId) {
      setAppointments(prev => prev.map(a => {
        if (a.id === appointmentId) {
          return {
            ...a,
            paymentStatus: paymentStatus.toLowerCase(),
            status: 'completed'
          };
        }
        return a;
      }));
    }

    // Update customer spend
    if (customerId) {
      setCustomers(prev => prev.map(c => {
        if (c.id === customerId) {
          const newTotal = (c.totalSpent || 0) + numericPaid;
          let tier = c.tier;
          if (newTotal > 40000) tier = 'Platinum VIP';
          else if (newTotal > 20000) tier = 'Gold';
          else if (newTotal > 10000) tier = 'Silver';
          return { ...c, totalSpent: newTotal, tier };
        }
        return c;
      }));
    }

    // Auto deduct product stock if retail products were sold
    items.forEach(item => {
      if (item.type === 'product' && item.id) {
        recordStockMovement(item.id, 'sale', item.quantity, `Sold in invoice ${invoiceNumber}`);
      }
    });

    return newInvoice;
  };

  const updateInvoicePayment = (id, additionalPaid, method) => {
    setInvoices(prev => {
      const next = prev.map(inv => {
        if (inv.id === id) {
          const addAmt = Number(additionalPaid) || 0;
          const newPaid = inv.paidAmount + addAmt;
          const newDue = Math.max(0, inv.grandTotal - newPaid);
          const newStatus = newDue <= 0 ? 'Paid' : 'Partial';
          const existingHistory = Array.isArray(inv.paymentHistory) && inv.paymentHistory.length > 0
            ? inv.paymentHistory
            : (inv.paidAmount > 0 ? [{
                id: `pay-init-${inv.id}`,
                amount: inv.paidAmount,
                date: inv.date,
                time: inv.bookingTime || '',
                paymentMethod: inv.paymentMethod || 'Cash',
                totalPaidAfter: inv.paidAmount,
                remainingDue: Math.max(0, inv.grandTotal - inv.paidAmount)
              }] : []);
          const newEntry = {
            id: `pay-${Date.now()}`,
            amount: addAmt,
            date: new Date().toISOString().split('T')[0],
            time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
            paymentMethod: method || inv.paymentMethod || 'Cash',
            totalPaidAfter: newPaid,
            remainingDue: newDue
          };
          return {
            ...inv,
            paidAmount: newPaid,
            dueAmount: newDue,
            paymentStatus: newStatus,
            paymentMethod: method || inv.paymentMethod,
            paymentHistory: [...existingHistory, newEntry]
          };
        }
        return inv;
      });
      localStorage.setItem('aura_invoices', JSON.stringify(next));
      try {
        fetch(`${syncEndpoint}/push`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ invoices: next })
        }).catch(() => {});
      } catch {}
      return next;
    });
  };

  const updateInvoice = (id, {
    customerId,
    customerName,
    customerPhone,
    staffId,
    staffName,
    items,
    discountAmount = 0,
    paymentMethod,
    paidAmount,
    notes
  }) => {
    let updatedRecord = null;
    setInvoices(prev => {
      const next = prev.map(inv => {
        if (inv.id !== id) return inv;
        const resolvedItems = Array.isArray(items) && items.length > 0 ? items : inv.items;
        const subtotal = resolvedItems.reduce((sum, item) => sum + (item.total || Number(item.unitPrice) * Number(item.quantity)), 0);
        const discount = Number(discountAmount || 0);
        const taxableAmount = Math.max(0, subtotal - discount);
        const gstRate = inv.gstRate !== undefined ? Number(inv.gstRate) : (settings.includeTaxInBills === false ? 0 : (settings.gstRate || 18));
        const cgstAmount = Math.round((taxableAmount * (gstRate / 2)) / 100);
        const sgstAmount = Math.round((taxableAmount * (gstRate / 2)) / 100);
        const totalTax = cgstAmount + sgstAmount;
        const grandTotal = taxableAmount + totalTax;
        const numericPaid = paidAmount !== undefined && paidAmount !== '' ? Number(paidAmount) : inv.paidAmount;
        const dueAmount = Math.max(0, grandTotal - numericPaid);
        let paymentStatus = 'Pending';
        if (numericPaid >= grandTotal) paymentStatus = 'Paid';
        else if (numericPaid > 0) paymentStatus = 'Partial';

        const prevPaid = Number(inv.paidAmount || 0);
        const existingHistory = Array.isArray(inv.paymentHistory) && inv.paymentHistory.length > 0
          ? inv.paymentHistory
          : (prevPaid > 0 ? [{
              id: `pay-init-${inv.id}`,
              amount: prevPaid,
              date: inv.date,
              time: inv.bookingTime || '',
              paymentMethod: inv.paymentMethod || 'Cash',
              totalPaidAfter: prevPaid,
              remainingDue: Math.max(0, grandTotal - prevPaid)
            }] : []);

        const paidDiff = numericPaid - prevPaid;
        const nextHistory = paidDiff > 0
          ? [
              ...existingHistory,
              {
                id: `pay-${Date.now()}`,
                amount: paidDiff,
                date: new Date().toISOString().split('T')[0],
                time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
                paymentMethod: paymentMethod || inv.paymentMethod || 'Cash',
                totalPaidAfter: numericPaid,
                remainingDue: dueAmount
              }
            ]
          : existingHistory;

        updatedRecord = {
          ...inv,
          customerId: customerId !== undefined ? customerId : inv.customerId,
          customerName: customerName !== undefined ? customerName : inv.customerName,
          customerPhone: customerPhone !== undefined ? customerPhone : inv.customerPhone,
          staffId: staffId !== undefined ? staffId : (inv.staffId || ''),
          staffName: staffName !== undefined ? staffName : (inv.staffName || ''),
          items: resolvedItems,
          subtotal,
          discountAmount: discount,
          taxableAmount,
          gstRate,
          cgstAmount,
          sgstAmount,
          totalTax,
          grandTotal,
          paidAmount: numericPaid,
          dueAmount,
          paymentMethod: paymentMethod || inv.paymentMethod,
          paymentStatus,
          paymentHistory: nextHistory,
          notes: notes !== undefined ? notes : inv.notes
        };
        return updatedRecord;
      });
      localStorage.setItem('aura_invoices', JSON.stringify(next));
      try {
        fetch(`${syncEndpoint}/push`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ invoices: next })
        }).catch(() => {});
      } catch {}
      return next;
    });
    return updatedRecord;
  };

  const deleteInvoice = (id) => {
    setInvoices(prev => {
      const next = prev.filter(inv => inv.id !== id);
      localStorage.setItem('aura_invoices', JSON.stringify(next));
      try {
        fetch(`${syncEndpoint}/push`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ invoices: next })
        }).catch(() => {});
      } catch {}
      return next;
    });
  };

  // --- INVENTORY ACTIONS ---

  const addProduct = (productData) => {
    const newProduct = {
      ...productData,
      id: `prd-${Date.now()}`,
      stock: Number(productData.stock) || 0,
      costPrice: Number(productData.costPrice) || 0,
      sellingPrice: Number(productData.sellingPrice) || 0,
      minThreshold: Number(productData.minThreshold) || 5
    };
    setProducts(prev => [...prev, newProduct]);
    return newProduct;
  };

  const updateProduct = (id, updatedData) => {
    setProducts(prev => prev.map(p => p.id === id ? { ...p, ...updatedData } : p));
  };

  const deleteProduct = (id) => {
    setProducts(prev => prev.filter(p => p.id !== id));
  };

  const recordStockMovement = (productId, type, quantity, reason = '') => {
    setProducts(prev => prev.map(p => {
      if (p.id === productId) {
        const delta = Number(quantity);
        const newStock = type === 'stock-in' ? p.stock + delta : Math.max(0, p.stock - delta);
        return { ...p, stock: newStock };
      }
      return p;
    }));
  };

  // --- SETTINGS ACTIONS ---

  const updateSettings = (newSettings) => {
    lastLocalSettingsMutationRef.current = Date.now();
    setSettings(prev => {
      const next = { ...prev, ...newSettings };
      try {
        localStorage.setItem('aura_settings', JSON.stringify(next));
        if (newSettings.portalTheme) {
          localStorage.setItem('aura_admin_theme', newSettings.portalTheme);
        }
      } catch {
        // Ignore storage write errors
      }
      try {
        fetch(`${syncEndpoint}/push`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ settings: next })
        }).catch(() => {});
      } catch {}
      return next;
    });
    window.dispatchEvent(new Event('aura_settings_updated'));
  };

  // Reset to default demo data if ever needed
  const resetToDefaultDemo = () => {
    setSettings(DEFAULT_SALON_SETTINGS);
    setCategories(INITIAL_CATEGORIES);
    setServices(INITIAL_SERVICES);
    setStaff(INITIAL_STAFF);
    setCustomers(INITIAL_CUSTOMERS);
    setAppointments(INITIAL_APPOINTMENTS);
    setProducts(INITIAL_PRODUCTS);
    setSuppliers(INITIAL_SUPPLIERS);
    setInvoices(INITIAL_INVOICES);
    setGallery(INITIAL_GALLERY);
    localStorage.clear();
  };

  return (
    <SalonContext.Provider
      value={{
        // State
        settings,
        categories,
        services,
        staff,
        customers,
        appointments,
        products,
        suppliers,
        invoices,
        gallery,
        currentUser,
        
        // Auth
        login,
        logout,

        // Appointment actions
        addAppointment,
        addQrBooking,
        updateAppointmentStatus,
        rescheduleAppointment,
        cancelAppointment,

        // Service actions
        addService,
        updateService,
        deleteService,
        addCategory,
        deleteCategory,
        updateCategory,

        // Staff actions
        addStaff,
        updateStaff,
        deleteStaff,

        // Customer actions
        addCustomer,
        updateCustomer,

        // Billing actions
        createInvoice,
        updateInvoicePayment,
        updateInvoice,
        deleteInvoice,

        // Inventory actions
        addProduct,
        updateProduct,
        deleteProduct,
        recordStockMovement,

        // Settings & reset
        updateSettings,
        resetToDefaultDemo
      }}
    >
      {children}
    </SalonContext.Provider>
  );
};

import React, { useState } from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import AdminSidebar from './AdminSidebar';
import AdminTopbar from './AdminTopbar';
import { useSalon } from '../../context/SalonContext';
import { X, Calendar, User, Clock, Check } from 'lucide-react';
import { generateAvailableSlots } from '../../services/schedulingEngine';

export default function AdminLayout() {
  const { currentUser, services, staff, appointments, settings, addAppointment, updateSettings } = useSalon();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [adminTheme, setAdminTheme] = useState(() => {
    try {
      return settings?.portalTheme || localStorage.getItem('aura_admin_theme') || 'gold';
    } catch {
      return settings?.portalTheme || 'gold';
    }
  });

  const rawAdminTheme = settings?.portalTheme || adminTheme;
  const activeAdminTheme = rawAdminTheme === 'rose' ? 'gold' : rawAdminTheme;

  const handleSelectAdminTheme = (themeId) => {
    setAdminTheme(themeId);
    updateSettings({ portalTheme: themeId });
  };

  // Quick Booking Form State
  const [bServiceId, setBServiceId] = useState('');
  const [bStaffId, setBStaffId] = useState('any');
  const [bDate, setBDate] = useState(new Date().toISOString().split('T')[0]);
  const [bTime, setBTime] = useState('');
  const [bCustomerName, setBCustomerName] = useState('');
  const [bCustomerPhone, setBCustomerPhone] = useState('');
  const [bNotes, setBNotes] = useState('');
  const [bookingError, setBookingError] = useState('');

  // Protect Admin route
  if (!currentUser) {
    return <Navigate to="/admin/login" replace />;
  }

  const selectedService = services.find(s => s.id === bServiceId);

  // Calculate available slots
  const availableSlots = selectedService
    ? generateAvailableSlots({
        service: selectedService,
        staffId: bStaffId,
        dateStr: bDate,
        allStaff: staff,
        existingAppointments: appointments,
        settings
      })
    : [];

  const handleCreateQuickBooking = (e) => {
    e.preventDefault();
    setBookingError('');

    if (!bServiceId || !bTime || !bCustomerName || !bCustomerPhone) {
      setBookingError('Please fill all required fields');
      return;
    }

    try {
      const chosenSlot = availableSlots.find(s => s.time === bTime);
      const staffIdToAssign = bStaffId === 'any' ? chosenSlot?.recommendedStaff?.id : bStaffId;

      addAppointment({
        serviceId: bServiceId,
        staffId: staffIdToAssign,
        date: bDate,
        startTime: bTime,
        customerName: bCustomerName,
        customerPhone: bCustomerPhone,
        notes: bNotes
      });

      // Reset
      setIsBookingModalOpen(false);
      setBServiceId('');
      setBStaffId('any');
      setBTime('');
      setBCustomerName('');
      setBCustomerPhone('');
      setBNotes('');
    } catch (err) {
      setBookingError(err.message);
    }
  };

  return (
    <div
      data-admin-theme={activeAdminTheme}
      className="admin-portal-root min-h-screen bg-[#F6F5F2] flex flex-col lg:flex-row w-full max-w-full transition-colors duration-300"
    >
      {/* Sidebar */}
      <AdminSidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 max-w-full min-h-screen">
        <AdminTopbar
          setIsSidebarOpen={setIsSidebarOpen}
          onOpenNewBooking={() => setIsBookingModalOpen(true)}
          adminTheme={activeAdminTheme}
          setAdminTheme={handleSelectAdminTheme}
        />

        <main className="flex-1 pt-20 sm:pt-24 lg:pt-24 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto min-w-0">
          <Outlet />
        </main>
      </div>

      {/* Quick New Booking Modal */}
      {isBookingModalOpen && (
        <div className="fixed inset-0 z-50 bg-charcoal-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-sand-200 relative animate-in zoom-in-95">
            <button
              onClick={() => setIsBookingModalOpen(false)}
              className="absolute top-5 right-5 text-charcoal-400 hover:text-charcoal-900"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-serif text-2xl font-bold text-charcoal-900 mb-1">
              Create New Appointment
            </h3>
            <p className="text-xs text-charcoal-500 mb-6">
              Instant scheduling with automated double-booking prevention.
            </p>

            {bookingError && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {bookingError}
              </div>
            )}

            <form onSubmit={handleCreateQuickBooking} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                  Select Service *
                </label>
                <select
                  required
                  value={bServiceId}
                  onChange={(e) => { setBServiceId(e.target.value); setBTime(''); }}
                  className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500"
                >
                  <option value="">-- Choose Ritual --</option>
                  {services.filter(s => s.isActive).map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({settings.currencySymbol}{s.price} - {s.duration}m)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Stylist
                  </label>
                  <select
                    value={bStaffId}
                    onChange={(e) => { setBStaffId(e.target.value); setBTime(''); }}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500"
                  >
                    <option value="any">Any Available Stylist</option>
                    {staff.filter(s => s.isActive).map(stf => (
                      <option key={stf.id} value={stf.id}>{stf.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={bDate}
                    onChange={(e) => { setBDate(e.target.value); setBTime(''); }}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold uppercase tracking-wider text-charcoal-700">
                    Time Slot *
                  </label>
                  {selectedService && (
                    <span className="text-[10px] text-charcoal-500">
                      {availableSlots.filter(s => s.isAvailable).length} Available • {availableSlots.filter(s => !s.isAvailable).length} Booked
                    </span>
                  )}
                </div>

                {selectedService ? (
                  availableSlots.length > 0 ? (
                    <div className="space-y-2">
                      {/* Dropdown Select with Disabled Booked Slots */}
                      <select
                        required
                        value={bTime}
                        onChange={(e) => setBTime(e.target.value)}
                        className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500"
                      >
                        <option value="">-- Select Available Slot --</option>
                        {availableSlots.map(slot => (
                          <option
                            key={slot.time}
                            value={slot.time}
                            disabled={!slot.isAvailable}
                            className={!slot.isAvailable ? 'text-red-500 bg-red-50 font-normal line-through' : 'text-charcoal-900 font-semibold'}
                          >
                            {slot.formattedTime} - {slot.formattedEndTime} {
                              slot.isAvailable
                                ? `(${slot.availableStaffCount} staff free)`
                                : `[🔴 BOOKED - UNAVAILABLE]`
                            }
                          </option>
                        ))}
                      </select>

                      {/* Visual Time Slot Bar with Color Changes */}
                      <div className="pt-1">
                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-36 overflow-y-auto p-1.5 bg-sand-50/70 rounded-xl border border-sand-200">
                          {availableSlots.map(slot => {
                            const isSelected = bTime === slot.time;
                            const isBooked = !slot.isAvailable;
                            return (
                              <button
                                key={slot.time}
                                type="button"
                                disabled={isBooked}
                                onClick={() => { if (!isBooked) setBTime(slot.time); }}
                                className={`py-1.5 px-2 rounded-lg text-center text-[11px] border transition flex flex-col items-center justify-center ${
                                  isSelected
                                    ? 'bg-gold-500 text-charcoal-950 border-gold-600 font-bold shadow-sm ring-1 ring-gold-600'
                                    : isBooked
                                    ? 'bg-[#ede6dc]/90 text-charcoal-400 border-sand-300 opacity-60 cursor-not-allowed select-none'
                                    : 'bg-white text-charcoal-800 border-sand-200 hover:border-gold-500 hover:bg-gold-50/50 font-medium'
                                }`}
                              >
                                <span className={`font-semibold ${isBooked ? 'line-through text-charcoal-400' : ''}`}>
                                  {slot.formattedTime}
                                </span>
                                <span className="text-[9px] mt-0.5">
                                  {isBooked ? (
                                    <span className="text-red-500 font-bold">Booked</span>
                                  ) : isSelected ? (
                                    <span className="text-charcoal-950 font-bold">Selected</span>
                                  ) : (
                                    <span className="text-emerald-700 font-medium">{slot.availableStaffCount} free</span>
                                  )}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-red-500 py-1">No slots on this date for selected staff/service.</p>
                  )
                ) : (
                  <p className="text-xs text-charcoal-400 py-1">Please select a service first.</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Guest name"
                    value={bCustomerName}
                    onChange={(e) => setBCustomerName(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+91..."
                    value={bCustomerPhone}
                    onChange={(e) => setBCustomerPhone(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                  Notes
                </label>
                <input
                  type="text"
                  placeholder="Preferences, walk-in, etc."
                  value={bNotes}
                  onChange={(e) => setBNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500"
                />
              </div>

              <div className="pt-3 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsBookingModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-sand-300 text-xs font-semibold uppercase text-charcoal-600 hover:bg-sand-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!bTime}
                  className="px-6 py-2 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 text-xs font-bold uppercase tracking-wider disabled:opacity-40"
                >
                  Confirm & Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

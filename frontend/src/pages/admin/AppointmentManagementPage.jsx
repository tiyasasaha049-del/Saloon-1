import React, { useState, useMemo } from 'react';
import {
  Calendar, Clock, Phone, User, Scissors, ChevronLeft, ChevronRight,
  CheckCircle2, XCircle, X
} from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import { formatTime12Hour } from '../../services/schedulingEngine';
import ViewModeToggle from '../../components/admin/ViewModeToggle';

export default function AppointmentManagementPage() {
  const { staff, appointments, updateAppointmentStatus, cancelAppointment } = useSalon();
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [viewMode, setViewMode] = useState('list');
  const selectedMonth = selectedDate.slice(0, 7);
  const [calendarModalStaff, setCalendarModalStaff] = useState(null);
  const [detailsModalData, setDetailsModalData] = useState(null);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [calendarSelectedDay, setCalendarSelectedDay] = useState(() => new Date().toISOString().split('T')[0]);

  const activeStaff = useMemo(() => staff.filter(s => s.isActive !== false), [staff]);

  const shiftDate = (deltaDays) => {
    const d = new Date(`${selectedDate}T00:00:00`);
    d.setDate(d.getDate() + deltaDays);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const statusBadge = {
    confirmed: 'bg-gold-50 text-gold-700 border-gold-200',
    completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    pending: 'bg-amber-50 text-amber-800 border-amber-200'
  };

  return (
    <div className="space-y-6">
      {/* Header & Single Date Picker (Controls Daily + Monthly) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-charcoal-900">
          Staff-Wise Appointment List
        </h1>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center space-x-2 bg-white px-3.5 py-2 rounded-2xl border border-sand-200 shadow-sm">
            <Calendar className="w-4 h-4 text-gold-600 shrink-0" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value || new Date().toISOString().split('T')[0])}
              className="text-xs font-bold bg-transparent text-charcoal-900 focus:outline-none"
            />
          </div>
          <ViewModeToggle viewMode={viewMode} onChange={setViewMode} />
        </div>
      </div>

      {/* Staff-Wise Summary List or Card View */}
      {(() => {
        const staffRows = activeStaff.map((member) => {
          const staffMonthAll = appointments.filter(
            a => a.staffId === member.id && (a.date || '').startsWith(selectedMonth)
          );
          const staffMonthActive = staffMonthAll.filter(a => a.status !== 'cancelled');
          const incompleteList = staffMonthActive.filter(a => a.status !== 'completed');
          const dueBookingList = staffMonthActive.filter(
            a => a.paymentStatus === 'pending' || a.status !== 'completed'
          );
          const cancelList = staffMonthAll.filter(a => a.status === 'cancelled');

          const staffDailyActive = appointments.filter(
            a => a.staffId === member.id && a.date === selectedDate && a.status !== 'cancelled'
          );
          const todayDueList = staffDailyActive.filter(a => a.status !== 'completed');
          const todayDoneList = staffDailyActive.filter(a => a.status === 'completed');

          return { member, incompleteList, dueBookingList, todayDueList, todayDoneList, cancelList };
        });

        if (viewMode === 'card') {
          return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {staffRows.map(({ member, incompleteList, dueBookingList, todayDueList, todayDoneList, cancelList }) => (
                <div key={member.id} className="bg-white rounded-3xl border border-sand-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4">
                  <div className="flex items-center space-x-3">
                    <img
                      src={member.avatar || member.photoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
                      alt={member.name}
                      className="w-12 h-12 rounded-2xl object-cover border border-gold-400 shrink-0"
                    />
                    <div className="min-w-0">
                      <strong className="block text-base text-charcoal-900 font-serif truncate">{member.name}</strong>
                      <span className="text-[11px] text-gold-600 font-medium block truncate">{member.role}</span>
                      <span className="inline-flex items-center space-x-1 text-[11px] font-mono text-charcoal-600 mt-0.5">
                        <Phone className="w-3 h-3 text-charcoal-400" />
                        <span>{member.phone}</span>
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <button
                      type="button"
                      onClick={() => setDetailsModalData({ member, title: `Monthly Incomplete (${selectedMonth})`, list: incompleteList })}
                      className="p-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 transition"
                    >
                      <span className="text-[9px] font-bold uppercase text-amber-700 block">Incomplete</span>
                      <strong className="text-sm text-amber-900">{incompleteList.length}</strong>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailsModalData({ member, title: `Monthly Due Bookings (${selectedMonth})`, list: dueBookingList })}
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 transition"
                    >
                      <span className="text-[9px] font-bold uppercase text-rose-700 block">Total Due</span>
                      <strong className="text-sm text-rose-900">{dueBookingList.length}</strong>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailsModalData({ member, title: `Daily Due Bookings (${selectedDate})`, list: todayDueList })}
                      className="p-2 rounded-xl bg-gold-50 hover:bg-gold-100 border border-gold-200 transition"
                    >
                      <span className="text-[9px] font-bold uppercase text-gold-700 block">Today Due</span>
                      <strong className="text-sm text-gold-900">{todayDueList.length}</strong>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailsModalData({ member, title: `Daily Done Bookings (${selectedDate})`, list: todayDoneList })}
                      className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition col-span-1"
                    >
                      <span className="text-[9px] font-bold uppercase text-emerald-700 block">Today Done</span>
                      <strong className="text-sm text-emerald-900">{todayDoneList.length}</strong>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDetailsModalData({ member, title: `Monthly Cancelled (${selectedMonth})`, list: cancelList })}
                      className="p-2 rounded-xl bg-charcoal-100 hover:bg-charcoal-200 border border-sand-300 transition col-span-2"
                    >
                      <span className="text-[9px] font-bold uppercase text-charcoal-600 block">Cancelled ({selectedMonth})</span>
                      <strong className="text-sm text-charcoal-900">{cancelList.length}</strong>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setCalendarModalStaff(member);
                      setCalendarMonth(selectedDate.slice(0, 7));
                      setCalendarSelectedDay(selectedDate);
                    }}
                    className="w-full inline-flex items-center justify-center space-x-1.5 px-3 py-2 rounded-xl bg-sand-100 hover:bg-charcoal-900 text-charcoal-800 hover:text-gold-300 border border-sand-200 text-[10px] font-bold uppercase tracking-wider transition"
                  >
                    <Calendar className="w-3.5 h-3.5 text-gold-600" />
                    <span>View Monthly Calendar</span>
                  </button>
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
                  <tr className="border-b border-sand-200 bg-sand-50/50 text-charcoal-400 uppercase tracking-wider text-[10px]">
                    <th className="py-3.5 px-5">Staff Stylist</th>
                    <th className="py-3.5 px-4">Phone Number</th>
                    <th className="py-3.5 px-4 text-center">Total Incomplete</th>
                    <th className="py-3.5 px-4 text-center">Total Due Booking</th>
                    <th className="py-3.5 px-4 text-center">Today Due Booking</th>
                    <th className="py-3.5 px-4 text-center">Today Done</th>
                    <th className="py-3.5 px-4 text-center">Total Cancel</th>
                    <th className="py-3.5 px-5 text-right">Calendar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-100">
                  {staffRows.map(({ member, incompleteList, dueBookingList, todayDueList, todayDoneList, cancelList }) => (
                    <tr key={member.id} className="hover:bg-sand-50/70 transition">
                      <td className="py-4 px-5">
                        <div className="flex items-center space-x-3">
                          <img
                            src={member.avatar || member.photoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
                            alt={member.name}
                            className="w-10 h-10 rounded-xl object-cover border border-gold-400 shrink-0"
                          />
                          <div>
                            <strong className="block text-sm text-charcoal-900 font-serif">{member.name}</strong>
                            <span className="text-[10px] text-gold-600 font-medium">{member.role}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 font-mono text-charcoal-700">
                        <span className="inline-flex items-center space-x-1.5">
                          <Phone className="w-3.5 h-3.5 text-charcoal-400 shrink-0" />
                          <span>{member.phone}</span>
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => setDetailsModalData({ member, title: `Monthly Incomplete (${selectedMonth})`, list: incompleteList })}
                          className="px-2.5 py-1 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-[11px] transition cursor-pointer"
                          title="Click to view monthly incomplete bookings"
                        >
                          {incompleteList.length}
                        </button>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => setDetailsModalData({ member, title: `Monthly Due Bookings (${selectedMonth})`, list: dueBookingList })}
                          className="px-2.5 py-1 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-[11px] transition cursor-pointer"
                          title="Click to view monthly due bookings"
                        >
                          {dueBookingList.length}
                        </button>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => setDetailsModalData({ member, title: `Daily Due Bookings (${selectedDate})`, list: todayDueList })}
                          className="px-2.5 py-1 rounded-full bg-gold-50 hover:bg-gold-100 text-gold-700 border border-gold-200 font-bold text-[11px] transition cursor-pointer"
                          title="Click to view daily due bookings"
                        >
                          {todayDueList.length}
                        </button>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => setDetailsModalData({ member, title: `Daily Done Bookings (${selectedDate})`, list: todayDoneList })}
                          className="px-2.5 py-1 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-[11px] transition cursor-pointer"
                          title="Click to view daily done bookings"
                        >
                          {todayDoneList.length}
                        </button>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => setDetailsModalData({ member, title: `Monthly Cancelled (${selectedMonth})`, list: cancelList })}
                          className="px-2.5 py-1 rounded-full bg-charcoal-100 hover:bg-charcoal-200 text-charcoal-700 border border-sand-300 font-bold text-[11px] transition cursor-pointer"
                          title="Click to view monthly cancelled bookings"
                        >
                          {cancelList.length}
                        </button>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setCalendarModalStaff(member);
                            setCalendarMonth(selectedDate.slice(0, 7));
                            setCalendarSelectedDay(selectedDate);
                          }}
                          className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-sand-100 hover:bg-charcoal-900 text-charcoal-800 hover:text-gold-300 border border-sand-200 text-[10px] font-bold uppercase tracking-wider transition"
                          title="View Staff Monthly Schedule Calendar"
                        >
                          <Calendar className="w-3.5 h-3.5 text-gold-600" />
                          <span>Calendar</span>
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

      {/* Staff-Wise Monthly Schedule Calendar Modal */}
      {calendarModalStaff && (() => {
        const [yearStr, monthStr] = (calendarMonth || new Date().toISOString().slice(0, 7)).split('-');
        const year = Number(yearStr);
        const monthIdx = Number(monthStr) - 1;
        const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
        const firstDayOfWeek = new Date(year, monthIdx, 1).getDay();

        const staffMonthBookings = appointments.filter(
          a => a.staffId === calendarModalStaff.id && a.status !== 'cancelled' && (a.date || '').startsWith(`${yearStr}-${monthStr}`)
        );

        const dayCells = [];
        for (let i = 0; i < firstDayOfWeek; i++) {
          dayCells.push({ empty: true, key: `empty-${i}` });
        }
        for (let d = 1; d <= daysInMonth; d++) {
          const dateKey = `${yearStr}-${monthStr}-${String(d).padStart(2, '0')}`;
          const dayList = staffMonthBookings
            .filter(a => a.date === dateKey)
            .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));
          dayCells.push({
            empty: false,
            key: dateKey,
            day: d,
            bookings: dayList
          });
        }

        const selectedDayBookings = staffMonthBookings
          .filter(a => a.date === calendarSelectedDay)
          .sort((a, b) => (a.startTime || '').localeCompare(b.startTime || ''));

        return (
          <div className="fixed inset-0 z-50 bg-charcoal-950/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-6xl w-full p-5 sm:p-8 shadow-2xl border border-sand-200 relative max-h-[95vh] overflow-y-auto">
              <button
                type="button"
                onClick={() => setCalendarModalStaff(null)}
                className="absolute top-5 right-5 text-charcoal-400 hover:text-charcoal-900 p-1 rounded-full hover:bg-sand-100"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pr-8 pb-4 border-b border-sand-100">
                <div className="flex items-center space-x-3">
                  <img
                    src={calendarModalStaff.avatar || calendarModalStaff.photoUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
                    alt={calendarModalStaff.name}
                    className="w-12 h-12 rounded-2xl object-cover border border-gold-400 shrink-0"
                  />
                  <div>
                    <h3 className="font-serif text-lg sm:text-xl font-bold text-charcoal-900">
                      {calendarModalStaff.name} — Monthly Schedule
                    </h3>
                  </div>
                </div>

                <input
                  type="month"
                  value={calendarMonth}
                  onChange={(e) => setCalendarMonth(e.target.value || new Date().toISOString().slice(0, 7))}
                  className="px-3 py-1.5 text-xs bg-sand-50 border border-sand-200 rounded-xl font-bold text-charcoal-900 focus:border-gold-500 self-start sm:self-auto"
                />
              </div>

              {/* Calendar Grid */}
              <div className="mt-4">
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
                      return <div key={cell.key} className="min-h-[68px] rounded-xl bg-sand-50/30" />;
                    }
                    const isSelected = calendarSelectedDay === cell.key;
                    const hasBookings = cell.bookings.length > 0;
                    return (
                      <button
                        key={cell.key}
                        type="button"
                        onClick={() => setCalendarSelectedDay(cell.key)}
                        className={`min-h-[68px] p-1.5 rounded-xl border flex flex-col justify-between text-left transition ${
                          isSelected
                            ? 'bg-gold-50 border-gold-500 ring-2 ring-gold-400/30'
                            : hasBookings
                            ? 'bg-emerald-50/60 border-emerald-200 hover:border-gold-400'
                            : 'bg-sand-50/50 border-sand-200 text-charcoal-400 hover:border-sand-300'
                        }`}
                      >
                        <div className="flex items-center justify-between w-full">
                          <span className="text-[11px] font-bold text-charcoal-900">{cell.day}</span>
                          {hasBookings && (
                            <span className="px-1.5 py-0.5 rounded-full bg-gold-500 text-charcoal-950 text-[9px] font-bold">
                              {cell.bookings.length}
                            </span>
                          )}
                        </div>
                        <div className="w-full space-y-0.5 mt-1">
                          {cell.bookings.slice(0, 2).map((b) => (
                            <div key={b.id} className="text-[9px] font-semibold text-charcoal-800 truncate bg-white/80 px-1 rounded">
                              {formatTime12Hour(b.startTime)} • {b.customerName}
                            </div>
                          ))}
                          {cell.bookings.length > 2 && (
                            <div className="text-[8px] font-bold text-gold-700">
                              +{cell.bookings.length - 2} more
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Calendar Down: Staff-Wise All Bookings List Table for Selected Day */}
              <div className="mt-5 pt-4 border-t border-sand-200 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-charcoal-700">
                  Bookings on {calendarSelectedDay} ({selectedDayBookings.length})
                </h4>

                <div className="bg-white rounded-2xl border border-sand-200 overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs whitespace-nowrap">
                      <thead>
                        <tr className="border-b border-sand-200 bg-sand-50/60 text-charcoal-400 uppercase tracking-wider text-[10px]">
                          <th className="py-3 px-4">Time Slot</th>
                          <th className="py-3 px-4">Customer Name</th>
                          <th className="py-3 px-4">Phone Number</th>
                          <th className="py-3 px-4">Services</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sand-100">
                        {selectedDayBookings.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-8 text-center text-charcoal-400">
                              No bookings scheduled on {calendarSelectedDay}.
                            </td>
                          </tr>
                        ) : (
                          selectedDayBookings.map((apt) => (
                            <tr key={apt.id} className="hover:bg-sand-50/70 transition">
                              <td className="py-3 px-4 font-bold text-gold-700">
                                <span className="inline-flex items-center space-x-1">
                                  <Clock className="w-3.5 h-3.5 text-gold-600 shrink-0" />
                                  <span>
                                    {formatTime12Hour(apt.startTime)}
                                    {apt.endTime ? ` – ${formatTime12Hour(apt.endTime)}` : ''}
                                  </span>
                                </span>
                              </td>
                              <td className="py-3 px-4 font-bold text-charcoal-900">
                                <span className="inline-flex items-center space-x-1.5">
                                  <User className="w-3.5 h-3.5 text-charcoal-400 shrink-0" />
                                  <span>{apt.customerName}</span>
                                </span>
                              </td>
                              <td className="py-3 px-4 font-mono text-charcoal-700">
                                <span className="inline-flex items-center space-x-1.5">
                                  <Phone className="w-3.5 h-3.5 text-charcoal-400 shrink-0" />
                                  <span>{apt.customerPhone}</span>
                                </span>
                              </td>
                              <td className="py-3 px-4 text-charcoal-700 max-w-xs truncate">
                                <span className="inline-flex items-center space-x-1.5">
                                  <Scissors className="w-3.5 h-3.5 text-gold-600 shrink-0" />
                                  <span className="truncate">{apt.serviceName}</span>
                                </span>
                              </td>
                              <td className="py-3 px-4">
                                <span className={`px-2 py-0.5 rounded-full border text-[9px] font-bold uppercase ${statusBadge[apt.status] || 'bg-sand-100 text-charcoal-700 border-sand-200'}`}>
                                  {apt.status}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right">
                                {apt.status !== 'completed' ? (
                                  <div className="inline-flex items-center space-x-1.5">
                                    <button
                                      type="button"
                                      onClick={() => updateAppointmentStatus(apt.id, 'completed')}
                                      className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] font-bold uppercase tracking-wider transition"
                                    >
                                      <CheckCircle2 className="w-3 h-3" />
                                      <span>Complete</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => cancelAppointment(apt.id)}
                                      className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-bold uppercase tracking-wider transition"
                                    >
                                      <XCircle className="w-3 h-3" />
                                      <span>Cancel</span>
                                    </button>
                                  </div>
                                ) : (
                                  <span className="text-[10px] font-bold uppercase text-emerald-600">Done</span>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
      {/* Booking Details Modal (Monthly Incomplete/Due/Cancel & Daily Due/Done) */}
      {detailsModalData && (
        <div className="fixed inset-0 z-50 bg-charcoal-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-5 sm:p-7 shadow-2xl border border-sand-200 relative max-h-[88vh] flex flex-col">
            <button
              type="button"
              onClick={() => setDetailsModalData(null)}
              className="absolute top-5 right-5 text-charcoal-400 hover:text-charcoal-900 p-1 rounded-full hover:bg-sand-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="pb-4 border-b border-sand-100 pr-8">
              <h3 className="font-serif text-lg sm:text-xl font-bold text-charcoal-900">
                {detailsModalData.member.name} — {detailsModalData.title}
              </h3>
              <p className="text-xs text-charcoal-500 mt-0.5">
                {detailsModalData.list.length} {detailsModalData.list.length === 1 ? 'Booking' : 'Bookings'}
              </p>
            </div>

            <div className="mt-4 overflow-y-auto flex-1">
              {detailsModalData.list.length === 0 ? (
                <p className="text-xs text-charcoal-400 text-center py-8">No bookings in this category.</p>
              ) : (
                <table className="w-full text-left text-xs whitespace-nowrap">
                  <thead>
                    <tr className="border-b border-sand-200 bg-sand-50/60 text-charcoal-400 uppercase tracking-wider text-[10px]">
                      <th className="py-2.5 px-3">Date &amp; Time</th>
                      <th className="py-2.5 px-3">Customer</th>
                      <th className="py-2.5 px-3">Phone</th>
                      <th className="py-2.5 px-3">Service</th>
                      <th className="py-2.5 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand-100">
                    {detailsModalData.list.map((apt) => (
                      <tr key={apt.id} className="hover:bg-sand-50/60">
                        <td className="py-3 px-3 font-bold text-gold-700">
                          {apt.date} • {formatTime12Hour(apt.startTime)}
                        </td>
                        <td className="py-3 px-3 font-bold text-charcoal-900">{apt.customerName}</td>
                        <td className="py-3 px-3 font-mono text-charcoal-700">{apt.customerPhone}</td>
                        <td className="py-3 px-3 text-charcoal-700 max-w-[200px] truncate">{apt.serviceName}</td>
                        <td className="py-3 px-3">
                          <span className={`px-2 py-0.5 rounded-full border text-[9px] font-bold uppercase ${statusBadge[apt.status] || 'bg-sand-100 text-charcoal-700 border-sand-200'}`}>
                            {apt.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

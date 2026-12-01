import React from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays, Users, DollarSign, Clock, AlertCircle, ArrowUpRight,
  TrendingUp, Award, Scissors, CheckCircle, ChevronRight, Sparkles
} from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import { formatTime12Hour } from '../../services/schedulingEngine';

export default function AdminDashboardPage() {
  const { appointments, customers, services, staff, invoices, settings, updateAppointmentStatus } = useSalon();

  const todayStr = new Date().toISOString().split('T')[0];

  // Metrics calculations
  const todaysAppointments = appointments.filter(a => a.date === todayStr);
  const totalCustomersCount = customers.length;

  // Today's Revenue from invoices today
  const todaysInvoices = invoices.filter(inv => inv.date === todayStr);
  const todaysRevenue = todaysInvoices.reduce((sum, inv) => sum + (inv.paidAmount || 0), 0);

  // Total Pending Payments across all invoices
  const totalPendingPayments = invoices.reduce((sum, inv) => sum + (inv.dueAmount || 0), 0);

  // Popular Services ranking
  const serviceSalesCount = {};
  appointments.forEach(apt => {
    serviceSalesCount[apt.serviceId] = (serviceSalesCount[apt.serviceId] || 0) + 1;
  });

  const popularServicesList = services
    .map(s => ({
      ...s,
      bookingsCount: serviceSalesCount[s.id] || 0,
      totalEarned: (serviceSalesCount[s.id] || 0) * s.price
    }))
    .sort((a, b) => b.bookingsCount - a.bookingsCount)
    .slice(0, 4);

  // Staff Performance leaderboard
  const staffBookingCount = {};
  appointments.forEach(apt => {
    staffBookingCount[apt.staffId] = (staffBookingCount[apt.staffId] || 0) + 1;
  });

  const staffLeaderboard = staff
    .map(stf => ({
      ...stf,
      appointmentsHandled: staffBookingCount[stf.id] || 0
    }))
    .sort((a, b) => b.appointmentsHandled - a.appointmentsHandled);

  // Weekly Revenue simulation / mock breakdown
  const weeklyData = [
    { day: 'Mon', revenue: 28500 },
    { day: 'Tue', revenue: 19200 },
    { day: 'Wed', revenue: 34800 },
    { day: 'Thu', revenue: 41000 },
    { day: 'Fri', revenue: 52400 },
    { day: 'Sat', revenue: 68900 },
    { day: 'Sun (Today)', revenue: todaysRevenue || 45200 },
  ];
  const maxWeeklyRevenue = Math.max(...weeklyData.map(d => d.revenue));

  const getStatusBadge = (status) => {
    switch (status) {
      case 'confirmed':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">Confirmed</span>;
      case 'pending':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200">Pending</span>;
      case 'completed':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-blue-100 text-blue-800 border border-blue-200">Completed</span>;
      case 'cancelled':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-100 text-red-800 border border-red-200">Cancelled</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-800">{status}</span>;
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Banner Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-lg sm:text-2xl md:text-3xl font-bold text-charcoal-900 truncate sm:whitespace-normal">
            Executive Performance Overview
          </h1>
        </div>

        <div className="flex items-center space-x-3">
          <Link
            to="/admin/appointments"
            className="px-4 py-2.5 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 text-xs font-semibold uppercase tracking-wider transition shadow-sm flex items-center space-x-1.5"
          >
            <CalendarDays className="w-4 h-4" />
            <span>Manage Calendar</span>
          </Link>
          <Link
            to="/admin/billing"
            className="px-4 py-2.5 rounded-xl bg-sand-100 hover:bg-sand-200 text-charcoal-800 text-xs font-semibold uppercase tracking-wider transition flex items-center space-x-1.5"
          >
            <DollarSign className="w-4 h-4 text-gold-600" />
            <span>New Invoice</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
        {/* Card 1: Today's Appointments */}
        <div className="bg-white p-3.5 md:p-4 lg:p-6 rounded-2xl sm:rounded-3xl border border-sand-200 shadow-sm flex flex-col justify-between sm:flex-row sm:items-center gap-2 min-w-0 overflow-hidden">
          <div className="min-w-0 flex-1">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-charcoal-400 block truncate">
              Today's Bookings
            </span>
            <div className="font-serif text-xl sm:text-2xl lg:text-3xl font-bold text-charcoal-900 mt-1 sm:mt-2 truncate">
              {todaysAppointments.length}
            </div>
            <span className="text-[10px] sm:text-[11px] text-emerald-600 font-medium flex items-center mt-1">
              <TrendingUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 mr-1 shrink-0" />
              <span className="truncate">{todaysAppointments.filter(a => a.status === 'confirmed').length} Confirmed</span>
            </span>
          </div>
          <div className="w-9 h-9 lg:w-12 lg:h-12 rounded-xl lg:rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-gold-600 mt-2 sm:mt-0 self-end sm:self-auto shrink-0">
            <CalendarDays className="w-4 h-4 lg:w-6 lg:h-6" />
          </div>
        </div>

        {/* Card 2: Total Customers */}
        <div className="bg-white p-3.5 md:p-4 lg:p-6 rounded-2xl sm:rounded-3xl border border-sand-200 shadow-sm flex flex-col justify-between sm:flex-row sm:items-center gap-2 min-w-0 overflow-hidden">
          <div className="min-w-0 flex-1">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-charcoal-400 block truncate">
              Registered Clients
            </span>
            <div className="font-serif text-xl sm:text-2xl lg:text-3xl font-bold text-charcoal-900 mt-1 sm:mt-2 truncate">
              {totalCustomersCount}
            </div>
            <span className="text-[10px] sm:text-[11px] text-charcoal-500 font-medium block mt-1 truncate">
              {customers.filter(c => c.tier === 'Platinum VIP').length} Platinum VIP
            </span>
          </div>
          <div className="w-9 h-9 lg:w-12 lg:h-12 rounded-xl lg:rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 mt-2 sm:mt-0 self-end sm:self-auto shrink-0">
            <Users className="w-4 h-4 lg:w-6 lg:h-6" />
          </div>
        </div>

        {/* Card 3: Today's Revenue */}
        <div className="bg-white p-3.5 md:p-4 lg:p-6 rounded-2xl sm:rounded-3xl border border-sand-200 shadow-sm flex flex-col justify-between sm:flex-row sm:items-center gap-2 min-w-0 overflow-hidden">
          <div className="min-w-0 flex-1">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-charcoal-400 block truncate">
              Today's Gross Collections
            </span>
            <div className="font-serif text-xl sm:text-2xl lg:text-3xl font-bold text-charcoal-900 mt-1 sm:mt-2 truncate">
              {settings.currencySymbol}{todaysRevenue.toLocaleString('en-IN')}
            </div>
            <span className="text-[10px] sm:text-[11px] text-emerald-600 font-medium flex items-center mt-1">
              <TrendingUp className="w-3 h-3 sm:w-3.5 sm:h-3.5 mr-1 shrink-0" />
              <span className="truncate">{todaysInvoices.length} Settled</span>
            </span>
          </div>
          <div className="w-9 h-9 lg:w-12 lg:h-12 rounded-xl lg:rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 mt-2 sm:mt-0 self-end sm:self-auto shrink-0">
            <DollarSign className="w-4 h-4 lg:w-6 lg:h-6" />
          </div>
        </div>

        {/* Card 4: Pending Payments */}
        <div className="bg-white p-3.5 md:p-4 lg:p-6 rounded-2xl sm:rounded-3xl border border-sand-200 shadow-sm flex flex-col justify-between sm:flex-row sm:items-center gap-2 min-w-0 overflow-hidden">
          <div className="min-w-0 flex-1">
            <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-charcoal-400 block truncate">
              Outstanding Dues
            </span>
            <div className="font-serif text-xl sm:text-2xl lg:text-3xl font-bold text-charcoal-900 mt-1 sm:mt-2 truncate">
              {settings.currencySymbol}{totalPendingPayments.toLocaleString('en-IN')}
            </div>
            <span className="text-[10px] sm:text-[11px] text-amber-600 font-medium flex items-center mt-1">
              <AlertCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5 mr-1 shrink-0" />
              <span className="truncate">{appointments.filter(a => a.paymentStatus === 'pending').length} Pending</span>
            </span>
          </div>
          <div className="w-9 h-9 lg:w-12 lg:h-12 rounded-xl lg:rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 mt-2 sm:mt-0 self-end sm:self-auto shrink-0">
            <Clock className="w-4 h-4 lg:w-6 lg:h-6" />
          </div>
        </div>
      </div>

      {/* Middle Row: Revenue Chart & Today's Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Weekly Revenue Visualizer */}
        <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-3xl border border-sand-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif text-xl font-bold text-charcoal-900">
                Weekly Revenue Flow
              </h3>
            </div>
            <span className="text-xs font-bold text-gold-700 bg-gold-50 px-3 py-1 rounded-full border border-gold-200">
              Week Total: {settings.currencySymbol}{weeklyData.reduce((s, x) => s + x.revenue, 0).toLocaleString('en-IN')}
            </span>
          </div>

          {/* Bar Chart Visualizer */}
          <div className="space-y-4 pt-4">
            {weeklyData.map((d) => {
              const pct = Math.round((d.revenue / maxWeeklyRevenue) * 100);
              return (
                <div key={d.day} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium text-charcoal-700">
                    <span>{d.day}</span>
                    <span className="font-bold text-charcoal-900">
                      {settings.currencySymbol}{d.revenue.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="w-full h-3 bg-sand-100 revenue-flow-track rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-charcoal-900 to-gold-500 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Popular Services Ranking */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-sand-200 shadow-sm space-y-6">
          <div>
            <h3 className="font-serif text-xl font-bold text-charcoal-900">
              Top Requested Rituals
            </h3>
          </div>

          <div className="divide-y divide-sand-100">
            {popularServicesList.map((srv, idx) => (
              <div key={srv.id} className="py-3.5 flex items-center justify-between">
                <div className="flex items-center space-x-3 min-w-0">
                  <span className="w-6 h-6 rounded-full bg-sand-100 text-charcoal-700 text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-charcoal-900 truncate">{srv.name}</h4>
                    <span className="text-[10px] text-charcoal-500">
                      {srv.duration} mins • {settings.currencySymbol}{srv.price}
                    </span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs font-bold text-gold-700 block">{srv.bookingsCount} booked</span>
                </div>
              </div>
            ))}
          </div>

          <Link
            to="/admin/services"
            className="block text-center text-xs font-semibold uppercase tracking-wider text-charcoal-800 hover:text-gold-600 pt-2 border-t border-sand-100"
          >
            Manage Services Menu →
          </Link>
        </div>
      </div>

      {/* Bottom Row: Today's Appointments & Staff Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Today's Appointments Table */}
        <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-3xl border border-sand-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif text-xl font-bold text-charcoal-900">
                Today's Scheduled Clients
              </h3>
            </div>
            <span className="text-xs text-gold-600 font-semibold uppercase tracking-wider">
              Today's Live Sessions
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-sand-200 text-charcoal-400 uppercase tracking-wider text-[10px]">
                  <th className="py-2.5">Time</th>
                  <th className="py-2.5">Guest</th>
                  <th className="py-2.5">Service</th>
                  <th className="py-2.5">Stylist</th>
                  <th className="py-2.5">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-100">
                {todaysAppointments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-charcoal-400">
                      No appointments scheduled for today.
                    </td>
                  </tr>
                ) : (
                  todaysAppointments.map((apt) => (
                    <tr key={apt.id} className="hover:bg-sand-50 transition">
                      <td className="py-3 font-semibold text-charcoal-900 whitespace-nowrap">
                        {formatTime12Hour(apt.startTime)}
                      </td>
                      <td className="py-3">
                        <strong className="block text-charcoal-900">{apt.customerName}</strong>
                        <span className="text-[10px] text-charcoal-500">{apt.customerPhone}</span>
                      </td>
                      <td className="py-3 text-charcoal-700 max-w-[150px] truncate">
                        {apt.serviceName}
                      </td>
                      <td className="py-3 text-charcoal-700 whitespace-nowrap">
                        {apt.staffName}
                      </td>
                      <td className="py-3">
                        {getStatusBadge(apt.status)}
                      </td>
                      <td className="py-3 text-right space-x-1.5 whitespace-nowrap">
                        {apt.status === 'confirmed' && (
                          <button
                            onClick={() => updateAppointmentStatus(apt.id, 'completed')}
                            className="p-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[10px] font-bold uppercase tracking-wider"
                            title="Mark Completed"
                          >
                            Complete
                          </button>
                        )}
                        {apt.status === 'pending' && (
                          <button
                            onClick={() => updateAppointmentStatus(apt.id, 'confirmed')}
                            className="p-1 rounded bg-gold-50 text-gold-700 hover:bg-gold-100 text-[10px] font-bold uppercase tracking-wider"
                          >
                            Approve
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Staff Performance Leaderboard */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-sand-200 shadow-sm space-y-6">
          <div>
            <h3 className="font-serif text-xl font-bold text-charcoal-900">
              Staff Performance
            </h3>
          </div>

          <div className="space-y-4">
            {staffLeaderboard.map((member) => (
              <div key={member.id} className="p-3.5 rounded-2xl bg-sand-50/80 border border-sand-200 flex items-center justify-between">
                <div className="flex items-center space-x-3 min-w-0">
                  <img
                    src={member.avatar}
                    alt={member.name}
                    className="w-10 h-10 rounded-full object-cover border border-gold-400"
                  />
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-charcoal-900 truncate">{member.name}</h4>
                    <span className="text-[10px] text-charcoal-500 block truncate">{member.role}</span>
                    <span className="text-[10px] text-gold-600 font-semibold">★ {member.rating}</span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-xs font-bold text-charcoal-900 block">{member.appointmentsHandled}</span>
                  <span className="text-[10px] text-charcoal-500">Appointments</span>
                </div>
              </div>
            ))}
          </div>

          <Link
            to="/admin/staff"
            className="block text-center text-xs font-semibold uppercase tracking-wider text-charcoal-800 hover:text-gold-600 pt-2 border-t border-sand-100"
          >
            Manage Staff & Schedules →
          </Link>
        </div>
      </div>
    </div>
  );
}

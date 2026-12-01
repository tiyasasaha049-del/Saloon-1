import React, { useState } from 'react';
import {
  BarChart3, Download, Calendar, DollarSign, Users, Award, TrendingUp,
  CreditCard, PieChart, CheckCircle2
} from 'lucide-react';
import { useSalon } from '../../context/SalonContext';

export default function ReportsPage() {
  const { invoices, appointments, services, staff, customers, settings } = useSalon();
  const [timeFilter, setTimeFilter] = useState('month'); // 'today', 'week', 'month', 'all'

  // Metric aggregates
  const totalRevenue = invoices.reduce((sum, inv) => sum + (inv.paidAmount || 0), 0);
  const totalBilled = invoices.reduce((sum, inv) => sum + (inv.grandTotal || 0), 0);
  const totalTaxCollected = invoices.reduce((sum, inv) => sum + (inv.totalTax || 0), 0);
  const totalOutstanding = invoices.reduce((sum, inv) => sum + (inv.dueAmount || 0), 0);

  // Payment method breakdown
  const paymentMethodStats = invoices.reduce((acc, inv) => {
    const method = inv.paymentMethod || 'Other';
    acc[method] = (acc[method] || 0) + (inv.paidAmount || 0);
    return acc;
  }, {});

  // Service sales stats
  const serviceStats = services.map(s => {
    const count = appointments.filter(a => a.serviceId === s.id && a.status !== 'cancelled').length;
    return {
      name: s.name,
      count,
      revenue: count * s.price
    };
  }).sort((a, b) => b.revenue - a.revenue);

  // Staff commissions (10% of generated service revenue)
  const staffStats = staff.map(stf => {
    const completedApts = appointments.filter(a => a.staffId === stf.id && a.status === 'completed');
    const grossGenerated = completedApts.reduce((sum, a) => sum + (a.servicePrice || 0), 0);
    const estimatedCommission = Math.round(grossGenerated * 0.10); // 10% commission
    return {
      name: stf.name,
      role: stf.role,
      completedCount: completedApts.length,
      grossGenerated,
      commission: estimatedCommission
    };
  }).sort((a, b) => b.grossGenerated - a.grossGenerated);

  // Export CSV Action
  const handleExportCSV = () => {
    const headers = ['Invoice Number', 'Date', 'Customer Name', 'Phone', 'Subtotal', 'GST Tax', 'Grand Total', 'Paid Amount', 'Due Amount', 'Payment Method', 'Status'];
    const rows = invoices.map(inv => [
      inv.invoiceNumber,
      inv.date,
      `"${inv.customerName}"`,
      inv.customerPhone,
      inv.subtotal,
      inv.totalTax,
      inv.grandTotal,
      inv.paidAmount,
      inv.dueAmount,
      inv.paymentMethod,
      inv.paymentStatus
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `AURA_Financial_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-lg sm:text-2xl md:text-3xl font-bold text-charcoal-900 truncate sm:whitespace-normal">
            Financial & Performance Reports
          </h1>
        </div>

        <button
          onClick={handleExportCSV}
          className="px-5 py-2.5 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 text-xs font-semibold uppercase tracking-wider transition shadow-sm flex items-center space-x-1.5 self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>Export Financials to CSV</span>
        </button>
      </div>

      {/* Financial Health Cards (2 per line on mobile, 4 per line on tablet/desktop) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 lg:gap-6">
        <div className="bg-white p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl border border-sand-200 shadow-sm flex flex-col justify-between">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-charcoal-400 block truncate">
            Net Realized Revenue
          </span>
          <div className="font-serif text-2xl sm:text-3xl font-bold text-charcoal-900 mt-1 sm:mt-2 truncate">
            {settings.currencySymbol}{totalRevenue.toLocaleString('en-IN')}
          </div>
          <span className="text-[10px] sm:text-[11px] text-emerald-600 block mt-1 font-medium truncate">
            Collected into salon accounts
          </span>
        </div>

        <div className="bg-white p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl border border-sand-200 shadow-sm flex flex-col justify-between">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-charcoal-400 block truncate">
            GST Liability (18%)
          </span>
          <div className="font-serif text-2xl sm:text-3xl font-bold text-gold-700 mt-1 sm:mt-2 truncate">
            {settings.currencySymbol}{totalTaxCollected.toLocaleString('en-IN')}
          </div>
          <span className="text-[10px] sm:text-[11px] text-charcoal-500 block mt-1 truncate">
            CGST + SGST audit total
          </span>
        </div>

        <div className="bg-white p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl border border-sand-200 shadow-sm flex flex-col justify-between">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-charcoal-400 block truncate">
            Pending Receivables
          </span>
          <div className="font-serif text-2xl sm:text-3xl font-bold text-red-600 mt-1 sm:mt-2 truncate">
            {settings.currencySymbol}{totalOutstanding.toLocaleString('en-IN')}
          </div>
          <span className="text-[10px] sm:text-[11px] text-red-500 block mt-1 font-medium truncate">
            Unpaid / Partial client invoices
          </span>
        </div>

        <div className="bg-white p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl border border-sand-200 shadow-sm flex flex-col justify-between">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-charcoal-400 block truncate">
            Total Billed Value
          </span>
          <div className="font-serif text-2xl sm:text-3xl font-bold text-charcoal-900 mt-1 sm:mt-2 truncate">
            {settings.currencySymbol}{totalBilled.toLocaleString('en-IN')}
          </div>
          <span className="text-[10px] sm:text-[11px] text-charcoal-500 block mt-1 truncate">
            Across {invoices.length} issued invoices
          </span>
        </div>
      </div>

      {/* Middle Row: Service Sales & Payment Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Service Sales Performance Table */}
        <div className="lg:col-span-2 bg-white p-6 sm:p-8 rounded-3xl border border-sand-200 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif text-xl font-bold text-charcoal-900">
                Service Revenue Ranking
              </h3>
            </div>
            <span className="text-xs font-bold text-gold-700 bg-gold-50 px-3 py-1 rounded-full border border-gold-200">
              {serviceStats.length} Rituals Audited
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-sand-200 text-charcoal-400 uppercase tracking-wider text-[10px]">
                  <th className="py-2.5">Service Name</th>
                  <th className="py-2.5 text-center">Bookings Count</th>
                  <th className="py-2.5 text-right">Gross Yield ({settings.currencySymbol})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-100">
                {serviceStats.map((srv, idx) => (
                  <tr key={idx} className="hover:bg-sand-50 transition">
                    <td className="py-3 font-semibold text-charcoal-900">
                      {srv.name}
                    </td>
                    <td className="py-3 text-center text-charcoal-700 font-medium">
                      {srv.count} sessions
                    </td>
                    <td className="py-3 text-right font-serif font-bold text-charcoal-900 text-sm">
                      {settings.currencySymbol}{srv.revenue.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Payment Methods Distribution */}
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-sand-200 shadow-sm space-y-6">
          <div>
            <h3 className="font-serif text-xl font-bold text-charcoal-900">
              Payment Settlement Mix
            </h3>
          </div>

          <div className="space-y-4 pt-2">
            {Object.entries(paymentMethodStats).map(([method, amount]) => {
              const pct = totalRevenue > 0 ? Math.round((amount / totalRevenue) * 100) : 0;
              return (
                <div key={method} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium text-charcoal-700">
                    <span className="capitalize">{method}</span>
                    <span className="font-bold text-charcoal-900">
                      {settings.currencySymbol}{amount.toLocaleString('en-IN')} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-sand-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-charcoal-900 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Staff Commission Leaderboard Table */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-sand-200 shadow-sm space-y-6">
        <div>
          <h3 className="font-serif text-xl font-bold text-charcoal-900">
            Staff Earnings & Estimated Commission (10%)
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-sand-200 bg-sand-50/50 text-charcoal-400 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-6">Master Stylist</th>
                <th className="py-3 px-4">Designation</th>
                <th className="py-3 px-4 text-center">Completed Sessions</th>
                <th className="py-3 px-4 text-right">Gross Service Value</th>
                <th className="py-3 px-6 text-right">Commission Due (10%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {staffStats.map((stf, idx) => (
                <tr key={idx} className="hover:bg-sand-50 transition">
                  <td className="py-4 px-6 font-semibold text-charcoal-900">
                    {stf.name}
                  </td>
                  <td className="py-4 px-4 text-charcoal-600">
                    {stf.role}
                  </td>
                  <td className="py-4 px-4 text-center font-bold text-charcoal-800">
                    {stf.completedCount}
                  </td>
                  <td className="py-4 px-4 text-right font-serif text-charcoal-900 font-bold">
                    {settings.currencySymbol}{stf.grossGenerated.toLocaleString('en-IN')}
                  </td>
                  <td className="py-4 px-6 text-right font-serif font-bold text-gold-700 text-sm">
                    {settings.currencySymbol}{stf.commission.toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

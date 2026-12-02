import React, { useState } from 'react';
import {
  BarChart3, Download, Calendar, DollarSign, Users, Award, TrendingUp,
  CreditCard, PieChart, CheckCircle2
} from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import ViewModeToggle from '../../components/admin/ViewModeToggle';

export default function ReportsPage() {
  const { invoices, appointments, services, staff, customers, settings } = useSalon();
  const [timeFilter, setTimeFilter] = useState('month'); // 'today', 'week', 'month', 'all'
  const [viewMode, setViewMode] = useState('list');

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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <h1 className="font-serif text-xl sm:text-2xl md:text-3xl font-bold text-charcoal-900 leading-tight">
            Financial &amp; Performance Reports
          </h1>
        </div>

        <div className="flex flex-nowrap items-center justify-between sm:justify-end gap-2 shrink-0 w-full sm:w-auto">
          <ViewModeToggle viewMode={viewMode} onChange={setViewMode} />
          <button
            onClick={handleExportCSV}
            className="px-2.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 text-[9.5px] sm:text-xs font-semibold uppercase tracking-normal sm:tracking-wider transition shadow-sm flex items-center space-x-1 sm:space-x-1.5 shrink-0 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="sm:hidden">Export Financials CSV</span>
            <span className="hidden sm:inline">Export Financials to CSV</span>
          </button>
        </div>
      </div>

      {/* Financial Health Cards (2 per line on mobile, 4 per line on tablet/desktop) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-4 lg:gap-6">
        {[
          {
            label: 'Net Realized Revenue',
            value: `${settings.currencySymbol}${totalRevenue.toLocaleString('en-IN')}`,
            valueClass: 'text-charcoal-900',
            sub: 'Collected into salon accounts',
            subClass: 'text-emerald-600 font-medium'
          },
          {
            label: 'GST Liability (18%)',
            value: `${settings.currencySymbol}${totalTaxCollected.toLocaleString('en-IN')}`,
            valueClass: 'text-gold-700',
            sub: 'CGST + SGST audit total',
            subClass: 'text-charcoal-500'
          },
          {
            label: 'Pending Receivables',
            value: `${settings.currencySymbol}${totalOutstanding.toLocaleString('en-IN')}`,
            valueClass: 'text-red-600',
            sub: 'Unpaid / Partial client invoices',
            subClass: 'text-red-500 font-medium'
          },
          {
            label: 'Total Billed Value',
            value: `${settings.currencySymbol}${totalBilled.toLocaleString('en-IN')}`,
            valueClass: 'text-charcoal-900',
            sub: `Across ${invoices.length} issued invoices`,
            subClass: 'text-charcoal-500'
          }
        ].map(({ label, value, valueClass, sub, subClass }) => (
          <div
            key={label}
            className="bg-white p-2.5 sm:p-5 lg:p-6 rounded-xl sm:rounded-3xl border border-sand-200 shadow-sm flex flex-col justify-between min-w-0"
          >
            <span className="text-[9px] sm:text-[11px] font-bold uppercase tracking-wider text-charcoal-400 block leading-tight truncate">
              {label}
            </span>
            <div className={`font-serif text-base sm:text-2xl lg:text-3xl font-bold mt-1 sm:mt-2 truncate ${valueClass}`}>
              {value}
            </div>
            <span className={`text-[9px] sm:text-[11px] block mt-0.5 sm:mt-1 truncate ${subClass}`}>
              {sub}
            </span>
          </div>
        ))}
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

          {viewMode === 'card' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {serviceStats.map((srv, idx) => (
                <div key={idx} className="p-3.5 rounded-2xl bg-sand-50/80 border border-sand-200 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <strong className="block text-xs text-charcoal-900 truncate">{srv.name}</strong>
                    <span className="text-[10px] text-charcoal-500">{srv.count} sessions</span>
                  </div>
                  <strong className="font-serif text-sm text-charcoal-900 shrink-0">{settings.currencySymbol}{srv.revenue.toLocaleString('en-IN')}</strong>
                </div>
              ))}
            </div>
          ) : (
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
          )}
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

        {viewMode === 'card' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {staffStats.map((stf, idx) => (
              <div key={idx} className="p-4 rounded-2xl bg-sand-50/80 border border-sand-200 space-y-2.5">
                <div>
                  <strong className="block font-serif text-base text-charcoal-900">{stf.name}</strong>
                  <span className="text-[11px] text-gold-700 font-medium">{stf.role}</span>
                </div>
                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-sand-200/70 text-center">
                  <div>
                    <span className="text-[9px] text-charcoal-400 uppercase font-bold block">Sessions</span>
                    <strong className="text-xs text-charcoal-900">{stf.completedCount}</strong>
                  </div>
                  <div>
                    <span className="text-[9px] text-charcoal-400 uppercase font-bold block">Gross</span>
                    <strong className="text-xs text-charcoal-900">{settings.currencySymbol}{stf.grossGenerated.toLocaleString('en-IN')}</strong>
                  </div>
                  <div>
                    <span className="text-[9px] text-gold-700 uppercase font-bold block">10% Comm.</span>
                    <strong className="font-serif text-xs text-gold-700">{settings.currencySymbol}{stf.commission.toLocaleString('en-IN')}</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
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
        )}
      </div>
    </div>
  );
}

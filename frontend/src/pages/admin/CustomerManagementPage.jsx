import React, { useState } from 'react';
import {
  Users, Search, Plus, Edit, Phone, Award, Clock, Calendar, Check, X, ChevronRight
} from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import { formatTime12Hour } from '../../services/schedulingEngine';
import ViewModeToggle from '../../components/admin/ViewModeToggle';

export default function CustomerManagementPage() {
  const { customers, appointments, invoices, addCustomer, updateCustomer, settings } = useSalon();

  const [search, setSearch] = useState('');
  const [selectedTier, setSelectedTier] = useState('all');
  const [viewMode, setViewMode] = useState('list');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomerId, setEditingCustomerId] = useState(null);
  const [selectedCustomerHistory, setSelectedCustomerHistory] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    tier: 'Member',
    notes: ''
  });

  const filteredCustomers = customers.filter(c => {
    const matchesTier = selectedTier === 'all' || c.tier === selectedTier;
    const matchesSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search);
    return matchesTier && matchesSearch;
  });

  const handleOpenAdd = () => {
    setEditingCustomerId(null);
    setFormData({ name: '', phone: '+91 ', tier: 'Member', notes: '' });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (customer) => {
    setEditingCustomerId(customer.id);
    setFormData({
      name: customer.name,
      phone: customer.phone,
      tier: customer.tier,
      notes: customer.notes || ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingCustomerId) {
      updateCustomer(editingCustomerId, formData);
    } else {
      addCustomer(formData);
    }
    setIsModalOpen(false);
  };

  const getCustomerAppointments = (customer) => {
    if (!customer) return [];
    const cleanCustPhone = (customer.phone || '').replace(/[^0-9]/g, '').slice(-10);
    return (appointments || [])
      .filter(a => {
        if (a.customerId && a.customerId === customer.id) return true;
        const cleanAptPhone = (a.customerPhone || '').replace(/[^0-9]/g, '').slice(-10);
        return Boolean(cleanCustPhone && cleanAptPhone && cleanCustPhone === cleanAptPhone);
      })
      .sort((a, b) => {
        const keyA = `${a.date || ''} ${a.startTime || ''} ${a.createdAt || ''}`;
        const keyB = `${b.date || ''} ${b.startTime || ''} ${b.createdAt || ''}`;
        return keyB.localeCompare(keyA);
      });
  };

  const getTierBadge = (tier) => {
    switch (tier) {
      case 'Platinum VIP':
      case 'Royal Bride':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gold-100 text-gold-800 border border-gold-300">★ {tier}</span>;
      case 'Gold':
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">{tier}</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-charcoal-100 text-charcoal-700">{tier}</span>;
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex items-center justify-between gap-2.5 sm:gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="font-serif text-lg sm:text-2xl md:text-3xl font-bold text-charcoal-900 leading-tight whitespace-normal">
            Clientele & VIP Profiles
          </h1>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-3 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 text-[10px] sm:text-xs font-semibold uppercase tracking-wider transition shadow-sm flex items-center space-x-1 sm:space-x-1.5 shrink-0 whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span>Add New Guest</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-sand-200">
        <div className="flex items-center space-x-2 overflow-x-auto w-full sm:w-auto">
          {['all', 'Platinum VIP', 'Gold', 'Silver', 'Member'].map((tier) => (
            <button
              key={tier}
              onClick={() => setSelectedTier(tier)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition whitespace-nowrap ${selectedTier === tier ? 'bg-charcoal-900 text-gold-300' : 'bg-sand-100 text-charcoal-700'
                }`}
            >
              {tier === 'all' ? 'All Guests' : tier}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72">
            <Search className="w-4 h-4 text-charcoal-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or phone..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-800"
            />
          </div>
          <ViewModeToggle viewMode={viewMode} onChange={setViewMode} />
        </div>
      </div>

      {/* Customers List or Card View */}
      {(() => {
        const getCustomerRowMeta = (customer) => {
          const customerApts = getCustomerAppointments(customer);
          const cleanCustPhone = (customer.phone || '').replace(/[^0-9]/g, '').slice(-10);
          const customerInvoices = (invoices || []).filter(inv => {
            if (inv.customerId === customer.id) return true;
            const cleanInvPhone = (inv.customerPhone || '').replace(/[^0-9]/g, '').slice(-10);
            return cleanCustPhone && cleanInvPhone && cleanCustPhone === cleanInvPhone;
          });
          const latestInvoice = customerInvoices[0];

          const renderBillingStatusBadge = () => {
            if (!latestInvoice) return <span className="text-[11px] text-charcoal-400">—</span>;
            const status = latestInvoice.paymentStatus || 'Pending';
            const method = latestInvoice.paymentMethod || 'UPI';
            if (status === 'Paid') {
              return <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800">PAID ({method})</span>;
            }
            if (status === 'Partial') {
              return <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800">PARTIAL ({method})</span>;
            }
            return <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-red-100 text-red-700">PENDING</span>;
          };

          return { customerApts, renderBillingStatusBadge };
        };

        if (viewMode === 'card') {
          return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCustomers.map((customer) => {
                const { customerApts, renderBillingStatusBadge } = getCustomerRowMeta(customer);
                return (
                  <div key={customer.id} className="bg-white rounded-3xl border border-sand-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-serif text-base font-bold text-charcoal-900 truncate">{customer.name}</h3>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-sand-100 text-charcoal-400 font-mono inline-block mt-0.5">{customer.id}</span>
                        </div>
                        {getTierBadge(customer.tier)}
                      </div>

                      <div className="flex items-center justify-between text-xs text-charcoal-700">
                        <span className="inline-flex items-center space-x-1.5 font-medium">
                          <Phone className="w-3.5 h-3.5 text-charcoal-400 shrink-0" />
                          <span>{customer.phone}</span>
                        </span>
                        {renderBillingStatusBadge()}
                      </div>

                      <div className="p-3 rounded-2xl bg-sand-50/80 border border-sand-200 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-charcoal-500">Latest Visit:</span>
                          <span className="font-semibold text-charcoal-900">
                            {customerApts[0]?.date || customer.lastVisit || '—'}
                            {customerApts[0]?.startTime ? ` • ${formatTime12Hour(customerApts[0].startTime)}` : ''}
                          </span>
                        </div>
                        {customerApts[0]?.serviceName && (
                          <div className="text-[11px] text-gold-700 font-medium truncate" title={customerApts[0].serviceName}>
                            {customerApts[0].serviceName}
                          </div>
                        )}
                        <div className="flex items-center justify-between pt-1 border-t border-sand-200/70">
                          <span className="text-charcoal-600 font-semibold">{customer.visitsCount} visits</span>
                          <strong className="font-serif text-sm text-charcoal-900">{settings.currencySymbol}{(customer.totalSpent || 0).toLocaleString('en-IN')}</strong>
                        </div>
                      </div>

                      {customer.notes && (
                        <p className="text-[11px] text-charcoal-500 truncate" title={customer.notes}>{customer.notes}</p>
                      )}
                    </div>

                    <div className="pt-3 border-t border-sand-100 flex items-center justify-between">
                      <button
                        onClick={() => setSelectedCustomerHistory(customer)}
                        className="px-3 py-1.5 text-gold-700 bg-gold-50 hover:bg-gold-100 rounded-xl text-[10px] font-bold uppercase tracking-wider transition"
                      >
                        History ({customerApts.length})
                      </button>
                      <button
                        onClick={() => handleOpenEdit(customer)}
                        className="px-3 py-1.5 text-charcoal-700 hover:text-gold-600 rounded-xl bg-sand-50 hover:bg-sand-100 border border-sand-200 text-[10px] font-bold uppercase tracking-wider inline-flex items-center space-x-1 transition"
                      >
                        <Edit className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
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
                    <th className="py-3.5 px-6 whitespace-nowrap">Guest Name</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Phone Number</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Date &amp; Time</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Membership Tier</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Total Visits</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Total Spend ({settings.currencySymbol})</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Billing Status</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Special Notes</th>
                    <th className="py-3.5 px-6 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-100">
                  {filteredCustomers.map((customer) => {
                    const { customerApts, renderBillingStatusBadge } = getCustomerRowMeta(customer);
                    return (
                      <tr key={customer.id} className="hover:bg-sand-50/80 transition whitespace-nowrap">
                        <td className="py-3.5 px-6 whitespace-nowrap">
                          <div className="flex items-center space-x-2">
                            <span className="text-sm font-semibold text-charcoal-900 font-serif whitespace-nowrap">{customer.name}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-sand-100 text-charcoal-400 font-mono whitespace-nowrap">{customer.id}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-charcoal-700 whitespace-nowrap">
                          <div className="flex items-center space-x-1.5 whitespace-nowrap">
                            <Phone className="w-3.5 h-3.5 text-charcoal-400 shrink-0" />
                            <span className="whitespace-nowrap font-medium">{customer.phone}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-charcoal-700">
                          <span className="font-semibold block">
                            {customerApts[0]?.date || customer.lastVisit || '—'}
                          </span>
                          {customerApts[0]?.startTime && (
                            <span className="text-[10px] text-gold-700 font-bold block">
                              {formatTime12Hour(customerApts[0].startTime)}
                            </span>
                          )}
                          {customerApts[0]?.serviceName && (
                            <span className="text-[10px] text-charcoal-500 block max-w-[180px] truncate" title={customerApts[0].serviceName}>
                              {customerApts[0].serviceName}
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {getTierBadge(customer.tier)}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-charcoal-900 whitespace-nowrap">
                          {customer.visitsCount} visits
                        </td>
                        <td className="py-3.5 px-4 font-serif font-bold text-charcoal-900 text-sm whitespace-nowrap">
                          {settings.currencySymbol}{(customer.totalSpent || 0).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {renderBillingStatusBadge()}
                        </td>
                        <td className="py-3.5 px-4 text-charcoal-500 max-w-xs truncate text-[11px] whitespace-nowrap" title={customer.notes || ''}>
                          {customer.notes || '—'}
                        </td>
                        <td className="py-3.5 px-6 text-right space-x-2 whitespace-nowrap">
                          <button
                            onClick={() => setSelectedCustomerHistory(customer)}
                            className="px-2.5 py-1 text-gold-700 bg-gold-50 hover:bg-gold-100 rounded-lg text-[10px] font-bold uppercase tracking-wider whitespace-nowrap"
                          >
                            History ({customerApts.length})
                          </button>
                          <button
                            onClick={() => handleOpenEdit(customer)}
                            className="p-1.5 text-charcoal-600 hover:text-gold-600 rounded-lg hover:bg-sand-100 transition inline-flex items-center justify-center align-middle"
                            title="Edit Guest"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* Customer Booking History Drawer / Modal */}
      {selectedCustomerHistory && (
        <div className="fixed inset-0 z-50 bg-charcoal-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-sand-200 relative animate-in zoom-in-95 max-h-[85vh] flex flex-col">
            <button
              onClick={() => setSelectedCustomerHistory(null)}
              className="absolute top-5 right-5 text-charcoal-400 hover:text-charcoal-900"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b border-sand-200 pb-4 mb-4">
              <span className="text-[10px] uppercase tracking-widest text-gold-600 font-bold">
                Guest Dossier
              </span>
              <h3 className="font-serif text-2xl font-bold text-charcoal-900 mt-0.5">
                {selectedCustomerHistory.name}
              </h3>
              <p className="text-xs text-charcoal-500 mt-1">
                {selectedCustomerHistory.phone} • {selectedCustomerHistory.tier} • Lifetime Spend: {settings.currencySymbol}{(selectedCustomerHistory.totalSpent || 0).toLocaleString('en-IN')}
              </p>
              {selectedCustomerHistory.notes && (
                <p className="text-xs text-charcoal-700 bg-sand-50 p-2.5 rounded-xl border border-sand-200 mt-2 italic">
                  "{selectedCustomerHistory.notes}"
                </p>
              )}
            </div>

            <h4 className="font-serif text-sm font-bold text-charcoal-800 uppercase tracking-wider mb-2">
              Appointment History
            </h4>

            <div className="flex-1 overflow-y-auto divide-y divide-sand-100 pr-1 space-y-2">
              {(() => {
                const historyApts = getCustomerAppointments(selectedCustomerHistory);
                if (historyApts.length === 0) {
                  return (
                    <p className="py-6 text-center text-xs text-charcoal-400">
                      No previous appointments logged for this guest yet.
                    </p>
                  );
                }
                return historyApts.map(apt => (
                  <div key={apt.id} className="p-3 rounded-xl bg-sand-50/60 border border-sand-100 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <strong className="text-charcoal-900">{apt.serviceName}</strong>
                      <span className="font-mono text-gold-700 font-bold">{settings.currencySymbol}{apt.servicePrice}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-charcoal-500">
                      <span>With {apt.staffName} • {apt.date} ({formatTime12Hour(apt.startTime)})</span>
                      <span className="capitalize font-semibold text-charcoal-700">{apt.status}</span>
                    </div>
                  </div>
                ));
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Customer Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-charcoal-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-sand-200 relative animate-in zoom-in-95">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-5 right-5 text-charcoal-400 hover:text-charcoal-900"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-serif text-2xl font-bold text-charcoal-900 mb-1">
              {editingCustomerId ? 'Update Guest Profile' : 'Register New Guest'}
            </h3>


            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Sona Roy"
                  className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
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
                  className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                  Tier / Category
                </label>
                <select
                  value={formData.tier}
                  onChange={(e) => setFormData({ ...formData, tier: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
                >
                  <option value="Platinum VIP">Platinum VIP</option>
                  <option value="Royal Bride">Royal Bride</option>
                  <option value="Gold">Gold</option>
                  <option value="Silver">Silver</option>
                  <option value="Member">Standard Member</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                  Special Preferences & Notes
                </label>
                <textarea
                  rows={3}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Stylist preferences, allergy warnings, favorite tea..."
                  className="w-full p-3 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
                />
              </div>

              <div className="pt-4 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-sand-300 text-xs font-semibold uppercase text-charcoal-600 hover:bg-sand-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 text-xs font-bold uppercase tracking-wider"
                >
                  {editingCustomerId ? 'Save Profile' : 'Create Guest'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

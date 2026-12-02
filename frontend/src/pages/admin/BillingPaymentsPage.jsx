import React, { useState, useMemo } from 'react';
import {
  Receipt, Plus, Printer, Search, DollarSign, CheckCircle2, Clock, AlertCircle,
  FileText, X, Trash2, Edit2, ArrowUpRight, Percent, CreditCard, Scissors, Check, History
} from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import InvoicePrintModal from '../../components/admin/InvoicePrintModal';
import { formatTime12Hour } from '../../services/schedulingEngine';
import ViewModeToggle from '../../components/admin/ViewModeToggle';

export default function BillingPaymentsPage() {
  const { invoices, customers, staff, services, categories, products, settings, createInvoice, updateInvoicePayment, updateInvoice, deleteInvoice } = useSalon();

  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [viewMode, setViewMode] = useState('list');
  const [activePrintInvoice, setActivePrintInvoice] = useState(null);
  const [historyInvoice, setHistoryInvoice] = useState(null);

  // New / Edit Invoice Modal
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [editingInvoiceId, setEditingInvoiceId] = useState(null);
  const [invCustomerId, setInvCustomerId] = useState('');
  const [invCustomerName, setInvCustomerName] = useState('');
  const [invCustomerPhone, setInvCustomerPhone] = useState('');
  const [invStaffId, setInvStaffId] = useState('');
  const [invDiscount, setInvDiscount] = useState(0);
  const [invPaymentMethod, setInvPaymentMethod] = useState('UPI');
  const [invPaidAmount, setInvPaidAmount] = useState('');
  const [invNotes, setInvNotes] = useState('');

  // Service Selection Modal
  const [isServicePickerOpen, setIsServicePickerOpen] = useState(false);
  const [servicePickerSearch, setServicePickerSearch] = useState('');
  const [servicePickerCategory, setServicePickerCategory] = useState('all');

  // Items in current draft invoice
  const [lineItems, setLineItems] = useState([
    { type: 'service', id: services[0]?.id || '', name: services[0]?.name || '', quantity: 1, unitPrice: services[0]?.price || 0, total: services[0]?.price || 0 }
  ]);

  // Payment update modal
  const [settlingInvoice, setSettlingInvoice] = useState(null);
  const [settleAmount, setSettleAmount] = useState('');
  const [settleMethod, setSettleMethod] = useState('UPI');

  const filteredInvoices = invoices.filter(inv => {
    const statusStr = (inv.paymentStatus || 'Pending').toLowerCase();
    const matchesStatus = selectedStatus === 'all' || statusStr === selectedStatus.toLowerCase();
    const matchesSearch =
      (inv.invoiceNumber || '').toLowerCase().includes(search.toLowerCase()) ||
      (inv.customerName || '').toLowerCase().includes(search.toLowerCase()) ||
      (inv.customerPhone || '').includes(search);
    return matchesStatus && matchesSearch;
  });

  // Calculate live draft summary
  const draftSubtotal = lineItems.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
  const draftTaxable = Math.max(0, draftSubtotal - Number(invDiscount || 0));
  const gstRate = settings.includeTaxInBills === false ? 0 : (settings.gstRate !== undefined ? Number(settings.gstRate) : 18);
  const draftCgst = Math.round((draftTaxable * (gstRate / 2)) / 100);
  const draftSgst = Math.round((draftTaxable * (gstRate / 2)) / 100);
  const draftTotalTax = draftCgst + draftSgst;
  const draftGrandTotal = draftTaxable + draftTotalTax;

  // Filtered services for picker
  const filteredPickerServices = useMemo(() => {
    return services.filter(s => {
      const matchCat = servicePickerCategory === 'all' || s.categoryId === servicePickerCategory;
      const matchSearch =
        s.name.toLowerCase().includes(servicePickerSearch.toLowerCase()) ||
        (s.description && s.description.toLowerCase().includes(servicePickerSearch.toLowerCase()));
      return matchCat && matchSearch;
    });
  }, [services, servicePickerCategory, servicePickerSearch]);

  // Toggle service in bill
  const handleToggleServiceInBill = (service) => {
    setLineItems(prev => {
      const existingIndex = prev.findIndex(item => item.type === 'service' && item.id === service.id);
      if (existingIndex >= 0) {
        // If it's the only line item, don't leave array completely empty if removing
        const filtered = prev.filter((_, i) => i !== existingIndex);
        return filtered;
      } else {
        return [
          ...prev,
          {
            type: 'service',
            id: service.id,
            name: service.name,
            quantity: 1,
            unitPrice: service.price,
            total: service.price
          }
        ];
      }
    });
  };

  // Add line item
  const handleAddLineItem = (type) => {
    if (type === 'service') {
      setIsServicePickerOpen(true);
    } else {
      const p = products[0];
      setLineItems(prev => [...prev, { type: 'product', id: p.id, name: p.name, quantity: 1, unitPrice: p.sellingPrice, total: p.sellingPrice }]);
    }
  };

  const handleUpdateLineItem = (index, field, value) => {
    setLineItems(prev => {
      const next = [...prev];
      const item = { ...next[index], [field]: value };

      if (field === 'id') {
        if (item.type === 'service') {
          const s = services.find(x => x.id === value);
          if (s) {
            item.name = s.name;
            item.unitPrice = s.price;
          }
        } else {
          const p = products.find(x => x.id === value);
          if (p) {
            item.name = p.name;
            item.unitPrice = p.sellingPrice;
          }
        }
      }

      item.total = Number(item.unitPrice) * Number(item.quantity);
      next[index] = item;
      return next;
    });
  };

  const handleRemoveLineItem = (index) => {
    setLineItems(prev => prev.filter((_, i) => i !== index));
  };

  const handleCustomerSelect = (cId) => {
    setInvCustomerId(cId);
    const c = customers.find(x => x.id === cId);
    if (c) {
      setInvCustomerName(c.name);
      setInvCustomerPhone(c.phone);
    }
  };

  const handleOpenEditInvoice = (inv) => {
    setEditingInvoiceId(inv.id);
    setInvCustomerId(inv.customerId || '');
    setInvCustomerName(inv.customerName || '');
    setInvCustomerPhone(inv.customerPhone || '');
    const matchedStaff = inv.staffId ? staff.find(s => s.id === inv.staffId) : staff.find(s => s.name === inv.staffName);
    setInvStaffId(matchedStaff?.id || '');
    setInvDiscount(inv.discountAmount || 0);
    setInvPaymentMethod(inv.paymentMethod || 'UPI');
    setInvPaidAmount(inv.paidAmount !== undefined ? String(inv.paidAmount) : '');
    setInvNotes(inv.notes || '');
    setLineItems(
      inv.items && inv.items.length > 0
        ? inv.items.map(it => ({ ...it }))
        : [{ type: 'service', id: services[0]?.id || '', name: services[0]?.name || '', quantity: 1, unitPrice: services[0]?.price || 0, total: services[0]?.price || 0 }]
    );
    setIsInvoiceModalOpen(true);
  };

  const handleDeleteInvoice = (inv) => {
    if (window.confirm(`Delete bill ${inv.invoiceNumber} for ${inv.customerName}?`)) {
      deleteInvoice(inv.id);
    }
  };

  const handleCreateInvoiceSubmit = (e) => {
    e.preventDefault();
    if (lineItems.length === 0) return;

    const paid = invPaidAmount === '' ? draftGrandTotal : Number(invPaidAmount);
    const chosenStaff = staff.find(s => s.id === invStaffId);

    if (editingInvoiceId) {
      const updated = updateInvoice(editingInvoiceId, {
        customerId: invCustomerId || null,
        customerName: invCustomerName || 'Walk-in Guest',
        customerPhone: invCustomerPhone || '+91 ',
        staffId: chosenStaff?.id || '',
        staffName: chosenStaff?.name || '',
        items: lineItems,
        discountAmount: Number(invDiscount || 0),
        paymentMethod: invPaymentMethod,
        paidAmount: paid,
        notes: invNotes
      });
      setEditingInvoiceId(null);
      setIsInvoiceModalOpen(false);
      if (updated) setActivePrintInvoice(updated);
      return;
    }

    const newInv = createInvoice({
      customerId: invCustomerId || null,
      customerName: invCustomerName || 'Walk-in Guest',
      customerPhone: invCustomerPhone || '+91 ',
      staffId: chosenStaff?.id || '',
      staffName: chosenStaff?.name || '',
      items: lineItems,
      discountAmount: Number(invDiscount || 0),
      paymentMethod: invPaymentMethod,
      paidAmount: paid,
      notes: invNotes
    });

    setIsInvoiceModalOpen(false);
    setActivePrintInvoice(newInv);
  };

  const handleSettleDue = (e) => {
    e.preventDefault();
    if (!settleAmount || Number(settleAmount) <= 0) return;
    updateInvoicePayment(settlingInvoice.id, Number(settleAmount), settleMethod);
    setSettlingInvoice(null);
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex items-center justify-between gap-2.5 sm:gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="font-serif text-lg sm:text-2xl md:text-3xl font-bold text-charcoal-900 leading-tight whitespace-normal">
            Billing & Invoices Management
          </h1>
        </div>

        <button
          onClick={() => {
            setEditingInvoiceId(null);
            setInvCustomerId('');
            setInvCustomerName('');
            setInvCustomerPhone('');
            setInvStaffId(staff[0]?.id || '');
            setInvDiscount(0);
            setInvPaymentMethod('UPI');
            setInvNotes('');
            setLineItems([
              { type: 'service', id: services[0]?.id || '', name: services[0]?.name || '', quantity: 1, unitPrice: services[0]?.price || 0, total: services[0]?.price || 0 }
            ]);
            setInvPaidAmount('');
            setIsInvoiceModalOpen(true);
          }}
          className="px-2.5 sm:px-5 py-2 sm:py-2.5 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 text-[10px] sm:text-xs font-semibold uppercase tracking-wider transition shadow-sm flex items-center space-x-1 sm:space-x-1.5 shrink-0 whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span>Generate Tax Invoice (POS)</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-sand-200">
        <div className="flex items-center space-x-2">
          {['all', 'paid', 'partial', 'pending'].map((st) => (
            <button
              key={st}
              onClick={() => setSelectedStatus(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition ${selectedStatus === st ? 'bg-charcoal-900 text-gold-300' : 'bg-sand-100 text-charcoal-700'
                }`}
            >
              {st}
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
              placeholder="Search invoice #, guest, phone..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-800"
            />
          </div>
          <ViewModeToggle viewMode={viewMode} onChange={setViewMode} />
        </div>
      </div>

      {/* Invoices List or Card View */}
      {(() => {
        const renderInvoiceActions = (inv) => (
          <>
            {(inv.dueAmount || 0) > 0 && (
              <button
                onClick={() => {
                  setSettlingInvoice(inv);
                  setSettleAmount(inv.dueAmount);
                }}
                className="px-2.5 py-1 text-gold-700 bg-gold-50 hover:bg-gold-100 rounded-lg text-[10px] font-bold uppercase tracking-wider"
              >
                Collect Due
              </button>
            )}
            <button
              type="button"
              onClick={() => setHistoryInvoice(inv)}
              className="px-2.5 py-1 text-amber-800 hover:text-amber-950 bg-amber-50 hover:bg-amber-100 rounded-lg text-[10px] font-bold uppercase tracking-wider inline-flex items-center space-x-1"
              title="Payment History"
            >
              <History className="w-3 h-3" />
              <span>History</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenEditInvoice(inv)}
              className="px-2.5 py-1 text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 rounded-lg text-[10px] font-bold uppercase tracking-wider inline-flex items-center space-x-1"
              title="Edit Bill"
            >
              <Edit2 className="w-3 h-3" />
              <span>Edit</span>
            </button>
            <button
              onClick={() => setActivePrintInvoice(inv)}
              className="px-2.5 py-1 text-charcoal-700 hover:text-charcoal-900 bg-sand-100 hover:bg-sand-200 rounded-lg text-[10px] font-bold uppercase tracking-wider inline-flex items-center space-x-1"
            >
              <Printer className="w-3 h-3" />
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              onClick={() => handleDeleteInvoice(inv)}
              className="px-2.5 py-1 text-rose-700 hover:text-rose-900 bg-rose-50 hover:bg-rose-100 rounded-lg text-[10px] font-bold uppercase tracking-wider inline-flex items-center space-x-1"
              title="Delete Bill"
            >
              <Trash2 className="w-3 h-3" />
              <span>Delete</span>
            </button>
          </>
        );

        if (viewMode === 'card') {
          return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredInvoices.map((inv) => (
                <div key={inv.id} className="bg-white rounded-3xl border border-sand-200 p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-charcoal-900 block">{inv.invoiceNumber}</span>
                        <span className="text-[11px] text-charcoal-500">
                          {inv.date}{inv.bookingTime ? ` • ${formatTime12Hour(inv.bookingTime)}` : ''}
                        </span>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${(inv.paymentStatus || 'Pending') === 'Paid'
                          ? 'bg-emerald-100 text-emerald-800'
                          : (inv.paymentStatus || 'Pending') === 'Partial'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800'
                          }`}>
                          {inv.paymentStatus || 'Pending'} ({inv.paymentMethod || 'Pay at Salon'})
                        </span>
                        {inv.source === 'qr_self_service' && (
                          <span className="px-1.5 py-0.5 rounded bg-gold-50 text-gold-700 border border-gold-200 text-[9px] font-bold uppercase">QR Booking</span>
                        )}
                      </div>
                    </div>

                    <div>
                      <strong className="block text-base font-serif text-charcoal-900">{inv.customerName}</strong>
                      <span className="text-xs text-charcoal-500 block">{inv.customerPhone}</span>
                      {Array.isArray(inv.items) && inv.items.length > 0 && (
                        <span className="text-[11px] text-charcoal-400 block mt-0.5 truncate" title={inv.items.map(i => i.name).join(', ')}>
                          {inv.items.map(i => i.name).join(', ')}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2 p-2.5 rounded-2xl bg-sand-50 border border-sand-200 text-center">
                      <div>
                        <span className="text-[9px] font-bold uppercase text-charcoal-400 block">Total</span>
                        <strong className="font-serif text-sm text-charcoal-900">{settings.currencySymbol}{(inv.grandTotal || 0).toLocaleString('en-IN')}</strong>
                      </div>
                      <div>
                        <span className="text-[9px] font-bold uppercase text-emerald-700 block">Paid</span>
                        <strong className="font-serif text-sm text-emerald-700">{settings.currencySymbol}{(inv.paidAmount || 0).toLocaleString('en-IN')}</strong>
                      </div>
                      <div>
                        <span className="text-[9px] font-bold uppercase text-rose-700 block">Due</span>
                        <strong className={`font-serif text-sm ${(inv.dueAmount || 0) > 0 ? 'text-red-600' : 'text-charcoal-400'}`}>
                          {settings.currencySymbol}{(inv.dueAmount || 0).toLocaleString('en-IN')}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-sand-100 flex flex-wrap gap-1.5">
                    {renderInvoiceActions(inv)}
                  </div>
                </div>
              ))}
            </div>
          );
        }

        return (
          <div className="bg-white rounded-3xl border border-sand-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-sand-200 bg-sand-50/50 text-charcoal-400 uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-6">Invoice #</th>
                    <th className="py-3 px-4">Date &amp; Time</th>
                    <th className="py-3 px-4">Guest</th>
                    <th className="py-3 px-4">Total ({settings.currencySymbol})</th>
                    <th className="py-3 px-4">Paid</th>
                    <th className="py-3 px-4">Due</th>
                    <th className="py-3 px-4">Method & Status</th>
                    <th className="py-3 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sand-100">
                  {filteredInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-sand-50/80 transition">
                      <td className="py-4 px-6 font-mono font-bold text-charcoal-900">
                        <span>{inv.invoiceNumber}</span>
                        {inv.source === 'qr_self_service' && (
                          <span className="mt-1 inline-block px-1.5 py-0.5 rounded bg-gold-50 text-gold-700 border border-gold-200 font-sans text-[9px] font-bold uppercase tracking-wider">
                            QR Booking
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap text-charcoal-700">
                        <span className="font-semibold block">{inv.date}</span>
                        {inv.bookingTime && (
                          <span className="text-[10px] text-gold-700 font-bold block">
                            {formatTime12Hour(inv.bookingTime)}
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <strong className="block text-charcoal-900 font-serif">{inv.customerName}</strong>
                        <span className="text-[10px] text-charcoal-500 block">{inv.customerPhone}</span>
                        {Array.isArray(inv.items) && inv.items.length > 0 && (
                          <span className="text-[10px] text-charcoal-400 block max-w-[200px] truncate" title={inv.items.map(i => i.name).join(', ')}>
                            {inv.items.map(i => i.name).join(', ')}
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4 font-serif font-bold text-charcoal-900 text-sm whitespace-nowrap">
                        {settings.currencySymbol}{(inv.grandTotal || 0).toLocaleString('en-IN')}
                        <span className="text-[9px] text-charcoal-400 block font-sans font-normal">
                          Incl. {inv.gstRate ?? 18}% GST ({settings.currencySymbol}{(inv.totalTax || 0).toLocaleString('en-IN')})
                        </span>
                      </td>
                      <td className="py-4 px-4 font-semibold text-emerald-700 whitespace-nowrap">
                        {settings.currencySymbol}{(inv.paidAmount || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        {(inv.dueAmount || 0) > 0 ? (
                          <span className="font-bold text-red-600">
                            {settings.currencySymbol}{(inv.dueAmount || 0).toLocaleString('en-IN')}
                          </span>
                        ) : (
                          <span className="text-charcoal-400">₹0</span>
                        )}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${(inv.paymentStatus || 'Pending') === 'Paid'
                          ? 'bg-emerald-100 text-emerald-800'
                          : (inv.paymentStatus || 'Pending') === 'Partial'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-red-100 text-red-800'
                          }`}>
                          {inv.paymentStatus || 'Pending'} ({inv.paymentMethod || 'Pay at Salon'})
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right space-x-1.5 whitespace-nowrap">
                        {renderInvoiceActions(inv)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* POS Create Invoice Modal */}
      {isInvoiceModalOpen && (
        <div className="fixed inset-0 z-50 bg-charcoal-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-sand-200 relative my-8 animate-in zoom-in-95">
            <button
              onClick={() => setIsInvoiceModalOpen(false)}
              className="absolute top-5 right-5 text-charcoal-400 hover:text-charcoal-900"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-serif text-2xl font-bold text-charcoal-900 mb-1">
              {editingInvoiceId ? 'Edit Tax Invoice / Bill' : 'Create Official Tax Invoice'}
            </h3>


            <form onSubmit={handleCreateInvoiceSubmit} className="space-y-5">
              {/* Customer selection */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Select Client
                  </label>
                  <select
                    value={invCustomerId}
                    onChange={(e) => handleCustomerSelect(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500"
                  >
                    <option value="">-- Choose Existing Client --</option>
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Guest Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={invCustomerName}
                    onChange={(e) => setInvCustomerName(e.target.value)}
                    placeholder="Guest name"
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Phone *
                  </label>
                  <input
                    type="tel"
                    required
                    value={invCustomerPhone}
                    onChange={(e) => setInvCustomerPhone(e.target.value)}
                    placeholder="+91..."
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl"
                  />
                </div>
              </div>

              {/* Performed By Staff Selection (for service-wise commission calculation) */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                  Stylist / Staff Performed By
                </label>
                <select
                  value={invStaffId}
                  onChange={(e) => setInvStaffId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900 font-medium"
                >
                  <option value="">-- Select Stylist (Optional) --</option>
                  {staff.filter(s => s.isActive !== false).map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.role})</option>
                  ))}
                </select>
              </div>

              {/* Line Items Container */}
              <div className="space-y-3 border-t border-sand-200 pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-charcoal-800">
                    Billed Services ({lineItems.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsServicePickerOpen(true)}
                    className="px-3.5 py-1.5 rounded-lg bg-gold-500 hover:bg-gold-400 text-charcoal-950 text-xs font-bold uppercase tracking-wider flex items-center space-x-1.5 shadow-sm transition"
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    <span>+ Add Services</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {lineItems.map((item, idx) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-sand-50 border border-sand-200 flex items-center space-x-2 text-xs">
                      <span className="w-16 px-1.5 py-0.5 rounded bg-white text-[10px] uppercase font-bold text-center text-charcoal-500">
                        {item.type}
                      </span>

                      {/* Dropdown for service / product */}
                      <select
                        value={item.id}
                        onChange={(e) => handleUpdateLineItem(idx, 'id', e.target.value)}
                        className="flex-1 px-2 py-1 bg-white border border-sand-200 rounded-lg text-xs"
                      >
                        {item.type === 'service'
                          ? services.map(s => <option key={s.id} value={s.id}>{s.name} (₹{s.price})</option>)
                          : products.map(p => <option key={p.id} value={p.id}>{p.name} (₹{p.sellingPrice} - Stock: {p.stock})</option>)
                        }
                      </select>

                      {/* Qty */}
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => handleUpdateLineItem(idx, 'quantity', e.target.value)}
                        className="w-14 px-2 py-1 bg-white border border-sand-200 rounded-lg text-xs text-center"
                      />

                      {/* Total */}
                      <span className="w-20 text-right font-bold text-charcoal-900">
                        {settings.currencySymbol}{item.total.toLocaleString('en-IN')}
                      </span>

                      {lineItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveLineItem(idx)}
                          className="text-charcoal-400 hover:text-red-500 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Tax & Total Calculation */}
              <div className="p-4 rounded-2xl bg-sand-50/70 border border-sand-200 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-semibold">{settings.currencySymbol}{draftSubtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Discount ({settings.currencySymbol}):</span>
                  <input
                    type="number"
                    min="0"
                    value={invDiscount}
                    onChange={(e) => setInvDiscount(e.target.value)}
                    className="w-24 px-2 py-0.5 bg-white border border-sand-200 rounded text-right text-xs"
                  />
                </div>
                <div className="flex justify-between text-charcoal-500 text-[11px]">
                  <span>GST (18% - CGST 9% + SGST 9%):</span>
                  <span>{settings.currencySymbol}{draftTotalTax.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-sand-200 text-sm font-bold text-charcoal-900 font-serif">
                  <span>Grand Total (Payable):</span>
                  <span>{settings.currencySymbol}{draftGrandTotal.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {/* Payment Details */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={invPaymentMethod}
                    onChange={(e) => setInvPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl"
                  >
                    <option value="UPI">UPI (GooglePay / PhonePe / Paytm)</option>
                    <option value="Card">Credit / Debit Card</option>
                    <option value="Cash">Cash Currency</option>
                    <option value="Mixed">Mixed Modes</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Amount Paid Now ({settings.currencySymbol})
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder={`Full (₹${draftGrandTotal})`}
                    value={invPaidAmount}
                    onChange={(e) => setInvPaidAmount(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="pt-4 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsInvoiceModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-sand-300 text-xs font-semibold uppercase text-charcoal-600 hover:bg-sand-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 text-xs font-bold uppercase tracking-wider"
                >
                  {editingInvoiceId ? 'Save Updated Bill' : 'Generate & View Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Settle Due Modal */}
      {settlingInvoice && (
        <div className="fixed inset-0 z-50 bg-charcoal-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-sand-200 animate-in zoom-in-95">
            <h3 className="font-serif text-xl font-bold text-charcoal-900 mb-1">
              Collect Outstanding Due
            </h3>
            <p className="text-xs text-charcoal-500 mb-4">
              Invoice: {settlingInvoice.invoiceNumber} • Due: {settings.currencySymbol}{settlingInvoice.dueAmount}
            </p>

            <form onSubmit={handleSettleDue} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                  Payment Amount ({settings.currencySymbol}) *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  max={settlingInvoice.dueAmount}
                  value={settleAmount}
                  onChange={(e) => setSettleAmount(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal-700 mb-1">
                  Method
                </label>
                <select
                  value={settleMethod}
                  onChange={(e) => setSettleMethod(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl"
                >
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>

              <div className="pt-3 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setSettlingInvoice(null)}
                  className="px-3 py-1.5 rounded-xl border border-sand-300 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-xl bg-charcoal-900 text-white text-xs font-bold uppercase"
                >
                  Record Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Official Tax Invoice Print Modal */}
      {activePrintInvoice && (
        <InvoicePrintModal
          invoice={activePrintInvoice}
          onClose={() => setActivePrintInvoice(null)}
        />
      )}

      {/* Select Multiple Services Modal / Dialog */}
      {isServicePickerOpen && (
        <div className="fixed inset-0 z-50 bg-charcoal-950/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-sand-200 relative animate-in zoom-in-95 flex flex-col max-h-[88vh]">
            <button
              onClick={() => setIsServicePickerOpen(false)}
              className="absolute top-5 right-5 text-charcoal-400 hover:text-charcoal-900 transition p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="border-b border-sand-200 pb-3 mb-4">
              <span className="text-[10px] font-bold uppercase tracking-widest text-gold-600">
                Service Catalog & Treatments
              </span>
              <h3 className="font-serif text-2xl font-bold text-charcoal-900 mt-0.5">
                Select Services for Bill
              </h3>
              <p className="text-xs text-charcoal-500 mt-0.5">
                Click any service to add or remove it from the tax invoice. Total automatically recalculates.
              </p>
            </div>

            {/* Search and Category Filters */}
            <div className="space-y-3 mb-4">
              <div className="relative">
                <Search className="w-4 h-4 text-charcoal-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={servicePickerSearch}
                  onChange={(e) => setServicePickerSearch(e.target.value)}
                  placeholder="Search service name or description..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
                />
              </div>

              {/* Category Pills */}
              <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 scrollbar-none">
                <button
                  type="button"
                  onClick={() => setServicePickerCategory('all')}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider whitespace-nowrap transition ${servicePickerCategory === 'all'
                    ? 'bg-charcoal-900 text-gold-300'
                    : 'bg-sand-100 text-charcoal-600 hover:bg-sand-200'
                    }`}
                >
                  All ({services.length})
                </button>
                {(categories || []).map(cat => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setServicePickerCategory(cat.id)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider whitespace-nowrap transition ${servicePickerCategory === cat.id
                      ? 'bg-charcoal-900 text-gold-300'
                      : 'bg-sand-100 text-charcoal-600 hover:bg-sand-200'
                      }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Services List / Grid */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-2 divide-y divide-sand-100 min-h-[220px]">
              {filteredPickerServices.length === 0 ? (
                <div className="py-12 text-center text-xs text-charcoal-400">
                  No services found matching "{servicePickerSearch}".
                </div>
              ) : (
                filteredPickerServices.map(service => {
                  const isSelected = lineItems.some(item => item.type === 'service' && item.id === service.id);
                  return (
                    <div
                      key={service.id}
                      onClick={() => handleToggleServiceInBill(service)}
                      className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${isSelected
                        ? 'bg-gold-50/70 border-gold-400 shadow-sm'
                        : 'bg-sand-50/40 border-sand-200 hover:bg-sand-50 hover:border-sand-300'
                        }`}
                    >
                      <div className="flex items-center space-x-3 min-w-0">
                        {service.image ? (
                          <img
                            src={service.image}
                            alt={service.name}
                            className="w-12 h-12 rounded-xl object-cover border border-sand-200 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-sand-200/60 flex items-center justify-center shrink-0">
                            <Scissors className="w-5 h-5 text-charcoal-400" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="font-serif font-bold text-sm text-charcoal-900 truncate">
                            {service.name}
                          </h4>
                          <p className="text-[11px] text-charcoal-500 line-clamp-1">
                            {service.duration} mins • {service.categoryName || 'Salon Service'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3 shrink-0">
                        <span className="font-serif font-bold text-base text-charcoal-900">
                          {settings.currencySymbol}{service.price?.toLocaleString('en-IN')}
                        </span>
                        <div
                          className={`w-6 h-6 rounded-lg flex items-center justify-center transition ${isSelected
                            ? 'bg-charcoal-900 text-gold-400'
                            : 'border-2 border-sand-300 bg-white text-transparent'
                            }`}
                        >
                          <Check className="w-4 h-4 stroke-[3]" />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Modal Bottom Action */}
            <div className="pt-4 border-t border-sand-200 mt-3 flex items-center justify-between">
              <span className="text-xs text-charcoal-600 font-medium">
                Selected: <strong>{lineItems.filter(i => i.type === 'service').length}</strong> service(s)
              </span>
              <button
                type="button"
                onClick={() => setIsServicePickerOpen(false)}
                className="px-6 py-2 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 font-bold text-xs uppercase tracking-wider transition shadow-sm"
              >
                Done & Update Bill
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Step-by-Step Billing Payment History Modal */}
      {historyInvoice && (() => {
        const steps = Array.isArray(historyInvoice.paymentHistory) && historyInvoice.paymentHistory.length > 0
          ? historyInvoice.paymentHistory
          : (historyInvoice.paidAmount > 0 ? [{
            id: 'legacy-1',
            amount: historyInvoice.paidAmount,
            date: historyInvoice.date,
            time: historyInvoice.bookingTime || '',
            paymentMethod: historyInvoice.paymentMethod || 'Cash',
            totalPaidAfter: historyInvoice.paidAmount,
            remainingDue: historyInvoice.dueAmount
          }] : []);

        return (
          <div className="fixed inset-0 z-50 bg-charcoal-950/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-sand-200 relative max-h-[90vh] flex flex-col">
              <button
                type="button"
                onClick={() => setHistoryInvoice(null)}
                className="absolute top-5 right-5 text-charcoal-400 hover:text-charcoal-900 p-1 rounded-full hover:bg-sand-100"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Bill Header */}
              <div className="pb-4 border-b border-sand-200 pr-8">
                <span className="text-[10px] font-bold uppercase tracking-widest text-gold-600 block">
                </span>
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-charcoal-900 mt-0.5">
                  {historyInvoice.customerName} — {historyInvoice.invoiceNumber}
                </h3>
                <p className="text-xs text-charcoal-500 mt-0.5">
                  Phone: {historyInvoice.customerPhone} • Date: {historyInvoice.date}
                </p>
              </div>

              {/* Summary Strip */}
              <div className="grid grid-cols-4 gap-3 my-4">
                <div className="p-3 rounded-2xl bg-sand-50 border border-sand-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-500 block">Total Bill</span>
                  <strong className="font-serif text-lg text-charcoal-900">
                    {settings.currencySymbol}{(historyInvoice.grandTotal || 0).toLocaleString('en-IN')}
                  </strong>
                </div>
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 block">Total Paid</span>
                  <strong className="font-serif text-lg text-emerald-900">
                    {settings.currencySymbol}{(historyInvoice.paidAmount || 0).toLocaleString('en-IN')}
                  </strong>
                </div>
                <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 block">Remaining Due</span>
                  <strong className="font-serif text-lg text-rose-900">
                    {settings.currencySymbol}{(historyInvoice.dueAmount || 0).toLocaleString('en-IN')}
                  </strong>
                </div>
                <div className="p-3 rounded-2xl bg-indigo-50 border border-indigo-200">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 block">Installments</span>
                  <strong className="font-serif text-lg text-indigo-900">
                    {(historyInvoice.paymentHistory || []).length}
                  </strong>
                </div>
              </div>

              {/* Itemized Bill & Tax Summary (Like Invoice) */}
              {Array.isArray(historyInvoice.items) && historyInvoice.items.length > 0 && (
                <div className="mb-4 border border-sand-200 rounded-2xl overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-sand-200 bg-sand-50/70 text-charcoal-400 uppercase tracking-wider text-[10px]">
                        <th className="py-2.5 px-4">Item Description</th>
                        <th className="py-2.5 px-3">Type</th>
                        <th className="py-2.5 px-3 text-center">Qty</th>
                        <th className="py-2.5 px-3 text-right">Rate</th>
                        <th className="py-2.5 px-4 text-right">Amount ({settings.currencySymbol})</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sand-100">
                      {historyInvoice.items.map((item, i) => (
                        <tr key={i}>
                          <td className="py-2.5 px-4 font-semibold text-charcoal-900">{item.name}</td>
                          <td className="py-2.5 px-3 text-charcoal-500 capitalize">{item.type || 'service'}</td>
                          <td className="py-2.5 px-3 text-center text-charcoal-700">{item.quantity || 1}</td>
                          <td className="py-2.5 px-3 text-right text-charcoal-700">
                            {settings.currencySymbol}{Number(item.unitPrice || item.price || 0).toLocaleString('en-IN')}
                          </td>
                          <td className="py-2.5 px-4 text-right font-bold text-charcoal-900">
                            {settings.currencySymbol}{Number(item.total || item.unitPrice || item.price || 0).toLocaleString('en-IN')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="bg-sand-50/40 px-4 py-3 border-t border-sand-200 flex justify-end">
                    <div className="w-full sm:w-64 space-y-1 text-xs">
                      <div className="flex justify-between text-charcoal-600">
                        <span>Subtotal:</span>
                        <span>{settings.currencySymbol}{Number(historyInvoice.subtotal || 0).toLocaleString('en-IN')}</span>
                      </div>
                      {Number(historyInvoice.totalTax || 0) > 0 && (
                        <>
                          <div className="flex justify-between text-charcoal-500">
                            <span>CGST ({(historyInvoice.gstRate || 18) / 2}%):</span>
                            <span>{settings.currencySymbol}{Number(historyInvoice.cgstAmount || 0).toLocaleString('en-IN')}</span>
                          </div>
                          <div className="flex justify-between text-charcoal-500">
                            <span>SGST ({(historyInvoice.gstRate || 18) / 2}%):</span>
                            <span>{settings.currencySymbol}{Number(historyInvoice.sgstAmount || 0).toLocaleString('en-IN')}</span>
                          </div>
                        </>
                      )}
                      <div className="flex justify-between font-bold text-charcoal-900 pt-1 border-t border-sand-200 text-sm">
                        <span>Grand Total:</span>
                        <span>{settings.currencySymbol}{Number(historyInvoice.grandTotal || 0).toLocaleString('en-IN')}</span>
                      </div>

                      {steps.length > 0 && (
                        <div className="pt-1.5 pb-1 space-y-1.5 border-t border-sand-200">
                          {steps.map((st, idx) => (
                            <div key={st.id || idx} className="text-[11px] border-b border-sand-100 pb-1 last:border-b-0 last:pb-0">
                              <div className="flex justify-between items-center">
                                <span className="font-semibold text-charcoal-800">
                                  #{idx + 1} • {st.date}{st.time ? ` ${st.time}` : ''} • {st.paymentMethod}
                                </span>
                                <span className="font-bold text-emerald-700">
                                  +{settings.currencySymbol}{Number(st.amount || 0).toLocaleString('en-IN')}
                                </span>
                              </div>
                              <div className="flex justify-between items-center text-[10px] text-charcoal-500 mt-0.5">
                                <span>
                                  {Number(st.remainingDue || 0) <= 0 ? 'Complete Paid' : 'Partial'}
                                </span>
                                <span className="text-rose-700 font-semibold">
                                  Due: {settings.currencySymbol}{Number(st.remainingDue || 0).toLocaleString('en-IN')}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex justify-between font-bold text-emerald-700 pt-1 border-t border-sand-200">
                        <span>Amount Paid:</span>
                        <span>{settings.currencySymbol}{Number(historyInvoice.paidAmount || 0).toLocaleString('en-IN')}</span>
                      </div>
                      <div className="flex justify-between font-bold text-rose-700">
                        <span>Balance Due:</span>
                        <span>{settings.currencySymbol}{Number(historyInvoice.dueAmount || 0).toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

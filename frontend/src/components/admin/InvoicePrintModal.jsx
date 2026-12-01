import React from 'react';
import { X, Printer, Download, Sparkles, CheckCircle2 } from 'lucide-react';
import { useSalon } from '../../context/SalonContext';

export default function InvoicePrintModal({ invoice, onClose }) {
  const { settings } = useSalon();

  if (!invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-charcoal-950/80 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-2xl w-full my-4 sm:my-8 shadow-2xl border border-sand-300 overflow-hidden animate-in zoom-in-95">
        {/* Modal Action Bar (Hidden during print) */}
        <div className="no-print bg-charcoal-900 text-white px-6 py-4 flex items-center justify-between">
          <span className="font-serif text-sm font-semibold tracking-wider text-gold-300 uppercase">
            Official Tax Invoice Viewer
          </span>
          <div className="flex items-center space-x-3">
            <button
              onClick={handlePrint}
              className="px-4 py-1.5 rounded-lg bg-gold-500 text-charcoal-950 text-xs font-bold uppercase tracking-wider hover:bg-gold-400 flex items-center space-x-1.5 shadow"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Download PDF</span>
            </button>
            <button
              onClick={onClose}
              className="text-charcoal-400 hover:text-white p-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Container */}
        <div id="printable-invoice" className="p-8 sm:p-12 text-charcoal-900 bg-white">
          {/* Header */}
          <div className="flex items-start justify-between border-b-2 border-charcoal-900 pb-6 mb-6">
            <div className="space-y-1">
              <div className="flex items-center space-x-2">
                {settings?.logoImage
                  ? <img src={settings.logoImage} alt="logo" className="w-8 h-8 object-contain" />
                  : <Sparkles className="w-6 h-6 text-gold-600" />
                }
                <h1 className="font-serif text-2xl font-bold tracking-widest uppercase text-charcoal-950">
                  {settings?.logoName || settings?.shortName || 'AURA'}
                </h1>
              </div>
              <p className="text-[10px] tracking-[0.2em] uppercase text-charcoal-600 font-semibold">
                Haute Coiffure & Luxury Wellness Sanctuary
              </p>
              <p className="text-xs text-charcoal-500 max-w-sm mt-1">
                {settings.address}
              </p>
              <p className="text-xs text-charcoal-500">
                GSTIN: <strong>{settings.gstNumber}</strong> • Phone: {settings.phone}
              </p>
            </div>

            <div className="text-right space-y-1">
              <span className="text-xs uppercase tracking-widest font-bold text-gold-700 bg-gold-50 border border-gold-200 px-3 py-1 rounded-full inline-block">
                Tax Invoice
              </span>
              <p className="font-mono text-sm font-bold text-charcoal-950 pt-2">
                {invoice.invoiceNumber}
              </p>
              <p className="text-xs text-charcoal-500">
                Date: {invoice.date}
              </p>
              <span className={`inline-block text-[10px] uppercase font-bold px-2 py-0.5 rounded ${invoice.paymentStatus === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}>
                Payment: {invoice.paymentStatus} ({invoice.paymentMethod})
              </span>
            </div>
          </div>

          {/* Billed To */}
          <div className="mb-6 p-4 rounded-xl bg-sand-50/70 border border-sand-200 flex justify-between text-xs">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-charcoal-400 font-semibold block">Guest Name</span>
              <strong className="text-sm text-charcoal-900 font-serif">{invoice.customerName}</strong>
              <p className="text-charcoal-600 mt-0.5">{invoice.customerPhone}</p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase tracking-wider text-charcoal-400 font-semibold block">Place of Supply</span>
              <strong className="text-charcoal-900">West Bengal (19)</strong>

            </div>
          </div>

          {/* Line items table */}
          <table className="w-full text-left text-xs mb-6">
            <thead>
              <tr className="border-b border-charcoal-200 text-charcoal-400 uppercase tracking-wider text-[10px]">
                <th className="py-2.5 font-bold">Item Description</th>
                <th className="py-2.5 font-bold text-center">Type</th>
                <th className="py-2.5 font-bold text-center">Qty</th>
                <th className="py-2.5 font-bold text-right">Rate</th>
                <th className="py-2.5 font-bold text-right">Amount ({settings.currencySymbol})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {invoice.items.map((item, idx) => (
                <tr key={idx} className="text-charcoal-800">
                  <td className="py-3 font-medium">{item.name}</td>
                  <td className="py-3 text-center text-charcoal-500 capitalize">{item.type}</td>
                  <td className="py-3 text-center">{item.quantity}</td>
                  <td className="py-3 text-right">{settings.currencySymbol}{item.unitPrice.toLocaleString('en-IN')}</td>
                  <td className="py-3 text-right font-semibold">
                    {settings.currencySymbol}{(item.total || item.unitPrice * item.quantity).toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals & Tax Calculation Breakdown */}
          <div className="border-t border-charcoal-200 pt-4 flex justify-end">
            <div className="w-72 space-y-1.5 text-xs text-charcoal-700">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span className="font-medium">{settings.currencySymbol}{invoice.subtotal.toLocaleString('en-IN')}</span>
              </div>

              {invoice.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Privilege Discount:</span>
                  <span>- {settings.currencySymbol}{invoice.discountAmount.toLocaleString('en-IN')}</span>
                </div>
              )}

              <div className="flex justify-between text-charcoal-600">
                <span>Taxable Value:</span>
                <span>{settings.currencySymbol}{invoice.taxableAmount.toLocaleString('en-IN')}</span>
              </div>

              <div className="flex justify-between text-charcoal-500 text-[11px]">
                <span>CGST ({invoice.gstRate / 2}%):</span>
                <span>{settings.currencySymbol}{invoice.cgstAmount.toLocaleString('en-IN')}</span>
              </div>

              <div className="flex justify-between text-charcoal-500 text-[11px]">
                <span>SGST ({invoice.gstRate / 2}%):</span>
                <span>{settings.currencySymbol}{invoice.sgstAmount.toLocaleString('en-IN')}</span>
              </div>

              <div className="flex justify-between pt-2 border-t border-charcoal-900 text-sm font-bold text-charcoal-950 font-serif">
                <span>Grand Total:</span>
                <span>{settings.currencySymbol}{invoice.grandTotal.toLocaleString('en-IN')}</span>
              </div>

              {Array.isArray(invoice.paymentHistory) && invoice.paymentHistory.length > 0 && (
                <div className="pt-1.5 space-y-1 border-t border-sand-200">
                  {invoice.paymentHistory.map((st, idx) => (
                    <div key={st.id || idx} className="flex justify-between text-[11px] text-charcoal-600">
                      <span>
                        Installment #{idx + 1} ({st.date}{st.time ? ` ${st.time}` : ''} • {st.paymentMethod}):
                      </span>
                      <span className="font-semibold text-emerald-700">
                        {settings.currencySymbol}{Number(st.amount || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-between text-xs pt-1 text-emerald-700 font-semibold">
                <span>Amount Paid:</span>
                <span>{settings.currencySymbol}{invoice.paidAmount.toLocaleString('en-IN')}</span>
              </div>

              {invoice.dueAmount > 0 && (
                <div className="flex justify-between text-xs text-red-600 font-semibold">
                  <span>Balance Due:</span>
                  <span>{settings.currencySymbol}{invoice.dueAmount.toLocaleString('en-IN')}</span>
                </div>
              )}
            </div>
          </div>

          {/* Footer note */}
          <div className="mt-8 pt-6 border-t border-sand-200 flex justify-between items-end text-[10px] text-charcoal-500">
            <div className="space-y-1">
              <p>Thank you for gracing AURA Salon & Spa.</p>
              <p>Goods once sold cannot be returned. Please retain invoice for warranty.</p>
            </div>
            <div className="text-right">
              <div className="h-10 border-b border-charcoal-300 w-36 mb-1" />
              <p className="font-semibold text-charcoal-700">Authorized Signatory</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

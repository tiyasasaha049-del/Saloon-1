import React, { useState } from 'react';
import {
  Package, AlertTriangle, Plus, ArrowDownRight, ArrowUpRight, Search,
  Truck, DollarSign, Edit, Trash2, X, Check
} from 'lucide-react';
import { useSalon } from '../../context/SalonContext';

export default function InventoryManagementPage() {
  const { products, suppliers, settings, addProduct, updateProduct, deleteProduct, recordStockMovement } = useSalon();

  const [activeTab, setActiveTab] = useState('products'); // 'products', 'suppliers'
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  // Modal State
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [productForm, setProductForm] = useState({
    name: '',
    sku: '',
    category: 'Haircare',
    type: 'Retail',
    costPrice: '',
    sellingPrice: '',
    stock: 10,
    minThreshold: 5,
    unit: 'Bottle',
    supplierId: suppliers[0]?.id || '',
    description: ''
  });

  // Stock Movement Modal
  const [isMovementModalOpen, setIsMovementModalOpen] = useState(false);
  const [movementProductId, setMovementProductId] = useState('');
  const [movementType, setMovementType] = useState('stock-in'); // 'stock-in', 'stock-out'
  const [movementQty, setMovementQty] = useState(1);
  const [movementReason, setMovementReason] = useState('Purchase shipment received');

  const lowStockProducts = products.filter(p => p.stock <= p.minThreshold);
  const totalValuation = products.reduce((sum, p) => sum + (p.stock * p.costPrice), 0);
  const totalRetailValuation = products.filter(p => p.type === 'Retail').reduce((sum, p) => sum + (p.stock * p.sellingPrice), 0);

  const filteredProducts = products.filter(p => {
    const matchesType = typeFilter === 'all' || p.type === typeFilter;
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      p.category.toLowerCase().includes(search.toLowerCase());
    return matchesType && matchesSearch;
  });

  const handleOpenAdd = () => {
    setEditingProductId(null);
    setProductForm({
      name: '',
      sku: `SKU-${Date.now().toString().slice(-6)}`,
      category: 'Haircare',
      type: 'Retail',
      costPrice: '',
      sellingPrice: '',
      stock: 10,
      minThreshold: 5,
      unit: 'Bottle',
      supplierId: suppliers[0]?.id || '',
      description: ''
    });
    setIsProductModalOpen(true);
  };

  const handleOpenEdit = (p) => {
    setEditingProductId(p.id);
    setProductForm({
      name: p.name,
      sku: p.sku,
      category: p.category,
      type: p.type,
      costPrice: p.costPrice,
      sellingPrice: p.sellingPrice,
      stock: p.stock,
      minThreshold: p.minThreshold,
      unit: p.unit,
      supplierId: p.supplierId,
      description: p.description || ''
    });
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = (e) => {
    e.preventDefault();
    const sup = suppliers.find(s => s.id === productForm.supplierId);
    const payload = {
      ...productForm,
      supplierName: sup?.name || 'Authorized Distributor'
    };

    if (editingProductId) {
      updateProduct(editingProductId, payload);
    } else {
      addProduct(payload);
    }
    setIsProductModalOpen(false);
  };

  const handleSaveMovement = (e) => {
    e.preventDefault();
    if (!movementProductId || movementQty <= 0) return;
    recordStockMovement(movementProductId, movementType, movementQty, movementReason);
    setIsMovementModalOpen(false);
    setMovementQty(1);
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-lg sm:text-2xl md:text-3xl font-bold text-charcoal-900 truncate sm:whitespace-normal">
            Inventory & Products Management
          </h1>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => {
              setMovementProductId(products[0]?.id || '');
              setIsMovementModalOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-white border border-sand-300 text-charcoal-800 hover:bg-sand-100 text-xs font-semibold uppercase tracking-wider transition"
          >
            Record Movement (In/Out)
          </button>
          <button
            onClick={handleOpenAdd}
            className="px-5 py-2.5 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 text-xs font-semibold uppercase tracking-wider transition shadow-sm flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Product</span>
          </button>
        </div>
      </div>

      {/* Low-stock Warning Alert Banner */}
      {lowStockProducts.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 flex items-center justify-between shadow-sm">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <div>
              <strong className="text-xs font-bold block uppercase tracking-wider">
                Low Stock Warning: {lowStockProducts.length} Items Below Safe Threshold
              </strong>
            </div>
          </div>
          <button
            onClick={() => {
              setMovementProductId(lowStockProducts[0]?.id || '');
              setMovementType('stock-in');
              setIsMovementModalOpen(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[10px] font-bold uppercase tracking-wider shrink-0"
          >
            Reorder Stock
          </button>
        </div>
      )}

      {/* Metrics Strips (2 per line on phone, 3 per line on tablet/desktop) */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 lg:gap-6">
        <div className="bg-white p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl border border-sand-200 shadow-sm min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-charcoal-400 block truncate">
            Total Stocked Units
          </span>
          <div className="font-serif text-xl sm:text-3xl font-bold text-charcoal-900 mt-1 sm:mt-2 truncate">
            {products.reduce((sum, p) => sum + p.stock, 0)} Units
          </div>
          <span className="text-[10px] sm:text-[11px] text-charcoal-500 block mt-1 truncate">
            Across {products.length} distinct SKUs
          </span>
        </div>

        <div className="bg-white p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl border border-sand-200 shadow-sm min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-charcoal-400 block truncate">
            Cost Valuation (Asset Value)
          </span>
          <div className="font-serif text-xl sm:text-3xl font-bold text-charcoal-900 mt-1 sm:mt-2 truncate">
            {settings.currencySymbol}{totalValuation.toLocaleString('en-IN')}
          </div>
          <span className="text-[10px] sm:text-[11px] text-charcoal-500 block mt-1 truncate">
            Inventory on hand at wholesale cost
          </span>
        </div>

        <div className="col-span-2 md:col-span-1 bg-white p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl border border-sand-200 shadow-sm min-w-0">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-charcoal-400 block truncate">
            Retail Realization Potential
          </span>
          <div className="font-serif text-xl sm:text-3xl font-bold text-emerald-700 mt-1 sm:mt-2 truncate">
            {settings.currencySymbol}{totalRetailValuation.toLocaleString('en-IN')}
          </div>
          <span className="text-[10px] sm:text-[11px] text-emerald-600 block mt-1 truncate">
            Gross potential sales revenue
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-sand-200">
        <div className="flex items-center space-x-2">
          {['all', 'Retail', 'In-Salon Consumable'].map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition ${typeFilter === t ? 'bg-charcoal-900 text-gold-300' : 'bg-sand-100 text-charcoal-700'
                }`}
            >
              {t === 'all' ? 'All Inventory' : t}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-charcoal-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU, product, category..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-800"
          />
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-3xl border border-sand-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-sand-200 bg-sand-50/50 text-charcoal-400 uppercase tracking-wider text-[10px]">
                <th className="py-3 px-6">Product / SKU</th>
                <th className="py-3 px-4">Category & Type</th>
                <th className="py-3 px-4">Cost Price</th>
                <th className="py-3 px-4">Selling Price</th>
                <th className="py-3 px-4">Current Stock</th>
                <th className="py-3 px-4">Supplier</th>
                <th className="py-3 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-100">
              {filteredProducts.map((p) => {
                const isLow = p.stock <= p.minThreshold;
                return (
                  <tr key={p.id} className="hover:bg-sand-50/80 transition">
                    <td className="py-4 px-6">
                      <strong className="block text-sm text-charcoal-900 font-serif">{p.name}</strong>
                      <span className="font-mono text-[10px] text-charcoal-400">{p.sku}</span>
                    </td>
                    <td className="py-4 px-4">
                      <span className="text-charcoal-800 font-medium block">{p.category}</span>
                      <span className="text-[10px] text-charcoal-500 uppercase">{p.type}</span>
                    </td>
                    <td className="py-4 px-4 text-charcoal-600 whitespace-nowrap">
                      {settings.currencySymbol}{p.costPrice.toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 px-4 font-serif font-bold text-charcoal-900 text-sm whitespace-nowrap">
                      {settings.currencySymbol}{p.sellingPrice.toLocaleString('en-IN')}
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <div className="flex items-center space-x-2">
                        <span className={`font-bold ${isLow ? 'text-red-600' : 'text-charcoal-900'}`}>
                          {p.stock} {p.unit}s
                        </span>
                        {isLow && (
                          <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[9px] font-bold uppercase">
                            Low Stock
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-charcoal-400 block">Min Threshold: {p.minThreshold}</span>
                    </td>
                    <td className="py-4 px-4 text-charcoal-700 whitespace-nowrap">
                      {p.supplierName}
                    </td>
                    <td className="py-4 px-6 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => handleOpenEdit(p)}
                        className="p-1.5 text-charcoal-600 hover:text-gold-600 rounded-lg hover:bg-sand-100"
                        title="Edit Product"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Remove product ${p.name}?`)) {
                            deleteProduct(p.id);
                          }
                        }}
                        className="p-1.5 text-charcoal-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                        title="Delete Product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 bg-charcoal-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-sand-200 relative my-8 animate-in zoom-in-95">
            <button
              onClick={() => setIsProductModalOpen(false)}
              className="absolute top-5 right-5 text-charcoal-400 hover:text-charcoal-900"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-serif text-2xl font-bold text-charcoal-900 mb-1">
              {editingProductId ? 'Update Product Record' : 'Register New Inventory Item'}
            </h3>


            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  placeholder="e.g. Kérastase Chronologiste Masque"
                  className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    SKU Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={productForm.sku}
                    onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Classification
                  </label>
                  <select
                    value={productForm.type}
                    onChange={(e) => setProductForm({ ...productForm, type: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl"
                  >
                    <option value="Retail">Retail Sale</option>
                    <option value="In-Salon Consumable">In-Salon Consumable</option>
                    <option value="Equipment">Salon Equipment</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Cost Price ({settings.currencySymbol}) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={productForm.costPrice}
                    onChange={(e) => setProductForm({ ...productForm, costPrice: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Selling Price ({settings.currencySymbol}) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={productForm.sellingPrice}
                    onChange={(e) => setProductForm({ ...productForm, sellingPrice: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Current Stock *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={productForm.stock}
                    onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Min Alert Threshold
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={productForm.minThreshold}
                    onChange={(e) => setProductForm({ ...productForm, minThreshold: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Packaging Unit
                  </label>
                  <input
                    type="text"
                    value={productForm.unit}
                    onChange={(e) => setProductForm({ ...productForm, unit: e.target.value })}
                    placeholder="Bottle, Tube"
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                  Supplier
                </label>
                <select
                  value={productForm.supplierId}
                  onChange={(e) => setProductForm({ ...productForm, supplierId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl"
                >
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div className="pt-4 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-sand-300 text-xs font-semibold uppercase text-charcoal-600 hover:bg-sand-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 text-xs font-bold uppercase tracking-wider"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock In / Out Modal */}
      {isMovementModalOpen && (
        <div className="fixed inset-0 z-50 bg-charcoal-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-sand-200 relative animate-in zoom-in-95">
            <button
              onClick={() => setIsMovementModalOpen(false)}
              className="absolute top-5 right-5 text-charcoal-400 hover:text-charcoal-900"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-serif text-2xl font-bold text-charcoal-900 mb-1">
              Record Stock Movement
            </h3>


            <form onSubmit={handleSaveMovement} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                  Select Product *
                </label>
                <select
                  value={movementProductId}
                  onChange={(e) => setMovementProductId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl"
                >
                  {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name} (Current: {p.stock})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Movement Type
                  </label>
                  <select
                    value={movementType}
                    onChange={(e) => setMovementType(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl"
                  >
                    <option value="stock-in">+ Stock In (Shipment)</option>
                    <option value="stock-out">- Stock Out (Usage/Waste)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={movementQty}
                    onChange={(e) => setMovementQty(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                  Reason / Order Ref
                </label>
                <input
                  type="text"
                  value={movementReason}
                  onChange={(e) => setMovementReason(e.target.value)}
                  placeholder="PO #4921, hair color batch mix, etc."
                  className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl"
                />
              </div>

              <div className="pt-4 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setIsMovementModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-sand-300 text-xs font-semibold uppercase text-charcoal-600 hover:bg-sand-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 text-xs font-bold uppercase tracking-wider"
                >
                  Update Stock Level
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

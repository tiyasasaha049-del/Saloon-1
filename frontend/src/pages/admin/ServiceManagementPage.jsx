import React, { useState } from 'react';
import {
  Scissors, Plus, Edit, Trash2, Clock, Check, X, Search, Sparkles, Filter, Upload, Eye
} from 'lucide-react';
import { useSalon } from '../../context/SalonContext';
import ViewModeToggle from '../../components/admin/ViewModeToggle';

export default function ServiceManagementPage() {
  const { services, categories, settings, addService, updateService, deleteService, addCategory, deleteCategory, updateCategory } = useSalon();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [viewMode, setViewMode] = useState('list');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [viewingService, setViewingService] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    categoryId: '',
    price: '',
    commissionAmount: '',
    duration: 60,
    bufferTime: 15,
    description: '',
    imageUrl: '',
    isActive: true
  });

  // Category Modal State
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [editCatId, setEditCatId] = useState(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatDesc, setEditCatDesc] = useState('');

  const filteredServices = services.filter(srv => {
    const matchesCat = selectedCategory === 'all' || srv.categoryId === selectedCategory;
    const matchesSearch = srv.name.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const handleOpenAdd = () => {
    setEditingServiceId(null);
    setFormData({
      name: '',
      categoryId: categories[0]?.id || '',
      price: '',
      commissionAmount: '',
      duration: 60,
      bufferTime: 15,
      description: '',
      imageUrl: 'https://images.unsplash.com/photo-1560869713-7d0a29430803?auto=format&fit=crop&w=800&q=80',
      isActive: true
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (service) => {
    setEditingServiceId(service.id);
    setFormData({
      name: service.name,
      categoryId: service.categoryId,
      price: service.price,
      commissionAmount: service.commissionAmount !== undefined ? service.commissionAmount : '',
      duration: service.duration,
      bufferTime: service.bufferTime || 15,
      description: service.description,
      imageUrl: service.imageUrl,
      isActive: service.isActive
    });
    setIsModalOpen(true);
  };

  const handleServiceImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 600;
        let w = img.width;
        let h = img.height;
        if (w > maxSide || h > maxSide) {
          if (w > h) {
            h = Math.round((h * maxSide) / w);
            w = maxSide;
          } else {
            w = Math.round((w * maxSide) / h);
            h = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
        setFormData(prev => ({ ...prev, imageUrl: compressedDataUrl }));
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingServiceId) {
      updateService(editingServiceId, {
        ...formData,
        price: Number(formData.price),
        commissionAmount: Math.max(0, Number(formData.commissionAmount || 0)),
        duration: Number(formData.duration),
        bufferTime: Number(formData.bufferTime)
      });
    } else {
      addService({
        ...formData,
        price: Number(formData.price),
        commissionAmount: Math.max(0, Number(formData.commissionAmount || 0)),
        duration: Number(formData.duration),
        bufferTime: Number(formData.bufferTime)
      });
    }
    setIsModalOpen(false);
  };

  const handleAddCategory = (e) => {
    e.preventDefault();
    if (!catName.trim()) return;
    addCategory({ name: catName.trim(), description: catDesc.trim(), icon: 'Sparkles' });
    setCatName('');
    setCatDesc('');
    setIsCatModalOpen(false);
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-lg sm:text-2xl md:text-3xl font-bold text-charcoal-900 truncate sm:whitespace-normal">
            Service Menu & Categories
          </h1>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setIsCatModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-white border border-sand-300 text-charcoal-700 hover:bg-sand-100 text-xs font-semibold uppercase tracking-wider transition"
          >
            Manage Categories
          </button>
          <button
            onClick={handleOpenAdd}
            className="px-5 py-2.5 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 text-xs font-semibold uppercase tracking-wider transition shadow-sm flex items-center space-x-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Service</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-sand-200">
        <div className="flex items-center space-x-2 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 scrollbar-none">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider whitespace-nowrap transition ${selectedCategory === 'all' ? 'bg-charcoal-900 text-gold-300' : 'bg-sand-100 text-charcoal-700'
              }`}
          >
            All Categories ({services.length})
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider whitespace-nowrap transition ${selectedCategory === c.id ? 'bg-charcoal-900 text-gold-300' : 'bg-sand-100 text-charcoal-700'
                }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-charcoal-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search service name..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-800"
            />
          </div>
          <ViewModeToggle viewMode={viewMode} onChange={setViewMode} />
        </div>
      </div>

      {/* Services List or Card View */}
      {viewMode === 'card' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredServices.map((srv) => {
            const cat = categories.find(c => c.id === srv.categoryId);
            return (
              <div key={srv.id} className="bg-white rounded-3xl border border-sand-200 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="relative h-36 bg-sand-100">
                    {srv.imageUrl ? (
                      <img src={srv.imageUrl} alt={srv.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-charcoal-400">
                        <Scissors className="w-8 h-8" />
                      </div>
                    )}
                    <button
                      onClick={() => updateService(srv.id, { isActive: !srv.isActive })}
                      className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shadow ${srv.isActive ? 'bg-emerald-500 text-white' : 'bg-charcoal-700 text-sand-200'}`}
                    >
                      {srv.isActive ? 'Active' : 'Disabled'}
                    </button>
                  </div>
                  <div className="p-4 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gold-700 block">
                      {cat?.name || 'Unassigned'}
                    </span>
                    <h3 className="font-serif text-base font-bold text-charcoal-900 leading-snug">{srv.name}</h3>
                    <p className="text-[11px] text-charcoal-500 line-clamp-2">{srv.description}</p>
                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-sand-100 text-xs">
                      <div>
                        <span className="text-[9px] text-charcoal-400 uppercase font-bold block">Price</span>
                        <strong className="font-serif text-charcoal-900">{settings.currencySymbol}{srv.price.toLocaleString('en-IN')}</strong>
                      </div>
                      <div>
                        <span className="text-[9px] text-charcoal-400 uppercase font-bold block">Commission</span>
                        <strong className="font-mono text-gold-700">{settings.currencySymbol}{Number(srv.commissionAmount || 0).toLocaleString('en-IN')}</strong>
                      </div>
                      <div>
                        <span className="text-[9px] text-charcoal-400 uppercase font-bold block">Duration</span>
                        <strong className="text-charcoal-900">{srv.duration}m (+{srv.bufferTime || 15}m)</strong>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="px-4 py-3 border-t border-sand-100 bg-sand-50/40 flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setViewingService(srv)}
                    className="p-1.5 text-charcoal-600 hover:text-gold-600 rounded-lg hover:bg-sand-100 transition"
                    title="View Service Details"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleOpenEdit(srv)}
                    className="p-1.5 text-charcoal-600 hover:text-gold-600 rounded-lg hover:bg-sand-100 transition"
                    title="Edit Service"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm(`Delete service "${srv.name}"?`)) {
                        deleteService(srv.id);
                      }
                    }}
                    className="p-1.5 text-charcoal-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
                    title="Delete Service"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-sand-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-sand-200 bg-sand-50/50 text-charcoal-400 uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-6">Service</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Duration</th>
                  <th className="py-3 px-4">Buffer</th>
                  <th className="py-3 px-4">Price ({settings.currencySymbol})</th>
                  <th className="py-3 px-4">Commission ({settings.currencySymbol})</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-100">
                {filteredServices.map((srv) => {
                  const cat = categories.find(c => c.id === srv.categoryId);
                  return (
                    <tr key={srv.id} className="hover:bg-sand-50/80 transition">
                      <td className="py-4 px-6 flex items-center space-x-3">
                        <img
                          src={srv.imageUrl}
                          alt={srv.name}
                          className="w-12 h-12 rounded-xl object-cover shrink-0 border border-sand-200"
                        />
                        <div>
                          <strong className="block text-sm text-charcoal-900 font-serif">{srv.name}</strong>
                          <p className="text-[11px] text-charcoal-500 max-w-xs truncate">{srv.description}</p>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-charcoal-700 whitespace-nowrap">
                        {cat?.name || 'Unassigned'}
                      </td>
                      <td className="py-4 px-4 font-semibold text-charcoal-900 whitespace-nowrap">
                        <Clock className="w-3.5 h-3.5 inline mr-1 text-gold-600" />
                        {srv.duration} mins
                      </td>
                      <td className="py-4 px-4 text-charcoal-500 whitespace-nowrap">
                        +{srv.bufferTime || 15} mins
                      </td>
                      <td className="py-4 px-4 font-serif font-bold text-charcoal-900 text-sm whitespace-nowrap">
                        {settings.currencySymbol}{srv.price.toLocaleString('en-IN')}
                      </td>
                      <td className="py-4 px-4 font-mono font-bold text-gold-700 text-xs whitespace-nowrap">
                        {settings.currencySymbol}{Number(srv.commissionAmount || 0).toLocaleString('en-IN')}
                      </td>
                      <td className="py-4 px-4">
                        <button
                          onClick={() => updateService(srv.id, { isActive: !srv.isActive })}
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider transition ${srv.isActive
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-charcoal-100 text-charcoal-600'
                            }`}
                        >
                          {srv.isActive ? 'Active' : 'Disabled'}
                        </button>
                      </td>
                      <td className="py-4 px-6 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setViewingService(srv)}
                          className="p-1.5 text-charcoal-600 hover:text-gold-600 rounded-lg hover:bg-sand-100 transition"
                          title="View Service Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(srv)}
                          className="p-1.5 text-charcoal-600 hover:text-gold-600 rounded-lg hover:bg-sand-100 transition"
                          title="Edit Service"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Delete service "${srv.name}"?`)) {
                              deleteService(srv.id);
                            }
                          }}
                          className="p-1.5 text-charcoal-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
                          title="Delete Service"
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
      )}

      {/* Add / Edit Service Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-charcoal-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-sand-200 relative my-8 animate-in zoom-in-95">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-5 right-5 text-charcoal-400 hover:text-charcoal-900"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-serif text-2xl font-bold text-charcoal-900 mb-1">
              {editingServiceId ? 'Edit Salon Ritual' : 'Create New Ritual'}
            </h3>


            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                  Service Title *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Signature 24K Gold Facial"
                  className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Category *
                  </label>
                  <select
                    required
                    value={formData.categoryId}
                    onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Price ({settings.currencySymbol}) *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="4500"
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Duration (Minutes) *
                  </label>
                  <input
                    type="number"
                    required
                    min="15"
                    step="15"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                    Buffer Time (Minutes)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="5"
                    value={formData.bufferTime}
                    onChange={(e) => setFormData({ ...formData, bufferTime: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                  Staff Commission Amount ({settings.currencySymbol})
                </label>
                <input
                  type="number"
                  min="0"
                  step="10"
                  value={formData.commissionAmount}
                  onChange={(e) => setFormData({ ...formData, commissionAmount: e.target.value })}
                  placeholder="e.g. 500 (automatically added to staff salary when performed)"
                  className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900 font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1.5">
                  Service Image (Upload or URL)
                </label>
                <div className="flex items-center gap-3">
                  {formData.imageUrl && (
                    <img
                      src={formData.imageUrl}
                      alt="Service Preview"
                      className="w-14 h-14 rounded-xl object-cover border border-sand-300 shrink-0"
                    />
                  )}
                  <div className="flex-1 space-y-2">
                    <label className="inline-flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 text-xs font-semibold uppercase tracking-wider cursor-pointer transition shadow-sm">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Image</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleServiceImageUpload}
                        className="hidden"
                      />
                    </label>
                    <input
                      type="text"
                      value={formData.imageUrl}
                      onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                      placeholder="https://images.unsplash.com/... or upload image above"
                      className="w-full px-3 py-2 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-charcoal-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe treatment benefits and steps..."
                  className="w-full p-3 text-xs bg-sand-50 border border-sand-200 rounded-xl focus:border-gold-500 text-charcoal-900"
                />
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="isActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="rounded text-gold-600 focus:ring-gold-500"
                />
                <label htmlFor="isActive" className="text-xs font-medium text-charcoal-800">
                  Enable service on public booking website
                </label>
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
                  {editingServiceId ? 'Save Changes' : 'Create Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Categories Management Modal */}
      {isCatModalOpen && (
        <div className="fixed inset-0 z-50 bg-charcoal-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 shadow-2xl border border-sand-200 relative animate-in zoom-in-95">
            <button
              onClick={() => setIsCatModalOpen(false)}
              className="absolute top-5 right-5 text-charcoal-400 hover:text-charcoal-900"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-serif text-xl font-bold text-charcoal-900 mb-1">
              Service Categories
            </h3>


            <form onSubmit={handleAddCategory} className="space-y-3 mb-6 p-4 rounded-2xl bg-sand-50 border border-sand-200">
              <span className="text-[10px] uppercase font-bold tracking-wider text-charcoal-500 block">
                Add New Category
              </span>
              <input
                type="text"
                required
                placeholder="Category Name (e.g. Eyebrow & Lash Lounge)"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-white border border-sand-200 rounded-xl"
              />
              <input
                type="text"
                placeholder="Short description"
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-white border border-sand-200 rounded-xl"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-charcoal-900 text-gold-300 hover:bg-gold-500 hover:text-charcoal-950 text-xs font-bold uppercase tracking-wider"
              >
                Create Category
              </button>
            </form>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              <span className="text-[10px] uppercase font-bold tracking-wider text-charcoal-400 block">
                Existing Categories ({categories.length})
              </span>
              {categories.map((c) => (
                <div key={c.id} className="p-3 rounded-xl bg-white border border-sand-200 text-xs">
                  {editCatId === c.id ? (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={editCatName}
                        onChange={(e) => setEditCatName(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-sand-50 border border-gold-300 rounded-lg focus:border-gold-500 text-charcoal-900 font-medium"
                        placeholder="Category name"
                        autoFocus
                      />
                      <input
                        type="text"
                        value={editCatDesc}
                        onChange={(e) => setEditCatDesc(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs bg-sand-50 border border-sand-200 rounded-lg text-charcoal-700"
                        placeholder="Description"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (editCatName.trim()) {
                              updateCategory(c.id, { name: editCatName.trim(), description: editCatDesc.trim() });
                            }
                            setEditCatId(null);
                          }}
                          className="flex-1 py-1.5 rounded-lg bg-gold-500 hover:bg-gold-400 text-charcoal-950 text-[10px] font-bold uppercase tracking-wider"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditCatId(null)}
                          className="flex-1 py-1.5 rounded-lg bg-sand-100 hover:bg-sand-200 text-charcoal-700 text-[10px] font-bold uppercase tracking-wider"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <div>
                        <strong className="text-charcoal-900 block font-medium">{c.name}</strong>
                        <span className="text-[10px] text-charcoal-500">{c.description}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 ml-2">
                        <button
                          type="button"
                          onClick={() => { setEditCatId(c.id); setEditCatName(c.name); setEditCatDesc(c.description || ''); }}
                          className="text-charcoal-400 hover:text-gold-600 p-1"
                          title="Edit category"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        {categories.length > 1 && (
                          <button
                            onClick={() => deleteCategory(c.id)}
                            className="text-charcoal-400 hover:text-red-500 p-1"
                            title="Delete category"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Service Full Details Card Modal */}
      {viewingService && (() => {
        const viewCat = categories.find(c => c.id === viewingService.categoryId);
        const durationMins = Number(viewingService.duration || 0);
        const bufferMins = Number(viewingService.bufferTime ?? 15);
        const totalSlotMins = durationMins + bufferMins;
        return (
          <div className="fixed inset-0 z-50 bg-charcoal-950/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-sand-200 overflow-hidden relative my-8 animate-in zoom-in-95">
              {/* Top Image Banner */}
              <div className="relative h-52 sm:h-60 bg-sand-100">
                {viewingService.imageUrl ? (
                  <img
                    src={viewingService.imageUrl}
                    alt={viewingService.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-charcoal-400">
                    <Scissors className="w-12 h-12" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-charcoal-950/80 via-charcoal-950/20 to-transparent" />

                <button
                  type="button"
                  onClick={() => setViewingService(null)}
                  className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-charcoal-800 flex items-center justify-center shadow-lg transition"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-3">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-gold-500 text-charcoal-950 text-[10px] font-bold uppercase tracking-wider mb-1.5">
                      {viewCat?.name || 'Unassigned'}
                    </span>
                    <h3 className="font-serif text-xl sm:text-2xl font-bold text-white leading-snug">
                      {viewingService.name}
                    </h3>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                    viewingService.isActive
                      ? 'bg-emerald-500 text-white'
                      : 'bg-charcoal-700 text-sand-200'
                  }`}>
                    {viewingService.isActive ? 'Active' : 'Disabled'}
                  </span>
                </div>
              </div>

              {/* Card Body: Total Details */}
              <div className="p-6 space-y-5">
                {/* Key Stats Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-2xl bg-sand-50 border border-sand-200">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-400 block">Price</span>
                    <strong className="font-serif text-lg text-charcoal-900">
                      {settings.currencySymbol}{Number(viewingService.price || 0).toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div className="p-3 rounded-2xl bg-gold-50 border border-gold-200">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gold-700 block">Commission</span>
                    <strong className="font-serif text-lg text-gold-900">
                      {settings.currencySymbol}{Number(viewingService.commissionAmount || 0).toLocaleString('en-IN')}
                    </strong>
                  </div>
                  <div className="p-3 rounded-2xl bg-sand-50 border border-sand-200">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-400 block">Duration</span>
                    <strong className="font-serif text-lg text-charcoal-900">
                      {durationMins} mins
                    </strong>
                  </div>
                  <div className="p-3 rounded-2xl bg-sand-50 border border-sand-200">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-400 block">Buffer</span>
                    <strong className="font-serif text-lg text-charcoal-900">
                      +{bufferMins} mins
                    </strong>
                  </div>
                </div>

                {/* Description */}
                <div className="p-4 rounded-2xl bg-sand-50/70 border border-sand-200 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-charcoal-500 block">
                    Service Description
                  </span>
                  <p className="text-xs sm:text-sm text-charcoal-700 leading-relaxed">
                    {viewingService.description || 'No description provided for this service.'}
                  </p>
                </div>

                {/* Extra Summary Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-charcoal-600 bg-sand-50 px-4 py-2.5 rounded-xl border border-sand-200">
                  <span>
                    Total Slot Time: <strong className="text-charcoal-900">{totalSlotMins} mins</strong> ({durationMins}m + {bufferMins}m)
                  </span>
                  <span className="font-mono text-[11px] text-charcoal-400">
                    ID: {viewingService.id}
                  </span>
                </div>

                {/* Footer Buttons */}
                <div className="flex items-center justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const target = viewingService;
                      setViewingService(null);
                      handleOpenEdit(target);
                    }}
                    className="px-4 py-2 rounded-xl border border-sand-300 bg-white hover:bg-sand-100 text-charcoal-800 text-xs font-semibold uppercase tracking-wider transition inline-flex items-center space-x-1.5"
                  >
                    <Edit className="w-3.5 h-3.5 text-gold-600" />
                    <span>Edit Service</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewingService(null)}
                    className="px-5 py-2 rounded-xl bg-charcoal-900 hover:bg-gold-500 text-white hover:text-charcoal-950 text-xs font-bold uppercase tracking-wider transition"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

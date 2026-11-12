import React, { useState, useEffect } from 'react';
import { Plus, Building2, MapPin, Users, Edit, Loader2, X } from 'lucide-react';
import { api } from '../../services/api';

const AdminVenuesPage = () => {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingVenue, setEditingVenue] = useState(null);
  const [formData, setFormData] = useState({
    venue_name: '',
    address: '',
    city: 'Mysuru',
    capacity: 2000
  });

  const loadVenues = async () => {
    try {
      setLoading(true);
      const res = await api.venues.getAll();
      if (res.success) setVenues(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadVenues();
  }, []);

  const handleOpenAdd = () => {
    setEditingVenue(null);
    setFormData({ venue_name: '', address: '', city: 'Mysuru', capacity: 2000 });
    setShowModal(true);
  };

  const handleOpenEdit = (v) => {
    setEditingVenue(v);
    setFormData({
      venue_name: v.venue_name,
      address: v.address,
      city: v.city,
      capacity: v.capacity
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingVenue) {
        await api.admin.updateVenue(editingVenue.venue_id, formData);
      } else {
        await api.admin.createVenue(formData);
      }
      setShowModal(false);
      await loadVenues();
    } catch (err) {
      alert(err.message || 'Operation failed');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900 tracking-tight">Venues & Stadiums</h1>
          <p className="text-xs text-slate-500 mt-0.5">Physical halls, auditoriums, and arenas in the VENUE table</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-xl shadow-sm flex items-center space-x-2"
        >
          <Plus className="w-4 h-4" />
          <span>Add Venue</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {loading ? (
          <div className="col-span-3 py-16 text-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto text-brand-600 mb-2" />
            <span>Loading venues...</span>
          </div>
        ) : venues.map((v) => (
          <div key={v.venue_id} className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-navy-900">{v.venue_name}</h3>
                  <p className="text-xs text-brand-600 font-semibold">{v.city}</p>
                </div>
              </div>
              <button
                onClick={() => handleOpenEdit(v)}
                className="p-1.5 text-slate-400 hover:text-brand-600 hover:bg-slate-50 rounded-lg"
              >
                <Edit className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
              <p className="flex items-start space-x-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0 mt-0.5" />
                <span>{v.address}</span>
              </p>
              <p className="flex items-center space-x-1.5">
                <Users className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                <span>Capacity: <strong>{v.capacity?.toLocaleString()} attendees</strong></span>
              </p>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-navy-900">{editingVenue ? 'Edit Venue' : 'Add New Venue'}</h3>
              <button onClick={() => setShowModal(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label className="font-bold uppercase tracking-wider text-slate-500 block mb-1">Venue Name *</label>
                <input
                  type="text"
                  required
                  value={formData.venue_name}
                  onChange={(e) => setFormData({ ...formData, venue_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="font-bold uppercase tracking-wider text-slate-500 block mb-1">Address *</label>
                <input
                  type="text"
                  required
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold uppercase tracking-wider text-slate-500 block mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-bold uppercase tracking-wider text-slate-500 block mb-1">Capacity *</label>
                  <input
                    type="number"
                    required
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <div className="pt-3 flex space-x-2">
                <button type="submit" className="flex-1 py-2.5 bg-brand-600 text-white font-bold rounded-xl">Save Venue</button>
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2.5 border rounded-xl">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminVenuesPage;

import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Calendar, 
  MapPin, 
  X, 
  Loader2, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';
import { api } from '../../services/api';

const AdminEventsPage = () => {
  const [events, setEvents] = useState([]);
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Form fields
  const [formData, setFormData] = useState({
    title: '',
    category: 'CONCERT',
    venue_id: '',
    event_date: '',
    start_time: '18:00',
    end_time: '21:00',
    description: '',
    image_url: '/images/events/concert.jpg',
    vip_price: 1500,
    premium_price: 999,
    regular_price: 499
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [eventsRes, venuesRes] = await Promise.all([
        api.admin.getEvents(),
        api.venues.getAll()
      ]);

      if (eventsRes.success) setEvents(eventsRes.data);
      if (venuesRes.success) {
        setVenues(venuesRes.data);
        if (venuesRes.data.length > 0 && !formData.venue_id) {
          setFormData(prev => ({ ...prev, venue_id: venuesRes.data[0].venue_id }));
        }
      }
    } catch (err) {
      console.error('Failed to load admin events:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenAdd = () => {
    setEditingEvent(null);
    setFormData({
      title: '',
      category: 'CONCERT',
      venue_id: venues[0]?.venue_id || '',
      event_date: new Date(Date.now() + 86400000 * 7).toISOString().slice(0, 10),
      start_time: '18:00',
      end_time: '21:00',
      description: '',
      image_url: '/images/events/concert.jpg',
      vip_price: 1500,
      premium_price: 999,
      regular_price: 499
    });
    setShowAddModal(true);
  };

  const handleOpenEdit = (ev) => {
    setEditingEvent(ev);
    setFormData({
      title: ev.title,
      category: ev.event_type,
      venue_id: ev.venue_id,
      event_date: ev.event_date,
      start_time: ev.start_time ? ev.start_time.slice(0, 5) : '18:00',
      end_time: ev.end_time ? ev.end_time.slice(0, 5) : '21:00',
      description: ev.description || '',
      image_url: ev.image_url || '/images/events/concert.jpg',
      status: ev.status
    });
    setShowAddModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setFeedback(null);

      if (editingEvent) {
        await api.admin.updateEvent(editingEvent.event_id, {
          title: formData.title,
          event_type: formData.category,
          venue_id: parseInt(formData.venue_id, 10),
          event_date: formData.event_date,
          start_time: formData.start_time,
          end_time: formData.end_time,
          description: formData.description,
          image_url: formData.image_url,
          status: formData.status
        });
        setFeedback({ type: 'success', text: 'Event updated successfully.' });
      } else {
        await api.admin.createEvent({
          title: formData.title,
          event_type: formData.category,
          venue_id: parseInt(formData.venue_id, 10),
          event_date: formData.event_date,
          start_time: formData.start_time,
          end_time: formData.end_time,
          description: formData.description,
          image_url: formData.image_url,
          vip_price: parseFloat(formData.vip_price),
          premium_price: parseFloat(formData.premium_price),
          regular_price: parseFloat(formData.regular_price)
        });
        setFeedback({ type: 'success', text: 'Event created with 56 automatic seat tiers.' });
      }

      setShowAddModal(false);
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Operation failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelEvent = async (eventId, title) => {
    if (!window.confirm(`Mark event "${title}" as CANCELLED?`)) return;
    try {
      await api.admin.cancelEvent(eventId);
      setFeedback({ type: 'success', text: `Event #${eventId} cancelled.` });
      await loadData();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Top Header Row (Screen 9 in Mockup) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900 tracking-tight">Events Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">Manage schedules, seat allocations, and categories</p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-xl shadow-sm transition-colors flex items-center space-x-2 w-fit"
        >
          <Plus className="w-4 h-4" />
          <span>Add Event</span>
        </button>
      </div>

      {/* Feedback banner */}
      {feedback && (
        <div className={`p-4 rounded-2xl border text-sm flex items-center space-x-3 ${
          feedback.type === 'success' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          {feedback.type === 'success' ? <CheckCircle2 className="w-5 h-5 text-emerald-600" /> : <AlertCircle className="w-5 h-5 text-rose-600" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Events Table (Screen 9 in Mockup) */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="py-3.5 px-6">Event</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Date & Time</th>
                <th className="py-3.5 px-4">Venue</th>
                <th className="py-3.5 px-4">Seats</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-slate-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-brand-600 mb-2" />
                    <span>Loading events from database...</span>
                  </td>
                </tr>
              ) : events.length > 0 ? (
                events.map((ev) => (
                  <tr key={ev.event_id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-lg overflow-hidden bg-slate-100 flex-shrink-0">
                          <img
                            src={ev.image_url || '/images/events/concert.jpg'}
                            alt={ev.title}
                            className="w-full h-full object-cover"
                            onError={(e) => { e.target.src = '/images/events/concert.jpg'; }}
                          />
                        </div>
                        <div>
                          <p className="font-bold text-navy-900 text-sm">{ev.title}</p>
                          <p className="text-[11px] text-slate-400">ID #{ev.event_id}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-4 font-semibold text-slate-700">
                      {ev.event_type ? ev.event_type.replace('_', ' ') : 'EVENT'}
                    </td>

                    <td className="py-4 px-4 text-slate-600">
                      <p className="font-medium text-navy-900">{ev.event_date}</p>
                      <p className="text-[11px] text-slate-400">{ev.start_time ? ev.start_time.slice(0, 5) : '18:00'}</p>
                    </td>

                    <td className="py-4 px-4">
                      <p className="font-semibold text-navy-900">{ev.venue_name}</p>
                      <p className="text-[11px] text-slate-400">{ev.city}</p>
                    </td>

                    <td className="py-4 px-4">
                      <span className="font-mono font-bold text-navy-900">{ev.available_seats || 0}</span>
                      <span className="text-slate-400 text-[10px]"> / {ev.total_seats || 56} avail</span>
                    </td>

                    <td className="py-4 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        ev.status === 'UPCOMING'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}>
                        {ev.status}
                      </span>
                    </td>

                    <td className="py-4 px-6 text-right space-x-2">
                      <button
                        onClick={() => handleOpenEdit(ev)}
                        className="p-1.5 text-slate-500 hover:text-brand-600 rounded-lg hover:bg-slate-100"
                        title="Edit Event"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleCancelEvent(ev.event_id, ev.title)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                        title="Cancel Event"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-slate-400">
                    No events found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Event Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 space-y-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-lg text-navy-900">
                {editingEvent ? 'Edit Event' : 'Create New Event'}
              </h3>
              <button onClick={() => setShowAddModal(false)} className="p-1.5 text-slate-400 hover:text-navy-900">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Event Title *</label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Coldplay Tour 2027"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-brand-500/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  >
                    <option value="CONCERT">Concert</option>
                    <option value="MOVIE">Movie</option>
                    <option value="SPORTS">Sports</option>
                    <option value="COLLEGE_EVENT">College Fest</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Venue *</label>
                  <select
                    value={formData.venue_id}
                    onChange={(e) => setFormData({ ...formData, venue_id: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  >
                    {venues.map(v => (
                      <option key={v.venue_id} value={v.venue_id}>{v.venue_name} ({v.city})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Date *</label>
                  <input
                    type="date"
                    value={formData.event_date}
                    onChange={(e) => setFormData({ ...formData, event_date: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Start Time *</label>
                  <input
                    type="time"
                    value={formData.start_time}
                    onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500">End Time *</label>
                  <input
                    type="time"
                    value={formData.end_time}
                    onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              </div>

              {!editingEvent && (
                <div className="pt-2 border-t border-slate-100">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
                    Auto Seat Matrix Prices (56 seats)
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <span className="text-[11px] text-slate-400 block mb-0.5">VIP (Rows A, B)</span>
                      <input
                        type="number"
                        value={formData.vip_price}
                        onChange={(e) => setFormData({ ...formData, vip_price: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block mb-0.5">Premium (C, D)</span>
                      <input
                        type="number"
                        value={formData.premium_price}
                        onChange={(e) => setFormData({ ...formData, premium_price: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-400 block mb-0.5">Regular (E, F, G)</span>
                      <input
                        type="number"
                        value={formData.regular_price}
                        onChange={(e) => setFormData({ ...formData, regular_price: e.target.value })}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Image Asset URL</label>
                <select
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                >
                  <option value="/images/events/concert.jpg">Concert Stage (/images/events/concert.jpg)</option>
                  <option value="/images/events/movie.jpg">Movie Showcase (/images/events/movie.jpg)</option>
                  <option value="/images/events/sports.jpg">Sports Arena (/images/events/sports.jpg)</option>
                  <option value="/images/events/collegefest.jpg">College Fest (/images/events/collegefest.jpg)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Description</label>
                <textarea
                  rows="3"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                ></textarea>
              </div>

              <div className="pt-2 flex items-center space-x-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl text-xs shadow-sm flex items-center justify-center space-x-2"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingEvent ? 'Save Changes' : 'Create Event'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-3 border border-slate-200 rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
};

export default AdminEventsPage;

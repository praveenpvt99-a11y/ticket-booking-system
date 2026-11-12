import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { 
  Search, 
  Filter, 
  RotateCcw, 
  Calendar, 
  MapPin, 
  SlidersHorizontal,
  ChevronDown,
  X,
  Inbox
} from 'lucide-react';
import EventCard from '../components/EventCard';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

const categoryOptions = [
  { id: 'MOVIE', label: 'Movies' },
  { id: 'CONCERT', label: 'Concerts' },
  { id: 'SPORTS', label: 'Sports' },
  { id: 'COLLEGE_EVENT', label: 'College Fests' },
];

const ExplorePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { selectedCity, setSelectedCity } = useAuth();

  // State from URL or defaults
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || 'ALL');
  const [cityFilter, setCityFilter] = useState(searchParams.get('city') || (selectedCity !== 'All Cities' ? selectedCity : 'ALL'));
  const [fromDate, setFromDate] = useState(searchParams.get('from_date') || '');
  const [toDate, setToDate] = useState(searchParams.get('to_date') || '');
  const [sortBy, setSortBy] = useState(searchParams.get('sort') || 'popular');

  // Data state
  const [events, setEvents] = useState([]);
  const [cities, setCities] = useState(['Mysuru', 'Bengaluru']);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Sync state if URL searchParams change
  useEffect(() => {
    const urlCategory = searchParams.get('category');
    if (urlCategory) setSelectedCategory(urlCategory);
    const urlSearch = searchParams.get('search');
    if (urlSearch !== null) setSearchTerm(urlSearch);
  }, [searchParams]);

  // Load available cities
  useEffect(() => {
    const fetchCities = async () => {
      try {
        const res = await api.events.getCities();
        if (res.success && res.data.length > 0) {
          const names = res.data.map(c => c.city).filter(Boolean);
          if (names.length > 0) setCities(names);
        }
      } catch (err) {
        console.warn('Cities load failed:', err.message);
      }
    };
    fetchCities();
  }, []);

  // Fetch events based on current active filters
  const fetchEvents = async () => {
    try {
      setLoading(true);
      const params = {
        search: searchTerm,
        sort: sortBy,
        limit: 30
      };

      if (selectedCategory && selectedCategory !== 'ALL') {
        params.category = selectedCategory;
      }
      if (cityFilter && cityFilter !== 'ALL') {
        params.city = cityFilter;
      }
      if (fromDate) params.from_date = fromDate;
      if (toDate) params.to_date = toDate;

      const res = await api.events.getAll(params);
      if (res.success) {
        setEvents(res.data);
        setTotalCount(res.pagination.total);
      }
    } catch (err) {
      console.error('Failed to load events:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [selectedCategory, cityFilter, fromDate, toDate, sortBy]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchEvents();
  };

  const handleClearAll = () => {
    setSearchTerm('');
    setSelectedCategory('ALL');
    setCityFilter('ALL');
    setFromDate('');
    setToDate('');
    setSortBy('popular');
    setSearchParams({});
  };

  const hasActiveFilters = 
    searchTerm || 
    (selectedCategory && selectedCategory !== 'ALL') || 
    (cityFilter && cityFilter !== 'ALL') || 
    fromDate || 
    toDate || 
    sortBy !== 'popular';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Top Header & Search Area */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-navy-900 tracking-tight">Explore Events</h1>
            <p className="text-sm text-slate-500 mt-1">
              Find concerts, movies, sports and cultural festivals happening around you
            </p>
          </div>

          {/* Mobile Filter Toggle */}
          <div className="flex md:hidden items-center space-x-2">
            <button
              onClick={() => setMobileFilterOpen(true)}
              className="flex-1 flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 bg-white shadow-sm"
            >
              <SlidersHorizontal className="w-4 h-4 text-brand-600" />
              <span>Filters {hasActiveFilters && '• Active'}</span>
            </button>
          </div>
        </div>

        {/* Search Bar & Sort Dropdown Row */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="relative flex-grow w-full">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search events, movies, venues..."
              className="w-full pl-11 pr-24 py-3 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 shadow-sm"
            />
            <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  fetchEvents();
                }}
                className="absolute right-14 top-3.5 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-2 top-2 px-3 py-1.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors"
            >
              Search
            </button>
          </form>

          {/* Sort By Dropdown */}
          <div className="relative w-full sm:w-auto flex-shrink-0">
            <div className="flex items-center space-x-2 bg-white border border-slate-200 rounded-xl px-3 py-2.5 shadow-sm text-sm">
              <span className="text-slate-500 text-xs whitespace-nowrap">Sort by:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-transparent border-none text-navy-900 font-semibold focus:ring-0 text-sm cursor-pointer pr-6"
              >
                <option value="popular">Popular</option>
                <option value="date_asc">Date: Soonest First</option>
                <option value="date_desc">Date: Latest First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="title_asc">Title: A to Z</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Main Layout: Left Filter Sidebar + Event Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Left Sidebar Filter (Desktop) */}
        <aside className="hidden lg:block lg:col-span-1 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6 sticky top-24">
            
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center space-x-2">
                <Filter className="w-4 h-4 text-brand-600" />
                <h3 className="font-bold text-navy-900 text-base">Filters</h3>
              </div>
              {hasActiveFilters && (
                <button
                  onClick={handleClearAll}
                  className="text-xs font-semibold text-brand-600 hover:text-brand-700 hover:underline"
                >
                  Clear All
                </button>
              )}
            </div>

            {/* Category Filter */}
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Category
              </label>
              <div className="space-y-2">
                <label className="flex items-center space-x-3 text-sm text-slate-700 cursor-pointer hover:text-navy-900">
                  <input
                    type="radio"
                    name="category"
                    checked={selectedCategory === 'ALL'}
                    onChange={() => setSelectedCategory('ALL')}
                    className="w-4 h-4 text-brand-600 focus:ring-brand-500 border-slate-300"
                  />
                  <span>All Categories</span>
                </label>
                {categoryOptions.map((cat) => (
                  <label
                    key={cat.id}
                    className="flex items-center space-x-3 text-sm text-slate-700 cursor-pointer hover:text-navy-900"
                  >
                    <input
                      type="radio"
                      name="category"
                      checked={selectedCategory === cat.id}
                      onChange={() => setSelectedCategory(cat.id)}
                      className="w-4 h-4 text-brand-600 focus:ring-brand-500 border-slate-300"
                    />
                    <span>{cat.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Location / City Filter */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center space-x-1.5">
                <MapPin className="w-3.5 h-3.5 text-brand-600" />
                <span>City / Location</span>
              </label>
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-navy-900 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              >
                <option value="ALL">All Cities</option>
                {cities.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Date Range Filter */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center space-x-1.5">
                <Calendar className="w-3.5 h-3.5 text-brand-600" />
                <span>Date Range</span>
              </label>
              <div className="space-y-2">
                <div>
                  <span className="text-[11px] text-slate-400 block mb-1">From</span>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="w-full text-xs rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700 focus:ring-1 focus:ring-brand-500"
                  />
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block mb-1">To</span>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="w-full text-xs rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700 focus:ring-1 focus:ring-brand-500"
                  />
                </div>
              </div>
            </div>

          </div>
        </aside>

        {/* Right Area: Event Cards Grid */}
        <section className="lg:col-span-3 space-y-6">
          
          {/* Active summary row */}
          <div className="flex items-center justify-between text-sm text-slate-500">
            <p>
              Showing <span className="font-semibold text-navy-900">{events.length}</span> {events.length === 1 ? 'event' : 'events'}
            </p>
            {hasActiveFilters && (
              <button
                onClick={handleClearAll}
                className="inline-flex items-center space-x-1 text-xs text-slate-500 hover:text-brand-600"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset filters</span>
              </button>
            )}
          </div>

          {/* Loading Skeletons */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-80 rounded-2xl bg-slate-100 animate-pulse border border-slate-200"></div>
              ))}
            </div>
          ) : events.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {events.map((event) => (
                <EventCard key={event.event_id} event={event} />
              ))}
            </div>
          ) : (
            /* Empty State */
            <div className="p-16 text-center bg-white rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Inbox className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-navy-900">No events found</h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                We couldn't find any events matching your selected criteria. Try adjusting your filters or search terms.
              </p>
              <button
                onClick={handleClearAll}
                className="px-5 py-2.5 rounded-xl bg-brand-600 text-white font-semibold text-sm hover:bg-brand-700 shadow-sm transition-colors inline-block"
              >
                Clear All Filters
              </button>
            </div>
          )}

        </section>

      </div>

      {/* Mobile Filters Slide-over / Modal */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-xs bg-white h-full p-6 space-y-6 overflow-y-auto ml-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h3 className="font-bold text-navy-900 text-lg">Filters</h3>
              <button onClick={() => setMobileFilterOpen(false)} className="p-1 text-slate-400 hover:text-navy-900">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Category */}
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Category</label>
              <div className="space-y-2">
                <label className="flex items-center space-x-3 text-sm text-slate-700">
                  <input
                    type="radio"
                    name="mobile-category"
                    checked={selectedCategory === 'ALL'}
                    onChange={() => setSelectedCategory('ALL')}
                    className="w-4 h-4 text-brand-600"
                  />
                  <span>All Categories</span>
                </label>
                {categoryOptions.map((cat) => (
                  <label key={cat.id} className="flex items-center space-x-3 text-sm text-slate-700">
                    <input
                      type="radio"
                      name="mobile-category"
                      checked={selectedCategory === cat.id}
                      onChange={() => setSelectedCategory(cat.id)}
                      className="w-4 h-4 text-brand-600"
                    />
                    <span>{cat.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Location */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">City</label>
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-navy-900"
              >
                <option value="ALL">All Cities</option>
                {cities.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            {/* Date Range */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Date</label>
              <div className="space-y-2">
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full text-xs rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                />
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full text-xs rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
                />
              </div>
            </div>

            <div className="pt-6 border-t border-slate-100 space-y-2">
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="w-full py-2.5 bg-brand-600 text-white rounded-xl text-sm font-semibold shadow-sm"
              >
                Apply Filters
              </button>
              <button
                onClick={() => {
                  handleClearAll();
                  setMobileFilterOpen(false);
                }}
                className="w-full py-2 text-slate-600 text-xs font-semibold"
              >
                Reset All
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ExplorePage;

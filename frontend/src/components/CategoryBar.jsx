import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Film, Music, Trophy, GraduationCap, Calendar } from 'lucide-react';

const categories = [
  {
    id: 'MOVIE',
    name: 'Movies',
    icon: Film,
    color: 'text-rose-600 bg-rose-50 group-hover:bg-rose-100',
    countText: 'Latest releases'
  },
  {
    id: 'CONCERT',
    name: 'Concerts',
    icon: Music,
    color: 'text-purple-600 bg-purple-50 group-hover:bg-purple-100',
    countText: 'Live shows & tours'
  },
  {
    id: 'SPORTS',
    name: 'Sports',
    icon: Trophy,
    color: 'text-emerald-600 bg-emerald-50 group-hover:bg-emerald-100',
    countText: 'Matches & leagues'
  },
  {
    id: 'COLLEGE_EVENT',
    name: 'College Fests',
    icon: GraduationCap,
    color: 'text-brand-600 bg-brand-50 group-hover:bg-brand-100',
    countText: 'Campus celebrations'
  },
  {
    id: 'ALL',
    name: 'All Events',
    icon: Calendar,
    color: 'text-amber-600 bg-amber-50 group-hover:bg-amber-100',
    countText: 'Explore everything'
  },
];

const CategoryBar = () => {
  const navigate = useNavigate();

  const handleCategoryClick = (catId) => {
    if (catId === 'ALL') {
      navigate('/events');
    } else {
      navigate(`/events?category=${catId}`);
    }
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
      {categories.map((cat) => {
        const IconComponent = cat.icon;
        return (
          <button
            key={cat.id}
            onClick={() => handleCategoryClick(cat.id)}
            className="group p-5 bg-white rounded-2xl border border-slate-200 shadow-card hover:shadow-card-hover hover:border-brand-300 transition-all duration-200 text-left flex flex-col justify-between"
          >
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-colors ${cat.color}`}>
              <IconComponent className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base text-navy-900 group-hover:text-brand-600 transition-colors">
                {cat.name}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                {cat.countText}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
};

export default CategoryBar;

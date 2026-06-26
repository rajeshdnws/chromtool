import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, List, History, Settings as SettingsIcon, MapPin } from 'lucide-react';

export function Sidebar() {
  const location = useLocation();
  const links = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/leads', label: 'Leads Data', icon: List },
    { path: '/history', label: 'Search History', icon: History },
    { path: '/settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <div className="w-64 bg-white border-r border-slate-200 flex flex-col h-full">
      <div className="p-6 flex items-center space-x-3 border-b border-slate-100">
        <div className="bg-blue-600 p-2 rounded-lg shadow-sm">
          <MapPin className="text-white w-6 h-6" />
        </div>
        <h1 className="text-lg font-bold tracking-tight text-blue-900 leading-tight">Lead Extractor<br/><span className="text-sm font-medium text-slate-500">Pro</span></h1>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {links.map((link) => {
          const isActive = location.pathname === link.path;
          const Icon = link.icon;
          return (
            <Link key={link.path} to={link.path} className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-colors ${isActive ? 'bg-blue-50 text-blue-700 font-semibold' : 'text-slate-600 hover:bg-slate-50'}`}>
              <Icon className={`w-5 h-5 ${isActive ? 'text-blue-600' : 'text-slate-400'}`} />
              <span>{link.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

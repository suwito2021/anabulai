import React from 'react';
import { LayoutDashboard, Key, Users, FileBarChart, CheckCircle2, ShieldCheck, ChevronLeft, ChevronRight, Settings } from 'lucide-react';
import { ViewState } from '../types';

interface SidebarProps {
  currentView: ViewState;
  onChangeView: (view: ViewState) => void;
  isOpen: boolean;
  toggleSidebar: () => void;
  isAdmin: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onChangeView, isOpen, toggleSidebar, isAdmin }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'keys', label: 'Input Kunci', icon: Key },
    { id: 'students', label: 'Input Siswa', icon: Users },
    { id: 'results', label: 'Hasil & Analisis', icon: FileBarChart },
    { id: 'reliability', label: 'Uji Reliabilitas', icon: ShieldCheck },
  ];

  // Only show User Management for Admins
  if (isAdmin) {
      menuItems.push({ id: 'users', label: 'Kelola Pengguna', icon: Settings });
  }

  return (
    <div 
      className={`${
        isOpen ? 'w-64' : 'w-20'
      } bg-white border-r border-gray-200 text-gray-700 flex flex-col h-screen fixed left-0 top-0 z-20 transition-all duration-300 shadow-sm`}
    >
      {/* Header */}
      <div className="p-6 flex items-center justify-between border-b border-gray-100 h-20 relative">
        <div className={`flex items-center space-x-3 ${!isOpen && 'justify-center w-full'}`}>
          <div className="bg-blue-600 p-1.5 rounded-lg flex-shrink-0">
            <CheckCircle2 size={24} className="text-white" />
          </div>
          {isOpen && (
             <h1 className="text-xl font-bold tracking-tight text-gray-800 whitespace-nowrap overflow-hidden">
                SmartGraderAI
             </h1>
          )}
        </div>
        
        {/* Toggle Button - Positioned on the border line */}
        <button 
          onClick={toggleSidebar}
          className="absolute -right-3 top-7 bg-white border border-gray-200 text-gray-500 rounded-full p-1.5 shadow-sm hover:bg-gray-50 hover:text-blue-600 transition-colors z-30 flex items-center justify-center"
          title={isOpen ? "Minimize Sidebar" : "Expand Sidebar"}
        >
          {isOpen ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto custom-scrollbar">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          
          return (
            <button
              key={item.id}
              onClick={() => onChangeView(item.id as ViewState)}
              title={!isOpen ? item.label : ''}
              className={`w-full flex items-center px-3 py-3 rounded-xl transition-all duration-200 group ${
                !isOpen ? 'justify-center' : 'space-x-3'
              } ${
                isActive 
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-200' 
                  : 'text-gray-500 hover:bg-gray-50 hover:text-blue-600'
              }`}
            >
              <Icon size={20} className={`flex-shrink-0 ${!isActive && 'group-hover:text-blue-600'}`} />
              {isOpen && <span className="font-medium whitespace-nowrap overflow-hidden text-sm">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Footer Info */}
      <div className="p-4 border-t border-gray-100">
        {isOpen ? (
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
            <div className="flex items-center space-x-2 text-green-600 mb-2">
              <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
              <span className="text-[10px] font-bold uppercase">Status AI: Aktif</span>
            </div>
            <p className="text-[10px] text-gray-400 leading-relaxed">
              Sistem otomatis memeriksa typo pada jawaban esai.
            </p>
          </div>
        ) : (
          <div className="flex justify-center">
             <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" title="AI Active"></div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Sidebar;
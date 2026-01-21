
import React, { useState, useEffect } from 'react';
import { ReceiptItem } from './types';
import Scanner from './components/Scanner';
import Spreadsheet from './components/Spreadsheet';
import Dashboard from './components/Dashboard';
import Auth from './components/Auth';
import { Recycle, FileSpreadsheet, LayoutDashboard, Settings, HelpCircle, LogOut, Save } from 'lucide-react';

const App: React.FC = () => {
  // Use lazy initializer for Auth to prevent flicker
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem('recycle_session_active') === 'true';
  });

  // CRITICAL FIX: Initialize data directly from localStorage 
  // This prevents the empty array [] from overwriting saved data on mount
  const [data, setData] = useState<ReceiptItem[]>(() => {
    const savedData = localStorage.getItem('recycle_ledger_data');
    if (savedData) {
      try {
        return JSON.parse(savedData);
      } catch (e) {
        console.error("Failed to parse saved data", e);
        return [];
      }
    }
    return [];
  });

  const [activeTab, setActiveTab] = useState<'dashboard' | 'spreadsheet'>('spreadsheet');
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');

  // Unified persistence effect
  useEffect(() => {
    setSaveStatus('saving');
    localStorage.setItem('recycle_ledger_data', JSON.stringify(data));
    const timeout = setTimeout(() => setSaveStatus('saved'), 800);
    return () => clearTimeout(timeout);
  }, [data]);

  // Handle Session
  const handleLoginSuccess = () => {
    setIsLoggedIn(true);
    localStorage.setItem('recycle_session_active', 'true');
  };

  const handleLogout = () => {
    if (window.confirm("Are you sure you want to sign out? Your local data will remain saved.")) {
      setIsLoggedIn(false);
      localStorage.removeItem('recycle_session_active');
    }
  };

  const handleDataExtracted = (newItems: ReceiptItem[]) => {
    setData(prev => [...prev, ...newItems]);
    setActiveTab('spreadsheet');
  };

  const handleUpdate = (updatedItem: ReceiptItem) => {
    setData(prev => prev.map(item => item.id === updatedItem.id ? updatedItem : item));
  };

  const handleDelete = (id: string) => {
    if (window.confirm("Are you sure you want to delete this entry?")) {
      setData(prev => prev.filter(item => item.id !== id));
    }
  };

  const handleBulkDelete = (ids: string[]) => {
    if (window.confirm(`Are you sure you want to delete ${ids.length} entries?`)) {
      setData(prev => prev.filter(item => !ids.includes(item.id)));
    }
  };

  if (!isLoggedIn) {
    return <Auth onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Sidebar - Desktop Only */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-900 text-slate-400 p-6 fixed inset-y-0 shadow-2xl z-20">
        <div className="flex items-center gap-3 text-white mb-10">
          <div className="p-2 bg-blue-600 rounded-lg shadow-lg shadow-blue-500/20">
            <Recycle size={24} />
          </div>
          <span className="font-bold text-xl tracking-tight">RecycleLEDGER</span>
        </div>
        
        <nav className="flex-1 flex flex-col gap-2">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'dashboard' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' : 'hover:bg-slate-800'}`}
          >
            <LayoutDashboard size={20} />
            <span className="font-medium">Dashboard</span>
          </button>
          <button 
            onClick={() => setActiveTab('spreadsheet')}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === 'spreadsheet' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50' : 'hover:bg-slate-800'}`}
          >
            <FileSpreadsheet size={20} />
            <span className="font-medium">Ledger</span>
          </button>
        </nav>

        {/* Persistence Status */}
        <div className="px-4 py-3 bg-slate-800/50 rounded-xl mb-4 flex items-center gap-3 border border-slate-700/50">
          <div className={`p-1.5 rounded-full ${saveStatus === 'saving' ? 'bg-amber-500/20 text-amber-500 animate-pulse' : 'bg-green-500/20 text-green-500'}`}>
            <Save size={14} />
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Storage Status</span>
            <span className="text-xs text-slate-300 font-medium">
              {saveStatus === 'saving' ? 'Syncing...' : 'Local Auto-saved'}
            </span>
          </div>
        </div>

        <div className="mt-auto flex flex-col gap-2 pt-6 border-t border-slate-800">
          <button className="flex items-center gap-3 px-4 py-2 hover:text-white transition-colors">
            <Settings size={18} />
            <span className="text-sm">Settings</span>
          </button>
          <button className="flex items-center gap-3 px-4 py-2 hover:text-white transition-colors">
            <HelpCircle size={18} />
            <span className="text-sm">Help Center</span>
          </button>
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-2 text-red-400 hover:text-red-300 transition-colors mt-2"
          >
            <LogOut size={18} />
            <span className="text-sm font-semibold">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 md:ml-64 p-4 md:p-8 flex flex-col">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {activeTab === 'dashboard' ? 'Overview' : 'Dynamic Ledger'}
            </h1>
            <p className="text-slate-500 text-sm">Automated reconciliation from receipt scans</p>
          </div>
          <div className="flex items-center gap-4">
            <Scanner onDataExtracted={handleDataExtracted} />
          </div>
        </header>

        {/* Dynamic Views */}
        <div className="flex-1">
          {activeTab === 'dashboard' ? (
            <Dashboard data={data} />
          ) : (
            <Spreadsheet 
              data={data} 
              onUpdate={handleUpdate} 
              onDelete={handleDelete}
              onBulkDelete={handleBulkDelete}
            />
          )}
        </div>

        {/* Mobile Nav */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t p-2 flex justify-around shadow-2xl z-[50]">
          <button 
            onClick={() => setActiveTab('dashboard')}
            className={`p-3 rounded-xl ${activeTab === 'dashboard' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400'}`}
          >
            <LayoutDashboard size={24} />
          </button>
          <button 
            onClick={() => setActiveTab('spreadsheet')}
            className={`p-3 rounded-xl ${activeTab === 'spreadsheet' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400'}`}
          >
            <FileSpreadsheet size={24} />
          </button>
          <button 
            onClick={handleLogout}
            className="p-3 text-red-500 rounded-xl"
          >
            <LogOut size={24} />
          </button>
        </div>
      </main>
    </div>
  );
};

export default App;

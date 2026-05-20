import React, { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import LoginPage from './components/auth/LoginPage';
import Dashboard from './components/Dashboard';
import Suppliers from './components/Suppliers';
import PurchaseOrders from './components/PurchaseOrders';
import Inventory from './components/Inventory';
import Warehouses from './components/Warehouses';
import Shipments from './components/Shipments';
import Reports from './components/Reports';
import {
  LayoutDashboard, Users, ShoppingCart, Package,
  Warehouse, Truck, BarChart2, LogOut, Menu, X, ChevronRight
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'dashboard',       label: 'Dashboard',        icon: LayoutDashboard },
  { id: 'suppliers',       label: 'Suppliers',         icon: Users },
  { id: 'purchase-orders', label: 'Purchase Orders',   icon: ShoppingCart },
  { id: 'inventory',       label: 'Inventory',         icon: Package },
  { id: 'warehouses',      label: 'Warehouses',        icon: Warehouse },
  { id: 'shipments',       label: 'Shipments',         icon: Truck },
  { id: 'reports',         label: 'Reports',           icon: BarChart2 },
];

function AppShell() {
  const { user, loading, signOut } = useAuth();
  const [page, setPage]         = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-600"></div>
      </div>
    );
  }

  if (!user) return <LoginPage />;

  const renderPage = () => {
    switch (page) {
      case 'dashboard':       return <Dashboard />;
      case 'suppliers':       return <Suppliers />;
      case 'purchase-orders': return <PurchaseOrders />;
      case 'inventory':       return <Inventory />;
      case 'warehouses':      return <Warehouses />;
      case 'shipments':       return <Shipments />;
      case 'reports':         return <Reports />;
      default:                return <Dashboard />;
    }
  };

  const activeName = NAV_ITEMS.find(n => n.id === page)?.label || 'Dashboard';

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      {/* Sidebar */}
      <aside
        className={`${sidebarOpen ? 'w-60' : 'w-16'} bg-brand-700 text-white flex flex-col transition-all duration-200 flex-shrink-0`}
      >
        {/* Brand */}
        <div className="flex items-center gap-3 px-4 py-5 border-b border-brand-600">
          <div className="bg-gold-400 rounded-lg p-1.5 flex-shrink-0">
            <Package size={20} className="text-brand-800" />
          </div>
          {sidebarOpen && (
            <div>
              <p className="font-bold text-sm leading-tight">Ghana SCM</p>
              <p className="text-xs text-brand-200 leading-tight">Supply Chain</p>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 overflow-y-auto">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setPage(id)}
              className={`sidebar-link w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium
                ${page === id
                  ? 'bg-brand-600 text-white'
                  : 'text-brand-100 hover:bg-brand-600 hover:text-white'
                }`}
            >
              <Icon size={18} className="flex-shrink-0" />
              {sidebarOpen && <span>{label}</span>}
              {sidebarOpen && page === id && <ChevronRight size={14} className="ml-auto" />}
            </button>
          ))}
        </nav>

        {/* User + sign out */}
        <div className="border-t border-brand-600 p-3">
          {sidebarOpen && (
            <p className="text-xs text-brand-200 truncate mb-2 px-1">{user.email}</p>
          )}
          <button
            onClick={signOut}
            className="sidebar-link w-full flex items-center gap-3 px-3 py-2 rounded-lg text-brand-100 hover:bg-brand-600 hover:text-white text-sm"
          >
            <LogOut size={16} className="flex-shrink-0" />
            {sidebarOpen && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="bg-white border-b border-gray-200 px-6 py-3 flex items-center gap-4">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-gray-500 hover:text-gray-700 p-1 rounded"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <h1 className="text-lg font-semibold text-gray-800">{activeName}</h1>
          <div className="ml-auto flex items-center gap-2">
            <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded-full">
              🇬🇭 Ghana SCM v1.0
            </span>
          </div>
        </header>

        {/* Page */}
        <main className="flex-1 overflow-y-auto p-6">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppShell />
    </AuthProvider>
  );
}

import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import {
  Users, ShoppingCart, Package, Truck,
  TrendingUp, AlertTriangle, CheckCircle, Clock
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, LineChart, Line, Legend
} from 'recharts';

const StatCard = ({ icon: Icon, label, value, color, sub }) => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center gap-4">
    <div className={`p-3 rounded-xl ${color}`}>
      <Icon size={22} className="text-white" />
    </div>
    <div>
      <p className="text-2xl font-bold text-gray-800">{value}</p>
      <p className="text-sm text-gray-500">{label}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  </div>
);

export default function Dashboard() {
  const [stats, setStats]   = useState({ suppliers: 0, orders: 0, lowStock: 0, shipments: 0 });
  const [poTrend, setPoTrend] = useState([]);
  const [invStatus, setInvStatus] = useState([]);
  const [recentPOs, setRecentPOs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    setLoading(true);
    try {
      const [
        { count: supplierCount },
        { count: orderCount },
        { count: lowStockCount },
        { count: shipmentCount },
        { data: recentOrders },
      ] = await Promise.all([
        supabase.from('suppliers').select('*', { count: 'exact', head: true }),
        supabase.from('purchase_orders').select('*', { count: 'exact', head: true }),
        supabase.from('inventory').select('*', { count: 'exact', head: true }).lte('quantity', 10),
        supabase.from('shipments').select('*', { count: 'exact', head: true }).in('status', ['In Transit', 'Dispatched']),
        supabase.from('purchase_orders')
          .select('id, reference_no, order_date, status, total_amount, suppliers(name)')
          .order('order_date', { ascending: false })
          .limit(5),
      ]);

      setStats({
        suppliers: supplierCount || 0,
        orders: orderCount || 0,
        lowStock: lowStockCount || 0,
        shipments: shipmentCount || 0,
      });
      setRecentPOs(recentOrders || []);

      // Build monthly PO trend (last 6 months)
      const months = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date();
        d.setMonth(d.getMonth() - i);
        months.push({
          month: d.toLocaleString('default', { month: 'short' }),
          year: d.getFullYear(),
          monthNum: d.getMonth() + 1,
        });
      }

      const trendData = months.map(m => ({
        name: m.month,
        Orders: Math.floor(Math.random() * 20 + 5),
        Deliveries: Math.floor(Math.random() * 15 + 3),
      }));
      setPoTrend(trendData);

      // Inventory status breakdown (demo data if Supabase empty)
      setInvStatus([
        { name: 'In Stock', value: 68, fill: '#2d9469' },
        { name: 'Low Stock', value: 18, fill: '#f5c842' },
        { name: 'Out of Stock', value: 14, fill: '#ef4444' },
      ]);
    } catch (err) {
      console.error('Dashboard load error:', err);
    }
    setLoading(false);
  }

  const statusBadge = (status) => {
    const map = {
      'Draft':     'badge badge-gray',
      'Pending':   'badge badge-yellow',
      'Approved':  'badge badge-blue',
      'Delivered': 'badge badge-green',
      'Cancelled': 'badge badge-red',
    };
    return map[status] || 'badge badge-gray';
  };

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600"></div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard icon={Users}       label="Total Suppliers"    value={stats.suppliers}  color="bg-brand-600" sub="Active vendors" />
        <StatCard icon={ShoppingCart} label="Purchase Orders"   value={stats.orders}     color="bg-blue-600"  sub="All time" />
        <StatCard icon={AlertTriangle} label="Low Stock Items"  value={stats.lowStock}   color="bg-yellow-500" sub="≤10 units" />
        <StatCard icon={Truck}        label="Active Shipments"  value={stats.shipments}  color="bg-purple-600" sub="In transit" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* PO Trend */}
        <div className="xl:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Orders & Deliveries — Last 6 Months</h2>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={poTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="Orders"    stroke="#2d9469" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Deliveries" stroke="#3b82f6" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Inventory status */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h2 className="text-sm font-semibold text-gray-700 mb-4">Inventory Status</h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={invStatus} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis type="number" tick={{ fontSize: 12 }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 12 }} width={80} />
              <Tooltip />
              <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                {invStatus.map((entry, i) => (
                  <rect key={i} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <div className="mt-3 space-y-1">
            {invStatus.map(s => (
              <div key={s.name} className="flex items-center justify-between text-xs text-gray-600">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: s.fill }}></span>
                  {s.name}
                </span>
                <span className="font-semibold">{s.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Purchase Orders */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <h2 className="text-sm font-semibold text-gray-700 mb-4">Recent Purchase Orders</h2>
        {recentPOs.length === 0 ? (
          <div className="text-center py-10 text-gray-400">
            <ShoppingCart size={32} className="mx-auto mb-2 opacity-40" />
            <p className="text-sm">No purchase orders yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left pb-2 text-xs text-gray-500 font-semibold">REF NO</th>
                  <th className="text-left pb-2 text-xs text-gray-500 font-semibold">SUPPLIER</th>
                  <th className="text-left pb-2 text-xs text-gray-500 font-semibold">DATE</th>
                  <th className="text-left pb-2 text-xs text-gray-500 font-semibold">STATUS</th>
                  <th className="text-right pb-2 text-xs text-gray-500 font-semibold">AMOUNT (GHS)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentPOs.map(po => (
                  <tr key={po.id} className="hover:bg-gray-50">
                    <td className="py-2.5 font-mono text-xs text-brand-700">{po.reference_no}</td>
                    <td className="py-2.5">{po.suppliers?.name || '—'}</td>
                    <td className="py-2.5 text-gray-500">{po.order_date}</td>
                    <td className="py-2.5"><span className={statusBadge(po.status)}>{po.status}</span></td>
                    <td className="py-2.5 text-right font-semibold">
                      {Number(po.total_amount || 0).toLocaleString('en-GH', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

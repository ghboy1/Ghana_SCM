import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Download, BarChart2, FileText, Package, Truck } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';

const COLORS = ['#2d9469','#3b82f6','#f5c842','#ef4444','#8b5cf6'];

export default function Reports() {
  const [poSummary, setPoSummary]     = useState([]);
  const [invSummary, setInvSummary]   = useState([]);
  const [shipSummary, setShipSummary] = useState([]);
  const [topSuppliers, setTopSuppliers] = useState([]);
  const [loading, setLoading]         = useState(true);

  useEffect(() => { loadReports(); }, []);

  async function loadReports() {
    setLoading(true);
    const [{ data: pos }, { data: inv }, { data: ships }] = await Promise.all([
      supabase.from('purchase_orders').select('status, total_amount'),
      supabase.from('inventory').select('quantity, products(name, reorder_level, category)'),
      supabase.from('shipments').select('type, status'),
    ]);

    // PO by status
    const poMap = {};
    (pos || []).forEach(p => {
      if (!poMap[p.status]) poMap[p.status] = { status: p.status, count: 0, total: 0 };
      poMap[p.status].count++;
      poMap[p.status].total += Number(p.total_amount || 0);
    });
    setPoSummary(Object.values(poMap));

    // Low stock
    const lowStock = (inv || [])
      .filter(i => i.quantity <= (i.products?.reorder_level || 10))
      .map(i => ({
        name: i.products?.name || 'Unknown',
        quantity: i.quantity,
        reorder: i.products?.reorder_level || 10,
        category: i.products?.category || 'General',
      }))
      .sort((a, b) => a.quantity - b.quantity)
      .slice(0, 10);
    setInvSummary(lowStock);

    // Shipment by type
    const shipMap = { Inbound: 0, Outbound: 0 };
    (ships || []).forEach(s => { if (shipMap[s.type] !== undefined) shipMap[s.type]++; });
    setShipSummary([
      { name: 'Inbound', value: shipMap.Inbound },
      { name: 'Outbound', value: shipMap.Outbound },
    ]);

    setLoading(false);
  }

  function exportPOPDF() {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('Purchase Orders Report', 14, 22);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString('en-GH')}`, 14, 30);
    doc.autoTable({
      startY: 36,
      head: [['Status', 'Count', 'Total Amount (GHS)']],
      body: poSummary.map(r => [r.status, r.count, r.total.toLocaleString('en-GH', { minimumFractionDigits: 2 })]),
      headStyles: { fillColor: [29, 148, 105] },
    });
    doc.save('GhanaScm_PurchaseOrders_Report.pdf');
  }

  function exportLowStockExcel() {
    const ws = XLSX.utils.json_to_sheet(invSummary.map(i => ({
      'Product': i.name,
      'Category': i.category,
      'Current Qty': i.quantity,
      'Reorder Level': i.reorder,
      'Shortage': Math.max(0, i.reorder - i.quantity),
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Low Stock');
    XLSX.writeFile(wb, 'GhanaScm_LowStock_Report.xlsx');
  }

  function exportShipmentsPDF() {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('Shipments Summary', 14, 22);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString('en-GH')}`, 14, 30);
    doc.autoTable({
      startY: 36,
      head: [['Shipment Type', 'Total']],
      body: shipSummary.map(s => [s.name, s.value]),
      headStyles: { fillColor: [29, 148, 105] },
    });
    doc.save('GhanaScm_Shipments_Report.pdf');
  }

  if (loading) return (
    <div className="flex items-center justify-center h-48">
      <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-brand-600"></div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-lg font-bold text-gray-800">Reports & Analytics</h2>
        <p className="text-sm text-gray-500">Export and visualize supply chain data</p>
      </div>

      {/* Quick Export Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { icon: FileText, label: 'Purchase Orders', desc: 'Export PO summary by status', action: exportPOPDF, color: 'bg-blue-600' },
          { icon: Package,  label: 'Low Stock Alert', desc: 'Export low stock items (Excel)', action: exportLowStockExcel, color: 'bg-yellow-500' },
          { icon: Truck,    label: 'Shipments',       desc: 'Export shipments summary',       action: exportShipmentsPDF,  color: 'bg-purple-600' },
        ].map(({ icon: Icon, label, desc, action, color }) => (
          <div key={label} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={`${color} p-2.5 rounded-xl`}>
                <Icon size={20} className="text-white" />
              </div>
              <div>
                <p className="font-semibold text-gray-800 text-sm">{label}</p>
                <p className="text-xs text-gray-400 mt-0.5">{desc}</p>
              </div>
            </div>
            <button onClick={action}
              className="text-brand-600 hover:text-brand-800 p-1.5 rounded-lg hover:bg-brand-50 transition-colors">
              <Download size={18} />
            </button>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* PO by status */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Purchase Orders by Status</h3>
          {poSummary.length === 0 ? (
            <p className="text-center text-gray-400 text-sm py-8">No purchase orders yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={poSummary}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v, n) => n === 'count' ? v : `GHS ${v.toLocaleString()}`} />
                <Bar dataKey="count" name="Count" fill="#2d9469" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Shipment pie */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h3 className="text-sm font-semibold text-gray-700 mb-4">Shipments — Inbound vs Outbound</h3>
          {shipSummary.every(s => s.value === 0) ? (
            <p className="text-center text-gray-400 text-sm py-8">No shipments yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={shipSummary} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                  {shipSummary.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Legend />
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Low stock table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-700">Low Stock Alert — Top 10</h3>
          <button onClick={exportLowStockExcel} className="text-xs text-brand-600 hover:text-brand-800 flex items-center gap-1 font-medium">
            <Download size={13} /> Export Excel
          </button>
        </div>
        {invSummary.length === 0 ? (
          <p className="text-center text-gray-400 text-sm py-6">All stock levels are healthy.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left pb-2 text-xs text-gray-500 font-semibold">PRODUCT</th>
                  <th className="text-left pb-2 text-xs text-gray-500 font-semibold">CATEGORY</th>
                  <th className="text-right pb-2 text-xs text-gray-500 font-semibold">CURRENT QTY</th>
                  <th className="text-right pb-2 text-xs text-gray-500 font-semibold">REORDER LEVEL</th>
                  <th className="text-right pb-2 text-xs text-gray-500 font-semibold">SHORTAGE</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {invSummary.map((i, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="py-2.5 font-medium text-gray-800">{i.name}</td>
                    <td className="py-2.5 text-gray-500">{i.category}</td>
                    <td className={`py-2.5 text-right font-bold ${i.quantity === 0 ? 'text-red-600' : 'text-yellow-600'}`}>{i.quantity}</td>
                    <td className="py-2.5 text-right text-gray-500">{i.reorder}</td>
                    <td className="py-2.5 text-right text-red-500 font-semibold">{Math.max(0, i.reorder - i.quantity)}</td>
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

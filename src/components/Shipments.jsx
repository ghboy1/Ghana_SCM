import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Search, Eye, Trash2, X, Truck } from 'lucide-react';

const EMPTY = {
  reference_no: '', type: 'Inbound', status: 'Pending',
  origin: '', destination: '', carrier: '', tracking_no: '',
  dispatch_date: '', arrival_date: '', notes: '',
};

function genRef(type) {
  const prefix = type === 'Inbound' ? 'SHP-IN' : 'SHP-OUT';
  return `${prefix}-${Date.now().toString().slice(-5)}`;
}

export default function Shipments() {
  const [shipments, setShipments] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [products, setProducts]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [showModal, setShowModal] = useState(false);
  const [viewModal, setViewModal] = useState(null);
  const [form, setForm]           = useState(EMPTY);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');

  useEffect(() => { loadAll(); }, []);

  async function loadAll() {
    setLoading(true);
    const [{ data: s }, { data: w }, { data: p }] = await Promise.all([
      supabase.from('shipments').select('*').order('created_at', { ascending: false }),
      supabase.from('warehouses').select('id, name').order('name'),
      supabase.from('products').select('id, name').order('name'),
    ]);
    setShipments(s || []);
    setWarehouses(w || []);
    setProducts(p || []);
    setLoading(false);
  }

  function openAdd() {
    const f = { ...EMPTY, reference_no: genRef('Inbound'), dispatch_date: new Date().toISOString().slice(0,10) };
    setForm(f); setError(''); setShowModal(true);
  }
  function closeModal() { setShowModal(false); setForm(EMPTY); setError(''); }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.origin.trim() || !form.destination.trim()) { setError('Origin and destination are required.'); return; }
    setSaving(true);
    const payload = { ...form };
    const { error: err } = await supabase.from('shipments').insert(payload);
    setSaving(false);
    if (err) { setError(err.message); return; }
    closeModal(); loadAll();
  }

  async function handleDelete(id) {
    if (!confirm('Delete this shipment?')) return;
    await supabase.from('shipments').delete().eq('id', id);
    loadAll();
  }

  async function handleStatusChange(id, status) {
    await supabase.from('shipments').update({ status }).eq('id', id);
    setShipments(prev => prev.map(s => s.id === id ? { ...s, status } : s));
  }

  const filtered = shipments
    .filter(s => typeFilter === 'All' || s.type === typeFilter)
    .filter(s =>
      (s.reference_no || '').toLowerCase().includes(search.toLowerCase()) ||
      (s.carrier || '').toLowerCase().includes(search.toLowerCase()) ||
      (s.tracking_no || '').toLowerCase().includes(search.toLowerCase())
    );

  const statusClass = s => ({
    Pending: 'badge badge-yellow', Dispatched: 'badge badge-blue',
    'In Transit': 'badge badge-purple', Delivered: 'badge badge-green', Cancelled: 'badge badge-red',
  })[s] || 'badge badge-gray';

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-lg font-bold text-gray-800">Shipments</h2>
          <p className="text-sm text-gray-500">{shipments.length} shipment{shipments.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
            {['All','Inbound','Outbound'].map(t => (
              <button key={t} onClick={() => setTypeFilter(t)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${typeFilter === t ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
                {t}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search…"
              className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 outline-none w-40" />
          </div>
          <button onClick={openAdd} className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            <Plus size={15} /> New Shipment
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48"><div className="animate-spin rounded-full h-7 w-7 border-b-2 border-brand-600"></div></div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-12 text-center text-gray-400">
          <Truck size={36} className="mx-auto mb-2 opacity-40" />
          <p className="text-sm">No shipments found.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {['REF NO','TYPE','ORIGIN','DESTINATION','CARRIER','DISPATCH','STATUS',''].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs text-gray-500 font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(s => (
                  <tr key={s.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-brand-700">{s.reference_no}</td>
                    <td className="px-4 py-3">
                      <span className={s.type === 'Inbound' ? 'badge badge-green' : 'badge badge-blue'}>{s.type}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{s.origin || '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{s.destination || '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{s.carrier || '—'}</td>
                    <td className="px-4 py-3 text-gray-500">{s.dispatch_date || '—'}</td>
                    <td className="px-4 py-3">
                      <select value={s.status} onChange={e => handleStatusChange(s.id, e.target.value)}
                        className="border border-gray-200 rounded px-2 py-0.5 text-xs focus:ring-1 focus:ring-brand-500 outline-none bg-white">
                        {['Pending','Dispatched','In Transit','Delivered','Cancelled'].map(st => <option key={st}>{st}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => handleDelete(s.id)} className="text-gray-400 hover:text-red-500 p-1 rounded"><Trash2 size={14} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h3 className="font-bold text-gray-800">New Shipment</h3>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {error && <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Reference No</label>
                  <input value={form.reference_no} readOnly className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm bg-gray-50 font-mono" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                  <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value, reference_no: genRef(e.target.value) }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none">
                    <option>Inbound</option>
                    <option>Outbound</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none">
                    {['Pending','Dispatched','In Transit','Delivered','Cancelled'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Carrier</label>
                  <input value={form.carrier} onChange={e => setForm(f => ({ ...f, carrier: e.target.value }))}
                    placeholder="e.g. DHL, FedEx, Own Fleet"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Origin *</label>
                  <input value={form.origin} onChange={e => setForm(f => ({ ...f, origin: e.target.value }))}
                    placeholder="e.g. Accra Warehouse"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Destination *</label>
                  <input value={form.destination} onChange={e => setForm(f => ({ ...f, destination: e.target.value }))}
                    placeholder="e.g. Kumasi Branch"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Tracking No</label>
                  <input value={form.tracking_no} onChange={e => setForm(f => ({ ...f, tracking_no: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Dispatch Date</label>
                  <input type="date" value={form.dispatch_date} onChange={e => setForm(f => ({ ...f, dispatch_date: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Expected Arrival</label>
                  <input type="date" value={form.arrival_date} onChange={e => setForm(f => ({ ...f, arrival_date: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none resize-none" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeModal} className="flex-1 border border-gray-200 rounded-lg py-2 text-sm font-medium hover:bg-gray-50">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 bg-brand-600 hover:bg-brand-700 disabled:bg-brand-300 text-white rounded-lg py-2 text-sm font-medium transition-colors">
                  {saving ? 'Saving…' : 'Create Shipment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

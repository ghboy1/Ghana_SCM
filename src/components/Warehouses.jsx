import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Search, Edit2, Trash2, X, Warehouse, MapPin } from 'lucide-react';

const EMPTY = { name: '', location: '', capacity: '', manager_name: '', phone: '', status: 'Active', notes: '' };

export default function Warehouses() {
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm]         = useState(EMPTY);
  const [editId, setEditId]     = useState(null);
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState('');

  useEffect(() => { loadWarehouses(); }, []);

  async function loadWarehouses() {
    setLoading(true);
    const { data } = await supabase.from('warehouses').select('*').order('name');
    setWarehouses(data || []);
    setLoading(false);
  }

  const filtered = warehouses.filter(w =>
    w.name.toLowerCase().includes(search.toLowerCase()) ||
    (w.location || '').toLowerCase().includes(search.toLowerCase()) ||
    (w.manager_name || '').toLowerCase().includes(search.toLowerCase())
  );

  function openAdd() { setForm(EMPTY); setEditId(null); setError(''); setShowModal(true); }
  function openEdit(w) { setForm({ ...w }); setEditId(w.id); setError(''); setShowModal(true); }
  function closeModal() { setShowModal(false); setForm(EMPTY); setEditId(null); setError(''); }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.name.trim()) { setError('Warehouse name is required.'); return; }
    setSaving(true);
    const payload = { ...form }; delete payload.id;
    let err;
    if (editId) {
      ({ error: err } = await supabase.from('warehouses').update(payload).eq('id', editId));
    } else {
      ({ error: err } = await supabase.from('warehouses').insert(payload));
    }
    setSaving(false);
    if (err) { setError(err.message); return; }
    closeModal(); loadWarehouses();
  }

  async function handleDelete(id) {
    if (!confirm('Delete this warehouse?')) return;
    await supabase.from('warehouses').delete().eq('id', id);
    loadWarehouses();
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-lg font-bold text-gray-800">Warehouses</h2>
          <p className="text-sm text-gray-500">{warehouses.length} warehouse{warehouses.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search warehouses…"
              className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 outline-none w-48" />
          </div>
          <button onClick={openAdd} className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            <Plus size={15} /> Add Warehouse
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48"><div className="animate-spin rounded-full h-7 w-7 border-b-2 border-brand-600"></div></div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-12 text-center text-gray-400">
          <Warehouse size={36} className="mx-auto mb-2 opacity-40" />
          <p className="text-sm">{search ? 'No warehouses match your search.' : 'No warehouses yet. Add your first one!'}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(w => (
            <div key={w.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="bg-brand-100 p-2 rounded-lg">
                    <Warehouse size={20} className="text-brand-600" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-800">{w.name}</h3>
                    <span className={w.status === 'Active' ? 'badge badge-green text-xs' : 'badge badge-gray text-xs'}>{w.status}</span>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openEdit(w)} className="text-gray-400 hover:text-brand-600 p-1 rounded"><Edit2 size={14} /></button>
                  <button onClick={() => handleDelete(w.id)} className="text-gray-400 hover:text-red-500 p-1 rounded"><Trash2 size={14} /></button>
                </div>
              </div>
              <div className="space-y-1.5 text-sm text-gray-600">
                {w.location && (
                  <div className="flex items-center gap-1.5">
                    <MapPin size={13} className="text-gray-400 flex-shrink-0" />
                    <span>{w.location}</span>
                  </div>
                )}
                {w.manager_name && <p><span className="text-gray-400">Manager:</span> {w.manager_name}</p>}
                {w.phone && <p><span className="text-gray-400">Phone:</span> {w.phone}</p>}
                {w.capacity && (
                  <p><span className="text-gray-400">Capacity:</span> <span className="font-semibold text-gray-700">{Number(w.capacity).toLocaleString()} units</span></p>
                )}
              </div>
              {w.notes && <p className="mt-3 text-xs text-gray-400 bg-gray-50 p-2 rounded">{w.notes}</p>}
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h3 className="font-bold text-gray-800">{editId ? 'Edit Warehouse' : 'Add Warehouse'}</h3>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {error && <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
              {[
                ['Warehouse Name *', 'name', 'text'],
                ['Location / Address', 'location', 'text'],
                ['Manager Name', 'manager_name', 'text'],
                ['Phone', 'phone', 'text'],
                ['Capacity (units)', 'capacity', 'number'],
              ].map(([label, key, type]) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                  <input type={type} value={form[key] || ''} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none">
                  <option>Active</option>
                  <option>Inactive</option>
                  <option>Under Maintenance</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea rows={3} value={form.notes || ''} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none resize-none" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeModal} className="flex-1 border border-gray-200 rounded-lg py-2 text-sm font-medium hover:bg-gray-50">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 bg-brand-600 hover:bg-brand-700 disabled:bg-brand-300 text-white rounded-lg py-2 text-sm font-medium transition-colors">
                  {saving ? 'Saving…' : editId ? 'Update' : 'Add Warehouse'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Search, Edit2, Trash2, X, Users, Globe, Phone, Mail } from 'lucide-react';

const EMPTY = { name: '', contact_person: '', email: '', phone: '', address: '', country: 'Ghana', status: 'Active', notes: '' };

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm]           = useState(EMPTY);
  const [editId, setEditId]       = useState(null);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');

  useEffect(() => { loadSuppliers(); }, []);

  async function loadSuppliers() {
    setLoading(true);
    const { data } = await supabase.from('suppliers').select('*').order('name');
    setSuppliers(data || []);
    setLoading(false);
  }

  const filtered = suppliers.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.contact_person || '').toLowerCase().includes(search.toLowerCase()) ||
    (s.email || '').toLowerCase().includes(search.toLowerCase())
  );

  function openAdd()  { setForm(EMPTY); setEditId(null); setError(''); setShowModal(true); }
  function openEdit(s) { setForm({ ...s }); setEditId(s.id); setError(''); setShowModal(true); }
  function closeModal() { setShowModal(false); setForm(EMPTY); setEditId(null); setError(''); }

  async function handleSave(e) {
    e.preventDefault();
    if (!form.name.trim()) { setError('Supplier name is required.'); return; }
    setSaving(true);
    const payload = { ...form };
    delete payload.id;
    let err;
    if (editId) {
      ({ error: err } = await supabase.from('suppliers').update(payload).eq('id', editId));
    } else {
      ({ error: err } = await supabase.from('suppliers').insert(payload));
    }
    setSaving(false);
    if (err) { setError(err.message); return; }
    closeModal();
    loadSuppliers();
  }

  async function handleDelete(id) {
    if (!confirm('Delete this supplier? This cannot be undone.')) return;
    await supabase.from('suppliers').delete().eq('id', id);
    loadSuppliers();
  }

  const statusClass = s => s === 'Active' ? 'badge badge-green' : 'badge badge-gray';

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-lg font-bold text-gray-800">Suppliers</h2>
          <p className="text-sm text-gray-500">{suppliers.length} registered supplier{suppliers.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search suppliers…"
              className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 outline-none w-52"
            />
          </div>
          <button onClick={openAdd} className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            <Plus size={15} /> Add Supplier
          </button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-brand-600"></div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-12 text-center text-gray-400">
          <Users size={36} className="mx-auto mb-2 opacity-40" />
          <p className="text-sm">{search ? 'No suppliers match your search.' : 'No suppliers yet. Add your first one!'}</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  <th className="text-left px-4 py-3 text-xs text-gray-500 font-semibold">SUPPLIER</th>
                  <th className="text-left px-4 py-3 text-xs text-gray-500 font-semibold">CONTACT</th>
                  <th className="text-left px-4 py-3 text-xs text-gray-500 font-semibold">EMAIL</th>
                  <th className="text-left px-4 py-3 text-xs text-gray-500 font-semibold">PHONE</th>
                  <th className="text-left px-4 py-3 text-xs text-gray-500 font-semibold">COUNTRY</th>
                  <th className="text-left px-4 py-3 text-xs text-gray-500 font-semibold">STATUS</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(s => (
                  <tr key={s.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-semibold text-gray-800">{s.name}</td>
                    <td className="px-4 py-3 text-gray-600">{s.contact_person || '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{s.email || '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{s.phone || '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{s.country || '—'}</td>
                    <td className="px-4 py-3"><span className={statusClass(s.status)}>{s.status}</span></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 justify-end">
                        <button onClick={() => openEdit(s)} className="text-gray-400 hover:text-brand-600 p-1 rounded"><Edit2 size={14} /></button>
                        <button onClick={() => handleDelete(s.id)} className="text-gray-400 hover:text-red-500 p-1 rounded"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h3 className="font-bold text-gray-800">{editId ? 'Edit Supplier' : 'Add Supplier'}</h3>
              <button onClick={closeModal} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {error && <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
              {[
                ['Supplier Name *', 'name', 'text'],
                ['Contact Person', 'contact_person', 'text'],
                ['Email', 'email', 'email'],
                ['Phone', 'phone', 'text'],
                ['Address', 'address', 'text'],
                ['Country', 'country', 'text'],
              ].map(([label, key, type]) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
                  <input
                    type={type}
                    value={form[key] || ''}
                    onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
                  />
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none"
                >
                  <option>Active</option>
                  <option>Inactive</option>
                  <option>Blacklisted</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  rows={3}
                  value={form.notes || ''}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none resize-none"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeModal} className="flex-1 border border-gray-200 rounded-lg py-2 text-sm font-medium hover:bg-gray-50">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 bg-brand-600 hover:bg-brand-700 disabled:bg-brand-300 text-white rounded-lg py-2 text-sm font-medium transition-colors">
                  {saving ? 'Saving…' : editId ? 'Update' : 'Add Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

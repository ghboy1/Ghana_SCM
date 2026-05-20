import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Search, Eye, Edit2, X, ShoppingCart, Trash2 } from 'lucide-react';

const EMPTY_PO = {
  reference_no: '', supplier_id: '', order_date: new Date().toISOString().slice(0,10),
  expected_delivery: '', status: 'Draft', notes: '',
};
const EMPTY_ITEM = { product_id: '', quantity: 1, unit_price: 0 };

export default function PurchaseOrders() {
  const [orders, setOrders]       = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [products, setProducts]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [showModal, setShowModal] = useState(false);
  const [viewModal, setViewModal] = useState(null);
  const [form, setForm]           = useState(EMPTY_PO);
  const [items, setItems]         = useState([{ ...EMPTY_ITEM }]);
  const [editId, setEditId]       = useState(null);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');

  useEffect(() => { loadAll(); }, []);

  async function loadAll() {
    setLoading(true);
    const [{ data: o }, { data: s }, { data: p }] = await Promise.all([
      supabase.from('purchase_orders').select('*, suppliers(name)').order('order_date', { ascending: false }),
      supabase.from('suppliers').select('id, name').eq('status', 'Active').order('name'),
      supabase.from('products').select('id, name, unit_price').order('name'),
    ]);
    setOrders(o || []);
    setSuppliers(s || []);
    setProducts(p || []);
    setLoading(false);
  }

  function generateRef() {
    return 'PO-' + Date.now().toString().slice(-6);
  }

  function openAdd() {
    setForm({ ...EMPTY_PO, reference_no: generateRef() });
    setItems([{ ...EMPTY_ITEM }]);
    setEditId(null); setError(''); setShowModal(true);
  }

  function closeModal() { setShowModal(false); setForm(EMPTY_PO); setItems([{ ...EMPTY_ITEM }]); setEditId(null); setError(''); }

  function updateItem(i, field, val) {
    setItems(prev => {
      const next = [...prev];
      next[i] = { ...next[i], [field]: val };
      if (field === 'product_id') {
        const prod = products.find(p => p.id === val);
        if (prod) next[i].unit_price = prod.unit_price;
      }
      return next;
    });
  }

  const totalAmount = items.reduce((sum, it) => sum + (Number(it.quantity) * Number(it.unit_price)), 0);

  async function handleSave(e) {
    e.preventDefault();
    if (!form.supplier_id) { setError('Please select a supplier.'); return; }
    if (items.some(it => !it.product_id)) { setError('All line items must have a product selected.'); return; }
    setSaving(true);
    const poPayload = { ...form, total_amount: totalAmount };
    delete poPayload.id;

    let poId = editId;
    let err;
    if (editId) {
      ({ error: err } = await supabase.from('purchase_orders').update(poPayload).eq('id', editId));
      if (!err) await supabase.from('purchase_order_items').delete().eq('po_id', editId);
    } else {
      const { data, error: e2 } = await supabase.from('purchase_orders').insert(poPayload).select().single();
      err = e2; poId = data?.id;
    }

    if (!err && poId) {
      const itemRows = items.map(it => ({
        po_id: poId,
        product_id: it.product_id,
        quantity: Number(it.quantity),
        unit_price: Number(it.unit_price),
        // total_price is a generated column in Supabase (quantity * unit_price)
      }));
      ({ error: err } = await supabase.from('purchase_order_items').insert(itemRows));
    }

    setSaving(false);
    if (err) { setError(err.message); return; }
    closeModal(); loadAll();
  }

  async function handleDelete(id) {
    if (!confirm('Delete this purchase order?')) return;
    await supabase.from('purchase_order_items').delete().eq('po_id', id);
    await supabase.from('purchase_orders').delete().eq('id', id);
    loadAll();
  }

  async function openView(order) {
    const { data: lineItems } = await supabase
      .from('purchase_order_items')
      .select('*, products(name, unit_of_measure)')
      .eq('po_id', order.id);
    setViewModal({ ...order, lineItems: lineItems || [] });
  }

  const filtered = orders.filter(o =>
    (o.reference_no || '').toLowerCase().includes(search.toLowerCase()) ||
    (o.suppliers?.name || '').toLowerCase().includes(search.toLowerCase())
  );

  const statusClass = s => ({
    Draft: 'badge badge-gray', Pending: 'badge badge-yellow',
    Approved: 'badge badge-blue', Delivered: 'badge badge-green', Cancelled: 'badge badge-red',
  })[s] || 'badge badge-gray';

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-lg font-bold text-gray-800">Purchase Orders</h2>
          <p className="text-sm text-gray-500">{orders.length} order{orders.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search orders…"
              className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 outline-none w-52" />
          </div>
          <button onClick={openAdd} className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
            <Plus size={15} /> New PO
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48"><div className="animate-spin rounded-full h-7 w-7 border-b-2 border-brand-600"></div></div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-100 p-12 text-center text-gray-400">
          <ShoppingCart size={36} className="mx-auto mb-2 opacity-40" />
          <p className="text-sm">No purchase orders yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-100">
                <tr>
                  {['REF NO','SUPPLIER','ORDER DATE','DELIVERY DATE','STATUS','AMOUNT (GHS)',''].map(h => (
                    <th key={h} className={`px-4 py-3 text-xs text-gray-500 font-semibold ${h === 'AMOUNT (GHS)' || h === '' ? 'text-right' : 'text-left'}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(o => (
                  <tr key={o.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs text-brand-700">{o.reference_no}</td>
                    <td className="px-4 py-3 font-medium">{o.suppliers?.name || '—'}</td>
                    <td className="px-4 py-3 text-gray-500">{o.order_date}</td>
                    <td className="px-4 py-3 text-gray-500">{o.expected_delivery || '—'}</td>
                    <td className="px-4 py-3"><span className={statusClass(o.status)}>{o.status}</span></td>
                    <td className="px-4 py-3 text-right font-semibold">
                      {Number(o.total_amount || 0).toLocaleString('en-GH', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button onClick={() => openView(o)} className="text-gray-400 hover:text-brand-600 p-1 rounded"><Eye size={14} /></button>
                        <button onClick={() => handleDelete(o.id)} className="text-gray-400 hover:text-red-500 p-1 rounded"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h3 className="font-bold text-gray-800">{editId ? 'Edit Purchase Order' : 'New Purchase Order'}</h3>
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
                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                  <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none">
                    {['Draft','Pending','Approved','Delivered','Cancelled'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Supplier *</label>
                  <select value={form.supplier_id} onChange={e => setForm(f => ({ ...f, supplier_id: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none">
                    <option value="">— Select supplier —</option>
                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Order Date</label>
                  <input type="date" value={form.order_date} onChange={e => setForm(f => ({ ...f, order_date: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Expected Delivery</label>
                  <input type="date" value={form.expected_delivery} onChange={e => setForm(f => ({ ...f, expected_delivery: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
                </div>
              </div>

              {/* Line items */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm font-medium text-gray-700">Line Items</label>
                  <button type="button" onClick={() => setItems(p => [...p, { ...EMPTY_ITEM }])}
                    className="text-xs text-brand-600 hover:text-brand-800 font-medium flex items-center gap-1">
                    <Plus size={13} /> Add Item
                  </button>
                </div>
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left px-3 py-2 text-xs text-gray-500">Product</th>
                        <th className="text-right px-3 py-2 text-xs text-gray-500">Qty</th>
                        <th className="text-right px-3 py-2 text-xs text-gray-500">Unit Price</th>
                        <th className="text-right px-3 py-2 text-xs text-gray-500">Total</th>
                        <th className="px-2 py-2"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {items.map((it, i) => (
                        <tr key={i}>
                          <td className="px-3 py-1.5">
                            <select value={it.product_id} onChange={e => updateItem(i, 'product_id', e.target.value)}
                              className="w-full border border-gray-200 rounded px-2 py-1 text-xs focus:ring-1 focus:ring-brand-500 outline-none">
                              <option value="">— Select —</option>
                              {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                            </select>
                          </td>
                          <td className="px-3 py-1.5">
                            <input type="number" min="1" value={it.quantity} onChange={e => updateItem(i, 'quantity', e.target.value)}
                              className="w-16 border border-gray-200 rounded px-2 py-1 text-xs text-right focus:ring-1 focus:ring-brand-500 outline-none" />
                          </td>
                          <td className="px-3 py-1.5">
                            <input type="number" min="0" step="0.01" value={it.unit_price} onChange={e => updateItem(i, 'unit_price', e.target.value)}
                              className="w-24 border border-gray-200 rounded px-2 py-1 text-xs text-right focus:ring-1 focus:ring-brand-500 outline-none" />
                          </td>
                          <td className="px-3 py-1.5 text-right text-xs font-semibold text-gray-700">
                            {(Number(it.quantity) * Number(it.unit_price)).toLocaleString('en-GH', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="px-2 py-1.5">
                            {items.length > 1 && (
                              <button type="button" onClick={() => setItems(p => p.filter((_, j) => j !== i))}
                                className="text-gray-300 hover:text-red-400 p-0.5 rounded"><X size={13} /></button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="bg-gray-50 border-t border-gray-200">
                      <tr>
                        <td colSpan={3} className="px-3 py-2 text-xs font-semibold text-gray-600 text-right">Total Amount (GHS)</td>
                        <td className="px-3 py-2 text-right font-bold text-gray-800 text-sm">
                          {totalAmount.toLocaleString('en-GH', { minimumFractionDigits: 2 })}
                        </td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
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
                  {saving ? 'Saving…' : editId ? 'Update' : 'Create PO'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Modal */}
      {viewModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <div>
                <h3 className="font-bold text-gray-800">{viewModal.reference_no}</h3>
                <p className="text-xs text-gray-500 mt-0.5">Purchase Order Details</p>
              </div>
              <button onClick={() => setViewModal(null)} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-gray-500">Supplier:</span> <span className="font-semibold ml-1">{viewModal.suppliers?.name}</span></div>
                <div><span className="text-gray-500">Status:</span> <span className={`ml-1 ${statusClass(viewModal.status)}`}>{viewModal.status}</span></div>
                <div><span className="text-gray-500">Order Date:</span> <span className="ml-1">{viewModal.order_date}</span></div>
                <div><span className="text-gray-500">Expected:</span> <span className="ml-1">{viewModal.expected_delivery || '—'}</span></div>
              </div>
              <div>
                <p className="text-sm font-semibold text-gray-700 mb-2">Line Items</p>
                <table className="w-full text-sm border border-gray-100 rounded-lg overflow-hidden">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-3 py-2 text-xs text-gray-500">Product</th>
                      <th className="text-right px-3 py-2 text-xs text-gray-500">Qty</th>
                      <th className="text-right px-3 py-2 text-xs text-gray-500">Unit Price</th>
                      <th className="text-right px-3 py-2 text-xs text-gray-500">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {viewModal.lineItems.map((it, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2">{it.products?.name}</td>
                        <td className="px-3 py-2 text-right">{it.quantity}</td>
                        <td className="px-3 py-2 text-right">{Number(it.unit_price).toLocaleString()}</td>
                        <td className="px-3 py-2 text-right font-semibold">{Number(it.total_price).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-gray-50 border-t border-gray-200">
                    <tr>
                      <td colSpan={3} className="px-3 py-2 text-xs font-semibold text-right text-gray-600">Total</td>
                      <td className="px-3 py-2 text-right font-bold">
                        GHS {Number(viewModal.total_amount || 0).toLocaleString('en-GH', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              {viewModal.notes && <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">{viewModal.notes}</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

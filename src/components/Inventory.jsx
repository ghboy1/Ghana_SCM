import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Plus, Search, Edit2, Trash2, X, Package, AlertTriangle } from 'lucide-react';

const EMPTY_PROD = { name: '', sku: '', category: '', unit_of_measure: 'Pcs', unit_price: 0, reorder_level: 10, description: '' };
const EMPTY_INV  = { product_id: '', warehouse_id: '', quantity: 0 };

export default function Inventory() {
  const [products, setProducts]   = useState([]);
  const [inventory, setInventory] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');
  const [tab, setTab]             = useState('inventory'); // 'inventory' | 'products'
  const [showProdModal, setShowProdModal] = useState(false);
  const [showStockModal, setShowStockModal] = useState(false);
  const [prodForm, setProdForm]   = useState(EMPTY_PROD);
  const [stockForm, setStockForm] = useState(EMPTY_INV);
  const [editProdId, setEditProdId] = useState(null);
  const [editStockId, setEditStockId] = useState(null);
  const [saving, setSaving]       = useState(false);
  const [error, setError]         = useState('');

  useEffect(() => { loadAll(); }, []);

  async function loadAll() {
    setLoading(true);
    const [{ data: inv }, { data: prod }, { data: wh }] = await Promise.all([
      supabase.from('inventory').select('*, products(name, sku, reorder_level, unit_of_measure), warehouses(name)').order('id'),
      supabase.from('products').select('*').order('name'),
      supabase.from('warehouses').select('id, name').order('name'),
    ]);
    setInventory(inv || []);
    setProducts(prod || []);
    setWarehouses(wh || []);
    setLoading(false);
  }

  const filteredInv = inventory.filter(i =>
    (i.products?.name || '').toLowerCase().includes(search.toLowerCase()) ||
    (i.warehouses?.name || '').toLowerCase().includes(search.toLowerCase())
  );
  const filteredProd = products.filter(p =>
    p.name.toLowerCase().includes(search.toLowerCase()) ||
    (p.sku || '').toLowerCase().includes(search.toLowerCase())
  );

  // Products CRUD
  function openAddProd() { setProdForm(EMPTY_PROD); setEditProdId(null); setError(''); setShowProdModal(true); }
  function openEditProd(p) { setProdForm({ ...p }); setEditProdId(p.id); setError(''); setShowProdModal(true); }
  function closeProdModal() { setShowProdModal(false); setProdForm(EMPTY_PROD); setEditProdId(null); setError(''); }

  async function saveProd(e) {
    e.preventDefault();
    if (!prodForm.name.trim()) { setError('Product name is required.'); return; }
    setSaving(true);
    const payload = { ...prodForm }; delete payload.id;
    let err;
    if (editProdId) {
      ({ error: err } = await supabase.from('products').update(payload).eq('id', editProdId));
    } else {
      ({ error: err } = await supabase.from('products').insert(payload));
    }
    setSaving(false);
    if (err) { setError(err.message); return; }
    closeProdModal(); loadAll();
  }

  async function deleteProd(id) {
    if (!confirm('Delete this product?')) return;
    await supabase.from('products').delete().eq('id', id);
    loadAll();
  }

  // Stock CRUD
  function openAddStock() { setStockForm(EMPTY_INV); setEditStockId(null); setError(''); setShowStockModal(true); }
  function openEditStock(i) { setStockForm({ product_id: i.product_id, warehouse_id: i.warehouse_id, quantity: i.quantity }); setEditStockId(i.id); setError(''); setShowStockModal(true); }
  function closeStockModal() { setShowStockModal(false); setStockForm(EMPTY_INV); setEditStockId(null); setError(''); }

  async function saveStock(e) {
    e.preventDefault();
    if (!stockForm.product_id || !stockForm.warehouse_id) { setError('Product and warehouse are required.'); return; }
    setSaving(true);
    const payload = { ...stockForm, quantity: Number(stockForm.quantity), last_updated: new Date().toISOString() };
    let err;
    if (editStockId) {
      ({ error: err } = await supabase.from('inventory').update(payload).eq('id', editStockId));
    } else {
      ({ error: err } = await supabase.from('inventory').insert(payload));
    }
    setSaving(false);
    if (err) { setError(err.message); return; }
    closeStockModal(); loadAll();
  }

  const stockStatus = (qty, reorder) => {
    if (qty === 0) return { label: 'Out of Stock', cls: 'badge badge-red' };
    if (qty <= reorder) return { label: 'Low Stock', cls: 'badge badge-yellow' };
    return { label: 'In Stock', cls: 'badge badge-green' };
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-lg font-bold text-gray-800">Inventory</h2>
          <p className="text-sm text-gray-500">{inventory.length} stock record{inventory.length !== 1 ? 's' : ''}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={15} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search…"
              className="pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 outline-none w-44" />
          </div>
          {tab === 'products' ? (
            <button onClick={openAddProd} className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
              <Plus size={15} /> Add Product
            </button>
          ) : (
            <button onClick={openAddStock} className="flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
              <Plus size={15} /> Update Stock
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4 bg-gray-100 p-1 rounded-lg w-fit">
        {[['inventory','Stock Levels'],['products','Products']].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-4 py-1.5 rounded-md text-sm font-medium transition-colors ${tab === key ? 'bg-white text-gray-800 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-48"><div className="animate-spin rounded-full h-7 w-7 border-b-2 border-brand-600"></div></div>
      ) : tab === 'inventory' ? (
        filteredInv.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center text-gray-400">
            <Package size={36} className="mx-auto mb-2 opacity-40" />
            <p className="text-sm">No stock records yet.</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['PRODUCT','SKU','WAREHOUSE','QUANTITY','UNIT','REORDER LEVEL','STATUS',''].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-xs text-gray-500 font-semibold">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredInv.map(i => {
                    const { label, cls } = stockStatus(i.quantity, i.products?.reorder_level);
                    return (
                      <tr key={i.id} className={`hover:bg-gray-50 ${i.quantity <= (i.products?.reorder_level || 10) && i.quantity > 0 ? 'bg-yellow-50/30' : ''}`}>
                        <td className="px-4 py-3 font-semibold text-gray-800 flex items-center gap-2">
                          {i.quantity <= (i.products?.reorder_level || 10) && <AlertTriangle size={13} className="text-yellow-500 flex-shrink-0" />}
                          {i.products?.name}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-gray-500">{i.products?.sku || '—'}</td>
                        <td className="px-4 py-3 text-gray-600">{i.warehouses?.name}</td>
                        <td className="px-4 py-3 font-bold text-gray-800">{i.quantity}</td>
                        <td className="px-4 py-3 text-gray-500">{i.products?.unit_of_measure}</td>
                        <td className="px-4 py-3 text-gray-500">{i.products?.reorder_level}</td>
                        <td className="px-4 py-3"><span className={cls}>{label}</span></td>
                        <td className="px-4 py-3">
                          <button onClick={() => openEditStock(i)} className="text-gray-400 hover:text-brand-600 p-1 rounded"><Edit2 size={14} /></button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        filteredProd.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-100 p-12 text-center text-gray-400">
            <Package size={36} className="mx-auto mb-2 opacity-40" />
            <p className="text-sm">No products yet.</p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    {['NAME','SKU','CATEGORY','UNIT','UNIT PRICE (GHS)','REORDER LEVEL',''].map(h => (
                      <th key={h} className={`px-4 py-3 text-xs text-gray-500 font-semibold ${h === 'UNIT PRICE (GHS)' ? 'text-right' : 'text-left'}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredProd.map(p => (
                    <tr key={p.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-semibold text-gray-800">{p.name}</td>
                      <td className="px-4 py-3 font-mono text-xs text-gray-500">{p.sku || '—'}</td>
                      <td className="px-4 py-3 text-gray-600">{p.category || '—'}</td>
                      <td className="px-4 py-3 text-gray-600">{p.unit_of_measure}</td>
                      <td className="px-4 py-3 text-right font-semibold">
                        {Number(p.unit_price || 0).toLocaleString('en-GH', { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-4 py-3 text-gray-500">{p.reorder_level}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <button onClick={() => openEditProd(p)} className="text-gray-400 hover:text-brand-600 p-1 rounded"><Edit2 size={14} /></button>
                          <button onClick={() => deleteProd(p.id)} className="text-gray-400 hover:text-red-500 p-1 rounded"><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}

      {/* Product Modal */}
      {showProdModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h3 className="font-bold text-gray-800">{editProdId ? 'Edit Product' : 'Add Product'}</h3>
              <button onClick={closeProdModal} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <form onSubmit={saveProd} className="p-6 space-y-4">
              {error && <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
              {[['Name *','name','text'],['SKU','sku','text'],['Category','category','text'],['Description','description','text']].map(([l, k, t]) => (
                <div key={k}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{l}</label>
                  <input type={t} value={prodForm[k] || ''} onChange={e => setProdForm(f => ({ ...f, [k]: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
                </div>
              ))}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Unit of Measure</label>
                  <select value={prodForm.unit_of_measure} onChange={e => setProdForm(f => ({ ...f, unit_of_measure: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none">
                    {['Pcs','Kg','Litres','Boxes','Cartons','Bags','Metres','Tonnes'].map(u => <option key={u}>{u}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Unit Price (GHS)</label>
                  <input type="number" min="0" step="0.01" value={prodForm.unit_price} onChange={e => setProdForm(f => ({ ...f, unit_price: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Reorder Level</label>
                  <input type="number" min="0" value={prodForm.reorder_level} onChange={e => setProdForm(f => ({ ...f, reorder_level: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeProdModal} className="flex-1 border border-gray-200 rounded-lg py-2 text-sm font-medium hover:bg-gray-50">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 bg-brand-600 hover:bg-brand-700 disabled:bg-brand-300 text-white rounded-lg py-2 text-sm font-medium transition-colors">
                  {saving ? 'Saving…' : editProdId ? 'Update' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Update Modal */}
      {showStockModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h3 className="font-bold text-gray-800">{editStockId ? 'Update Stock Level' : 'Add Stock Record'}</h3>
              <button onClick={closeStockModal} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <form onSubmit={saveStock} className="p-6 space-y-4">
              {error && <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg">{error}</p>}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Product *</label>
                <select value={stockForm.product_id} onChange={e => setStockForm(f => ({ ...f, product_id: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none">
                  <option value="">— Select product —</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Warehouse *</label>
                <select value={stockForm.warehouse_id} onChange={e => setStockForm(f => ({ ...f, warehouse_id: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none">
                  <option value="">— Select warehouse —</option>
                  {warehouses.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                <input type="number" min="0" value={stockForm.quantity} onChange={e => setStockForm(f => ({ ...f, quantity: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-brand-500 outline-none" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeStockModal} className="flex-1 border border-gray-200 rounded-lg py-2 text-sm font-medium hover:bg-gray-50">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 bg-brand-600 hover:bg-brand-700 disabled:bg-brand-300 text-white rounded-lg py-2 text-sm font-medium transition-colors">
                  {saving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

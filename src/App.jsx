import React, { useEffect, useMemo, useState } from 'react';
import {
  Store,
  Gem,
  Plus,
  ShoppingCart,
  Package,
  Receipt,
  BarChart3,
  Sun,
  Moon,
  CheckCircle2,
  Trash2,
  Search
} from 'lucide-react';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'https://meri-dukaan-backend.onrender.com').replace(/\/+$/, '');

const INITIAL_ITEMS = [
  { id: 'item-necklace', name: 'Necklace', price: 1499, stock: 18, featured: true },
  { id: 'item-bangles', name: 'Designer Bangles', price: 799, stock: 24, featured: false },
  { id: 'item-earrings', name: 'Jhumka Earrings', price: 549, stock: 30, featured: false },
  { id: 'item-giftbox', name: 'Bridal Gift Box', price: 999, stock: 12, featured: false }
];

const inr = (n) => '₹' + (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('en-IN');

export default function App() {
  const [tab, setTab] = useState('bill');
  const [darkMode, setDarkMode] = useState(false);
  const [apiConnected, setApiConnected] = useState(false);

  const [items, setItems] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('md_items_v1') || 'null');
      return Array.isArray(saved) && saved.length ? saved : INITIAL_ITEMS;
    } catch {
      return INITIAL_ITEMS;
    }
  });

  const [cart, setCart] = useState([]);
  const [bills, setBills] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('md_bills_v1') || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const [search, setSearch] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [discount, setDiscount] = useState(0);
  const [paymentMode, setPaymentMode] = useState('Cash');

  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newStock, setNewStock] = useState('10');
  const [toast, setToast] = useState('');

  const notify = (msg) => {
    setToast(msg);
    window.clearTimeout(window.__mdToastTimer);
    window.__mdToastTimer = window.setTimeout(() => setToast(''), 2600);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('md_items_v1', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem('md_bills_v1', JSON.stringify(bills));
  }, [bills]);

  useEffect(() => {
    fetch(`${API_BASE}/api/health`)
      .then((r) => r.json())
      .then((d) => setApiConnected(Boolean(d && d.status === 'ok')))
      .catch(() => setApiConnected(false));
  }, []);

  const necklaceItem = useMemo(
    () => items.find((i) => i.name.toLowerCase() === 'necklace') || INITIAL_ITEMS[0],
    [items]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) => i.name.toLowerCase().includes(q));
  }, [items, search]);

  function addToCart(item) {
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.itemId === item.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          itemId: item.id,
          name: item.name,
          qty: 1,
          price: Number(item.price) || 0
        }
      ];
    });
    notify(`${item.name} बिल में जोड़ा गया`);
  }

  function updateQty(itemId, delta) {
    setCart((prev) =>
      prev
        .map((line) => (line.itemId === itemId ? { ...line, qty: line.qty + delta } : line))
        .filter((line) => line.qty > 0)
    );
  }

  function removeLine(itemId) {
    setCart((prev) => prev.filter((line) => line.itemId !== itemId));
  }

  const subTotal = useMemo(
    () => cart.reduce((acc, line) => acc + Number(line.qty) * Number(line.price), 0),
    [cart]
  );

  const netTotal = useMemo(
    () => Math.max(0, subTotal - (Number(discount) || 0)),
    [subTotal, discount]
  );

  function handleAddItem(e) {
    e.preventDefault();
    const trimmed = newName.trim();
    const priceNum = Number(newPrice);
    const stockNum = Number(newStock) || 0;
    if (!trimmed || Number.isNaN(priceNum) || priceNum <= 0) {
      return notify('सही आइटम का नाम और कीमत डालें');
    }
    const created = {
      id: `item-${Date.now()}`,
      name: trimmed,
      price: priceNum,
      stock: stockNum,
      featured: false
    };
    setItems((prev) => [created, ...prev]);
    setNewName('');
    setNewPrice('');
    setNewStock('10');
    notify(`${created.name} सूची में जोड़ा गया`);
  }

  function handleSaveBill() {
    if (!cart.length) {
      return notify('पहले बिल में कम से कम एक आइटम जोड़ें');
    }
    const bill = {
      id: `bill-${Date.now()}`,
      billNo: bills.length + 1,
      customerName: customerName.trim() || 'Walk-in Customer',
      customerPhone: customerPhone.trim(),
      paymentMode,
      lines: cart,
      subTotal,
      discount: Number(discount) || 0,
      total: netTotal,
      createdAt: new Date().toLocaleString('en-IN')
    };

    setItems((prev) =>
      prev.map((item) => {
        const bought = cart.find((c) => c.itemId === item.id);
        if (!bought) return item;
        return { ...item, stock: Math.max(0, Number(item.stock) - Number(bought.qty)) };
      })
    );

    setBills((prev) => [bill, ...prev]);
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setDiscount(0);
    notify(`Bill #${bill.billNo} सेव हो गया`);
  }

  const totalSales = useMemo(
    () => bills.reduce((sum, b) => sum + Number(b.total || 0), 0),
    [bills]
  );

  return (
    <>
      <header className="app-header">
        <Store size={22} />
        <div className="header-title-wrap">
          <b>Meri Dukaan</b>
          <small>{apiConnected ? 'Backend Connected' : 'Storefront Ready'} • {API_BASE}</small>
        </div>
        <button className="hdr-icon-btn" onClick={() => setDarkMode((d) => !d)} title="Theme">
          {darkMode ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </header>

      <main className="main-wrap">
        <div className="center-featured-wrap">
          <div className="center-item-card">
            <span className="center-item-badge">
              <Gem size={28} />
            </span>
            <div className="center-item-title">{necklaceItem.name}</div>
            <div className="muted">Available Stock: {necklaceItem.stock}</div>
            <div className="center-item-price">{inr(necklaceItem.price)}</div>
            <button className="btn btn-pri" style={{ width: '100%' }} onClick={() => addToCart(necklaceItem)}>
              <Plus size={16} />
              <span>Add Necklace to Bill</span>
            </button>
          </div>
        </div>

        {tab === 'bill' && (
          <>
            <div className="card-3d">
              <div className="section-hd">
                <span className="section-hd-left">
                  <span className="icon-badge"><ShoppingCart size={17} /></span>
                  <span>Current Bill</span>
                </span>
                <span className="muted">{cart.length} item(s)</span>
              </div>

              {cart.length === 0 ? (
                <div className="muted">ऊपर दिए गए Necklace कार्ड या Items टैब से आइटम बिल में जोड़ें।</div>
              ) : (
                <>
                  {cart.map((line) => (
                    <div key={line.itemId} className="list-row">
                      <div>
                        <b>{line.name}</b>
                        <div className="muted">{inr(line.price)} each</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <button className="btn btn-sm" onClick={() => updateQty(line.itemId, -1)}>-</button>
                        <b>{line.qty}</b>
                        <button className="btn btn-sm" onClick={() => updateQty(line.itemId, 1)}>+</button>
                        <b style={{ minWidth: 68, textAlign: 'right' }}>{inr(line.qty * line.price)}</b>
                        <button className="btn btn-sm" onClick={() => removeLine(line.itemId)} title="Remove">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}

                  <div className="grid-2" style={{ marginTop: 10 }}>
                    <input
                      className="input-field"
                      placeholder="Customer Name"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                    />
                    <input
                      className="input-field"
                      placeholder="Phone"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                    />
                  </div>

                  <div className="grid-2" style={{ marginTop: 8 }}>
                    <input
                      className="input-field"
                      type="number"
                      min="0"
                      placeholder="Discount (₹)"
                      value={discount}
                      onChange={(e) => setDiscount(e.target.value)}
                    />
                    <select
                      className="input-field"
                      value={paymentMode}
                      onChange={(e) => setPaymentMode(e.target.value)}
                    >
                      <option value="Cash">Cash</option>
                      <option value="UPI">UPI</option>
                      <option value="Card">Card</option>
                    </select>
                  </div>

                  <div style={{ marginTop: 10 }}>
                    <div className="tot-line">
                      <span className="muted">Subtotal</span>
                      <span>{inr(subTotal)}</span>
                    </div>
                    <div className="tot-line">
                      <span className="muted">Discount</span>
                      <span>- {inr(discount)}</span>
                    </div>
                    <div className="tot-line big">
                      <span>Total</span>
                      <span>{inr(netTotal)}</span>
                    </div>
                  </div>

                  <button className="btn btn-pri" style={{ width: '100%', marginTop: 8 }} onClick={handleSaveBill}>
                    Complete &amp; Save Bill
                  </button>
                </>
              )}
            </div>

            {bills.length > 0 && (
              <div className="card-3d">
                <div className="section-hd">
                  <span className="section-hd-left">
                    <span className="icon-badge"><Receipt size={17} /></span>
                    <span>Recent Bills</span>
                  </span>
                  <span className="muted">{bills.length} saved</span>
                </div>
                {bills.slice(0, 5).map((b) => (
                  <div key={b.id} className="list-row">
                    <div>
                      <b>Bill #{b.billNo} • {b.customerName}</b>
                      <div className="muted">{b.createdAt} • {b.paymentMode}</div>
                    </div>
                    <b>{inr(b.total)}</b>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'items' && (
          <>
            <div className="card-3d">
              <div className="section-hd">
                <span className="section-hd-left">
                  <span className="icon-badge"><Plus size={17} /></span>
                  <span>Add New Item</span>
                </span>
              </div>
              <form className="grid-gap" onSubmit={handleAddItem}>
                <input
                  className="input-field"
                  placeholder="Item Name (e.g. Ring, Payal)"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
                <div className="grid-2">
                  <input
                    className="input-field"
                    type="number"
                    min="1"
                    placeholder="Price (₹)"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                  />
                  <input
                    className="input-field"
                    type="number"
                    min="0"
                    placeholder="Stock"
                    value={newStock}
                    onChange={(e) => setNewStock(e.target.value)}
                  />
                </div>
                <button className="btn btn-pri" type="submit">Add to Store</button>
              </form>
            </div>

            <div className="card-3d">
              <div className="section-hd">
                <span className="section-hd-left">
                  <span className="icon-badge"><Package size={17} /></span>
                  <span>Store Items</span>
                </span>
              </div>
              <div style={{ position: 'relative', marginBottom: 8 }}>
                <input
                  className="input-field"
                  placeholder="Search item..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              {filteredItems.map((item) => (
                <div key={item.id} className="list-row">
                  <div>
                    <b>{item.name}</b>
                    <div className="muted">{inr(item.price)} • Stock: {item.stock}</div>
                  </div>
                  <button className="btn btn-sm btn-pri" onClick={() => addToCart(item)}>
                    + Bill
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'summary' && (
          <div className="card-3d">
            <div className="section-hd">
              <span className="section-hd-left">
                <span className="icon-badge"><BarChart3 size={17} /></span>
                <span>Store Summary</span>
              </span>
            </div>
            <div className="kpi-grid">
              <div className="kpi-box">
                <span className="muted">Total Sales</span>
                <b>{inr(totalSales)}</b>
              </div>
              <div className="kpi-box">
                <span className="muted">Bills Created</span>
                <b>{bills.length}</b>
              </div>
              <div className="kpi-box">
                <span className="muted">Total Items</span>
                <b>{items.length}</b>
              </div>
              <div className="kpi-box">
                <span className="muted">API Base URL</span>
                <b style={{ fontSize: 13, wordBreak: 'break-all' }}>{API_BASE}</b>
              </div>
            </div>
          </div>
        )}
      </main>

      <nav className="bottom-nav">
        <button className={tab === 'bill' ? 'on' : ''} onClick={() => setTab('bill')}>
          <Receipt size={20} />
          <span>Bill</span>
        </button>
        <button className={tab === 'items' ? 'on' : ''} onClick={() => setTab('items')}>
          <Package size={20} />
          <span>Items</span>
        </button>
        <button className={tab === 'summary' ? 'on' : ''} onClick={() => setTab('summary')}>
          <BarChart3 size={20} />
          <span>Summary</span>
        </button>
      </nav>

      {toast && (
        <div className="toast-banner">
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}
    </>
  );
}
import React, { useEffect, useMemo, useState } from 'react';
import { Store, Gem, Plus } from 'lucide-react';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'https://meri-dukaan-backend.onrender.com').replace(/\/+$/, '');

const NECKLACE_ITEM = {
  id: 'default-necklace-item',
  name: 'Necklace',
  selling_price: 1499,
  stock: 15
};

const inr = (n) => '₹' + (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('en-IN');

export default function App() {
  const [apiStatus, setApiStatus] = useState('Checking API...');
  const [cart, setCart] = useState([]);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch(`${API_BASE}/api/health`)
      .then((res) => res.json())
      .then((data) => {
        if (data?.status === 'ok') setApiStatus('API Connected');
        else setApiStatus('API Ready');
      })
      .catch(() => setApiStatus('API Configured'));
  }, []);

  function addNecklace() {
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.itemId === NECKLACE_ITEM.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], qty: copy[idx].qty + 1 };
        return copy;
      }
      return [...prev, { itemId: NECKLACE_ITEM.id, name: NECKLACE_ITEM.name, qty: 1, price: NECKLACE_ITEM.selling_price }];
    });
    setMessage('Necklace added to bill');
  }

  const total = useMemo(() => cart.reduce((s, l) => s + l.qty * l.price, 0), [cart]);

  function checkoutBill() {
    if (!cart.length) return;
    setCart([]);
    setMessage('Bill completed');
  }

  return (
    <>
      <header className="app-header">
        <Store size={22} />
        <div className="header-title-wrap">
          <b>Meri Dukaan</b>
          <small>{apiStatus}</small>
        </div>
      </header>

      <main className="main-wrap">
        <div className="center-featured-wrap">
          <div className="center-item-card">
            <span className="center-item-badge"><Gem size={26} /></span>
            <b style={{ fontSize: 18 }}>{NECKLACE_ITEM.name}</b>
            <span className="muted">Stock: {NECKLACE_ITEM.stock}</span>
            <span className="center-item-price">{inr(NECKLACE_ITEM.selling_price)}</span>
            <button className="btn btn-pri" onClick={addNecklace}>
              <Plus size={16} />
              <span>Add Necklace to Bill</span>
            </button>
          </div>
        </div>

        <div className="card-3d">
          <b>Bill</b>
          {cart.length === 0 ? (
            <div className="muted" style={{ marginTop: 6 }}>Tap "Add Necklace to Bill" above to add items.</div>
          ) : (
            <>
              {cart.map((l, i) => (
                <div key={i} className="list-row">
                  <span>{l.name} × {l.qty}</span>
                  <b>{inr(l.qty * l.price)}</b>
                </div>
              ))}
              <div className="tot-line">
                <span>Total</span>
                <span>{inr(total)}</span>
              </div>
              <button className="btn btn-pri" style={{ width: '100%' }} onClick={checkoutBill}>
                Complete Bill
              </button>
            </>
          )}
          {message && <div className="muted" style={{ marginTop: 8 }}>{message}</div>}
        </div>
      </main>
    </>
  );
}

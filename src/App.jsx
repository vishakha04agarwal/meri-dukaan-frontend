import React, { useEffect, useMemo, useState } from 'react';
import { Store, Gem, Plus } from 'lucide-react';
import { supabase, isSupabaseConfigured } from './lib/supabase';
import { apiRequest } from './lib/api';

const NECKLACE_ITEM = {
  id: 'default-necklace-item',
  name: 'Necklace',
  selling_price: 1499,
  stock: 15
};

const inr = (n) => '₹' + (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('en-IN');

export default function App() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMsg, setAuthMsg] = useState('');
  const [cart, setCart] = useState([]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data?.session || null);
      setAuthLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub?.subscription?.unsubscribe();
  }, []);

  async function handleLogin(e) {
    e.preventDefault();
    setAuthMsg('');
    if (!supabase) return setAuthMsg('Supabase env vars missing');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthMsg(error.message);
  }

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
  }

  const total = useMemo(() => cart.reduce((s, l) => s + l.qty * l.price, 0), [cart]);

  async function saveBill() {
    if (!cart.length) return;
    try {
      await apiRequest('/api/bills', {
        method: 'POST',
        body: JSON.stringify({
          lines: cart,
          sub_total: total,
          discount: 0,
          total,
          paid: total,
          payment_mode: 'Cash',
          created_by: 'Owner'
        })
      });
      setCart([]);
      setAuthMsg('Bill saved to backend');
    } catch (err) {
      setAuthMsg(err.message);
    }
  }

  if (authLoading) return <div style={{ padding: 24 }}>Loading...</div>;

  return (
    <>
      <header className="app-header">
        <Store size={22} />
        <div className="header-title-wrap">
          <b>Meri Dukaan</b>
          <small>Necklace Storefront</small>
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

        {!session ? (
          <div className="card-3d">
            <b>Login to save bills</b>
            <form className="grid-gap" onSubmit={handleLogin}>
              <input className="input-field" type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <input className="input-field" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              {authMsg && <div className="muted">{authMsg}</div>}
              <button className="btn btn-pri" type="submit">Sign In</button>
            </form>
          </div>
        ) : (
          <div className="card-3d">
            <b>Bill</b>
            {cart.map((l, i) => (
              <div key={i} className="list-row">
                <span>{l.name} × {l.qty}</span>
                <b>{inr(l.qty * l.price)}</b>
              </div>
            ))}
            {cart.length > 0 && (
              <>
                <div className="tot-line"><span>Total</span><span>{inr(total)}</span></div>
                <button className="btn btn-pri" style={{ width: '100%' }} onClick={saveBill}>Save Bill</button>
              </>
            )}
            {authMsg && <div className="muted" style={{ marginTop: 8 }}>{authMsg}</div>}
          </div>
        )}
      </main>
    </>
  );
}

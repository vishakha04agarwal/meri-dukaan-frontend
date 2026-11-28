import React, { useEffect, useMemo, useRef, useState } from 'react';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'https://meri-dukaan-backend.onrender.com').replace(/\/+$/, '');
const TOKEN_KEY = 'meridukaan_token_v1';
const SESSION_KEY = 'meridukaan_session_v1';
const LOCAL_DATA_KEY = 'meridukaan_pos_data_v1';

const PALS = [
  ['à¤•à¥‡à¤¸à¤°à¥€', '#ff6b00', '#ff9e00', 'rgba(255, 107, 0, 0.30)'],
  ['à¤¨à¥€à¤²à¤¾', '#2563eb', '#06b6d4', 'rgba(37, 99, 235, 0.30)'],
  ['à¤—à¥à¤²à¤¾à¤¬à¥€', '#e11d74', '#ff7a59', 'rgba(225, 29, 116, 0.30)'],
  ['à¤¬à¥ˆà¤‚à¤—à¤¨à¥€', '#7c3aed', '#ec4899', 'rgba(124, 58, 237, 0.30)'],
  ['à¤«à¤¿à¤°à¥‹à¤œà¤¼à¥€', '#0d9488', '#84cc16', 'rgba(13, 148, 136, 0.30)']
];

const PERM_LIST = [
  ['sell', 'à¤¬à¤¿à¤² à¤¬à¤¨à¤¾à¤¨à¤¾ / Billing'],
  ['viewStock', 'à¤¸à¥à¤Ÿà¥‰à¤• à¤¦à¥‡à¤–à¤¨à¤¾ / View Stock'],
  ['editStock', 'à¤¸à¥à¤Ÿà¥‰à¤• à¤œà¥‹à¤¡à¤¼à¤¨à¤¾ à¤µ à¤¬à¤¦à¤²à¤¨à¤¾ / Edit Stock'],
  ['buy', 'à¤–à¤°à¥€à¤¦ à¤¦à¤°à¥à¤œ à¤•à¤°à¤¨à¤¾ / Purchase'],
  ['viewKhata', 'à¤‰à¤§à¤¾à¤°à¥€ à¤¦à¥‡à¤–à¤¨à¤¾ / View Khata'],
  ['addUdhar', 'à¤‰à¤§à¤¾à¤°à¥€ à¤ªà¤° à¤¬à¤¿à¤² / Add Udhar'],
  ['collect', 'à¤‰à¤§à¤¾à¤°à¥€ à¤µà¤¸à¥‚à¤²à¥€ / Collect Dues'],
  ['sendKhata', 'QR à¤µ WhatsApp à¤­à¥‡à¤œà¤¨à¤¾ / Share'],
  ['disc', 'à¤¡à¤¿à¤¸à¥à¤•à¤¾à¤‰à¤‚à¤Ÿ à¤¦à¥‡à¤¨à¤¾ / Discount'],
  ['report', 'à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ à¤µ à¤—à¤²à¥à¤²à¤¾ / Reports']
];

const DEFAULT_PERM = {
  sell: true, viewStock: true, editStock: false, buy: false,
  viewKhata: true, addUdhar: true, collect: false, sendKhata: true,
  disc: true, report: false
};

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const normPhone = p => String(p || '').replace(/\D/g, '').slice(-10);
const isValidPhone = p => /^[6-9]\d{9}$/.test(normPhone(p));
const inr = n => 'â‚¹' + (Math.round((+n || 0) * 100) / 100).toLocaleString('en-IN');
const fmtDate = ts => new Date(ts).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function buildQrDataUrl(upiId, payeeName, amount, note) {
  if (!upiId || !window.qrcode) return '';
  try {
    const uri = `upi://pay?pa=${encodeURIComponent(upiId.trim())}&pn=${encodeURIComponent(payeeName || 'Meri Dukaan')}&am=${Number(amount || 0).toFixed(2)}&cu=INR&tn=${encodeURIComponent(note || 'Bill')}`;
    const qr = window.qrcode(0, 'M');
    qr.addData(uri);
    qr.make();
    return qr.createDataURL(5, 2);
  } catch {
    return '';
  }
}

function makeSeedData() {
  const vPack = (label, price, cost, stock, barcode) => ({ id: uid(), label, price, cost, stock, barcode });
  const items = [
    {
      id: uid(), name: 'à¤†à¤¶à¥€à¤°à¥à¤µà¤¾à¤¦ à¤†à¤Ÿà¤¾ (Aashirvaad Atta)', barcode: '', price: 48, cost: 42, stock: 0, low: 5,
      variants: [
        vPack('1 kg', 48, 42, 22, '8901001001011'),
        vPack('5 kg', 230, 202, 12, '8901001001012'),
        vPack('10 kg', 445, 395, 6, '8901001001013')
      ]
    },
    { id: uid(), name: 'à¤®à¥ˆà¤—à¥€ à¤¨à¥‚à¤¡à¤²à¥à¤¸ 70g', barcode: '8900000000011', price: 14, cost: 11.5, stock: 48, low: 10, variants: [] },
    { id: uid(), name: 'à¤²à¥‡à¤œà¤¼ à¤šà¤¿à¤ªà¥à¤¸ à¤•à¥à¤²à¤¾à¤¸à¤¿à¤•', barcode: '8900000000028', price: 20, cost: 16.5, stock: 3, low: 8, variants: [] },
    { id: uid(), name: 'à¤•à¥‹à¤²à¥à¤¡ à¤¡à¥à¤°à¤¿à¤‚à¤• 750ml', barcode: '8900000000042', price: 40, cost: 33, stock: 0, low: 5, variants: [] },
    { id: uid(), name: 'à¤ªà¤¾à¤°à¤²à¥‡-à¤œà¥€ à¤¬à¤¿à¤¸à¥à¤•à¤¿à¤Ÿ', barcode: '8900000000059', price: 10, cost: 8, stock: 65, low: 15, variants: [] }
  ];
  const bills = [
    {
      id: uid(), no: 1, date: Date.now() - 3600e3 * 2,
      lines: [{ id: items[1].id, varId: null, name: items[1].name, varLabel: '', qty: 4, price: 14, cost: 11.5 }],
      sub: 56, disc: 0, total: 56, paid: 56, name: 'à¤°à¤®à¥‡à¤¶ à¤ªà¤Ÿà¥‡à¤²', phone: '9825011223', mode: 'à¤¨à¤•à¤¦', by: 'à¤®à¤¾à¤²à¤¿à¤•'
    },
    {
      id: uid(), no: 2, date: Date.now() - 86400e3,
      lines: [{ id: items[4].id, varId: null, name: items[4].name, varLabel: '', qty: 10, price: 10, cost: 8 }],
      sub: 100, disc: 0, total: 100, paid: 40, name: 'à¤¸à¥à¤°à¥‡à¤¶ à¤­à¤¾à¤ˆ', phone: '9812345678', mode: 'UPI', by: 'à¤®à¤¾à¤²à¤¿à¤•'
    }
  ];
  const buys = [
    {
      id: uid(), item: items[1].id, name: items[1].name, varLabel: '',
      qty: 48, cost: 11.5, sup: 'à¤¬à¤¾à¤²à¤¾à¤œà¥€ à¤¡à¤¿à¤¸à¥à¤Ÿà¥à¤°à¥€à¤¬à¥à¤¯à¥‚à¤Ÿà¤°à¥à¤¸',
      contactName: 'à¤…à¤¨à¤¿à¤² à¤…à¤—à¥à¤°à¤µà¤¾à¤²', contactPhone: '9825111222', date: Date.now() - 86400e3
    }
  ];
  return { items, bills, returns: [], buys, pays: [], staff: [], seq: 3, retSeq: 1 };
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [session, setSession] = useState(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.loginDateKey !== getTodayKey()) return null;
      return parsed;
    } catch { return null; }
  });

  // Auth states
  const [authTab, setAuthTab] = useState('login');
  const [role, setRole] = useState('owner');
  const [loginMethod, setLoginMethod] = useState('password');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [sentOtpHint, setSentOtpHint] = useState('');
  const [shopName, setShopName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [inviteCode, setInviteCode] = useState(() => {
    const p = new URLSearchParams(window.location.search);
    return p.get('invite') || '';
  });
  const [staffNewPass, setStaffNewPass] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // App UI states
  const [tab, setTab] = useState('bill');
  const [billMode, setBillMode] = useState('sale');
  const [palName, setPalName] = useState('à¤•à¥‡à¤¸à¤°à¥€');
  const [dark, setDark] = useState(false);
  const [lang, setLang] = useState('hi');
  const [toastMsg, setToastMsg] = useState('');

  // Store data
  const [store, setStore] = useState(() => {
    try {
      const saved = localStorage.getItem(LOCAL_DATA_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return makeSeedData();
  });

  // Sale POS states
  const [cart, setCart] = useState([]);
  const [searchQ, setSearchQ] = useState('');
  const [quickAddForm, setQuickAddForm] = useState({ name: '', barcode: '', price: '', qty: '1', saveStock: true });
  const [cust, setCust] = useState({ n: '', p: '' });
  const [disc, setDisc] = useState({ t: 'â‚¹', v: 0 });
  const [payType, setPayType] = useState('paid');
  const [partAmt, setPartAmt] = useState('');
  const [payMode, setPayMode] = useState('à¤¨à¤•à¤¦');
  const [tendered, setTendered] = useState('');
  const [heldBills, setHeldBills] = useState([]);
  const [variantItem, setVariantItem] = useState(null);
  const [activeBillModal, setActiveBillModal] = useState(null);
  const [activeReturnModal, setActiveReturnModal] = useState(null);

  // Barcode scanner modal state
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerTarget, setScannerTarget] = useState('bill'); // bill | stock | quick
  const [manualBarcode, setManualBarcode] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  // Return & Exchange states
  const [retBillNoInput, setRetBillNoInput] = useState('');
  const [retSourceBill, setRetSourceBill] = useState(null);
  const [retQtys, setRetQtys] = useState({});
  const [retReason, setRetReason] = useState('à¤¸à¤¾à¤‡à¤œ / à¤ªà¥ˆà¤• à¤¬à¤¦à¤²à¤¨à¤¾');
  const [retExItemId, setRetExItemId] = useState('');
  const [retExCart, setRetExCart] = useState([]);

  // Stock & Purchase states
  const [stockQ, setStockQ] = useState('');
  const [stockFilter, setStockFilter] = useState('all');
  const [newItemForm, setNewItemForm] = useState({ name: '', barcode: '', price: '', cost: '', stock: '', low: '5', varLabel: '', varPrice: '', varStock: '' });
  const [buyForm, setBuyForm] = useState({ itemId: '', qty: '', cost: '', sup: '', contactName: '', contactPhone: '' });
  const [selectedBuy, setSelectedBuy] = useState(null);

  // Khata, Staff & Shop Settings states
  const [khataQ, setKhataQ] = useState('');
  const [selectedKhata, setSelectedKhata] = useState(null);
  const [inviteForm, setInviteForm] = useState({ name: '', phone: '', perm: { ...DEFAULT_PERM } });
  const [generatedInviteCode, setGeneratedInviteCode] = useState('');
  const [shopSettingsForm, setShopSettingsForm] = useState({ shopName: '', upiId: '' });

  const reportRef = useRef(null);

  const showToast = (msg) => {
    setToastMsg(msg);
    clearTimeout(window.__mdToastTimer);
    window.__mdToastTimer = setTimeout(() => setToastMsg(''), 2800);
  };

  useEffect(() => {
    try { localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(store)); } catch {}
  }, [store]);

  useEffect(() => {
    const pal = PALS.find(x => x[0] === palName) || PALS[0];
    document.documentElement.style.setProperty('--pri', pal[1]);
    document.documentElement.style.setProperty('--pri2', pal[2]);
    document.documentElement.style.setProperty('--pri-glow', pal[3]);
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  }, [palName, dark]);

  useEffect(() => {
    if (session) {
      setShopSettingsForm({ shopName: session.shopName || '', upiId: session.upiId || '' });
    }
  }, [session]);

  useEffect(() => {
    const checkMidnight = () => {
      if (!session && !token) return;
      if (!session || session.loginDateKey !== getTodayKey()) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(SESSION_KEY);
        setToken('');
        setSession(null);
        setAuthError(lang === 'en' ? 'Session expired at 12:00 AM. Please login again.' : 'à¤°à¤¾à¤¤ 12:00 à¤¬à¤œà¥‡ à¤¸à¥‡à¤¶à¤¨ à¤¸à¤®à¤¾à¤ªà¥à¤¤ à¤¹à¥‹ à¤—à¤¯à¤¾ à¤¹à¥ˆà¥¤ à¤•à¥ƒà¤ªà¤¯à¤¾ à¤¦à¥‹à¤¬à¤¾à¤°à¤¾ à¤²à¥‰à¤—à¤¿à¤¨ à¤•à¤°à¥‡à¤‚à¥¤');
      }
    };
    checkMidnight();
    const timer = setInterval(checkMidnight, 15000);
    return () => clearInterval(timer);
  }, [session, token, lang]);

  // Barcode camera lifecycle
  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(tr => tr.stop());
      streamRef.current = null;
    }
  };

  const applyScannedBarcode = (code) => {
    const clean = String(code || '').trim();
    if (!clean) return;
    setScannerOpen(false);
    stopCamera();
    if (scannerTarget === 'stock') {
      setStockQ(clean);
      showToast(`à¤¸à¥à¤Ÿà¥‰à¤• à¤¬à¤¾à¤°à¤•à¥‹à¤¡: ${clean}`);
      return;
    }
    if (scannerTarget === 'quick') {
      setQuickAddForm(p => ({ ...p, barcode: clean }));
      showToast(`à¤¬à¤¾à¤°à¤•à¥‹à¤¡ à¤­à¤°à¤¾ à¤—à¤¯à¤¾: ${clean}`);
      return;
    }
    const foundItem = store.items.find(it =>
      (it.barcode || '') === clean || (it.variants || []).some(vr => (vr.barcode || '') === clean)
    );
    if (foundItem) {
      const foundVar = (foundItem.variants || []).find(vr => (vr.barcode || '') === clean) || null;
      if (foundItem.variants?.length && !foundVar) setVariantItem(foundItem);
      else addToCart(foundItem, foundVar);
      return;
    }
    setQuickAddForm(p => ({ ...p, barcode: clean }));
    showToast(`à¤¨à¤¯à¤¾ à¤¬à¤¾à¤°à¤•à¥‹à¤¡ à¤®à¤¿à¤²à¤¾: ${clean}`);
  };

  useEffect(() => {
    if (!scannerOpen) {
      stopCamera();
      return;
    }
    let intervalId = null;
    let active = true;

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia || !('BarcodeDetector' in window)) return;
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (!active) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        const detector = new window.BarcodeDetector();
        intervalId = setInterval(async () => {
          try {
            if (!videoRef.current || videoRef.current.readyState < 2) return;
            const hits = await detector.detect(videoRef.current);
            if (hits && hits.length > 0 && hits[0].rawValue) {
              clearInterval(intervalId);
              applyScannedBarcode(hits[0].rawValue);
            }
          } catch {}
        }, 350);
      } catch {}
    })();

    return () => {
      active = false;
      if (intervalId) clearInterval(intervalId);
      stopCamera();
    };
  }, [scannerOpen]);

  const syncFromServer = async (quiet = false) => {
    if (!token || !session) return;
    try {
      await fetch(`${API_BASE}/api/sync/push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(store)
      }).catch(() => null);

      const r = await fetch(`${API_BASE}/api/sync`, { headers: { Authorization: `Bearer ${token}` } });
      if (r.status === 401) {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(SESSION_KEY);
        setToken('');
        setSession(null);
        return;
      }
      if (!r.ok) return;
      const data = await r.json();
      if (data.shop) {
        setSession(prev => {
          const next = prev ? { ...prev, shopName: data.shop.shopName || prev.shopName, upiId: data.shop.upiId ?? prev.upiId } : prev;
          if (next) localStorage.setItem(SESSION_KEY, JSON.stringify(next));
          return next;
        });
      }
      setStore(prev => ({
        ...prev,
        items: Array.isArray(data.items) && data.items.length ? data.items : prev.items,
        bills: Array.isArray(data.bills) && data.bills.length ? data.bills : prev.bills,
        returns: Array.isArray(data.returns) ? data.returns : prev.returns,
        buys: Array.isArray(data.buys) && data.buys.length ? data.buys : prev.buys,
        pays: Array.isArray(data.pays) ? data.pays : prev.pays,
        staff: Array.isArray(data.staff) && data.staff.length ? data.staff : prev.staff
      }));
      if (!quiet) showToast('à¤¡à¥‡à¤Ÿà¤¾ à¤¡à¥‡à¤Ÿà¤¾à¤¬à¥‡à¤¸ à¤¸à¥‡ à¤¸à¤¿à¤‚à¤• à¤¹à¥‹ à¤—à¤¯à¤¾');
    } catch {}
  };

  useEffect(() => {
    if (token && session) syncFromServer(true);
  }, [token, session?.shopId]);

  const activeUser = session || { role: 'owner', userName: 'à¤®à¤¾à¤²à¤¿à¤•', shopName: 'à¤®à¥‡à¤°à¥€ à¤¦à¥à¤•à¤¾à¤¨', upiId: '', permissions: DEFAULT_PERM };
  const can = (k) => activeUser.role === 'owner' || !!(activeUser.permissions && activeUser.permissions[k]);

  // Auth handlers
  const handleRegister = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (shopName.trim().length < 2) return setAuthError('à¤¦à¥à¤•à¤¾à¤¨ à¤•à¤¾ à¤¨à¤¾à¤® à¤•à¤® à¤¸à¥‡ à¤•à¤® 2 à¤…à¤•à¥à¤·à¤° à¤•à¤¾ à¤¹à¥‹à¤¨à¤¾ à¤šà¤¾à¤¹à¤¿à¤à¥¤');
    if (!isValidPhone(phone)) return setAuthError('10 à¤…à¤‚à¤•à¥‹à¤‚ à¤•à¤¾ à¤¸à¤¹à¥€ à¤®à¥‹à¤¬à¤¾à¤‡à¤² à¤¨à¤‚à¤¬à¤° à¤¡à¤¾à¤²à¥‡à¤‚ (6-9 à¤¸à¥‡ à¤¶à¥à¤°à¥‚)à¥¤');
    if (password.length < 4) return setAuthError('à¤ªà¤¾à¤¸à¤µà¤°à¥à¤¡ à¤•à¤® à¤¸à¥‡ à¤•à¤® 4 à¤…à¤•à¥à¤·à¤° à¤•à¤¾ à¤¹à¥‹à¤¨à¤¾ à¤šà¤¾à¤¹à¤¿à¤à¥¤');
    if (password !== confirmPassword) return setAuthError('à¤ªà¤¾à¤¸à¤µà¤°à¥à¤¡ à¤”à¤° à¤•à¤¨à¥à¤«à¤¼à¤°à¥à¤® à¤ªà¤¾à¤¸à¤µà¤°à¥à¤¡ à¤®à¥‡à¤² à¤¨à¤¹à¥€à¤‚ à¤–à¤¾ à¤°à¤¹à¥‡ à¤¹à¥ˆà¤‚à¥¤');

    setAuthLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shop_name: shopName.trim(), phone: normPhone(phone), password, upi_id: upiId.trim() })
      });
      const data = await res.json();
      if (!res.ok) return setAuthError(data.error || 'à¤°à¤œà¤¿à¤¸à¥à¤Ÿà¥à¤°à¥‡à¤¶à¤¨ à¤¨à¤¹à¥€à¤‚ à¤¹à¥‹ à¤ªà¤¾à¤¯à¤¾à¥¤');
      setAuthTab('login');
      setRole('owner');
      setPhone(normPhone(phone));
      setPassword('');
      setConfirmPassword('');
      showToast('à¤¦à¥à¤•à¤¾à¤¨ à¤°à¤œà¤¿à¤¸à¥à¤Ÿà¤° à¤¹à¥‹ à¤—à¤ˆ! à¤…à¤¬ à¤²à¥‰à¤—à¤¿à¤¨ à¤•à¤°à¥‡à¤‚à¥¤');
    } catch {
      setAuthError('à¤¸à¤°à¥à¤µà¤° à¤¸à¥‡ à¤¸à¤‚à¤ªà¤°à¥à¤• à¤¨à¤¹à¥€à¤‚ à¤¹à¥‹ à¤ªà¤¾à¤¯à¤¾à¥¤ à¤•à¥ƒà¤ªà¤¯à¤¾ à¤°à¥‡à¤‚à¤¡à¤° à¤¬à¥ˆà¤•à¤à¤‚à¤¡ à¤œà¤¾à¤‚à¤šà¥‡à¤‚à¥¤');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSendOtp = async () => {
    setAuthError('');
    if (!isValidPhone(phone)) return setAuthError('OTP à¤•à¥‡ à¤²à¤¿à¤ 10 à¤…à¤‚à¤•à¥‹à¤‚ à¤•à¤¾ à¤¸à¤¹à¥€ à¤®à¥‹à¤¬à¤¾à¤‡à¤² à¤¨à¤‚à¤¬à¤° à¤¡à¤¾à¤²à¥‡à¤‚à¥¤');
    setAuthLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: normPhone(phone), role })
      });
      const data = await res.json();
      if (!res.ok) return setAuthError(data.error || 'OTP à¤¨à¤¹à¥€à¤‚ à¤­à¥‡à¤œà¤¾ à¤œà¤¾ à¤¸à¤•à¤¾à¥¤');
      setSentOtpHint(data.otp || '');
      showToast(`OTP à¤­à¥‡à¤œà¤¾ à¤—à¤¯à¤¾: ${data.otp || ''}`);
    } catch {
      setAuthError('OTP à¤­à¥‡à¤œà¤¨à¥‡ à¤®à¥‡à¤‚ à¤¸à¤®à¤¸à¥à¤¯à¤¾ à¤†à¤ˆà¥¤');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!isValidPhone(phone)) return setAuthError('10 à¤…à¤‚à¤•à¥‹à¤‚ à¤•à¤¾ à¤¸à¤¹à¥€ à¤®à¥‹à¤¬à¤¾à¤‡à¤² à¤¨à¤‚à¤¬à¤° à¤¡à¤¾à¤²à¥‡à¤‚à¥¤');
    if (loginMethod === 'password' && password.length < 4) return setAuthError('à¤•à¤® à¤¸à¥‡ à¤•à¤® 4 à¤…à¤•à¥à¤·à¤° à¤•à¤¾ à¤ªà¤¾à¤¸à¤µà¤°à¥à¤¡ à¤¡à¤¾à¤²à¥‡à¤‚à¥¤');
    if (loginMethod === 'otp' && otp.trim().length !== 6) return setAuthError('6 à¤…à¤‚à¤•à¥‹à¤‚ à¤•à¤¾ à¤¸à¤¹à¥€ OTP à¤¡à¤¾à¤²à¥‡à¤‚à¥¤');

    setAuthLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: normPhone(phone), role, method: loginMethod, password, otp: otp.trim() })
      });
      const data = await res.json();
      if (!res.ok) return setAuthError(data.error || 'à¤²à¥‰à¤—à¤¿à¤¨ à¤…à¤¸à¤«à¤² à¤°à¤¹à¤¾à¥¤');
      const sessObj = { ...data.session, loginDateKey: getTodayKey() };
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(SESSION_KEY, JSON.stringify(sessObj));
      setToken(data.token);
      setSession(sessObj);
      setPassword('');
      setOtp('');
      showToast(`à¤¸à¥à¤µà¤¾à¤—à¤¤ à¤¹à¥ˆ, ${sessObj.userName}!`);
    } catch {
      setAuthError('à¤¸à¤°à¥à¤µà¤° à¤¸à¥‡ à¤•à¤¨à¥‡à¤•à¥à¤Ÿ à¤¨à¤¹à¥€à¤‚ à¤¹à¥‹ à¤ªà¤¾à¤¯à¤¾à¥¤');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleStaffInviteRegister = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!inviteCode.trim()) return setAuthError('à¤‡à¤¨à¤µà¤¾à¤‡à¤Ÿ à¤•à¥‹à¤¡ à¤¡à¤¾à¤²à¥‡à¤‚à¥¤');
    if (staffNewPass.length < 4) return setAuthError('à¤…à¤ªà¤¨à¤¾ à¤¨à¤¯à¤¾ à¤ªà¤¾à¤¸à¤µà¤°à¥à¤¡ à¤•à¤® à¤¸à¥‡ à¤•à¤® 4 à¤…à¤•à¥à¤·à¤° à¤•à¤¾ à¤°à¤–à¥‡à¤‚à¥¤');

    setAuthLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/staff/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteCode: inviteCode.trim(), password: staffNewPass })
      });
      const data = await res.json();
      if (!res.ok) return setAuthError(data.error || 'à¤¸à¥à¤Ÿà¤¾à¤« à¤°à¤œà¤¿à¤¸à¥à¤Ÿà¥à¤°à¥‡à¤¶à¤¨ à¤¨à¤¹à¥€à¤‚ à¤¹à¥‹ à¤ªà¤¾à¤¯à¤¾à¥¤');
      setAuthTab('login');
      setRole('staff');
      setPhone(data.staff?.phone || '');
      setStaffNewPass('');
      showToast('à¤¸à¥à¤Ÿà¤¾à¤« à¤…à¤•à¤¾à¤‰à¤‚à¤Ÿ à¤¬à¤¨ à¤—à¤¯à¤¾! à¤…à¤¬ à¤²à¥‰à¤—à¤¿à¤¨ à¤•à¤°à¥‡à¤‚à¥¤');
    } catch {
      setAuthError('à¤¸à¥à¤Ÿà¤¾à¤« à¤°à¤œà¤¿à¤¸à¥à¤Ÿà¥à¤°à¥‡à¤¶à¤¨ à¤®à¥‡à¤‚ à¤¸à¤®à¤¸à¥à¤¯à¤¾ à¤†à¤ˆà¥¤');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCreateInvite = async (e) => {
    e.preventDefault();
    if (inviteForm.name.trim().length < 2) return showToast('à¤¸à¥à¤Ÿà¤¾à¤« à¤•à¤¾ à¤¨à¤¾à¤® à¤¡à¤¾à¤²à¥‡à¤‚');
    if (!isValidPhone(inviteForm.phone)) return showToast('10 à¤…à¤‚à¤•à¥‹à¤‚ à¤•à¤¾ à¤¸à¤¹à¥€ à¤®à¥‹à¤¬à¤¾à¤‡à¤² à¤¨à¤‚à¤¬à¤° à¤¡à¤¾à¤²à¥‡à¤‚');
    try {
      const res = await fetch(`${API_BASE}/api/auth/staff/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: inviteForm.name.trim(), phone: normPhone(inviteForm.phone), permissions: inviteForm.perm })
      });
      const data = await res.json();
      if (!res.ok) return showToast(data.error || 'à¤‡à¤¨à¤µà¤¾à¤‡à¤Ÿ à¤¨à¤¹à¥€à¤‚ à¤¬à¤¨ à¤ªà¤¾à¤¯à¤¾');
      setGeneratedInviteCode(data.inviteCode);
      await syncFromServer(true);
      showToast('à¤¸à¥à¤Ÿà¤¾à¤« à¤‡à¤¨à¤µà¤¾à¤‡à¤Ÿ à¤²à¤¿à¤‚à¤• à¤¤à¥ˆà¤¯à¤¾à¤° à¤¹à¥ˆ!');
    } catch {
      showToast('à¤‡à¤¨à¤µà¤¾à¤‡à¤Ÿ à¤¬à¤¨à¤¾à¤¨à¥‡ à¤®à¥‡à¤‚ à¤¸à¤®à¤¸à¥à¤¯à¤¾ à¤†à¤ˆ');
    }
  };

  const handleToggleStaffActive = async (member) => {
    const nextActive = member.active === false;
    setStore(prev => ({
      ...prev,
      staff: prev.staff.map(s => s.id === member.id ? { ...s, active: nextActive } : s)
    }));
    if (token) {
      await fetch(`${API_BASE}/api/staff/${member.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ active: nextActive })
      }).catch(() => {});
    }
    showToast(nextActive ? `${member.name} à¤à¤•à¥à¤Ÿà¤¿à¤µ à¤•à¤¿à¤¯à¤¾ à¤—à¤¯à¤¾` : `${member.name} à¤¨à¤¿à¤·à¥à¤•à¥à¤°à¤¿à¤¯ à¤•à¤¿à¤¯à¤¾ à¤—à¤¯à¤¾`);
  };

  const handleSaveShopSettings = async (e) => {
    e.preventDefault();
    if (shopSettingsForm.shopName.trim().length < 2) return showToast('à¤¦à¥à¤•à¤¾à¤¨ à¤•à¤¾ à¤¨à¤¾à¤® à¤¡à¤¾à¤²à¥‡à¤‚');
    const updated = { ...session, shopName: shopSettingsForm.shopName.trim(), upiId: shopSettingsForm.upiId.trim() };
    setSession(updated);
    localStorage.setItem(SESSION_KEY, JSON.stringify(updated));
    if (token) {
      const res = await fetch(`${API_BASE}/api/shop`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ shopName: updated.shopName, upiId: updated.upiId })
      }).catch(() => null);
      if (res && !res.ok) return showToast('à¤¸à¥‡à¤Ÿà¤¿à¤‚à¤— à¤¸à¤°à¥à¤µà¤° à¤ªà¤° à¤¸à¥‡à¤µ à¤¨à¤¹à¥€à¤‚ à¤¹à¥‹ à¤ªà¤¾à¤ˆ');
    }
    showToast('à¤¦à¥à¤•à¤¾à¤¨ à¤”à¤° UPI à¤¸à¥‡à¤Ÿà¤¿à¤‚à¤— à¤¸à¥‡à¤µ à¤¹à¥‹ à¤—à¤ˆ!');
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(SESSION_KEY);
    setToken('');
    setSession(null);
    showToast('à¤²à¥‰à¤—à¤†à¤‰à¤Ÿ à¤¹à¥‹ à¤—à¤¯à¤¾');
  };

  // Cart & Billing
  const addToCart = (it, vr = null) => {
    const key = `${it.id}__${vr ? vr.id : 'base'}`;
    const price = vr ? +vr.price : +it.price;
    const cost = vr ? (+vr.cost || 0) : (+it.cost || 0);
    const varLabel = vr ? vr.label : '';
    setCart(prev => {
      const idx = prev.findIndex(x => x.key === key);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [...prev, { key, id: it.id, varId: vr ? vr.id : null, name: it.name, varLabel, qty: 1, price, cost }];
    });
    setSearchQ('');
    showToast(`${it.name} à¤œà¥‹à¤¡à¤¼à¤¾ à¤—à¤¯à¤¾`);
  };

  const handleQuickAddItem = (e) => {
    e.preventDefault();
    const nm = quickAddForm.name.trim();
    const pr = +quickAddForm.price;
    const qy = +quickAddForm.qty || 1;
    if (!nm || quickAddForm.price === '' || pr < 0) return showToast('à¤†à¤‡à¤Ÿà¤® à¤•à¤¾ à¤¨à¤¾à¤® à¤”à¤° à¤•à¥€à¤®à¤¤ à¤¡à¤¾à¤²à¥‡à¤‚');

    let savedId = null;
    if (quickAddForm.saveStock && can('editStock')) {
      const newIt = { id: `item-${Date.now()}`, name: nm, barcode: quickAddForm.barcode.trim(), price: pr, cost: 0, stock: 0, low: 5, variants: [] };
      savedId = newIt.id;
      setStore(prev => ({ ...prev, items: [newIt, ...prev.items] }));
      if (token) {
        fetch(`${API_BASE}/api/items`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify(newIt)
        }).catch(() => {});
      }
    }
    setCart(prev => [...prev, { key: uid(), id: savedId, varId: null, name: nm, varLabel: '', qty: qy, price: pr, cost: 0 }]);
    setQuickAddForm({ name: '', barcode: '', price: '', qty: '1', saveStock: true });
    showToast(`${nm} à¤¬à¤¿à¤² à¤®à¥‡à¤‚ à¤œà¥à¤¡à¤¼ à¤—à¤¯à¤¾`);
  };

  const totals = useMemo(() => {
    const sub = cart.reduce((a, l) => a + l.qty * l.price, 0);
    let dVal = disc.t === '%' ? (sub * (+disc.v || 0)) / 100 : (+disc.v || 0);
    dVal = Math.min(Math.max(dVal || 0, 0), sub);
    if (!can('disc')) dVal = 0;
    else if (activeUser.role === 'staff' && activeUser.maxDisc != null) {
      dVal = Math.min(dVal, (sub * (+activeUser.maxDisc || 0)) / 100);
    }
    return { sub, disc: dVal, total: Math.max(0, sub - dVal) };
  }, [cart, disc, activeUser]);

  const handleCreateBill = async () => {
    if (!cart.length) return showToast('à¤ªà¤¹à¤²à¥‡ à¤¬à¤¿à¤² à¤®à¥‡à¤‚ à¤†à¤‡à¤Ÿà¤® à¤œà¥‹à¤¡à¤¼à¥‡à¤‚');
    const paid = payType === 'paid' ? totals.total : (payType === 'udhar' ? 0 : Math.min(+partAmt || 0, totals.total));
    const due = totals.total - paid;
    if (due > 0.005 && !can('addUdhar')) return showToast('à¤‰à¤§à¤¾à¤°à¥€ à¤ªà¤° à¤¬à¤¿à¤² à¤¬à¤¨à¤¾à¤¨à¥‡ à¤•à¥€ à¤…à¤¨à¥à¤®à¤¤à¤¿ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆ');
    if (due > 0.005 && (!cust.n.trim() || !isValidPhone(cust.p))) {
      return showToast('à¤‰à¤§à¤¾à¤°à¥€ à¤•à¥‡ à¤²à¤¿à¤ à¤—à¥à¤°à¤¾à¤¹à¤• à¤•à¤¾ à¤¨à¤¾à¤® à¤”à¤° 10 à¤…à¤‚à¤•à¥‹à¤‚ à¤•à¤¾ à¤®à¥‹à¤¬à¤¾à¤‡à¤² à¤¨à¤‚à¤¬à¤° à¤œà¤¼à¤°à¥‚à¤°à¥€ à¤¹à¥ˆ');
    }

    const billObj = {
      id: `bill-${Date.now()}`,
      no: store.seq || (store.bills.length + 1),
      date: Date.now(),
      lines: cart,
      sub: totals.sub,
      disc: totals.disc,
      total: totals.total,
      paid,
      name: cust.n.trim(),
      phone: normPhone(cust.p),
      mode: paid > 0 ? payMode : 'à¤‰à¤§à¤¾à¤°',
      by: activeUser.userName || 'à¤®à¤¾à¤²à¤¿à¤•'
    };

    setStore(prev => {
      const nextItems = prev.items.map(it => {
        const matchingLines = cart.filter(l => l.id === it.id);
        if (!matchingLines.length) return it;
        if (it.variants && it.variants.length) {
          const nextVars = it.variants.map(vr => {
            const used = matchingLines.filter(l => l.varId === vr.id).reduce((a, x) => a + x.qty, 0);
            return used > 0 ? { ...vr, stock: Math.max(0, vr.stock - used) } : vr;
          });
          return { ...it, variants: nextVars };
        }
        const usedBase = matchingLines.reduce((a, x) => a + x.qty, 0);
        return { ...it, stock: Math.max(0, it.stock - usedBase) };
      });
      return {
        ...prev,
        items: nextItems,
        bills: [billObj, ...prev.bills],
        seq: (prev.seq || (prev.bills.length + 1)) + 1
      };
    });

    if (token) {
      fetch(`${API_BASE}/api/bills`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(billObj)
      }).catch(() => {});
    }

    setCart([]);
    setCust({ n: '', p: '' });
    setDisc({ t: 'â‚¹', v: 0 });
    setPayType('paid');
    setPartAmt('');
    setTendered('');
    setActiveBillModal(billObj);
    showToast(`à¤¬à¤¿à¤² #${billObj.no} à¤¬à¤¨ à¤—à¤¯à¤¾!`);
  };

  // Return & Exchange
  const handleFindReturnBill = () => {
    const num = parseInt(retBillNoInput.trim(), 10);
    const found = store.bills.find(b => Number(b.no) === num);
    if (!found) {
      setRetSourceBill(null);
      return showToast(`à¤¬à¤¿à¤² #${retBillNoInput} à¤¨à¤¹à¥€à¤‚ à¤®à¤¿à¤²à¤¾`);
    }
    setRetSourceBill(found);
    setRetQtys({});
    setRetExCart([]);
    setRetExItemId(store.items[0]?.id || '');
    showToast(`à¤¬à¤¿à¤² #${found.no} à¤²à¥‹à¤¡ à¤¹à¥‹ à¤—à¤¯à¤¾`);
  };

  const retSummary = useMemo(() => {
    let retCredit = 0;
    if (retSourceBill) {
      retSourceBill.lines.forEach((l, idx) => {
        const qR = Math.min(Math.max(0, +retQtys[idx] || 0), l.qty);
        retCredit += qR * l.price;
      });
    }
    const exTotal = retExCart.reduce((a, x) => a + x.qty * x.price, 0);
    return { retCredit, exTotal, netDiff: exTotal - retCredit };
  }, [retSourceBill, retQtys, retExCart]);

  const handleIssueReturnSlip = () => {
    if (!retSourceBill) return;
    const returnedLines = [];
    retSourceBill.lines.forEach((l, idx) => {
      const qR = Math.min(Math.max(0, +retQtys[idx] || 0), l.qty);
      if (qR > 0) returnedLines.push({ ...l, qty: qR });
    });
    if (!returnedLines.length && !retExCart.length) {
      return showToast('à¤•à¤® à¤¸à¥‡ à¤•à¤® 1 à¤†à¤‡à¤Ÿà¤® à¤•à¥€ à¤µà¤¾à¤ªà¤¸à¥€ à¤šà¥à¤¨à¥‡à¤‚');
    }

    const slip = {
      id: `ret-${Date.now()}`,
      no: `RET-${store.retSeq || (store.returns.length + 1)}`,
      origBillNo: retSourceBill.no,
      date: Date.now(),
      name: retSourceBill.name || '',
      phone: retSourceBill.phone || '',
      reason: retReason,
      returnedLines,
      exchangeLines: retExCart,
      retCredit: retSummary.retCredit,
      exTotal: retSummary.exTotal,
      netDiff: retSummary.netDiff
    };

    setStore(prev => {
      const nextItems = prev.items.map(it => {
        if (it.variants && it.variants.length) {
          const nextVars = it.variants.map(vr => {
            let vst = +vr.stock || 0;
            returnedLines.filter(l => l.id === it.id && l.varId === vr.id).forEach(l => { vst += l.qty; });
            retExCart.filter(ex => ex.id === it.id && ex.varId === vr.id).forEach(ex => { vst = Math.max(0, vst - ex.qty); });
            return { ...vr, stock: vst };
          });
          return { ...it, variants: nextVars };
        }
        let st = +it.stock || 0;
        returnedLines.filter(l => l.id === it.id).forEach(l => { st += l.qty; });
        retExCart.filter(ex => ex.id === it.id).forEach(ex => { st = Math.max(0, st - ex.qty); });
        return { ...it, stock: st };
      });
      return {
        ...prev,
        items: nextItems,
        returns: [slip, ...prev.returns],
        retSeq: (prev.retSeq || (prev.returns.length + 1)) + 1
      };
    });

    if (token) {
      fetch(`${API_BASE}/api/returns`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(slip)
      }).catch(() => {});
    }

    setRetSourceBill(null);
    setRetQtys({});
    setRetExCart([]);
    setRetBillNoInput('');
    setActiveReturnModal(slip);
    showToast(`${slip.no} à¤¸à¥à¤²à¤¿à¤ª à¤¤à¥ˆà¤¯à¤¾à¤°!`);
  };

  // Stock & Purchase
  const handleAddStockItem = (e) => {
    e.preventDefault();
    if (!can('editStock')) return showToast('à¤¸à¥à¤Ÿà¥‰à¤• à¤œà¥‹à¤¡à¤¼à¤¨à¥‡ à¤•à¥€ à¤…à¤¨à¥à¤®à¤¤à¤¿ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆ');
    if (!newItemForm.name.trim()) return showToast('à¤†à¤‡à¤Ÿà¤® à¤•à¤¾ à¤¨à¤¾à¤® à¤¡à¤¾à¤²à¥‡à¤‚');
    const variants = [];
    if (newItemForm.varLabel.trim()) {
      variants.push({
        id: uid(),
        label: newItemForm.varLabel.trim(),
        price: +newItemForm.varPrice || +newItemForm.price || 0,
        cost: +newItemForm.cost || 0,
        stock: +newItemForm.varStock || +newItemForm.stock || 0,
        barcode: newItemForm.barcode.trim()
      });
    }
    const itemObj = {
      id: `item-${Date.now()}`,
      name: newItemForm.name.trim(),
      barcode: newItemForm.barcode.trim(),
      price: +newItemForm.price || 0,
      cost: +newItemForm.cost || 0,
      stock: +newItemForm.stock || 0,
      low: +newItemForm.low || 5,
      variants
    };
    setStore(prev => ({ ...prev, items: [itemObj, ...prev.items] }));
    if (token) {
      fetch(`${API_BASE}/api/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(itemObj)
      }).catch(() => {});
    }
    setNewItemForm({ name: '', barcode: '', price: '', cost: '', stock: '', low: '5', varLabel: '', varPrice: '', varStock: '' });
    showToast('à¤†à¤‡à¤Ÿà¤® à¤¸à¥à¤Ÿà¥‰à¤• à¤®à¥‡à¤‚ à¤œà¥à¤¡à¤¼ à¤—à¤¯à¤¾');
  };

  const handleSavePurchase = (e) => {
    e.preventDefault();
    if (!can('buy')) return showToast('à¤–à¤°à¥€à¤¦ à¤¦à¤°à¥à¤œ à¤•à¤°à¤¨à¥‡ à¤•à¥€ à¤…à¤¨à¥à¤®à¤¤à¤¿ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆ');
    const it = store.items.find(x => x.id === (buyForm.itemId || store.items[0]?.id));
    const qty = +buyForm.qty;
    const cost = +buyForm.cost || 0;
    if (!it || !(qty > 0)) return showToast('à¤†à¤‡à¤Ÿà¤® à¤”à¤° à¤¸à¤¹à¥€ à¤®à¤¾à¤¤à¥à¤°à¤¾ à¤¡à¤¾à¤²à¥‡à¤‚');

    const buyObj = {
      id: `buy-${Date.now()}`,
      item: it.id,
      name: it.name,
      varLabel: it.variants?.[0]?.label || '',
      qty,
      cost,
      sup: buyForm.sup.trim(),
      contactName: buyForm.contactName.trim(),
      contactPhone: normPhone(buyForm.contactPhone),
      date: Date.now()
    };

    setStore(prev => ({
      ...prev,
      items: prev.items.map(x => {
        if (x.id !== it.id) return x;
        if (x.variants && x.variants.length) {
          const nextVars = x.variants.map((vr, i) => i === 0 ? { ...vr, stock: (+vr.stock || 0) + qty, cost: cost > 0 ? cost : vr.cost } : vr);
          return { ...x, variants: nextVars };
        }
        return { ...x, stock: (+x.stock || 0) + qty, cost: cost > 0 ? cost : x.cost };
      }),
      buys: [buyObj, ...prev.buys]
    }));

    if (token) {
      fetch(`${API_BASE}/api/purchases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(buyObj)
      }).catch(() => {});
    }

    setBuyForm({ itemId: it.id, qty: '', cost: '', sup: '', contactName: '', contactPhone: '' });
    showToast('à¤–à¤°à¥€à¤¦ à¤¦à¤°à¥à¤œ à¤¹à¥à¤ˆ à¤”à¤° à¤¸à¥à¤Ÿà¥‰à¤• à¤¬à¤¢à¤¼à¤¾');
  };

  // Khata ledger
  const ledger = useMemo(() => {
    const map = {};
    store.bills.forEach(b => {
      const key = b.phone || b.name;
      if (!key) return;
      const cur = map[key] || { key, name: b.name, phone: b.phone, due: 0, bills: [] };
      const bDue = Math.max(0, (+b.total || 0) - (+b.paid || 0));
      cur.due += bDue;
      if (b.name) cur.name = b.name;
      if (b.phone) cur.phone = b.phone;
      if (bDue > 0.005) cur.bills.push({ ...b, due: bDue });
      map[key] = cur;
    });
    store.pays.forEach(p => {
      if (map[p.key]) map[p.key].due = Math.max(0, map[p.key].due - (+p.amount || 0));
    });
    return Object.values(map).sort((a, b) => b.due - a.due);
  }, [store.bills, store.pays]);

  const handleSettleParty = (party) => {
    if (!can('collect')) return showToast('à¤‰à¤§à¤¾à¤°à¥€ à¤µà¤¸à¥‚à¤²à¥€ à¤•à¥€ à¤…à¤¨à¥à¤®à¤¤à¤¿ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆ');
    const amt = party.due;
    if (!(amt > 0)) return;
    const billIds = party.bills.map(b => b.id);
    const payObj = { id: `pay-${Date.now()}`, key: party.key, amount: amt, date: Date.now() };
    setStore(prev => ({
      ...prev,
      bills: prev.bills.map(b => billIds.includes(b.id) ? { ...b, paid: b.total } : b),
      pays: [payObj, ...prev.pays]
    }));
    if (token) {
      fetch(`${API_BASE}/api/khata/settle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ ...payObj, billIds })
      }).catch(() => {});
    }
    setSelectedKhata(null);
    showToast(`${party.name || party.key} à¤•à¥€ à¤‰à¤§à¤¾à¤°à¥€ à¤šà¥à¤•à¤¤à¤¾ à¤¹à¥à¤ˆ`);
  };

  const handleDownloadReportPdf = async () => {
    if (!reportRef.current || !window.html2canvas || !window.jspdf?.jsPDF) {
      return window.print();
    }
    try {
      const canvas = await window.html2canvas(reportRef.current, { scale: 2, backgroundColor: '#ffffff' });
      const imgData = canvas.toDataURL('image/png');
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const w = pdf.internal.pageSize.getWidth() - 16;
      const h = (canvas.height * w) / canvas.width;
      pdf.addImage(imgData, 'PNG', 8, 8, w, Math.min(h, pdf.internal.pageSize.getHeight() - 16));
      pdf.save('meri-dukaan-report.pdf');
      showToast('PDF à¤¡à¤¾à¤‰à¤¨à¤²à¥‹à¤¡ à¤¹à¥‹ à¤—à¤ˆ!');
    } catch {
      window.print();
    }
  };

  if (!token || !session) {
    return (
      <div id="app-shell" className="p-4 justify-center">
        <div className="card-3d">
          <div className="text-center mb-4">
            <div className="w-12 h-12 rounded-2xl mx-auto mb-2 flex items-center justify-center btn-pri text-lg font-extrabold">MD</div>
            <h1 className="text-xl font-extrabold m-0">à¤®à¥‡à¤°à¥€ à¤¦à¥à¤•à¤¾à¤¨</h1>
            <p className="text-xs opacity-70 mt-1">Smart POS, Khata &amp; Staff Portal</p>
          </div>

          <div className="grid grid-cols-3 gap-1.5 mb-4">
            <button type="button" onClick={() => { setAuthTab('login'); setAuthError(''); }} className={`chip justify-center ${authTab === 'login' ? 'on' : ''}`}>à¤²à¥‰à¤—à¤¿à¤¨</button>
            <button type="button" onClick={() => { setAuthTab('register'); setAuthError(''); }} className={`chip justify-center ${authTab === 'register' ? 'on' : ''}`}>à¤°à¤œà¤¿à¤¸à¥à¤Ÿà¤°</button>
            <button type="button" onClick={() => { setAuthTab('staff-invite'); setAuthError(''); }} className={`chip justify-center ${authTab === 'staff-invite' ? 'on' : ''}`}>à¤¸à¥à¤Ÿà¤¾à¤« à¤²à¤¿à¤‚à¤•</button>
          </div>

          {authError && (
            <div className="mb-3 p-2.5 rounded-xl text-xs font-bold bg-rose-500/15 text-rose-500 border border-rose-500/30">
              {authError}
            </div>
          )}

          {authTab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setRole('owner')} className={`btn-3d text-xs py-2 ${role === 'owner' ? 'btn-pri' : ''}`}>à¤®à¤¾à¤²à¤¿à¤• (Owner)</button>
                <button type="button" onClick={() => setRole('staff')} className={`btn-3d text-xs py-2 ${role === 'staff' ? 'btn-pri' : ''}`}>à¤¸à¥à¤Ÿà¤¾à¤« (Staff)</button>
              </div>
              <div>
                <label className="fld-lbl">à¤®à¥‹à¤¬à¤¾à¤‡à¤² à¤¨à¤‚à¤¬à¤° (10 à¤…à¤‚à¤•)</label>
                <input type="tel" maxLength={10} className="inp-3d" placeholder="98XXXXXXXX" value={phone} onChange={e => setPhone(e.target.value)} />
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setLoginMethod('password')} className={`chip flex-1 justify-center ${loginMethod === 'password' ? 'on' : ''}`}>à¤ªà¤¾à¤¸à¤µà¤°à¥à¤¡</button>
                <button type="button" onClick={() => setLoginMethod('otp')} className={`chip flex-1 justify-center ${loginMethod === 'otp' ? 'on' : ''}`}>OTP</button>
              </div>
              {loginMethod === 'password' ? (
                <div>
                  <label className="fld-lbl">à¤ªà¤¾à¤¸à¤µà¤°à¥à¤¡</label>
                  <input type="password" className="inp-3d" placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢" value={password} onChange={e => setPassword(e.target.value)} />
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input type="text" maxLength={6} className="inp-3d flex-1" placeholder="6-à¤…à¤‚à¤•à¥‹à¤‚ à¤•à¤¾ OTP" value={otp} onChange={e => setOtp(e.target.value)} />
                    <button type="button" onClick={handleSendOtp} className="btn-3d text-xs px-3" style={{ color: 'var(--pri)', borderColor: 'var(--pri)' }}>OTP à¤­à¥‡à¤œà¥‡à¤‚</button>
                  </div>
                  {sentOtpHint && <div className="text-[11px] font-bold text-emerald-600">Demo OTP: {sentOtpHint}</div>}
                </div>
              )}
              <button type="submit" disabled={authLoading} className="btn-3d btn-pri w-full py-3 text-sm">
                {authLoading ? 'à¤ªà¥à¤°à¤¤à¥€à¤•à¥à¤·à¤¾ à¤•à¤°à¥‡à¤‚...' : 'à¤²à¥‰à¤—à¤¿à¤¨ à¤•à¤°à¥‡à¤‚'}
              </button>
            </form>
          )}

          {authTab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3">
              <div>
                <label className="fld-lbl">à¤¦à¥à¤•à¤¾à¤¨ à¤•à¤¾ à¤¨à¤¾à¤® *</label>
                <input className="inp-3d" placeholder="à¤œà¥ˆà¤¸à¥‡: à¤²à¤•à¥à¤·à¥à¤®à¥€ à¤•à¤¿à¤°à¤¾à¤¨à¤¾ à¤¸à¥à¤Ÿà¥‹à¤°" value={shopName} onChange={e => setShopName(e.target.value)} />
              </div>
              <div>
                <label className="fld-lbl">à¤®à¤¾à¤²à¤¿à¤• à¤•à¤¾ à¤®à¥‹à¤¬à¤¾à¤‡à¤² à¤¨à¤‚à¤¬à¤° *</label>
                <input type="tel" maxLength={10} className="inp-3d" placeholder="98XXXXXXXX" value={phone} onChange={e => setPhone(e.target.value)} />
              </div>
              <div>
                <label className="fld-lbl">UPI ID (à¤µà¥ˆà¤•à¤²à¥à¤ªà¤¿à¤•)</label>
                <input className="inp-3d" placeholder="shopname@upi" value={upiId} onChange={e => setUpiId(e.target.value)} />
              </div>
              <div>
                <label className="fld-lbl">à¤ªà¤¾à¤¸à¤µà¤°à¥à¤¡ (à¤•à¤® à¤¸à¥‡ à¤•à¤® 4 à¤…à¤•à¥à¤·à¤°) *</label>
                <input type="password" className="inp-3d" placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢" value={password} onChange={e => setPassword(e.target.value)} />
              </div>
              <div>
                <label className="fld-lbl">à¤ªà¤¾à¤¸à¤µà¤°à¥à¤¡ à¤¦à¥‹à¤¬à¤¾à¤°à¤¾ à¤²à¤¿à¤–à¥‡à¤‚ *</label>
                <input type="password" className="inp-3d" placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
              </div>
              <button type="submit" disabled={authLoading} className="btn-3d btn-pri w-full py-3 text-sm">
                {authLoading ? 'à¤°à¤œà¤¿à¤¸à¥à¤Ÿà¤° à¤¹à¥‹ à¤°à¤¹à¤¾ à¤¹à¥ˆ...' : 'à¤¦à¥à¤•à¤¾à¤¨ à¤°à¤œà¤¿à¤¸à¥à¤Ÿà¤° à¤•à¤°à¥‡à¤‚'}
              </button>
            </form>
          )}

          {authTab === 'staff-invite' && (
            <form onSubmit={handleStaffInviteRegister} className="space-y-3">
              <div>
                <label className="fld-lbl">à¤‡à¤¨à¤µà¤¾à¤‡à¤Ÿ à¤•à¥‹à¤¡ *</label>
                <input className="inp-3d" placeholder="INV-..." value={inviteCode} onChange={e => setInviteCode(e.target.value)} />
              </div>
              <div>
                <label className="fld-lbl">à¤…à¤ªà¤¨à¤¾ à¤¨à¤¯à¤¾ à¤ªà¤¾à¤¸à¤µà¤°à¥à¤¡ (à¤•à¤® à¤¸à¥‡ à¤•à¤® 4 à¤…à¤•à¥à¤·à¤°) *</label>
                <input type="password" className="inp-3d" placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢" value={staffNewPass} onChange={e => setStaffNewPass(e.target.value)} />
              </div>
              <button type="submit" disabled={authLoading} className="btn-3d btn-pri w-full py-3 text-sm">
                {authLoading ? 'à¤•à¤¨à¥‡à¤•à¥à¤Ÿ à¤¹à¥‹ à¤°à¤¹à¤¾ à¤¹à¥ˆ...' : 'à¤¸à¥à¤Ÿà¤¾à¤« à¤…à¤•à¤¾à¤‰à¤‚à¤Ÿ à¤à¤•à¥à¤Ÿà¤¿à¤µ à¤•à¤°à¥‡à¤‚'}
              </button>
            </form>
          )}
        </div>
        {toastMsg && <div id="toast">{toastMsg}</div>}
      </div>
    );
  }

  const dayStart = new Date().setHours(0, 0, 0, 0);
  const todayBills = store.bills.filter(b => b.date >= dayStart);
  const todayRets = store.returns.filter(r => r.date >= dayStart);
  const cashIn = todayBills.filter(b => b.mode === 'à¤¨à¤•à¤¦').reduce((a, b) => a + b.paid, 0);
  const upiIn = todayBills.filter(b => b.mode === 'UPI').reduce((a, b) => a + b.paid, 0);
  const udharOut = todayBills.reduce((a, b) => a + Math.max(0, b.total - b.paid), 0);
  const refundToday = todayRets.reduce((a, r) => a + (r.netDiff < 0 ? Math.abs(r.netDiff) : 0), 0);
  const netCashDrawer = cashIn - refundToday;

  const filteredSearchItems = searchQ.trim()
    ? store.items.filter(it => it.name.toLowerCase().includes(searchQ.toLowerCase()) || (it.barcode || '').includes(searchQ.trim())).slice(0, 6)
    : [];

  const filteredStock = store.items.filter(it => {
    const st = it.variants?.length ? it.variants.reduce((a, v) => a + (+v.stock || 0), 0) : (+it.stock || 0);
    if (stockFilter === 'low' && !(st > 0 && st <= (it.low || 5))) return false;
    if (stockFilter === 'out' && st > 0) return false;
    if (!stockQ.trim()) return true;
    return it.name.toLowerCase().includes(stockQ.toLowerCase()) || (it.barcode || '').includes(stockQ.trim());
  });

  const inviteShareUrl = generatedInviteCode ? `${window.location.origin}?invite=${encodeURIComponent(generatedInviteCode)}` : '';
  const billQrUrl = activeBillModal && activeUser.upiId ? buildQrDataUrl(activeUser.upiId, activeUser.shopName, activeBillModal.total, `Bill #${activeBillModal.no}`) : '';
  const khataQrUrl = selectedKhata && activeUser.upiId && selectedKhata.due > 0 ? buildQrDataUrl(activeUser.upiId, activeUser.shopName, selectedKhata.due, `Khata ${selectedKhata.name || selectedKhata.phone}`) : '';

  return (
    <div id="app-shell">
      <header id="hd">
        <div className="min-w-0">
          <div className="font-extrabold text-base truncate">{activeUser.shopName || 'à¤®à¥‡à¤°à¥€ à¤¦à¥à¤•à¤¾à¤¨'}</div>
          <div className="text-[11px] opacity-90 truncate">12:00 AM Auto-Logout Â· {activeUser.userName}</div>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" className="hd-btn" onClick={() => syncFromServer(false)}>âŸ³</button>
          <button type="button" className="hd-btn" onClick={() => setLang(l => l === 'hi' ? 'en' : 'hi')}>{lang === 'hi' ? 'EN' : 'à¤¹à¤¿à¤‚'}</button>
          <button type="button" className="hd-btn" onClick={() => setDark(d => !d)}>{dark ? 'â˜€ï¸' : 'ðŸŒ™'}</button>
          <button type="button" className="hd-btn" onClick={() => {
            const idx = PALS.findIndex(x => x[0] === palName);
            setPalName(PALS[(idx + 1) % PALS.length][0]);
          }}>ðŸŽ¨</button>
          <button type="button" className="hd-btn" onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <main id="main">
        {tab === 'bill' && (
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="grid grid-cols-2 gap-2 flex-1">
                <button type="button" onClick={() => setBillMode('sale')} className={`btn-3d py-2.5 text-xs ${billMode === 'sale' ? 'btn-pri' : ''}`}>à¤¨à¤¯à¤¾ à¤¬à¤¿à¤²</button>
                <button type="button" onClick={() => setBillMode('return')} className={`btn-3d py-2.5 text-xs ${billMode === 'return' ? 'btn-pri' : ''}`}>à¤°à¤¿à¤Ÿà¤°à¥à¤¨ / à¤à¤•à¥à¤¸à¤šà¥‡à¤‚à¤œ</button>
              </div>
              {heldBills.length > 0 && (
                <button type="button" onClick={() => {
                  const h = heldBills[0];
                  setCart(h.lines);
                  setCust(h.cust);
                  setHeldBills(prev => prev.slice(1));
                  showToast('à¤¹à¥‹à¤²à¥à¤¡ à¤¬à¤¿à¤² à¤µà¤¾à¤ªà¤¸ à¤–à¥‹à¤²à¤¾ à¤—à¤¯à¤¾');
                }} className="btn-3d py-2.5 px-3 text-xs" style={{ color: 'var(--pri)', borderColor: 'var(--pri)' }}>
                  à¤¹à¥‹à¤²à¥à¤¡ ({heldBills.length})
                </button>
              )}
            </div>

            {billMode === 'sale' ? (
              <>
                <div className="card-3d">
                  <div className="flex gap-2">
                    <input className="inp-3d flex-1" placeholder="à¤†à¤‡à¤Ÿà¤® à¤•à¤¾ à¤¨à¤¾à¤® à¤¯à¤¾ à¤¬à¤¾à¤°à¤•à¥‹à¤¡ à¤–à¥‹à¤œà¥‡à¤‚..." value={searchQ} onChange={e => setSearchQ(e.target.value)} />
                    <button type="button" onClick={() => { setScannerTarget('bill'); setManualBarcode(''); setScannerOpen(true); }} className="btn-3d btn-pri px-3 text-xs">à¤¸à¥à¤•à¥ˆà¤¨</button>
                  </div>

                  {filteredSearchItems.length > 0 && (
                    <div className="mt-2 divide-y divide-slate-500/15">
                      {filteredSearchItems.map(it => (
                        <button key={it.id} type="button" onClick={() => it.variants?.length ? setVariantItem(it) : addToCart(it)} className="w-full py-2 flex items-center justify-between text-left">
                          <span className="font-bold text-xs">{it.name}</span>
                          <span className="font-extrabold text-xs" style={{ color: 'var(--pri)' }}>{inr(it.variants?.[0]?.price ?? it.price)}{it.variants?.length ? '+' : ''}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="mt-3 pt-2.5 border-t border-slate-500/15">
                    <div className="text-[11px] font-bold mb-2" style={{ color: 'var(--pri)' }}>à¤¤à¥‡à¤œà¤¼ à¤¬à¤¿à¤²à¤¿à¤‚à¤— (à¤à¤• à¤Ÿà¥ˆà¤ª à¤®à¥‡à¤‚ à¤œà¥‹à¤¡à¤¼à¥‡à¤‚)</div>
                    <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                      {store.items.slice(0, 7).map(it => (
                        <button key={it.id} type="button" onClick={() => it.variants?.length ? setVariantItem(it) : addToCart(it)} className="quick-pill">
                          <div className="text-xs font-extrabold truncate max-w-[116px]">{it.name}</div>
                          <div className="flex items-center justify-between mt-1">
                            <span className="text-xs font-extrabold" style={{ color: 'var(--pri)' }}>{inr(it.variants?.[0]?.price ?? it.price)}{it.variants?.length ? '+' : ''}</span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: 'var(--pri-soft)', color: 'var(--pri)' }}>
                              {it.variants?.length ? `${it.variants.length} pack` : `stk:${it.stock}`}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <details className="mt-3 pt-2 border-t border-slate-500/15">
                    <summary className="text-xs font-bold cursor-pointer" style={{ color: 'var(--pri)' }}>+ à¤²à¤¿à¤¸à¥à¤Ÿ à¤®à¥‡à¤‚ à¤¨à¤¹à¥€à¤‚ à¤¹à¥ˆ? à¤¨à¤¯à¤¾ à¤†à¤‡à¤Ÿà¤® à¤¤à¥à¤°à¤‚à¤¤ à¤œà¥‹à¤¡à¤¼à¥‡à¤‚</summary>
                    <form onSubmit={handleQuickAddItem} className="space-y-2 mt-2.5">
                      <input className="inp-3d" placeholder="à¤†à¤‡à¤Ÿà¤® à¤•à¤¾ à¤¨à¤¾à¤® *" value={quickAddForm.name} onChange={e => setQuickAddForm({ ...quickAddForm, name: e.target.value })} />
                      <div className="flex gap-2">
                        <input className="inp-3d flex-1" placeholder="à¤¬à¤¾à¤°à¤•à¥‹à¤¡ (à¤µà¥ˆà¤•à¤²à¥à¤ªà¤¿à¤•)" value={quickAddForm.barcode} onChange={e => setQuickAddForm({ ...quickAddForm, barcode: e.target.value })} />
                        <button type="button" onClick={() => { setScannerTarget('quick'); setManualBarcode(''); setScannerOpen(true); }} className="btn-3d text-xs px-3">à¤¸à¥à¤•à¥ˆà¤¨</button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input type="number" className="inp-3d" placeholder="à¤•à¥€à¤®à¤¤ â‚¹ *" value={quickAddForm.price} onChange={e => setQuickAddForm({ ...quickAddForm, price: e.target.value })} />
                        <input type="number" className="inp-3d" placeholder="à¤®à¤¾à¤¤à¥à¤°à¤¾" value={quickAddForm.qty} onChange={e => setQuickAddForm({ ...quickAddForm, qty: e.target.value })} />
                      </div>
                      {can('editStock') && (
                        <label className="flex items-center gap-2 text-xs font-semibold">
                          <input type="checkbox" checked={quickAddForm.saveStock} onChange={e => setQuickAddForm({ ...quickAddForm, saveStock: e.target.checked })} />
                          <span>à¤¸à¥à¤Ÿà¥‰à¤• à¤²à¤¿à¤¸à¥à¤Ÿ à¤®à¥‡à¤‚ à¤­à¥€ à¤¸à¥‡à¤µ à¤•à¤°à¥‡à¤‚</span>
                        </label>
                      )}
                      <button type="submit" className="btn-3d btn-pri w-full py-2 text-xs">à¤¬à¤¿à¤² à¤®à¥‡à¤‚ à¤œà¥‹à¤¡à¤¼à¥‡à¤‚</button>
                    </form>
                  </details>
                </div>

                <div className="card-3d">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-extrabold text-sm m-0">à¤¬à¤¿à¤² à¤•à¥‡ à¤†à¤‡à¤Ÿà¤® ({cart.length})</h3>
                    {cart.length > 0 && (
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => {
                          setHeldBills(prev => [{ id: uid(), lines: cart, cust, time: Date.now() }, ...prev]);
                          setCart([]);
                          showToast('à¤¬à¤¿à¤² à¤¹à¥‹à¤²à¥à¤¡ à¤ªà¤° à¤°à¤–à¤¾ à¤—à¤¯à¤¾');
                        }} className="btn-3d !py-1 !px-2.5 text-xs">à¤¹à¥‹à¤²à¥à¤¡</button>
                        <button type="button" onClick={() => setCart([])} className="btn-3d btn-danger !py-1 !px-2.5 text-xs">à¤¸à¤¾à¤«à¤¼ à¤•à¤°à¥‡à¤‚</button>
                      </div>
                    )}
                  </div>

                  {cart.length ? cart.map((l, idx) => (
                    <div key={l.key} className="flex items-center justify-between py-2 border-t border-slate-500/15 gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-xs truncate">{l.name} {l.varLabel && `(${l.varLabel})`}</div>
                        <div className="text-[11px] opacity-70">{inr(l.price)} Ã— {l.qty} = <b>{inr(l.qty * l.price)}</b></div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => setCart(p => p.map((x, i) => i === idx ? { ...x, qty: Math.max(1, x.qty - 1) } : x))} className="btn-3d !w-7 !h-7 !p-0">âˆ’</button>
                        <span className="w-6 text-center text-xs font-extrabold">{l.qty}</span>
                        <button type="button" onClick={() => setCart(p => p.map((x, i) => i === idx ? { ...x, qty: x.qty + 1 } : x))} className="btn-3d !w-7 !h-7 !p-0">+</button>
                        <button type="button" onClick={() => setCart(p => p.filter((_, i) => i !== idx))} className="btn-3d btn-danger !w-7 !h-7 !p-0">âœ•</button>
                      </div>
                    </div>
                  )) : <div className="text-xs opacity-65 py-5 text-center">à¤Šà¤ªà¤° à¤¸à¥‡ à¤†à¤‡à¤Ÿà¤® à¤Ÿà¥ˆà¤ª à¤•à¤°à¥‡à¤‚, à¤–à¥‹à¤œà¥‡à¤‚ à¤¯à¤¾ à¤¸à¥à¤•à¥ˆà¤¨ à¤•à¤°à¥‡à¤‚</div>}

                  {cart.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-500/15 space-y-2 text-xs">
                      <div className="flex justify-between"><span className="opacity-70">à¤‰à¤ª-à¤•à¥à¤²</span><span className="font-bold">{inr(totals.sub)}</span></div>
                      {can('disc') && (
                        <div className="flex justify-between items-center">
                          <span className="opacity-70">à¤¡à¤¿à¤¸à¥à¤•à¤¾à¤‰à¤‚à¤Ÿ</span>
                          <div className="flex gap-1.5">
                            <select className="sel-theme !py-1 !px-2 !w-14 text-xs" value={disc.t} onChange={e => setDisc({ ...disc, t: e.target.value })}>
                              <option value="â‚¹">â‚¹</option>
                              <option value="%">%</option>
                            </select>
                            <input type="number" className="inp-3d !w-20 !py-1 !px-2 text-xs" placeholder="0" value={disc.v || ''} onChange={e => setDisc({ ...disc, v: +e.target.value })} />
                          </div>
                        </div>
                      )}
                      <div className="flex justify-between items-baseline pt-2 border-t border-slate-500/15">
                        <span className="font-extrabold text-sm">à¤•à¥à¤² à¤¦à¥‡à¤¯</span>
                        <span className="font-extrabold text-lg" style={{ color: 'var(--pri)' }}>{inr(totals.total)}</span>
                      </div>
                    </div>
                  )}
                </div>

                {cart.length > 0 && (
                  <div className="card-3d space-y-2.5">
                    <h3 className="font-extrabold text-sm m-0">à¤—à¥à¤°à¤¾à¤¹à¤• à¤”à¤° à¤­à¥à¤—à¤¤à¤¾à¤¨</h3>
                    <input className="inp-3d" placeholder="à¤—à¥à¤°à¤¾à¤¹à¤• à¤•à¤¾ à¤¨à¤¾à¤®" value={cust.n} onChange={e => setCust({ ...cust, n: e.target.value })} />
                    <div className="flex gap-2">
                      <input type="tel" maxLength={10} className="inp-3d flex-1" placeholder="à¤®à¥‹à¤¬à¤¾à¤‡à¤² à¤¨à¤‚à¤¬à¤° (WhatsApp / à¤•à¥‰à¤²)" value={cust.p} onChange={e => setCust({ ...cust, p: e.target.value })} />
                      {cust.p.trim() && (
                        <a href={`tel:${normPhone(cust.p)}`} className="btn-3d btn-call !px-3 text-xs">à¤•à¥‰à¤²</a>
                      )}
                    </div>
                    <div className="flex gap-1.5">
                      {[['paid', 'à¤ªà¥‚à¤°à¤¾ à¤ªà¥‡à¤¡'], ['udhar', 'à¤‰à¤§à¤¾à¤°'], ['part', 'à¤†à¤§à¤¾ à¤ªà¥‡à¤¡']].filter(([k]) => k === 'paid' || can('addUdhar')).map(([k, lbl]) => (
                        <button key={k} type="button" onClick={() => setPayType(k)} className={`chip flex-1 justify-center ${payType === k ? 'on' : ''}`}>{lbl}</button>
                      ))}
                    </div>
                    {payType === 'part' && (
                      <input type="number" className="inp-3d" placeholder="à¤…à¤­à¥€ à¤•à¤¿à¤¤à¤¨à¥‡ à¤ªà¥ˆà¤¸à¥‡ à¤®à¤¿à¤²à¥‡ â‚¹" value={partAmt} onChange={e => setPartAmt(e.target.value)} />
                    )}
                    {payType !== 'udhar' && (
                      <div className="flex gap-2">
                        {['à¤¨à¤•à¤¦', 'UPI'].map(m => (
                          <button key={m} type="button" onClick={() => setPayMode(m)} className={`chip flex-1 justify-center ${payMode === m ? 'on' : ''}`}>{m}</button>
                        ))}
                      </div>
                    )}
                    {payType === 'paid' && payMode === 'à¤¨à¤•à¤¦' && (
                      <div className="pt-2 border-t border-slate-500/15">
                        <label className="fld-lbl">à¤›à¥à¤Ÿà¥à¤Ÿà¥‡ à¤•à¥ˆà¤²à¤•à¥à¤²à¥‡à¤Ÿà¤° (à¤—à¥à¤°à¤¾à¤¹à¤• à¤¨à¥‡ à¤¦à¤¿à¤ â‚¹)</label>
                        <div className="flex gap-1.5">
                          <input type="number" className="inp-3d !w-24 !py-1.5 text-xs" placeholder="â‚¹" value={tendered} onChange={e => setTendered(e.target.value)} />
                          {[100, 200, 500].map(n => (
                            <button key={n} type="button" onClick={() => setTendered(String(n))} className="chip !py-1.5 !px-2.5">â‚¹{n}</button>
                          ))}
                        </div>
                        {(+tendered || 0) > 0 && (
                          <div className="mt-2 text-xs font-extrabold" style={{ color: 'var(--pri)' }}>
                            à¤µà¤¾à¤ªà¤¸ à¤²à¥Œà¤Ÿà¤¾à¤à¤: {inr(Math.max(0, (+tendered || 0) - totals.total))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="card-3d space-y-3">
                <h3 className="font-extrabold text-sm m-0">à¤°à¤¿à¤Ÿà¤°à¥à¤¨ à¤”à¤° à¤à¤•à¥à¤¸à¤šà¥‡à¤‚à¤œ (à¤…à¤²à¤— à¤•à¥à¤°à¥‡à¤¡à¤¿à¤Ÿ à¤¸à¥à¤²à¤¿à¤ª)</h3>
                <p className="text-[11px] opacity-70 m-0">à¤ªà¥à¤°à¤¾à¤¨à¤¾ à¤¬à¤¿à¤² à¤¨à¤‚à¤¬à¤° à¤¡à¤¾à¤²à¥‡à¤‚ â€” à¤®à¥‚à¤² à¤¬à¤¿à¤² à¤¸à¥à¤°à¤•à¥à¤·à¤¿à¤¤ à¤°à¤¹à¥‡à¤—à¤¾ à¤”à¤° à¤…à¤²à¤— à¤°à¤¿à¤Ÿà¤°à¥à¤¨/à¤à¤•à¥à¤¸à¤šà¥‡à¤‚à¤œ à¤¸à¥à¤²à¤¿à¤ª à¤¬à¤¨à¥‡à¤—à¥€à¥¤</p>
                <div className="flex gap-2">
                  <input type="number" className="inp-3d flex-1" placeholder="à¤¬à¤¿à¤² à¤¨à¤‚à¤¬à¤° (à¤œà¥ˆà¤¸à¥‡: 1)" value={retBillNoInput} onChange={e => setRetBillNoInput(e.target.value)} />
                  <button type="button" onClick={handleFindReturnBill} className="btn-3d btn-pri px-4 text-xs">à¤–à¥‹à¤œà¥‡à¤‚</button>
                </div>

                {retSourceBill && (
                  <div className="pt-2 border-t border-slate-500/15 space-y-3">
                    <div className="flex justify-between text-xs font-bold">
                      <span>à¤®à¥‚à¤² à¤¬à¤¿à¤² #{retSourceBill.no} ({retSourceBill.name || 'à¤—à¥à¤°à¤¾à¤¹à¤•'})</span>
                      <span style={{ color: 'var(--pri)' }}>{inr(retSourceBill.total)}</span>
                    </div>

                    {retSourceBill.lines.map((l, idx) => (
                      <div key={idx} className="flex items-center justify-between py-1.5 border-t border-slate-500/10 text-xs">
                        <div>
                          <div className="font-bold">{l.name} {l.varLabel && `(${l.varLabel})`} ({inr(l.price)})</div>
                          <div className="text-[11px] opacity-65">à¤¬à¤¿à¤•à¤¾: {l.qty}</div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button type="button" onClick={() => setRetQtys(p => ({ ...p, [idx]: Math.max(0, (+p[idx] || 0) - 1) }))} className="btn-3d !w-7 !h-7 !p-0">âˆ’</button>
                          <span className="w-5 text-center font-extrabold">{+retQtys[idx] || 0}</span>
                          <button type="button" onClick={() => setRetQtys(p => ({ ...p, [idx]: Math.min(l.qty, (+p[idx] || 0) + 1) }))} className="btn-3d !w-7 !h-7 !p-0">+</button>
                        </div>
                      </div>
                    ))}

                    <div>
                      <label className="fld-lbl">à¤µà¤¾à¤ªà¤¸à¥€ à¤•à¤¾ à¤•à¤¾à¤°à¤£</label>
                      <select className="sel-theme" value={retReason} onChange={e => setRetReason(e.target.value)}>
                        <option value="à¤¸à¤¾à¤‡à¤œ / à¤ªà¥ˆà¤• à¤¬à¤¦à¤²à¤¨à¤¾">à¤¸à¤¾à¤‡à¤œ / à¤ªà¥ˆà¤• à¤¬à¤¦à¤²à¤¨à¤¾</option>
                        <option value="à¤ªà¤¸à¤‚à¤¦ à¤¨à¤¹à¥€à¤‚ à¤†à¤¯à¤¾">à¤ªà¤¸à¤‚à¤¦ à¤¨à¤¹à¥€à¤‚ à¤†à¤¯à¤¾</option>
                        <option value="à¤¡à¥ˆà¤®à¥‡à¤œ / à¤à¤•à¥à¤¸à¤ªà¤¾à¤¯à¤°à¥€">à¤¡à¥ˆà¤®à¥‡à¤œ / à¤à¤•à¥à¤¸à¤ªà¤¾à¤¯à¤°à¥€</option>
                        <option value="à¤…à¤¨à¥à¤¯ à¤•à¤¾à¤°à¤£">à¤…à¤¨à¥à¤¯ à¤•à¤¾à¤°à¤£</option>
                      </select>
                    </div>

                    <div>
                      <label className="fld-lbl">à¤à¤•à¥à¤¸à¤šà¥‡à¤‚à¤œ à¤®à¥‡à¤‚ à¤¨à¤¯à¤¾ à¤†à¤‡à¤Ÿà¤® (à¤µà¥ˆà¤•à¤²à¥à¤ªà¤¿à¤•)</label>
                      <div className="flex gap-2">
                        <select className="sel-theme flex-1" value={retExItemId} onChange={e => setRetExItemId(e.target.value)}>
                          {store.items.map(it => <option key={it.id} value={it.id}>{it.name} â€” {inr(it.variants?.[0]?.price ?? it.price)}</option>)}
                        </select>
                        <button type="button" onClick={() => {
                          const it = store.items.find(x => x.id === (retExItemId || store.items[0]?.id));
                          if (it) {
                            const vr = it.variants?.[0] || null;
                            setRetExCart(p => [...p, { id: it.id, varId: vr ? vr.id : null, name: it.name, varLabel: vr ? vr.label : '', qty: 1, price: vr ? vr.price : it.price, cost: vr ? (vr.cost || 0) : (it.cost || 0) }]);
                          }
                        }} className="btn-3d btn-pri !px-3 text-xs">+</button>
                      </div>
                      {retExCart.map((ex, i) => (
                        <div key={i} className="flex justify-between text-xs mt-1.5 px-2 py-1 rounded border border-slate-500/15">
                          <span>{ex.name} Ã— {ex.qty}</span>
                          <span>{inr(ex.qty * ex.price)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-slate-500/15 text-xs space-y-1">
                      <div className="flex justify-between"><span>à¤°à¤¿à¤Ÿà¤°à¥à¤¨ à¤•à¥à¤°à¥‡à¤¡à¤¿à¤Ÿ</span><span className="font-bold text-emerald-600">{inr(retSummary.retCredit)}</span></div>
                      <div className="flex justify-between"><span>à¤à¤•à¥à¤¸à¤šà¥‡à¤‚à¤œ à¤°à¤¾à¤¶à¤¿</span><span className="font-bold">{inr(retSummary.exTotal)}</span></div>
                      <div className="flex justify-between text-sm font-extrabold pt-1">
                        <span>{retSummary.netDiff < 0 ? 'à¤—à¥à¤°à¤¾à¤¹à¤• à¤•à¥‹ à¤µà¤¾à¤ªà¤¸ à¤¦à¥‡à¤‚ (Refund)' : (retSummary.netDiff > 0 ? 'à¤—à¥à¤°à¤¾à¤¹à¤• à¤¸à¥‡ à¤…à¤¤à¤¿à¤°à¤¿à¤•à¥à¤¤ à¤²à¥‡à¤‚' : 'à¤¹à¤¿à¤¸à¤¾à¤¬ à¤¬à¤°à¤¾à¤¬à¤°')}</span>
                        <span>{inr(Math.abs(retSummary.netDiff))}</span>
                      </div>
                    </div>

                    <button type="button" onClick={handleIssueReturnSlip} className="btn-3d btn-pri w-full py-2.5 text-xs">à¤°à¤¿à¤Ÿà¤°à¥à¤¨ / à¤à¤•à¥à¤¸à¤šà¥‡à¤‚à¤œ à¤¸à¥à¤²à¤¿à¤ª à¤¬à¤¨à¤¾à¤à¤</button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'stock' && (
          <div>
            <div className="card-3d space-y-2.5">
              <div className="flex gap-2">
                <input className="inp-3d flex-1" placeholder="à¤¨à¤¾à¤® à¤¯à¤¾ à¤¬à¤¾à¤°à¤•à¥‹à¤¡ à¤¸à¥‡ à¤¸à¥à¤Ÿà¥‰à¤• à¤–à¥‹à¤œà¥‡à¤‚..." value={stockQ} onChange={e => setStockQ(e.target.value)} />
                <button type="button" onClick={() => { setScannerTarget('stock'); setManualBarcode(''); setScannerOpen(true); }} className="btn-3d text-xs px-3">à¤¸à¥à¤•à¥ˆà¤¨</button>
              </div>
              <div className="flex gap-1.5">
                {[['all', 'à¤¸à¤­à¥€'], ['low', 'à¤•à¤® à¤¸à¥à¤Ÿà¥‰à¤•'], ['out', 'à¤¸à¥à¤Ÿà¥‰à¤• à¤–à¤¤à¥à¤®']].map(([k, lbl]) => (
                  <button key={k} type="button" onClick={() => setStockFilter(k)} className={`chip ${stockFilter === k ? 'on' : ''}`}>{lbl}</button>
                ))}
              </div>
            </div>

            {can('editStock') && (
              <form onSubmit={handleAddStockItem} className="card-3d space-y-2.5">
                <h3 className="font-extrabold text-sm m-0">à¤¨à¤¯à¤¾ à¤†à¤‡à¤Ÿà¤® à¤œà¥‹à¤¡à¤¼à¥‡à¤‚</h3>
                <input className="inp-3d" placeholder="à¤†à¤‡à¤Ÿà¤® à¤•à¤¾ à¤¨à¤¾à¤® *" value={newItemForm.name} onChange={e => setNewItemForm({ ...newItemForm, name: e.target.value })} />
                <div className="grid grid-cols-3 gap-2">
                  <input type="number" className="inp-3d" placeholder="à¤•à¥€à¤®à¤¤ â‚¹" value={newItemForm.price} onChange={e => setNewItemForm({ ...newItemForm, price: e.target.value })} />
                  <input type="number" className="inp-3d" placeholder="à¤²à¤¾à¤—à¤¤ â‚¹" value={newItemForm.cost} onChange={e => setNewItemForm({ ...newItemForm, cost: e.target.value })} />
                  <input type="number" className="inp-3d" placeholder="à¤¸à¥à¤Ÿà¥‰à¤•" value={newItemForm.stock} onChange={e => setNewItemForm({ ...newItemForm, stock: e.target.value })} />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input className="inp-3d" placeholder="à¤ªà¥ˆà¤• (à¤œà¥ˆà¤¸à¥‡ 1kg)" value={newItemForm.varLabel} onChange={e => setNewItemForm({ ...newItemForm, varLabel: e.target.value })} />
                  <input type="number" className="inp-3d" placeholder="à¤ªà¥ˆà¤• à¤°à¥‡à¤Ÿ â‚¹" value={newItemForm.varPrice} onChange={e => setNewItemForm({ ...newItemForm, varPrice: e.target.value })} />
                  <input type="number" className="inp-3d" placeholder="à¤ªà¥ˆà¤• à¤¸à¥à¤Ÿà¥‰à¤•" value={newItemForm.varStock} onChange={e => setNewItemForm({ ...newItemForm, varStock: e.target.value })} />
                </div>
                <button type="submit" className="btn-3d btn-pri w-full py-2.5 text-xs">à¤¸à¥à¤Ÿà¥‰à¤• à¤®à¥‡à¤‚ à¤¸à¥‡à¤µ à¤•à¤°à¥‡à¤‚</button>
              </form>
            )}

            <div className="card-3d divide-y divide-slate-500/15">
              {filteredStock.map(it => {
                const tot = it.variants?.length ? it.variants.reduce((a, v) => a + (+v.stock || 0), 0) : (+it.stock || 0);
                return (
                  <div key={it.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{it.name}</div>
                      <div className="text-[11px] opacity-70">Stock: {tot} {it.variants?.length ? `Â· ${it.variants.map(v => v.label).join(', ')}` : ''}</div>
                    </div>
                    <span className="font-extrabold text-sm" style={{ color: 'var(--pri)' }}>{inr(it.variants?.[0]?.price ?? it.price)}{it.variants?.length ? '+' : ''}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'buy' && (
          <div>
            <form onSubmit={handleSavePurchase} className="card-3d space-y-2.5">
              <h3 className="font-extrabold text-sm m-0">à¤¨à¤ˆ à¤–à¤°à¥€à¤¦ à¤¦à¤°à¥à¤œ à¤•à¤°à¥‡à¤‚</h3>
              <select className="sel-theme" value={buyForm.itemId || store.items[0]?.id || ''} onChange={e => setBuyForm({ ...buyForm, itemId: e.target.value })}>
                {store.items.map(it => <option key={it.id} value={it.id}>{it.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" className="inp-3d" placeholder="à¤®à¤¾à¤¤à¥à¤°à¤¾ (Qty) *" value={buyForm.qty} onChange={e => setBuyForm({ ...buyForm, qty: e.target.value })} />
                <input type="number" className="inp-3d" placeholder="à¤–à¤°à¥€à¤¦ à¤°à¥‡à¤Ÿ â‚¹" value={buyForm.cost} onChange={e => setBuyForm({ ...buyForm, cost: e.target.value })} />
              </div>
              <input className="inp-3d" placeholder="à¤à¤œà¥‡à¤‚à¤¸à¥€ / à¤¸à¤ªà¥à¤²à¤¾à¤¯à¤° à¤•à¤¾ à¤¨à¤¾à¤®" value={buyForm.sup} onChange={e => setBuyForm({ ...buyForm, sup: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <input className="inp-3d" placeholder="à¤¸à¤‚à¤ªà¤°à¥à¤• à¤µà¥à¤¯à¤•à¥à¤¤à¤¿" value={buyForm.contactName} onChange={e => setBuyForm({ ...buyForm, contactName: e.target.value })} />
                <input type="tel" maxLength={10} className="inp-3d" placeholder="à¤¸à¤‚à¤ªà¤°à¥à¤• à¤®à¥‹à¤¬à¤¾à¤‡à¤²" value={buyForm.contactPhone} onChange={e => setBuyForm({ ...buyForm, contactPhone: e.target.value })} />
              </div>
              <button type="submit" className="btn-3d btn-pri w-full py-2.5 text-xs">à¤–à¤°à¥€à¤¦ à¤¸à¥‡à¤µ à¤•à¤°à¥‡à¤‚</button>
            </form>

            <div className="card-3d divide-y divide-slate-500/15">
              <h3 className="font-extrabold text-sm mb-2">à¤–à¤°à¥€à¤¦ à¤¹à¤¿à¤¸à¥à¤Ÿà¥à¤°à¥€</h3>
              {store.buys.map(b => (
                <div key={b.id} onClick={() => setSelectedBuy(b)} className="py-2.5 flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="font-bold text-sm">{b.name}</div>
                    <div className="text-[11px] opacity-70">{fmtDate(b.date)}{b.sup ? ` Â· ${b.sup}` : ''}{b.contactName ? ` Â· ${b.contactName}` : ''}</div>
                  </div>
                  <span className="font-extrabold text-sm" style={{ color: 'var(--pri)' }}>{inr(b.qty * b.cost)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'khata' && (
          <div>
            <div className="card-3d space-y-2.5">
              <div className="text-xs opacity-70 font-bold">à¤•à¥à¤² à¤¬à¤¾à¤œà¤¼à¤¾à¤° à¤®à¥‡à¤‚ à¤‰à¤§à¤¾à¤°à¥€ à¤¬à¤¾à¤•à¥€</div>
              <div className="text-2xl font-extrabold" style={{ color: 'var(--pri)' }}>
                {inr(ledger.reduce((a, c) => a + c.due, 0))}
              </div>
              <input className="inp-3d" placeholder="à¤—à¥à¤°à¤¾à¤¹à¤• à¤•à¤¾ à¤¨à¤¾à¤® à¤¯à¤¾ à¤¨à¤‚à¤¬à¤° à¤–à¥‹à¤œà¥‡à¤‚..." value={khataQ} onChange={e => setKhataQ(e.target.value)} />
            </div>

            <div className="card-3d divide-y divide-slate-500/15">
              {ledger.filter(c => !khataQ.trim() || (c.name || '').toLowerCase().includes(khataQ.toLowerCase()) || (c.phone || '').includes(khataQ.trim())).map(c => (
                <div key={c.key} onClick={() => setSelectedKhata(c)} className="py-2.5 flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="font-bold text-sm">{c.name || c.phone}</div>
                    <div className="text-[11px] opacity-70">{c.phone}</div>
                  </div>
                  <span className={`font-extrabold text-sm ${c.due > 0.5 ? 'text-rose-500' : 'text-emerald-600'}`}>
                    {c.due > 0.5 ? inr(c.due) : 'à¤šà¥à¤•à¤¤à¤¾ âœ“'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'rep' && (
          <div>
            <div ref={reportRef} className="card-3d space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-sm m-0">à¤†à¤œ à¤•à¤¾ à¤—à¤²à¥à¤²à¤¾ à¤•à¥à¤²à¥‹à¤œà¤¿à¤‚à¤—</h3>
                <button type="button" onClick={handleDownloadReportPdf} className="btn-3d btn-pri !py-1.5 !px-3 text-xs">PDF à¤¡à¤¾à¤‰à¤¨à¤²à¥‹à¤¡</button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl border border-slate-500/15"><div className="opacity-65">à¤†à¤œ à¤¨à¤•à¤¦ à¤®à¤¿à¤²à¤¾</div><div className="font-extrabold text-sm mt-0.5">{inr(cashIn)}</div></div>
                <div className="p-2.5 rounded-xl border border-slate-500/15"><div className="opacity-65">à¤†à¤œ UPI à¤®à¤¿à¤²à¤¾</div><div className="font-extrabold text-sm mt-0.5" style={{ color: 'var(--pri)' }}>{inr(upiIn)}</div></div>
                <div className="p-2.5 rounded-xl border border-slate-500/15"><div className="opacity-65">à¤†à¤œ à¤¨à¤¯à¤¾ à¤‰à¤§à¤¾à¤°</div><div className="font-extrabold text-sm mt-0.5 text-amber-600">{inr(udharOut)}</div></div>
                <div className="p-2.5 rounded-xl border border-slate-500/15"><div className="opacity-65">à¤†à¤œ à¤°à¤¿à¤Ÿà¤°à¥à¤¨ à¤°à¤¿à¤«à¤‚à¤¡</div><div className="font-extrabold text-sm mt-0.5 text-rose-500">âˆ’ {inr(refundToday)}</div></div>
              </div>
              <div className="p-3 rounded-2xl flex justify-between items-center bg-emerald-500/10">
                <span className="text-xs font-extrabold text-emerald-700">à¤—à¤²à¥à¤²à¥‡ à¤®à¥‡à¤‚ à¤¶à¥à¤¦à¥à¤§ à¤¨à¤•à¤¦</span>
                <span className="text-base font-extrabold text-emerald-700">{inr(netCashDrawer)}</span>
              </div>
            </div>

            <div className="card-3d divide-y divide-slate-500/15">
              <h3 className="font-extrabold text-sm mb-2">à¤¬à¤¿à¤² à¤µ à¤°à¤¿à¤Ÿà¤°à¥à¤¨ à¤°à¤¸à¥€à¤¦à¥‡à¤‚</h3>
              {store.returns.map(r => (
                <div key={r.id} onClick={() => setActiveReturnModal(r)} className="py-2.5 flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="font-bold text-sm" style={{ color: 'var(--pri)' }}>{r.no} (Ref #{r.origBillNo})</div>
                    <div className="text-[11px] opacity-70">{fmtDate(r.date)} Â· {r.reason}</div>
                  </div>
                  <span className="font-extrabold text-xs text-rose-500">{r.netDiff < 0 ? `âˆ’ ${inr(Math.abs(r.netDiff))}` : inr(r.netDiff)}</span>
                </div>
              ))}
              {store.bills.map(b => (
                <div key={b.id} onClick={() => setActiveBillModal(b)} className="py-2.5 flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="font-bold text-sm">#{b.no} {b.name || 'à¤—à¥à¤°à¤¾à¤¹à¤•'}</div>
                    <div className="text-[11px] opacity-70">{fmtDate(b.date)} Â· {b.mode}</div>
                  </div>
                  <span className="font-extrabold text-sm" style={{ color: 'var(--pri)' }}>{inr(b.total)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'set' && (
          <div>
            {activeUser.role === 'owner' && (
              <form onSubmit={handleSaveShopSettings} className="card-3d space-y-2.5">
                <h3 className="font-extrabold text-sm m-0">à¤¦à¥à¤•à¤¾à¤¨ à¤”à¤° UPI à¤¸à¥‡à¤Ÿà¤¿à¤‚à¤—à¥à¤¸</h3>
                <div>
                  <label className="fld-lbl">à¤¦à¥à¤•à¤¾à¤¨ à¤•à¤¾ à¤¨à¤¾à¤®</label>
                  <input className="inp-3d" value={shopSettingsForm.shopName} onChange={e => setShopSettingsForm({ ...shopSettingsForm, shopName: e.target.value })} />
                </div>
                <div>
                  <label className="fld-lbl">UPI ID (QR à¤•à¥‹à¤¡ à¤•à¥‡ à¤²à¤¿à¤)</label>
                  <input className="inp-3d" placeholder="shopname@upi" value={shopSettingsForm.upiId} onChange={e => setShopSettingsForm({ ...shopSettingsForm, upiId: e.target.value })} />
                </div>
                <button type="submit" className="btn-3d btn-pri w-full py-2.5 text-xs">à¤¸à¥‡à¤Ÿà¤¿à¤‚à¤— à¤¸à¥‡à¤µ à¤•à¤°à¥‡à¤‚</button>
              </form>
            )}

            {activeUser.role === 'owner' && (
              <form onSubmit={handleCreateInvite} className="card-3d space-y-2.5">
                <h3 className="font-extrabold text-sm m-0">à¤¨à¤¯à¤¾ à¤¸à¥à¤Ÿà¤¾à¤« à¤‡à¤¨à¤µà¤¾à¤‡à¤Ÿ à¤²à¤¿à¤‚à¤• à¤¬à¤¨à¤¾à¤à¤</h3>
                <input className="inp-3d" placeholder="à¤¸à¥à¤Ÿà¤¾à¤« à¤•à¤¾ à¤¨à¤¾à¤® *" value={inviteForm.name} onChange={e => setInviteForm({ ...inviteForm, name: e.target.value })} />
                <input type="tel" maxLength={10} className="inp-3d" placeholder="à¤¸à¥à¤Ÿà¤¾à¤« à¤•à¤¾ 10-à¤…à¤‚à¤• à¤®à¥‹à¤¬à¤¾à¤‡à¤² *" value={inviteForm.phone} onChange={e => setInviteForm({ ...inviteForm, phone: e.target.value })} />
                <div className="perm-grid">{PERM_LIST.map(([k, lbl]) => (<label key={k} className="perm-item"><input type="checkbox" checked={!!inviteForm.perm[k]} onChange={e => setInviteForm({ ...inviteForm, perm: { ...inviteForm.perm, [k]: e.target.checked } })} /><span className="truncate">{lbl.split('/')[0]}</span></label>))}</div>
                <button type="submit" className="btn-3d btn-pri w-full py-2.5 text-xs">à¤‡à¤¨à¤µà¤¾à¤‡à¤Ÿ à¤²à¤¿à¤‚à¤• à¤¬à¤¨à¤¾à¤à¤</button>
                {inviteShareUrl && (
                  <div className="p-2.5 rounded-xl border border-slate-500/20 text-xs space-y-1.5">
                    <div className="font-bold break-all">{inviteShareUrl}</div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => { navigator.clipboard?.writeText(inviteShareUrl); showToast('à¤²à¤¿à¤‚à¤• à¤•à¥‰à¤ªà¥€ à¤¹à¥‹ à¤—à¤¯à¤¾'); }} className="btn-3d !py-1 !px-2.5 text-xs">à¤•à¥‰à¤ªà¥€</button>
                      <a href={`https://wa.me/${normPhone(inviteForm.phone) ? '91' + normPhone(inviteForm.phone) : ''}?text=${encodeURIComponent('à¤®à¥‡à¤°à¥€ à¤¦à¥à¤•à¤¾à¤¨ à¤¸à¥à¤Ÿà¤¾à¤« à¤‡à¤¨à¤µà¤¾à¤‡à¤Ÿ à¤²à¤¿à¤‚à¤•: ' + inviteShareUrl)}`} target="_blank" rel="noreferrer" className="btn-3d btn-wa !py-1 !px-2.5 text-xs">WhatsApp</a>
                    </div>
                  </div>
                )}

                {store.staff.length > 0 && (
                  <div className="pt-2 border-t border-slate-500/15 space-y-2">
                    <div className="text-xs font-extrabold">à¤°à¤œà¤¿à¤¸à¥à¤Ÿà¤°à¥à¤¡ à¤¸à¥à¤Ÿà¤¾à¤« ({store.staff.length})</div>
                    {store.staff.map(st => (
                      <div key={st.id} className="flex items-center justify-between text-xs py-1">
                        <div>
                          <div className="font-bold">{st.name}</div>
                          <div className="text-[11px] opacity-65">{st.phone}</div>
                        </div>
                        <button type="button" onClick={() => handleToggleStaffActive(st)} className={`chip !py-1 !px-2.5 ${st.active !== false ? 'on' : ''}`}>
                          {st.active !== false ? 'Active' : 'Inactive'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </form>
            )}

            <div className="card-3d space-y-2">
              <h3 className="font-extrabold text-sm m-0">à¤¬à¥ˆà¤•à¤…à¤ª à¤”à¤° à¤¡à¥‡à¤®à¥‹ à¤¡à¥‡à¤Ÿà¤¾</h3>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => {
                  const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'meri-dukaan-backup.json';
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                  showToast('à¤¬à¥ˆà¤•à¤…à¤ª à¤¡à¤¾à¤‰à¤¨à¤²à¥‹à¤¡ à¤¹à¥‹ à¤—à¤¯à¤¾');
                }} className="btn-3d text-xs py-2.5">à¤¬à¥ˆà¤•à¤…à¤ª à¤¡à¤¾à¤‰à¤¨à¤²à¥‹à¤¡</button>
                <button type="button" onClick={() => { setStore(makeSeedData()); showToast('à¤¡à¥‡à¤®à¥‹ à¤¡à¥‡à¤Ÿà¤¾ à¤²à¥‹à¤¡ à¤¹à¥‹ à¤—à¤¯à¤¾'); }} className="btn-3d text-xs py-2.5">à¤¡à¥‡à¤®à¥‹ à¤¡à¥‡à¤Ÿà¤¾ à¤­à¤°à¥‡à¤‚</button>
              </div>
            </div>
          </div>
        )}
      </main>

      {tab === 'bill' && billMode === 'sale' && cart.length > 0 && (
        <div id="checkout-bar">
          <div>
            <div className="text-[11px] opacity-70 font-bold">{cart.length} à¤†à¤‡à¤Ÿà¤®</div>
            <div className="text-lg font-extrabold" style={{ color: 'var(--pri)' }}>{inr(totals.total)}</div>
          </div>
          <button type="button" onClick={handleCreateBill} className="btn-3d btn-pri !py-3 !px-5 text-sm">à¤¬à¤¿à¤² à¤¬à¤¨à¤¾à¤à¤</button>
        </div>
      )}

      <div id="nav-wrap">
        <nav id="nav">
          {[
            ['bill', 'à¤¬à¤¿à¤²'],
            ['stock', 'à¤¸à¥à¤Ÿà¥‰à¤•'],
            ['buy', 'à¤–à¤°à¥€à¤¦'],
            ['khata', 'à¤‰à¤§à¤¾à¤°à¥€'],
            ['rep', 'à¤°à¤¿à¤ªà¥‹à¤°à¥à¤Ÿ'],
            ['set', 'à¤¸à¥‡à¤Ÿà¤¿à¤‚à¤—']
          ].map(([k, lbl]) => (
            <button key={k} type="button" onClick={() => setTab(k)} className={`nav-btn ${tab === k ? 'on' : ''}`}>
              <span>{lbl}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Barcode Scanner Modal */}
      {scannerOpen && (
        <div className="drawer-backdrop" onClick={() => setScannerOpen(false)}>
          <div className="bottom-drawer space-y-3" onClick={e => e.stopPropagation()}>
            <div className="drawer-handle" />
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base m-0">à¤¬à¤¾à¤°à¤•à¥‹à¤¡ à¤¸à¥à¤•à¥ˆà¤¨à¤°</h3>
              <button type="button" onClick={() => setScannerOpen(false)} className="btn-3d !py-1 !px-2.5 text-xs">à¤¬à¤‚à¤¦ à¤•à¤°à¥‡à¤‚</button>
            </div>
            <video ref={videoRef} playsInline muted className="w-full h-44 rounded-2xl bg-black object-cover" />
            <div className="flex gap-2">
              <input className="inp-3d flex-1" placeholder="à¤¬à¤¾à¤°à¤•à¥‹à¤¡ à¤¨à¤‚à¤¬à¤° à¤Ÿà¤¾à¤‡à¤ª à¤•à¤°à¥‡à¤‚ (à¤œà¥ˆà¤¸à¥‡ 8900000000011)" value={manualBarcode} onChange={e => setManualBarcode(e.target.value)} />
              <button type="button" onClick={() => applyScannedBarcode(manualBarcode)} className="btn-3d btn-pri px-4 text-xs">à¤–à¥‹à¤œà¥‡à¤‚</button>
            </div>
          </div>
        </div>
      )}

      {/* Variant Picker Drawer */}
      {variantItem && (
        <div className="drawer-backdrop" onClick={() => setVariantItem(null)}>
          <div className="bottom-drawer" onClick={e => e.stopPropagation()}>
            <div className="drawer-handle" />
            <h3 className="font-extrabold text-base mb-3">{variantItem.name} â€” à¤ªà¥ˆà¤• à¤šà¥à¤¨à¥‡à¤‚</h3>
            <div className="space-y-2">
              {variantItem.variants.map(vr => (
                <button key={vr.id} type="button" onClick={() => { addToCart(variantItem, vr); setVariantItem(null); }} className="w-full p-3 rounded-2xl border border-slate-500/20 flex justify-between items-center">
                  <span className="font-bold text-sm">{vr.label} (Stock: {vr.stock})</span>
                  <span className="font-extrabold text-sm" style={{ color: 'var(--pri)' }}>{inr(vr.price)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Bill Receipt Drawer + UPI QR */}
      {activeBillModal && (
        <div className="drawer-backdrop" onClick={() => setActiveBillModal(null)}>
          <div className="bottom-drawer" onClick={e => e.stopPropagation()}>
            <div className="drawer-handle" />
            <div className="receipt-paper">
              <div className="text-center font-extrabold text-base">{activeUser.shopName || 'à¤®à¥‡à¤°à¥€ à¤¦à¥à¤•à¤¾à¤¨'}</div>
              <div className="text-center text-xs text-slate-500">Bill #{activeBillModal.no} Â· {fmtDate(activeBillModal.date)}</div>
              <hr />
              {activeBillModal.lines.map((l, i) => (
                <div key={i} className="flex justify-between text-xs py-0.5">
                  <span>{l.name} {l.varLabel && `(${l.varLabel})`} Ã— {l.qty}</span>
                  <b>{inr(l.qty * l.price)}</b>
                </div>
              ))}
              <hr />
              <div className="flex justify-between text-sm font-extrabold">
                <span>à¤•à¥à¤² à¤¦à¥‡à¤¯</span>
                <span>{inr(activeBillModal.total)}</span>
              </div>
              {activeBillModal.total - activeBillModal.paid > 0.005 && (
                <div className="flex justify-between text-xs font-bold text-rose-600 mt-1">
                  <span>à¤‰à¤§à¤¾à¤° à¤¬à¤¾à¤•à¥€</span>
                  <span>{inr(activeBillModal.total - activeBillModal.paid)}</span>
                </div>
              )}
              {billQrUrl && (
                <div className="mt-3 pt-3 border-t border-dashed border-slate-300 text-center">
                  <img src={billQrUrl} alt="UPI QR" className="w-32 h-32 mx-auto" />
                  <div className="text-[11px] text-slate-600 font-bold mt-1">Scan &amp; Pay: {activeUser.upiId}</div>
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 mt-3">
              {activeBillModal.phone && (
                <a href={`https://wa.me/91${activeBillModal.phone}?text=${encodeURIComponent(`${activeUser.shopName} Bill #${activeBillModal.no} Total: ${inr(activeBillModal.total)}`)}`} target="_blank" rel="noreferrer" className="btn-3d btn-wa text-xs py-2.5">WhatsApp</a>
              )}
              <button type="button" onClick={() => setActiveBillModal(null)} className="btn-3d btn-pri text-xs py-2.5">à¤¬à¤‚à¤¦ à¤•à¤°à¥‡à¤‚</button>
            </div>
          </div>
        </div>
      )}

      {/* Return Slip Drawer */}
      {activeReturnModal && (
        <div className="drawer-backdrop" onClick={() => setActiveReturnModal(null)}>
          <div className="bottom-drawer" onClick={e => e.stopPropagation()}>
            <div className="drawer-handle" />
            <div className="receipt-paper">
              <div className="text-center font-extrabold text-base">{activeReturnModal.no} (Ref #{activeReturnModal.origBillNo})</div>
              <div className="text-center text-xs text-slate-500">{fmtDate(activeReturnModal.date)} Â· {activeReturnModal.reason}</div>
              <hr />
              <div className="flex justify-between text-xs"><span>à¤°à¤¿à¤Ÿà¤°à¥à¤¨ à¤•à¥à¤°à¥‡à¤¡à¤¿à¤Ÿ</span><b>{inr(activeReturnModal.retCredit)}</b></div>
              <div className="flex justify-between text-xs"><span>à¤à¤•à¥à¤¸à¤šà¥‡à¤‚à¤œ à¤°à¤¾à¤¶à¤¿</span><b>{inr(activeReturnModal.exTotal)}</b></div>
              <hr />
              <div className="flex justify-between text-sm font-extrabold">
                <span>{activeReturnModal.netDiff < 0 ? 'à¤—à¥à¤°à¤¾à¤¹à¤• à¤•à¥‹ à¤µà¤¾à¤ªà¤¸ à¤¦à¥‡à¤‚' : (activeReturnModal.netDiff > 0 ? 'à¤—à¥à¤°à¤¾à¤¹à¤• à¤¸à¥‡ à¤…à¤¤à¤¿à¤°à¤¿à¤•à¥à¤¤ à¤²à¥‡à¤‚' : 'à¤¹à¤¿à¤¸à¤¾à¤¬ à¤¬à¤°à¤¾à¤¬à¤°')}</span>
                <span>{inr(Math.abs(activeReturnModal.netDiff))}</span>
              </div>
            </div>
            <button type="button" onClick={() => setActiveReturnModal(null)} className="btn-3d btn-pri w-full mt-3 text-xs py-2.5">à¤¬à¤‚à¤¦ à¤•à¤°à¥‡à¤‚</button>
          </div>
        </div>
      )}

      {/* Purchase Detail Drawer */}
      {selectedBuy && (
        <div className="drawer-backdrop" onClick={() => setSelectedBuy(null)}>
          <div className="bottom-drawer" onClick={e => e.stopPropagation()}>
            <div className="drawer-handle" />
            <h3 className="font-extrabold text-base mb-2">à¤–à¤°à¥€à¤¦ à¤”à¤° à¤¸à¤ªà¥à¤²à¤¾à¤¯à¤° à¤µà¤¿à¤µà¤°à¤£</h3>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between"><span className="opacity-65">à¤†à¤‡à¤Ÿà¤®</span><b>{selectedBuy.name}</b></div>
              <div className="flex justify-between"><span className="opacity-65">à¤®à¤¾à¤¤à¥à¤°à¤¾ Ã— à¤°à¥‡à¤Ÿ</span><b>{selectedBuy.qty} Ã— {inr(selectedBuy.cost)} = {inr(selectedBuy.qty * selectedBuy.cost)}</b></div>
              <div className="flex justify-between"><span className="opacity-65">à¤à¤œà¥‡à¤‚à¤¸à¥€</span><b>{selectedBuy.sup || 'â€”'}</b></div>
              <div className="flex justify-between"><span className="opacity-65">à¤¸à¤‚à¤ªà¤°à¥à¤• à¤µà¥à¤¯à¤•à¥à¤¤à¤¿</span><b>{selectedBuy.contactName || 'â€”'}</b></div>
              <div className="flex justify-between items-center">
                <span className="opacity-65">à¤®à¥‹à¤¬à¤¾à¤‡à¤²</span>
                <div className="flex items-center gap-2">
                  <b>{selectedBuy.contactPhone || 'â€”'}</b>
                  {selectedBuy.contactPhone && <a href={`tel:${selectedBuy.contactPhone}`} className="btn-3d btn-call !py-1 !px-2.5 text-xs">à¤•à¥‰à¤²</a>}
                </div>
              </div>
            </div>
            <button type="button" onClick={() => setSelectedBuy(null)} className="btn-3d btn-pri w-full mt-3 text-xs py-2.5">OK</button>
          </div>
        </div>
      )}

      {/* Khata Party Drawer + UPI QR */}
      {selectedKhata && (
        <div className="drawer-backdrop" onClick={() => setSelectedKhata(null)}>
          <div className="bottom-drawer" onClick={e => e.stopPropagation()}>
            <div className="drawer-handle" />
            <div className="flex justify-between items-center mb-2">
              <div>
                <h3 className="font-extrabold text-base m-0">{selectedKhata.name || selectedKhata.phone}</h3>
                <div className="text-xs opacity-70">{selectedKhata.phone}</div>
              </div>
              {selectedKhata.phone && <a href={`tel:${selectedKhata.phone}`} className="btn-3d btn-call !py-1.5 !px-3 text-xs">à¤•à¥‰à¤²</a>}
            </div>
            <div className="p-3 rounded-2xl mb-3 flex justify-between items-center" style={{ background: 'var(--pri-soft)' }}>
              <span className="text-xs font-bold">à¤•à¥à¤² à¤¬à¤¾à¤•à¥€ à¤‰à¤§à¤¾à¤°</span>
              <span className="text-lg font-extrabold" style={{ color: 'var(--pri)' }}>{inr(selectedKhata.due)}</span>
            </div>
            {khataQrUrl && (
              <div className="p-3 rounded-2xl border border-slate-500/20 mb-3 text-center bg-white text-slate-900">
                <img src={khataQrUrl} alt="Khata UPI QR" className="w-32 h-32 mx-auto" />
                <div className="text-[11px] font-bold mt-1">UPI: {activeUser.upiId}</div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              {selectedKhata.phone && (
                <a href={`https://wa.me/91${selectedKhata.phone}?text=${encodeURIComponent(`à¤¨à¤®à¤¸à¥à¤¤à¥‡ ${selectedKhata.name || ''}, ${activeUser.shopName} à¤ªà¤° à¤†à¤ªà¤•à¥€ à¤‰à¤§à¤¾à¤°à¥€ ${inr(selectedKhata.due)} à¤¬à¤¾à¤•à¥€ à¤¹à¥ˆà¥¤`)}`} target="_blank" rel="noreferrer" className="btn-3d btn-wa text-xs py-2.5">WhatsApp</a>
              )}
              {selectedKhata.due > 0.5 && (
                <button type="button" onClick={() => handleSettleParty(selectedKhata)} className="btn-3d btn-pri text-xs py-2.5">à¤šà¥à¤•à¤¤à¤¾ à¤•à¤°à¥‡à¤‚</button>
              )}
            </div>
          </div>
        </div>
      )}

      {toastMsg && <div id="toast">{toastMsg}</div>}
    </div>
  );
}
import React, { useEffect, useMemo, useRef, useState } from 'react';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'https://meri-dukaan-backend.onrender.com').replace(/\/+$/, '');
const TOKEN_KEY = 'meridukaan_token_v1';
const SESSION_KEY = 'meridukaan_session_v1';
const LOCAL_DATA_KEY = 'meridukaan_pos_data_v1';

const PALS = [
  ['केसरी', '#ff6b00', '#ff9e00', 'rgba(255, 107, 0, 0.30)'],
  ['नीला', '#2563eb', '#06b6d4', 'rgba(37, 99, 235, 0.30)'],
  ['गुलाबी', '#e11d74', '#ff7a59', 'rgba(225, 29, 116, 0.30)'],
  ['बैंगनी', '#7c3aed', '#ec4899', 'rgba(124, 58, 237, 0.30)'],
  ['फिरोज़ी', '#0d9488', '#84cc16', 'rgba(13, 148, 136, 0.30)']
];

const PERM_LIST = [
  ['sell', 'बिल बनाना / Billing'],
  ['viewStock', 'स्टॉक देखना / View Stock'],
  ['editStock', 'स्टॉक जोड़ना व बदलना / Edit Stock'],
  ['buy', 'खरीद दर्ज करना / Purchase'],
  ['viewKhata', 'उधारी देखना / View Khata'],
  ['addUdhar', 'उधारी पर बिल / Add Udhar'],
  ['collect', 'उधारी वसूली / Collect Dues'],
  ['sendKhata', 'QR व WhatsApp भेजना / Share'],
  ['disc', 'डिस्काउंट देना / Discount'],
  ['report', 'रिपोर्ट व गल्ला / Reports']
];

const DEFAULT_PERM = {
  sell: true, viewStock: true, editStock: false, buy: false,
  viewKhata: true, addUdhar: true, collect: false, sendKhata: true,
  disc: true, report: false
};

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const normPhone = p => String(p || '').replace(/\D/g, '').slice(-10);
const isValidPhone = p => /^[6-9]\d{9}$/.test(normPhone(p));
const inr = n => '₹' + (Math.round((+n || 0) * 100) / 100).toLocaleString('en-IN');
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
      id: uid(), name: 'आशीर्वाद आटा (Aashirvaad Atta)', barcode: '', price: 48, cost: 42, stock: 0, low: 5,
      variants: [
        vPack('1 kg', 48, 42, 22, '8901001001011'),
        vPack('5 kg', 230, 202, 12, '8901001001012'),
        vPack('10 kg', 445, 395, 6, '8901001001013')
      ]
    },
    { id: uid(), name: 'मैगी नूडल्स 70g', barcode: '8900000000011', price: 14, cost: 11.5, stock: 48, low: 10, variants: [] },
    { id: uid(), name: 'लेज़ चिप्स क्लासिक', barcode: '8900000000028', price: 20, cost: 16.5, stock: 3, low: 8, variants: [] },
    { id: uid(), name: 'कोल्ड ड्रिंक 750ml', barcode: '8900000000042', price: 40, cost: 33, stock: 0, low: 5, variants: [] },
    { id: uid(), name: 'पारले-जी बिस्किट', barcode: '8900000000059', price: 10, cost: 8, stock: 65, low: 15, variants: [] }
  ];
  const bills = [
    {
      id: uid(), no: 1, date: Date.now() - 3600e3 * 2,
      lines: [{ id: items[1].id, varId: null, name: items[1].name, varLabel: '', qty: 4, price: 14, cost: 11.5 }],
      sub: 56, disc: 0, total: 56, paid: 56, name: 'रमेश पटेल', phone: '9825011223', mode: 'नकद', by: 'मालिक'
    },
    {
      id: uid(), no: 2, date: Date.now() - 86400e3,
      lines: [{ id: items[4].id, varId: null, name: items[4].name, varLabel: '', qty: 10, price: 10, cost: 8 }],
      sub: 100, disc: 0, total: 100, paid: 40, name: 'सुरेश भाई', phone: '9812345678', mode: 'UPI', by: 'मालिक'
    }
  ];
  const buys = [
    {
      id: uid(), item: items[1].id, name: items[1].name, varLabel: '',
      qty: 48, cost: 11.5, sup: 'बालाजी डिस्ट्रीब्यूटर्स',
      contactName: 'अनिल अग्रवाल', contactPhone: '9825111222', date: Date.now() - 86400e3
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
  const [palName, setPalName] = useState('केसरी');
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
  const [disc, setDisc] = useState({ t: '₹', v: 0 });
  const [payType, setPayType] = useState('paid');
  const [partAmt, setPartAmt] = useState('');
  const [payMode, setPayMode] = useState('नकद');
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
  const [retReason, setRetReason] = useState('साइज / पैक बदलना');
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
        setAuthError(lang === 'en' ? 'Session expired at 12:00 AM. Please login again.' : 'रात 12:00 बजे सेशन समाप्त हो गया है। कृपया दोबारा लॉगिन करें।');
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
      showToast(`स्टॉक बारकोड: ${clean}`);
      return;
    }
    if (scannerTarget === 'quick') {
      setQuickAddForm(p => ({ ...p, barcode: clean }));
      showToast(`बारकोड भरा गया: ${clean}`);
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
    showToast(`नया बारकोड मिला: ${clean}`);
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
      if (!quiet) showToast('डेटा डेटाबेस से सिंक हो गया');
    } catch {}
  };

  useEffect(() => {
    if (token && session) syncFromServer(true);
  }, [token, session?.shopId]);

  const activeUser = session || { role: 'owner', userName: 'मालिक', shopName: 'मेरी दुकान', upiId: '', permissions: DEFAULT_PERM };
  const can = (k) => activeUser.role === 'owner' || !!(activeUser.permissions && activeUser.permissions[k]);

  // Auth handlers
  const handleRegister = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (shopName.trim().length < 2) return setAuthError('दुकान का नाम कम से कम 2 अक्षर का होना चाहिए।');
    if (!isValidPhone(phone)) return setAuthError('10 अंकों का सही मोबाइल नंबर डालें (6-9 से शुरू)।');
    if (password.length < 4) return setAuthError('पासवर्ड कम से कम 4 अक्षर का होना चाहिए।');
    if (password !== confirmPassword) return setAuthError('पासवर्ड और कन्फ़र्म पासवर्ड मेल नहीं खा रहे हैं।');

    setAuthLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shop_name: shopName.trim(), phone: normPhone(phone), password, upi_id: upiId.trim() })
      });
      const data = await res.json();
      if (!res.ok) return setAuthError(data.error || 'रजिस्ट्रेशन नहीं हो पाया।');
      setAuthTab('login');
      setRole('owner');
      setPhone(normPhone(phone));
      setPassword('');
      setConfirmPassword('');
      showToast('दुकान रजिस्टर हो गई! अब लॉगिन करें।');
    } catch {
      setAuthError('सर्वर से संपर्क नहीं हो पाया। कृपया रेंडर बैकएंड जांचें।');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSendOtp = async () => {
    setAuthError('');
    if (!isValidPhone(phone)) return setAuthError('OTP के लिए 10 अंकों का सही मोबाइल नंबर डालें।');
    setAuthLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: normPhone(phone), role })
      });
      const data = await res.json();
      if (!res.ok) return setAuthError(data.error || 'OTP नहीं भेजा जा सका।');
      setSentOtpHint(data.otp || '');
      showToast(`OTP भेजा गया: ${data.otp || ''}`);
    } catch {
      setAuthError('OTP भेजने में समस्या आई।');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!isValidPhone(phone)) return setAuthError('10 अंकों का सही मोबाइल नंबर डालें।');
    if (loginMethod === 'password' && password.length < 4) return setAuthError('कम से कम 4 अक्षर का पासवर्ड डालें।');
    if (loginMethod === 'otp' && otp.trim().length !== 6) return setAuthError('6 अंकों का सही OTP डालें।');

    setAuthLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: normPhone(phone), role, method: loginMethod, password, otp: otp.trim() })
      });
      const data = await res.json();
      if (!res.ok) return setAuthError(data.error || 'लॉगिन असफल रहा।');
      const sessObj = { ...data.session, loginDateKey: getTodayKey() };
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(SESSION_KEY, JSON.stringify(sessObj));
      setToken(data.token);
      setSession(sessObj);
      setPassword('');
      setOtp('');
      showToast(`स्वागत है, ${sessObj.userName}!`);
    } catch {
      setAuthError('सर्वर से कनेक्ट नहीं हो पाया।');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleStaffInviteRegister = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!inviteCode.trim()) return setAuthError('इनवाइट कोड डालें।');
    if (staffNewPass.length < 4) return setAuthError('अपना नया पासवर्ड कम से कम 4 अक्षर का रखें।');

    setAuthLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/staff/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteCode: inviteCode.trim(), password: staffNewPass })
      });
      const data = await res.json();
      if (!res.ok) return setAuthError(data.error || 'स्टाफ रजिस्ट्रेशन नहीं हो पाया।');
      setAuthTab('login');
      setRole('staff');
      setPhone(data.staff?.phone || '');
      setStaffNewPass('');
      showToast('स्टाफ अकाउंट बन गया! अब लॉगिन करें।');
    } catch {
      setAuthError('स्टाफ रजिस्ट्रेशन में समस्या आई।');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCreateInvite = async (e) => {
    e.preventDefault();
    if (inviteForm.name.trim().length < 2) return showToast('स्टाफ का नाम डालें');
    if (!isValidPhone(inviteForm.phone)) return showToast('10 अंकों का सही मोबाइल नंबर डालें');
    try {
      const res = await fetch(`${API_BASE}/api/auth/staff/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: inviteForm.name.trim(), phone: normPhone(inviteForm.phone), permissions: inviteForm.perm })
      });
      const data = await res.json();
      if (!res.ok) return showToast(data.error || 'इनवाइट नहीं बन पाया');
      setGeneratedInviteCode(data.inviteCode);
      await syncFromServer(true);
      showToast('स्टाफ इनवाइट लिंक तैयार है!');
    } catch {
      showToast('इनवाइट बनाने में समस्या आई');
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
    showToast(nextActive ? `${member.name} एक्टिव किया गया` : `${member.name} निष्क्रिय किया गया`);
  };

  const handleSaveShopSettings = async (e) => {
    e.preventDefault();
    if (shopSettingsForm.shopName.trim().length < 2) return showToast('दुकान का नाम डालें');
    const updated = { ...session, shopName: shopSettingsForm.shopName.trim(), upiId: shopSettingsForm.upiId.trim() };
    setSession(updated);
    localStorage.setItem(SESSION_KEY, JSON.stringify(updated));
    if (token) {
      const res = await fetch(`${API_BASE}/api/shop`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ shopName: updated.shopName, upiId: updated.upiId })
      }).catch(() => null);
      if (res && !res.ok) return showToast('सेटिंग सर्वर पर सेव नहीं हो पाई');
    }
    showToast('दुकान और UPI सेटिंग सेव हो गई!');
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(SESSION_KEY);
    setToken('');
    setSession(null);
    showToast('लॉगआउट हो गया');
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
    showToast(`${it.name} जोड़ा गया`);
  };

  const handleQuickAddItem = (e) => {
    e.preventDefault();
    const nm = quickAddForm.name.trim();
    const pr = +quickAddForm.price;
    const qy = +quickAddForm.qty || 1;
    if (!nm || quickAddForm.price === '' || pr < 0) return showToast('आइटम का नाम और कीमत डालें');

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
    showToast(`${nm} बिल में जुड़ गया`);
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
    if (!cart.length) return showToast('पहले बिल में आइटम जोड़ें');
    const paid = payType === 'paid' ? totals.total : (payType === 'udhar' ? 0 : Math.min(+partAmt || 0, totals.total));
    const due = totals.total - paid;
    if (due > 0.005 && !can('addUdhar')) return showToast('उधारी पर बिल बनाने की अनुमति नहीं है');
    if (due > 0.005 && (!cust.n.trim() || !isValidPhone(cust.p))) {
      return showToast('उधारी के लिए ग्राहक का नाम और 10 अंकों का मोबाइल नंबर ज़रूरी है');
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
      mode: paid > 0 ? payMode : 'उधार',
      by: activeUser.userName || 'मालिक'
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
    setDisc({ t: '₹', v: 0 });
    setPayType('paid');
    setPartAmt('');
    setTendered('');
    setActiveBillModal(billObj);
    showToast(`बिल #${billObj.no} बन गया!`);
  };

  // Return & Exchange
  const handleFindReturnBill = () => {
    const num = parseInt(retBillNoInput.trim(), 10);
    const found = store.bills.find(b => Number(b.no) === num);
    if (!found) {
      setRetSourceBill(null);
      return showToast(`बिल #${retBillNoInput} नहीं मिला`);
    }
    setRetSourceBill(found);
    setRetQtys({});
    setRetExCart([]);
    setRetExItemId(store.items[0]?.id || '');
    showToast(`बिल #${found.no} लोड हो गया`);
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
      return showToast('कम से कम 1 आइटम की वापसी चुनें');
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
    showToast(`${slip.no} स्लिप तैयार!`);
  };

  // Stock & Purchase
  const handleAddStockItem = (e) => {
    e.preventDefault();
    if (!can('editStock')) return showToast('स्टॉक जोड़ने की अनुमति नहीं है');
    if (!newItemForm.name.trim()) return showToast('आइटम का नाम डालें');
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
    showToast('आइटम स्टॉक में जुड़ गया');
  };

  const handleSavePurchase = (e) => {
    e.preventDefault();
    if (!can('buy')) return showToast('खरीद दर्ज करने की अनुमति नहीं है');
    const it = store.items.find(x => x.id === (buyForm.itemId || store.items[0]?.id));
    const qty = +buyForm.qty;
    const cost = +buyForm.cost || 0;
    if (!it || !(qty > 0)) return showToast('आइटम और सही मात्रा डालें');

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
    showToast('खरीद दर्ज हुई और स्टॉक बढ़ा');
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
    if (!can('collect')) return showToast('उधारी वसूली की अनुमति नहीं है');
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
    showToast(`${party.name || party.key} की उधारी चुकता हुई`);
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
      showToast('PDF डाउनलोड हो गई!');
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
            <h1 className="text-xl font-extrabold m-0">मेरी दुकान</h1>
            <p className="text-xs opacity-70 mt-1">Smart POS, Khata &amp; Staff Portal</p>
          </div>

          <div className="grid grid-cols-3 gap-1.5 mb-4">
            <button type="button" onClick={() => { setAuthTab('login'); setAuthError(''); }} className={`chip justify-center ${authTab === 'login' ? 'on' : ''}`}>लॉगिन</button>
            <button type="button" onClick={() => { setAuthTab('register'); setAuthError(''); }} className={`chip justify-center ${authTab === 'register' ? 'on' : ''}`}>रजिस्टर</button>
            <button type="button" onClick={() => { setAuthTab('staff-invite'); setAuthError(''); }} className={`chip justify-center ${authTab === 'staff-invite' ? 'on' : ''}`}>स्टाफ लिंक</button>
          </div>

          {authError && (
            <div className="mb-3 p-2.5 rounded-xl text-xs font-bold bg-rose-500/15 text-rose-500 border border-rose-500/30">
              {authError}
            </div>
          )}

          {authTab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setRole('owner')} className={`btn-3d text-xs py-2 ${role === 'owner' ? 'btn-pri' : ''}`}>मालिक (Owner)</button>
                <button type="button" onClick={() => setRole('staff')} className={`btn-3d text-xs py-2 ${role === 'staff' ? 'btn-pri' : ''}`}>स्टाफ (Staff)</button>
              </div>
              <div>
                <label className="fld-lbl">मोबाइल नंबर (10 अंक)</label>
                <input type="tel" maxLength={10} className="inp-3d" placeholder="98XXXXXXXX" value={phone} onChange={e => setPhone(e.target.value)} />
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setLoginMethod('password')} className={`chip flex-1 justify-center ${loginMethod === 'password' ? 'on' : ''}`}>पासवर्ड</button>
                <button type="button" onClick={() => setLoginMethod('otp')} className={`chip flex-1 justify-center ${loginMethod === 'otp' ? 'on' : ''}`}>OTP</button>
              </div>
              {loginMethod === 'password' ? (
                <div>
                  <label className="fld-lbl">पासवर्ड</label>
                  <input type="password" className="inp-3d" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} />
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input type="text" maxLength={6} className="inp-3d flex-1" placeholder="6-अंकों का OTP" value={otp} onChange={e => setOtp(e.target.value)} />
                    <button type="button" onClick={handleSendOtp} className="btn-3d text-xs px-3" style={{ color: 'var(--pri)', borderColor: 'var(--pri)' }}>OTP भेजें</button>
                  </div>
                  {sentOtpHint && <div className="text-[11px] font-bold text-emerald-600">Demo OTP: {sentOtpHint}</div>}
                </div>
              )}
              <button type="submit" disabled={authLoading} className="btn-3d btn-pri w-full py-3 text-sm">
                {authLoading ? 'प्रतीक्षा करें...' : 'लॉगिन करें'}
              </button>
            </form>
          )}

          {authTab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3">
              <div>
                <label className="fld-lbl">दुकान का नाम *</label>
                <input className="inp-3d" placeholder="जैसे: लक्ष्मी किराना स्टोर" value={shopName} onChange={e => setShopName(e.target.value)} />
              </div>
              <div>
                <label className="fld-lbl">मालिक का मोबाइल नंबर *</label>
                <input type="tel" maxLength={10} className="inp-3d" placeholder="98XXXXXXXX" value={phone} onChange={e => setPhone(e.target.value)} />
              </div>
              <div>
                <label className="fld-lbl">UPI ID (वैकल्पिक)</label>
                <input className="inp-3d" placeholder="shopname@upi" value={upiId} onChange={e => setUpiId(e.target.value)} />
              </div>
              <div>
                <label className="fld-lbl">पासवर्ड (कम से कम 4 अक्षर) *</label>
                <input type="password" className="inp-3d" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} />
              </div>
              <div>
                <label className="fld-lbl">पासवर्ड दोबारा लिखें *</label>
                <input type="password" className="inp-3d" placeholder="••••••••" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
              </div>
              <button type="submit" disabled={authLoading} className="btn-3d btn-pri w-full py-3 text-sm">
                {authLoading ? 'रजिस्टर हो रहा है...' : 'दुकान रजिस्टर करें'}
              </button>
            </form>
          )}

          {authTab === 'staff-invite' && (
            <form onSubmit={handleStaffInviteRegister} className="space-y-3">
              <div>
                <label className="fld-lbl">इनवाइट कोड *</label>
                <input className="inp-3d" placeholder="INV-..." value={inviteCode} onChange={e => setInviteCode(e.target.value)} />
              </div>
              <div>
                <label className="fld-lbl">अपना नया पासवर्ड (कम से कम 4 अक्षर) *</label>
                <input type="password" className="inp-3d" placeholder="••••••••" value={staffNewPass} onChange={e => setStaffNewPass(e.target.value)} />
              </div>
              <button type="submit" disabled={authLoading} className="btn-3d btn-pri w-full py-3 text-sm">
                {authLoading ? 'कनेक्ट हो रहा है...' : 'स्टाफ अकाउंट एक्टिव करें'}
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
  const cashIn = todayBills.filter(b => b.mode === 'नकद').reduce((a, b) => a + b.paid, 0);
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
          <div className="font-extrabold text-base truncate">{activeUser.shopName || 'मेरी दुकान'}</div>
          <div className="text-[11px] opacity-90 truncate">12:00 AM Auto-Logout · {activeUser.userName}</div>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" className="hd-btn" onClick={() => syncFromServer(false)}>⟳</button>
          <button type="button" className="hd-btn" onClick={() => setLang(l => l === 'hi' ? 'en' : 'hi')}>{lang === 'hi' ? 'EN' : 'हिं'}</button>
          <button type="button" className="hd-btn" onClick={() => setDark(d => !d)}>{dark ? '☀️' : '🌙'}</button>
          <button type="button" className="hd-btn" onClick={() => {
            const idx = PALS.findIndex(x => x[0] === palName);
            setPalName(PALS[(idx + 1) % PALS.length][0]);
          }}>🎨</button>
          <button type="button" className="hd-btn" onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <main id="main">
        {tab === 'bill' && (
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="grid grid-cols-2 gap-2 flex-1">
                <button type="button" onClick={() => setBillMode('sale')} className={`btn-3d py-2.5 text-xs ${billMode === 'sale' ? 'btn-pri' : ''}`}>नया बिल</button>
                <button type="button" onClick={() => setBillMode('return')} className={`btn-3d py-2.5 text-xs ${billMode === 'return' ? 'btn-pri' : ''}`}>रिटर्न / एक्सचेंज</button>
              </div>
              {heldBills.length > 0 && (
                <button type="button" onClick={() => {
                  const h = heldBills[0];
                  setCart(h.lines);
                  setCust(h.cust);
                  setHeldBills(prev => prev.slice(1));
                  showToast('होल्ड बिल वापस खोला गया');
                }} className="btn-3d py-2.5 px-3 text-xs" style={{ color: 'var(--pri)', borderColor: 'var(--pri)' }}>
                  होल्ड ({heldBills.length})
                </button>
              )}
            </div>

            {billMode === 'sale' ? (
              <>
                <div className="card-3d">
                  <div className="flex gap-2">
                    <input className="inp-3d flex-1" placeholder="आइटम का नाम या बारकोड खोजें..." value={searchQ} onChange={e => setSearchQ(e.target.value)} />
                    <button type="button" onClick={() => { setScannerTarget('bill'); setManualBarcode(''); setScannerOpen(true); }} className="btn-3d btn-pri px-3 text-xs">स्कैन</button>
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
                    <div className="text-[11px] font-bold mb-2" style={{ color: 'var(--pri)' }}>तेज़ बिलिंग (एक टैप में जोड़ें)</div>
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
                    <summary className="text-xs font-bold cursor-pointer" style={{ color: 'var(--pri)' }}>+ लिस्ट में नहीं है? नया आइटम तुरंत जोड़ें</summary>
                    <form onSubmit={handleQuickAddItem} className="space-y-2 mt-2.5">
                      <input className="inp-3d" placeholder="आइटम का नाम *" value={quickAddForm.name} onChange={e => setQuickAddForm({ ...quickAddForm, name: e.target.value })} />
                      <div className="flex gap-2">
                        <input className="inp-3d flex-1" placeholder="बारकोड (वैकल्पिक)" value={quickAddForm.barcode} onChange={e => setQuickAddForm({ ...quickAddForm, barcode: e.target.value })} />
                        <button type="button" onClick={() => { setScannerTarget('quick'); setManualBarcode(''); setScannerOpen(true); }} className="btn-3d text-xs px-3">स्कैन</button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input type="number" className="inp-3d" placeholder="कीमत ₹ *" value={quickAddForm.price} onChange={e => setQuickAddForm({ ...quickAddForm, price: e.target.value })} />
                        <input type="number" className="inp-3d" placeholder="मात्रा" value={quickAddForm.qty} onChange={e => setQuickAddForm({ ...quickAddForm, qty: e.target.value })} />
                      </div>
                      {can('editStock') && (
                        <label className="flex items-center gap-2 text-xs font-semibold">
                          <input type="checkbox" checked={quickAddForm.saveStock} onChange={e => setQuickAddForm({ ...quickAddForm, saveStock: e.target.checked })} />
                          <span>स्टॉक लिस्ट में भी सेव करें</span>
                        </label>
                      )}
                      <button type="submit" className="btn-3d btn-pri w-full py-2 text-xs">बिल में जोड़ें</button>
                    </form>
                  </details>
                </div>

                <div className="card-3d">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-extrabold text-sm m-0">बिल के आइटम ({cart.length})</h3>
                    {cart.length > 0 && (
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => {
                          setHeldBills(prev => [{ id: uid(), lines: cart, cust, time: Date.now() }, ...prev]);
                          setCart([]);
                          showToast('बिल होल्ड पर रखा गया');
                        }} className="btn-3d !py-1 !px-2.5 text-xs">होल्ड</button>
                        <button type="button" onClick={() => setCart([])} className="btn-3d btn-danger !py-1 !px-2.5 text-xs">साफ़ करें</button>
                      </div>
                    )}
                  </div>

                  {cart.length ? cart.map((l, idx) => (
                    <div key={l.key} className="flex items-center justify-between py-2 border-t border-slate-500/15 gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-xs truncate">{l.name} {l.varLabel && `(${l.varLabel})`}</div>
                        <div className="text-[11px] opacity-70">{inr(l.price)} × {l.qty} = <b>{inr(l.qty * l.price)}</b></div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button type="button" onClick={() => setCart(p => p.map((x, i) => i === idx ? { ...x, qty: Math.max(1, x.qty - 1) } : x))} className="btn-3d !w-7 !h-7 !p-0">−</button>
                        <span className="w-6 text-center text-xs font-extrabold">{l.qty}</span>
                        <button type="button" onClick={() => setCart(p => p.map((x, i) => i === idx ? { ...x, qty: x.qty + 1 } : x))} className="btn-3d !w-7 !h-7 !p-0">+</button>
                        <button type="button" onClick={() => setCart(p => p.filter((_, i) => i !== idx))} className="btn-3d btn-danger !w-7 !h-7 !p-0">✕</button>
                      </div>
                    </div>
                  )) : <div className="text-xs opacity-65 py-5 text-center">ऊपर से आइटम टैप करें, खोजें या स्कैन करें</div>}

                  {cart.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-500/15 space-y-2 text-xs">
                      <div className="flex justify-between"><span className="opacity-70">उप-कुल</span><span className="font-bold">{inr(totals.sub)}</span></div>
                      {can('disc') && (
                        <div className="flex justify-between items-center">
                          <span className="opacity-70">डिस्काउंट</span>
                          <div className="flex gap-1.5">
                            <select className="sel-theme !py-1 !px-2 !w-14 text-xs" value={disc.t} onChange={e => setDisc({ ...disc, t: e.target.value })}>
                              <option value="₹">₹</option>
                              <option value="%">%</option>
                            </select>
                            <input type="number" className="inp-3d !w-20 !py-1 !px-2 text-xs" placeholder="0" value={disc.v || ''} onChange={e => setDisc({ ...disc, v: +e.target.value })} />
                          </div>
                        </div>
                      )}
                      <div className="flex justify-between items-baseline pt-2 border-t border-slate-500/15">
                        <span className="font-extrabold text-sm">कुल देय</span>
                        <span className="font-extrabold text-lg" style={{ color: 'var(--pri)' }}>{inr(totals.total)}</span>
                      </div>
                    </div>
                  )}
                </div>

                {cart.length > 0 && (
                  <div className="card-3d space-y-2.5">
                    <h3 className="font-extrabold text-sm m-0">ग्राहक और भुगतान</h3>
                    <input className="inp-3d" placeholder="ग्राहक का नाम" value={cust.n} onChange={e => setCust({ ...cust, n: e.target.value })} />
                    <div className="flex gap-2">
                      <input type="tel" maxLength={10} className="inp-3d flex-1" placeholder="मोबाइल नंबर (WhatsApp / कॉल)" value={cust.p} onChange={e => setCust({ ...cust, p: e.target.value })} />
                      {cust.p.trim() && (
                        <a href={`tel:${normPhone(cust.p)}`} className="btn-3d btn-call !px-3 text-xs">कॉल</a>
                      )}
                    </div>
                    <div className="flex gap-1.5">
                      {[['paid', 'पूरा पेड'], ['udhar', 'उधार'], ['part', 'आधा पेड']].filter(([k]) => k === 'paid' || can('addUdhar')).map(([k, lbl]) => (
                        <button key={k} type="button" onClick={() => setPayType(k)} className={`chip flex-1 justify-center ${payType === k ? 'on' : ''}`}>{lbl}</button>
                      ))}
                    </div>
                    {payType === 'part' && (
                      <input type="number" className="inp-3d" placeholder="अभी कितने पैसे मिले ₹" value={partAmt} onChange={e => setPartAmt(e.target.value)} />
                    )}
                    {payType !== 'udhar' && (
                      <div className="flex gap-2">
                        {['नकद', 'UPI'].map(m => (
                          <button key={m} type="button" onClick={() => setPayMode(m)} className={`chip flex-1 justify-center ${payMode === m ? 'on' : ''}`}>{m}</button>
                        ))}
                      </div>
                    )}
                    {payType === 'paid' && payMode === 'नकद' && (
                      <div className="pt-2 border-t border-slate-500/15">
                        <label className="fld-lbl">छुट्टे कैलकुलेटर (ग्राहक ने दिए ₹)</label>
                        <div className="flex gap-1.5">
                          <input type="number" className="inp-3d !w-24 !py-1.5 text-xs" placeholder="₹" value={tendered} onChange={e => setTendered(e.target.value)} />
                          {[100, 200, 500].map(n => (
                            <button key={n} type="button" onClick={() => setTendered(String(n))} className="chip !py-1.5 !px-2.5">₹{n}</button>
                          ))}
                        </div>
                        {(+tendered || 0) > 0 && (
                          <div className="mt-2 text-xs font-extrabold" style={{ color: 'var(--pri)' }}>
                            वापस लौटाएँ: {inr(Math.max(0, (+tendered || 0) - totals.total))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="card-3d space-y-3">
                <h3 className="font-extrabold text-sm m-0">रिटर्न और एक्सचेंज (अलग क्रेडिट स्लिप)</h3>
                <p className="text-[11px] opacity-70 m-0">पुराना बिल नंबर डालें — मूल बिल सुरक्षित रहेगा और अलग रिटर्न/एक्सचेंज स्लिप बनेगी।</p>
                <div className="flex gap-2">
                  <input type="number" className="inp-3d flex-1" placeholder="बिल नंबर (जैसे: 1)" value={retBillNoInput} onChange={e => setRetBillNoInput(e.target.value)} />
                  <button type="button" onClick={handleFindReturnBill} className="btn-3d btn-pri px-4 text-xs">खोजें</button>
                </div>

                {retSourceBill && (
                  <div className="pt-2 border-t border-slate-500/15 space-y-3">
                    <div className="flex justify-between text-xs font-bold">
                      <span>मूल बिल #{retSourceBill.no} ({retSourceBill.name || 'ग्राहक'})</span>
                      <span style={{ color: 'var(--pri)' }}>{inr(retSourceBill.total)}</span>
                    </div>

                    {retSourceBill.lines.map((l, idx) => (
                      <div key={idx} className="flex items-center justify-between py-1.5 border-t border-slate-500/10 text-xs">
                        <div>
                          <div className="font-bold">{l.name} {l.varLabel && `(${l.varLabel})`} ({inr(l.price)})</div>
                          <div className="text-[11px] opacity-65">बिका: {l.qty}</div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button type="button" onClick={() => setRetQtys(p => ({ ...p, [idx]: Math.max(0, (+p[idx] || 0) - 1) }))} className="btn-3d !w-7 !h-7 !p-0">−</button>
                          <span className="w-5 text-center font-extrabold">{+retQtys[idx] || 0}</span>
                          <button type="button" onClick={() => setRetQtys(p => ({ ...p, [idx]: Math.min(l.qty, (+p[idx] || 0) + 1) }))} className="btn-3d !w-7 !h-7 !p-0">+</button>
                        </div>
                      </div>
                    ))}

                    <div>
                      <label className="fld-lbl">वापसी का कारण</label>
                      <select className="sel-theme" value={retReason} onChange={e => setRetReason(e.target.value)}>
                        <option value="साइज / पैक बदलना">साइज / पैक बदलना</option>
                        <option value="पसंद नहीं आया">पसंद नहीं आया</option>
                        <option value="डैमेज / एक्सपायरी">डैमेज / एक्सपायरी</option>
                        <option value="अन्य कारण">अन्य कारण</option>
                      </select>
                    </div>

                    <div>
                      <label className="fld-lbl">एक्सचेंज में नया आइटम (वैकल्पिक)</label>
                      <div className="flex gap-2">
                        <select className="sel-theme flex-1" value={retExItemId} onChange={e => setRetExItemId(e.target.value)}>
                          {store.items.map(it => <option key={it.id} value={it.id}>{it.name} — {inr(it.variants?.[0]?.price ?? it.price)}</option>)}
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
                          <span>{ex.name} × {ex.qty}</span>
                          <span>{inr(ex.qty * ex.price)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-slate-500/15 text-xs space-y-1">
                      <div className="flex justify-between"><span>रिटर्न क्रेडिट</span><span className="font-bold text-emerald-600">{inr(retSummary.retCredit)}</span></div>
                      <div className="flex justify-between"><span>एक्सचेंज राशि</span><span className="font-bold">{inr(retSummary.exTotal)}</span></div>
                      <div className="flex justify-between text-sm font-extrabold pt-1">
                        <span>{retSummary.netDiff < 0 ? 'ग्राहक को वापस दें (Refund)' : (retSummary.netDiff > 0 ? 'ग्राहक से अतिरिक्त लें' : 'हिसाब बराबर')}</span>
                        <span>{inr(Math.abs(retSummary.netDiff))}</span>
                      </div>
                    </div>

                    <button type="button" onClick={handleIssueReturnSlip} className="btn-3d btn-pri w-full py-2.5 text-xs">रिटर्न / एक्सचेंज स्लिप बनाएँ</button>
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
                <input className="inp-3d flex-1" placeholder="नाम या बारकोड से स्टॉक खोजें..." value={stockQ} onChange={e => setStockQ(e.target.value)} />
                <button type="button" onClick={() => { setScannerTarget('stock'); setManualBarcode(''); setScannerOpen(true); }} className="btn-3d text-xs px-3">स्कैन</button>
              </div>
              <div className="flex gap-1.5">
                {[['all', 'सभी'], ['low', 'कम स्टॉक'], ['out', 'स्टॉक खत्म']].map(([k, lbl]) => (
                  <button key={k} type="button" onClick={() => setStockFilter(k)} className={`chip ${stockFilter === k ? 'on' : ''}`}>{lbl}</button>
                ))}
              </div>
            </div>

            {can('editStock') && (
              <form onSubmit={handleAddStockItem} className="card-3d space-y-2.5">
                <h3 className="font-extrabold text-sm m-0">नया आइटम जोड़ें</h3>
                <input className="inp-3d" placeholder="आइटम का नाम *" value={newItemForm.name} onChange={e => setNewItemForm({ ...newItemForm, name: e.target.value })} />
                <div className="grid grid-cols-3 gap-2">
                  <input type="number" className="inp-3d" placeholder="कीमत ₹" value={newItemForm.price} onChange={e => setNewItemForm({ ...newItemForm, price: e.target.value })} />
                  <input type="number" className="inp-3d" placeholder="लागत ₹" value={newItemForm.cost} onChange={e => setNewItemForm({ ...newItemForm, cost: e.target.value })} />
                  <input type="number" className="inp-3d" placeholder="स्टॉक" value={newItemForm.stock} onChange={e => setNewItemForm({ ...newItemForm, stock: e.target.value })} />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input className="inp-3d" placeholder="पैक (जैसे 1kg)" value={newItemForm.varLabel} onChange={e => setNewItemForm({ ...newItemForm, varLabel: e.target.value })} />
                  <input type="number" className="inp-3d" placeholder="पैक रेट ₹" value={newItemForm.varPrice} onChange={e => setNewItemForm({ ...newItemForm, varPrice: e.target.value })} />
                  <input type="number" className="inp-3d" placeholder="पैक स्टॉक" value={newItemForm.varStock} onChange={e => setNewItemForm({ ...newItemForm, varStock: e.target.value })} />
                </div>
                <button type="submit" className="btn-3d btn-pri w-full py-2.5 text-xs">स्टॉक में सेव करें</button>
              </form>
            )}

            <div className="card-3d divide-y divide-slate-500/15">
              {filteredStock.map(it => {
                const tot = it.variants?.length ? it.variants.reduce((a, v) => a + (+v.stock || 0), 0) : (+it.stock || 0);
                return (
                  <div key={it.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm">{it.name}</div>
                      <div className="text-[11px] opacity-70">Stock: {tot} {it.variants?.length ? `· ${it.variants.map(v => v.label).join(', ')}` : ''}</div>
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
              <h3 className="font-extrabold text-sm m-0">नई खरीद दर्ज करें</h3>
              <select className="sel-theme" value={buyForm.itemId || store.items[0]?.id || ''} onChange={e => setBuyForm({ ...buyForm, itemId: e.target.value })}>
                {store.items.map(it => <option key={it.id} value={it.id}>{it.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" className="inp-3d" placeholder="मात्रा (Qty) *" value={buyForm.qty} onChange={e => setBuyForm({ ...buyForm, qty: e.target.value })} />
                <input type="number" className="inp-3d" placeholder="खरीद रेट ₹" value={buyForm.cost} onChange={e => setBuyForm({ ...buyForm, cost: e.target.value })} />
              </div>
              <input className="inp-3d" placeholder="एजेंसी / सप्लायर का नाम" value={buyForm.sup} onChange={e => setBuyForm({ ...buyForm, sup: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <input className="inp-3d" placeholder="संपर्क व्यक्ति" value={buyForm.contactName} onChange={e => setBuyForm({ ...buyForm, contactName: e.target.value })} />
                <input type="tel" maxLength={10} className="inp-3d" placeholder="संपर्क मोबाइल" value={buyForm.contactPhone} onChange={e => setBuyForm({ ...buyForm, contactPhone: e.target.value })} />
              </div>
              <button type="submit" className="btn-3d btn-pri w-full py-2.5 text-xs">खरीद सेव करें</button>
            </form>

            <div className="card-3d divide-y divide-slate-500/15">
              <h3 className="font-extrabold text-sm mb-2">खरीद हिस्ट्री</h3>
              {store.buys.map(b => (
                <div key={b.id} onClick={() => setSelectedBuy(b)} className="py-2.5 flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="font-bold text-sm">{b.name}</div>
                    <div className="text-[11px] opacity-70">{fmtDate(b.date)}{b.sup ? ` · ${b.sup}` : ''}{b.contactName ? ` · ${b.contactName}` : ''}</div>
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
              <div className="text-xs opacity-70 font-bold">कुल बाज़ार में उधारी बाकी</div>
              <div className="text-2xl font-extrabold" style={{ color: 'var(--pri)' }}>
                {inr(ledger.reduce((a, c) => a + c.due, 0))}
              </div>
              <input className="inp-3d" placeholder="ग्राहक का नाम या नंबर खोजें..." value={khataQ} onChange={e => setKhataQ(e.target.value)} />
            </div>

            <div className="card-3d divide-y divide-slate-500/15">
              {ledger.filter(c => !khataQ.trim() || (c.name || '').toLowerCase().includes(khataQ.toLowerCase()) || (c.phone || '').includes(khataQ.trim())).map(c => (
                <div key={c.key} onClick={() => setSelectedKhata(c)} className="py-2.5 flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="font-bold text-sm">{c.name || c.phone}</div>
                    <div className="text-[11px] opacity-70">{c.phone}</div>
                  </div>
                  <span className={`font-extrabold text-sm ${c.due > 0.5 ? 'text-rose-500' : 'text-emerald-600'}`}>
                    {c.due > 0.5 ? inr(c.due) : 'चुकता ✓'}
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
                <h3 className="font-extrabold text-sm m-0">आज का गल्ला क्लोजिंग</h3>
                <button type="button" onClick={handleDownloadReportPdf} className="btn-3d btn-pri !py-1.5 !px-3 text-xs">PDF डाउनलोड</button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl border border-slate-500/15"><div className="opacity-65">आज नकद मिला</div><div className="font-extrabold text-sm mt-0.5">{inr(cashIn)}</div></div>
                <div className="p-2.5 rounded-xl border border-slate-500/15"><div className="opacity-65">आज UPI मिला</div><div className="font-extrabold text-sm mt-0.5" style={{ color: 'var(--pri)' }}>{inr(upiIn)}</div></div>
                <div className="p-2.5 rounded-xl border border-slate-500/15"><div className="opacity-65">आज नया उधार</div><div className="font-extrabold text-sm mt-0.5 text-amber-600">{inr(udharOut)}</div></div>
                <div className="p-2.5 rounded-xl border border-slate-500/15"><div className="opacity-65">आज रिटर्न रिफंड</div><div className="font-extrabold text-sm mt-0.5 text-rose-500">− {inr(refundToday)}</div></div>
              </div>
              <div className="p-3 rounded-2xl flex justify-between items-center bg-emerald-500/10">
                <span className="text-xs font-extrabold text-emerald-700">गल्ले में शुद्ध नकद</span>
                <span className="text-base font-extrabold text-emerald-700">{inr(netCashDrawer)}</span>
              </div>
            </div>

            <div className="card-3d divide-y divide-slate-500/15">
              <h3 className="font-extrabold text-sm mb-2">बिल व रिटर्न रसीदें</h3>
              {store.returns.map(r => (
                <div key={r.id} onClick={() => setActiveReturnModal(r)} className="py-2.5 flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="font-bold text-sm" style={{ color: 'var(--pri)' }}>{r.no} (Ref #{r.origBillNo})</div>
                    <div className="text-[11px] opacity-70">{fmtDate(r.date)} · {r.reason}</div>
                  </div>
                  <span className="font-extrabold text-xs text-rose-500">{r.netDiff < 0 ? `− ${inr(Math.abs(r.netDiff))}` : inr(r.netDiff)}</span>
                </div>
              ))}
              {store.bills.map(b => (
                <div key={b.id} onClick={() => setActiveBillModal(b)} className="py-2.5 flex items-center justify-between cursor-pointer">
                  <div>
                    <div className="font-bold text-sm">#{b.no} {b.name || 'ग्राहक'}</div>
                    <div className="text-[11px] opacity-70">{fmtDate(b.date)} · {b.mode}</div>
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
                <h3 className="font-extrabold text-sm m-0">दुकान और UPI सेटिंग्स</h3>
                <div>
                  <label className="fld-lbl">दुकान का नाम</label>
                  <input className="inp-3d" value={shopSettingsForm.shopName} onChange={e => setShopSettingsForm({ ...shopSettingsForm, shopName: e.target.value })} />
                </div>
                <div>
                  <label className="fld-lbl">UPI ID (QR कोड के लिए)</label>
                  <input className="inp-3d" placeholder="shopname@upi" value={shopSettingsForm.upiId} onChange={e => setShopSettingsForm({ ...shopSettingsForm, upiId: e.target.value })} />
                </div>
                <button type="submit" className="btn-3d btn-pri w-full py-2.5 text-xs">सेटिंग सेव करें</button>
              </form>
            )}

            {activeUser.role === 'owner' && (
              <form onSubmit={handleCreateInvite} className="card-3d space-y-2.5">
                <h3 className="font-extrabold text-sm m-0">नया स्टाफ इनवाइट लिंक बनाएँ</h3>
                <input className="inp-3d" placeholder="स्टाफ का नाम *" value={inviteForm.name} onChange={e => setInviteForm({ ...inviteForm, name: e.target.value })} />
                <input type="tel" maxLength={10} className="inp-3d" placeholder="स्टाफ का 10-अंक मोबाइल *" value={inviteForm.phone} onChange={e => setInviteForm({ ...inviteForm, phone: e.target.value })} />
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  {PERM_LIST.map(([k, lbl]) => (
                    <label key={k} className="flex items-center gap-1.5 font-semibold">
                      <input type="checkbox" checked={!!inviteForm.perm[k]} onChange={e => setInviteForm({ ...inviteForm, perm: { ...inviteForm.perm, [k]: e.target.checked } })} />
                      <span className="truncate">{lbl.split('/')[0]}</span>
                    </label>
                  ))}
                </div>
                <button type="submit" className="btn-3d btn-pri w-full py-2.5 text-xs">इनवाइट लिंक बनाएँ</button>
                {inviteShareUrl && (
                  <div className="p-2.5 rounded-xl border border-slate-500/20 text-xs space-y-1.5">
                    <div className="font-bold break-all">{inviteShareUrl}</div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => { navigator.clipboard?.writeText(inviteShareUrl); showToast('लिंक कॉपी हो गया'); }} className="btn-3d !py-1 !px-2.5 text-xs">कॉपी</button>
                      <a href={`https://wa.me/${normPhone(inviteForm.phone) ? '91' + normPhone(inviteForm.phone) : ''}?text=${encodeURIComponent('मेरी दुकान स्टाफ इनवाइट लिंक: ' + inviteShareUrl)}`} target="_blank" rel="noreferrer" className="btn-3d btn-wa !py-1 !px-2.5 text-xs">WhatsApp</a>
                    </div>
                  </div>
                )}

                {store.staff.length > 0 && (
                  <div className="pt-2 border-t border-slate-500/15 space-y-2">
                    <div className="text-xs font-extrabold">रजिस्टर्ड स्टाफ ({store.staff.length})</div>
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
              <h3 className="font-extrabold text-sm m-0">बैकअप और डेमो डेटा</h3>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => {
                  const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'meri-dukaan-backup.json';
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(url), 1000);
                  showToast('बैकअप डाउनलोड हो गया');
                }} className="btn-3d text-xs py-2.5">बैकअप डाउनलोड</button>
                <button type="button" onClick={() => { setStore(makeSeedData()); showToast('डेमो डेटा लोड हो गया'); }} className="btn-3d text-xs py-2.5">डेमो डेटा भरें</button>
              </div>
            </div>
          </div>
        )}
      </main>

      {tab === 'bill' && billMode === 'sale' && cart.length > 0 && (
        <div id="checkout-bar">
          <div>
            <div className="text-[11px] opacity-70 font-bold">{cart.length} आइटम</div>
            <div className="text-lg font-extrabold" style={{ color: 'var(--pri)' }}>{inr(totals.total)}</div>
          </div>
          <button type="button" onClick={handleCreateBill} className="btn-3d btn-pri !py-3 !px-5 text-sm">बिल बनाएँ</button>
        </div>
      )}

      <div id="nav-wrap">
        <nav id="nav">
          {[
            ['bill', 'बिल'],
            ['stock', 'स्टॉक'],
            ['buy', 'खरीद'],
            ['khata', 'उधारी'],
            ['rep', 'रिपोर्ट'],
            ['set', 'सेटिंग']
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
              <h3 className="font-extrabold text-base m-0">बारकोड स्कैनर</h3>
              <button type="button" onClick={() => setScannerOpen(false)} className="btn-3d !py-1 !px-2.5 text-xs">बंद करें</button>
            </div>
            <video ref={videoRef} playsInline muted className="w-full h-44 rounded-2xl bg-black object-cover" />
            <div className="flex gap-2">
              <input className="inp-3d flex-1" placeholder="बारकोड नंबर टाइप करें (जैसे 8900000000011)" value={manualBarcode} onChange={e => setManualBarcode(e.target.value)} />
              <button type="button" onClick={() => applyScannedBarcode(manualBarcode)} className="btn-3d btn-pri px-4 text-xs">खोजें</button>
            </div>
          </div>
        </div>
      )}

      {/* Variant Picker Drawer */}
      {variantItem && (
        <div className="drawer-backdrop" onClick={() => setVariantItem(null)}>
          <div className="bottom-drawer" onClick={e => e.stopPropagation()}>
            <div className="drawer-handle" />
            <h3 className="font-extrabold text-base mb-3">{variantItem.name} — पैक चुनें</h3>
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
              <div className="text-center font-extrabold text-base">{activeUser.shopName || 'मेरी दुकान'}</div>
              <div className="text-center text-xs text-slate-500">Bill #{activeBillModal.no} · {fmtDate(activeBillModal.date)}</div>
              <hr />
              {activeBillModal.lines.map((l, i) => (
                <div key={i} className="flex justify-between text-xs py-0.5">
                  <span>{l.name} {l.varLabel && `(${l.varLabel})`} × {l.qty}</span>
                  <b>{inr(l.qty * l.price)}</b>
                </div>
              ))}
              <hr />
              <div className="flex justify-between text-sm font-extrabold">
                <span>कुल देय</span>
                <span>{inr(activeBillModal.total)}</span>
              </div>
              {activeBillModal.total - activeBillModal.paid > 0.005 && (
                <div className="flex justify-between text-xs font-bold text-rose-600 mt-1">
                  <span>उधार बाकी</span>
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
              <button type="button" onClick={() => setActiveBillModal(null)} className="btn-3d btn-pri text-xs py-2.5">बंद करें</button>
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
              <div className="text-center text-xs text-slate-500">{fmtDate(activeReturnModal.date)} · {activeReturnModal.reason}</div>
              <hr />
              <div className="flex justify-between text-xs"><span>रिटर्न क्रेडिट</span><b>{inr(activeReturnModal.retCredit)}</b></div>
              <div className="flex justify-between text-xs"><span>एक्सचेंज राशि</span><b>{inr(activeReturnModal.exTotal)}</b></div>
              <hr />
              <div className="flex justify-between text-sm font-extrabold">
                <span>{activeReturnModal.netDiff < 0 ? 'ग्राहक को वापस दें' : (activeReturnModal.netDiff > 0 ? 'ग्राहक से अतिरिक्त लें' : 'हिसाब बराबर')}</span>
                <span>{inr(Math.abs(activeReturnModal.netDiff))}</span>
              </div>
            </div>
            <button type="button" onClick={() => setActiveReturnModal(null)} className="btn-3d btn-pri w-full mt-3 text-xs py-2.5">बंद करें</button>
          </div>
        </div>
      )}

      {/* Purchase Detail Drawer */}
      {selectedBuy && (
        <div className="drawer-backdrop" onClick={() => setSelectedBuy(null)}>
          <div className="bottom-drawer" onClick={e => e.stopPropagation()}>
            <div className="drawer-handle" />
            <h3 className="font-extrabold text-base mb-2">खरीद और सप्लायर विवरण</h3>
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between"><span className="opacity-65">आइटम</span><b>{selectedBuy.name}</b></div>
              <div className="flex justify-between"><span className="opacity-65">मात्रा × रेट</span><b>{selectedBuy.qty} × {inr(selectedBuy.cost)} = {inr(selectedBuy.qty * selectedBuy.cost)}</b></div>
              <div className="flex justify-between"><span className="opacity-65">एजेंसी</span><b>{selectedBuy.sup || '—'}</b></div>
              <div className="flex justify-between"><span className="opacity-65">संपर्क व्यक्ति</span><b>{selectedBuy.contactName || '—'}</b></div>
              <div className="flex justify-between items-center">
                <span className="opacity-65">मोबाइल</span>
                <div className="flex items-center gap-2">
                  <b>{selectedBuy.contactPhone || '—'}</b>
                  {selectedBuy.contactPhone && <a href={`tel:${selectedBuy.contactPhone}`} className="btn-3d btn-call !py-1 !px-2.5 text-xs">कॉल</a>}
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
              {selectedKhata.phone && <a href={`tel:${selectedKhata.phone}`} className="btn-3d btn-call !py-1.5 !px-3 text-xs">कॉल</a>}
            </div>
            <div className="p-3 rounded-2xl mb-3 flex justify-between items-center" style={{ background: 'var(--pri-soft)' }}>
              <span className="text-xs font-bold">कुल बाकी उधार</span>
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
                <a href={`https://wa.me/91${selectedKhata.phone}?text=${encodeURIComponent(`नमस्ते ${selectedKhata.name || ''}, ${activeUser.shopName} पर आपकी उधारी ${inr(selectedKhata.due)} बाकी है।`)}`} target="_blank" rel="noreferrer" className="btn-3d btn-wa text-xs py-2.5">WhatsApp</a>
              )}
              {selectedKhata.due > 0.5 && (
                <button type="button" onClick={() => handleSettleParty(selectedKhata)} className="btn-3d btn-pri text-xs py-2.5">चुकता करें</button>
              )}
            </div>
          </div>
        </div>
      )}

      {toastMsg && <div id="toast">{toastMsg}</div>}
    </div>
  );
}
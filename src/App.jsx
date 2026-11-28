import React, { useEffect, useMemo, useState } from 'react';
import {
  Store,
  Gem,
  Plus,
  ShoppingCart,
  Package,
  Receipt,
  BarChart3,
  Settings,
  Sun,
  Moon,
  LogOut,
  CheckCircle2,
  Trash2,
  Link2,
  Copy,
  KeyRound,
  ShieldCheck,
  UserCheck,
  Briefcase,
  UserPlus,
  ArrowLeft,
  Clock
} from 'lucide-react';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'https://meri-dukaan-backend.onrender.com').replace(/\/+$/, '');

const STORAGE_KEYS = {
  SHOPS: 'md_multi_shops_v2',
  ACTIVE_SESSION: 'md_active_session_v2',
  STORE_DATA: 'md_store_data_v2'
};

const DEFAULT_PERMISSIONS = {
  canBill: true,
  canViewItems: true,
  canManageItems: false,
  canViewSummary: false,
  canManageStaff: false
};

const DEFAULT_ITEMS = [
  { id: 'item-necklace', name: 'Necklace', price: 1499, stock: 18 },
  { id: 'item-bangles', name: 'Designer Bangles', price: 799, stock: 24 },
  { id: 'item-earrings', name: 'Jhumka Earrings', price: 549, stock: 30 },
  { id: 'item-giftbox', name: 'Bridal Gift Box', price: 999, stock: 12 }
];

const inr = (n) => '₹' + (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('en-IN');

function normalizePhone(raw) {
  return String(raw || '').replace(/\D/g, '').slice(-10);
}

function getTodayDateKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function createInitialStoreData(shopId) {
  return {
    [shopId]: {
      items: DEFAULT_ITEMS,
      bills: [],
      staff: [],
      invites: []
    }
  };
}

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function callBackend(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export default function App() {
  const [darkMode, setDarkMode] = useState(false);
  const [apiConnected, setApiConnected] = useState(false);

  const [shops, setShops] = useState(() => loadJson(STORAGE_KEYS.SHOPS, []));
  const [storeData, setStoreData] = useState(() => loadJson(STORAGE_KEYS.STORE_DATA, {}));
  const [session, setSession] = useState(() => {
    const saved = loadJson(STORAGE_KEYS.ACTIVE_SESSION, null);
    if (!saved) return null;
    if (saved.loginDateKey !== getTodayDateKey()) {
      return null;
    }
    return saved;
  });

  const [authMode, setAuthMode] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('invite')) return 'staff_invite_reg';
    return 'login';
  });

  const [loginRoleTab, setLoginRoleTab] = useState('owner');
  const [loginPhone, setLoginPhone] = useState('');
  const [loginMethod, setLoginMethod] = useState('password');
  const [loginPassword, setLoginPassword] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [enteredOtp, setEnteredOtp] = useState('');

  const [regShopName, setRegShopName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [inviteCodeInput, setInviteCodeInput] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('invite') || '';
  });
  const [staffRegPassword, setStaffRegPassword] = useState('');
  const [staffRegConfirmPassword, setStaffRegConfirmPassword] = useState('');

  const [staffNameInput, setStaffNameInput] = useState('');
  const [staffPhoneInput, setStaffPhoneInput] = useState('');
  const [staffPerms, setStaffPerms] = useState(DEFAULT_PERMISSIONS);
  const [lastCreatedInviteLink, setLastCreatedInviteLink] = useState('');

  const [tab, setTab] = useState('bill');
  const [cart, setCart] = useState([]);
  const [search, setSearch] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [discount, setDiscount] = useState(0);
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newStock, setNewStock] = useState('10');

  const [authError, setAuthError] = useState('');
  const [authInfo, setAuthInfo] = useState('');
  const [toast, setToast] = useState('');

  const notify = (msg) => {
    setToast(msg);
    window.clearTimeout(window.__mdToastTimer);
    window.__mdToastTimer = window.setTimeout(() => setToast(''), 2800);
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SHOPS, JSON.stringify(shops));
  }, [shops]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STORE_DATA, JSON.stringify(storeData));
  }, [storeData]);

  useEffect(() => {
    if (session) {
      localStorage.setItem(STORAGE_KEYS.ACTIVE_SESSION, JSON.stringify(session));
    } else {
      localStorage.removeItem(STORAGE_KEYS.ACTIVE_SESSION);
    }
  }, [session]);

  useEffect(() => {
    fetch(`${API_BASE}/api/health`)
      .then((r) => r.json())
      .then((d) => setApiConnected(Boolean(d && d.status === 'ok')))
      .catch(() => setApiConnected(false));
  }, []);

  useEffect(() => {
    if (!session) return;
    const timer = window.setInterval(() => {
      if (session.loginDateKey !== getTodayDateKey()) {
        setSession(null);
        setCart([]);
        setAuthMode('login');
        setAuthInfo('रात 12:00 बजे दैनिक ऑटो-लॉगआउट लागू हो गया है। कृपया मोबाइल नंबर से दोबारा लॉगिन करें।');
        notify('रात 12:00 AM ऑटो-लॉगआउट: कृपया दोबारा लॉगिन करें');
      }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [session]);

  const activeShop = useMemo(() => {
    if (!session) return null;
    return shops.find((s) => s.id === session.shopId) || {
      id: session.shopId,
      shopName: session.shopName,
      ownerPhone: session.phone
    };
  }, [session, shops]);

  const activeShopData = useMemo(() => {
    if (!activeShop) {
      return { items: DEFAULT_ITEMS, bills: [], staff: [], invites: [] };
    }
    return storeData[activeShop.id] || {
      items: DEFAULT_ITEMS,
      bills: [],
      staff: [],
      invites: []
    };
  }, [activeShop, storeData]);

  const currentPermissions = useMemo(() => {
    if (!session) return DEFAULT_PERMISSIONS;
    if (session.role === 'owner') {
      return {
        canBill: true,
        canViewItems: true,
        canManageItems: true,
        canViewSummary: true,
        canManageStaff: true
      };
    }
    return { ...DEFAULT_PERMISSIONS, ...(session.permissions || {}) };
  }, [session]);

  useEffect(() => {
    if (!session) return;
    if (tab === 'bill' && !currentPermissions.canBill) {
      if (currentPermissions.canViewItems) setTab('items');
      else if (currentPermissions.canViewSummary) setTab('summary');
      else setTab('settings');
    } else if (tab === 'items' && !currentPermissions.canViewItems) {
      setTab(currentPermissions.canBill ? 'bill' : 'summary');
    } else if (tab === 'summary' && !currentPermissions.canViewSummary) {
      setTab(currentPermissions.canBill ? 'bill' : 'items');
    }
  }, [session, tab, currentPermissions]);

  function updateShopBucket(shopId, updater) {
    setStoreData((prev) => {
      const current = prev[shopId] || {
        items: DEFAULT_ITEMS,
        bills: [],
        staff: [],
        invites: []
      };
      return {
        ...prev,
        [shopId]: updater(current)
      };
    });
  }

  async function handleOwnerRegister(e) {
    e.preventDefault();
    setAuthError('');
    setAuthInfo('');

    const cleanShopName = regShopName.trim();
    const cleanPhone = normalizePhone(regPhone);
    const cleanPassword = regPassword.trim();

    if (!cleanShopName) {
      return setAuthError('कृपया दुकान का नाम डालें।');
    }
    if (cleanPhone.length !== 10) {
      return setAuthError('कृपया 10 अंकों का वैध मोबाइल नंबर डालें।');
    }
    if (cleanPassword.length < 4) {
      return setAuthError('पासवर्ड कम से कम 4 अक्षरों का होना चाहिए।');
    }

    const phoneExists = shops.some((s) => normalizePhone(s.ownerPhone) === cleanPhone);
    if (phoneExists) {
      return setAuthError('यह मोबाइल नंबर पहले से रजिस्टर्ड है। कृपया Owner Login करें।');
    }

    const shopExists = shops.some(
      (s) => s.shopName.trim().toLowerCase() === cleanShopName.toLowerCase()
    );
    if (shopExists) {
      return setAuthError('यह दुकान का नाम पहले से रजिस्टर्ड है। कृपया दूसरा नाम डालें।');
    }

    let createdShopId = `shop-${Date.now()}`;
    try {
      const apiRes = await callBackend('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          shop_name: cleanShopName,
          phone: cleanPhone,
          password: cleanPassword
        })
      });
      if (apiRes?.shop?.id) {
        createdShopId = apiRes.shop.id;
      }
      setApiConnected(true);
    } catch (err) {
      if (err.message && (err.message.includes('already registered') || err.message.includes('already exists'))) {
        return setAuthError('यह मोबाइल नंबर या दुकान का नाम पहले से रजिस्टर्ड है। कृपया लॉगिन करें।');
      }
    }

    const newShop = {
      id: createdShopId,
      shopName: cleanShopName,
      ownerPhone: cleanPhone,
      ownerPassword: cleanPassword,
      createdAt: new Date().toLocaleString('en-IN')
    };

    setShops((prev) => [...prev, newShop]);
    setStoreData((prev) => ({
      ...prev,
      ...createInitialStoreData(newShop.id)
    }));

    setRegShopName('');
    setRegPhone('');
    setRegPassword('');
    setAuthMode('login');
    setLoginRoleTab('owner');
    setLoginPhone(cleanPhone);
    setAuthInfo(`"${cleanShopName}" सफलतापूर्वक रजिस्टर हो गई है। अब Owner Login से साइन-इन करें।`);
    notify('दुकान रजिस्टर हो गई');
  }

  async function handleSendOtp() {
    setAuthError('');
    setAuthInfo('');
    const cleanPhone = normalizePhone(loginPhone);
    if (cleanPhone.length !== 10) {
      return setAuthError('OTP भेजने के लिए 10 अंकों का मोबाइल नंबर डालें।');
    }

    try {
      const apiRes = await callBackend('/api/auth/otp', {
        method: 'POST',
        body: JSON.stringify({
          phone: cleanPhone,
          role: loginRoleTab
        })
      });
      setApiConnected(true);
      const otp = String(apiRes.otp || '');
      setGeneratedOtp(otp);
      setEnteredOtp(otp);
      setAuthInfo(`OTP जनरेट हो गया है (${otp})। अब Login दबाएँ।`);
      return;
    } catch {
      // Fallback to local records
    }

    if (loginRoleTab === 'owner') {
      const foundShop = shops.find((s) => normalizePhone(s.ownerPhone) === cleanPhone);
      if (!foundShop) {
        return setAuthError('यह मोबाइल नंबर किसी रजिस्टर्ड दुकान के मालिक से मेल नहीं खाता।');
      }
    } else {
      let matched = false;
      for (const s of shops) {
        const bucket = storeData[s.id];
        if (bucket?.staff?.some((st) => normalizePhone(st.phone) === cleanPhone && st.active !== false)) {
          matched = true;
          break;
        }
      }
      if (!matched) {
        return setAuthError('यह मोबाइल नंबर किसी सक्रिय स्टाफ अकाउंट से मेल नहीं खाता।');
      }
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));
    setGeneratedOtp(otp);
    setEnteredOtp(otp);
    setAuthInfo(`OTP जनरेट हो गया है (${otp})। अब Login दबाएँ।`);
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setAuthError('');
    setAuthInfo('');

    const cleanPhone = normalizePhone(loginPhone);
    if (cleanPhone.length !== 10) {
      return setAuthError('कृपया 10 अंकों का मोबाइल नंबर डालें।');
    }

    try {
      const apiRes = await callBackend('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          phone: cleanPhone,
          role: loginRoleTab,
          method: loginMethod,
          password: loginPassword,
          otp: enteredOtp
        })
      });
      setApiConnected(true);
      if (apiRes?.session) {
        const sessWithToken = { ...apiRes.session, token: apiRes.token || '' };
        setSession(sessWithToken);
        setShops((prev) => {
          if (prev.some((s) => s.id === sessWithToken.shopId)) return prev;
          return [
            ...prev,
            {
              id: sessWithToken.shopId,
              shopName: sessWithToken.shopName,
              ownerPhone: sessWithToken.phone,
              ownerPassword: loginPassword,
              createdAt: new Date().toLocaleString('en-IN')
            }
          ];
        });
        setStoreData((prev) => ({
          ...createInitialStoreData(sessWithToken.shopId),
          ...prev
        }));
        setTab('bill');
        setLoginPassword('');
        setGeneratedOtp('');
        setEnteredOtp('');
        notify(`${sessWithToken.shopName} में लॉगिन सफल (आज रात 12:00 AM तक वैध)`);
        return;
      }
    } catch (apiErr) {
      if (apiErr.message && (apiErr.message.includes('Invalid') || apiErr.message.includes('expired'))) {
        return setAuthError(apiErr.message);
      }
    }

    if (loginRoleTab === 'owner') {
      const foundShop = shops.find((s) => normalizePhone(s.ownerPhone) === cleanPhone);
      if (!foundShop) {
        return setAuthError('यह मोबाइल नंबर रजिस्टर्ड नहीं है। Owner Login के नीचे Register New Shop से रजिस्टर करें।');
      }

      if (loginMethod === 'password') {
        if (foundShop.ownerPassword !== loginPassword) {
          return setAuthError('गलत पासवर्ड। सही पासवर्ड डालें या OTP Login चुनें।');
        }
      } else {
        if (!generatedOtp || enteredOtp.trim() !== generatedOtp) {
          return setAuthError('कृपया सही OTP डालें (पहले Send OTP दबाएँ)।');
        }
      }

      setSession({
        role: 'owner',
        shopId: foundShop.id,
        shopName: foundShop.shopName,
        phone: foundShop.ownerPhone,
        userName: 'Owner',
        permissions: {
          canBill: true,
          canViewItems: true,
          canManageItems: true,
          canViewSummary: true,
          canManageStaff: true
        },
        loginDateKey: getTodayDateKey(),
        loginAt: new Date().toLocaleString('en-IN')
      });
      setTab('bill');
      setLoginPassword('');
      setGeneratedOtp('');
      setEnteredOtp('');
      notify(`${foundShop.shopName} में लॉगिन सफल`);
      return;
    }

    let foundShop = null;
    let foundStaff = null;

    for (const s of shops) {
      const bucket = storeData[s.id];
      const staffMember = bucket?.staff?.find(
        (st) => normalizePhone(st.phone) === cleanPhone && st.active !== false
      );
      if (staffMember) {
        foundShop = s;
        foundStaff = staffMember;
        break;
      }
    }

    if (!foundShop || !foundStaff) {
      return setAuthError('स्टाफ मोबाइल नंबर नहीं मिला। मालिक से इन्वाइट लिंक लेकर पासवर्ड सेट करें।');
    }

    if (!foundStaff.password) {
      return setAuthError('इस स्टाफ नंबर का पासवर्ड अभी सेट नहीं हुआ है।');
    }

    if (loginMethod === 'password') {
      if (foundStaff.password !== loginPassword) {
        return setAuthError('गलत स्टाफ पासवर्ड।');
      }
    } else {
      if (!generatedOtp || enteredOtp.trim() !== generatedOtp) {
        return setAuthError('कृपया सही OTP डालें (पहले Send OTP दबाएँ)।');
      }
    }

    setSession({
      role: 'staff',
      shopId: foundShop.id,
      shopName: foundShop.shopName,
      phone: foundStaff.phone,
      userName: foundStaff.name,
      permissions: { ...DEFAULT_PERMISSIONS, ...(foundStaff.permissions || {}) },
      loginDateKey: getTodayDateKey(),
      loginAt: new Date().toLocaleString('en-IN')
    });
    setTab('bill');
    setLoginPassword('');
    setGeneratedOtp('');
    setEnteredOtp('');
    notify(`${foundStaff.name} (${foundShop.shopName}) लॉगिन सफल`);
  }

  async function handleCreateStaffInvite(e) {
    e.preventDefault();
    if (!activeShop) return;
    if (!currentPermissions.canManageStaff) {
      return notify('आपको Staff Invite Link बनाने का अधिकार नहीं है');
    }

    const cleanName = staffNameInput.trim();
    const cleanPhone = normalizePhone(staffPhoneInput);

    if (!cleanName) {
      return notify('कृपया स्टाफ का नाम डालें');
    }
    if (cleanPhone.length !== 10) {
      return notify('कृपया स्टाफ का 10 अंकों का मोबाइल नंबर डालें');
    }
    if (normalizePhone(activeShop.ownerPhone) === cleanPhone) {
      return notify('यह नंबर दुकान मालिक का है, किसी अलग स्टाफ नंबर का उपयोग करें');
    }

    const alreadyStaff = (activeShopData.staff || []).some(
      (st) => normalizePhone(st.phone) === cleanPhone
    );
    if (alreadyStaff) {
      return notify('यह स्टाफ मोबाइल नंबर इस दुकान में पहले से जुड़ा है');
    }

    let code = `INV-${activeShop.id.slice(-5).toUpperCase()}-${cleanPhone}-${Math.floor(100 + Math.random() * 900)}`;

    if (session?.token) {
      try {
        const apiRes = await callBackend('/api/auth/staff/invite', {
          method: 'POST',
          headers: { Authorization: `Bearer ${session.token}` },
          body: JSON.stringify({
            name: cleanName,
            phone: cleanPhone,
            permissions: staffPerms
          })
        });
        if (apiRes?.inviteCode) code = apiRes.inviteCode;
      } catch {
        // Fallback to local code
      }
    }

    const inviteObj = {
      code,
      shopId: activeShop.id,
      shopName: activeShop.shopName,
      staffName: cleanName,
      staffPhone: cleanPhone,
      permissions: { ...staffPerms },
      used: false,
      createdAt: new Date().toLocaleString('en-IN')
    };

    updateShopBucket(activeShop.id, (bucket) => ({
      ...bucket,
      invites: [inviteObj, ...(bucket.invites || [])]
    }));

    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    const shareLink = `${baseUrl}?invite=${encodeURIComponent(code)}`;
    setLastCreatedInviteLink(shareLink);
    setStaffNameInput('');
    setStaffPhoneInput('');
    setStaffPerms(DEFAULT_PERMISSIONS);
    notify('स्टाफ इन्वाइट लिंक Settings में तैयार हो गई है');
  }

  async function handleStaffInviteRegister(e) {
    e.preventDefault();
    setAuthError('');
    setAuthInfo('');

    const cleanCode = inviteCodeInput.trim();
    const pass = staffRegPassword.trim();
    const confirm = staffRegConfirmPassword.trim();

    if (!cleanCode) {
      return setAuthError('कृपया इन्वाइट कोड या लिंक डालें।');
    }
    if (pass.length < 4) {
      return setAuthError('पासवर्ड कम से कम 4 अक्षरों का रखें।');
    }
    if (pass !== confirm) {
      return setAuthError('दोनों पासवर्ड एक जैसे होने चाहिए।');
    }

    try {
      const apiRes = await callBackend('/api/auth/staff/register', {
        method: 'POST',
        body: JSON.stringify({
          inviteCode: cleanCode,
          password: pass
        })
      });
      setApiConnected(true);
      if (apiRes?.staff) {
        setInviteCodeInput('');
        setStaffRegPassword('');
        setStaffRegConfirmPassword('');
        setAuthMode('login');
        setLoginRoleTab('staff');
        setLoginPhone(apiRes.staff.phone || '');
        setAuthInfo(
          `${apiRes.staff.name}, आपका स्टाफ पासवर्ड सेट हो गया है। अब Staff Login में मोबाइल नंबर व पासवर्ड डालें।`
        );
        notify('स्टाफ रजिस्ट्रेशन पूरा हुआ');
        return;
      }
    } catch (apiErr) {
      if (apiErr.message && (apiErr.message.includes('Invalid') || apiErr.message.includes('already used'))) {
        return setAuthError(apiErr.message);
      }
    }

    let matchedShop = null;
    let matchedInvite = null;

    for (const s of shops) {
      const bucket = storeData[s.id];
      const inv = bucket?.invites?.find((item) => item.code === cleanCode);
      if (inv) {
        matchedShop = s;
        matchedInvite = inv;
        break;
      }
    }

    if (!matchedShop || !matchedInvite) {
      return setAuthError('अमान्य इन्वाइट कोड। मालिक से सही इन्वाइट लिंक लें।');
    }

    if (matchedInvite.used) {
      return setAuthError('यह इन्वाइट लिंक पहले ही उपयोग हो चुकी है। कृपया Staff Login करें।');
    }

    const newStaffMember = {
      id: `staff-${Date.now()}`,
      name: matchedInvite.staffName,
      phone: matchedInvite.staffPhone,
      password: pass,
      permissions: { ...DEFAULT_PERMISSIONS, ...(matchedInvite.permissions || {}) },
      active: true,
      joinedAt: new Date().toLocaleString('en-IN')
    };

    updateShopBucket(matchedShop.id, (bucket) => ({
      ...bucket,
      staff: [newStaffMember, ...(bucket.staff || [])],
      invites: (bucket.invites || []).map((inv) =>
        inv.code === cleanCode ? { ...inv, used: true } : inv
      )
    }));

    setInviteCodeInput('');
    setStaffRegPassword('');
    setStaffRegConfirmPassword('');
    setAuthMode('login');
    setLoginRoleTab('staff');
    setLoginPhone(matchedInvite.staffPhone);
    setAuthInfo(
      `${matchedInvite.staffName}, "${matchedShop.shopName}" के लिए आपका पासवर्ड सेट हो गया है। अब Staff Login करें।`
    );
    notify('स्टाफ रजिस्ट्रेशन पूरा हुआ');
  }

  function handleLogout() {
    setSession(null);
    setCart([]);
    setAuthMode('login');
    notify('लॉगआउट हो गया');
  }

  const necklaceItem = useMemo(() => {
    const list = activeShopData.items || DEFAULT_ITEMS;
    return list.find((i) => i.name.toLowerCase() === 'necklace') || list[0] || DEFAULT_ITEMS[0];
  }, [activeShopData.items]);

  const filteredItems = useMemo(() => {
    const list = activeShopData.items || [];
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter((i) => i.name.toLowerCase().includes(q));
  }, [activeShopData.items, search]);

  function addToCart(item) {
    if (!currentPermissions.canBill) {
      return notify('बिल बनाने का एक्सेस उपलब्ध नहीं है');
    }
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
          price: Number(item.price ?? item.selling_price) || 0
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

  async function handleAddItem(e) {
    e.preventDefault();
    if (!activeShop) return;
    if (!currentPermissions.canManageItems) {
      return notify('नया आइटम जोड़ने का एक्सेस नहीं है');
    }
    const trimmed = newName.trim();
    const priceNum = Number(newPrice);
    const stockNum = Number(newStock) || 0;
    if (!trimmed || Number.isNaN(priceNum) || priceNum <= 0) {
      return notify('सही आइटम का नाम और कीमत डालें');
    }

    let itemId = `item-${Date.now()}`;
    if (session?.token) {
      try {
        const apiRes = await callBackend('/api/items', {
          method: 'POST',
          headers: { Authorization: `Bearer ${session.token}` },
          body: JSON.stringify({
            name: trimmed,
            selling_price: priceNum,
            stock: stockNum
          })
        });
        if (apiRes?.item?.id) itemId = apiRes.item.id;
      } catch {
        // Fallback
      }
    }

    const created = {
      id: itemId,
      name: trimmed,
      price: priceNum,
      stock: stockNum
    };
    updateShopBucket(activeShop.id, (bucket) => ({
      ...bucket,
      items: [created, ...(bucket.items || [])]
    }));
    setNewName('');
    setNewPrice('');
    setNewStock('10');
    notify(`${created.name} ${activeShop.shopName} में जोड़ा गया`);
  }

  async function handleSaveBill() {
    if (!activeShop) return;
    if (!currentPermissions.canBill) {
      return notify('बिल सेव करने का एक्सेस नहीं है');
    }
    if (!cart.length) {
      return notify('पहले बिल में कम से कम एक आइटम जोड़ें');
    }

    const existingBills = activeShopData.bills || [];
    const bill = {
      id: `bill-${Date.now()}`,
      billNo: existingBills.length + 1,
      customerName: customerName.trim() || 'Walk-in Customer',
      customerPhone: customerPhone.trim(),
      paymentMode,
      createdBy: `${session.userName} (${session.role === 'owner' ? 'Owner' : 'Staff'})`,
      lines: cart,
      subTotal,
      discount: Number(discount) || 0,
      total: netTotal,
      createdAt: new Date().toLocaleString('en-IN')
    };

    if (session?.token) {
      try {
        await callBackend('/api/bills', {
          method: 'POST',
          headers: { Authorization: `Bearer ${session.token}` },
          body: JSON.stringify({
            lines: cart,
            sub_total: subTotal,
            discount: Number(discount) || 0,
            total: netTotal,
            paid: netTotal,
            customer_name: bill.customerName,
            customer_phone: bill.customerPhone,
            payment_mode: paymentMode
          })
        });
      } catch {
        // Fallback
      }
    }

    updateShopBucket(activeShop.id, (bucket) => ({
      ...bucket,
      items: (bucket.items || []).map((item) => {
        const bought = cart.find((c) => c.itemId === item.id);
        if (!bought) return item;
        return { ...item, stock: Math.max(0, Number(item.stock) - Number(bought.qty)) };
      }),
      bills: [bill, ...(bucket.bills || [])]
    }));

    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setDiscount(0);
    notify(`Bill #${bill.billNo} (${activeShop.shopName}) सेव हो गया`);
  }

  function toggleStaffActive(staffId) {
    if (!activeShop || !currentPermissions.canManageStaff) return;
    updateShopBucket(activeShop.id, (bucket) => ({
      ...bucket,
      staff: (bucket.staff || []).map((st) =>
        st.id === staffId ? { ...st, active: st.active === false ? true : false } : st
      )
    }));
    notify('स्टाफ स्टेटस अपडेट हुआ');
  }

  const totalSales = useMemo(
    () => (activeShopData.bills || []).reduce((sum, b) => sum + Number(b.total || 0), 0),
    [activeShopData.bills]
  );

  if (!session || !activeShop) {
    return (
      <>
        <header className="app-header">
          <Store size={22} />
          <div className="header-title-wrap">
            <b>Meri Dukaan</b>
            <small>{apiConnected ? 'Connected' : 'Ready'} • Daily 12:00 AM Auto-Logout</small>
          </div>
          <button className="hdr-icon-btn" onClick={() => setDarkMode((d) => !d)} title="Theme">
            {darkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </header>

        <main className="main-wrap">
          <div className="auth-hero-banner">
            <span className="center-item-badge" style={{ margin: '0 auto 8px' }}>
              <Store size={26} />
            </span>
            <b style={{ fontSize: 19, display: 'block' }}>Meri Dukaan</b>
            <div className="muted" style={{ marginTop: 4 }}>
              हर दुकान के लिए अलग खाता, स्टाफ एक्सेस और रात 12:00 AM ऑटो-लॉगआउट
            </div>
          </div>

          <div className="card-3d">
            {authMode === 'login' && (
              <>
                <div className="auth-role-switch" role="tablist" aria-label="Account Type Toggle">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={loginRoleTab === 'owner'}
                    className={`auth-role-btn ${loginRoleTab === 'owner' ? 'active' : ''}`}
                    onClick={() => {
                      setLoginRoleTab('owner');
                      setAuthError('');
                      setAuthInfo('');
                      setGeneratedOtp('');
                    }}
                  >
                    <UserCheck size={16} />
                    <span>Owner Login</span>
                  </button>

                  <button
                    type="button"
                    role="tab"
                    aria-selected={loginRoleTab === 'staff'}
                    className={`auth-role-btn ${loginRoleTab === 'staff' ? 'active' : ''}`}
                    onClick={() => {
                      setLoginRoleTab('staff');
                      setAuthError('');
                      setAuthInfo('');
                      setGeneratedOtp('');
                    }}
                  >
                    <Briefcase size={16} />
                    <span>Staff Login</span>
                  </button>
                </div>

                {authError && <div className="err-text" style={{ marginBottom: 10 }}>{authError}</div>}
                {authInfo && <div className="ok-text" style={{ marginBottom: 10 }}>{authInfo}</div>}

                <form className="grid-gap" onSubmit={handleLoginSubmit}>
                  <input
                    className="input-field"
                    type="tel"
                    placeholder={
                      loginRoleTab === 'owner'
                        ? 'दुकान मालिक का मोबाइल नंबर (10 अंक)'
                        : 'स्टाफ का मोबाइल नंबर (10 अंक)'
                    }
                    value={loginPhone}
                    onChange={(e) => setLoginPhone(e.target.value)}
                    required
                  />

                  <div className="grid-2">
                    <button
                      type="button"
                      className={`btn btn-sm ${loginMethod === 'password' ? 'btn-pri' : ''}`}
                      onClick={() => setLoginMethod('password')}
                    >
                      Password Login
                    </button>
                    <button
                      type="button"
                      className={`btn btn-sm ${loginMethod === 'otp' ? 'btn-pri' : ''}`}
                      onClick={() => setLoginMethod('otp')}
                    >
                      OTP Login
                    </button>
                  </div>

                  {loginMethod === 'password' ? (
                    <input
                      className="input-field"
                      type="password"
                      placeholder="पासवर्ड डालें (Password)"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      required
                    />
                  ) : (
                    <>
                      <button type="button" className="btn" onClick={handleSendOtp}>
                        <KeyRound size={15} />
                        <span>Send OTP to Mobile</span>
                      </button>
                      <input
                        className="input-field"
                        type="text"
                        placeholder="6-digit OTP डालें"
                        value={enteredOtp}
                        onChange={(e) => setEnteredOtp(e.target.value)}
                        required
                      />
                    </>
                  )}

                  <button className="btn btn-pri" type="submit">
                    {loginRoleTab === 'owner' ? 'Login as Owner' : 'Login as Staff'}
                  </button>
                </form>

                {loginRoleTab === 'owner' && (
                  <div style={{ marginTop: 12 }}>
                    <button
                      type="button"
                      className="btn-link-subtle"
                      onClick={() => {
                        setAuthMode('owner_register');
                        setAuthError('');
                        setAuthInfo('');
                      }}
                    >
                      <UserPlus size={16} />
                      <span>नया दुकानदार हैं? Register New Shop</span>
                    </button>
                  </div>
                )}

                {loginRoleTab === 'staff' && (
                  <div style={{ marginTop: 12 }}>
                    <button
                      type="button"
                      className="btn-link-subtle"
                      onClick={() => {
                        setAuthMode('staff_invite_reg');
                        setAuthError('');
                        setAuthInfo('');
                      }}
                    >
                      <Link2 size={16} />
                      <span>Invite Link से Staff Password सेट करें</span>
                    </button>
                  </div>
                )}

                <div className="muted" style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={14} />
                  <span>रोज़ रात 12:00 AM बजे सत्र अपने-आप लॉगआउट हो जाता है।</span>
                </div>
              </>
            )}

            {authMode === 'owner_register' && (
              <>
                <div className="section-hd">
                  <span className="section-hd-left">
                    <span className="icon-badge"><UserPlus size={17} /></span>
                    <span>New Shop Registration</span>
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setAuthMode('login');
                      setLoginRoleTab('owner');
                      setAuthError('');
                    }}
                  >
                    <ArrowLeft size={14} />
                    <span>Owner Login</span>
                  </button>
                </div>

                {authError && <div className="err-text" style={{ marginBottom: 10 }}>{authError}</div>}
                {authInfo && <div className="ok-text" style={{ marginBottom: 10 }}>{authInfo}</div>}

                <form className="grid-gap" onSubmit={handleOwnerRegister}>
                  <input
                    className="input-field"
                    type="text"
                    placeholder="दुकान का नाम (Unique Shop Name)"
                    value={regShopName}
                    onChange={(e) => setRegShopName(e.target.value)}
                    required
                  />
                  <input
                    className="input-field"
                    type="tel"
                    placeholder="मोबाइल नंबर (Unique 10-digit Mobile)"
                    value={regPhone}
                    onChange={(e) => setRegPhone(e.target.value)}
                    required
                  />
                  <input
                    className="input-field"
                    type="password"
                    placeholder="पासवर्ड बनाएँ (Password)"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    required
                  />
                  <button className="btn btn-pri" type="submit">
                    Register Shop
                  </button>
                </form>
              </>
            )}

            {authMode === 'staff_invite_reg' && (
              <>
                <div className="section-hd">
                  <span className="section-hd-left">
                    <span className="icon-badge"><Link2 size={17} /></span>
                    <span>Staff Invite Registration</span>
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => {
                      setAuthMode('login');
                      setLoginRoleTab('staff');
                      setAuthError('');
                    }}
                  >
                    <ArrowLeft size={14} />
                    <span>Staff Login</span>
                  </button>
                </div>

                {authError && <div className="err-text" style={{ marginBottom: 10 }}>{authError}</div>}
                {authInfo && <div className="ok-text" style={{ marginBottom: 10 }}>{authInfo}</div>}

                <form className="grid-gap" onSubmit={handleStaffInviteRegister}>
                  <input
                    className="input-field"
                    type="text"
                    placeholder="Invite Code (INV-...)"
                    value={inviteCodeInput}
                    onChange={(e) => setInviteCodeInput(e.target.value)}
                    required
                  />
                  <input
                    className="input-field"
                    type="password"
                    placeholder="अपना नया पासवर्ड बनाएँ (Password)"
                    value={staffRegPassword}
                    onChange={(e) => setStaffRegPassword(e.target.value)}
                    required
                  />
                  <input
                    className="input-field"
                    type="password"
                    placeholder="पासवर्ड दोबारा डालें (Confirm Password)"
                    value={staffRegConfirmPassword}
                    onChange={(e) => setStaffRegConfirmPassword(e.target.value)}
                    required
                  />
                  <button className="btn btn-pri" type="submit">
                    Complete Staff Registration
                  </button>
                </form>
              </>
            )}
          </div>
        </main>

        {toast && (
          <div className="toast-banner">
            <CheckCircle2 size={16} />
            <span>{toast}</span>
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <header className="app-header">
        <Store size={22} />
        <div className="header-title-wrap">
          <b>{activeShop.shopName}</b>
          <small>
            {session.role === 'owner' ? 'Owner' : `Staff: ${session.userName}`} • {apiConnected ? 'API Live' : API_BASE}
          </small>
        </div>
        <button className="hdr-icon-btn" onClick={() => setDarkMode((d) => !d)} title="Theme">
          {darkMode ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <button className="hdr-icon-btn" onClick={handleLogout} title="Logout">
          <LogOut size={16} />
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
            <div className="center-item-price">{inr(necklaceItem.price ?? necklaceItem.selling_price)}</div>
            {currentPermissions.canBill && (
              <button className="btn btn-pri" style={{ width: '100%' }} onClick={() => addToCart(necklaceItem)}>
                <Plus size={16} />
                <span>Add Necklace to Bill</span>
              </button>
            )}
          </div>
        </div>

        {tab === 'bill' && currentPermissions.canBill && (
          <>
            <div className="card-3d">
              <div className="section-hd">
                <span className="section-hd-left">
                  <span className="icon-badge"><ShoppingCart size={17} /></span>
                  <span>Current Bill ({activeShop.shopName})</span>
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

            {(activeShopData.bills || []).length > 0 && (
              <div className="card-3d">
                <div className="section-hd">
                  <span className="section-hd-left">
                    <span className="icon-badge"><Receipt size={17} /></span>
                    <span>Recent Bills ({activeShop.shopName})</span>
                  </span>
                  <span className="muted">{activeShopData.bills.length} saved</span>
                </div>
                {activeShopData.bills.slice(0, 5).map((b) => (
                  <div key={b.id} className="list-row">
                    <div>
                      <b>Bill #{b.billNo} • {b.customerName}</b>
                      <div className="muted">{b.createdAt} • {b.paymentMode} • {b.createdBy}</div>
                    </div>
                    <b>{inr(b.total)}</b>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {tab === 'items' && currentPermissions.canViewItems && (
          <>
            {currentPermissions.canManageItems && (
              <div className="card-3d">
                <div className="section-hd">
                  <span className="section-hd-left">
                    <span className="icon-badge"><Plus size={17} /></span>
                    <span>Add New Item ({activeShop.shopName})</span>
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
                  <button className="btn btn-pri" type="submit">Add to {activeShop.shopName}</button>
                </form>
              </div>
            )}

            <div className="card-3d">
              <div className="section-hd">
                <span className="section-hd-left">
                  <span className="icon-badge"><Package size={17} /></span>
                  <span>Store Items ({activeShop.shopName})</span>
                </span>
              </div>
              <div style={{ marginBottom: 8 }}>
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
                    <div className="muted">{inr(item.price ?? item.selling_price)} • Stock: {item.stock}</div>
                  </div>
                  {currentPermissions.canBill && (
                    <button className="btn btn-sm btn-pri" onClick={() => addToCart(item)}>
                      + Bill
                    </button>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'summary' && currentPermissions.canViewSummary && (
          <div className="card-3d">
            <div className="section-hd">
              <span className="section-hd-left">
                <span className="icon-badge"><BarChart3 size={17} /></span>
                <span>Store Summary ({activeShop.shopName})</span>
              </span>
            </div>
            <div className="kpi-grid">
              <div className="kpi-box">
                <span className="muted">Total Sales</span>
                <b>{inr(totalSales)}</b>
              </div>
              <div className="kpi-box">
                <span className="muted">Bills Created</span>
                <b>{(activeShopData.bills || []).length}</b>
              </div>
              <div className="kpi-box">
                <span className="muted">Total Items</span>
                <b>{(activeShopData.items || []).length}</b>
              </div>
              <div className="kpi-box">
                <span className="muted">Active Shop</span>
                <b style={{ fontSize: 14 }}>{activeShop.shopName}</b>
              </div>
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <>
            <div className="card-3d">
              <div className="section-hd">
                <span className="section-hd-left">
                  <span className="icon-badge"><Settings size={17} /></span>
                  <span>Shop &amp; App Settings ({activeShop.shopName})</span>
                </span>
              </div>
              <div className="list-row">
                <div>
                  <b>Dark Mode Theme</b>
                  <div className="muted">मोबाइल स्क्रीन के लिए लाइट या डार्क थीम चुनें</div>
                </div>
                <button className="btn btn-sm" onClick={() => setDarkMode((d) => !d)}>
                  {darkMode ? 'Light Mode' : 'Dark Mode'}
                </button>
              </div>
              <div className="list-row">
                <div>
                  <b>Daily Auto-Logout</b>
                  <div className="muted">हर दिन रात 12:00 AM बजे ऑटो-लॉगआउट सक्रिय है</div>
                </div>
                <span className="ok-text">Active</span>
              </div>
              <div className="list-row">
                <div>
                  <b>Current Session</b>
                  <div className="muted">
                    {session.role === 'owner' ? 'Owner' : `Staff: ${session.userName}`} ({session.phone})
                  </div>
                </div>
                <button className="btn btn-sm" onClick={handleLogout}>
                  Logout
                </button>
              </div>
            </div>

            {currentPermissions.canManageStaff && (
              <>
                <div className="card-3d">
                  <div className="section-hd">
                    <span className="section-hd-left">
                      <span className="icon-badge"><Link2 size={17} /></span>
                      <span>Staff Invite Link &amp; Rights</span>
                    </span>
                  </div>
                  <form className="grid-gap" onSubmit={handleCreateStaffInvite}>
                    <input
                      className="input-field"
                      placeholder="स्टाफ का नाम (Staff Name)"
                      value={staffNameInput}
                      onChange={(e) => setStaffNameInput(e.target.value)}
                      required
                    />
                    <input
                      className="input-field"
                      type="tel"
                      placeholder="स्टाफ मोबाइल नंबर (10 digits)"
                      value={staffPhoneInput}
                      onChange={(e) => setStaffPhoneInput(e.target.value)}
                      required
                    />

                    <div className="muted" style={{ marginTop: 4 }}>Staff Access / Rights Toggles:</div>
                    <label className="toggle-row">
                      <span>Billing Access (बिल बनाना)</span>
                      <input
                        type="checkbox"
                        checked={staffPerms.canBill}
                        onChange={(e) => setStaffPerms((p) => ({ ...p, canBill: e.target.checked }))}
                      />
                    </label>
                    <label className="toggle-row">
                      <span>View Items &amp; Stock (आइटम देखना)</span>
                      <input
                        type="checkbox"
                        checked={staffPerms.canViewItems}
                        onChange={(e) => setStaffPerms((p) => ({ ...p, canViewItems: e.target.checked }))}
                      />
                    </label>
                    <label className="toggle-row">
                      <span>Add / Manage Items (नया आइटम जोड़ना)</span>
                      <input
                        type="checkbox"
                        checked={staffPerms.canManageItems}
                        onChange={(e) => setStaffPerms((p) => ({ ...p, canManageItems: e.target.checked }))}
                      />
                    </label>
                    <label className="toggle-row">
                      <span>View Summary &amp; Sales (सेल्स समरी देखना)</span>
                      <input
                        type="checkbox"
                        checked={staffPerms.canViewSummary}
                        onChange={(e) => setStaffPerms((p) => ({ ...p, canViewSummary: e.target.checked }))}
                      />
                    </label>
                    <label className="toggle-row">
                      <span>Manage Staff &amp; Invite Link</span>
                      <input
                        type="checkbox"
                        checked={staffPerms.canManageStaff}
                        onChange={(e) => setStaffPerms((p) => ({ ...p, canManageStaff: e.target.checked }))}
                      />
                    </label>

                    <button className="btn btn-pri" type="submit">
                      Generate Staff Invite Link
                    </button>
                  </form>

                  {lastCreatedInviteLink && (
                    <div className="invite-box">
                      <div className="muted">Share this Staff Invite Link:</div>
                      <div style={{ marginTop: 4 }}><b>{lastCreatedInviteLink}</b></div>
                      <button
                        type="button"
                        className="btn btn-sm btn-pri"
                        style={{ marginTop: 8 }}
                        onClick={() => {
                          navigator.clipboard?.writeText(lastCreatedInviteLink);
                          notify('Staff Invite Link कॉपी हो गई');
                        }}
                      >
                        <Copy size={14} />
                        <span>Copy Staff Invite Link</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="card-3d">
                  <div className="section-hd">
                    <span className="section-hd-left">
                      <span className="icon-badge"><ShieldCheck size={17} /></span>
                      <span>Staff Members ({activeShop.shopName})</span>
                    </span>
                  </div>
                  {(activeShopData.staff || []).length === 0 ? (
                    <div className="muted">अभी कोई स्टाफ नहीं जुड़ा है।</div>
                  ) : (
                    activeShopData.staff.map((st) => (
                      <div key={st.id} className="list-row">
                        <div>
                          <b>{st.name} ({st.phone})</b>
                          <div className="muted">
                            Bill: {st.permissions?.canBill ? 'Yes' : 'No'} • Items: {st.permissions?.canViewItems ? 'Yes' : 'No'} • Add Item: {st.permissions?.canManageItems ? 'Yes' : 'No'} • Summary: {st.permissions?.canViewSummary ? 'Yes' : 'No'}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-sm"
                          onClick={() => toggleStaffActive(st.id)}
                        >
                          {st.active === false ? 'Disabled' : 'Active'}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </>
        )}
      </main>

      <nav className="bottom-nav">
        {currentPermissions.canBill && (
          <button className={tab === 'bill' ? 'on' : ''} onClick={() => setTab('bill')}>
            <Receipt size={20} />
            <span>Bill</span>
          </button>
        )}
        {currentPermissions.canViewItems && (
          <button className={tab === 'items' ? 'on' : ''} onClick={() => setTab('items')}>
            <Package size={20} />
            <span>Items</span>
          </button>
        )}
        {currentPermissions.canViewSummary && (
          <button className={tab === 'summary' ? 'on' : ''} onClick={() => setTab('summary')}>
            <BarChart3 size={20} />
            <span>Summary</span>
          </button>
        )}
        <button className={tab === 'settings' ? 'on' : ''} onClick={() => setTab('settings')}>
          <Settings size={20} />
          <span>Settings</span>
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
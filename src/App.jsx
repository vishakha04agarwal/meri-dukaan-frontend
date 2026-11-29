// === MERI DUKAAN AUDIO POLISH START ===
import "./lib/dukaanAudio.js";
// === MERI DUKAAN AUDIO POLISH END ===
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Receipt, Boxes, ShoppingBag, BookOpen, BarChart3, Settings, Globe, Sun, Moon, Palette, LogOut, RefreshCw } from 'lucide-react';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'https://meri-dukaan-backend.onrender.com').replace(/\/+$/, '');
const TOKEN_KEY = 'meridukaan_token_v1';
const SESSION_KEY = 'meridukaan_session_v1';
const LOCAL_DATA_KEY = 'meridukaan_pos_data_v1';

const PALS = [
  ['\u0915\u0947\u0938\u0930\u0940', '#ff6b00', '#ff9e00', 'rgba(255, 107, 0, 0.30)'],
  ['\u0928\u0940\u0932\u093e', '#2563eb', '#06b6d4', 'rgba(37, 99, 235, 0.30)'],
  ['\u0917\u0941\u0932\u093e\u092c\u0940', '#e11d74', '#ff7a59', 'rgba(225, 29, 116, 0.30)'],
  ['\u092c\u0948\u0902\u0917\u0928\u0940', '#7c3aed', '#ec4899', 'rgba(124, 58, 237, 0.30)'],
  ['\u092b\u093f\u0930\u094b\u095b\u0940', '#0d9488', '#84cc16', 'rgba(13, 148, 136, 0.30)']
];

const PERM_LIST = [
  ['sell', '\u092c\u093f\u0932 \u092c\u0928\u093e\u0928\u093e'],
  ['viewStock', '\u0938\u094d\u091f\u0949\u0915 \u0926\u0947\u0916\u0928\u093e'],
  ['editStock', '\u0938\u094d\u091f\u0949\u0915 \u091c\u094b\u095c\u0928\u093e \u0935 \u092c\u0926\u0932\u0928\u093e'],
  ['buy', '\u0916\u0930\u0940\u0926 \u0926\u0930\u094d\u091c \u0915\u0930\u0928\u093e'],
  ['viewKhata', '\u0909\u0927\u093e\u0930\u0940 \u0926\u0947\u0916\u0928\u093e'],
  ['addUdhar', '\u0909\u0927\u093e\u0930\u0940 \u092a\u0930 \u092c\u093f\u0932'],
  ['collect', '\u0909\u0927\u093e\u0930\u0940 \u0935\u0938\u0942\u0932\u0940'],
  ['sendKhata', 'QR \u0935 WhatsApp \u092d\u0947\u091c\u0928\u093e'],
  ['disc', '\u0921\u093f\u0938\u094d\u0915\u093e\u0909\u0902\u091f \u0926\u0947\u0928\u093e'],
  ['report', '\u0930\u093f\u092a\u094b\u0930\u094d\u091f \u0935 \u0917\u0932\u094d\u0932\u093e']
];

const DEFAULT_PERM = {
  sell: true, viewStock: true, editStock: false, buy: false,
  viewKhata: true, addUdhar: true, collect: false, sendKhata: true,
  disc: true, report: false
};

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const normPhone = p => String(p || '').replace(/\D/g, '').slice(-10);
const isValidPhone = p => /^[6-9]\d{9}$/.test(normPhone(p));
const inr = n => '\u20b9' + (Math.round((+n || 0) * 100) / 100).toLocaleString('en-IN');
const fmt = n => (Math.round((+n || 0) * 100) / 100).toLocaleString('en-IN');
const fmtDate = ts => new Date(ts).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function buildQrDataUrl(upiId, payeeName, amount, note) {
  if (!upiId || typeof window.qrcode !== 'function') return '';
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



function onlyTenDigits(val) {
  return String(val ?? '').replace(/[^0-9]/g, '').slice(0, 10);
}

function isValidTenDigitPhone(val) {
  return /^\d{10}$/.test(String(val ?? '').trim());
}

function validateStrongPassword(pw) {
  const s = String(pw ?? '');
  if (s.length < 8) return 'पासवर्ड कम से कम 8 अक्षर का होना चाहिए';
  if (!/[a-z]/.test(s)) return 'पासवर्ड में कम से कम 1 छोटा अक्षर (a-z) ज़रूरी है';
  if (!/[A-Z]/.test(s)) return 'पासवर्ड में कम से कम 1 बड़ा अक्षर (A-Z) ज़रूरी है';
  if (!/[0-9]/.test(s)) return 'पासवर्ड में कम से कम 1 अंक (0-9) ज़रूरी है';
  if (!/[^A-Za-z0-9]/.test(s)) return 'पासवर्ड में कम से कम 1 स्पेशल कैरेक्टर (!@#$) ज़रूरी है';
  return '';
}


function formatBillWhatsAppMessage(bill, shopInfo) {
  if (!bill) return '';
  const shopName = shopInfo?.shopName || 'मेरी दुकान';
  const shopPhone = shopInfo?.shopPhone || '';
  const dt = new Date(bill.date || Date.now());
  const dateStr = dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeStr = dt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  const totalVal = +bill.total || 0;
  const paidVal = +bill.paid || 0;
  const dueVal = Math.max(0, totalVal - paidVal);
  const subVal = +bill.sub || totalVal;
  const discVal = +bill.disc || 0;

  const linesArr = (bill.lines || []).map((l, idx) => {
    const q = +l.qty || 0;
    const p = +l.price || 0;
    const amt = q * p;
    const pack = l.varLabel ? ` (${l.varLabel})` : '';
    return `${idx + 1}. ${l.name}${pack}\n   मात्रा: ${q} × ₹${fmt(p)} = ₹${fmt(amt)}`;
  });

  const parts = [
    `*__${shopName}__* `.replace('__', ''),
    shopPhone ? `फ़ोन: ${shopPhone}` : '',
    `------------------------`,
    `*बिल नंबर:* #${bill.no ?? ''}`,
    `*तारीख व समय:* ${dateStr} | ${timeStr}`,
    bill.name ? `*ग्राहक:* ${bill.name}${bill.phone ? ` (${bill.phone})` : ''}` : '',
    `------------------------`,
    `*खरीदे गए आइटम:*`,
    linesArr.length ? linesArr.join('\n') : 'आइटम विवरण उपलब्ध नहीं',
    `------------------------`,
    `उप-कुल: ₹${fmt(subVal)}`,
    discVal > 0 ? `डिस्काउंट: -₹${fmt(discVal)}` : '',
    `*कुल बिल: ₹${fmt(totalVal)}*`,
    `*भुगतान माध्यम:* ${bill.mode || (dueVal > 0 ? 'उधार' : 'नकद')}`,
    `*जमा राशि (Paid):* ₹${fmt(paidVal)}`,
    `*बाकी उधार (Due):* ₹${fmt(dueVal)}`
  ].filter(Boolean);

  return parts.join('\n');
}

async function downloadBillPdf(bill, shopInfo, notifyFn) {
  if (!bill) return;
  const shopName = shopInfo?.shopName || 'मेरी दुकान';
  const shopPhone = shopInfo?.shopPhone || '';
  const totalVal = +bill.total || 0;
  const paidVal = +bill.paid || 0;
  const dueVal = Math.max(0, totalVal - paidVal);
  const subVal = +bill.sub || totalVal;
  const discVal = +bill.disc || 0;

  const rowsHtml = (bill.lines || []).map((l, idx) => {
    const q = +l.qty || 0;
    const p = +l.price || 0;
    return `<tr>
      <td>${idx + 1}</td>
      <td>${l.name}${l.varLabel ? ' (' + l.varLabel + ')' : ''}</td>
      <td style="text-align:right;">${q}</td>
      <td style="text-align:right;">${inr(p)}</td>
      <td style="text-align:right;"><b>${inr(q * p)}</b></td>
    </tr>`;
  }).join('');

  const html = `<!doctype html>
<html lang="hi">
<head>
  <meta charset="utf-8" />
  <title>बिल #${bill.no ?? ''} — ${shopName}</title>
  <style>
    body { font-family: "Segoe UI", "Noto Sans Devanagari", Arial, sans-serif; color: #0f172a; margin: 24px; font-size: 12px; }
    .sheet { max-width: 640px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 10px; padding: 18px; }
    .top { display: flex; justify-content: space-between; border-bottom: 2px solid #ea580c; padding-bottom: 10px; margin-bottom: 12px; }
    .shop { font-size: 18px; font-weight: 800; }
    .muted { color: #475569; font-size: 11px; }
    table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 11.5px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; }
    th { background: #f1f5f9; text-align: left; }
    .sum { margin-left: auto; width: 260px; font-size: 12px; }
    .sum div { display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px dashed #e2e8f0; }
    .sum .grand { font-weight: 800; font-size: 13.5px; border-bottom: 1px solid #94a3b8; }
    @media print { body { margin: 8px; } .sheet { border: none; padding: 0; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="top">
      <div>
        <div class="shop">${shopName}</div>
        ${shopPhone ? `<div class="muted">फ़ोन: ${shopPhone}</div>` : ''}
      </div>
      <div style="text-align:right;">
        <div><b>बिल #${bill.no ?? ''}</b></div>
        <div class="muted">${fmtDate(bill.date)}</div>
      </div>
    </div>
    ${(bill.name || bill.phone) ? `<div style="margin-bottom:8px;"><b>ग्राहक:</b> ${bill.name || 'ग्राहक'}${bill.phone ? ' (' + bill.phone + ')' : ''}</div>` : ''}
    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>आइटम</th>
          <th style="text-align:right;">मात्रा</th>
          <th style="text-align:right;">दर</th>
          <th style="text-align:right;">राशि</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <div class="sum">
      <div><span>उप-कुल</span><span>${inr(subVal)}</span></div>
      ${discVal > 0 ? `<div><span>डिस्काउंट</span><span>- ${inr(discVal)}</span></div>` : ''}
      <div class="grand"><span>कुल बिल</span><span>${inr(totalVal)}</span></div>
      <div><span>पेमेंट मोड</span><b>${bill.mode || (dueVal > 0 ? 'उधार' : 'नकद')}</b></div>
      <div style="color:#047857;"><span>जमा राशि</span><b>${inr(paidVal)}</b></div>
      <div style="color:#be123c;"><span>बाकी उधार</span><b>${inr(dueVal)}</b></div>
    </div>
  </div>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body>
</html>`;

  const win = window.open('', '_blank');
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
    if (typeof notifyFn === 'function') notifyFn('बिल PDF प्रिंट व्यू खुला — Save as PDF चुनें');
  } else if (typeof window !== 'undefined') {
    window.print();
  }
}

function playScanBeep() {
  try {
    if (typeof window !== 'undefined' && localStorage.getItem('meridukaan_sound_muted') === '1') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1480, ctx.currentTime);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
    setTimeout(() => ctx.close().catch(() => {}), 220);
  } catch {}
}

async function ensureZxingReader() {
  if (typeof window === 'undefined') return null;
  if (window.ZXing && window.ZXing.BrowserMultiFormatReader) {
    return new window.ZXing.BrowserMultiFormatReader();
  }
  await new Promise((resolve) => {
    const existing = document.querySelector('script[data-zxing-loader="1"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => resolve(), { once: true });
      return;
    }
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/@zxing/library@0.21.3/umd/index.min.js';
    s.async = true;
    s.dataset.zxingLoader = '1';
    s.onload = () => resolve();
    s.onerror = () => resolve();
    document.head.appendChild(s);
  });
  if (window.ZXing && window.ZXing.BrowserMultiFormatReader) {
    return new window.ZXing.BrowserMultiFormatReader();
  }
  return null;
}

async function decodeBarcodeFromSource(sourceElOrUrl) {
  const cleanCode = (val) => String(val || '').replace(/[^0-9A-Za-z\-]/g, '').trim();

  const tryDirect = async (target) => {
    if (!target) return '';
    try {
      if (typeof window !== 'undefined' && 'BarcodeDetector' in window) {
        const det = new window.BarcodeDetector({
          formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'qr_code']
        });
        const codes = await det.detect(target);
        if (codes && codes.length > 0 && cleanCode(codes[0].rawValue)) {
          return cleanCode(codes[0].rawValue);
        }
      }
    } catch {}

    try {
      const reader = await ensureZxingReader();
      if (reader) {
        if (typeof target === 'string') {
          const res = await reader.decodeFromImageUrl(target);
          if (res && cleanCode(res.getText())) return cleanCode(res.getText());
        } else if (target && target.tagName === 'VIDEO') {
          const canvas = document.createElement('canvas');
          const vw = target.videoWidth || 640;
          const vh = target.videoHeight || 480;
          canvas.width = Math.min(1280, vw);
          canvas.height = Math.round((canvas.width / vw) * vh);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(target, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
          const res = await reader.decodeFromImageUrl(dataUrl);
          if (res && cleanCode(res.getText())) return cleanCode(res.getText());
        } else if (target && (target.tagName === 'IMG' || target.tagName === 'CANVAS')) {
          if (target.tagName === 'CANVAS') {
            const res = await reader.decodeFromImageUrl(target.toDataURL('image/jpeg', 0.9));
            if (res && cleanCode(res.getText())) return cleanCode(res.getText());
          } else {
            const res = await reader.decodeFromImageElement(target);
            if (res && cleanCode(res.getText())) return cleanCode(res.getText());
          }
        }
      }
    } catch {}
    return '';
  };

  const directHit = await tryDirect(sourceElOrUrl);
  if (directHit) return directHit;

  // For large or distant photos, resize and try center/band crops
  try {
    let imgEl = null;
    if (sourceElOrUrl && sourceElOrUrl.tagName === 'IMG') {
      imgEl = sourceElOrUrl;
    } else if (typeof sourceElOrUrl === 'string') {
      imgEl = await new Promise((resolve) => {
        const im = new Image();
        im.onload = () => resolve(im);
        im.onerror = () => resolve(null);
        im.src = sourceElOrUrl;
      });
    }

    if (imgEl && imgEl.naturalWidth && imgEl.naturalHeight) {
      const nw = imgEl.naturalWidth;
      const nh = imgEl.naturalHeight;
      const maxDim = 1280;
      const scale = Math.min(1, maxDim / Math.max(nw, nh));
      const baseW = Math.max(1, Math.round(nw * scale));
      const baseH = Math.max(1, Math.round(nh * scale));

      const baseCanvas = document.createElement('canvas');
      baseCanvas.width = baseW;
      baseCanvas.height = baseH;
      const bCtx = baseCanvas.getContext('2d');
      bCtx.drawImage(imgEl, 0, 0, baseW, baseH);

      const resizedHit = await tryDirect(baseCanvas);
      if (resizedHit) return resizedHit;

      // Try center & horizontal crops when photo is taken from far away
      const crops = [
        { sx: 0.15, sy: 0.2, sw: 0.7, sh: 0.6 },
        { sx: 0.1, sy: 0.3, sw: 0.8, sh: 0.4 },
        { sx: 0.2, sy: 0.15, sw: 0.6, sh: 0.7 }
      ];
      for (const c of crops) {
        const cropCanvas = document.createElement('canvas');
        cropCanvas.width = 960;
        cropCanvas.height = 640;
        const cCtx = cropCanvas.getContext('2d');
        cCtx.drawImage(
          imgEl,
          Math.round(nw * c.sx),
          Math.round(nh * c.sy),
          Math.round(nw * c.sw),
          Math.round(nh * c.sh),
          0,
          0,
          960,
          640
        );
        const cropHit = await tryDirect(cropCanvas);
        if (cropHit) return cropHit;
      }
    }
  } catch {}

  return '';
}

async function lookupBarcodeProduct(code, apiBase) {
  const clean = String(code || '').trim();
  if (!clean) return null;
  try {
    const r = await fetch(`${apiBase}/api/barcode/${encodeURIComponent(clean)}`);
    if (r.ok) {
      const d = await r.json();
      if (d && (d.name || d.product?.name)) {
        const p = d.product || d;
        return {
          name: String(p.name || '').trim(),
          brand: String(p.brand || '').trim(),
          quantity: String(p.quantity || '').trim(),
          fssai: String(p.fssai || '').trim(),
          price: Number(p.price || 0) || ''
        };
      }
    }
  } catch {}

  try {
    const offRes = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(clean)}.json`);
    if (offRes.ok) {
      const offJson = await offRes.json();
      const prod = offJson?.product;
      if (prod && (prod.product_name || prod.product_name_en)) {
        const baseName = String(prod.product_name || prod.product_name_en || '').trim();
        const qtyStr = String(prod.quantity || '').trim();
        const fssaiVal = Array.isArray(prod.emb_codes_tags) ? prod.emb_codes_tags.join(', ') : '';
        return {
          name: qtyStr && !baseName.includes(qtyStr) ? `${baseName} ${qtyStr}`.trim() : baseName,
          brand: String(prod.brands || '').trim(),
          quantity: qtyStr,
          fssai: fssaiVal,
          price: ''
        };
      }
    }
  } catch {}
  return null;
}

function makeSeedData() {
  const vPack = (label, price, cost, stock, barcode) => ({ id: uid(), label, price, cost, stock, barcode });
  const items = [
    {
      id: uid(), name: '\u0906\u0936\u0940\u0930\u094d\u0935\u093e\u0926 \u0906\u091f\u093e (Aashirvaad Atta)', barcode: '', price: 48, cost: 42, stock: 0, low: 5,
      variants: [
        vPack('1 kg', 48, 42, 22, '8901001001011'),
        vPack('5 kg', 230, 202, 12, '8901001001012'),
        vPack('10 kg', 445, 395, 6, '8901001001013')
      ]
    },
    { id: uid(), name: '\u092e\u0948\u0917\u0940 \u0928\u0942\u0921\u0932\u094d\u0938 70g', barcode: '8900000000011', price: 14, cost: 11.5, stock: 48, low: 10, variants: [] },
    { id: uid(), name: '\u0932\u0947\u091c\u093c \u091a\u093f\u092a\u094d\u0938 \u0915\u094d\u0932\u093e\u0938\u093f\u0915', barcode: '8900000000028', price: 20, cost: 16.5, stock: 3, low: 8, variants: [] },
    { id: uid(), name: '\u0915\u094b\u0932\u094d\u0921 \u0921\u094d\u0930\u093f\u0902\u0915 750ml', barcode: '8900000000042', price: 40, cost: 33, stock: 0, low: 5, variants: [] },
    { id: uid(), name: '\u092a\u093e\u0930\u0932\u0947-\u091c\u0940 \u092c\u093f\u0938\u094d\u0915\u093f\u091f', barcode: '8900000000059', price: 10, cost: 8, stock: 65, low: 15, variants: [] }
  ];
  const bills = [
    {
      id: uid(), no: 1, date: Date.now() - 3600e3 * 2,
      lines: [{ id: items[1].id, varId: null, name: items[1].name, varLabel: '', qty: 4, price: 14, cost: 11.5 }],
      sub: 56, disc: 0, total: 56, paid: 56, name: '\u0930\u092e\u0947\u0936 \u092a\u091f\u0947\u0932', phone: '9825011223', mode: '\u0928\u0915\u0926', by: '\u092e\u093e\u0932\u093f\u0915'
    },
    {
      id: uid(), no: 2, date: Date.now() - 86400e3,
      lines: [{ id: items[4].id, varId: null, name: items[4].name, varLabel: '', qty: 10, price: 10, cost: 8 }],
      sub: 100, disc: 0, total: 100, paid: 40, name: '\u0938\u0941\u0930\u0947\u0936 \u092d\u093e\u0908', phone: '9812345678', mode: 'UPI', by: '\u092e\u093e\u0932\u093f\u0915'
    }
  ];
  const buys = [
    {
      id: uid(), item: items[1].id, name: items[1].name, varLabel: '',
      qty: 48, cost: 11.5, sup: '\u092c\u093e\u0932\u093e\u091c\u0940 \u0921\u093f\u0938\u094d\u091f\u094d\u0930\u0940\u092c\u094d\u092f\u0942\u091f\u0930\u094d\u0938',
      contactName: '\u0905\u0928\u093f\u0932 \u0905\u0917\u094d\u0930\u0935\u093e\u0932', contactPhone: '9825111222', date: Date.now() - 86400e3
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

  const [tab, setTab] = useState('bill');
  const [billMode, setBillMode] = useState('sale');
  const [palName, setPalName] = useState('\u0915\u0947\u0938\u0930\u0940');
  const [dark, setDark] = useState(false);
  const [lang, setLang] = useState('hi');
  const [toastMsg, setToastMsg] = useState('');

  const [store, setStore] = useState(() => {
    try {
      const saved = localStorage.getItem(LOCAL_DATA_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return makeSeedData();
  });

  const [cart, setCart] = useState([]);
  const [searchQ, setSearchQ] = useState('');
  const [quickAddForm, setQuickAddForm] = useState({ name: '', barcode: '', price: '', qty: '1', saveStock: true });
  const [cust, setCust] = useState({ n: '', p: '' });
  const [disc, setDisc] = useState({ t: '\u20b9', v: 0 });
  const [payType, setPayType] = useState('paid');
  const [partAmt, setPartAmt] = useState('');
  const [payMode, setPayMode] = useState('\u0928\u0915\u0926');
  const [tendered, setTendered] = useState('');
  const [heldBills, setHeldBills] = useState([]);
  const [variantItem, setVariantItem] = useState(null);
  const [selectedBillDetail, setSelectedBillDetail] = useState(null);
  const [settleModalParty, setSettleModalParty] = useState(null);
  const [settleForm, setSettleForm] = useState({ amount: '', mode: 'नकद' });
  const [lastCreatedBill, setLastCreatedBill] = useState(null);
  const [upiPayModalOpen, setUpiPayModalOpen] = useState(false);
  const [billPayMode, setBillPayMode] = useState('नकद');
  const [billPaidAmount, setBillPaidAmount] = useState('');
  const swipeStartYRef = useRef(null);
  const [activeBillModal, setActiveBillModal] = useState(null);
  const [activeReturnModal, setActiveReturnModal] = useState(null);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerTarget, setScannerTarget] = useState('bill');
  const [manualBarcode, setManualBarcode] = useState('');
  const [scanBusy, setScanBusy] = useState(false);
  const [scanHint, setScanHint] = useState('');
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [retBillNoInput, setRetBillNoInput] = useState('');
  const [retSourceBill, setRetSourceBill] = useState(null);
  const [retQtys, setRetQtys] = useState({});
  const [retReason, setRetReason] = useState('\u0938\u093e\u0907\u091c\u093c / \u092a\u0948\u0915 \u092c\u0926\u0932\u0928\u093e');
  const [retExItemId, setRetExItemId] = useState('');
  const [retExCart, setRetExCart] = useState([]);

  const [stockQ, setStockQ] = useState('');
  const [stockFilter, setStockFilter] = useState('all');
  const [agencyShortlist, setAgencyShortlist] = useState('all');
  const [productShortlist, setProductShortlist] = useState('all');
  const [openShortlistMenu, setOpenShortlistMenu] = useState(null);
  const [newItemForm, setNewItemForm] = useState({
    name: '', barcode: '', price: '', cost: '', stock: '', low: '5', expiryDate: '',
    varLabel: '', varPrice: '', varStock: ''
  });
  const [buyForm, setBuyForm] = useState({ itemId: '', qty: '', cost: '', sup: '', contactName: '', contactPhone: '' });
  const [selectedBuy, setSelectedBuy] = useState(null);
  const [selectedStockItem, setSelectedStockItem] = useState(null);
  const [stockSupplierForm, setStockSupplierForm] = useState({ agencyName: '', contactName: '', contactPhone: '' });

  const [khataQ, setKhataQ] = useState('');
  const [selectedKhata, setSelectedKhata] = useState(null);
  const [inviteForm, setInviteForm] = useState({ name: '', phone: '', perm: { ...DEFAULT_PERM } });
  const [generatedInviteCode, setGeneratedInviteCode] = useState('');
  const [shopSettingsForm, setShopSettingsForm] = useState({
    shopName: '',
    shopPhone: '',
    shopWhatsapp: '',
    upiId: '',
    qrDataUrl: '',
    shopIconDataUrl: ''
  });
  const [changePwForm, setChangePwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [changingPw, setChangingPw] = useState(false);
  const [joinInviteForm, setJoinInviteForm] = useState({ code: '', password: '' });

  const reportRef = useRef(null);
  const [dateFilter, setDateFilter] = useState('today');
  const [customDates, setCustomDates] = useState(() => {
    const t = new Date().toISOString().slice(0, 10);
    return { from: t, to: t };
  });

  const tr = (hiText, enText) => (lang === 'en' ? enText : hiText);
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
      const autoPhone = normPhone(session.shopPhone || session.phone || session.owner_phone || '');
      setShopSettingsForm(prev => ({
        ...prev,
        shopName: session.shopName || session.shop_name || prev.shopName || '',
        shopPhone: autoPhone || prev.shopPhone || '',
        shopWhatsapp: normPhone(session.shopWhatsapp || session.whatsapp || '') || autoPhone || prev.shopWhatsapp || '',
        upiId: session.upiId ?? session.upi_id ?? prev.upiId ?? '',
        qrDataUrl: session.qrDataUrl ?? '' ?? prev.qrDataUrl ?? '',
        shopIconDataUrl: session.shopIconDataUrl ?? '' ?? prev.shopIconDataUrl ?? ''
      }));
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
        setAuthError(lang === 'en' ? 'Session expired at 12:00 AM. Please login again.' : '\u0930\u093e\u0924 12:00 \u092c\u091c\u0947 \u0938\u0947\u0936\u0928 \u0938\u092e\u093e\u092a\u094d\u0924 \u0939\u094b \u0917\u092f\u093e \u0939\u0948\u0964 \u0915\u0943\u092a\u092f\u093e \u0926\u094b\u092c\u093e\u0930\u093e \u0932\u0949\u0917\u093f\u0928 \u0915\u0930\u0947\u0902\u0964');
      }
    };
    checkMidnight();
    const timer = setInterval(checkMidnight, 15000);
    return () => clearInterval(timer);
  }, [session, token, lang]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(tr => tr.stop());
      streamRef.current = null;
    }
  };

  const applyScannedBarcode = async (code) => {
    const clean = String(code || '').trim();
    if (!clean) return;
    playScanBeep();
    setScannerOpen(false);
    stopCamera();

    if (scannerTarget === 'stock') {
      setStockQ(clean);
      setNewItemForm(p => ({ ...p, barcode: clean }));
      const foundExisting = store.items.find(it => (it.barcode || '') === clean || (it.variants || []).some(vr => (vr.barcode || '') === clean));
      if (foundExisting) {
        showToast(`स्टॉक मिला: ${foundExisting.name} (${clean})`);
        return;
      }
      setScanBusy(true);
      const info = await lookupBarcodeProduct(clean, API_BASE);
      setScanBusy(false);
      if (info?.name) {
        setNewItemForm(p => ({
          ...p,
          barcode: clean,
          name: p.name || info.name,
          price: p.price || info.price || ''
        }));
        showToast(`प्रोडक्ट मिला: ${info.name}`);
      } else {
        showToast(`बारकोड ${clean} — विवरण भरें`);
      }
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

    setScanBusy(true);
    const info = await lookupBarcodeProduct(clean, API_BASE);
    setScanBusy(false);
    if (info?.name) {
      setQuickAddForm(p => ({
        ...p,
        barcode: clean,
        name: info.name,
        price: info.price ? String(info.price) : p.price
      }));
      showToast(`प्रोडक्ट मिला: ${info.name}`);
    } else {
      setQuickAddForm(p => ({ ...p, barcode: clean }));
      showToast(`नया बारकोड: ${clean}`);
    }
  };

  useEffect(() => {
    if (!scannerOpen) {
      stopCamera();
      setScanHint('');
      return;
    }
    let intervalId = null;
    let active = true;

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setScanHint('कैमरा उपलब्ध नहीं — फ़ोटो चुनें या कोड लिखें');
          return;
        }
        setScanHint('कैमरा चालू हो रहा है...');
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }
        });
        if (!active) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setScanHint('बारकोड को फ्रेम में रखें या फ़ोटो लें');

        intervalId = setInterval(async () => {
          if (!active || !videoRef.current || videoRef.current.readyState < 2) return;
          const code = await decodeBarcodeFromSource(videoRef.current);
          if (code && active) {
            clearInterval(intervalId);
            active = false;
            applyScannedBarcode(code);
          }
        }, 450);
      } catch {
        setScanHint('कैमरा अनुमति नहीं मिली — फ़ोटो चुनें या कोड डालें');
      }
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
        setShopSettingsForm(prev => ({
          ...prev,
          shopName: data.shop.shopName || prev.shopName || '',
          shopPhone: normPhone(data.shop.shopPhone || prev.shopPhone || ''),
          shopWhatsapp: normPhone(data.shop.shopWhatsapp || data.shop.shopPhone || prev.shopWhatsapp || ''),
          upiId: data.shop.upiId ?? '',
          shopIconDataUrl: data.shop.shopIconDataUrl ?? '',
          qrDataUrl: data.shop.qrDataUrl ?? ''
        }));
        setSession(prev => {
          if (!prev) return prev;
          const nextSess = {
            ...prev,
            shopName: data.shop.shopName || prev.shopName,
            phone: normPhone(data.shop.shopPhone || prev.phone),
            shopPhone: normPhone(data.shop.shopPhone || prev.phone),
            shopWhatsapp: normPhone(data.shop.shopWhatsapp || data.shop.shopPhone || prev.phone),
            upiId: data.shop.upiId ?? '',
            shopIconDataUrl: data.shop.shopIconDataUrl ?? '',
            qrDataUrl: data.shop.qrDataUrl ?? ''
          };
          try { localStorage.setItem(SESSION_KEY, JSON.stringify(nextSess)); } catch {}
          return nextSess;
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
      if (!quiet) showToast('Synced');
    } catch {}
  };

  useEffect(() => {
    if (token && session) syncFromServer(true);
  }, [token, session?.shopId]);

  const activeUser = session || { role: 'owner', userName: '\u092e\u093e\u0932\u093f\u0915', shopName: '\u092e\u0947\u0930\u0940 \u0926\u0941\u0915\u093e\u0928', upiId: '', permissions: DEFAULT_PERM };
  const can = (k) => k === 'collect' || activeUser.role === 'owner' || !activeUser.role || !!(activeUser.permissions && activeUser.permissions[k]);

  const handleRegister = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (shopName.trim().length < 2) return setAuthError('\u0926\u0941\u0915\u093e\u0928 \u0915\u093e \u0928\u093e\u092e \u0915\u092e \u0938\u0947 \u0915\u092e 2 \u0905\u0915\u094d\u0937\u0930 \u0915\u093e \u0939\u094b\u0928\u093e \u091a\u093e\u0939\u093f\u090f\u0964');
    if (!isValidPhone(phone)) return setAuthError('10 \u0905\u0902\u0915\u094b\u0902 \u0915\u093e \u0938\u0939\u0940 \u092e\u094b\u092c\u093e\u0907\u0932 \u0928\u0902\u092c\u0930 \u0921\u093e\u0932\u0947\u0902\u0964');
    if (password.length < 4) return setAuthError('\u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u0915\u092e \u0938\u0947 \u0915\u092e 4 \u0905\u0915\u094d\u0937\u0930 \u0915\u093e \u0939\u094b\u0928\u093e \u091a\u093e\u0939\u093f\u090f\u0964');
    if (password !== confirmPassword) return setAuthError('\u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u092e\u0947\u0932 \u0928\u0939\u0940\u0902 \u0916\u093e \u0930\u0939\u0947 \u0939\u0948\u0902\u0964');

    setAuthLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shop_name: shopName.trim(), phone: normPhone(phone), password, upi_id: upiId.trim() })
      });
      const data = await res.json();
      if (!res.ok) return setAuthError(data.error || 'Registration failed.');
      setAuthTab('login');
      setRole('owner');
      setPhone(normPhone(phone));
      setPassword('');
      setConfirmPassword('');
      showToast('Registered! Please login.');
    } catch {
      setAuthError('Server connection error.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSendOtp = async () => {
    setAuthError('');
    if (!isValidPhone(phone)) return setAuthError('10 \u0905\u0902\u0915\u094b\u0902 \u0915\u093e \u0938\u0939\u0940 \u092e\u094b\u092c\u093e\u0907\u0932 \u0928\u0902\u092c\u0930 \u0921\u093e\u0932\u0947\u0902\u0964');
    setAuthLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: normPhone(phone), role })
      });
      const data = await res.json();
      if (!res.ok) return setAuthError(data.error || 'OTP error.');
      setSentOtpHint(data.otp || '');
      showToast(`OTP: ${data.otp || ''}`);
    } catch {
      setAuthError('OTP error.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!isValidPhone(phone)) return setAuthError('10 \u0905\u0902\u0915\u094b\u0902 \u0915\u093e \u0938\u0939\u0940 \u092e\u094b\u092c\u093e\u0907\u0932 \u0928\u0902\u092c\u0930 \u0921\u093e\u0932\u0947\u0902\u0964');
    if (loginMethod === 'password' && password.length < 4) return setAuthError('\u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u0915\u092e \u0938\u0947 \u0915\u092e 4 \u0905\u0915\u094d\u0937\u0930 \u0915\u093e \u0939\u094b\u0928\u093e \u091a\u093e\u0939\u093f\u090f\u0964');
    if (loginMethod === 'otp' && otp.trim().length !== 6) return setAuthError('6 \u0905\u0902\u0915\u094b\u0902 \u0915\u093e OTP \u0921\u093e\u0932\u0947\u0902\u0964');

    setAuthLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: normPhone(phone), role, method: loginMethod, password, otp: otp.trim() })
      });
      const data = await res.json();
      if (!res.ok) return setAuthError(data.error || 'Login failed.');
      const sessObj = { ...data.session, loginDateKey: getTodayKey() };
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(SESSION_KEY, JSON.stringify(sessObj));
      setToken(data.token);
      setSession(sessObj);
      setPassword('');
      setOtp('');
      showToast(`Welcome, ${sessObj.userName}`);
    } catch {
      setAuthError('Server connection error.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleStaffInviteRegister = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!inviteCode.trim()) return setAuthError('Invite code required.');
    if (staffNewPass.length < 4) return setAuthError('Password min 4 chars.');

    setAuthLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/staff/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteCode: inviteCode.trim(), password: staffNewPass })
      });
      const data = await res.json();
      if (!res.ok) return setAuthError(data.error || 'Staff register failed.');
      setAuthTab('login');
      setRole('staff');
      setPhone(data.staff?.phone || '');
      setStaffNewPass('');
      showToast('Staff active! Please login.');
    } catch {
      setAuthError('Staff register error.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCreateInvite = async (e) => {
    e.preventDefault();
    if (inviteForm.name.trim().length < 2) return showToast('Enter staff name');
    if (!isValidPhone(inviteForm.phone)) return showToast('Enter valid 10-digit phone');
    try {
      const res = await fetch(`${API_BASE}/api/auth/staff/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: inviteForm.name.trim(), phone: normPhone(inviteForm.phone), permissions: inviteForm.perm })
      });
      const data = await res.json();
      if (!res.ok) return showToast(data.error || 'Invite failed');
      setGeneratedInviteCode(data.inviteCode);
      await syncFromServer(true);
      showToast('Invite created');
    } catch {
      showToast('Invite error');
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
    showToast(nextActive ? 'Active' : 'Inactive');
  };

  
  
  const handleJoinWithInviteInSettings = async (e) => {
    e.preventDefault();
    const rawCode = (joinInviteForm.code || '').trim();
    const codeMatch = rawCode.match(/invite=([^&]+)/i);
    const cleanCode = codeMatch ? decodeURIComponent(codeMatch[1]).trim() : rawCode;
    if (!cleanCode) return showToast('इनवाइट कोड या लिंक डालें');
    const pwErr = validateStrongPassword(joinInviteForm.password);
    if (pwErr) return showToast(pwErr);

    try {
      const res = await fetch(`${API_BASE}/api/auth/staff/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteCode: cleanCode, password: joinInviteForm.password })
      });
      const data = await res.json();
      if (!res.ok) return showToast(data.error || 'इनवाइट जॉइन नहीं हो पाया');
      setJoinInviteForm({ code: '', password: '' });
      showToast('स्टाफ अकाउंट एक्टिव हो गया! अब स्टाफ मोबाइल और पासवर्ड से लॉगिन करें।');
    } catch {
      showToast('सर्वर से संपर्क नहीं हो पाया');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!token) return showToast('कृपया पहले लॉगिन करें');
    if (!changePwForm.currentPassword) return showToast('वर्तमान पासवर्ड डालें');
    const pwErr = validateStrongPassword(changePwForm.newPassword);
    if (pwErr) return showToast(pwErr);
    if (changePwForm.newPassword !== changePwForm.confirmPassword) {
      return showToast('नया पासवर्ड और कन्फ़र्म पासवर्ड एक जैसे होने चाहिए');
    }
    setChangingPw(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/change-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          currentPassword: changePwForm.currentPassword,
          newPassword: changePwForm.newPassword
        })
      });
      const data = await res.json();
      setChangingPw(false);
      if (!res.ok) return showToast(data.error || 'पासवर्ड नहीं बदल पाया');
      setChangePwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast(data.message || 'पासवर्ड सफलतापूर्वक बदल गया');
    } catch {
      setChangingPw(false);
      showToast('सर्वर से संपर्क नहीं हो पाया');
    }
  };

const handleSaveShopSettings = async (e) => {
    e.preventDefault();
    if (!token) return showToast('कृपया पहले लॉगिन करें');
    const nextName = (shopSettingsForm.shopName || activeUser?.shopName || '').trim();
    if (nextName.length < 2) return showToast('दुकान का नाम डालें');
    const cleanPhone = normPhone(shopSettingsForm.shopPhone || activeUser?.phone || '');
    const cleanWa = normPhone(shopSettingsForm.shopWhatsapp || cleanPhone);
    const cleanUpi = (shopSettingsForm.upiId || '').trim();

    try {
      const res = await fetch(`${API_BASE}/api/shop`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          shopName: nextName,
          shopPhone: cleanPhone,
          shopWhatsapp: cleanWa,
          upiId: cleanUpi,
          shopIconDataUrl: shopSettingsForm.shopIconDataUrl || '',
          qrDataUrl: shopSettingsForm.qrDataUrl || ''
        })
      });
      const data = await res.json();
      if (!res.ok) {
        return showToast(data.error || 'डेटाबेस में सेव नहीं हो पाया');
      }
      const saved = data.shop || {
        shopName: nextName,
        shopPhone: cleanPhone,
        shopWhatsapp: cleanWa,
        upiId: cleanUpi,
        shopIconDataUrl: shopSettingsForm.shopIconDataUrl || '',
        qrDataUrl: shopSettingsForm.qrDataUrl || ''
      };
      setShopSettingsForm(prev => ({ ...prev, ...saved }));
      setSession(prev => {
        if (!prev) return prev;
        const updated = { ...prev, ...saved, phone: saved.shopPhone || prev.phone || '' };
        try { localStorage.setItem(SESSION_KEY, JSON.stringify(updated)); } catch {}
        return updated;
      });
      showToast('दुकान सेटिंग डेटाबेस में सेव हो गई');
    } catch {
      showToast('सर्वर से संपर्क नहीं हो पाया');
    }
  };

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
    showToast(`${it.name} +1`);
  };

  const handleQuickAddItem = (e) => {
    e.preventDefault();
    const nm = quickAddForm.name.trim();
    const pr = +quickAddForm.price;
    const qy = +quickAddForm.qty || 1;
    if (!nm || quickAddForm.price === '' || pr < 0) return showToast('Enter name & price');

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
    showToast(`${nm} added`);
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
    if (!cart.length) return showToast('Add items first');
    const paid = payType === 'paid' ? totals.total : (payType === 'udhar' ? 0 : Math.min(+partAmt || 0, totals.total));
    const due = totals.total - paid;
    if (due > 0.005 && !can('addUdhar')) return showToast('Udhar not allowed');
    if (due > 0.005 && (!cust.n.trim() || !isValidPhone(cust.p))) {
      return showToast('Enter customer name & 10-digit phone for udhar');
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
      mode: paid > 0 ? payMode : '\u0909\u0927\u093e\u0930',
      by: activeUser.userName || '\u092e\u093e\u0932\u093f\u0915'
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
    setDisc({ t: '\u20b9', v: 0 });
    setPayType('paid');
    setPartAmt('');
    setTendered('');
    setActiveBillModal(billObj);
    showToast(`Bill #${billObj.no}`);
  };

  const handleFindReturnBill = () => {
    const num = parseInt(retBillNoInput.trim(), 10);
    const found = store.bills.find(b => Number(b.no) === num);
    if (!found) {
      setRetSourceBill(null);
      return showToast(`Bill #${retBillNoInput} not found`);
    }
    setRetSourceBill(found);
    setRetQtys({});
    setRetExCart([]);
    setRetExItemId(store.items[0]?.id || '');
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
    if (!returnedLines.length && !retExCart.length) return showToast('Select return qty');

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
    showToast(`${slip.no}`);
  };

  const handleAddStockItem = (e) => {
    e.preventDefault();
    if (!can('editStock')) return showToast('Not allowed');
    if (!newItemForm.name.trim()) return showToast('Enter item name');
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
      expiryDate: newItemForm.expiryDate || '',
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
    setNewItemForm({ name: '', barcode: '', price: '', cost: '', stock: '', low: '5', expiryDate: '', varLabel: '', varPrice: '', varStock: '' });
    showToast('Saved');
  };

  const handleSavePurchase = (e) => {
    e.preventDefault();
    if (!can('buy')) return showToast('Not allowed');
    const it = store.items.find(x => x.id === (buyForm.itemId || store.items[0]?.id));
    const qty = +buyForm.qty;
    const cost = +buyForm.cost || 0;
    if (!it || !(qty > 0)) return showToast('Enter item & qty');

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
    showToast('Purchase saved');
  };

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
    if (!can('collect')) return showToast('Not allowed');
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
    showToast('Settled');
  };

  const handleDownloadReportPdf = () => {
    const shopTitle = shopSettingsForm.shopName || activeUser.shopName || 'मेरी दुकान';
    const shopPh = displayShopPhone || '';
    const filterLabelMap = {
      today: 'आज (Today)',
      yesterday: 'कल (Yesterday)',
      '7d': 'पिछले 7 दिन',
      month: 'पिछला महीना',
      custom: `कस्टम (${customDates.from || ''} से ${customDates.to || ''})`
    };
    const rangeText = filterLabelMap[dateFilter] || dateFilter;

    const billRowsHtml = filteredBills.length
      ? filteredBills.map(b => {
          const dueVal = Math.max(0, (+b.total || 0) - (+b.paid || 0));
          const itemsTxt = (b.lines || []).map(l => `${l.name}${l.varLabel ? ' (' + l.varLabel + ')' : ''} × ${l.qty}`).join(', ');
          return `<tr>
            <td>#${b.no ?? ''}</td>
            <td>${fmtDate(b.date)}</td>
            <td>${(b.name || 'नकद ग्राहक')}${b.phone ? ' (' + b.phone + ')' : ''}</td>
            <td>${itemsTxt || '—'}</td>
            <td>${b.mode || 'नकद'}</td>
            <td style="text-align:right;">${inr(b.total)}</td>
            <td style="text-align:right;color:#047857;">${inr(b.paid)}</td>
            <td style="text-align:right;color:#be123c;">${inr(dueVal)}</td>
          </tr>`;
        }).join('')
      : `<tr><td colspan="8" style="text-align:center;color:#64748b;">इस अवधि में कोई बिल नहीं है</td></tr>`;

    const retRowsHtml = filteredReturns.length
      ? filteredReturns.map(r => `<tr>
          <td>${r.no || ''} (Ref #${r.origBillNo})</td>
          <td>${fmtDate(r.date)}</td>
          <td>${r.name || '—'}</td>
          <td>${r.reason || '—'}</td>
          <td style="text-align:right;">${inr(r.retCredit)}</td>
          <td style="text-align:right;">${inr(r.exTotal)}</td>
          <td style="text-align:right;">${r.netDiff < 0 ? '- ' + inr(Math.abs(r.netDiff)) : inr(r.netDiff)}</td>
        </tr>`).join('')
      : '';

    const html = `<!doctype html>
<html lang="hi">
<head>
  <meta charset="utf-8" />
  <title>रिपोर्ट — ${shopTitle}</title>
  <style>
    body { font-family: "Segoe UI", "Noto Sans Devanagari", Arial, sans-serif; color: #0f172a; margin: 24px; font-size: 12px; }
    .hdr { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #ea580c; padding-bottom: 10px; margin-bottom: 14px; }
    .shop { font-size: 20px; font-weight: 800; }
    .meta { color: #475569; font-size: 11px; margin-top: 2px; }
    .grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-bottom: 16px; }
    .box { border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px 10px; background: #f8fafc; }
    .box .lbl { font-size: 10px; color: #475569; }
    .box .val { font-size: 14px; font-weight: 800; margin-top: 3px; }
    h3 { font-size: 13px; margin: 14px 0 6px; border-left: 3px solid #ea580c; padding-left: 8px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 12px; font-size: 11px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 7px; vertical-align: top; }
    th { background: #f1f5f9; font-weight: 700; text-align: left; }
    @media print { body { margin: 10px; } }
  </style>
</head>
<body>
  <div class="hdr">
    <div>
      <div class="shop">${shopTitle}</div>
      ${shopPh ? `<div class="meta">मोबाइल: ${shopPh}</div>` : ''}
      <div class="meta">अवधि: ${rangeText}</div>
    </div>
    <div class="meta" style="text-align:right;">
      <div>रिपोर्ट दिनांक</div>
      <div><b>${new Date().toLocaleString('en-IN')}</b></div>
    </div>
  </div>

  <div class="grid">
    <div class="box"><div class="lbl">आज नकद मिला</div><div class="val">${inr(cashIn)}</div></div>
    <div class="box"><div class="lbl">आज UPI मिला</div><div class="val">${inr(upiIn)}</div></div>
    <div class="box"><div class="lbl">आज नया उधार</div><div class="val">${inr(udharOut)}</div></div>
    <div class="box"><div class="lbl">आज रिटर्न रिफंड</div><div class="val">- ${inr(refundToday)}</div></div>
    <div class="box"><div class="lbl">गल्ले में शुद्ध नकद</div><div class="val" style="color:#047857;">${inr(netCashDrawer)}</div></div>
  </div>

  <h3>बिल विवरण (${filteredBills.length})</h3>
  <table>
    <thead>
      <tr>
        <th>बिल #</th>
        <th>तारीख/समय</th>
        <th>ग्राहक</th>
        <th>आइटम</th>
        <th>मोड</th>
        <th style="text-align:right;">कुल</th>
        <th style="text-align:right;">जमा</th>
        <th style="text-align:right;">बाकी</th>
      </tr>
    </thead>
    <tbody>${billRowsHtml}</tbody>
  </table>

  ${filteredReturns.length ? `<h3>रिटर्न / एक्सचेंज (${filteredReturns.length})</h3>
  <table>
    <thead>
      <tr>
        <th>स्लिप #</th>
        <th>तारीख/समय</th>
        <th>ग्राहक</th>
        <th>कारण</th>
        <th style="text-align:right;">क्रेडिट</th>
        <th style="text-align:right;">एक्सचेंज</th>
        <th style="text-align:right;">अंतर</th>
      </tr>
    </thead>
    <tbody>${retRowsHtml}</tbody>
  </table>` : ''}

  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body>
</html>`;

    const win = window.open('', '_blank');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
      showToast('प्रिंट / PDF व्यू खुला है — "Save as PDF" चुनें');
    } else {
      window.print();
    }
  };

  const dateRangeBounds = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();

    if (dateFilter === 'yesterday') {
      const yStart = startOfToday - 86400000;
      const yEnd = startOfToday - 1;
      return { start: yStart, end: yEnd };
    }
    if (dateFilter === '7d') {
      return { start: startOfToday - 6 * 86400000, end: endOfToday };
    }
    if (dateFilter === 'month') {
      const mStart = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate(), 0, 0, 0, 0).getTime();
      return { start: mStart, end: endOfToday };
    }
    if (dateFilter === 'custom') {
      const fMs = customDates.from ? new Date(customDates.from + 'T00:00:00').getTime() : 0;
      const tMs = customDates.to ? new Date(customDates.to + 'T23:59:59.999').getTime() : Number.MAX_SAFE_INTEGER;
      return { start: Math.min(fMs, tMs), end: Math.max(fMs, tMs) };
    }
    return { start: startOfToday, end: endOfToday };
  }, [dateFilter, customDates]);

  const filteredBills = useMemo(() => {
    return store.bills.filter(b => {
      const ts = +b.date || 0;
      return ts >= dateRangeBounds.start && ts <= dateRangeBounds.end;
    });
  }, [store.bills, dateRangeBounds]);

  const filteredReturns = useMemo(() => {
    return store.returns.filter(r => {
      const ts = +r.date || 0;
      return ts >= dateRangeBounds.start && ts <= dateRangeBounds.end;
    });
  }, [store.returns, dateRangeBounds]);

  
  const handleLogout = () => {
    setToken('');
    setSession(null);
    setTab('bill');
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(SESSION_KEY);
    } catch {}
  };

  if (!token || !session) {
    return (
      <div id="app-shell" className="p-4 justify-center">
        <div className="card-3d">
          <div className="text-center mb-4">
            <div className="w-14 h-14 rounded-2xl mx-auto mb-2.5 flex items-center justify-center btn-pri shadow-lg"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l1.5-5h15L21 9"/><path d="M5 9v11h14V9"/><path d="M9 20v-6h6v6"/></svg></div>
            <h1 className="text-xl font-extrabold m-0">{'\u092e\u0947\u0930\u0940 \u0926\u0941\u0915\u093e\u0928'}</h1>
            <p className="text-xs opacity-70 mt-1">Smart POS, Khata &amp; Staff Portal</p>
          </div>

          <div className="grid grid-cols-3 gap-1.5 mb-4">
            <button type="button" onClick={() => { setAuthTab('login'); setAuthError(''); }} className={`chip justify-center ${authTab === 'login' ? 'on' : ''}`}>{'\u0932\u0949\u0917\u093f\u0928'}</button>
            <button type="button" onClick={() => { setAuthTab('register'); setAuthError(''); }} className={`chip justify-center ${authTab === 'register' ? 'on' : ''}`}>{'\u0930\u091c\u093f\u0938\u094d\u091f\u0930'}</button>
            <button type="button" onClick={() => { setAuthTab('staff-invite'); setAuthError(''); }} className={`chip justify-center ${authTab === 'staff-invite' ? 'on' : ''}`}>{'\u0938\u094d\u091f\u093e\u092b \u0932\u093f\u0902\u0915'}</button>
          </div>

          {authError && (
            <div className="mb-3 p-2.5 rounded-xl text-xs font-bold bg-rose-500/15 text-rose-500 border border-rose-500/30">
              {authError}
            </div>
          )}

          {authTab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setRole('owner')} className={`btn-3d text-xs py-2 ${role === 'owner' ? 'btn-pri' : ''}`}>{'\u092e\u093e\u0932\u093f\u0915 (Owner)'}</button>
                <button type="button" onClick={() => setRole('staff')} className={`btn-3d text-xs py-2 ${role === 'staff' ? 'btn-pri' : ''}`}>{'\u0938\u094d\u091f\u093e\u092b (Staff)'}</button>
              </div>
              <div>
                <label className="fld-lbl">{'\u092e\u094b\u092c\u093e\u0907\u0932 \u0928\u0902\u092c\u0930'}</label>
                <input type="tel" maxLength={10} className="inp-3d" placeholder="98XXXXXXXX" value={phone} onChange={e => setPhone(e.target.value)} />
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setLoginMethod('password')} className={`chip flex-1 justify-center ${loginMethod === 'password' ? 'on' : ''}`}>{'\u092a\u093e\u0938\u0935\u0930\u094d\u0921'}</button>
                <button type="button" onClick={() => setLoginMethod('otp')} className={`chip flex-1 justify-center ${loginMethod === 'otp' ? 'on' : ''}`}>OTP</button>
              </div>
              {loginMethod === 'password' ? (
                <div>
                  <label className="fld-lbl">{'\u092a\u093e\u0938\u0935\u0930\u094d\u0921'}</label>
                  <input type="password" className="inp-3d" placeholder="********" value={password} onChange={e => setPassword(e.target.value)} />
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input type="text" maxLength={6} className="inp-3d flex-1" placeholder="पासवर्ड डालें" value={otp} onChange={e => setOtp(e.target.value)} />
                    
                  </div>
                  {sentOtpHint && <div className="text-[11px] font-bold text-emerald-600">OTP: {sentOtpHint}</div>}
                </div>
              )}
              <button type="submit" disabled={authLoading} className="btn-3d btn-pri w-full py-3 text-sm">
                {authLoading ? '...' : '\u0932\u0949\u0917\u093f\u0928 \u0915\u0930\u0947\u0902'}
              </button>
            </form>
          )}

          {authTab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3">
              <div>
                <label className="fld-lbl">{'\u0926\u0941\u0915\u093e\u0928 \u0915\u093e \u0928\u093e\u092e *'}</label>
                <input className="inp-3d" placeholder="Shop Name" value={shopName} onChange={e => setShopName(e.target.value)} />
              </div>
              <div>
                <label className="fld-lbl">{'\u092e\u094b\u092c\u093e\u0907\u0932 \u0928\u0902\u092c\u0930 *'}</label>
                <input type="tel" maxLength={10} className="inp-3d" placeholder="98XXXXXXXX" value={phone} onChange={e => setPhone(e.target.value)} />
              </div>
              <div>
                <label className="fld-lbl">UPI ID</label>
                <input className="inp-3d" placeholder="shop@upi" value={upiId} onChange={e => setUpiId(e.target.value)} />
              </div>
              <div>
                <label className="fld-lbl">{'\u092a\u093e\u0938\u0935\u0930\u094d\u0921 *'}</label>
                <input type="password" className="inp-3d" placeholder="********" value={password} onChange={e => setPassword(e.target.value)} />
              </div>
              <div>
                <label className="fld-lbl">{'\u092a\u093e\u0938\u0935\u0930\u094d\u0921 \u0926\u094b\u092c\u093e\u0930\u093e *'}</label>
                <input type="password" className="inp-3d" placeholder="********" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
              </div>
              <button type="submit" disabled={authLoading} className="btn-3d btn-pri w-full py-3 text-sm">
                {authLoading ? '...' : '\u0930\u091c\u093f\u0938\u094d\u091f\u0930 \u0915\u0930\u0947\u0902'}
              </button>
            </form>
          )}

          {authTab === 'staff-invite' && (
            <form onSubmit={handleStaffInviteRegister} className="space-y-3">
              <div>
                <label className="fld-lbl">Invite Code *</label>
                <input className="inp-3d" placeholder="INV-..." value={inviteCode} onChange={e => setInviteCode(e.target.value)} />
              </div>
              <div>
                <label className="fld-lbl">{'\u0928\u092f\u093e \u092a\u093e\u0938\u0935\u0930\u094d\u0921 *'}</label>
                <input type="password" className="inp-3d" placeholder="********" value={staffNewPass} onChange={e => setStaffNewPass(e.target.value)} />
              </div>
              <button type="submit" disabled={authLoading} className="btn-3d btn-pri w-full py-3 text-sm">
                {authLoading ? '...' : 'Activate Staff'}
              </button>
            </form>
          )}
        </div>
              {selectedStockItem && (() => {
        const totalStk = selectedStockItem.variants?.length
          ? selectedStockItem.variants.reduce((a, v) => a + (+v.stock || 0), 0)
          : (+selectedStockItem.stock || 0);
        const relatedBuys = store.buys.filter(b => b.item === selectedStockItem.id || b.name === selectedStockItem.name);
        const latestBuy = relatedBuys[0] || null;
        const supAgency = selectedStockItem.supplierAgency ?? latestBuy?.sup ?? '';
        const supPerson = selectedStockItem.supplierPerson ?? latestBuy?.contactName ?? '';
        const supPhone = selectedStockItem.supplierPhone ?? latestBuy?.contactPhone ?? '';
        const cleanSupPhone = normPhone(supPhone);

        const openWithCurrent = () => {
          setStockSupplierForm({
            agencyName: supAgency,
            contactName: supPerson,
            contactPhone: supPhone
          });
        };

        const handleSaveStockDetails = (e) => {
          e.preventDefault();
          const ag = stockSupplierForm.agencyName.trim();
          const pn = stockSupplierForm.contactName.trim();
          const ph = normPhone(stockSupplierForm.contactPhone);

          const updatedItem = {
            ...selectedStockItem,
            supplierAgency: ag,
            supplierPerson: pn,
            supplierPhone: ph
          };

          setStore(prev => {
            const nextItems = prev.items.map(it => it.id === selectedStockItem.id ? updatedItem : it);
            let nextBuys = prev.buys;
            if (ag || pn || ph) {
              if (relatedBuys.length > 0) {
                nextBuys = prev.buys.map(b =>
                  b.id === relatedBuys[0].id
                    ? { ...b, sup: ag || b.sup, contactName: pn || b.contactName, contactPhone: ph || b.contactPhone }
                    : b
                );
              } else {
                nextBuys = [{
                  id: `buy-${Date.now()}`,
                  item: selectedStockItem.id,
                  name: selectedStockItem.name,
                  varLabel: selectedStockItem.variants?.[0]?.label || '',
                  qty: 0,
                  cost: +selectedStockItem.cost || 0,
                  sup: ag,
                  contactName: pn,
                  contactPhone: ph,
                  date: Date.now()
                }, ...prev.buys];
              }
            }
            return { ...prev, items: nextItems, buys: nextBuys };
          });

          if (token) {
            fetch(`${API_BASE}/api/items/${encodeURIComponent(selectedStockItem.id)}`, { method: 'PATCH',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({ supplierAgency: ag, supplierPerson: pn, supplierPhone: ph })
            }).catch(() => {});
          }

          setSelectedStockItem(updatedItem);
          showToast('आइटम व सप्लायर विवरण सेव हो गया');
        };

        return (
          <div className="drawer-backdrop" onClick={() => setSelectedStockItem(null)}>
            <div className="bottom-drawer space-y-3" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <div className="drawer-handle m-0" />
              <button type="button" aria-label="Close" onClick={closeActiveDrawers} className="btn-3d !py-1 !px-2.5 text-xs font-extrabold">✕</button>
            </div>
              <div className="kv-row pt-0">
                <div>
                  <h3 className="font-extrabold text-base m-0">{selectedStockItem.name}</h3>
                  <div className="text-[11px] opacity-70">
                    {selectedStockItem.barcode ? `बारकोड: ${selectedStockItem.barcode} · ` : ''}कुल स्टॉक: <b>{totalStk}</b> · अलर्ट: {selectedStockItem.low || 5}
                  </div>
                </div>
                <button type="button" onClick={() => setSelectedStockItem(null)} className="btn-3d !py-1 !px-2.5 text-xs">बंद करें</button>
              </div>

              <div className="p-3 rounded-2xl border border-slate-500/15 space-y-1.5 text-xs" style={{ background: 'var(--pri-soft)' }}>
                <div className="kv-row !py-0.5">
                  <span className="opacity-75">बिक्री दर (Price)</span>
                  <b style={{ color: 'var(--pri)' }}>{inr(selectedStockItem.variants?.[0]?.price ?? selectedStockItem.price)}{selectedStockItem.variants?.length ? '+' : ''}</b>
                </div>
                <div className="kv-row !py-0.5">
                  <span className="opacity-75">लागत दर (Cost)</span>
                  <b>{inr(selectedStockItem.variants?.[0]?.cost ?? selectedStockItem.cost)}</b>
                </div>
                <div className="kv-row !py-0.5">
                  <span className="opacity-75">कुल उपलब्ध स्टॉक</span>
                  <b>{totalStk}</b>
                </div>
              </div>

              {selectedStockItem.variants && selectedStockItem.variants.length > 0 && (
                <div className="p-3 rounded-2xl border border-slate-500/15 space-y-1.5">
                  <div className="text-xs font-extrabold">पैक / वेरिएंट विवरण</div>
                  {selectedStockItem.variants.map(vr => (
                    <div key={vr.id} className="kv-row !py-1 border-t border-slate-500/10 text-xs">
                      <div>
                        <span className="font-bold">{vr.label}</span>
                        <span className="opacity-65 ml-2">(Stock: {vr.stock})</span>
                      </div>
                      <span className="font-extrabold" style={{ color: 'var(--pri)' }}>{inr(vr.price)}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="p-3 rounded-2xl border border-slate-500/15 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold">खरीद / सप्लायर जानकारी (वैकल्पिक)</span>
                  {(cleanSupPhone || stockSupplierForm.contactPhone) && (
                    <a href={`tel:${cleanSupPhone || normPhone(stockSupplierForm.contactPhone)}`} className="btn-3d btn-call !py-1 !px-2.5 text-[11px]">कॉल करें</a>
                  )}
                </div>

                <form onSubmit={handleSaveStockDetails} className="space-y-2">
                  <div>
                    <label className="fld-lbl">एजेंसी / सप्लायर का नाम (वैकल्पिक)</label>
                    <input
                      className="inp-3d"
                      placeholder="एजेंसी या होलसेलर का नाम"
                      value={stockSupplierForm.agencyName}
                      onFocus={() => {
                        if (!stockSupplierForm.agencyName && !stockSupplierForm.contactName && !stockSupplierForm.contactPhone && (supAgency || supPerson || supPhone)) {
                          openWithCurrent();
                        }
                      }}
                      onChange={e => setStockSupplierForm(p => ({ ...p, agencyName: e.target.value }))}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="fld-lbl">पर्सन का नाम (वैकल्पिक)</label>
                      <input
                        className="inp-3d"
                        placeholder="संपर्क व्यक्ति का नाम"
                        value={stockSupplierForm.contactName}
                        onChange={e => setStockSupplierForm(p => ({ ...p, contactName: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="fld-lbl">मोबाइल नंबर (वैकल्पिक)</label>
                      <input
                        type="tel"
                        maxLength={10}
                        className="inp-3d"
                        placeholder="98XXXXXXXX"
                        value={stockSupplierForm.contactPhone}
                        onChange={e => setStockSupplierForm(p => ({ ...p, contactPhone: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button type="submit" className="btn-3d btn-pri flex-1 py-2 text-xs">विवरण सेव करें</button>
                    <button
                      type="button"
                      onClick={() => {
                        addToCart(selectedStockItem, selectedStockItem.variants?.[0] || null);
                        setSelectedStockItem(null);
                        setTab('bill');
                        setBillMode('sale');
                      }}
                      className="btn-3d py-2 px-3 text-xs"
                    >
                      बिल में जोड़ें
                    </button>
                  </div>
                </form>
              </div>

              {relatedBuys.length > 0 && (
                <div className="p-3 rounded-2xl border border-slate-500/15 space-y-1.5 text-xs">
                  <div className="font-extrabold">पिछली खरीद एंट्रीज़ ({relatedBuys.length})</div>
                  {relatedBuys.slice(0, 4).map(b => (
                    <div key={b.id} className="kv-row !py-1 border-t border-slate-500/10">
                      <div>
                        <div className="font-bold">{fmtDate(b.date)} · Qty: {b.qty}</div>
                        <div className="text-[11px] opacity-70">
                          {b.sup || 'एजेंसी दर्ज नहीं'} {b.contactName ? `· ${b.contactName}` : ''} {b.contactPhone ? `· ${b.contactPhone}` : ''}
                        </div>
                      </div>
                      <span className="font-extrabold" style={{ color: 'var(--pri)' }}>{inr(b.qty * b.cost)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {toastMsg && <div id="toast">{toastMsg}</div>}
      </div>
    );
  }

  const dayStart = new Date().setHours(0, 0, 0, 0);
  const todayBills = store.bills.filter(b => b.date >= dayStart);
  const todayRets = store.returns.filter(r => r.date >= dayStart);
  const cashIn = todayBills.filter(b => b.mode === '\u0928\u0915\u0926').reduce((a, b) => a + b.paid, 0);
  const upiIn = todayBills.filter(b => b.mode === 'UPI').reduce((a, b) => a + b.paid, 0);
  const udharOut = todayBills.reduce((a, b) => a + Math.max(0, b.total - b.paid), 0);
  const refundToday = todayRets.reduce((a, r) => a + (r.netDiff < 0 ? Math.abs(r.netDiff) : 0), 0);
  const netCashDrawer = cashIn - refundToday;

  const filteredSearchItems = searchQ.trim()
    ? store.items.filter(it => it.name.toLowerCase().includes(searchQ.toLowerCase()) || (it.barcode || '').includes(searchQ.trim())).slice(0, 6)
    : [];

  
  const agencyOptions = useMemo(() => {
    const set = new Set();
    (store?.buys || []).forEach(b => { if ((b?.sup || '').trim()) set.add(b.sup.trim()); });
    (store?.items || []).forEach(it => { if ((it?.supplierAgency || '').trim()) set.add(it.supplierAgency.trim()); });
    return Array.from(set);
  }, [store?.buys, store?.items]);

  const shortlistedBuys = useMemo(() => {
    return (store?.buys || []).filter(b => {
      if (agencyShortlist !== 'all' && (b?.sup || '').trim() !== agencyShortlist) return false;
      if (productShortlist !== 'all' && b?.item !== productShortlist && b?.name !== (store?.items || []).find(x => x.id === productShortlist)?.name) return false;
      return true;
    });
  }, [store?.buys, agencyShortlist, productShortlist, store?.items]);

  const filteredStock = store.items.filter(it => {
    if (productShortlist !== 'all' && it.id !== productShortlist) return false;
    if (agencyShortlist !== 'all') {
      const itemAg = (it.supplierAgency || '').trim();
      const hasBuyAg = store.buys.some(b => (b.item === it.id || b.name === it.name) && (b.sup || '').trim() === agencyShortlist);
      if (itemAg !== agencyShortlist && !hasBuyAg) return false;
    }
    const st = it.variants?.length ? it.variants.reduce((a, v) => a + (+v.stock || 0), 0) : (+it.stock || 0);
    if (stockFilter === 'low' && !(st > 0 && st <= (it.low || 5))) return false;
    if (stockFilter === 'out' && st > 0) return false;
    if (stockFilter === 'expiring') {
      if (!it.expiryDate) return false;
      const expTs = new Date(it.expiryDate + 'T23:59:59').getTime();
      const daysLeft = (expTs - Date.now()) / 86400000;
      if (daysLeft > 30) return false;
    }
    if (!stockQ.trim()) return true;
    return it.name.toLowerCase().includes(stockQ.toLowerCase()) || (it.barcode || '').includes(stockQ.trim());
  });

  const inviteShareUrl = generatedInviteCode ? `${window.location.origin}?invite=${encodeURIComponent(generatedInviteCode)}` : '';
  const billQrUrl = activeBillModal && activeUser.upiId ? buildQrDataUrl(activeUser.upiId, activeUser.shopName, activeBillModal.total, `Bill #${activeBillModal.no}`) : '';
  const khataQrUrl = selectedKhata && activeUser.upiId && selectedKhata.due > 0 ? buildQrDataUrl(activeUser.upiId, activeUser.shopName, selectedKhata.due, `Khata ${selectedKhata.name || selectedKhata.phone}`) : '';



  const handleExportFilteredCsv = () => {
    const rows = [];
    rows.push(['Type', 'Bill/Slip No', 'Date', 'Customer', 'Phone', 'Mode', 'Subtotal', 'Discount', 'Total', 'Paid', 'Due']);
    filteredBills.forEach(b => {
      const due = Math.max(0, (+b.total || 0) - (+b.paid || 0));
      rows.push([
        'SALE',
        '#' + (b.no ?? ''),
        new Date(b.date || Date.now()).toLocaleString('en-IN'),
        b.name || '',
        b.phone || '',
        b.mode || '',
        +b.sub || 0,
        +b.disc || 0,
        +b.total || 0,
        +b.paid || 0,
        due
      ]);
    });
    filteredReturns.forEach(r => {
      rows.push([
        'RETURN',
        r.no || '',
        new Date(r.date || Date.now()).toLocaleString('en-IN'),
        r.name || '',
        r.phone || '',
        r.reason || '',
        +r.retCredit || 0,
        0,
        +r.netDiff || 0,
        0,
        0
      ]);
    });
    const csvContent = rows
      .map(r => r.map(cell => '"' + String(cell ?? '').replace(/"/g, '""') + '"').join(','))
      .join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meri-dukaan-' + dateFilter + '.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(tr('CSV एक्सपोर्ट हो गया', 'CSV exported'));
  };

  const handleExportFilteredJson = () => {
    const payload = {
      filter: dateFilter,
      from: new Date(dateRangeBounds.start).toISOString(),
      to: new Date(dateRangeBounds.end).toISOString(),
      bills: filteredBills,
      returns: filteredReturns
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meri-dukaan-' + dateFilter + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(tr('JSON एक्सपोर्ट हो गया', 'JSON exported'));
  };

  const displayShopPhone = shopSettingsForm.shopPhone || activeUser.shopPhone || activeUser.phone || '';
  const displayShopWhatsapp = shopSettingsForm.shopWhatsapp || activeUser.shopWhatsapp || displayShopPhone;
  const activeQrUrl = shopSettingsForm.qrDataUrl || (typeof billQrUrl !== 'undefined' ? billQrUrl : '');
  const activeKhataQrUrl = shopSettingsForm.qrDataUrl || (typeof khataQrUrl !== 'undefined' ? khataQrUrl : '');

  
  const [selectedAgencyFilter, setSelectedAgencyFilter] = useState('all');
  const [agencyPickerOpen, setAgencyPickerOpen] = useState(false);

  
  const getItemAgencyPurchases = (item) => {
    if (!item) return [];
    const list = (store?.buys || []).filter(b =>
      (item.id && b.item === item.id) ||
      ((b.name || '').trim().toLowerCase() === (item.name || '').trim().toLowerCase())
    );
    return list;
  };

  const closeActiveDrawers = () => {
    setScannerOpen(false);
    setSelectedBillDetail(null);
    setUpiPayModalOpen(false);
    setVariantItem(null);
    setSettleModalParty(null);
    setActiveBillModal(null);
    setAgencyPickerOpen(false);
    if (typeof setDetailItem === 'function') setDetailItem(null);
  };

  const handleDrawerTouchStart = (e) => {
    const y = e.touches?.[0]?.clientY;
    if (typeof y === 'number') swipeStartYRef.current = y;
  };
  const handleDrawerTouchEnd = (e, closeFn) => {
    const startY = swipeStartYRef.current;
    const endY = e.changedTouches?.[0]?.clientY;
    swipeStartYRef.current = null;
    if (typeof startY === 'number' && typeof endY === 'number' && endY - startY > 75) {
      closeFn();
    }
  };

  const openSettleModal = (party) => {
    const dueAmt = Math.max(0, +party?.due || 0);
    setSettleModalParty(party);
    setSettleForm({ amount: dueAmt ? String(dueAmt) : '', mode: 'नकद' });
  };

  const handleConfirmPartialSettle = async (e) => {
    e.preventDefault();
    if (!settleModalParty) return;
    const payAmt = Math.max(0, +settleForm.amount || 0);
    if (payAmt <= 0) return showToast('सही राशि दर्ज करें');

    const settleStamp = Date.now();
    const payMode = settleForm.mode || 'नकद';
    let remainingToAllocate = payAmt;

    setStore(prev => {
      const updatedBills = (prev.bills || []).map(b => {
        const matchParty =
          (b.phone && settleModalParty.phone && b.phone === settleModalParty.phone) ||
          (!b.phone && !settleModalParty.phone && (b.name || 'ग्राहक') === (settleModalParty.name || 'ग्राहक'));
        const billDue = Math.max(0, (+b.total || 0) - (+b.paid || 0));
        if (!matchParty || billDue <= 0 || remainingToAllocate <= 0) return b;

        const applied = Math.min(billDue, remainingToAllocate);
        remainingToAllocate -= applied;
        const nextPaid = (+b.paid || 0) + applied;
        const nextDue = Math.max(0, (+b.total || 0) - nextPaid);
        const prevSett = Array.isArray(b.settlements) ? b.settlements : [];

        return {
          ...b,
          paid: nextPaid,
          settlements: [
            ...prevSett,
            {
              id: 'stl-' + settleStamp + '-' + (b.id || b.no || ''),
              billNo: b.no ?? '',
              date: settleStamp,
              amount: applied,
              mode: payMode,
              remainingDue: nextDue
            }
          ]
        };
      });

      return { ...prev, bills: updatedBills };
    });

    if (token && settleModalParty.phone) {
      fetch(`${API_BASE}/api/khata/settle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          phone: settleModalParty.phone,
          name: settleModalParty.name || '',
          amount: payAmt,
          mode: payMode
        })
      }).catch(() => {});
    }

    setSettleModalParty(null);
    showToast(`₹${fmt(payAmt)} (${payMode}) उधारी में जमा हो गया`);
  };

  return (
    <div id="app-shell">
      <header id="hd">
        <div className="flex items-center gap-2.5 min-w-0">
          {shopSettingsForm.shopIconDataUrl && (
            <img src={shopSettingsForm.shopIconDataUrl} alt="Shop Icon" className="w-8 h-8 rounded-xl object-cover shrink-0 border border-white/30 bg-white" />
          )}
          <div className="min-w-0">
            <div className="font-extrabold text-base truncate">{shopSettingsForm.shopName || activeUser.shopName || 'मेरी दुकान'}</div>
            <div className="text-[11px] opacity-95 truncate">{normPhone(shopSettingsForm.shopPhone || activeUser.phone || '') || 'मोबाइल नंबर उपलब्ध नहीं'}</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button type="button" className="hd-btn" title="Sync" onClick={() => syncFromServer(false)}><RefreshCw size={12} /></button>
          <button type="button" className="hd-btn" title="Logout" onClick={handleLogout}><LogOut size={12} /><span>बाहर</span></button>
        </div>
      </header>

      <main id="main">
        {tab === 'bill' && (
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="grid grid-cols-2 gap-2 flex-1">
                <button type="button" onClick={() => setBillMode('sale')} className={`btn-3d py-2.5 text-xs ${billMode === 'sale' ? 'btn-pri' : ''}`}>{'\u0928\u092f\u093e \u092c\u093f\u0932'}</button>
                <button type="button" onClick={() => setBillMode('return')} className={`btn-3d py-2.5 text-xs ${billMode === 'return' ? 'btn-pri' : ''}`}>{'\u0930\u093f\u091f\u0930\u094d\u0928 / \u090f\u0915\u094d\u0938\u091a\u0947\u0902\u091c'}</button>
              </div>
              {heldBills.length > 0 && (
                <button type="button" onClick={() => {
                  const h = heldBills[0];
                  setCart(h.lines);
                  setCust(h.cust);
                  setHeldBills(prev => prev.slice(1));
                  showToast('Held bill opened');
                }} className="btn-3d py-2.5 px-3 text-xs" style={{ color: 'var(--pri)', borderColor: 'var(--pri)' }}>
                  Hold ({heldBills.length})
                </button>
              )}
            </div>

            {billMode === 'sale' ? (
              <>
                <div className="card-3d">
                  <div className="flex gap-2">
                    <input className="inp-3d flex-1" placeholder={'\u0906\u0907\u091f\u092e \u0915\u093e \u0928\u093e\u092e \u092f\u093e \u092c\u093e\u0930\u0915\u094b\u0921 \u0916\u094b\u091c\u0947\u0902...'} value={searchQ} onChange={e => setSearchQ(e.target.value)} />
                    <button type="button" onClick={() => { setScannerTarget('bill'); setManualBarcode(''); setScannerOpen(true); }} className="btn-3d btn-pri px-3 text-xs">{'\u0938\u094d\u0915\u0948\u0928'}</button>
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
                    <div className="text-[11px] font-bold mb-2" style={{ color: 'var(--pri)' }}>{'\u0924\u0947\u091c\u093c \u092c\u093f\u0932\u093f\u0902\u0917 (\u090f\u0915 \u091f\u0948\u092a \u092e\u0947\u0902 \u091c\u094b\u095c\u0947\u0902)'}</div>
                    <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                      {store.items.slice(0, 7).map(it => (
                        <button key={it.id} type="button" onClick={() => it.variants?.length ? setVariantItem(it) : addToCart(it)} className="quick-pill">
                          <div className="text-xs font-extrabold truncate max-w-[116px]">{it.name}</div>
                          <div className="flex items-center justify-between gap-2 mt-1">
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
                    <summary className="text-xs font-bold cursor-pointer" style={{ color: 'var(--pri)' }}>{'+ \u0932\u093f\u0938\u094d\u091f \u092e\u0947\u0902 \u0928\u0939\u0940\u0902 \u0939\u0948? \u0928\u092f\u093e \u0906\u0907\u091f\u092e \u0924\u0941\u0930\u0902\u0924 \u091c\u094b\u095c\u0947\u0902'}</summary>
                    <form onSubmit={handleQuickAddItem} className="space-y-2 mt-2.5">
                      <input className="inp-3d" placeholder={'\u0906\u0907\u091f\u092e \u0915\u093e \u0928\u093e\u092e *'} value={quickAddForm.name} onChange={e => setQuickAddForm({ ...quickAddForm, name: e.target.value })} />
                      <div className="flex gap-2">
                        <input className="inp-3d flex-1" placeholder={'\u092c\u093e\u0930\u0915\u094b\u0921'} value={quickAddForm.barcode} onChange={e => setQuickAddForm({ ...quickAddForm, barcode: e.target.value })} />
                        <button type="button" onClick={() => { setScannerTarget('quick'); setManualBarcode(''); setScannerOpen(true); }} className="btn-3d text-xs px-3">{'\u0938\u094d\u0915\u0948\u0928'}</button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <input type="number" className="inp-3d" placeholder={'\u0915\u0940\u092e\u0924 \u20b9 *'} value={quickAddForm.price} onChange={e => setQuickAddForm({ ...quickAddForm, price: e.target.value })} />
                        <input type="number" className="inp-3d" placeholder={'\u092e\u093e\u0924\u094d\u0930\u093e'} value={quickAddForm.qty} onChange={e => setQuickAddForm({ ...quickAddForm, qty: e.target.value })} />
                      </div>
                      {can('editStock') && (
                        <label className="flex items-center gap-2 text-xs font-semibold">
                          <input type="checkbox" checked={quickAddForm.saveStock} onChange={e => setQuickAddForm({ ...quickAddForm, saveStock: e.target.checked })} />
                          <span>{'\u0938\u094d\u091f\u0949\u0915 \u0932\u093f\u0938\u094d\u091f \u092e\u0947\u0902 \u092d\u0940 \u0938\u0947\u0935 \u0915\u0930\u0947\u0902'}</span>
                        </label>
                      )}
                      <button type="submit" className="btn-3d btn-pri w-full py-2 text-xs">{'\u092c\u093f\u0932 \u092e\u0947\u0902 \u091c\u094b\u095c\u0947\u0902'}</button>
                    </form>
                  </details>
                </div>

                <div className="card-3d">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-extrabold text-sm m-0">{'\u092c\u093f\u0932 \u0915\u0947 \u0906\u0907\u091f\u092e'} ({cart.length})</h3>
                    {cart.length > 0 && (
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => {
                          setHeldBills(prev => [{ id: uid(), lines: cart, cust, time: Date.now() }, ...prev]);
                          setCart([]);
                          showToast('Held');
                        }} className="btn-3d !py-1 !px-2.5 text-xs">Hold</button>
                        <button type="button" onClick={() => setCart([])} className="btn-3d btn-danger !py-1 !px-2.5 text-xs">Clear</button>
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
                        <button type="button" onClick={() => setCart(p => p.map((x, i) => i === idx ? { ...x, qty: Math.max(1, x.qty - 1) } : x))} className="btn-3d !w-7 !h-7 !p-0">-</button>
                        <span className="w-6 text-center text-xs font-extrabold">{l.qty}</span>
                        <button type="button" onClick={() => setCart(p => p.map((x, i) => i === idx ? { ...x, qty: x.qty + 1 } : x))} className="btn-3d !w-7 !h-7 !p-0">+</button>
                        <button type="button" onClick={() => setCart(p => p.filter((_, i) => i !== idx))} className="btn-3d btn-danger !w-7 !h-7 !p-0">x</button>
                      </div>
                    </div>
                  )) : <div className="text-xs opacity-65 py-5 text-center">{'\u090a\u092a\u0930 \u0938\u0947 \u0906\u0907\u091f\u092e \u091f\u0948\u092a \u0915\u0930\u0947\u0902, \u0916\u094b\u091c\u0947\u0902 \u092f\u093e \u0938\u094d\u0915\u0948\u0928 \u0915\u0930\u0947\u0902'}</div>}

                  {cart.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-500/15 space-y-2 text-xs">
                      <div className="kv-row"><span className="opacity-70">{'\u0909\u092a-\u0915\u0941\u0932'}</span><span className="font-bold">{inr(totals.sub)}</span></div>
                      {can('disc') && (
                        <div className="kv-row">
                          <span className="opacity-70">{'\u0921\u093f\u0938\u094d\u0915\u093e\u0909\u0902\u091f'}</span>
                          <div className="flex gap-1.5">
                            <select className="sel-theme !py-1 !px-2 !w-14 text-xs" value={disc.t} onChange={e => setDisc({ ...disc, t: e.target.value })}>
                              <option value={'\u20b9'}>{'\u20b9'}</option>
                              <option value="%">%</option>
                            </select>
                            <input type="number" className="inp-3d !w-20 !py-1 !px-2 text-xs" placeholder="0" value={disc.v || ''} onChange={e => setDisc({ ...disc, v: +e.target.value })} />
                          </div>
                        </div>
                      )}
                      <div className="kv-row pt-2 border-t border-slate-500/15">
                        <span className="font-extrabold text-sm">{'\u0915\u0941\u0932 \u0926\u0947\u092f'}</span>
                        <span className="font-extrabold text-lg" style={{ color: 'var(--pri)' }}>{inr(totals.total)}</span>
                      </div>
                    </div>
                  )}
                </div>

                {cart.length > 0 && (
                  <div className="card-3d space-y-2.5">
                    <h3 className="font-extrabold text-sm m-0">{'\u0917\u094d\u0930\u093e\u0939\u0915 \u0914\u0930 \u092d\u0941\u0917\u0924\u093e\u0928'}</h3>
                    <input className="inp-3d" placeholder={'\u0917\u094d\u0930\u093e\u0939\u0915 \u0915\u093e \u0928\u093e\u092e'} value={cust.n} onChange={e => setCust({ ...cust, n: e.target.value })} />
                    <div className="flex gap-2">
                      <input type="tel" maxLength={10} className="inp-3d flex-1" placeholder={'\u092e\u094b\u092c\u093e\u0907\u0932 \u0928\u0902\u092c\u0930'} value={cust.p} onChange={e => setCust({ ...cust, p: e.target.value })} />
                      {cust.p.trim() && (
                        <a href={`tel:${normPhone(cust.p)}`} className="btn-3d btn-call !px-3 text-xs">{'\u0915\u0949\u0932'}</a>
                      )}
                    </div>
                    <div className="flex gap-1.5">
                      {[['paid', '\u092a\u0942\u0930\u093e \u092a\u0947\u0921'], ['udhar', '\u0909\u0927\u093e\u0930'], ['part', '\u0906\u0927\u093e \u092a\u0947\u0921']].filter(([k]) => k === 'paid' || can('addUdhar')).map(([k, lbl]) => (
                        <button key={k} type="button" onClick={() => setPayType(k)} className={`chip flex-1 justify-center ${payType === k ? 'on' : ''}`}>{lbl}</button>
                      ))}
                    </div>
                    {payType === 'part' && (
                      <input type="number" className="inp-3d" placeholder={'\u0905\u092d\u0940 \u092e\u093f\u0932\u0947 \u092a\u0948\u0938\u0947 \u20b9'} value={partAmt} onChange={e => setPartAmt(e.target.value)} />
                    )}
                    {payType !== 'udhar' && (
                      <div className="flex gap-2">
                        {[['\u0928\u0915\u0926', '\u0928\u0915\u0926'], ['UPI', 'UPI']].map(([m, lbl]) => (
                          <button key={m} type="button" onClick={() => setPayMode(m)} className={`chip flex-1 justify-center ${payMode === m ? 'on' : ''}`}>{lbl}</button>
                        ))}
                      </div>
                    )}
                    {payType === 'paid' && payMode === '\u0928\u0915\u0926' && (
                      <div className="pt-2 border-t border-slate-500/15">
                        <label className="fld-lbl">{'\u091b\u0941\u091f\u094d\u091f\u0947 \u0915\u0948\u0932\u0915\u0941\u0932\u0947\u091f\u0930 (\u0926\u093f\u090f \u090f \u20b9)'}</label>
                        <div className="flex gap-1.5">
                          <input type="number" className="inp-3d !w-24 !py-1.5 text-xs" placeholder={'\u20b9'} value={tendered} onChange={e => setTendered(e.target.value)} />
                          {[100, 200, 500].map(n => (
                            <button key={n} type="button" onClick={() => setTendered(String(n))} className="chip !py-1.5 !px-2.5">{'\u20b9'}{n}</button>
                          ))}
                        </div>
                        {(+tendered || 0) > 0 && (
                          <div className="mt-2 text-xs font-extrabold" style={{ color: 'var(--pri)' }}>
                            {'\u0935\u093e\u092a\u0938'}: {inr(Math.max(0, (+tendered || 0) - totals.total))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="card-3d space-y-3">
                <h3 className="font-extrabold text-sm m-0">{'\u0930\u093f\u091f\u0930\u094d\u0928 \u0914\u0930 \u090f\u0915\u094d\u0938\u091a\u0947\u0902\u091c'}</h3>
                <div className="flex gap-2">
                  <input type="number" className="inp-3d flex-1" placeholder={'\u092c\u093f\u0932 \u0928\u0902\u092c\u0930'} value={retBillNoInput} onChange={e => setRetBillNoInput(e.target.value)} />
                  <button type="button" onClick={handleFindReturnBill} className="btn-3d btn-pri px-4 text-xs">{'\u0916\u094b\u091c\u0947\u0902'}</button>
                </div>

                {retSourceBill && (
                  <div className="pt-2 border-t border-slate-500/15 space-y-3">
                    <div className="kv-row text-xs font-bold">
                      <span>Bill #{retSourceBill.no} ({retSourceBill.name || 'Customer'})</span>
                      <span style={{ color: 'var(--pri)' }}>{inr(retSourceBill.total)}</span>
                    </div>

                    {retSourceBill.lines.map((l, idx) => (
                      <div key={idx} className="kv-row py-1.5 border-t border-slate-500/10 text-xs">
                        <div>
                          <div className="font-bold">{l.name} {l.varLabel && `(${l.varLabel})`} ({inr(l.price)})</div>
                          <div className="text-[11px] opacity-65">Qty: {l.qty}</div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button type="button" onClick={() => setRetQtys(p => ({ ...p, [idx]: Math.max(0, (+p[idx] || 0) - 1) }))} className="btn-3d !w-7 !h-7 !p-0">-</button>
                          <span className="w-5 text-center font-extrabold">{+retQtys[idx] || 0}</span>
                          <button type="button" onClick={() => setRetQtys(p => ({ ...p, [idx]: Math.min(l.qty, (+p[idx] || 0) + 1) }))} className="btn-3d !w-7 !h-7 !p-0">+</button>
                        </div>
                      </div>
                    ))}

                    <div>
                      <label className="fld-lbl">{'\u0915\u093e\u0930\u0923'}</label>
                      <select className="sel-theme" value={retReason} onChange={e => setRetReason(e.target.value)}>
                        <option value={'\u0938\u093e\u0907\u091c\u093c / \u092a\u0948\u0915 \u092c\u0926\u0932\u0928\u093e'}>{'\u0938\u093e\u0907\u091c\u093c / \u092a\u0948\u0915 \u092c\u0926\u0932\u0928\u093e'}</option>
                        <option value={'\u092a\u0938\u0902\u0926 \u0928\u0939\u0940\u0902 \u0906\u092f\u093e'}>{'\u092a\u0938\u0902\u0926 \u0928\u0939\u0940\u0902 \u0906\u092f\u093e'}</option>
                        <option value={'\u0921\u0948\u092e\u0947\u091c / \u090f\u0915\u094d\u0938\u092a\u093e\u092f\u0930\u0940'}>{'\u0921\u0948\u092e\u0947\u091c / \u090f\u0915\u094d\u0938\u092a\u093e\u092f\u0930\u0940'}</option>
                      </select>
                    </div>

                    <div>
                      <label className="fld-lbl">{'\u090f\u0915\u094d\u0938\u091a\u0947\u0902\u091c \u0906\u0907\u091f\u092e'}</label>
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
                        <div key={i} className="kv-row text-xs mt-1.5 px-2 py-1 rounded border border-slate-500/15">
                          <span>{ex.name} × {ex.qty}</span>
                          <span>{inr(ex.qty * ex.price)}</span>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-slate-500/15 text-xs space-y-1">
                      <div className="kv-row"><span>Return Credit</span><span className="font-bold text-emerald-600">{inr(retSummary.retCredit)}</span></div>
                      <div className="kv-row"><span>Exchange</span><span className="font-bold">{inr(retSummary.exTotal)}</span></div>
                      <div className="kv-row text-sm font-extrabold pt-1">
                        <span>{retSummary.netDiff < 0 ? 'Refund' : 'Net Due'}</span>
                        <span>{inr(Math.abs(retSummary.netDiff))}</span>
                      </div>
                    </div>

                    <button type="button" onClick={handleIssueReturnSlip} className="btn-3d btn-pri w-full py-2.5 text-xs">Issue Slip</button>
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
                <input className="inp-3d flex-1" placeholder={'\u0928\u093e\u092e \u092f\u093e \u092c\u093e\u0930\u0915\u094b\u0921 \u0938\u0947 \u0938\u094d\u091f\u0949\u0915 \u0916\u094b\u091c\u0947\u0902...'} value={stockQ} onChange={e => setStockQ(e.target.value)} />
                <button type="button" onClick={() => { setScannerTarget('stock'); setManualBarcode(''); setScannerOpen(true); }} className="btn-3d text-xs px-3">{'\u0938\u094d\u0915\u0948\u0928'}</button>
              </div>
              <div className="flex gap-1.5">
                {[['all', '\u0938\u092d\u0940'], ['low', '\u0915\u092e \u0938\u094d\u091f\u0949\u0915'], ['out', '\u0938\u094d\u091f\u0949\u0915 \u0916\u0924\u094d\u092e']].map(([k, lbl]) => (
                  <button key={k} type="button" onClick={() => setStockFilter(k)} className={`chip ${stockFilter === k ? 'on' : ''}`}>{lbl}</button>
                ))}
              </div>
            </div>
              <div className="card-3d mb-4 min-w-0 w-full overflow-visible relative z-10">
              <div className="grid grid-cols-2 gap-3 text-xs min-w-0">
                <div className="min-w-0 relative">
                  <label className="fld-lbl">एजेंसी शॉर्टलिस्ट</label>
                  <button
                    type="button"
                    onClick={() => setOpenShortlistMenu(prev => prev === 'agency' ? null : 'agency')}
                    className="inp-3d w-full min-w-0 flex items-center justify-between gap-2 text-left font-bold !pr-3"
                  >
                    <span className="truncate">
                      {agencyShortlist === 'all' ? 'सभी एजेंसी' : agencyShortlist}
                    </span>
                    <span className="shrink-0 text-xs" style={{ color: 'var(--pri)' }}>▾</span>
                  </button>
                  {openShortlistMenu === 'agency' && (
                    <div className="mt-1.5 rounded-2xl border border-slate-500/20 shadow-xl p-1.5 space-y-1 max-h-48 overflow-y-auto z-30 relative" style={{ background: 'var(--card, #ffffff)' }}>
                      <button
                        type="button"
                        onClick={() => { setAgencyShortlist('all'); setOpenShortlistMenu(null); }}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between ${agencyShortlist === 'all' ? 'text-white' : ''}`}
                        style={agencyShortlist === 'all' ? { background: 'var(--pri)' } : undefined}
                      >
                        <span className="truncate">सभी एजेंसी</span>
                        {agencyShortlist === 'all' && <span>✓</span>}
                      </button>
                      {agencyOptions.map(ag => (
                        <button
                          key={ag}
                          type="button"
                          onClick={() => { setAgencyShortlist(ag); setOpenShortlistMenu(null); }}
                          className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between ${agencyShortlist === ag ? 'text-white' : 'hover:opacity-80'}`}
                          style={agencyShortlist === ag ? { background: 'var(--pri)' } : { background: 'var(--pri-soft)' }}
                        >
                          <span className="truncate">{ag}</span>
                          {agencyShortlist === ag && <span>✓</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="min-w-0 relative">
                  <label className="fld-lbl">प्रोडक्ट शॉर्टलिस्ट</label>
                  <button
                    type="button"
                    onClick={() => setOpenShortlistMenu(prev => prev === 'product' ? null : 'product')}
                    className="inp-3d w-full min-w-0 flex items-center justify-between gap-2 text-left font-bold !pr-3"
                  >
                    <span className="truncate">
                      {productShortlist === 'all'
                        ? 'सभी प्रोडक्ट'
                        : (store.items.find(it => it.id === productShortlist)?.name || 'सभी प्रोडक्ट')}
                    </span>
                    <span className="shrink-0 text-xs" style={{ color: 'var(--pri)' }}>▾</span>
                  </button>
                  {openShortlistMenu === 'product' && (
                    <div className="mt-1.5 rounded-2xl border border-slate-500/20 shadow-xl p-1.5 space-y-1 max-h-48 overflow-y-auto z-30 relative" style={{ background: 'var(--card, #ffffff)' }}>
                      <button
                        type="button"
                        onClick={() => { setProductShortlist('all'); setOpenShortlistMenu(null); }}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between ${productShortlist === 'all' ? 'text-white' : ''}`}
                        style={productShortlist === 'all' ? { background: 'var(--pri)' } : undefined}
                      >
                        <span className="truncate">सभी प्रोडक्ट</span>
                        {productShortlist === 'all' && <span>✓</span>}
                      </button>
                      {store.items.map(it => (
                        <button
                          key={it.id}
                          type="button"
                          onClick={() => { setProductShortlist(it.id); setOpenShortlistMenu(null); }}
                          className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between ${productShortlist === it.id ? 'text-white' : 'hover:opacity-80'}`}
                          style={productShortlist === it.id ? { background: 'var(--pri)' } : { background: 'var(--pri-soft)' }}
                        >
                          <span className="truncate">{it.name}</span>
                          {productShortlist === it.id && <span>✓</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {can('editStock') && (
              <form onSubmit={handleAddStockItem} className="card-3d mt-4 space-y-2.5 min-w-0 w-full">
                <h3 className="font-extrabold text-sm m-0">{'\u0928\u092f\u093e \u0906\u0907\u091f\u092e \u091c\u094b\u095c\u0947\u0902'}</h3>
                <input className="inp-3d" placeholder={'\u0906\u0907\u091f\u092e \u0915\u093e \u0928\u093e\u092e *'} value={newItemForm.name} onChange={e => setNewItemForm({ ...newItemForm, name: e.target.value })} />
                <div className="grid grid-cols-3 gap-2">
                  <input type="number" className="inp-3d" placeholder={'\u0915\u0940\u092e\u0924 \u20b9'} value={newItemForm.price} onChange={e => setNewItemForm({ ...newItemForm, price: e.target.value })} />
                  <input type="number" className="inp-3d" placeholder={'\u0932\u093e\u0917\u0924 \u20b9'} value={newItemForm.cost} onChange={e => setNewItemForm({ ...newItemForm, cost: e.target.value })} />
                  <input type="number" className="inp-3d" placeholder={'\u0938\u094d\u091f\u0949\u0915'} value={newItemForm.stock} onChange={e => setNewItemForm({ ...newItemForm, stock: e.target.value })} />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <input className="inp-3d" placeholder={'\u092a\u0948\u0915 (\u091c\u0948\u0938\u0947 1kg)'} value={newItemForm.varLabel} onChange={e => setNewItemForm({ ...newItemForm, varLabel: e.target.value })} />
                  <input type="number" className="inp-3d" placeholder={'\u092a\u0948\u0915 \u0930\u0947\u091f \u20b9'} value={newItemForm.varPrice} onChange={e => setNewItemForm({ ...newItemForm, varPrice: e.target.value })} />
                  <input type="number" className="inp-3d" placeholder={'\u092a\u0948\u0915 \u0938\u094d\u091f\u0949\u0915'} value={newItemForm.varStock} onChange={e => setNewItemForm({ ...newItemForm, varStock: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="fld-lbl">बारकोड</label>
                    <div className="flex gap-1.5">
                      <input className="inp-3d flex-1" placeholder="890..." value={newItemForm.barcode} onChange={e => setNewItemForm({ ...newItemForm, barcode: e.target.value })} />
                      <button type="button" onClick={() => { setScannerTarget('stock'); setManualBarcode(''); setScannerOpen(true); }} className="btn-3d !px-2.5 text-xs">स्कैन</button>
                    </div>
                  </div>
                  <div>
                    <label className="fld-lbl">एक्सपायरी तारीख (Expiry)</label>
                    <input type="date" className="inp-3d" value={newItemForm.expiryDate} onChange={e => setNewItemForm({ ...newItemForm, expiryDate: e.target.value })} />
                  </div>
                </div>
                <button type="submit" className="btn-3d btn-pri w-full py-2.5 text-xs">स्टॉक में सेव करें</button>
              </form>
            )}

            <div className="card-3d divide-y divide-slate-500/15">
              {filteredStock.map(it => {
                const tot = it.variants?.length ? it.variants.reduce((a, v) => a + (+v.stock || 0), 0) : (+it.stock || 0);
                return (
                  <div
                    key={it.id}
                    onClick={() => {
                      const latestB = store.buys.find(b => b.item === it.id || b.name === it.name);
                      setSelectedStockItem(it);
                      setStockSupplierForm({
                        agencyName: it.supplierAgency ?? latestB?.sup ?? '',
                        contactName: it.supplierPerson ?? latestB?.contactName ?? '',
                        contactPhone: it.supplierPhone ?? latestB?.contactPhone ?? ''
                      });
                    }}
                    className="kv-row cursor-pointer"
                  >
                    <div>
                      <div className="font-bold text-sm">{it.name}</div>
                      <div className="text-[11px] opacity-70">Stock: {tot} {it.variants?.length ? `· ${it.variants.map(v => v.label).join(', ')}` : ''}{it.expiryDate ? ` · Exp: ${it.expiryDate}` : ''}</div>
                    </div>
                    <span className="font-extrabold text-sm shrink-0" style={{ color: 'var(--pri)' }}>{inr(it.variants?.[0]?.price ?? it.price)}{it.variants?.length ? '+' : ''}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'buy' && (
          <div>
            <form onSubmit={handleSavePurchase} className="card-3d space-y-2.5">
              <h3 className="font-extrabold text-sm m-0">{'\u0928\u0908 \u0916\u0930\u0940\u0926 \u0926\u0930\u094d\u091c \u0915\u0930\u0947\u0902'}</h3>
              <select className="sel-theme" value={buyForm.itemId || store.items[0]?.id || ''} onChange={e => setBuyForm({ ...buyForm, itemId: e.target.value })}>
                {store.items.map(it => <option key={it.id} value={it.id}>{it.name}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" className="inp-3d" placeholder={'\u092e\u093e\u0924\u094d\u0930\u093e (Qty) *'} value={buyForm.qty} onChange={e => setBuyForm({ ...buyForm, qty: e.target.value })} />
                <input type="number" className="inp-3d" placeholder={'\u0916\u0930\u0940\u0926 \u0930\u0947\u091f \u20b9'} value={buyForm.cost} onChange={e => setBuyForm({ ...buyForm, cost: e.target.value })} />
              </div>
              <input className="inp-3d" placeholder={'\u090f\u091c\u0947\u0902\u0938\u0940 / \u0938\u092a\u094d\u0932\u093e\u092f\u0930 \u0915\u093e \u0928\u093e\u092e'} value={buyForm.sup} onChange={e => setBuyForm({ ...buyForm, sup: e.target.value })} />
              <div className="grid grid-cols-2 gap-2">
                <input className="inp-3d" placeholder={'\u0938\u0902\u092a\u0930\u094d\u0915 \u0935\u094d\u092f\u0915\u094d\u0924\u093f'} value={buyForm.contactName} onChange={e => setBuyForm({ ...buyForm, contactName: e.target.value })} />
                <input type="tel" maxLength={10} className="inp-3d" placeholder={'\u0938\u0902\u092a\u0930\u094d\u0915 \u092e\u094b\u092c\u093e\u0907\u0932'} value={buyForm.contactPhone} onChange={e => setBuyForm({ ...buyForm, contactPhone: e.target.value })} />
              </div>
              <button type="submit" className="btn-3d btn-pri w-full py-2.5 text-xs">{'\u0916\u0930\u0940\u0926 \u0938\u0947\u0935 \u0915\u0930\u0947\u0902'}</button>
            </form>

            <div className="card-3d divide-y divide-slate-500/15">
              <div className="space-y-2 mb-2">
                <h3 className="font-extrabold text-sm m-0">खरीद हिस्ट्री (शॉर्टलिस्ट)</h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <select className="sel-theme" value={agencyShortlist} onChange={e => setAgencyShortlist(e.target.value)}>
                    <option value="all">सभी एजेंसी</option>
                    {agencyOptions.map(ag => <option key={ag} value={ag}>{ag}</option>)}
                  </select>
                  <select className="sel-theme" value={productShortlist} onChange={e => setProductShortlist(e.target.value)}>
                    <option value="all">सभी प्रोडक्ट</option>
                    {store.items.map(it => <option key={it.id} value={it.id}>{it.name}</option>)}
                  </select>
                </div>
              </div>
              {shortlistedBuys.map(b => (
                <div key={b.id} onClick={() => setSelectedBuy(b)} className="kv-row cursor-pointer">
                  <div>
                    <div className="font-bold text-sm">{b.name}</div>
                    <div className="text-[11px] opacity-70">{fmtDate(b.date)}{b.sup ? ` · ${b.sup}` : ''}{b.contactName ? ` · ${b.contactName}` : ''}</div>
                  </div>
                  <span className="font-extrabold text-sm shrink-0" style={{ color: 'var(--pri)' }}>{inr(b.qty * b.cost)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'khata' && (
          <div>
            <div className="card-3d space-y-2.5">
              <div className="text-xs opacity-70 font-bold">{'\u0915\u0941\u0932 \u092c\u093e\u091c\u093c\u093e\u0930 \u092e\u0947\u0902 \u0909\u0927\u093e\u0930\u0940 \u092c\u093e\u0915\u0940'}</div>
              <div className="text-2xl font-extrabold" style={{ color: 'var(--pri)' }}>
                {inr(ledger.reduce((a, c) => a + c.due, 0))}
              </div>
              <input className="inp-3d" placeholder={'\u0917\u094d\u0930\u093e\u0939\u0915 \u0915\u093e \u0928\u093e\u092e \u092f\u093e \u0928\u0902\u092c\u0930 \u0916\u094b\u091c\u0947\u0902...'} value={khataQ} onChange={e => setKhataQ(e.target.value)} />
            </div>

            <div className="card-3d divide-y divide-slate-500/15">
              {ledger.filter(c => !khataQ.trim() || (c.name || '').toLowerCase().includes(khataQ.toLowerCase()) || (c.phone || '').includes(khataQ.trim())).map(c => (
                <div key={c.key} onClick={() => setSelectedKhata(c)} className="kv-row cursor-pointer">
                  <div>
                    <div className="font-bold text-sm">{c.name || c.phone}</div>
                    <div className="text-[11px] opacity-70">{c.phone}</div>
                  </div>
                  <span className={`font-extrabold text-sm shrink-0 ${c.due > 0.5 ? 'text-rose-500' : 'text-emerald-600'}`}>
                    {c.due > 0.5 ? inr(c.due) : '\u091a\u0941\u0915\u0924\u093e'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'rep' && (
          <div>
            <div className="card-3d space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-extrabold text-sm m-0">तारीख फ़िल्टर व एक्सपोर्ट</h3>
                <div className="flex gap-1.5">
                  <button type="button" onClick={handleExportFilteredCsv} className="btn-3d !py-1 !px-2.5 text-xs" style={{ color: 'var(--pri)', borderColor: 'var(--pri)' }}>CSV</button>
                  <button type="button" onClick={handleDownloadReportPdf} className="btn-3d !py-1 !px-2.5 text-xs" style={{ color: 'var(--pri)', borderColor: 'var(--pri)' }}>PDF</button>
                </div>
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                {[
                  ['today', 'आज (Today)'],
                  ['yesterday', 'कल (Yesterday)'],
                  ['7d', 'पिछले 7 दिन'],
                  ['month', 'पिछला महीना'],
                  ['custom', 'कस्टम तारीख']
                ].map(([k, lbl]) => (
                  <button key={k} type="button" onClick={() => setDateFilter(k)} className={`chip shrink-0 ${dateFilter === k ? 'on' : ''}`}>{lbl}</button>
                ))}
              </div>
              {dateFilter === 'custom' && (
                <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                  <div>
                    <label className="fld-lbl">शुरू तारीख</label>
                    <input type="date" className="inp-3d" value={customDates.from} onChange={e => setCustomDates(p => ({ ...p, from: e.target.value }))} />
                  </div>
                  <div>
                    <label className="fld-lbl">आख़िरी तारीख</label>
                    <input type="date" className="inp-3d" value={customDates.to} onChange={e => setCustomDates(p => ({ ...p, to: e.target.value }))} />
                  </div>
                </div>
              )}
              <div className="text-[11px] opacity-70 font-semibold">
                फ़िल्टर रिकॉर्ड: {filteredBills.length} बिल · {filteredReturns.length} रिटर्न
              </div>
            </div>
            <div ref={reportRef} className="card-3d space-y-2.5">
              <div className="kv-row">
                <h3 className="font-extrabold text-sm m-0">{'\u0906\u091c \u0915\u093e \u0917\u0932\u094d\u0932\u093e \u0915\u094d\u0932\u094b\u091c\u093f\u0902\u0917'}</h3>
                <button type="button" onClick={handleDownloadReportPdf} className="btn-3d btn-pri !py-1.5 !px-3 text-xs">PDF</button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl border border-slate-500/15"><div className="opacity-65">{'\u0906\u091c \u0928\u0915\u0926 \u092e\u093f\u0932\u093e'}</div><div className="font-extrabold text-sm mt-0.5">{inr(cashIn)}</div></div>
                <div className="p-2.5 rounded-xl border border-slate-500/15"><div className="opacity-65">{'\u0906\u091c UPI \u092e\u093f\u0932\u093e'}</div><div className="font-extrabold text-sm mt-0.5" style={{ color: 'var(--pri)' }}>{inr(upiIn)}</div></div>
                <div className="p-2.5 rounded-xl border border-slate-500/15"><div className="opacity-65">{'\u0906\u091c \u0928\u092f\u093e \u0909\u0927\u093e\u0930'}</div><div className="font-extrabold text-sm mt-0.5 text-amber-600">{inr(udharOut)}</div></div>
                <div className="p-2.5 rounded-xl border border-slate-500/15"><div className="opacity-65">{'\u0906\u091c \u0930\u093f\u091f\u0930\u094d\u0928 \u0930\u093f\u092b\u0902\u0921'}</div><div className="font-extrabold text-sm mt-0.5 text-rose-500">- {inr(refundToday)}</div></div>
              </div>
              <div className="kv-row p-3 rounded-2xl bg-emerald-500/10">
                <span className="text-xs font-extrabold text-emerald-700">{'\u0917\u0932\u094d\u0932\u0947 \u092e\u0947\u0902 \u0936\u0941\u0926\u094d\u0927 \u0928\u0915\u0926'}</span>
                <span className="text-base font-extrabold text-emerald-700">{inr(netCashDrawer)}</span>
              </div>
            </div>

            <div className="card-3d divide-y divide-slate-500/15">
              <h3 className="font-extrabold text-sm mb-2">{'\u092c\u093f\u0932 \u0935 \u0930\u093f\u091f\u0930\u094d\u0928 \u0930\u0938\u0940\u0926\u0947\u0902'}</h3>
              {filteredReturns.map(r => (
                <div key={r.id} onClick={() => setActiveReturnModal(r)} className="kv-row cursor-pointer">
                  <div>
                    <div className="font-bold text-sm" style={{ color: 'var(--pri)' }}>{r.no} (Ref #{r.origBillNo})</div>
                    <div className="text-[11px] opacity-70">{fmtDate(r.date)} · {r.reason}</div>
                  </div>
                  <span className="font-extrabold text-xs text-rose-500 shrink-0">{r.netDiff < 0 ? `- ${inr(Math.abs(r.netDiff))}` : inr(r.netDiff)}</span>
                </div>
              ))}
              {filteredBills.map(b => (
                <div key={b.id} onClick={() => setActiveBillModal(b)} className="kv-row cursor-pointer">
                  <div>
                    <div className="font-bold text-sm">#{b.no} {b.name || ''}</div>
                    <div className="text-[11px] opacity-70">{fmtDate(b.date)} · {b.mode}</div>
                  </div>
                  <span className="font-extrabold text-sm shrink-0" style={{ color: 'var(--pri)' }}>{inr(b.total)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        
        
        {tab === 'set' && (
          <div className="space-y-3">
            <form onSubmit={handleSaveShopSettings} className="card-3d space-y-2.5 text-xs">
              <div className="kv-row pt-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  {shopSettingsForm.shopIconDataUrl ? (
                    <img src={shopSettingsForm.shopIconDataUrl} alt="Shop Icon" className="w-11 h-11 rounded-2xl object-cover shrink-0 border border-slate-500/20 bg-white" />
                  ) : (
                    <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 btn-pri">
                      <Receipt size={18} />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="font-extrabold text-sm truncate">{shopSettingsForm.shopName || activeUser.shopName || 'मेरी दुकान'}</div>
                    <div className="opacity-70 truncate">फ़ोन: {normPhone(shopSettingsForm.shopPhone || activeUser.phone || '') || '—'}</div>
                  </div>
                </div>
                <button type="button" onClick={handleLogout} className="btn-3d btn-danger !py-1.5 !px-3 text-xs shrink-0">बाहर</button>
              </div>

              <div>
                <label className="fld-lbl">दुकान का नाम</label>
                <input className="inp-3d" placeholder="दुकान का नाम" value={shopSettingsForm.shopName} onChange={e => setShopSettingsForm({ ...shopSettingsForm, shopName: e.target.value })} />
              </div>

              <div>
                <label className="fld-lbl">दुकान का मोबाइल नंबर</label>
                <input type="tel" maxLength={10} className="inp-3d" placeholder="98XXXXXXXX" value={shopSettingsForm.shopPhone} onChange={e => setShopSettingsForm({ ...shopSettingsForm, shopPhone: onlyTenDigits(e.target.value) })} />
              </div>

              <div>
                <label className="fld-lbl">दुकान आइकन इमेज अपलोड करें (वैकल्पिक)</label>
                <input
                  type="file"
                  accept="image/*"
                  className="inp-3d !py-1.5 text-xs"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      setShopSettingsForm(p => ({ ...p, shopIconDataUrl: String(reader.result || '') }));
                      showToast('दुकान आइकन इमेज जुड़ गई');
                    };
                    reader.readAsDataURL(file);
                  }}
                />
                {shopSettingsForm.shopIconDataUrl && (
                  <div className="mt-2 flex items-center justify-between p-2 rounded-xl border border-slate-500/15 bg-white text-slate-900">
                    <img src={shopSettingsForm.shopIconDataUrl} alt="Shop Icon Preview" className="w-12 h-12 rounded-lg object-cover" />
                    <button type="button" onClick={() => setShopSettingsForm(p => ({ ...p, shopIconDataUrl: '' }))} className="btn-3d btn-danger !py-1 !px-2.5 text-[11px]">आइकन हटाएँ</button>
                  </div>
                )}
              </div>

              <div>
                <label className="fld-lbl">UPI ID (वैकल्पिक)</label>
                <input className="inp-3d" placeholder="shopname@upi" value={shopSettingsForm.upiId} onChange={e => setShopSettingsForm({ ...shopSettingsForm, upiId: e.target.value })} />
              </div>

              <div>
                <label className="fld-lbl">UPI QR कोड इमेज (वैकल्पिक)</label>
                <input
                  type="file"
                  accept="image/*"
                  className="inp-3d !py-1.5 text-xs"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => {
                      setShopSettingsForm(p => ({ ...p, qrDataUrl: String(reader.result || '') }));
                      showToast('QR कोड जुड़ गया');
                    };
                    reader.readAsDataURL(file);
                  }}
                />
                {shopSettingsForm.qrDataUrl && (
                  <div className="mt-2 flex items-center justify-between p-2 rounded-xl border border-slate-500/15 bg-white text-slate-900">
                    <img src={shopSettingsForm.qrDataUrl} alt="Shop QR" className="w-16 h-16 object-contain" />
                    <button type="button" onClick={() => setShopSettingsForm(p => ({ ...p, qrDataUrl: '' }))} className="btn-3d btn-danger !py-1 !px-2.5 text-[11px]">QR हटाएँ</button>
                  </div>
                )}
              </div>

              <button type="submit" className="btn-3d btn-pri w-full py-2.5 text-xs">दुकान जानकारी सेव करें</button>
            </form>

            {activeUser.role === 'owner' && (
              <div className="card-3d space-y-3 text-xs">
                <form onSubmit={handleCreateInvite} className="space-y-2.5">
                  <h3 className="font-extrabold text-sm m-0">स्टाफ के लिए इनवाइट लिंक बनाएँ</h3>
                  <input className="inp-3d" placeholder="स्टाफ का नाम *" value={inviteForm.name} onChange={e => setInviteForm({ ...inviteForm, name: e.target.value })} />
                  <input type="tel" maxLength={10} className="inp-3d" placeholder="स्टाफ का 10-अंक मोबाइल *" value={inviteForm.phone} onChange={e => setInviteForm({ ...inviteForm, phone: onlyTenDigits(e.target.value) })} />
                  <div className="perm-grid">
                    {PERM_LIST.map(([k, lbl]) => (
                      <label key={k} className="perm-item">
                        <input type="checkbox" checked={!!inviteForm.perm[k]} onChange={e => setInviteForm({ ...inviteForm, perm: { ...inviteForm.perm, [k]: e.target.checked } })} />
                        <span className="truncate">{lbl}</span>
                      </label>
                    ))}
                  </div>
                  <button type="submit" className="btn-3d btn-pri w-full py-2.5 text-xs">इनवाइट लिंक जेनरेट करें</button>
                </form>

                {inviteShareUrl && (
                  <div className="p-3 rounded-2xl border border-slate-500/20 space-y-2" style={{ background: 'var(--pri-soft)' }}>
                    <div className="font-extrabold">तैयार इनवाइट लिंक</div>
                    <div className="font-semibold break-all p-2 rounded-xl bg-white/85 text-slate-900">{inviteShareUrl}</div>
                    <button type="button" onClick={() => { navigator.clipboard?.writeText(inviteShareUrl); showToast('लिंक कॉपी हो गया'); }} className="btn-3d w-full !py-1.5 text-xs">कॉपी लिंक</button>
                  </div>
                )}

                {store.staff.length > 0 && (
                  <div className="pt-2 border-t border-slate-500/15 space-y-2">
                    <div className="font-extrabold">जुड़े हुए स्टाफ ({store.staff.length})</div>
                    {store.staff.map(st => (
                      <div key={st.id} className="kv-row border-t border-slate-500/10">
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
              </div>
            )}

            
            <form onSubmit={handleChangePassword} className="card-3d space-y-2.5 text-xs">
              <h3 className="font-extrabold text-sm m-0">पासवर्ड बदलें (Change Password)</h3>
              <div className="text-[11px] opacity-70">
                न्यूनतम 8 अक्षर — बड़ा अक्षर (A-Z), छोटा अक्षर (a-z), अंक (0-9) और स्पेशल कैरेक्टर (!@#$) ज़रूरी हैं।
              </div>
              <div>
                <label className="fld-lbl">वर्तमान पासवर्ड</label>
                <input
                  type="password"
                  className="inp-3d"
                  placeholder="मौजूदा पासवर्ड डालें"
                  value={changePwForm.currentPassword}
                  onChange={e => setChangePwForm(p => ({ ...p, currentPassword: e.target.value }))}
                />
              </div>
              <div>
                <label className="fld-lbl">नया पासवर्ड</label>
                <input
                  type="password"
                  className="inp-3d"
                  placeholder="जैसे: Shop@1234"
                  value={changePwForm.newPassword}
                  onChange={e => setChangePwForm(p => ({ ...p, newPassword: e.target.value }))}
                />
              </div>
              <div>
                <label className="fld-lbl">नया पासवर्ड कन्फ़र्म करें</label>
                <input
                  type="password"
                  className="inp-3d"
                  placeholder="नया पासवर्ड दोबारा लिखें"
                  value={changePwForm.confirmPassword}
                  onChange={e => setChangePwForm(p => ({ ...p, confirmPassword: e.target.value }))}
                />
              </div>
              <button type="submit" disabled={changingPw} className="btn-3d btn-pri w-full py-2.5 text-xs">
                {changingPw ? 'अपडेट हो रहा है...' : 'पासवर्ड अपडेट करें'}
              </button>
            </form>

            <form onSubmit={handleJoinWithInviteInSettings} className="card-3d space-y-2.5 text-xs">
              <h3 className="font-extrabold text-sm m-0">स्टाफ इनवाइट लिंक / कोड से जुड़ें</h3>
              <input className="inp-3d" placeholder="इनवाइट लिंक या कोड (INV-...)" value={joinInviteForm.code} onChange={e => setJoinInviteForm(p => ({ ...p, code: e.target.value }))} />
              <input type="password" className="inp-3d" placeholder="नया पासवर्ड (कम से कम 4 अक्षर)" value={joinInviteForm.password} onChange={e => setJoinInviteForm(p => ({ ...p, password: e.target.value }))} />
              <button type="submit" className="btn-3d w-full py-2 text-xs">इनवाइट जॉइन करें</button>
            </form>

            <div className="card-3d space-y-2 text-xs">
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
                  showToast('बैकअप डाउनलोड हुआ');
                }} className="btn-3d text-xs py-2.5">बैकअप डाउनलोड</button>
                <button type="button" onClick={() => { setStore(makeSeedData()); showToast('डेमो डेटा लोड हुआ'); }} className="btn-3d text-xs py-2.5">डेमो डेटा भरें</button>
              </div>
            </div>
          </div>
        )}
      </main>

      {tab === 'bill' && billMode === 'sale' && cart.length > 0 && (
        <div id="checkout-bar">
          <div>
            <div className="text-[11px] opacity-70 font-bold">{cart.length} items</div>
            <div className="text-lg font-extrabold" style={{ color: 'var(--pri)' }}>{inr(totals.total)}</div>
          </div>
          <button type="button" onClick={handleCreateBill} className="btn-3d btn-pri !py-3 !px-5 text-sm">{'\u092c\u093f\u0932 \u092c\u0928\u093e\u090f\u0902'}</button>
        </div>
      )}

      <div id="nav-wrap">
        <nav id="nav">
          {[
            ['bill', 'बिल', 'Bill', Receipt],
            ['stock', 'स्टॉक', 'Stock', Boxes],
            ['buy', 'खरीद', 'Buy', ShoppingBag],
            ['khata', 'उधारी', 'Khata', BookOpen],
            ['rep', 'रिपोर्ट', 'Report', BarChart3],
            ['set', 'सेटिंग', 'Settings', Settings]
          ].map(([k, hiLbl, enLbl, IconComp]) => (
            <button key={k} type="button" onClick={() => setTab(k)} className={`nav-btn ${tab === k ? 'on' : ''}`}>
              <IconComp size={16} strokeWidth={2.2} />
              <span>{lang === 'en' ? enLbl : hiLbl}</span>
            </button>
          ))}
        </nav>
      </div>

      {scannerOpen && (
        <div className="drawer-backdrop" onClick={() => setScannerOpen(false)}>
          <div className="bottom-drawer space-y-3" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <div className="drawer-handle m-0" />
              <button type="button" aria-label="Close" onClick={closeActiveDrawers} className="btn-3d !py-1 !px-2.5 text-xs font-extrabold">✕</button>
            </div>
            <div className="kv-row">
              <div>
                <h3 className="font-extrabold text-base m-0">बारकोड स्कैनर</h3>
                <div className="text-[11px] opacity-70">{scanBusy ? 'प्रोडक्ट विवरण खोजा जा रहा है...' : (scanHint || 'कैमरा या फ़ोटो से स्कैन करें')}</div>
              </div>
              <button type="button" onClick={() => setScannerOpen(false)} className="btn-3d !py-1 !px-2.5 text-xs">बंद करें</button>
            </div>
            <video ref={videoRef} playsInline muted className="w-full h-44 rounded-2xl bg-black object-cover" />
            <div>
              <label className="fld-lbl">या प्रोडक्ट बारकोड की फ़ोटो लें / चुनें</label>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                className="inp-3d !py-1.5 text-xs"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setScanBusy(true);
                  const reader = new FileReader();
                  reader.onload = async () => {
                    const dataUrl = String(reader.result || '');
                    const img = new Image();
                    img.onload = async () => {
                      const code = await decodeBarcodeFromSource(img) || await decodeBarcodeFromSource(dataUrl);
                      setScanBusy(false);
                      if (code) {
                        applyScannedBarcode(code);
                      } else {
                        showToast('फ़ोटो से बारकोड स्पष्ट नहीं दिखा — नंबर नीचे लिखें');
                      }
                    };
                    img.onerror = () => {
                      setScanBusy(false);
                      showToast('फ़ोटो लोड नहीं हो सकी');
                    };
                    img.src = dataUrl;
                  };
                  reader.readAsDataURL(file);
                }}
              />
            </div>
            <div className="flex gap-2">
              <input className="inp-3d flex-1" placeholder="बारकोड नंबर (जैसे 890...)" value={manualBarcode} onChange={e => setManualBarcode(e.target.value)} />
              <button type="button" onClick={() => applyScannedBarcode(manualBarcode)} className="btn-3d btn-pri px-4 text-xs">खोजें</button>
            </div>
          </div>
        </div>
      )}

      {variantItem && (
        <div className="drawer-backdrop" onClick={() => setVariantItem(null)}>
          <div className="bottom-drawer" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <div className="drawer-handle m-0" />
              <button type="button" aria-label="Close" onClick={closeActiveDrawers} className="btn-3d !py-1 !px-2.5 text-xs font-extrabold">✕</button>
            </div>
            <h3 className="font-extrabold text-base mb-3">{variantItem.name}</h3>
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

      {activeBillModal && (() => {
        const bTotal = +activeBillModal.total || 0;
        const bPaid = +activeBillModal.paid || 0;
        const bDue = Math.max(0, bTotal - bPaid);
        const shopMeta = {
          shopName: shopSettingsForm.shopName || activeUser.shopName || 'मेरी दुकान',
          shopPhone: displayShopPhone || ''
        };
        const waText = formatBillWhatsAppMessage(activeBillModal, shopMeta);
        const waPhone = normPhone(activeBillModal.phone || '');
        const waHref = waPhone
          ? `https://wa.me/91${waPhone}?text=${encodeURIComponent(waText)}`
          : `https://wa.me/?text=${encodeURIComponent(waText)}`;

        return (
          <div className="drawer-backdrop" onClick={() => setActiveBillModal(null)}>
            <div className="bottom-drawer" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-2">
                <div className="drawer-handle m-0" />
                <button type="button" aria-label="Close" onClick={closeActiveDrawers} className="btn-3d !py-1 !px-2.5 text-xs font-extrabold">✕</button>
              </div>
              <div className="receipt-paper space-y-1">
                <div className="text-center font-extrabold text-base">{shopMeta.shopName}</div>
                {shopMeta.shopPhone && <div className="text-center text-[11px] text-slate-600 font-semibold">फ़ोन: {shopMeta.shopPhone}</div>}
                <div className="text-center text-xs text-slate-500">बिल #{activeBillModal.no} · {fmtDate(activeBillModal.date)}</div>
                {(activeBillModal.name || activeBillModal.phone) && (
                  <div className="text-xs text-slate-700 font-semibold pt-1">
                    ग्राहक: {activeBillModal.name || 'ग्राहक'}{activeBillModal.phone ? ` (${activeBillModal.phone})` : ''}
                  </div>
                )}
                <hr />
                {(activeBillModal.lines || []).map((l, i) => (
                  <div key={i} className="kv-row text-xs">
                    <div>
                      <div className="font-bold">{l.name} {l.varLabel && `(${l.varLabel})`}</div>
                      <div className="text-[11px] text-slate-500">{l.qty} × {inr(l.price)}</div>
                    </div>
                    <b>{inr((+l.qty || 0) * (+l.price || 0))}</b>
                  </div>
                ))}
                <hr />
                <div className="kv-row text-xs">
                  <span className="text-slate-600">भुगतान माध्यम</span>
                  <b>{activeBillModal.mode || (bDue > 0 ? 'उधार' : 'नकद')}</b>
                </div>
                <div className="kv-row text-sm font-extrabold">
                  <span>कुल बिल</span>
                  <span>{inr(bTotal)}</span>
                </div>
                <div className="kv-row text-xs font-bold text-emerald-700">
                  <span>जमा राशि (Paid)</span>
                  <span>{inr(bPaid)}</span>
                </div>
                <div className="kv-row text-xs font-bold text-rose-600">
                  <span>बाकी उधार (Due)</span>
                  <span>{inr(bDue)}</span>
                </div>
                {activeQrUrl && (
                  <div className="mt-3 pt-3 border-t border-dashed border-slate-300 text-center">
                    <img src={activeQrUrl} alt="UPI QR" className="w-32 h-32 mx-auto" />
                    <div className="text-[11px] text-slate-600 font-bold mt-1">UPI: {activeUser.upiId}</div>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => downloadBillPdf(activeBillModal, shopMeta, showToast)}
                  className="btn-3d btn-pri text-xs py-2.5"
                >
                  PDF डाउनलोड
                </button>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-3d btn-wa text-xs py-2.5"
                >
                  WhatsApp
                </a>
                <button type="button" onClick={() => setActiveBillModal(null)} className="btn-3d text-xs py-2.5">बंद करें</button>
              </div>
            </div>
          </div>
        );
      })()}()}

      {activeReturnModal && (
        <div className="drawer-backdrop" onClick={() => setActiveReturnModal(null)}>
          <div className="bottom-drawer" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <div className="drawer-handle m-0" />
              <button type="button" aria-label="Close" onClick={closeActiveDrawers} className="btn-3d !py-1 !px-2.5 text-xs font-extrabold">✕</button>
            </div>
            <div className="receipt-paper">
              <div className="text-center font-extrabold text-base">{activeReturnModal.no} (Ref #{activeReturnModal.origBillNo})</div>
              <div className="text-center text-xs text-slate-500">{fmtDate(activeReturnModal.date)} · {activeReturnModal.reason}</div>
              <hr />
              <div className="kv-row text-xs"><span>Credit</span><b>{inr(activeReturnModal.retCredit)}</b></div>
              <div className="kv-row text-xs"><span>Exchange</span><b>{inr(activeReturnModal.exTotal)}</b></div>
              <hr />
              <div className="kv-row text-sm font-extrabold">
                <span>{activeReturnModal.netDiff < 0 ? 'Refund' : 'Net Due'}</span>
                <span>{inr(Math.abs(activeReturnModal.netDiff))}</span>
              </div>
            </div>
            <button type="button" onClick={() => setActiveReturnModal(null)} className="btn-3d btn-pri w-full mt-3 text-xs py-2.5">Close</button>
          </div>
        </div>
      )}

      {selectedBuy && (
        <div className="drawer-backdrop" onClick={() => setSelectedBuy(null)}>
          <div className="bottom-drawer" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <div className="drawer-handle m-0" />
              <button type="button" aria-label="Close" onClick={closeActiveDrawers} className="btn-3d !py-1 !px-2.5 text-xs font-extrabold">✕</button>
            </div>
            <h3 className="font-extrabold text-base mb-2">{'\u0916\u0930\u0940\u0926 \u0914\u0930 \u0938\u092a\u094d\u0932\u093e\u092f\u0930 \u0935\u093f\u0935\u0930\u0923'}</h3>
            <div className="space-y-1 text-xs">
              <div className="kv-row"><span className="opacity-70">{'\u0906\u0907\u091f\u092e'}</span><b className="text-right">{selectedBuy.name}</b></div>
              <div className="kv-row"><span className="opacity-70">{'\u092e\u093e\u0924\u094d\u0930\u093e × \u0930\u0947\u091f'}</span><b className="text-right">{selectedBuy.qty} × {inr(selectedBuy.cost)} = {inr(selectedBuy.qty * selectedBuy.cost)}</b></div>
              <div className="kv-row"><span className="opacity-70">{'\u090f\u091c\u0947\u0902\u0938\u0940'}</span><b className="text-right">{selectedBuy.sup || '—'}</b></div>
              <div className="kv-row"><span className="opacity-70">{'\u0938\u0902\u092a\u0930\u094d\u0915 \u0935\u094d\u092f\u0915\u094d\u0924\u093f'}</span><b className="text-right">{selectedBuy.contactName || '—'}</b></div>
              <div className="kv-row">
                <span className="opacity-70">{'\u092e\u094b\u092c\u093e\u0907\u0932'}</span>
                <div className="flex items-center gap-2">
                  <b>{selectedBuy.contactPhone || '—'}</b>
                  {selectedBuy.contactPhone && <a href={`tel:${selectedBuy.contactPhone}`} className="btn-3d btn-call !py-1 !px-2.5 text-xs">{'\u0915\u0949\u0932'}</a>}
                </div>
              </div>
            </div>
            <button type="button" onClick={() => setSelectedBuy(null)} className="btn-3d btn-pri w-full mt-3 text-xs py-2.5">OK</button>
          </div>
        </div>
      )}

      {selectedKhata && (
        <div className="drawer-backdrop" onClick={() => setSelectedKhata(null)}>
          <div className="bottom-drawer" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <div className="drawer-handle m-0" />
              <button type="button" aria-label="Close" onClick={closeActiveDrawers} className="btn-3d !py-1 !px-2.5 text-xs font-extrabold">✕</button>
            </div>
            <div className="kv-row mb-2">
              <div>
                <h3 className="font-extrabold text-base m-0">{selectedKhata.name || selectedKhata.phone}</h3>
                <div className="text-xs opacity-70">{selectedKhata.phone}</div>
              </div>
              {selectedKhata.phone && <a href={`tel:${selectedKhata.phone}`} className="btn-3d btn-call !py-1.5 !px-3 text-xs">{'\u0915\u0949\u0932'}</a>}
            </div>
            <div className="kv-row p-3 rounded-2xl mb-3" style={{ background: 'var(--pri-soft)' }}>
              <span className="text-xs font-bold">{'\u0915\u0941\u0932 \u092c\u093e\u0915\u0940 \u0909\u0927\u093e\u0930'}</span>
              <span className="text-lg font-extrabold" style={{ color: 'var(--pri)' }}>{inr(selectedKhata.due)}</span>
            </div>
            {activeKhataQrUrl && (
              <div className="p-3 rounded-2xl border border-slate-500/20 mb-3 text-center bg-white text-slate-900">
                <img src={activeKhataQrUrl} alt="Khata UPI QR" className="w-32 h-32 mx-auto" />
                <div className="text-[11px] font-bold mt-1">UPI: {activeUser.upiId}</div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2">
              {selectedKhata.phone && (
                <a href={`https://wa.me/91${selectedKhata.phone}?text=${encodeURIComponent(`Due: ${inr(selectedKhata.due)}`)}`} target="_blank" rel="noreferrer" className="btn-3d btn-wa text-xs py-2.5">WhatsApp</a>
              )}
              {selectedKhata.due > 0.5 && (
                <button type="button" onClick={() => handleSettleParty(selectedKhata)} className="btn-3d btn-pri text-xs py-2.5">{'\u091a\u0941\u0915\u0924\u093e \u0915\u0930\u0947\u0902'}</button>
              )}
            </div>
          </div>
        </div>
      )}

            {selectedStockItem && (() => {
        const totalStk = selectedStockItem.variants?.length
          ? selectedStockItem.variants.reduce((a, v) => a + (+v.stock || 0), 0)
          : (+selectedStockItem.stock || 0);
        const relatedBuys = store.buys.filter(b => b.item === selectedStockItem.id || b.name === selectedStockItem.name);
        const latestBuy = relatedBuys[0] || null;
        const supAgency = selectedStockItem.supplierAgency ?? latestBuy?.sup ?? '';
        const supPerson = selectedStockItem.supplierPerson ?? latestBuy?.contactName ?? '';
        const supPhone = selectedStockItem.supplierPhone ?? latestBuy?.contactPhone ?? '';
        const cleanSupPhone = normPhone(supPhone);

        const openWithCurrent = () => {
          setStockSupplierForm({
            agencyName: supAgency,
            contactName: supPerson,
            contactPhone: supPhone
          });
        };

        const handleSaveStockDetails = (e) => {
          e.preventDefault();
          const ag = stockSupplierForm.agencyName.trim();
          const pn = stockSupplierForm.contactName.trim();
          const ph = normPhone(stockSupplierForm.contactPhone);

          const updatedItem = {
            ...selectedStockItem,
            supplierAgency: ag,
            supplierPerson: pn,
            supplierPhone: ph
          };

          setStore(prev => {
            const nextItems = prev.items.map(it => it.id === selectedStockItem.id ? updatedItem : it);
            let nextBuys = prev.buys;
            if (ag || pn || ph) {
              if (relatedBuys.length > 0) {
                nextBuys = prev.buys.map(b =>
                  b.id === relatedBuys[0].id
                    ? { ...b, sup: ag || b.sup, contactName: pn || b.contactName, contactPhone: ph || b.contactPhone }
                    : b
                );
              } else {
                nextBuys = [{
                  id: `buy-${Date.now()}`,
                  item: selectedStockItem.id,
                  name: selectedStockItem.name,
                  varLabel: selectedStockItem.variants?.[0]?.label || '',
                  qty: 0,
                  cost: +selectedStockItem.cost || 0,
                  sup: ag,
                  contactName: pn,
                  contactPhone: ph,
                  date: Date.now()
                }, ...prev.buys];
              }
            }
            return { ...prev, items: nextItems, buys: nextBuys };
          });

          if (token) {
            fetch(`${API_BASE}/api/items/${encodeURIComponent(selectedStockItem.id)}`, { method: 'PATCH',
              headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
              body: JSON.stringify({ supplierAgency: ag, supplierPerson: pn, supplierPhone: ph })
            }).catch(() => {});
          }

          setSelectedStockItem(updatedItem);
          showToast('आइटम व सप्लायर विवरण सेव हो गया');
        };

        return (
          <div className="drawer-backdrop" onClick={() => setSelectedStockItem(null)}>
            <div className="bottom-drawer space-y-3" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <div className="drawer-handle m-0" />
              <button type="button" aria-label="Close" onClick={closeActiveDrawers} className="btn-3d !py-1 !px-2.5 text-xs font-extrabold">✕</button>
            </div>
              <div className="kv-row pt-0">
                <div>
                  <h3 className="font-extrabold text-base m-0">{selectedStockItem.name}</h3>
                  <div className="text-[11px] opacity-70">
                    {selectedStockItem.barcode ? `बारकोड: ${selectedStockItem.barcode} · ` : ''}कुल स्टॉक: <b>{totalStk}</b> · अलर्ट: {selectedStockItem.low || 5}
                  </div>
                </div>
                <button type="button" onClick={() => setSelectedStockItem(null)} className="btn-3d !py-1 !px-2.5 text-xs">बंद करें</button>
              </div>

              <div className="p-3 rounded-2xl border border-slate-500/15 space-y-1.5 text-xs" style={{ background: 'var(--pri-soft)' }}>
                <div className="kv-row !py-0.5">
                  <span className="opacity-75">बिक्री दर (Price)</span>
                  <b style={{ color: 'var(--pri)' }}>{inr(selectedStockItem.variants?.[0]?.price ?? selectedStockItem.price)}{selectedStockItem.variants?.length ? '+' : ''}</b>
                </div>
                <div className="kv-row !py-0.5">
                  <span className="opacity-75">लागत दर (Cost)</span>
                  <b>{inr(selectedStockItem.variants?.[0]?.cost ?? selectedStockItem.cost)}</b>
                </div>
                <div className="kv-row !py-0.5">
                  <span className="opacity-75">कुल उपलब्ध स्टॉक</span>
                  <b>{totalStk}</b>
                </div>
              </div>

              {selectedStockItem.variants && selectedStockItem.variants.length > 0 && (
                <div className="p-3 rounded-2xl border border-slate-500/15 space-y-1.5">
                  <div className="text-xs font-extrabold">पैक / वेरिएंट विवरण</div>
                  {selectedStockItem.variants.map(vr => (
                    <div key={vr.id} className="kv-row !py-1 border-t border-slate-500/10 text-xs">
                      <div>
                        <span className="font-bold">{vr.label}</span>
                        <span className="opacity-65 ml-2">(Stock: {vr.stock})</span>
                      </div>
                      <span className="font-extrabold" style={{ color: 'var(--pri)' }}>{inr(vr.price)}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="p-3 rounded-2xl border border-slate-500/15 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold">खरीद / सप्लायर जानकारी (वैकल्पिक)</span>
                  {(cleanSupPhone || stockSupplierForm.contactPhone) && (
                    <a href={`tel:${cleanSupPhone || normPhone(stockSupplierForm.contactPhone)}`} className="btn-3d btn-call !py-1 !px-2.5 text-[11px]">कॉल करें</a>
                  )}
                </div>

                <form onSubmit={handleSaveStockDetails} className="space-y-2">
                  <div>
                    <label className="fld-lbl">एजेंसी / सप्लायर का नाम (वैकल्पिक)</label>
                    <input
                      className="inp-3d"
                      placeholder="एजेंसी या होलसेलर का नाम"
                      value={stockSupplierForm.agencyName}
                      onFocus={() => {
                        if (!stockSupplierForm.agencyName && !stockSupplierForm.contactName && !stockSupplierForm.contactPhone && (supAgency || supPerson || supPhone)) {
                          openWithCurrent();
                        }
                      }}
                      onChange={e => setStockSupplierForm(p => ({ ...p, agencyName: e.target.value }))}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="fld-lbl">पर्सन का नाम (वैकल्पिक)</label>
                      <input
                        className="inp-3d"
                        placeholder="संपर्क व्यक्ति का नाम"
                        value={stockSupplierForm.contactName}
                        onChange={e => setStockSupplierForm(p => ({ ...p, contactName: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="fld-lbl">मोबाइल नंबर (वैकल्पिक)</label>
                      <input
                        type="tel"
                        maxLength={10}
                        className="inp-3d"
                        placeholder="98XXXXXXXX"
                        value={stockSupplierForm.contactPhone}
                        onChange={e => setStockSupplierForm(p => ({ ...p, contactPhone: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="flex gap-2 pt-1">
                    <button type="submit" className="btn-3d btn-pri flex-1 py-2 text-xs">विवरण सेव करें</button>
                    <button
                      type="button"
                      onClick={() => {
                        addToCart(selectedStockItem, selectedStockItem.variants?.[0] || null);
                        setSelectedStockItem(null);
                        setTab('bill');
                        setBillMode('sale');
                      }}
                      className="btn-3d py-2 px-3 text-xs"
                    >
                      बिल में जोड़ें
                    </button>
                  </div>
                </form>
              </div>

              {relatedBuys.length > 0 && (
                <div className="p-3 rounded-2xl border border-slate-500/15 space-y-1.5 text-xs">
                  <div className="font-extrabold">पिछली खरीद एंट्रीज़ ({relatedBuys.length})</div>
                  {relatedBuys.slice(0, 4).map(b => (
                    <div key={b.id} className="kv-row !py-1 border-t border-slate-500/10">
                      <div>
                        <div className="font-bold">{fmtDate(b.date)} · Qty: {b.qty}</div>
                        <div className="text-[11px] opacity-70">
                          {b.sup || 'एजेंसी दर्ज नहीं'} {b.contactName ? `· ${b.contactName}` : ''} {b.contactPhone ? `· ${b.contactPhone}` : ''}
                        </div>
                      </div>
                      <span className="font-extrabold" style={{ color: 'var(--pri)' }}>{inr(b.qty * b.cost)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {toastMsg && <div id="toast">{toastMsg}</div>}

      {upiPayModalOpen && (
        <div className="drawer-backdrop" onClick={() => setUpiPayModalOpen(false)}>
          <div className="bottom-drawer space-y-3 text-center" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <div className="drawer-handle m-0" />
              <button type="button" aria-label="Close" onClick={() => setUpiPayModalOpen(false)} className="btn-3d !py-1 !px-2.5 text-xs font-extrabold">✕</button>
            </div>
            <h3 className="font-extrabold text-base m-0">UPI से भुगतान करें</h3>
            <div className="text-xs opacity-75">दुकान: {shopSettingsForm.shopName || activeUser.shopName || 'मेरी दुकान'}</div>
            <div className="p-2.5 rounded-2xl border border-slate-500/20 font-extrabold text-sm select-all" style={{ background: 'var(--pri-soft)' }}>
              {shopSettingsForm.upiId || activeUser.upiId || 'UPI ID सेटिंग्स में डालें'}
            </div>
            {shopSettingsForm.qrDataUrl ? (
              <div className="flex justify-center">
                <img src={shopSettingsForm.qrDataUrl} alt="Shop UPI QR" className="w-44 h-44 object-contain rounded-2xl border border-slate-500/20 bg-white p-2" />
              </div>
            ) : (
              <div className="text-xs opacity-65">QR कोड सेटिंग्स में अपलोड किया जा सकता है।</div>
            )}
            <button type="button" onClick={() => setUpiPayModalOpen(false)} className="btn-3d btn-pri w-full py-2.5 text-xs">भुगतान पूरा / बंद करें</button>
          </div>
        </div>
      )}

      
      {settleModalParty && (
        <div className="drawer-backdrop" onClick={() => setSettleModalParty(null)}>
          <form onSubmit={handleConfirmPartialSettle} className="bottom-drawer space-y-3 text-xs" onClick={e => e.stopPropagation()} onTouchStart={handleDrawerTouchStart} onTouchEnd={e => handleDrawerTouchEnd(e, () => setSettleModalParty(null))}>
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base m-0">उधारी चुकता करें</h3>
              <button type="button" onClick={() => setSettleModalParty(null)} className="btn-3d !py-1 !px-2.5 text-xs font-extrabold">✕</button>
            </div>
            <div className="kv-row"><span>ग्राहक</span><span className="font-bold">{settleModalParty.name || 'ग्राहक'} ({settleModalParty.phone || '—'})</span></div>
            <div className="kv-row"><span>कुल बाकी उधार</span><span className="font-extrabold text-rose-700">₹{fmt(settleModalParty.due)}</span></div>
            <div>
              <label className="fld-lbl">कितना अमाउंट जमा हो रहा है? (पूरा या आधा/आंशिक)</label>
              <div className="flex gap-1.5">
                <input
                  type="number"
                  step="any"
                  min="1"
                  max={+settleModalParty.due || undefined}
                  className="inp-3d flex-1"
                  value={settleForm.amount}
                  onChange={e => setSettleForm(p => ({ ...p, amount: e.target.value }))}
                />
                <button type="button" onClick={() => setSettleForm(p => ({ ...p, amount: String(Math.round((+settleModalParty.due || 0) / 2)) }))} className="btn-3d !px-2.5 text-[11px]">आधा</button>
                <button type="button" onClick={() => setSettleForm(p => ({ ...p, amount: String(+settleModalParty.due || 0) }))} className="btn-3d !px-2.5 text-[11px]">पूरा</button>
              </div>
            </div>
            <div>
              <label className="fld-lbl">पेमेंट तरीका चुनें</label>
              <div className="grid grid-cols-2 gap-2">
                {['नकद', 'UPI'].map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSettleForm(p => ({ ...p, mode: m }))}
                    className={`chip justify-center py-2 ${settleForm.mode === m ? 'on' : ''}`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            {settleForm.mode === 'UPI' && (shopSettingsForm.upiId || shopSettingsForm.qrDataUrl) && (
              <div className="p-2 rounded-xl border border-slate-500/20 text-center bg-white text-slate-900 space-y-1">
                {shopSettingsForm.upiId && <div className="font-extrabold text-xs">UPI ID: {shopSettingsForm.upiId}</div>}
                {shopSettingsForm.qrDataUrl && <img src={shopSettingsForm.qrDataUrl} alt="UPI QR" className="w-28 h-28 mx-auto object-contain" />}
              </div>
            )}
            <button type="submit" className="btn-3d btn-pri w-full py-2.5 text-xs">जमा दर्ज करें</button>
          </form>
        </div>
      )}

      {selectedBillDetail && (
        <div className="drawer-backdrop" onClick={() => setSelectedBillDetail(null)}>
          <div className="bottom-drawer space-y-3 text-xs" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <div className="drawer-handle m-0" />
              <button type="button" aria-label="Close" onClick={closeActiveDrawers} className="btn-3d !py-1 !px-2.5 text-xs font-extrabold">✕</button>
            </div>
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-base m-0">बिल विवरण #{selectedBillDetail.no ?? ''}</h3>
              <button type="button" onClick={() => setSelectedBillDetail(null)} className="btn-3d !py-1 !px-2.5 text-xs font-extrabold">✕</button>
            </div>
            <div className="kv-row"><span>ग्राहक</span><span className="font-bold">{selectedBillDetail.name || 'नकद ग्राहक'} ({selectedBillDetail.phone || '—'})</span></div>
            <div className="kv-row"><span>पेमेंट तरीका</span><span className="font-bold">{selectedBillDetail.mode || 'नकद'}</span></div>
            <div className="kv-row"><span>कुल बिल</span><span className="font-extrabold">₹{fmt(selectedBillDetail.total)}</span></div>
            <div className="kv-row"><span>जमा राशि</span><span className="font-bold text-emerald-700">₹{fmt(selectedBillDetail.paid)}</span></div>
            <div className="kv-row"><span>बाकी उधार</span><span className="font-extrabold text-rose-700">₹{fmt(Math.max(0, (+selectedBillDetail.total || 0) - (+selectedBillDetail.paid || 0)))}</span></div>
            <div className="border-t border-slate-500/15 pt-2 space-y-1">
              <div className="font-extrabold">आइटम्स</div>
              {(selectedBillDetail.lines || []).map((ln, idx) => (
                <div key={idx} className="kv-row !py-1">
                  <span>{ln.name} × {ln.qty}</span>
                  <span className="font-bold">₹{fmt((+ln.price || 0) * (+ln.qty || 0))}</span>
                </div>
              ))}
            </div>
            {Array.isArray(selectedBillDetail.settlements) && selectedBillDetail.settlements.length > 0 && (
              <div className="border-t border-slate-500/15 pt-2 space-y-1">
                <div className="font-extrabold text-emerald-800">उधारी चुकता विवरण</div>
                {selectedBillDetail.settlements.map((st, idx) => (
                  <div key={idx} className="text-[11px] opacity-85">
                    • बिल #{selectedBillDetail.no ?? ''} में {new Date(st.date || Date.now()).toLocaleString('en-IN')} को {st.mode || 'नकद'} से ₹{fmt(st.amount)} जमा हुआ{typeof st.remainingDue === 'number' ? ` (तब शेष बकाया: ₹${fmt(st.remainingDue)})` : ''}।
                  </div>
                ))}
              </div>
            )}
            <div className="border-t border-slate-500/15 pt-2 text-[11px] font-bold">
              {Math.max(0, (+selectedBillDetail.total || 0) - (+selectedBillDetail.paid || 0)) === 0
                ? 'स्थिति: पूरा भुगतान / चुकता हो चुका है।'
                : `स्थिति: अभी ₹{fmt(Math.max(0, (+selectedBillDetail.total || 0) - (+selectedBillDetail.paid || 0)))} उधार बाकी है।`}
            </div>
          </div>
        </div>
      )}


      {agencyPickerOpen && (
        <div className="drawer-backdrop" onClick={() => setAgencyPickerOpen(false)}>
          <div className="bottom-drawer space-y-2.5 text-xs" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-2">
              <div className="drawer-handle m-0" />
              <button type="button" aria-label="Close" onClick={closeActiveDrawers} className="btn-3d !py-1 !px-2.5 text-xs font-extrabold">✕</button>
            </div>
            <div className="flex items-center justify-between">
              <h3 className="font-extrabold text-sm m-0">पहले से मौजूद एजेंसी चुनें</h3>
              <button type="button" onClick={() => setAgencyPickerOpen(false)} className="btn-3d !py-1 !px-2.5 text-xs font-extrabold">✕</button>
            </div>
            {agencyOptions.length === 0 ? (
              <div className="opacity-70 py-2">अभी कोई एजेंसी सेव नहीं है — नया नाम/नंबर लिखकर जोड़ें।</div>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto">
                {agencyOptions.map(ag => (
                  <button
                    key={ag}
                    type="button"
                    onClick={() => {
                      const matchedBuy = (store?.buys || []).find(b => (b.sup || '').trim() === ag);
                      const matchedItem = (store?.items || []).find(it => (it.supplierAgency || '').trim() === ag);
                      setNewItemForm(p => ({
                        ...p,
                        supplierAgency: ag,
                        supplierPerson: matchedBuy?.supPerson || matchedItem?.supplierPerson || p.supplierPerson || '',
                        supplierPhone: matchedBuy?.supPhone || matchedItem?.supplierPhone || p.supplierPhone || ''
                      }));
                      setBuyForm(p => ({
                        ...p,
                        sup: ag,
                        supPerson: matchedBuy?.supPerson || p.supPerson || '',
                        supPhone: matchedBuy?.supPhone || p.supPhone || ''
                      }));
                      setAgencyPickerOpen(false);
                      showToast(`एजेंसी चुनी गई: ${ag}`);
                    }}
                    className="w-full text-left p-2.5 rounded-xl border border-slate-500/20 font-bold hover:opacity-90"
                    style={{ background: 'var(--pri-soft)' }}
                  >
                    {ag}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}

// === MERI DUKAAN 3D UI HELPERS START ===
if (typeof window !== 'undefined' && !window.__meriDukaan3dSyncInstalled) {
  window.__meriDukaan3dSyncInstalled = true;
  const moonSvg = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
  const sync3dUi = () => {
    const root = document.getElementById('root');
    if (!root) return;
    root.querySelectorAll('header').forEach((el) => el.classList.add('pos-header'));
    root.querySelectorAll('header button').forEach((btn) => {
      if (!btn.classList.contains('hd-btn')) btn.classList.add('hd-btn');
      const txt = (btn.textContent || '').trim();
      if (txt === 'Moon' || txt === 'Sun') {
        btn.innerHTML = moonSvg;
      }
    });
    root.querySelectorAll('select').forEach((sel) => {
      if (!sel.classList.contains('sel-theme')) sel.classList.add('sel-theme');
    });
    root.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]):not([type="file"])').forEach((inp) => {
      if (!inp.classList.contains('inp-3d')) inp.classList.add('inp-3d');
    });
  };
  const mo = new MutationObserver(() => requestAnimationFrame(sync3dUi));
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      sync3dUi();
      mo.observe(document.body, { childList: true, subtree: true });
    });
  } else {
    sync3dUi();
    mo.observe(document.body, { childList: true, subtree: true });
  }
}
// === MERI DUKAAN 3D UI HELPERS END ===

// === MERI DUKAAN AUTH & SYNC LOOP GUARD START ===
if (typeof window !== "undefined" && !window.__meriDukaan401GuardInstalled) {
  window.__meriDukaan401GuardInstalled = true;
  let unauthorizedCount = 0;

  const origFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const urlStr = typeof input === "string" ? input : (input && input.url) || "";
    const isSyncCall = urlStr.includes("/api/sync");

    if (isSyncCall && unauthorizedCount >= 2) {
      return new Response(JSON.stringify({ ok: false, skipped: true, reason: "auth_pause" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    const res = await origFetch(input, init);
    if (isSyncCall && res.status === 401) {
      unauthorizedCount += 1;
      return new Response(JSON.stringify({ ok: false, unauthorized: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    if (isSyncCall && res.ok) {
      unauthorizedCount = 0;
    }
    return res;
  };

  const cleanUndefinedText = () => {
    const root = document.getElementById("root");
    if (!root) return;
    const savedName = localStorage.getItem("meridukaan_user_name") || "मालिक";
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeValue && node.nodeValue.includes("undefined")) {
        node.nodeValue = node.nodeValue.replace(/\bundefined\b/g, savedName);
      }
    }
  };

  const obs = new MutationObserver(() => requestAnimationFrame(cleanUndefinedText));
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      cleanUndefinedText();
      obs.observe(document.body, { childList: true, subtree: true, characterData: true });
    });
  } else {
    cleanUndefinedText();
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
}
// === MERI DUKAAN AUTH & SYNC LOOP GUARD END ===

import SmartPosDrawer from './components/SmartPosDrawer';
import HelpGuideDrawer from './components/HelpGuideDrawer';
import { getSavedLanguage, saveLanguagePreference, getSavedDarkMode, applyDarkModePreference } from './utils/appPreferences';

if (typeof window !== 'undefined' && typeof window.markInteracted !== 'function') {
  window.markInteracted = function markInteracted() {
    try { window.__mdInteracted = true; } catch {}
  };
}
if (typeof globalThis !== 'undefined' && typeof globalThis.markInteracted !== 'function') {
  globalThis.markInteracted = function markInteracted() {
    try { globalThis.__mdInteracted = true; } catch {}
  };
}

import MockupSmartDrawer from './components/MockupSmartDrawer';
// === MERI DUKAAN AUDIO POLISH START ===
import "./lib/dukaanAudio.js";
// === MERI DUKAAN AUDIO POLISH END ===
import React, { useEffect, useMemo, useRef, useState } from 'react';

if (typeof window !== 'undefined' && !window.__mdGestureListenerAdded) {
  window.__mdGestureListenerAdded = true;
  window.__mdUserInteracted = false;
  const markInteracted = () => {
    window.__mdUserInteracted = true;
    try {
      if (window.__mdAudioCtx && typeof window.__mdAudioCtx.resume === "function") {
        window.__mdAudioCtx.resume().catch(() => {});
      }
    } catch {}
  };
  window.addEventListener('pointerdown', markInteracted, { passive: true });
  window.addEventListener('keydown', markInteracted, { passive: true });
}
import { Receipt, Boxes, ShoppingBag, BookOpen, BarChart3, Settings, Globe, Sun, Moon, Palette, LogOut, RefreshCw } from 'lucide-react';

const makeEmptyData = () => ({
  items: [],
  bills: [],
  returns: [],
  buys: [],
  pays: [],
  held: [],
  staff: []
});



const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'https://meri-dukaan-backend.onrender.com').replace(/\/+$/, '');
const TOKEN_KEY = 'meridukaan_token_v1';
const SESSION_KEY = 'meridukaan_session_v1';
const LOCAL_DATA_KEY = 'meridukaan_pos_data_v1';
const CART_DRAFT_KEY = 'meridukaan_active_cart_v1';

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

function buildExactAmountQrUrl(upiId, payeeName, amount, note) {
  const cleanUpi = String(upiId || '').trim();
  const numAmt = Math.max(0, Number(amount || 0));
  if (!cleanUpi || !(numAmt > 0)) return '';
  const uri = `upi://pay?pa=${encodeURIComponent(cleanUpi)}&pn=${encodeURIComponent(payeeName || 'Meri Dukaan')}&am=${numAmt.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note || 'Bill Payment')}`;
  if (typeof window !== 'undefined' && typeof window.qrcode === 'function') {
    try {
      const qr = window.qrcode(0, 'M');
      qr.addData(uri);
      qr.make();
      const dataUrl = qr.createDataURL(6, 2);
      if (dataUrl) return dataUrl;
    } catch {}
  }
  return 'https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=' + encodeURIComponent(uri);
}

function DefaultShopBadgeIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 9l1.5-5h15L21 9" />
      <path d="M5 9v11h14V9" />
      <path d="M9 20v-6h6v6" />
    </svg>
  );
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
    `*${shopName}*`,
    shopPhone ? `फ़ोन: ${shopPhone}` : '',
    '------------------------',
    `*बिल नंबर:* #${bill.no ?? ''}`,
    `*तारीख व समय:* ${dateStr} | ${timeStr}`,
    bill.name ? `*ग्राहक:* ${bill.name}${bill.phone ? ` (${bill.phone})` : ''}` : '',
    '------------------------',
    '*खरीदे गए आइटम:*',
    linesArr.length ? linesArr.join('\n') : 'आइटम विवरण उपलब्ध नहीं',
    '------------------------',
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
          <th>${isEn ? 'Item' : 'आइटम'}</th>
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
      <div class="grand"><span>${isEn ? 'Total Bill' : 'कुल बिल'}</span><span>${inr(totalVal)}</span></div>
      <div><span>पेमेंट मोड</span><b>${bill.mode || (dueVal > 0 ? 'उधार' : 'नकद')}</b></div>
      <div style="color:#047857;"><span>${isEn ? 'Paid Amount' : 'जमा राशि'}</span><b>${inr(paidVal)}</b></div>
      <div style="color:#be123c;"><span>${isEn ? 'Pending Due' : 'बाकी उधार'}</span><b>${inr(dueVal)}</b></div>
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
  return makeEmptyData();
}


function BottomSheetDrawer({ onClose, children, extraClass = '' }) {
  const startYRef = React.useRef(null);
  const [dragY, setDragY] = React.useState(0);

  const handleClose = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setDragY(0);
    startYRef.current = null;
    if (typeof onClose === 'function') onClose();
  };

  const onTouchStart = (e) => {
    const y = e.touches?.[0]?.clientY;
    if (typeof y === 'number') {
      startYRef.current = y;
      setDragY(0);
    }
  };

  const onTouchMove = (e) => {
    const startY = startYRef.current;
    const curY = e.touches?.[0]?.clientY;
    if (typeof startY === 'number' && typeof curY === 'number') {
      setDragY(Math.max(0, curY - startY));
    }
  };

  const onTouchEnd = (e) => {
    const startY = startYRef.current;
    const endY = e.changedTouches?.[0]?.clientY ?? (typeof startY === 'number' ? startY + dragY : null);
    startYRef.current = null;
    const shouldClose = typeof startY === 'number' && typeof endY === 'number' && (endY - startY > 65 || dragY > 65);
    setDragY(0);
    if (shouldClose && typeof onClose === 'function') {
      onClose();
    }
  };

  const childArray = React.Children.toArray(children);
  const hasTopBar =
    childArray[0] &&
    React.isValidElement(childArray[0]) &&
    String(childArray[0].props?.className || '').includes('flex items-center justify-between');

  const bodyChildren = hasTopBar ? childArray.slice(1) : childArray;

  return (
    <div
      className="drawer-backdrop"
      style={{ zIndex: 1000 }}
      onClick={handleClose}
    >
      <div
        className={`bottom-drawer ${extraClass}`.trim()}
        style={{
          transform: dragY > 0 ? `translateY(${dragY}px)` : 'translateY(0)',
          transition: dragY > 0 ? 'none' : 'transform 0.22s ease'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between mb-2 pb-1 select-none cursor-grab active:cursor-grabbing relative z-20"
          style={{ touchAction: 'none' }}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
        >
          <div className="drawer-handle m-0" />
          <button
            type="button"
            aria-label="Close"
            onClick={handleClose}
            className="btn-3d !py-1 !px-2.5 text-xs font-extrabold relative z-30"
          >
            ✕
          </button>
        </div>
        {bodyChildren}
      </div>
    </div>
  );
}
const safeStoreEqual = (a, b) => {
  try { return JSON.stringify(a) === JSON.stringify(b); } catch (_) { return false; }
};

async function requestCameraForScan(onAllowed, onDenied, onManualBarcode) {
  const askManual = (reasonMsg) => {
    if (typeof onDenied === 'function') onDenied(reasonMsg);
    if (typeof onManualBarcode === 'function') {
      const manual = window.prompt(
        reasonMsg + '\n\n' + 'Barcode number manually enter karein (ya Cancel dabayein):'
      );
      if (manual && manual.trim()) {
        onManualBarcode(manual.trim());
      }
    }
  };

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    askManual('Is browser/device par camera support nahi hai.');
    return;
  }

  try {
    if (navigator.permissions && navigator.permissions.query) {
      const status = await navigator.permissions.query({ name: 'camera' });
      if (status.state === 'denied') {
        askManual('Camera permission block hai. Browser/App Settings se Camera Allow karein.');
        return;
      }
    }
  } catch {}

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment' }
    });
    stream.getTracks().forEach((tr) => tr.stop());
    if (typeof onAllowed === 'function') onAllowed();
  } catch (err) {
    const denied =
      err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError');
    askManual(
      denied
        ? 'Camera permission deny ho gayi. Camera open nahi kiya gaya.'
        : 'Camera start nahi ho paya. Kripya dubara koshish karein.'
    );
  }
}


function toSafeReactChild(val) {
  if (val === null || val === undefined || typeof val === 'boolean') return '';
  if (typeof val === 'string' || typeof val === 'number') return val;
  if (val && typeof val.then === 'function') return '';
  if (Array.isArray(val)) return val.map(toSafeReactChild);
  return String(val);
}


function safeChild(v) {
  if (v === null || v === undefined || typeof v === 'boolean') return '';
  if (typeof v === 'string' || typeof v === 'number') return v;
  if (v && typeof v.then === 'function') return '';
  if (Array.isArray(v)) return v.map(safeChild);
  if (typeof v === 'object' && v.$typeof) return v;
  return String(v);
}

// === MERI DUKAAN 7818926831 SEED HELPER START ===
const SEED_DATA_7818926831 = {"accountPhone":"7818926831","seq":5,"retSeq":2,"items":[{"id":"itm-7818-01","name":"आशीर्वाद आटा (Aashirvaad Atta)","barcode":"8901725101011","price":52,"cost":44,"stock":0,"low":5,"variants":[{"id":"var-atta-1kg","label":"1 kg","price":52,"cost":44,"stock":24,"barcode":"8901725101011"},{"id":"var-atta-5kg","label":"5 kg","price":245,"cost":210,"stock":12,"barcode":"8901725101059"}]},{"id":"itm-7818-02","name":"टाटा टी प्रीमियम (Tata Tea Premium)","barcode":"8901052002014","price":65,"cost":54,"stock":0,"low":6,"variants":[{"id":"var-tea-250g","label":"250 g","price":65,"cost":54,"stock":18,"barcode":"8901052002014"},{"id":"var-tea-500g","label":"500 g","price":128,"cost":108,"stock":10,"barcode":"8901052002052"}]},{"id":"itm-7818-03","name":"मैगी नूडल्स 70g (Maggi Masala)","barcode":"8901058851214","price":14,"cost":11,"stock":48,"low":12,"variants":[]},{"id":"itm-7818-04","name":"फॉर्च्यून कच्ची घानी सरसों तेल 1L","barcode":"8906007281018","price":158,"cost":138,"stock":16,"low":5,"variants":[]},{"id":"itm-7818-05","name":"अमूल ताज़ा दूध 500ml","barcode":"8901262010012","price":27,"cost":24,"stock":30,"low":8,"variants":[]},{"id":"itm-7818-06","name":"सर्फ एक्सेल इज़ी वॉश 1kg","barcode":"8901030711011","price":125,"cost":104,"stock":14,"low":5,"variants":[]},{"id":"itm-7818-07","name":"कोलगेट स्ट्रॉन्ग टीथ 200g","barcode":"8901314011015","price":98,"cost":78,"stock":4,"low":6,"variants":[]},{"id":"itm-7818-08","name":"पार्ले-जी बिस्कुट पैक","barcode":"8901719110110","price":10,"cost":8,"stock":60,"low":15,"variants":[]},{"id":"itm-7818-09","name":"कुरकुरे मसाला मंच","barcode":"8901491101016","price":20,"cost":16,"stock":35,"low":10,"variants":[]},{"id":"itm-7818-10","name":"हल्दीराम आलू भुजिया 200g","barcode":"8904004401019","price":55,"cost":43,"stock":3,"low":5,"variants":[]},{"id":"itm-7818-11","name":"डेटॉल हैंडवॉश रिफिल 750ml","barcode":"8901396112013","price":110,"cost":88,"stock":9,"low":4,"variants":[]},{"id":"itm-7818-12","name":"इंडिया गेट बासमती चावल 1kg","barcode":"8902448001017","price":115,"cost":92,"stock":20,"low":6,"variants":[]}],"bills":[{"id":"bill-7818-01","no":1,"date":1796036723281,"lines":[{"key":"itm-7818-01__var-atta-1kg","id":"itm-7818-01","varId":"var-atta-1kg","name":"आशीर्वाद आटा (Aashirvaad Atta)","varLabel":"1 kg","qty":2,"price":52,"cost":44},{"key":"itm-7818-03__base","id":"itm-7818-03","varId":null,"name":"मैगी नूडल्स 70g (Maggi Masala)","varLabel":"","qty":3,"price":14,"cost":11}],"sub":146,"disc":0,"total":146,"paid":146,"name":"राहुल शर्मा","phone":"9811122233","mode":"नकद","by":"मालिक"},{"id":"bill-7818-02","no":2,"date":1796029523281,"lines":[{"key":"itm-7818-04__base","id":"itm-7818-04","varId":null,"name":"फॉर्च्यून कच्ची घानी सरसों तेल 1L","varLabel":"","qty":1,"price":158,"cost":138},{"key":"itm-7818-02__var-tea-250g","id":"itm-7818-02","varId":"var-tea-250g","name":"टाटा टी प्रीमियम (Tata Tea Premium)","varLabel":"250 g","qty":1,"price":65,"cost":54}],"sub":223,"disc":8,"total":215,"paid":215,"name":"अनीता वर्मा","phone":"9822233344","mode":"UPI","by":"मालिक"},{"id":"bill-7818-03","no":3,"date":1795957523281,"lines":[{"key":"itm-7818-06__base","id":"itm-7818-06","varId":null,"name":"सर्फ एक्सेल इज़ी वॉश 1kg","varLabel":"","qty":2,"price":125,"cost":104},{"key":"itm-7818-12__base","id":"itm-7818-12","varId":null,"name":"इंडिया गेट बासमती चावल 1kg","varLabel":"","qty":2,"price":115,"cost":92}],"sub":480,"disc":0,"total":480,"paid":200,"name":"सुरेश यादव","phone":"9833344455","mode":"नकद","by":"मालिक"},{"id":"bill-7818-04","no":4,"date":1795871123281,"lines":[{"key":"itm-7818-11__base","id":"itm-7818-11","varId":null,"name":"डेटॉल हैंडवॉश रिफिल 750ml","varLabel":"","qty":2,"price":110,"cost":88},{"key":"itm-7818-10__base","id":"itm-7818-10","varId":null,"name":"हल्दीराम आलू भुजिया 200g","varLabel":"","qty":2,"price":55,"cost":43}],"sub":330,"disc":0,"total":330,"paid":0,"name":"कविता जोशी","phone":"9844455566","mode":"उधार","by":"मालिक"}],"returns":[{"id":"ret-7818-01","no":"RET-1","origBillNo":1,"date":1796038523281,"name":"राहुल शर्मा","phone":"9811122233","reason":"साइज / पैक बदलना","returnedLines":[{"key":"itm-7818-03__base","id":"itm-7818-03","varId":null,"name":"मैगी नूडल्स 70g (Maggi Masala)","varLabel":"","qty":1,"price":14,"cost":11}],"exchangeLines":[],"retCredit":14,"exTotal":0,"netDiff":-14}],"buys":[{"id":"buy-7818-01","item":"itm-7818-01","name":"आशीर्वाद आटा (Aashirvaad Atta)","varLabel":"1 kg","qty":20,"cost":44,"sup":"गंगा ट्रेडिंग कंपनी","contactName":"मनोज गुप्ता","contactPhone":"9711100011","date":1795784723281},{"id":"buy-7818-02","item":"itm-7818-04","name":"फॉर्च्यून कच्ची घानी सरसों तेल 1L","varLabel":"","qty":15,"cost":138,"sup":"अन्नपूर्णा डिस्ट्रीब्यूटर्स","contactName":"संजय पटेल","contactPhone":"9722200022","date":1795871123281},{"id":"buy-7818-03","item":"itm-7818-07","name":"कोलगेट स्ट्रॉन्ग टीथ 200g","varLabel":"","qty":10,"cost":78,"sup":"सूर्या एफएमसीजी सप्लायर्स","contactName":"दीपक मेहता","contactPhone":"9733300033","date":1795957523281}],"pays":[{"id":"pay-7818-01","key":"9833344455","phone":"9833344455","amount":50,"mode":"नकद","date":1796000723281}],"held":[{"id":"held-7818-01","time":1796042123281,"lines":[{"key":"itm-7818-05__base","id":"itm-7818-05","varId":null,"name":"अमूल ताज़ा दूध 500ml","varLabel":"","qty":2,"price":27,"cost":24},{"key":"itm-7818-08__base","id":"itm-7818-08","varId":null,"name":"पार्ले-जी बिस्कुट पैक","varLabel":"","qty":4,"price":10,"cost":8}],"cu":{"n":"विकास सिंह","p":"9855566677"},"dc":{"t":"₹","v":0},"total":94}],"staff":[{"id":"stf-7818-01","name":"रोहित कुमार","phone":"9866677788","active":true,"permissions":{"sell":true,"viewStock":true,"editStock":false,"buy":false,"viewKhata":true,"addUdhar":true,"collect":false,"sendKhata":true,"disc":false,"report":false}}]};
if (typeof window !== 'undefined') {
  window.__SEED_DATA_7818926831__ = SEED_DATA_7818926831;
}
// === MERI DUKAAN 7818926831 SEED HELPER END ===

function App() {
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
  const [palName, setPalNameState] = useState(() => {
    try { return localStorage.getItem('md_app_palette_v1') || '\u0915\u0947\u0938\u0930\u0940'; } catch { return '\u0915\u0947\u0938\u0930\u0940'; }
  });
  const setPalName = (nextPal) => {
    const val = typeof nextPal === 'function' ? nextPal(palName) : nextPal;
    setPalNameState(val);
    try { localStorage.setItem('md_app_palette_v1', String(val || '')); } catch {}
  };
  const [dark, setDarkState] = useState(() => {
    try {
      const saved = localStorage.getItem('md_app_dark_v1') ?? localStorage.getItem('darkMode');
      return saved === 'true' || saved === '1';
    } catch {
      return false;
    }
  });
  const syncDarkDom = (isDark) => {
    try {
      document.documentElement.classList.toggle('dark', isDark);
      document.body.classList.toggle('dark', isDark);
      document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
      document.body.setAttribute('data-theme', isDark ? 'dark' : 'light');
      document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
      document.body.style.backgroundColor = isDark ? '#090f1d' : '#f8fafc';
      document.body.style.color = isDark ? '#f1f5f9' : '#0f172a';
    } catch {}
  };

  const setDark = (nextDark) => {
    const val = typeof nextDark === 'function' ? nextDark(dark) : nextDark;
    const isDark = Boolean(val);
    setDarkState(isDark);
    syncDarkDom(isDark);
    try {
      localStorage.setItem('md_app_dark_v1', isDark ? 'true' : 'false');
      localStorage.setItem('darkMode', isDark ? 'true' : 'false');
      saveLanguagePreference;
    } catch {}
  };
  const [lang, setLangState] = useState(() => {
    try {
      return localStorage.getItem('md_app_lang_v1') || localStorage.getItem('lang') || 'hi';
    } catch {
      return 'hi';
    }
  });
  const setLang = (nextLang) => {
    const val = typeof nextLang === 'function' ? nextLang(lang) : nextLang;
    const norm = val === 'en' ? 'en' : 'hi';
    setLangState(norm);
    try {
      localStorage.setItem('md_app_lang_v1', norm);
      localStorage.setItem('lang', norm);
      document.documentElement.setAttribute('lang', norm);
    } catch {}
  };
  const [toastMsg, setToastMsg] = useState('');
  const [toastClosing, setToastClosing] = useState(false);
  const toastHideTimerRef = useRef(null);
  const toastClearTimerRef = useRef(null);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const [syncStatus, setSyncStatus] = useState('');

  const [store, setStore] = useState(() => {
    try {
      const saved = localStorage.getItem(LOCAL_DATA_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return {
            items: Array.isArray(parsed.items) ? parsed.items : [],
            bills: Array.isArray(parsed.bills) ? parsed.bills : [],
            returns: Array.isArray(parsed.returns) ? parsed.returns : [],
            buys: Array.isArray(parsed.buys) ? parsed.buys : [],
            pays: Array.isArray(parsed.pays) ? parsed.pays : [],
            staff: Array.isArray(parsed.staff) ? parsed.staff : [],
            seq: Number(parsed.seq) || 1,
            retSeq: Number(parsed.retSeq) || 1
          };
        }
      }
    } catch {}
    return makeEmptyData();
  });

  const readSavedCartDraft = () => {
    try {
      const raw = localStorage.getItem(CART_DRAFT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  };

  const [cart, setCart] = useState(() => {
    const d = readSavedCartDraft();
    return Array.isArray(d?.cart) ? d.cart : [];
  });
  const [searchQ, setSearchQ] = useState('');
  const [quickAddForm, setQuickAddForm] = useState({ name: '', barcode: '', price: '', qty: '1', saveStock: true });
  const [cust, setCust] = useState(() => {
    const d = readSavedCartDraft();
    return d?.cust && typeof d.cust === 'object' ? { n: d.cust.n || '', p: d.cust.p || '' } : { n: '', p: '' };
  });
  const [disc, setDisc] = useState(() => {
    const d = readSavedCartDraft();
    return d?.disc && typeof d.disc === 'object' ? { t: d.disc.t || '\u20b9', v: Number(d.disc.v) || 0 } : { t: '\u20b9', v: 0 };
  });
  const [payType, setPayType] = useState(() => readSavedCartDraft()?.payType || 'paid');
  const [partAmt, setPartAmt] = useState(() => readSavedCartDraft()?.partAmt || '');
  const [payMode, setPayMode] = useState(() => readSavedCartDraft()?.payMode || '\u0928\u0915\u0926');

  useEffect(() => {
    syncDarkDom(Boolean(dark));
    try {
      applyDarkModePreference(Boolean(dark));
    } catch {}
  }, [dark]);

  useEffect(() => {
    try {
      if (!cart.length && !cust.n && !cust.p && !Number(disc.v) && !partAmt) {
        localStorage.removeItem(CART_DRAFT_KEY);
        return;
      }
      localStorage.setItem(
        CART_DRAFT_KEY,
        JSON.stringify({ cart, cust, disc, payType, partAmt, payMode, updatedAt: Date.now() })
      );
    } catch {}
  }, [cart, cust, disc, payType, partAmt, payMode]);
  const [tendered, setTendered] = useState('');
  const [heldBills, setHeldBills] = useState([]);
  const [variantItem, setVariantItem] = useState(null);
  const [selectedBillDetail, setSelectedBillDetail] = useState(null);
  const [settleModalParty, setSettleModalParty] = useState(null);
  const [settleForm, setSettleForm] = useState({ amount: '', mode: 'नकद' });
  const [lastCreatedBill, setLastCreatedBill] = useState(null);
  const [upiPayModalOpen, setUpiPayModalOpen] = useState(false);
  const [helpGuideOpen, setHelpGuideOpen] = useState(false);
  const [billPayMode, setBillPayMode] = useState('नकद');
  const [billPaidAmount, setBillPaidAmount] = useState('');
  const swipeStartYRef = useRef(null);
  const [drawerDragY, setDrawerDragY] = useState(0);
  const [activeBillModal, setActiveBillModal] = useState(null);
  const [activeReturnModal, setActiveReturnModal] = useState(null);
  const [returnDrawerOpen, setReturnDrawerOpen] = useState(false);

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
  const [generatedInviteMeta, setGeneratedInviteMeta] = useState(null);
  const [nowTick, setNowTick] = useState(() => Date.now());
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
  const showToast = (msg, durationMs = 3000) => {
    if (!msg) return;
    const safeDuration = Math.min(Math.max(Number(durationMs) || 3000, 2000), 5000);
    const outAnimMs = 280;
    clearTimeout(toastHideTimerRef.current);
    clearTimeout(toastClearTimerRef.current);
    setToastClosing(false);
    setToastMsg(msg);
    toastHideTimerRef.current = setTimeout(() => {
      setToastClosing(true);
    }, Math.max(0, safeDuration - outAnimMs));
    toastClearTimerRef.current = setTimeout(() => {
      setToastMsg('');
      setToastClosing(false);
    }, safeDuration);
  };

const activeUser = session || { role: 'owner', userName: '\u092e\u093e\u0932\u093f\u0915', shopName: '\u092e\u0947\u0930\u0940 \u0926\u0941\u0915\u093e\u0928', upiId: '', permissions: DEFAULT_PERM };
  const upiVal = (shopSettingsForm?.upiId || activeUser?.upiId || activeUser?.upi_id || '').trim();
  const shopMob = normPhone(shopSettingsForm?.shopPhone || activeUser?.shopPhone || activeUser?.phone || '');
  const shopTitle = (shopSettingsForm?.shopName || activeUser?.shopName || '\u092e\u0947\u0930\u0940 \u0926\u0941\u0915\u093e\u0928');
  const can = (k) => k === 'collect' || activeUser.role === 'owner' || !activeUser.role || !!(activeUser.permissions && activeUser.permissions[k]);
  const shopSyncRef = useRef('');
  const lastShopHydrateKeyRef = useRef('');
  useEffect(() => {
    if (!session) {
      lastShopHydrateKeyRef.current = '';
      return;
    }
    const sName = session.shopName || session.shop_name || '';
    const sPhone = normPhone(session.shopPhone || session.phone || session.owner_phone || '');
    const sWa = normPhone(session.shopWhatsapp || session.whatsapp || '') || sPhone;
    const sUpi = session.upiId ?? session.upi_id ?? '';
    const sQr = session.qrDataUrl ?? '';
    const sIcon = session.shopIconDataUrl ?? '';
    const hydrateKey = `${session.shopId || ''}|${sName}|${sPhone}|${sWa}|${sUpi}|${sQr.length}|${sIcon.length}`;
    if (lastShopHydrateKeyRef.current === hydrateKey) return;
    lastShopHydrateKeyRef.current = hydrateKey;

    setShopSettingsForm(prev => ({
      ...prev,
      shopName: sName || prev.shopName || '',
      shopPhone: sPhone || prev.shopPhone || '',
      shopWhatsapp: sWa || prev.shopWhatsapp || '',
      upiId: sUpi,
      qrDataUrl: sQr,
      shopIconDataUrl: sIcon
    }));
  }, [session?.shopId, session?.shopName, session?.shop_name, session?.phone, session?.shopPhone, session?.shopWhatsapp, session?.upiId, session?.upi_id, session?.qrDataUrl, session?.shopIconDataUrl]);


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
      localStorage.removeItem(LOCAL_DATA_KEY);
      setStore(makeEmptyData());
      localStorage.setItem(TOKEN_KEY, data.token);
      localStorage.setItem(SESSION_KEY, JSON.stringify(sessObj));
      setToken(data.token);
      setSession(sessObj);
      setPassword('');
      setOtp('');
      const welcomeShopName = (data.shop?.shopName || data.shop?.shop_name || sessObj.shopName || sessObj.shop_name || shopSettingsForm?.shopName || '\u092e\u0947\u0930\u0940 \u0926\u0941\u0915\u093e\u0928').trim();
      showToast(`Welcome, ${welcomeShopName}`);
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
        body: JSON.stringify({ inviteCode: inviteCode.trim(), invite_code: inviteCode.trim(), password: staffNewPass  })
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

  useEffect(() => {
    if (!generatedInviteMeta?.expiresAt) return;
    const t = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(t);
  }, [generatedInviteMeta?.expiresAt]);

  
  const buildStaffInviteLink = (invCode) => {
    const clean = String(invCode || '').trim();
    if (!clean) return '';
    try {
      const base = window.location.origin + window.location.pathname;
      return `${base}?invite=${encodeURIComponent(clean)}`;
    } catch {
      return clean;
    }
  };

  const getInviteRemainingMs = (meta) => {
    if (!meta) return 0;
    const exp = Number(meta.expiresAt) || ((Number(meta.createdAt) || Date.now()) + 30 * 60 * 1000);
    return Math.max(0, exp - nowTick);
  };

  const formatRemainingMinSec = (ms) => {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleCopyInviteLink = async (invCode) => {
    const link = buildStaffInviteLink(invCode);
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      showToast(tr('स्टाफ इनवाइट लिंक कॉपी हो गया', 'Invite link copied'));
    } catch {
      const ta = document.createElement('textarea');
      ta.value = link;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast(tr('स्टाफ इनवाइट लिंक कॉपी हो गया', 'Invite link copied'));
    }
  };

  const handleShareInviteWhatsApp = (invCode, staffName, staffPhone) => {
    const link = buildStaffInviteLink(invCode);
    if (!link) return;
    const shopNm = shopSettingsForm.shopName || activeUser.shopName || 'मेरी दुकान';
    const msg = [
      `*${shopNm}* — स्टाफ ज्वाइन इनवाइट`,
      staffName ? `नाम: ${staffName}` : '',
      staffPhone ? `मोबाइल: ${staffPhone}` : '',
      `इनवाइट कोड: *${invCode}*`,
      `लिंक: ${link}`,
      `(यह लिंक 30 मिनट तक मान्य है)`
    ].filter(Boolean).join('\n');
    const cleanMob = normPhone(staffPhone);
    const waUrl = cleanMob
      ? `https://wa.me/91${cleanMob}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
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
      const createdAt = Number(data.createdAt) || Date.now();
      const expiresAt = Number(data.expiresAt) || (createdAt + 30 * 60 * 1000);
      setGeneratedInviteCode(data.inviteCode);
      setGeneratedInviteMeta({
        code: data.inviteCode,
        name: inviteForm.name.trim(),
        phone: normPhone(inviteForm.phone),
        permissions: { ...inviteForm.perm },
        createdAt,
        expiresAt
      });
      await syncFromServer(true);
      showToast(tr('स्टाफ इनवाइट (30 मिनट) तैयार है', '30-min staff invite created'));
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
      }).catch(() => { if (typeof showToast === 'function') showToast(tr('सर्वर सिंक में देरी — लोकल डेटा सुरक्षित है', 'Server sync delayed — saved locally')); });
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
        body: JSON.stringify({ inviteCode: cleanCode, invite_code: cleanCode, password: joinInviteForm.password  })
      });
      const data = await res.json();
      if (!res.ok) return showToast(data.error || 'इनवाइट जॉइन नहीं हो पाया');
      setJoinInviteForm({ code: '', password: '' });
      showToast('स्टाफ à¤…काà¤‰à¤‚à¤Ÿ एà¤•्à¤Ÿिव हà¥‹ à¤—या! à¤…ब स्टाफ मोबाइल à¤”र पासवर्ड से लà¥‰à¤—िन à¤•रà¥‡à¤‚।');
    } catch {
      showToast('सर्वर से सà¤‚पर्à¤• नहà¥€à¤‚ हà¥‹ पाया');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!token) return showToast('कृपया पहले लॉगिन करें');
    if (!changePwForm.currentPassword) return showToast('वर्तमान पासवर्ड डालें');
    const pwErr = validateStrongPassword(changePwForm.newPassword);
    if (pwErr) return showToast(pwErr);
    if (changePwForm.newPassword !== changePwForm.confirmPassword) {
      return showToast('नया पासवर्ड à¤”र à¤•न्फ़र्म पासवर्ड एà¤• à¤œà¥ˆसे हà¥‹नà¥‡ à¤šाहिए');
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
      if (!res.ok) return showToast(data.error || 'इनवाइट जॉइन नहीं हो पाया');
      setChangePwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast(data.message || 'पासवर्ड सफलतापूर्वक बदल गया');
    } catch {
      setChangingPw(false);
      showToast('सर्वर से सà¤‚पर्à¤• नहà¥€à¤‚ हà¥‹ पाया');
    }
  };

const handleSaveShopSettings = async (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const nextName = (shopSettingsForm.shopName || activeUser?.shopName || '').trim();
    if (nextName.length < 2) {
      return showToast(tr('दुकान का नाम कम से कम 2 अक्षर का डालें', 'Enter at least 2 chars for shop name'));
    }
    const cleanPhone = normPhone(shopSettingsForm.shopPhone || activeUser?.phone || '');
    const cleanWa = normPhone(shopSettingsForm.shopWhatsapp || cleanPhone);
    const cleanUpi = (shopSettingsForm.upiId || '').trim();
    const cleanQr = shopSettingsForm.qrDataUrl || '';
    const cleanIcon = shopSettingsForm.shopIconDataUrl || '';

    const payload = {
      shopName: nextName,
      shop_name: nextName,
      shopPhone: cleanPhone,
      phone: cleanPhone,
      shopWhatsapp: cleanWa,
      upiId: cleanUpi,
      upi_id: cleanUpi,
      qrDataUrl: cleanQr,
      shopIconDataUrl: cleanIcon,
      palette: palName,
      lang,
      dark: Boolean(dark)
    };

    const localSaved = {
      shopName: nextName,
      shopPhone: cleanPhone,
      shopWhatsapp: cleanWa,
      upiId: cleanUpi,
      qrDataUrl: cleanQr,
      shopIconDataUrl: cleanIcon,
      palette: palName
    };

    try {
      localStorage.setItem('meridukaan_shop_settings_v1', JSON.stringify(localSaved));
    } catch {}

    setShopSettingsForm(prev => ({ ...prev, ...localSaved }));
    setSession(prev => {
      if (!prev) return prev;
      const updated = { ...prev, ...localSaved, phone: cleanPhone || prev.phone || '' };
      try { localStorage.setItem(SESSION_KEY, JSON.stringify(updated)); } catch {}
      return updated;
    });

    if (!token) {
      return showToast(tr('सेटिंग लोकल में सेव हो गई (लॉगिन होने पर सिंक होगी)', 'Settings saved locally'));
    }

    try {
      let res = await fetch(`${API_BASE}/api/shop`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.status === 404 || res.status === 405) {
        res = await fetch(`${API_BASE}/api/shop`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(payload)
        });
      }

      let data = {};
      try { data = await res.json(); } catch {}

      if (!res.ok) {
        return showToast(data.error || tr('सेटिंग लोकल में सेव है; सर्वर अपडेट में देरी', 'Saved locally; server update failed'));
      }

      const serverShop = data.shop || data.data || {};
      const merged = {
        ...localSaved,
        shopName: serverShop.shopName || serverShop.shop_name || localSaved.shopName,
        shopPhone: normPhone(serverShop.shopPhone || serverShop.phone || localSaved.shopPhone),
        shopWhatsapp: normPhone(serverShop.shopWhatsapp || serverShop.whatsapp || localSaved.shopWhatsapp),
        upiId: serverShop.upiId ?? serverShop.upi_id ?? localSaved.upiId,
        qrDataUrl: serverShop.qrDataUrl ?? localSaved.qrDataUrl,
        shopIconDataUrl: serverShop.shopIconDataUrl ?? localSaved.shopIconDataUrl
      };

      lastShopHydrateKeyRef.current = '';
      setShopSettingsForm(prev => ({ ...prev, ...merged }));
      try { localStorage.setItem('meridukaan_shop_settings_v1', JSON.stringify(merged)); } catch {}
      setSession(prev => {
        if (!prev) return prev;
        const updated = { ...prev, ...merged, phone: merged.shopPhone || prev.phone || '' };
        try { localStorage.setItem(SESSION_KEY, JSON.stringify(updated)); } catch {}
        return updated;
      });
      showToast(tr('दुकान सेटिंग सेव हो गई', 'Shop settings saved'));
    } catch {
      showToast(tr('सेटिंग लोकल में सेव है (ऑफलाइन / सर्वर देरी)', 'Settings saved locally (offline/server delay)'));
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
        }).catch(() => { if (typeof showToast === 'function') showToast(tr('सर्वर सिंक में देरी — लोकल डेटा सुरक्षित है', 'Server sync delayed — saved locally')); });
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


  useEffect(() => {
    try {
      const savedHeld = JSON.parse(localStorage.getItem(MD_HELD_KEY) || '[]');
      if (Array.isArray(savedHeld) && savedHeld.length) {
        setHeldBills(savedHeld);
      } else if (Array.isArray(store.held) && store.held.length) {
        setHeldBills(store.held);
      }
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(MD_HELD_KEY, JSON.stringify(heldBills));
    } catch {}
  }, [heldBills]);

  const handleHoldCurrentBill = () => {
    if (!cart.length) return showToast(tr('पहले कार्ट में आइटम जोड़ें', 'Add items to cart first'));
    const heldEntry = {
      id: 'held-' + uid(),
      time: Date.now(),
      lines: cart,
      cu: { n: cust.n || '', p: cust.p || '' },
      dc: { t: disc.t || '₹', v: Number(disc.v) || 0 },
      total: totals.total
    };
    setHeldBills(prev => [heldEntry, ...prev]);
    setStore(prev => ({ ...prev, held: [heldEntry, ...(prev.held || [])] }));
    setCart([]);
    setCust({ n: '', p: '' });
    setDisc({ t: '₹', v: 0 });
    setPayType('paid');
    setPartAmt('');
    setTendered('');
    try { localStorage.removeItem(CART_DRAFT_KEY); } catch {}

    if (token) {
      fetch(`${API_BASE}/api/held`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(heldEntry)
      }).catch(() => {
        showToast(tr('होल्ड बिल लोकल में सेव — सर्वर सिंक बाद में होगा', 'Held locally — will sync later'));
      });
    }
    showToast(tr('बिल होल्ड कर दिया गया', 'Bill parked on hold'));
  };

  const handleResumeHeldBill = (hBill) => {
    if (!hBill) return;
    const lines = Array.isArray(hBill.lines) ? hBill.lines : [];
    setCart(lines.map((l, idx) => ({ ...l, key: l.key || ('res-' + Date.now() + '-' + idx) })));
    setCust({ n: hBill.cu?.n || '', p: hBill.cu?.p || '' });
    setDisc({ t: hBill.dc?.t || '₹', v: Number(hBill.dc?.v) || 0 });
    setTendered('');
    setHeldBills(prev => prev.filter(x => x.id !== hBill.id));
    setStore(prev => ({ ...prev, held: (prev.held || []).filter(x => x.id !== hBill.id) }));
    if (token && hBill.id) {
      fetch(`${API_BASE}/api/held/${encodeURIComponent(hBill.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      }).catch(() => {});
    }
    showToast(tr('होल्ड बिल कार्ट में लाया गया', 'Held bill resumed'));
  };

  const handleDeleteHeldBill = (hId) => {
    setHeldBills(prev => prev.filter(x => x.id !== hId));
    setStore(prev => ({ ...prev, held: (prev.held || []).filter(x => x.id !== hId) }));
    if (token && hId) {
      fetch(`${API_BASE}/api/held/${encodeURIComponent(hId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      }).catch(() => {});
    }
    showToast(tr('होल्ड बिल हटाया गया', 'Held bill removed'));
  };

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
      }).catch(() => { if (typeof showToast === 'function') showToast(tr('सर्वर सिंक में देरी — लोकल डेटा सुरक्षित है', 'Server sync delayed — saved locally')); });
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
      }).catch(() => { if (typeof showToast === 'function') showToast(tr('सर्वर सिंक में देरी — लोकल डेटा सुरक्षित है', 'Server sync delayed — saved locally')); });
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
      }).catch(() => { if (typeof showToast === 'function') showToast(tr('सर्वर सिंक में देरी — लोकल डेटा सुरक्षित है', 'Server sync delayed — saved locally')); });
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
      }).catch(() => { if (typeof showToast === 'function') showToast(tr('सर्वर सिंक में देरी — लोकल डेटा सुरक्षित है', 'Server sync delayed — saved locally')); });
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
      }).catch(() => { if (typeof showToast === 'function') showToast(tr('सर्वर सिंक में देरी — लोकल डेटा सुरक्षित है', 'Server sync delayed — saved locally')); });
    }
    setSelectedKhata(null);
    showToast('Settled');
  };

  const buildLocalizedPdfReport = () => {
    const shopTitle = shopSettingsForm.shopName || activeUser.shopName || 'मेरी दुकान';
    const shopPh = displayShopPhone || '';
    const filterLabelMap = {
      today: 'आज (Today)',
      yesterday: 'कल (Yesterday)',
      '7d': 'पिछले 7 दिन',
      month: 'short',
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
      <div>रिपोर्ट दिनाà¤‚à¤•</div>
      <div><b>${new Date().toLocaleString('en-IN')}</b></div>
    </div>
  </div>

  <div class="grid">
    <div class="box"><div class="lbl">${isEn ? 'Cash Collected Today' : 'आज नकद मिला'}</div><div class="val">${inr(cashIn)}</div></div>
    <div class="box"><div class="lbl">${isEn ? 'UPI Collected Today' : 'आज UPI मिला'}</div><div class="val">${inr(upiIn)}</div></div>
    <div class="box"><div class="lbl">${isEn ? 'New Udhar Today' : 'आज नया उधार'}</div><div class="val">${inr(udharOut)}</div></div>
    <div class="box"><div class="lbl">${isEn ? 'Return Refund Today' : 'आज रिटर्न रिफंड'}</div><div class="val">- ${inr(refundToday)}</div></div>
    <div class="box"><div class="lbl">${isEn ? 'Net Cash in Drawer' : 'à¤—ल्लà¥‡ मà¥‡à¤‚ शुद्ध (&'}</div><div class="val" style="color:#047857;">${inr(netCashDrawer)}</div></div>
  </div>

  <h3>बिल विवरण (${filteredBills.length})</h3>
  <table>
    <thead>
      <tr>
        <th>बिल #</th>
        <th>तारीख / समय</th>
        <th>${isEn ? 'Customer' : 'ग्राहक'}</th>
        <th>${isEn ? 'Item' : 'आइटम'}</th>
        <th>मà¥‹ड</th>
        <th style="text-align:right;">कुल</th>
        <th style="text-align:right;">जमा</th>
        <th style="text-align:right;">बाकी</th>
      </tr>
    </thead>
    <tbody>${billRowsHtml}</tbody>
  </table>

  ${filteredReturns.length ? `<h3>रिà¤Ÿर्न / एक्सचेंज (${filteredReturns.length})</h3>
  <table>
    <thead>
      <tr>
        <th>स्लिप #</th>
        <th>तारीख / समय</th>
        <th>${isEn ? 'Customer' : 'ग्राहक'}</th>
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
  const totalSales = filteredBills.reduce((a, b) => a + (+b.total || 0), 0);
  const syncFromServer = async (silent = false) => {
    if (!token) {
      if (!silent) showToast(tr('कृपया पहले लॉगिन करें', 'Please login first'));
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/sync`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        if (!silent) showToast(tr('सिंक नहà¥€à¤‚ हà¥‹ पाया', 'Sync failed'));
        return;
      }
      const data = await res.json();
      const payload = data.state || data.data || data;
      if (payload && typeof payload === 'object') {
        setStore(prev => ({
          ...prev,
          items: Array.isArray(payload.items) ? payload.items : prev.items,
          bills: Array.isArray(payload.bills) ? payload.bills : prev.bills,
          returns: Array.isArray(payload.returns) ? payload.returns : prev.returns,
          buys: Array.isArray(payload.buys) ? payload.buys : prev.buys,
          pays: Array.isArray(payload.pays) ? payload.pays : prev.pays,
          held: Array.isArray(payload.held) ? payload.held : prev.held,
          staff: Array.isArray(payload.staff) ? payload.staff : prev.staff
        }));
        try { localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(payload)); } catch {}
      }
      if (!silent) showToast(tr('डà¥‡à¤Ÿा सिंक हà¥‹ à¤—या', 'Synced with server'));
    } catch {
      if (!silent) showToast(tr('सर्वर से सà¤‚पर्à¤• नहà¥€à¤‚ हà¥‹ पाया', 'Server connection error'));
    }
  };



  
  
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setSyncStatus(tr('ऑनलाइन — डेटा सिंक हो रहा है...', 'Online — syncing data...'));
      if (token) {
        syncFromServer(true).then(() => {
          setSyncStatus(tr('सिंक पूर्ण', 'Synced'));
        });
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
      setSyncStatus(tr('ऑफलाइन मोड — इंटरनेट आने पर सिंक होगा', 'Offline mode — will sync when online'));
      showToast(tr('इंटरनेट बंद है — ऑफलाइन मोड में काम जारी है', 'Offline — working in offline mode'));
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [token, lang]);

  const handleLoadSeed7818926831 = () => {
    const nextStore = {
      ...makeEmptyData(),
      items: SEED_DATA_7818926831.items.map(x => ({ ...x, variants: Array.isArray(x.variants) ? x.variants.map(v => ({ ...v })) : [] })),
      bills: SEED_DATA_7818926831.bills.map(b => ({ ...b, lines: Array.isArray(b.lines) ? b.lines.map(l => ({ ...l })) : [] })),
      returns: SEED_DATA_7818926831.returns.map(r => ({ ...r })),
      buys: SEED_DATA_7818926831.buys.map(u => ({ ...u })),
      pays: SEED_DATA_7818926831.pays.map(p => ({ ...p })),
      held: SEED_DATA_7818926831.held.map(h => ({ ...h, lines: Array.isArray(h.lines) ? h.lines.map(l => ({ ...l })) : [] })),
      staff: SEED_DATA_7818926831.staff.map(st => ({ ...st, permissions: { ...(st.permissions || {}) } })),
      seq: SEED_DATA_7818926831.seq || 5,
      retSeq: SEED_DATA_7818926831.retSeq || 2
    };
    setStore(nextStore);
    setHeldBills(nextStore.held);
    try {
      localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(nextStore));
      localStorage.setItem(MD_HELD_KEY, JSON.stringify(nextStore.held));
    } catch {}
    showToast(tr('7818926831 का 12+ आइटम सीड डेटा लोड हो गया', 'Loaded full seed data (12+ items) for 7818926831'));
  };

  const handleLogout = () => {
    setToken('');
    setSession(null);
    setTab('bill');
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(CART_DRAFT_KEY);
    } catch {}
  };

  
  const isEnUi = lang === 'en';
  const isEn = lang === 'en';
  const lbl = isEnUi
    ? {
        phone: 'Phone',
        upi: 'UPI',
        totalBills: 'Total Bills',
        totalSales: 'Total Sales',
        pendingDue: 'Pending Due',
        billsHeading: 'Bills',
        billNo: 'Bill No',
        customer: 'Customer',
        walkIn: 'Walk-in Customer',
        mode: 'Mode',
        cash: 'Cash',
        total: 'Total',
        paid: 'Paid',
        noBills: 'No bills available',
        itemsHeading: 'Stock Items',
        item: 'Item',
        barcode: 'Barcode',
        price: 'Price',
        stock: 'Stock',
        noItems: 'No items available',
        popupBlocked: 'Popup blocked, please allow popups',
        opened: 'PDF print view opened'
      }
    : {
        phone: 'मोबाइल',
        upi: 'UPI',
        totalBills: 'कुल बिल',
        totalSales: 'कुल बिक्री',
        pendingDue: 'बाकी उधार',
        billsHeading: 'बिल विवरण',
        billNo: 'बिल #',
        customer: 'ग्राहक',
        walkIn: 'नकद ग्राहक',
        mode: 'माध्यम',
        cash: 'नकद',
        total: 'कुल',
        paid: 'जमा',
        noBills: 'कोई बिल उपलब्ध नहीं है',
        itemsHeading: 'स्टॉक आइटम',
        item: 'आइटम',
        barcode: 'बारकोड',
        price: 'दर',
        stock: 'स्टॉक',
        noItems: 'कोà¤ˆ आइटम à¤‰पलब्ध नहà¥€à¤‚ हà¥ˆ',
        popupBlocked: 'पॉपअप ब्लॉक है, कृपया अनुमति दें',
        opened: 'PDF प्रिंट व्यू खोला गया'
      };

  const displayShopPhone = normPhone(shopSettingsForm.shopPhone || activeUser.shopPhone || activeUser.phone || '');

  const handleConfirmPartialSettle = () => {
    if (!settleModalParty) return;
    if (!can('collect')) return showToast('Not allowed');
    const rawAmt = +settleForm.amount;
    const dueMax = +settleModalParty.due || 0;
    if (!(rawAmt > 0) || rawAmt > dueMax + 0.01) {
      return showToast(lang === 'en' ? 'Enter valid amount' : 'सही राशि डालें');
    }
    const amt = Math.min(rawAmt, dueMax);
    const mode = settleForm.mode || 'नकद';
    const nowTs = Date.now();
    let remToApply = amt;
    const updatedBillIds = [];

    setStore(prev => {
      const nextBills = prev.bills.map(b => {
        const sameParty =
          (settleModalParty.phone && b.phone && normPhone(b.phone) === normPhone(settleModalParty.phone)) ||
          (!settleModalParty.phone && !b.phone && (b.name || '') === (settleModalParty.name || ''));
        const bDue = Math.max(0, (+b.total || 0) - (+b.paid || 0));
        if (!sameParty || bDue <= 0.005 || remToApply <= 0.005) return b;
        const payNow = Math.min(bDue, remToApply);
        remToApply -= payNow;
        updatedBillIds.push(b.id);
        const newPaid = (+b.paid || 0) + payNow;
        const newRem = Math.max(0, (+b.total || 0) - newPaid);
        const prevLogs = Array.isArray(b.settlements) ? b.settlements : [];
        return {
          ...b,
          paid: newPaid,
          settlements: [...prevLogs, { id: uid(), date: nowTs, amount: payNow, mode, remainingDue: newRem }]
        };
      });
      const payObj = {
        id: `pay-${nowTs}`,
        key: settleModalParty.key,
        phone: settleModalParty.phone || '',
        amount: amt,
        mode,
        date: nowTs
      };
      return { ...prev, bills: nextBills, pays: [payObj, ...prev.pays] };
    });

    if (token) {
      fetch(`${API_BASE}/api/khata/settle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ key: settleModalParty.key, amount: amt, mode, date: nowTs, billIds: updatedBillIds })
      }).catch(() => { if (typeof showToast === 'function') showToast(tr('सर्वर सिंक में देरी — लोकल डेटा सुरक्षित है', 'Server sync delayed — saved locally')); });
    }

    setSettleModalParty(null);
    setSelectedKhata(null);
    showToast(lang === 'en' ? 'Payment recorded' : 'जमा दर्ज हो गया');
  };
  const totalDue = ledger.reduce((a, p) => a + (+p.due || 0), 0);
  const handleExportPdfReport = buildLocalizedPdfReport;

  
  const handleDownloadJsonBackup = () => {
    const shopTitle = (shopSettingsForm.shopName || activeUser.shopName || 'meri-dukaan')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'meri-dukaan';
    const backupPayload = {
      app: 'meri-dukaan',
      exportedAt: new Date().toISOString(),
      shop: {
        shopName: shopSettingsForm.shopName || activeUser.shopName || '',
        shopPhone: displayShopPhone || '',
        upiId: shopSettingsForm.upiId || activeUser.upiId || '',
        qrDataUrl: shopSettingsForm.qrDataUrl || ''
      },
      state: {
        items: store.items || [],
        bills: store.bills || [],
        returns: store.returns || [],
        buys: store.buys || [],
        pays: store.pays || [],
        held: store.held || [],
        staff: store.staff || []
      }
    };
    const blob = new Blob([JSON.stringify(backupPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${shopTitle}-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast(tr('डेटा बैकअप डाउनलोड हो गया', 'Data backup downloaded'));
  };

  const handleImportDataFile = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const lower = (file.name || '').toLowerCase();
      if (lower.endsWith('.json')) {
        const text = await file.text();
        const parsed = JSON.parse(text);
        const payload = parsed.state || parsed;
        setStore(prev => ({
          ...prev,
          items: Array.isArray(payload.items) ? payload.items : prev.items,
          bills: Array.isArray(payload.bills) ? payload.bills : prev.bills,
          returns: Array.isArray(payload.returns) ? payload.returns : prev.returns,
          buys: Array.isArray(payload.buys) ? payload.buys : prev.buys,
          pays: Array.isArray(payload.pays) ? payload.pays : prev.pays,
          held: Array.isArray(payload.held) ? payload.held : prev.held
        }));
        return showToast(tr('डेटा सफलतापूर्वक इम्पोर्ट हुआ', 'Data imported successfully'));
      }
      const buf = await file.arrayBuffer();
      const rawText = new TextDecoder('latin1').decode(buf);
      const matches = [...rawText.matchAll(/\(([^()\\]{2,120})\)/g)].map(m => m[1].trim()).filter(Boolean);
      const parsedItems = [];
      for (const line of matches) {
        const parts = line.split('|').map(s => s.trim());
        if (parts.length >= 2 && !Number.isNaN(Number(parts[1]))) {
          parsedItems.push({
            id: 'imp-' + uid(),
            name: parts[0],
            price: Number(parts[1]) || 0,
            stock: Number(parts[2]) || 0,
            low: 5,
            variants: []
          });
        }
      }
      if (parsedItems.length) {
        setStore(prev => ({ ...prev, items: [...parsedItems, ...prev.items] }));
        return showToast(tr(`PDF से ${parsedItems.length} आइटम à¤‡म्पà¥‹र्à¤Ÿ हुए`, `Imported ${parsedItems.length} items from PDF`));
      }
      showToast(tr('PDF से स्à¤Ÿ्रà¤•्à¤šर्ड आइटम नहà¥€à¤‚ मिलà¥‡ (JSON बà¥ˆà¤•à¤…प या "Name|Price|Stock" लाà¤‡न सपà¥‹र्à¤Ÿà¥‡ड)', 'No structured lines found in PDF (JSON or "Name|Price|Stock" supported)'));
    } catch (_) {
      showToast(tr('फ़ाइल पढ़ने में समस्या आई', 'Failed to read import file'));
    }
  };

  const handleQrUpload = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      setShopSettingsForm(prev => ({ ...prev, qrDataUrl: dataUrl }));
      showToast(tr('QR कोड लोड हो गया', 'QR code loaded'));
    };
    reader.readAsDataURL(file);
  };


  const handleShopLogoUpload = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      setShopSettingsForm(prev => ({ ...prev, shopIconDataUrl: dataUrl }));
      showToast(tr('दुकान का लोगो लोड हो गया', 'Shop logo loaded'));
    };
    reader.readAsDataURL(file);
  };

  const cashIn = filteredBills.filter(b => (b.mode || 'नकद') === 'नकद').reduce((a, b) => a + (+b.paid || 0), 0);
  const upiIn = filteredBills.filter(b => b.mode === 'UPI').reduce((a, b) => a + (+b.paid || 0), 0);
  const udharOut = filteredBills.reduce((a, b) => a + Math.max(0, (+b.total || 0) - (+b.paid || 0)), 0);
  const refundToday = filteredReturns.reduce((a, r) => a + Math.max(0, -(Number(r.netDiff) || 0)), 0);
  const netCashDrawer = Math.max(0, cashIn - refundToday);

  const filteredItems = store.items.filter(it => {
    const q = searchQ.trim().toLowerCase();
    if (!q) return true;
    return (it.name || '').toLowerCase().includes(q) || (it.barcode || '').toLowerCase().includes(q);
  });

  const filteredStock = store.items.filter(it => {
    const q = stockQ.trim().toLowerCase();
    const matchQ = !q || (it.name || '').toLowerCase().includes(q) || (it.barcode || '').toLowerCase().includes(q);
    const totalSt = it.variants?.length ? it.variants.reduce((a, v) => a + (+v.stock || 0), 0) : (+it.stock || 0);
    if (stockFilter === 'low') return matchQ && totalSt <= (+it.low || 5);
    return matchQ;
  });

  const filteredLedger = ledger.filter(p => {
    const q = khataQ.trim().toLowerCase();
    if (!q) return true;
    return (p.name || '').toLowerCase().includes(q) || (p.phone || '').includes(q);
  });

  if (!token || !session) {
    return (
      <div id="app-shell" className="p-4 justify-center">
        <div className="card-3d">
          <div className="text-center mb-4">
            <div className="w-14 h-14 rounded-2xl mx-auto mb-2.5 flex items-center justify-center btn-pri shadow-lg">
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l1.5-5h15L21 9"/><path d="M5 9v11h14V9"/><path d="M9 20v-6h6v6"/>
              </svg>
            </div>
            <h1 className="text-xl font-extrabold m-0">{'मेरी दुकान'}</h1>
            <p className="text-xs opacity-70 mt-1">Smart POS, Khata &amp; Staff Portal</p>
          </div>

          <div className="grid grid-cols-3 gap-1.5 mb-4">
            <button type="button" onClick={() => { setAuthTab('login'); setAuthError(''); }} className={`chip justify-center ${authTab === 'login' ? 'on' : ''}`}>{'लॉगिन'}</button>
            <button type="button" onClick={() => { setAuthTab('register'); setAuthError(''); }} className={`chip justify-center ${authTab === 'register' ? 'on' : ''}`}>{'रजिस्टर'}</button>
            <button type="button" onClick={() => { setAuthTab('staff-invite'); setAuthError(''); }} className={`chip justify-center ${authTab === 'staff-invite' ? 'on' : ''}`}>{'स्टाफ लिà¤‚à¤•'}</button>
          </div>

          {authError && (
            <div className="mb-3 p-2.5 rounded-xl text-xs font-bold bg-rose-500/15 text-rose-500 border border-rose-500/30">
              {authError}
            </div>
          )}

          {authTab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3">
              <div>
                <label className="fld-lbl">{'\u092e\u094b\u092c\u093e\u0907\u0932 \u0928\u0902\u092c\u0930'}</label>
                <input type="tel" maxLength={10} className="inp-3d" placeholder="98XXXXXXXX" value={phone} onChange={e => setPhone(onlyTenDigits(e.target.value))} />
              </div>
              <div>
                <label className="fld-lbl">{'\u092a\u093e\u0938\u0935\u0930\u094d\u0921'}</label>
                <input type="password" className="inp-3d" placeholder="********" value={password} onChange={e => setPassword(e.target.value)} />
              </div>
              <button type="submit" disabled={authLoading} className="btn-3d btn-pri w-full py-3 text-sm">
                {authLoading ? '...' : '\u0932\u0949\u0917\u093f\u0928 \u0915\u0930\u0947\u0902'}
              </button>
            </form>
          )}

          {authTab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3">
              <div>
                <label className="fld-lbl">{'दुकान का नाम *'}</label>
                <input className="inp-3d" placeholder="Shop Name" value={shopName} onChange={e => setShopName(e.target.value)} />
              </div>
              <div>
                <label className="fld-lbl">{'मोबाइल नंबर *'}</label>
                <input type="tel" maxLength={10} className="inp-3d" placeholder="98XXXXXXXX" value={phone} onChange={e => setPhone(e.target.value)} />
              </div>
              <div>
                <label className="fld-lbl">UPI ID</label>
                <input className="inp-3d" placeholder="shop@upi" value={upiId} onChange={e => setUpiId(e.target.value)} />
              </div>
              <div>
                <label className="fld-lbl">{'पासवर्ड *'}</label>
                <input type="password" className="inp-3d" placeholder="********" value={password} onChange={e => setPassword(e.target.value)} />
              </div>
              <div>
                <label className="fld-lbl">{'पासवर्ड दोबारा *'}</label>
                <input type="password" className="inp-3d" placeholder="********" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
              </div>
              <button type="submit" disabled={authLoading} className="btn-3d btn-pri w-full py-3 text-sm">
                {authLoading ? '...' : 'रजिस्टर à¤•रà¥‡à¤‚'}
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
                <label className="fld-lbl">{'नया पासवर्ड *'}</label>
                <input type="password" className="inp-3d" placeholder="********" value={staffNewPass} onChange={e => setStaffNewPass(e.target.value)} />
              </div>
              <button type="submit" disabled={authLoading} className="btn-3d btn-pri w-full py-3 text-sm">
                {authLoading ? '...' : 'Activate Staff'}
              </button>
            </form>
          )}
        </div>
        
      {returnDrawerOpen && (
        <BottomSheetDrawer onClose={() => setReturnDrawerOpen(false)} extraClass="space-y-3 text-xs">
          <div className="font-extrabold text-sm">{tr('रिटर्न व एक्सचेंज (RET)', 'Return & Exchange (RET)')}</div>
          <div className="flex gap-2">
            <input
              type="number"
              className="inp-3d flex-1"
              placeholder={tr('पुराना बिल नंबर (जैसे 1)', 'Old Bill No (e.g. 1)')}
              value={retBillNoInput}
              onChange={e => setRetBillNoInput(e.target.value)}
            />
            <button type="button" onClick={handleFindReturnBill} className="btn-3d btn-pri px-3 text-xs">
              {tr('खोजें', 'Find')}
            </button>
          </div>

          {retSourceBill && (
            <div className="space-y-2.5 border-t border-slate-500/15 pt-2">
              <div className="kv-row font-bold">
                <span>{tr('बिल', 'Bill')} #{retSourceBill.no}</span>
                <span>{retSourceBill.name || tr('नकद ग्राहक', 'Walk-in')} · {inr(retSourceBill.total)}</span>
              </div>

              <div className="space-y-1.5">
                {(retSourceBill.lines || []).map((ln, idx) => (
                  <div key={idx} className="kv-row border-b border-slate-500/10 py-1 gap-2">
                    <div className="min-w-0">
                      <div className="font-bold truncate">{ln.name} {ln.varLabel ? '(' + ln.varLabel + ')' : ''}</div>
                      <div className="text-[11px] opacity-70">{tr('बेचा गया', 'Sold')}: {ln.qty} × {inr(ln.price)}</div>
                    </div>
                    <input
                      type="number"
                      min="0"
                      max={ln.qty}
                      className="inp-3d !w-20 text-center"
                      placeholder="0"
                      value={retQtys[idx] ?? ''}
                      onChange={e => setRetQtys(p => ({ ...p, [idx]: e.target.value }))}
                    />
                  </div>
                ))}
              </div>

              <div>
                <label className="fld-lbl">{tr('रिटर्न कारण', 'Return Reason')}</label>
                <select className="inp-3d" value={retReason} onChange={e => setRetReason(e.target.value)}>
                  <option value="साइज / पैक बदलना">साइज / पैक बदलना</option>
                  <option value="पसंद नहीं आया">पसंद नहीं आया</option>
                  <option value="डैमेज / एक्सपायरी">डैमेज / एक्सपायरी</option>
                  <option value="अन्य कारण">अन्य कारण</option>
                </select>
              </div>

              <div className="p-2 rounded-xl border border-slate-500/15 space-y-2">
                <div className="font-bold">{tr('एक्सचेंज आइटम (वैकल्पिक)', 'Optional Exchange Item')}</div>
                <div className="flex gap-2">
                  <select
                    className="inp-3d flex-1"
                    value={retExItemId || (store.items[0]?.id || '')}
                    onChange={e => setRetExItemId(e.target.value)}
                  >
                    {store.items.map(it => (
                      <option key={it.id} value={it.id}>{it.name} ({inr(it.price)})</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const chosen = store.items.find(x => x.id === (retExItemId || store.items[0]?.id));
                      if (!chosen) return;
                      setRetExCart(prev => [...prev, { id: chosen.id, varId: null, name: chosen.name, qty: 1, price: +chosen.price || 0 }]);
                    }}
                    className="btn-3d !px-3 text-xs"
                  >
                    + {tr('जोड़ें', 'Add')}
                  </button>
                </div>
                {retExCart.length > 0 && (
                  <div className="space-y-1">
                    {retExCart.map((ex, i) => (
                      <div key={i} className="kv-row text-[11px]">
                        <span>{ex.name} × {ex.qty}</span>
                        <span className="font-bold">{inr(ex.qty * ex.price)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-2 rounded-xl border border-slate-500/20 space-y-1">
                <div className="kv-row"><span>{tr('रिटर्न क्रेडिट', 'Return Credit')}</span><span className="font-bold">{inr(retSummary.retCredit)}</span></div>
                <div className="kv-row"><span>{tr('एक्सचेंज राशि', 'Exchange Total')}</span><span className="font-bold">{inr(retSummary.exTotal)}</span></div>
                <div className="kv-row font-extrabold pt-1 border-t border-slate-500/15">
                  <span>{retSummary.netDiff < 0 ? tr('ग्राहक को वापसी (Refund)', 'Refund to Customer') : tr('अतिरिक्त देय (Extra Collect)', 'Extra to Collect')}</span>
                  <span className={retSummary.netDiff < 0 ? 'text-rose-600' : 'text-emerald-600'}>
                    {inr(Math.abs(retSummary.netDiff))}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => { handleIssueReturnSlip(); setReturnDrawerOpen(false); }}
                className="btn-3d btn-pri w-full py-2.5 text-xs"
              >
                {tr('रिटर्न स्लिप जारी करें', 'Issue Return Slip')}
              </button>
            </div>
          )}
        </BottomSheetDrawer>
      )}

      {activeReturnModal && (
        <BottomSheetDrawer onClose={() => setActiveReturnModal(null)} extraClass="space-y-2.5 text-xs">
          <div className="font-extrabold text-sm">{activeReturnModal.no} ({tr('बिल', 'Bill')} #{activeReturnModal.origBillNo})</div>
          <div className="kv-row"><span>{tr('कारण', 'Reason')}</span><span className="font-bold">{activeReturnModal.reason}</span></div>
          <div className="kv-row"><span>{tr('रिटर्न क्रेडिट', 'Return Credit')}</span><span className="font-bold">{inr(activeReturnModal.retCredit)}</span></div>
          <div className="kv-row"><span>{tr('एक्सचेंज राशि', 'Exchange Total')}</span><span className="font-bold">{inr(activeReturnModal.exTotal)}</span></div>
          <div className="kv-row font-extrabold">
            <span>{activeReturnModal.netDiff < 0 ? tr('ग्राहक को वापसी', 'Refund Due') : tr('अतिरिक्त देय', 'Extra Due')}</span>
            <span>{inr(Math.abs(activeReturnModal.netDiff))}</span>
          </div>
          <button type="button" onClick={() => setActiveReturnModal(null)} className="btn-3d btn-pri w-full py-2 text-xs">{tr('बंद करें', 'Close')}</button>
        </BottomSheetDrawer>
      )}

      
      {selectedBuy && (
        <BottomSheetDrawer onClose={() => setSelectedBuy(null)} extraClass="space-y-2.5 text-xs">
          <div className="font-extrabold text-sm">{tr('खरीद व सप्लायर विवरण', 'Purchase & Supplier Details')}</div>
          <div className="kv-row"><span>{tr('आइटम', 'Item')}</span><span className="font-bold">{selectedBuy.name} × {selectedBuy.qty}</span></div>
          <div className="kv-row"><span>{tr('खरीद दर', 'Cost')}</span><span className="font-extrabold">{inr(selectedBuy.cost)}</span></div>
          <div className="kv-row"><span>{tr('एजेंसी / सप्लायर', 'Agency / Supplier')}</span><span className="font-bold">{selectedBuy.sup || '—'}</span></div>
          <div className="kv-row"><span>{tr('संपर्क व्यक्ति', 'Contact Person')}</span><span className="font-bold">{selectedBuy.contactName || '—'}</span></div>
          <div className="kv-row"><span>{tr('मोबाइल', 'Phone')}</span><span className="font-bold">{selectedBuy.contactPhone || '—'}</span></div>
          <div className="kv-row"><span>{tr('दिनांक', 'Date')}</span><span className="font-bold">{fmtDate(selectedBuy.date)}</span></div>
          {selectedBuy.contactPhone ? (
            <a
              href={'tel:' + normPhone(selectedBuy.contactPhone)}
              className="btn-3d btn-pri w-full py-2.5 text-xs text-center block"
            >
              {tr('कॉल करें', 'Call Supplier')} ({normPhone(selectedBuy.contactPhone)})
            </a>
          ) : (
            <button type="button" onClick={() => setSelectedBuy(null)} className="btn-3d btn-pri w-full py-2 text-xs">{tr('बंद करें', 'Close')}</button>
          )}
        </BottomSheetDrawer>
      )}

      {toastMsg && <div id="toast" role="status" aria-live="polite" className={`md-toast-3d ${toastClosing ? 'is-hiding' : ''}`}>{toastMsg}</div>}
      </div>
    );
  }

  return (
    <div id="app-shell" className="pb-20">
      <header className="pos-header sticky top-0 z-30 px-3 py-2.5 flex items-center justify-between gap-2">
        <div
          role="button"
          tabIndex={0}
          onClick={() => setTab('settings')}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setTab('settings'); } }}
          className="min-w-0 cursor-pointer select-none"
          title={tr('सेटिंग्स खोलें', 'Open Settings')}
        >
          <div className="font-extrabold text-sm truncate">{shopSettingsForm.shopName || activeUser.shopName || tr('मेरी दुकान', 'Meri Dukaan')}</div>
          <div className="text-[11px] opacity-80 truncate">{displayShopPhone ? `📞 ${displayShopPhone}` : ''} {displayShopPhone ? '·' : ''} {activeUser.userName} ({activeUser.role === 'staff' ? tr('स्टाफ', 'Staff') : tr('मालिक', 'Owner')})</div>
          <div className="text-[10px] font-bold opacity-85 truncate">
            {syncStatus || (!isOnline ? tr('ऑफलाइन', 'Offline') : tr('ऑनलाइन', 'Online'))}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button type="button" onClick={() => syncFromServer(false)} className="hd-btn" title={tr('सिंक', 'Sync')}><RefreshCw size={14} /></button>
          <button type="button" onClick={handleLogout} className="hd-btn text-rose-500" title={tr('लॉगआउट', 'Logout')}><LogOut size={14} /></button>
        </div>
      </header>

      <main className="p-3 space-y-3">
        {tab === 'bill' && (
          <div className="space-y-3">
            <div className="card-3d space-y-2">
              <div className="flex gap-2">
                <input className="inp-3d flex-1" placeholder={tr('आइटम खोजें या बारकोड...', 'Search item or barcode...')} value={searchQ} onChange={e => setSearchQ(e.target.value)} />
                <button type="button" onClick={() => {
      requestCameraForScan(
        () => {  setScannerTarget('bill'); setScannerOpen(true);  },
        (msg) => { if (typeof showToast === 'function') showToast(msg); },
        (manualCode) => {
          if (typeof setSearchQ === 'function') setSearchQ(manualCode);
          if (typeof setStockQ === 'function') setStockQ(manualCode);
        }
      );
    }} className="btn-3d btn-pri px-3 text-xs">Scan</button>
              </div>
              {searchQ.trim() && (
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {filteredItems.slice(0, 8).map(it => (
                    <button key={it.id} type="button" onClick={() => it.variants?.length ? setVariantItem(it) : addToCart(it)} className="w-full text-left p-2 rounded-xl border border-slate-500/15 flex justify-between items-center text-xs">
                      <span className="font-bold">{it.name}</span>
                      <span className="font-extrabold" style={{ color: 'var(--pri)' }}>{inr(it.price)}</span>
                    </button>
                  ))}
                </div>
              )}
              <form onSubmit={handleQuickAddItem} className="grid grid-cols-4 gap-1.5 pt-1">
                <input className="inp-3d col-span-2" placeholder={tr('नया आइटम नाम', 'Quick item name')} value={quickAddForm.name} onChange={e => setQuickAddForm(p => ({ ...p, name: e.target.value }))} />
                <input type="number" className="inp-3d" placeholder="₹" value={quickAddForm.price} onChange={e => setQuickAddForm(p => ({ ...p, price: e.target.value }))} />
                <button type="submit" className="btn-3d btn-pri text-xs">+ {tr('जोड़ें', 'Add')}</button>
              </form>
            </div>

            <div className="card-3d space-y-2">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm">{tr('बिल कार्ट', 'Bill Cart')} ({cart.length})</span>
                  <button type="button" onClick={() => setReturnDrawerOpen(true)} className="chip !py-1 !px-2.5 text-[11px]">
                    {tr('रिटर्न / एक्सचेंज', 'Return / Exchange')}
                  </button>
                </div>
                {cart.length > 0 && <button type="button" onClick={() => setCart([])} className="text-xs text-rose-500 font-bold">{tr('साफ़ करें', 'Clear')}</button>}
              </div>
              {cart.length === 0 ? (
                <div className="text-xs opacity-60 py-4 text-center">{tr('अभी कोई आइटम नहीं जुड़ा है', 'No items in cart')}</div>
              ) : (
                <div className="space-y-1.5">
                  {cart.map(l => (
                    <div key={l.key} className="kv-row text-xs border-b border-slate-500/10 pb-1.5">
                      <div>
                        <div className="font-bold">{l.name} {l.varLabel ? `(${l.varLabel})` : ''}</div>
                        <div className="text-[11px] opacity-70">{inr(l.price)} × {l.qty}</div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button type="button" onClick={() => setCart(p => p.map(x => x.key === l.key ? { ...x, qty: x.qty - 1 } : x).filter(x => x.qty > 0))} className="btn-3d !py-0.5 !px-2">-</button>
                        <span className="font-extrabold">{l.qty}</span>
                        <button type="button" onClick={() => setCart(p => p.map(x => x.key === l.key ? { ...x, qty: x.qty + 1 } : x))} className="btn-3d !py-0.5 !px-2">+</button>
                        <span className="font-extrabold ml-1">{inr(l.price * l.qty)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-2">
                <input className="inp-3d" placeholder={tr('ग्राहक का नाम', 'Customer name')} value={cust.n} onChange={e => setCust(p => ({ ...p, n: e.target.value }))} />
                <input type="tel" maxLength={10} className="inp-3d" placeholder={tr('मोबाइल नंबर', 'Mobile number')} value={cust.p} onChange={e => setCust(p => ({ ...p, p: onlyTenDigits(e.target.value) }))} />
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {[['paid', tr('पूरा जमा', 'Paid')], ['part', tr('आंशिक', 'Partial')], ['udhar', tr('उधार', 'Credit')]].map(([k, lbl]) => (
                  <button key={k} type="button" onClick={() => setPayType(k)} className={`chip justify-center ${payType === k ? 'on' : ''}`}>{lbl}</button>
                ))}
              </div>
              {payType === 'part' && (
                <input type="number" className="inp-3d" placeholder={tr('जमा राशि डालें', 'Paid amount')} value={partAmt} onChange={e => setPartAmt(e.target.value)} />
              )}
              <div className="flex gap-2">
                {['नकद', 'UPI'].map(m => (
                  <button key={m} type="button" onClick={() => { setPayMode(m); if (m === 'UPI') setUpiPayModalOpen(true); }} className={`chip flex-1 justify-center ${payMode === m ? 'on' : ''}`}>{m}</button>
                ))}
              </div>

              <div className="kv-row font-extrabold text-base pt-2 border-t border-slate-500/15">
                <span>{tr('कुल बिल', 'Total')}</span>
                <span style={{ color: 'var(--pri)' }}>{inr(totals.total)}</span>
              </div>
              <button type="button" onClick={handleCreateBill} className="btn-3d btn-pri w-full py-3 text-sm">{tr('बिल बनाएं', 'Create Bill')}</button>
            </div>
          </div>
        )}

        {tab === 'stock' && (
          <div className="space-y-3">
            <form onSubmit={handleAddStockItem} className="card-3d space-y-2 text-xs">
              <div className="font-extrabold text-sm">{tr('नया स्टॉक आइटम जोड़ें', 'Add Stock Item')}</div>
              <div className="grid grid-cols-2 gap-2">
                <input className="inp-3d" placeholder={tr('आइटम नाम *', 'Item name *')} value={newItemForm.name} onChange={e => setNewItemForm(p => ({ ...p, name: e.target.value }))} />
                <input className="inp-3d" placeholder={tr('बारकोड', 'Barcode')} value={newItemForm.barcode} onChange={e => setNewItemForm(p => ({ ...p, barcode: e.target.value }))} />
                <input type="number" className="inp-3d" placeholder={tr('बिक्री दर (₹)', 'Sale price (₹)')} value={newItemForm.price} onChange={e => setNewItemForm(p => ({ ...p, price: e.target.value }))} />
                <input type="number" className="inp-3d" placeholder={tr('स्टॉक मात्रा', 'Stock qty')} value={newItemForm.stock} onChange={e => setNewItemForm(p => ({ ...p, stock: e.target.value }))} />
              </div>
              <div className="p-2 rounded-xl border border-slate-500/15 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[11px]">{tr('पैक / वेरिएंट (वैकल्पिक)', 'Pack / Variant (Optional)')}</span>
                  <div className="flex flex-wrap gap-1">
                    {['100 g', '250 g', '1 kg', '5 kg'].map(pk => (
                      <button
                        key={pk}
                        type="button"
                        onClick={() => setNewItemForm(p => ({ ...p, varLabel: pk }))}
                        className={'chip !py-0.5 !px-2 text-[10px] ' + (newItemForm.varLabel === pk ? 'on' : '')}
                      >
                        {pk}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <input
                    className="inp-3d"
                    placeholder={tr('वेरिएंट (1 kg)', 'Variant (1 kg)')}
                    value={newItemForm.varLabel}
                    onChange={e => setNewItemForm(p => ({ ...p, varLabel: e.target.value }))}
                  />
                  <input
                    type="number"
                    className="inp-3d"
                    placeholder={tr('वेरिएंट दर ₹', 'Var price ₹')}
                    value={newItemForm.varPrice}
                    onChange={e => setNewItemForm(p => ({ ...p, varPrice: e.target.value }))}
                  />
                  <input
                    type="number"
                    className="inp-3d"
                    placeholder={tr('वेरिएंट स्टॉक', 'Var stock')}
                    value={newItemForm.varStock}
                    onChange={e => setNewItemForm(p => ({ ...p, varStock: e.target.value }))}
                  />
                </div>
              </div>
              <button type="submit" className="btn-3d btn-pri w-full py-2.5">{tr('स्टॉक सेव करें', 'Save Item')}</button>
            </form>

            <div className="card-3d space-y-2 text-xs">
              <input className="inp-3d" placeholder={tr('स्टॉक खोजें...', 'Search stock...')} value={stockQ} onChange={e => setStockQ(e.target.value)} />
              {filteredStock.map(it => (
                <div key={it.id} className="kv-row border-b border-slate-500/10 py-1.5">
                  <div>
                    <div className="font-bold">{it.name}</div>
                    <div className="text-[11px] opacity-70">{tr('स्टॉक', 'Stock')}: {it.stock}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold">{inr(it.price)}</span>
                    <button type="button" onClick={() => addToCart(it)} className="btn-3d !py-1 !px-2 text-[11px]">+ Bill</button>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleSavePurchase} className="card-3d space-y-2 text-xs">
              <div className="font-extrabold text-sm">{tr('खरीद व सप्लायर दर्ज करें', 'Record Purchase & Supplier')}</div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  className="inp-3d col-span-2"
                  value={buyForm.itemId || (store.items[0]?.id || '')}
                  onChange={e => setBuyForm(p => ({ ...p, itemId: e.target.value }))}
                >
                  {store.items.map(it => (
                    <option key={it.id} value={it.id}>{it.name}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  className="inp-3d"
                  placeholder={tr('मात्रा (Qty) *', 'Qty *')}
                  value={buyForm.qty}
                  onChange={e => setBuyForm(p => ({ ...p, qty: e.target.value }))}
                />
                <input
                  type="number"
                  min="0"
                  className="inp-3d"
                  placeholder={tr('खरीद दर (₹)', 'Cost price (₹)')}
                  value={buyForm.cost}
                  onChange={e => setBuyForm(p => ({ ...p, cost: e.target.value }))}
                />
                <input
                  className="inp-3d col-span-2"
                  placeholder={tr('एजेंसी / सप्लायर नाम', 'Agency / Supplier name')}
                  value={buyForm.sup}
                  onChange={e => setBuyForm(p => ({ ...p, sup: e.target.value }))}
                />
                <input
                  className="inp-3d"
                  placeholder={tr('संपर्क व्यक्ति', 'Contact person')}
                  value={buyForm.contactName}
                  onChange={e => setBuyForm(p => ({ ...p, contactName: e.target.value }))}
                />
                <input
                  type="tel"
                  maxLength={10}
                  className="inp-3d"
                  placeholder={tr('संपर्क मोबाइल', 'Contact phone')}
                  value={buyForm.contactPhone}
                  onChange={e => setBuyForm(p => ({ ...p, contactPhone: onlyTenDigits(e.target.value) }))}
                />
              </div>
              <button type="submit" className="btn-3d btn-pri w-full py-2.5">{tr('खरीद सेव करें', 'Save Purchase')}</button>
            </form>

            {(store.buys || []).length > 0 && (
              <div className="card-3d space-y-1.5 text-xs">
                <div className="font-extrabold text-sm">{tr('खरीद हिस्ट्री', 'Purchase History')} ({store.buys.length})</div>
                {store.buys.map(b => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBuy(b)}
                    className="w-full text-left kv-row border-b border-slate-500/10 py-1.5 gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-bold truncate">{b.name} × {b.qty}</div>
                      <div className="text-[11px] opacity-70 truncate">
                        {b.sup || tr('सप्लायर', 'Supplier')}{b.contactName ? ' · ' + b.contactName : ''}{b.contactPhone ? ' · ' + b.contactPhone : ''}
                      </div>
                    </div>
                    <span className="font-extrabold shrink-0">{inr(b.cost)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'khata' && (
          <div className="card-3d space-y-2 text-xs">
            <div className="font-extrabold text-sm">{tr('उधारी खाता', 'Credit Ledger')}</div>
            <input className="inp-3d" placeholder={tr('ग्राहक खोजें...', 'Search customer...')} value={khataQ} onChange={e => setKhataQ(e.target.value)} />
            {filteredLedger.map(p => (
              <div key={p.key} className="kv-row border-b border-slate-500/10 py-2">
                <div>
                  <div className="font-bold">{p.name || 'ग्राहक'}</div>
                  <div className="text-[11px] opacity-70">{p.phone || '—'}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-rose-600">{inr(p.due)}</span>
                  {p.due > 0 && (
                    <button type="button" onClick={() => { setSettleModalParty(p); setSettleForm({ amount: String(p.due), mode: 'नकद' }); }} className="btn-3d btn-pri !py-1 !px-2.5 text-[11px]">
                      {tr('जमा लें', 'Settle')}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 'report' && (
          <div className="space-y-3 text-xs">
            <div className="card-3d space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-extrabold text-sm">{tr('रिपोर्ट व गल्ला', 'Reports & Cashbook')}</span>
                <button type="button" onClick={buildLocalizedPdfReport} className="btn-3d btn-pri !py-1 !px-2.5 text-[11px]">PDF</button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-xl border border-slate-500/15"><div className="opacity-70">{tr('नकद जमा', 'Cash In')}</div><div className="font-extrabold text-sm">{inr(cashIn)}</div></div>
                <div className="p-2.5 rounded-xl border border-slate-500/15"><div className="opacity-70">UPI</div><div className="font-extrabold text-sm">{inr(upiIn)}</div></div>
                <div className="p-2.5 rounded-xl border border-slate-500/15"><div className="opacity-70">{tr('नया उधार', 'New Credit')}</div><div className="font-extrabold text-sm text-rose-600">{inr(udharOut)}</div></div>
                <div className="p-2.5 rounded-xl border border-slate-500/15"><div className="opacity-70">{tr('गल्ले में नकद', 'Net Cash')}</div><div className="font-extrabold text-sm text-emerald-600">{inr(netCashDrawer)}</div></div>
              </div>
            </div>

            <div className="card-3d space-y-1.5">
              <div className="font-extrabold">{tr('हाल के बिल', 'Recent Bills')} ({filteredBills.length})</div>
              {filteredBills.map(b => (
                <button key={b.id} type="button" onClick={() => setSelectedBillDetail(b)} className="w-full text-left kv-row border-b border-slate-500/10 py-1.5">
                  <div>
                    <div className="font-bold">#{b.no} · {b.name || tr('नकद ग्राहक', 'Walk-in Customer')}</div>
                    <div className="text-[11px] opacity-70">{fmtDate(b.date)}</div>
                  </div>
                  <span className="font-extrabold">{inr(b.total)}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {tab === 'settings' && (
          <div className="space-y-3 text-xs">
            <div className="card-3d space-y-2">
              <div className="font-extrabold text-sm">{tr('एप्लिकेशन हेल्प गाइड', 'Application Help Guide')}</div>
              <div className="text-[11px] opacity-75">
                {tr('हर फीचर के अलग पेज में देखें कि बिल, स्टॉक, खाता और रिपोर्ट कैसे चलाएं।', 'Open feature-wise sub-pages for billing, stock, khata, and reports.')}
              </div>
              <button type="button" onClick={() => setHelpGuideOpen(true)} className="btn-3d btn-pri w-full py-2.5 text-xs">
                {tr('हेल्प गाइड खोलें', 'Open Help Guide')}
              </button>
            </div>

            <form onSubmit={handleSaveShopSettings} className="card-3d space-y-2.5">
              <div className="font-extrabold text-sm">{tr('दुकान सेटिंग्स', 'Shop Settings')}</div>
              <div>
                <label className="fld-lbl">{tr('दुकान का नाम', 'Shop Name')}</label>
                <input className="inp-3d" placeholder={tr('दुकान का नाम', 'Shop Name')} value={shopSettingsForm.shopName} onChange={e => setShopSettingsForm(p => ({ ...p, shopName: e.target.value }))} />
              </div>
              <div>
                <label className="fld-lbl">{tr('मोबाइल नंबर', 'Mobile Number')}</label>
                <input type="tel" maxLength={10} className="inp-3d" placeholder="98XXXXXXXX" value={shopSettingsForm.shopPhone} onChange={e => setShopSettingsForm(p => ({ ...p, shopPhone: onlyTenDigits(e.target.value) }))} />
              </div>
              <div>
                <label className="fld-lbl">UPI ID</label>
                <input className="inp-3d" placeholder="shop@upi" value={shopSettingsForm.upiId} onChange={e => setShopSettingsForm(p => ({ ...p, upiId: e.target.value }))} />
              </div>
              <div>
                <label className="fld-lbl">{tr('UPI QR कोड अपलोड करें', 'Upload UPI QR Code')}</label>
                <input type="file" accept="image/*" onChange={handleQrUpload} className="inp-3d text-[11px]" />
                {shopSettingsForm.qrDataUrl && (
                  <div className="mt-2 flex items-center gap-3">
                    <img src={shopSettingsForm.qrDataUrl} alt="QR Preview" className="w-20 h-20 object-contain rounded-xl border border-slate-500/20 bg-white p-1" />
                    <button type="button" onClick={() => setShopSettingsForm(p => ({ ...p, qrDataUrl: '' }))} className="btn-3d !py-1 !px-2 text-[11px] text-rose-500">{tr('हटाएं', 'Remove')}</button>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PALS.map(([nm]) => (
                  <button key={nm} type="button" onClick={() => setPalName(nm)} className={'chip ' + (palName === nm ? 'on' : '')}>{nm}</button>
                ))}
              </div>
              <button type="submit" className="btn-3d btn-pri w-full py-2.5">{tr('सेटिंग सेव करें', 'Save Settings')}</button>
            </form>

            <div className="card-3d space-y-2.5">
              <div className="font-extrabold text-sm">{tr('भाषा और थीम', 'Language & Theme')}</div>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setLang('hi')} className={'chip justify-center py-2 ' + (lang === 'hi' ? 'on' : '')}>हिन्दी (Hindi)</button>
                <button type="button" onClick={() => setLang('en')} className={'chip justify-center py-2 ' + (lang === 'en' ? 'on' : '')}>English</button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setDark(false)} className={'chip justify-center py-2 ' + (!dark ? 'on' : '')}>{tr('लाइट मोड', 'Light Mode')}</button>
                <button type="button" onClick={() => setDark(true)} className={'chip justify-center py-2 ' + (dark ? 'on' : '')}>{tr('डार्क मोड', 'Dark Mode')}</button>
              </div>
            </div>

            <div className="card-3d space-y-2">
              <div className="font-extrabold text-sm">{tr('डेटा बैकअप, PDF एक्सपोर्ट व इम्पोर्ट', 'Data Backup, PDF Export & Import')}</div>
              <div className="grid grid-cols-3 gap-2">
                <button type="button" onClick={handleDownloadJsonBackup} className="btn-3d py-2 text-xs">{tr('बैकअप लें', 'Backup JSON')}</button>
                <button type="button" onClick={handleExportPdfReport} className="btn-3d btn-pri py-2 text-xs">{tr('PDF एक्सपोर्ट', 'Export PDF')}</button>
                <label className="btn-3d py-2 text-xs text-center cursor-pointer">
                  {tr('रिस्टोर / इम्पोर्ट', 'Restore / Import')}
                  <input type="file" accept=".pdf,.json" onChange={handleImportDataFile} className="hidden" />
                </label>
              </div>
            </div>
          </div>
        )}
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-30 border-t border-slate-500/20 bg-inherit backdrop-blur px-2 py-1.5 grid grid-cols-5 gap-1 text-[11px]">
        {[
          ['bill', Receipt, tr('बिल', 'Bill')],
          ['stock', Boxes, tr('स्टॉक', 'Stock')],
          ['khata', BookOpen, tr('उधारी', 'Khata')],
          ['report', BarChart3, tr('रिपोर्ट', 'Report')],
          ['settings', Settings, tr('सेटिंग', 'Settings')]
        ].map(([k, Icon, lbl]) => (
          <button key={k} type="button" onClick={() => setTab(k)} className={`flex flex-col items-center py-1 rounded-xl font-bold ${tab === k ? 'btn-pri' : 'opacity-75'}`}>
            <Icon size={16} />
            <span>{lbl}</span>
          </button>
        ))}
      </nav>

      {variantItem && (
        <BottomSheetDrawer onClose={() => setVariantItem(null)} extraClass="space-y-2 text-xs">
          <div className="font-extrabold text-sm">{variantItem.name}</div>
          {(variantItem.variants || []).map(vr => (
            <button key={vr.id} type="button" onClick={() => { addToCart(variantItem, vr); setVariantItem(null); }} className="w-full kv-row p-2 rounded-xl border border-slate-500/15">
              <span className="font-bold">{vr.label}</span>
              <span className="font-extrabold">{inr(vr.price)}</span>
            </button>
          ))}
        </BottomSheetDrawer>
      )}

      {upiPayModalOpen && (
        <BottomSheetDrawer onClose={() => setUpiPayModalOpen(false)} extraClass="space-y-3 text-center">
          <h3 className="font-extrabold text-base m-0">{tr('UPI से भुगतान करें', 'Pay via UPI')}</h3>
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
          <button type="button" onClick={() => setUpiPayModalOpen(false)} className="btn-3d btn-pri w-full py-2.5 text-xs">{tr('भुà¤—तान पूरा / बà¤‚द à¤•रà¥‡à¤‚', 'Done / Close')}</button>
        </BottomSheetDrawer>
      )}

      {settleModalParty && (
        <BottomSheetDrawer onClose={() => setSettleModalParty(null)} extraClass="space-y-3 text-xs">
          <div className="kv-row"><span>{lang === 'en' ? 'Customer' : 'ग्राहक'}</span><span className="font-bold">{settleModalParty.name || 'ग्राहक'} ({settleModalParty.phone || '—'})</span></div>
          <div className="kv-row"><span>{lang === 'en' ? 'Total Due' : 'कुल बाकी उधार'}</span><span className="font-extrabold text-rose-700">₹{fmt(settleModalParty.due)}</span></div>
          <div>
            <label className="fld-lbl">कितना अमाउंट जमा हो रहा है? (पूरा या आंशिक)</label>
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
              <button type="button" onClick={() => setSettleForm(p => ({ ...p, amount: String(Math.round((+settleModalParty.due || 0) / 2)) }))} className="btn-3d !px-2.5 text-[11px]">{tr('आधा', 'Half')}</button>
              <button type="button" onClick={() => setSettleForm(p => ({ ...p, amount: String(+settleModalParty.due || 0) }))} className="btn-3d !px-2.5 text-[11px]">{tr('पूरा', 'Full')}</button>
            </div>
          </div>
          <div>
            <label className="fld-lbl">{tr('पेमेंट तरीका चुनें', 'Select payment mode')}</label>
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
          <button type="button" onClick={handleConfirmPartialSettle} className="btn-3d btn-pri w-full py-2.5 text-xs">{lang === 'en' ? 'Record Payment' : 'जमा दर्ज करें'}</button>
        </BottomSheetDrawer>
      )}

      {selectedBillDetail && (
        <BottomSheetDrawer onClose={() => setSelectedBillDetail(null)} extraClass="space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="font-extrabold text-base m-0">बिल विवरण #{selectedBillDetail.no ?? ''}</h3>
            <button type="button" onClick={() => setSelectedBillDetail(null)} className="btn-3d !py-1 !px-2.5 text-xs font-extrabold">✕</button>
          </div>
          <div className="kv-row"><span>{lang === 'en' ? 'Customer' : 'ग्राहक'}</span><span className="font-bold">{selectedBillDetail.name || 'नकद ग्राहक'} ({selectedBillDetail.phone || '—'})</span></div>
          <div className="kv-row"><span>{tr('पेमेंट तरीका', 'Payment Mode')}</span><span className="font-bold">{selectedBillDetail.mode || 'नकद'}</span></div>
          <div className="kv-row"><span>${isEn ? 'Total Bill' : 'कुल बिल'}</span><span className="font-extrabold">₹{fmt(selectedBillDetail.total)}</span></div>
          <div className="kv-row"><span>${isEn ? 'Paid Amount' : 'जमा राशि'}</span><span className="font-bold text-emerald-700">₹{fmt(selectedBillDetail.paid)}</span></div>
          <div className="kv-row"><span>${isEn ? 'Pending Due' : 'बाकी उधार'}</span><span className="font-extrabold text-rose-700">₹{fmt(Math.max(0, (+selectedBillDetail.total || 0) - (+selectedBillDetail.paid || 0)))}</span></div>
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
                  ⬢ ,?2 #{selectedBillDetail.no ?? ''} मà¥‡à¤‚ {new Date(st.date || Date.now()).toLocaleString('en-IN')} को {st.mode || 'नकद'} से ₹{fmt(st.amount)} जमा हुà¤†{typeof st.remainingDue === 'number' ? ` (तब शà¥‡ष बकाया: ₹${fmt(st.remainingDue)})` : ''}।
                </div>
              ))}
            </div>
          )}
          <div className="border-t border-slate-500/15 pt-2 text-[11px] font-bold">
            {Math.max(0, (+selectedBillDetail.total || 0) - (+selectedBillDetail.paid || 0)) === 0
              ? 'स्थिति: पूरा भुà¤—तान / à¤šुà¤•ता हà¥‹ à¤šुका हà¥ˆ।'
              : `स्थिति: à¤…भà¥€ ₹${fmt(Math.max(0, (+selectedBillDetail.total || 0) - (+selectedBillDetail.paid || 0)))} उधार बाकी हà¥ˆ।`}
          </div>
        </BottomSheetDrawer>
      )}

      {toastMsg && <div id="toast" role="status" aria-live="polite" className={`md-toast-3d ${toastClosing ? 'is-hiding' : ''}`}>{toastMsg}</div>}
  <HelpGuideDrawer open={helpGuideOpen} onClose={() => setHelpGuideOpen(false)} lang={lang} />
  <SmartPosDrawer
    bills={store.bills}
    items={store.items}
    customers={ledger}
    purchases={store.buys}
    currentCart={cart}
    shopUpiId={upiVal || 'shop@upi'}
    shopName={shopTitle}
    lang={lang}
    onNotify={showToast}
    onRestoreHeldCart={(lines) => {
      if (Array.isArray(lines) && lines.length) {
        setCart(lines.map((l, i) => ({ ...l, key: l.key || ('held-' + Date.now() + '-' + i) })));
        showToast(lang === 'en' ? 'Held cart restored' : 'होल्ड बिल कार्ट में लाया गया');
      }
    }}
    onAfterReturnProcessed={(slip) => {
      setStore((prev) => {
        const nextItems = prev.items.map((it) => {
          let st = Number(it.stock || 0);
          (slip.returnedLines || []).forEach((rl) => {
            if (String(rl.itemId || rl.id) === String(it.id)) st += Number(rl.qty || 0);
          });
          (slip.exchangeLines || []).forEach((el) => {
            if (String(el.itemId || el.id) === String(it.id)) st = Math.max(0, st - Number(el.qty || 0));
          });
          return { ...it, stock: st };
        });
        return {
          ...prev,
          items: nextItems,
          returns: [slip, ...(prev.returns || [])]
        };
      });
    }}
    onAfterStockUpdated={(itemId, nextVars) => {
      setStore((prev) => ({
        ...prev,
        items: prev.items.map((it) => {
          if (String(it.id) !== String(itemId)) return it;
          const totalVarStock = Array.isArray(nextVars)
            ? nextVars.reduce((s, v) => s + Number(v.stock || 0), 0)
            : it.stock;
          return { ...it, variants: nextVars, stock: totalVarStock };
        })
      }));
    }}
    onAfterKhataSettled={(rec) => {
      const amt = Number(rec.amountPaid || 0);
      if (!(amt > 0)) return;
      let rem = amt;
      setStore((prev) => {
        const nextBills = prev.bills.map((b) => {
          const sameParty =
            (rec.customerPhone && b.phone && String(b.phone).slice(-10) === String(rec.customerPhone).slice(-10)) ||
            (!rec.customerPhone && !b.phone && (b.name || '') === (rec.customerName || ''));
          const bDue = Math.max(0, Number(b.total || 0) - Number(b.paid || 0));
          if (!sameParty || bDue <= 0.005 || rem <= 0.005) return b;
          const payNow = Math.min(bDue, rem);
          rem -= payNow;
          return { ...b, paid: Number(b.paid || 0) + payNow };
        });
        const payEntry = {
          id: rec.id,
          key: rec.customerKey,
          amount: amt,
          mode: rec.paymentMode,
          date: rec.createdAt
        };
        return { ...prev, bills: nextBills, pays: [payEntry, ...(prev.pays || [])] };
      });
    }}
  />
</div>
  );
}

export default App;


  // === MERI DUKAAN 3D UI HELPERS START ===
  const moonSvg = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
  if (typeof window !== 'undefined' && !window.__meriDukaan3dSyncInstalled) {
    window.__meriDukaan3dSyncInstalled = true;
  }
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
  let __sync3dBusy = false;
const mo = new MutationObserver(() => {
  if (__sync3dBusy) return;
  __sync3dBusy = true;
  requestAnimationFrame(() => {
    try { sync3dUi(); } finally { setTimeout(() => { __sync3dBusy = false; }, 120); }
  });
});
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      sync3dUi();
      mo.observe(document.body, { childList: true, subtree: true });
    });
  } else {
    sync3dUi();
    mo.observe(document.body, { childList: true, subtree: true });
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

  let __cleanUndefBusy = false;
const obs = new MutationObserver(() => {
  if (__cleanUndefBusy) return;
  __cleanUndefBusy = true;
  requestAnimationFrame(() => {
    try { cleanUndefinedText(); } finally { setTimeout(() => { __cleanUndefBusy = false; }, 120); }
  });
});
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

// === MERI DUKAAN TOAST CSS START ===
if (typeof document !== 'undefined') {
  let st = document.getElementById('md-toast-3d-style');
  if (!st) {
    st = document.createElement('style');
    st.id = 'md-toast-3d-style';
    document.head.appendChild(st);
  }
  st.textContent = `
    .md-toast-3d,
    #toast.md-toast-3d {
      position: fixed !important;
      left: 50% !important;
      bottom: 72px !important;
      top: auto !important;
      transform: translateX(-50%) !important;
      width: fit-content !important;
      max-width: min(92vw, 420px) !important;
      min-height: 0 !important;
      height: auto !important;
      padding: 8px 16px !important;
      border-radius: 999px !important;
      background: #1e293b !important;
      color: #ffffff !important;
      border: 1px solid rgba(255, 255, 255, 0.16) !important;
      box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.45) !important;
      font-size: 12px !important;
      font-weight: 700 !important;
      line-height: 1.35 !important;
      text-align: center !important;
      white-space: nowrap !important;
      overflow: hidden !important;
      text-overflow: ellipsis !important;
      z-index: 2000 !important;
      pointer-events: none !important;
      transition: opacity 0.25s ease, transform 0.25s ease !important;
    }
    .md-toast-3d.is-hiding,
    #toast.md-toast-3d.is-hiding {
      opacity: 0 !important;
      transform: translateX(-50%) translateY(8px) !important;
    }
  `;
}
// === MERI DUKAAN TOAST CSS END ===


/* === MOCKUP FEATURE SYNC ADDONS (RETURN/EXCHANGE, HOLD, CHANGE CALC, PURCHASE DETAIL, PDF) === */
const MD_RET_KEY = 'meridukaan_returns_v1';
const MD_HELD_KEY = 'meridukaan_held_v1';

function mdReadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function mdWriteJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

function mdDownloadElementPdf(elementId, filename = 'meri-dukaan-slip.pdf') {
  const el = document.getElementById(elementId);
  if (!el) return;
  if (window.html2canvas && window.jspdf && window.jspdf.jsPDF) {
    window.html2canvas(el, { scale: 2, backgroundColor: '#ffffff', useCORS: true }).then((canvas) => {
      const imgData = canvas.toDataURL('image/png');
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = pdf.internal.pageSize.getWidth() - 16;
      const pageH = pdf.internal.pageSize.getHeight() - 16;
      const ratio = canvas.height / canvas.width;
      let w = pageW;
      let h = w * ratio;
      if (h > pageH) { h = pageH; w = h / ratio; }
      pdf.addImage(imgData, 'PNG', 8, 8, w, h);
      pdf.save(filename);
    }).catch(() => window.print());
  } else {
    window.print();
  }
}

function mdProcessReturnExchange({ origBill, itemsList, retQtys, reason, exchangeItems, onStockRestore, onStockDeduct, onSaveSlip }) {
  if (!origBill) throw new Error('Original bill not selected');
  let retCredit = 0;
  const returnedLines = [];
  (origBill.lines || origBill.items || []).forEach((line, idx) => {
    const qRet = Math.min(Math.max(0, Number(retQtys[idx] || 0)), Number(line.qty || 0));
    if (qRet > 0) {
      const unitPrice = Number(line.price || 0);
      retCredit += qRet * unitPrice;
      returnedLines.push({ ...line, qty: qRet, lineTotal: qRet * unitPrice });
      if (typeof onStockRestore === 'function') onStockRestore(line, qRet);
    }
  });
  let exTotal = 0;
  const exLines = (exchangeItems || []).map((ex) => {
    const q = Math.max(1, Number(ex.qty || 1));
    const p = Number(ex.price || 0);
    exTotal += q * p;
    if (typeof onStockDeduct === 'function') onStockDeduct(ex, q);
    return { ...ex, qty: q, lineTotal: q * p };
  });
  const netDiff = exTotal - retCredit; // < 0 means refund to customer; > 0 means collect from customer
  const slip = {
    id: 'RET-' + Date.now().toString(36).toUpperCase(),
    origBillNo: origBill.no || origBill.billNo || origBill.id,
    createdAt: Date.now(),
    reason: reason || 'रिटर्न / एक्सचेंज',
    returnedLines,
    exchangeLines: exLines,
    retCredit,
    exTotal,
    netDiff
  };
  const prev = mdReadJson(MD_RET_KEY, []);
  mdWriteJson(MD_RET_KEY, [slip, ...prev]);
  if (typeof onSaveSlip === 'function') onSaveSlip(slip);
  return slip;
}

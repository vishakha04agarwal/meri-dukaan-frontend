import React, { useEffect, useMemo, useRef, useState } from 'react';

const STORAGE_KEYS = {
  RETURNS: 'md_prod_returns_v1',
  HELD: 'md_prod_held_bills_v1',
  VARIANTS: 'md_prod_variants_v1',
  SUPPLIERS: 'md_prod_suppliers_v1',
  SETTLEMENTS: 'md_prod_khata_settlements_v1'
};

const RETURN_REASONS = [
  { id: 'pack', hi: 'साइज / पैक बदलना', en: 'Size / Pack Change' },
  { id: 'dislike', hi: 'पसंद नहीं आया', en: 'Not Liked' },
  { id: 'damaged', hi: 'डैमेज / एक्सपायरी', en: 'Damaged / Expired' },
  { id: 'other', hi: 'अन्य कारण', en: 'Other Reason' }
];

const PACK_PRESETS = ['100 g', '250 g', '1 kg', '5 kg'];

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function resolveApiBase() {
  return String(
    import.meta?.env?.VITE_API_BASE_URL ||
    import.meta?.env?.VITE_API_URL ||
    window.__MD_API_BASE__ ||
    'https://meri-dukaan-backend.onrender.com'
  ).replace(/\/+$/, '');
}

function resolveAuthToken() {
  try {
    return (
      localStorage.getItem('meridukaan_token_v1') ||
      localStorage.getItem('token') ||
      ''
    );
  } catch {
    return '';
  }
}

function resolveShopId() {
  try {
    const rawSess = localStorage.getItem('meridukaan_session_v1');
    if (rawSess) {
      const s = JSON.parse(rawSess);
      if (s?.shopId) return s.shopId;
      if (s?.shop_id) return s.shop_id;
    }
  } catch {}
  return '';
}

export default function SmartPosDrawer({
  bills = [],
  items = [],
  customers = [],
  purchases = [],
  currentCart = [],
  shopUpiId = '',
  shopName = 'मेरी दुकान',
  lang = 'hi',
  onRestoreHeldCart,
  onAfterReturnProcessed,
  onAfterStockUpdated,
  onAfterKhataSettled,
  onNotify
}) {
  const isEn = lang === 'en';
  const t = (hi, en) => (isEn ? en : hi);
  const notify = (msg) => {
    if (typeof onNotify === 'function') onNotify(msg);
  };

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('return');
  const [accentColor, setAccentColor] = useState('#ff6b00');
  const touchStartY = useRef(null);

  const apiBase = useMemo(() => resolveApiBase(), []);
  const token = useMemo(() => resolveAuthToken(), [open]);
  const shopId = useMemo(() => resolveShopId(), [open]);

  const [returnsList, setReturnsList] = useState(() => readJson(STORAGE_KEYS.RETURNS, []));
  const [heldBills, setHeldBills] = useState(() => readJson(STORAGE_KEYS.HELD, []));
  const [variantsMap, setVariantsMap] = useState(() => readJson(STORAGE_KEYS.VARIANTS, {}));
  const [suppliersList, setSuppliersList] = useState(() => readJson(STORAGE_KEYS.SUPPLIERS, []));
  const [settlements, setSettlements] = useState(() => readJson(STORAGE_KEYS.SETTLEMENTS, []));

  useEffect(() => writeJson(STORAGE_KEYS.RETURNS, returnsList), [returnsList]);
  useEffect(() => writeJson(STORAGE_KEYS.HELD, heldBills), [heldBills]);
  useEffect(() => writeJson(STORAGE_KEYS.VARIANTS, variantsMap), [variantsMap]);
  useEffect(() => writeJson(STORAGE_KEYS.SUPPLIERS, suppliersList), [suppliersList]);
  useEffect(() => writeJson(STORAGE_KEYS.SETTLEMENTS, settlements), [settlements]);

  useEffect(() => {
    const syncColor = () => {
      try {
        const el = document.getElementById('app-shell') || document.documentElement;
        const pri = getComputedStyle(el).getPropertyValue('--pri').trim();
        if (pri) setAccentColor(pri);
      } catch {}
    };
    syncColor();
    const obs = new MutationObserver(syncColor);
    obs.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['style', 'class'] });
    return () => obs.disconnect();
  }, [open]);

  useEffect(() => {
    if (!open || !apiBase || !token) return;
    const headers = { Authorization: `Bearer ${token}` };
    fetch(`${apiBase}/api/returns${shopId ? `?shopId=${encodeURIComponent(shopId)}` : ''}`, { headers })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.ok && Array.isArray(data.returns) && data.returns.length > 0) {
          setReturnsList(
            data.returns.map((row) => ({
              id: row.slip_no || row.id,
              origBillNo: row.original_bill_no || row.original_bill_id,
              reason: row.reason || '',
              returnedLines: row.returned_items || row.returnedLines || [],
              exchangeLines: row.exchange_items || row.exchangeLines || [],
              retCredit: Number(row.return_credit ?? row.retCredit ?? 0),
              exTotal: Number(row.exchange_total ?? row.exTotal ?? 0),
              netDiff: Number(row.net_diff ?? row.netDiff ?? 0),
              createdAt: new Date(row.created_at || row.createdAt || Date.now()).getTime()
            }))
          );
        }
      })
      .catch(() => {});
  }, [open, apiBase, token, shopId]);

  // --- 1. Return & Exchange state ---
  const [billSearch, setBillSearch] = useState('');
  const [selectedBillId, setSelectedBillId] = useState('');
  const [retQtys, setRetQtys] = useState({});
  const [retReason, setRetReason] = useState(RETURN_REASONS[0].hi);
  const [exchangeLines, setExchangeLines] = useState([]);
  const [exPickId, setExPickId] = useState('');
  const [retSaving, setRetSaving] = useState(false);

  const matchedBills = useMemo(() => {
    const q = billSearch.trim().toLowerCase();
    if (!q) return bills.slice(0, 20);
    return bills.filter((b) =>
      String(b.no || b.billNo || b.bill_number || b.id || '')
        .toLowerCase()
        .includes(q)
    );
  }, [bills, billSearch]);

  const activeSourceBill = useMemo(
    () =>
      bills.find((b) => String(b.id || b.no || b.billNo) === String(selectedBillId)) ||
      matchedBills[0] ||
      null,
    [bills, selectedBillId, matchedBills]
  );

  const sourceBillLines = useMemo(
    () => activeSourceBill?.lines || activeSourceBill?.items || [],
    [activeSourceBill]
  );

  const returnSummary = useMemo(() => {
    let retCredit = 0;
    const pickedReturn = [];
    sourceBillLines.forEach((line, idx) => {
      const q = Math.min(Math.max(0, Number(retQtys[idx] || 0)), Number(line.qty || 0));
      if (q > 0) {
        const price = Number(line.price || line.rate || 0);
        retCredit += q * price;
        pickedReturn.push({
          id: line.id || line.itemId,
          itemId: line.itemId || line.id,
          varId: line.varId || line.variantId || null,
          name: line.name || line.title || 'Item',
          varLabel: line.varLabel || '',
          qty: q,
          price
        });
      }
    });
    const exTotal = exchangeLines.reduce(
      (sum, ex) => sum + Number(ex.qty || 1) * Number(ex.price || 0),
      0
    );
    const netDiff = exTotal - retCredit;
    return { retCredit, exTotal, netDiff, pickedReturn };
  }, [sourceBillLines, retQtys, exchangeLines]);

  async function handleCreateReturnSlip() {
    if (!activeSourceBill || returnSummary.pickedReturn.length === 0) return;
    setRetSaving(true);
    const slip = {
      id: 'RET-' + Date.now().toString(36).toUpperCase(),
      origBillNo: activeSourceBill.no || activeSourceBill.billNo || activeSourceBill.id,
      reason: retReason,
      returnedLines: returnSummary.pickedReturn,
      exchangeLines,
      retCredit: returnSummary.retCredit,
      exTotal: returnSummary.exTotal,
      netDiff: returnSummary.netDiff,
      createdAt: Date.now()
    };

    try {
      if (apiBase && token) {
        const res = await fetch(`${apiBase}/api/returns`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            shopId,
            originalBillId: activeSourceBill.id || slip.origBillNo,
            originalBillNo: slip.origBillNo,
            reason: retReason,
            returnedLines: returnSummary.pickedReturn,
            exchangeLines
          })
        });
        const data = await res.json();
        if (data?.ok && (data.slip?.slip_no || data.slip?.id)) {
          slip.id = data.slip.slip_no || data.slip.id;
        }
      }
    } catch {}

    setReturnsList((prev) => [slip, ...prev]);
    if (typeof onAfterReturnProcessed === 'function') {
      onAfterReturnProcessed(slip);
    }
    setRetQtys({});
    setExchangeLines([]);
    setRetSaving(false);
    notify(t(`रिटर्न स्लिप ${slip.id} जारी हुई`, `Credit note ${slip.id} created`));
  }

  // --- 2. Pack Variants state ---
  const [varItemId, setVarItemId] = useState('');
  const activeVarItem = useMemo(
    () => items.find((i) => String(i.id) === String(varItemId)) || items[0] || null,
    [items, varItemId]
  );

  const currentVariants = useMemo(() => {
    if (!activeVarItem) return [];
    if (Array.isArray(variantsMap[activeVarItem.id]) && variantsMap[activeVarItem.id].length > 0) {
      return variantsMap[activeVarItem.id];
    }
    if (Array.isArray(activeVarItem.variants) && activeVarItem.variants.length > 0) {
      return activeVarItem.variants;
    }
    return PACK_PRESETS.map((label, idx) => ({
      id: `${activeVarItem.id}-v${idx}`,
      label,
      price: Number(activeVarItem.price || 0),
      cost: Number(activeVarItem.cost || 0),
      stock: idx === 2 ? Number(activeVarItem.stock || 0) : 0,
      barcode: activeVarItem.barcode || ''
    }));
  }, [activeVarItem, variantsMap]);

  function updateVariantField(idx, field, val) {
    if (!activeVarItem) return;
    const next = currentVariants.map((v, i) =>
      i === idx
        ? { ...v, [field]: field === 'label' || field === 'barcode' ? val : Number(val || 0) }
        : v
    );
    setVariantsMap((prev) => ({ ...prev, [activeVarItem.id]: next }));
  }

  async function saveVariants() {
    if (!activeVarItem) return;
    if (typeof onAfterStockUpdated === 'function') {
      onAfterStockUpdated(activeVarItem.id, currentVariants);
    }
    try {
      if (apiBase && token) {
        await fetch(`${apiBase}/api/items/${encodeURIComponent(activeVarItem.id)}/variants`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ shopId, variants: currentVariants })
        });
      }
    } catch {}
    notify(t('पैक वेरिएंट सेव हो गए', 'Pack variants saved'));
  }

  // --- 3. Hold Bills state ---
  const [holdLabel, setHoldLabel] = useState('');
  function parkCartNow() {
    if (!currentCart.length) return;
    const entry = {
      id: 'HOLD-' + Date.now().toString(36).toUpperCase(),
      label: holdLabel.trim() || `${t('ग्राहक', 'Customer')} #${heldBills.length + 1}`,
      lines: currentCart,
      total: currentCart.reduce((s, l) => s + Number(l.price || 0) * Number(l.qty || 1), 0),
      createdAt: Date.now()
    };
    setHeldBills((prev) => [entry, ...prev]);
    setHoldLabel('');
    notify(t('बिल होल्ड किया गया', 'Bill placed on hold'));
  }

  // --- 4. Cash Change Calculator ---
  const [billAmt, setBillAmt] = useState('');
  const [cashTendered, setCashTendered] = useState('');
  const changeBack = Math.max(0, Number(cashTendered || 0) - Number(billAmt || 0));

  // --- 5. Supplier & Direct Call ---
  const [supForm, setSupForm] = useState({
    agencyName: '',
    contactPerson: '',
    contactPhone: '',
    amount: '',
    note: ''
  });
  const [selectedSupplierRow, setSelectedSupplierRow] = useState(null);

  async function saveSupplierEntry(e) {
    e.preventDefault();
    if (!supForm.agencyName.trim()) return;
    const rec = {
      id: 'SUP-' + Date.now().toString(36).toUpperCase(),
      agencyName: supForm.agencyName.trim(),
      contactPerson: supForm.contactPerson.trim(),
      contactPhone: supForm.contactPhone.trim(),
      amount: Number(supForm.amount || 0),
      note: supForm.note.trim(),
      createdAt: Date.now()
    };
    setSuppliersList((prev) => [rec, ...prev]);
    try {
      if (apiBase && token && Number(rec.amount) > 0) {
        await fetch(`${apiBase}/api/purchases`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            id: rec.id,
            name: rec.note || rec.agencyName,
            qty: 1,
            cost: rec.amount,
            sup: rec.agencyName,
            contactName: rec.contactPerson,
            contactPhone: rec.contactPhone,
            date: rec.createdAt
          })
        });
      }
    } catch {}
    setSupForm({ agencyName: '', contactPerson: '', contactPhone: '', amount: '', note: '' });
    notify(t('सप्लायर विवरण सेव हुआ', 'Supplier entry saved'));
  }

  // --- 6. Khata Partial/Full UPI QR & WhatsApp Reminder ---
  const [khataCustId, setKhataCustId] = useState('');
  const [checkedBillIds, setCheckedBillIds] = useState({});
  const [settleMode, setSettleMode] = useState('UPI');
  const [customSettleAmt, setCustomSettleAmt] = useState('');

  const activeKhataCustomer = useMemo(
    () => customers.find((c) => String(c.id || c.key) === String(khataCustId)) || customers[0] || null,
    [customers, khataCustId]
  );

  const customerDueBills = useMemo(() => {
    if (!activeKhataCustomer) return [];
    const targetKey = String(activeKhataCustomer.phone || activeKhataCustomer.name || activeKhataCustomer.id || '');
    return bills.filter((b) => {
      const bKey = String(b.phone || b.name || b.customerId || '');
      const bDue = Number(b.due ?? Math.max(0, (b.total || 0) - (b.paid || 0)));
      return targetKey && bKey === targetKey && bDue > 0.005;
    });
  }, [bills, activeKhataCustomer]);

  const selectedDueTotal = useMemo(() => {
    if (customSettleAmt !== '' && !Number.isNaN(Number(customSettleAmt))) {
      return Math.max(0, Number(customSettleAmt));
    }
    const picked = customerDueBills.filter((b) => checkedBillIds[b.id || b.no]);
    if (picked.length > 0) {
      return picked.reduce(
        (s, b) => s + Number(b.due ?? Math.max(0, (b.total || 0) - (b.paid || 0))),
        0
      );
    }
    return Math.max(0, Number(activeKhataCustomer?.due || activeKhataCustomer?.udhar || 0));
  }, [customerDueBills, checkedBillIds, customSettleAmt, activeKhataCustomer]);

  const effectiveUpiId = (shopUpiId || '').trim() || 'shop@upi';

  const upiDeepLink = useMemo(() => {
    const amt = Math.max(0, Number(selectedDueTotal || 0)).toFixed(2);
    return `upi://pay?pa=${encodeURIComponent(effectiveUpiId)}&pn=${encodeURIComponent(
      shopName || 'Meri Dukaan'
    )}&am=${amt}&cu=INR`;
  }, [effectiveUpiId, shopName, selectedDueTotal]);

  const qrImageUrl = useMemo(
    () =>
      `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
        upiDeepLink
      )}`,
    [upiDeepLink]
  );

  async function recordKhataSettlement() {
    if (!activeKhataCustomer || selectedDueTotal <= 0) return;
    const settledIds = Object.keys(checkedBillIds).filter((id) => checkedBillIds[id]);
    const rec = {
      id: 'SET-' + Date.now().toString(36).toUpperCase(),
      customerId: activeKhataCustomer.id || activeKhataCustomer.key,
      customerKey: activeKhataCustomer.key || activeKhataCustomer.phone || activeKhataCustomer.name,
      customerName: activeKhataCustomer.name,
      customerPhone: activeKhataCustomer.phone || '',
      settledBillIds: settledIds,
      paymentMode: settleMode,
      amountPaid: selectedDueTotal,
      createdAt: Date.now()
    };

    try {
      if (apiBase && token) {
        await fetch(`${apiBase}/api/khata/settle`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            shopId,
            key: rec.customerKey,
            customerId: rec.customerId,
            customerName: rec.customerName,
            settledBillIds: settledIds,
            mode: settleMode,
            paymentMode: settleMode,
            amount: selectedDueTotal,
            amountPaid: selectedDueTotal,
            date: rec.createdAt
          })
        });
      }
    } catch {}

    setSettlements((prev) => [rec, ...prev]);
    if (typeof onAfterKhataSettled === 'function') {
      onAfterKhataSettled(rec);
    }
    setCheckedBillIds({});
    setCustomSettleAmt('');
    notify(t(`₹${selectedDueTotal} जमा दर्ज हुआ`, `Settled ₹${selectedDueTotal}`));
  }

  function openWhatsAppReminder() {
    if (!activeKhataCustomer) return;
    const phone = String(activeKhataCustomer.phone || '').replace(/\D/g, '');
    const msg = isEn
      ? `Hello ${activeKhataCustomer.name}, your pending balance at ${shopName} is ₹${selectedDueTotal}. Pay via UPI: ${upiDeepLink}`
      : `नमस्ते ${activeKhataCustomer.name}, ${shopName} पर आपका बकाया ₹${selectedDueTotal} है। UPI से भुगतान करें: ${upiDeepLink}`;
    const target = phone.length === 10 ? `91${phone}` : phone;
    window.open(`https://wa.me/${target}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  }

  // --- 7. Daily Galla & PDF Report ---
  const todayStats = useMemo(() => {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const t0 = startOfDay.getTime();

    const todayBills = bills.filter((b) => Number(b.date || b.createdAt || t0) >= t0);
    const todayReturns = returnsList.filter((r) => Number(r.createdAt || t0) >= t0);
    const todaySettles = settlements.filter((s) => Number(s.createdAt || t0) >= t0);

    const cashSales = todayBills
      .filter((b) => {
        const m = String(b.mode || 'CASH').toUpperCase();
        return m.includes('CASH') || String(b.mode || '').includes('नकद');
      })
      .reduce((s, b) => s + Number(b.paid ?? b.total ?? 0), 0);

    const upiSales = todayBills
      .filter((b) => String(b.mode || '').toUpperCase().includes('UPI'))
      .reduce((s, b) => s + Number(b.paid ?? b.total ?? 0), 0);

    const newUdhar = todayBills.reduce(
      (s, b) => s + Math.max(0, Number(b.total || 0) - Number(b.paid || 0)),
      0
    );

    const refundsOut = todayReturns
      .filter((r) => Number(r.netDiff || 0) < 0)
      .reduce((s, r) => s + Math.abs(Number(r.netDiff || 0)), 0);

    const extraIn = todayReturns
      .filter((r) => Number(r.netDiff || 0) > 0)
      .reduce((s, r) => s + Number(r.netDiff || 0), 0);

    const khataCash = todaySettles
      .filter((x) => x.paymentMode === 'CASH' || x.paymentMode === 'नकद')
      .reduce((s, x) => s + Number(x.amountPaid || 0), 0);

    const netCashInDrawer = Math.max(0, cashSales + extraIn + khataCash - refundsOut);
    return { cashSales, upiSales, newUdhar, refundsOut, netCashInDrawer };
  }, [bills, returnsList, settlements]);

  function downloadGallaPdf() {
    const el = document.getElementById('md-galla-pdf-sheet');
    if (!el) return;
    if (window.html2canvas && window.jspdf?.jsPDF) {
      window.html2canvas(el, { scale: 2, backgroundColor: '#ffffff' }).then((canvas) => {
        const img = canvas.toDataURL('image/png');
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
        const w = pdf.internal.pageSize.getWidth() - 16;
        const h = (canvas.height / canvas.width) * w;
        pdf.addImage(img, 'PNG', 8, 8, w, h);
        pdf.save(`Galla-Report-${new Date().toISOString().slice(0, 10)}.pdf`);
      });
    } else {
      window.print();
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        style={{
          position: 'fixed',
          right: 14,
          bottom: 84,
          zIndex: 990,
          backgroundColor: accentColor,
          color: '#ffffff',
          border: 'none',
          borderRadius: 999,
          padding: '9px 14px',
          fontWeight: 700,
          fontSize: 12,
          boxShadow: '0 6px 18px rgba(15, 23, 42, 0.24)',
          cursor: 'pointer'
        }}
      >
        {t('POS व टूल्स', 'POS Tools')}
      </button>

      {open && (
        <div
          onClick={() => setOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1050,
            background: 'rgba(15, 23, 42, 0.56)',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => {
              touchStartY.current = e.touches[0].clientY;
            }}
            onTouchEnd={(e) => {
              if (
                touchStartY.current !== null &&
                e.changedTouches[0].clientY - touchStartY.current > 80
              ) {
                setOpen(false);
              }
              touchStartY.current = null;
            }}
            style={{
              width: '100%',
              maxWidth: 660,
              maxHeight: '90vh',
              background: 'var(--card, #ffffff)',
              color: 'var(--txt, #0f172a)',
              borderTopLeftRadius: 22,
              borderTopRightRadius: 22,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 -12px 32px rgba(0, 0, 0, 0.25)'
            }}
          >
            <div style={{ padding: '10px 16px 8px', borderBottom: '1px solid rgba(148, 163, 184, 0.25)' }}>
              <div
                style={{
                  width: 42,
                  height: 4,
                  borderRadius: 99,
                  background: '#cbd5e1',
                  margin: '0 auto 8px'
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: 15 }}>
                  {t('स्मार्ट POS व खाता टूल्स', 'Smart POS & Khata Suite')}
                </strong>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                  className="btn-3d !py-1 !px-2.5 text-xs font-extrabold"
                >
                  ✕
                </button>
              </div>

              <div style={{ display: 'flex', gap: 6, overflowX: 'auto', padding: '8px 0 2px' }}>
                {[
                  ['return', t('रिटर्न / एक्सचेंज', 'Return / Exchange')],
                  ['variants', t('पैक वेरिएंट', 'Pack Variants')],
                  ['hold', `${t('होल्ड बिल', 'Hold Bills')} (${heldBills.length})`],
                  ['change', t('खुला / छुट्टा', 'Change Calc')],
                  ['supplier', t('सप्लायर कॉल', 'Supplier Call')],
                  ['khata', t('खाता QR', 'Khata QR')],
                  ['reports', t('गल्ला PDF', 'Galla PDF')]
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTab(key)}
                    style={{
                      whiteSpace: 'nowrap',
                      padding: '6px 11px',
                      borderRadius: 999,
                      border: tab === key ? `1px solid ${accentColor}` : '1px solid rgba(148, 163, 184, 0.35)',
                      background: tab === key ? accentColor : 'transparent',
                      color: tab === key ? '#ffffff' : 'inherit',
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ padding: 16, overflowY: 'auto', flex: 1, fontSize: 13 }}>
              {tab === 'return' && (
                <div className="space-y-2.5">
                  <input
                    value={billSearch}
                    onChange={(e) => setBillSearch(e.target.value)}
                    placeholder={t('बिल नंबर खोजें...', 'Search Bill No...')}
                    className="inp-3d w-full"
                  />
                  {matchedBills.length > 0 && (
                    <select
                      value={selectedBillId}
                      onChange={(e) => {
                        setSelectedBillId(e.target.value);
                        setRetQtys({});
                      }}
                      className="sel-theme w-full"
                    >
                      {matchedBills.map((b, i) => {
                        const id = b.id || b.no || b.billNo || i;
                        return (
                          <option key={id} value={id}>
                            #{b.no || b.billNo || id} — ₹{b.total || 0}
                          </option>
                        );
                      })}
                    </select>
                  )}

                  {sourceBillLines.map((line, idx) => {
                    const maxQ = Number(line.qty || 1);
                    const curQ = Number(retQtys[idx] || 0);
                    return (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '8px 10px',
                          border: '1px solid rgba(148, 163, 184, 0.25)',
                          borderRadius: 10
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700 }}>{line.name || 'Item'}</div>
                          <div style={{ opacity: 0.72, fontSize: 12 }}>
                            {t('बिका', 'Sold')}: {maxQ} × ₹{line.price || 0}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <button
                            type="button"
                            onClick={() => setRetQtys((p) => ({ ...p, [idx]: Math.max(0, curQ - 1) }))}
                            className="btn-3d !py-1 !px-2.5 text-xs font-bold"
                          >
                            -
                          </button>
                          <strong>{curQ}</strong>
                          <button
                            type="button"
                            onClick={() => setRetQtys((p) => ({ ...p, [idx]: Math.min(maxQ, curQ + 1) }))}
                            className="btn-3d !py-1 !px-2.5 text-xs font-bold"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  <select
                    value={retReason}
                    onChange={(e) => setRetReason(e.target.value)}
                    className="sel-theme w-full"
                  >
                    {RETURN_REASONS.map((r) => (
                      <option key={r.id} value={isEn ? r.en : r.hi}>
                        {isEn ? r.en : r.hi}
                      </option>
                    ))}
                  </select>

                  <div style={{ display: 'flex', gap: 6 }}>
                    <select
                      value={exPickId}
                      onChange={(e) => setExPickId(e.target.value)}
                      className="sel-theme flex-1"
                    >
                      <option value="">{t('-- एक्सचेंज आइटम चुनें (वैकल्पिक) --', '-- Optional Exchange Item --')}</option>
                      {items.map((it) => (
                        <option key={it.id} value={it.id}>
                          {it.name} (₹{it.price || 0})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const found = items.find((x) => String(x.id) === String(exPickId));
                        if (!found) return;
                        setExchangeLines((prev) => [
                          ...prev,
                          { id: found.id, itemId: found.id, name: found.name, price: Number(found.price || 0), qty: 1 }
                        ]);
                      }}
                      className="btn-3d btn-pri !px-3 text-xs"
                    >
                      + {t('जोड़ें', 'Add')}
                    </button>
                  </div>

                  {exchangeLines.map((ex, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '6px 10px',
                        borderRadius: 8,
                        border: '1px solid rgba(148, 163, 184, 0.2)'
                      }}
                    >
                      <span>{t('एक्सचेंज', 'Exchange')}: {ex.name} × {ex.qty}</span>
                      <strong>₹{ex.price * ex.qty}</strong>
                    </div>
                  ))}

                  <div style={{ padding: 12, borderRadius: 12, border: '1px solid rgba(148, 163, 184, 0.3)' }}>
                    <div>{t('रिटर्न क्रेडिट', 'Return Credit')}: ₹{returnSummary.retCredit}</div>
                    <div>{t('एक्सचेंज कुल', 'Exchange Total')}: ₹{returnSummary.exTotal}</div>
                    <div style={{ fontWeight: 700, fontSize: 14, marginTop: 4, color: accentColor }}>
                      {returnSummary.netDiff < 0
                        ? `${t('ग्राहक को रिफंड', 'Refund to Customer')}: ₹${Math.abs(returnSummary.netDiff)}`
                        : returnSummary.netDiff > 0
                        ? `${t('ग्राहक से अतिरिक्त वसूली', 'Collect Extra')}: ₹${returnSummary.netDiff}`
                        : t('बराबर हिसाब (₹0)', 'Settled (₹0)')}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={retSaving || returnSummary.pickedReturn.length === 0}
                    onClick={handleCreateReturnSlip}
                    className="btn-3d btn-pri w-full py-2.5 text-xs"
                  >
                    {retSaving
                      ? t('सेव हो रहा है...', 'Saving...')
                      : t('क्रेडिट नोट (RET) बनाएं', 'Issue Credit Note (RET)')}
                  </button>

                  {returnsList.length > 0 && (
                    <div className="pt-2 space-y-1">
                      <strong className="text-xs">{t('हाल की रिटर्न स्लिप', 'Recent Return Slips')}</strong>
                      {returnsList.slice(0, 5).map((s) => (
                        <div
                          key={s.id}
                          style={{
                            padding: '6px 8px',
                            borderBottom: '1px solid rgba(148, 163, 184, 0.2)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: 12
                          }}
                        >
                          <span><b>{s.id}</b> (#{s.origBillNo})</span>
                          <span>
                            {s.netDiff < 0
                              ? `${t('रिफंड', 'Refund')} ₹${Math.abs(s.netDiff)}`
                              : `${t('वसूली', 'Collect')} ₹${s.netDiff}`}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {tab === 'variants' && (
                <div className="space-y-2.5">
                  <select
                    value={varItemId}
                    onChange={(e) => setVarItemId(e.target.value)}
                    className="sel-theme w-full"
                  >
                    {items.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.name}
                      </option>
                    ))}
                  </select>

                  {currentVariants.map((v, idx) => (
                    <div
                      key={v.id || idx}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr 1fr 1.2fr',
                        gap: 6
                      }}
                    >
                      <input
                        value={v.label}
                        onChange={(e) => updateVariantField(idx, 'label', e.target.value)}
                        placeholder={t('पैक (1 kg)', 'Pack (1 kg)')}
                        className="inp-3d"
                      />
                      <input
                        type="number"
                        value={v.price}
                        onChange={(e) => updateVariantField(idx, 'price', e.target.value)}
                        placeholder={t('दर ₹', 'Price ₹')}
                        className="inp-3d"
                      />
                      <input
                        type="number"
                        value={v.stock}
                        onChange={(e) => updateVariantField(idx, 'stock', e.target.value)}
                        placeholder={t('स्टॉक', 'Stock')}
                        className="inp-3d"
                      />
                      <input
                        value={v.barcode || ''}
                        onChange={(e) => updateVariantField(idx, 'barcode', e.target.value)}
                        placeholder={t('बारकोड', 'Barcode')}
                        className="inp-3d"
                      />
                    </div>
                  ))}

                  <button type="button" onClick={saveVariants} className="btn-3d btn-pri w-full py-2.5 text-xs">
                    {t('पैक वेरिएंट सेव करें', 'Save Pack Variants')}
                  </button>
                </div>
              )}

              {tab === 'hold' && (
                <div className="space-y-2.5">
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      value={holdLabel}
                      onChange={(e) => setHoldLabel(e.target.value)}
                      placeholder={t('ग्राहक का नाम / होल्ड नोट...', 'Customer / Hold label...')}
                      className="inp-3d flex-1"
                    />
                    <button type="button" onClick={parkCartNow} className="btn-3d btn-pri !px-3 text-xs">
                      {t('होल्ड करें', 'Hold Cart')}
                    </button>
                  </div>

                  {heldBills.length === 0 ? (
                    <div className="text-xs opacity-65 py-3">{t('कोई होल्ड बिल नहीं है', 'No held bills')}</div>
                  ) : (
                    heldBills.map((hb) => (
                      <div
                        key={hb.id}
                        style={{
                          padding: 10,
                          border: '1px solid rgba(148, 163, 184, 0.25)',
                          borderRadius: 10,
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <div><strong>{hb.label}</strong> ({hb.lines.length}) — ₹{hb.total}</div>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            onClick={() => {
                              if (typeof onRestoreHeldCart === 'function') onRestoreHeldCart(hb.lines);
                              setHeldBills((p) => p.filter((x) => x.id !== hb.id));
                              setOpen(false);
                            }}
                            className="btn-3d btn-pri !py-1 !px-2.5 text-xs"
                          >
                            {t('जारी करें', 'Resume')}
                          </button>
                          <button
                            type="button"
                            onClick={() => setHeldBills((p) => p.filter((x) => x.id !== hb.id))}
                            className="btn-3d !py-1 !px-2 text-xs text-rose-500"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'change' && (
                <div className="space-y-2.5">
                  <input
                    type="number"
                    value={billAmt}
                    onChange={(e) => setBillAmt(e.target.value)}
                    placeholder={t('बिल राशि (₹)', 'Bill Amount (₹)')}
                    className="inp-3d w-full"
                  />
                  <div style={{ display: 'flex', gap: 6 }}>
                    {[100, 200, 500, 2000].map((note) => (
                      <button
                        key={note}
                        type="button"
                        onClick={() => setCashTendered(String(note))}
                        className="btn-3d flex-1 !py-2 text-xs font-bold"
                      >
                        ₹{note}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    value={cashTendered}
                    onChange={(e) => setCashTendered(e.target.value)}
                    placeholder={t('ग्राहक से मिले नकद (₹)', 'Cash Received (₹)')}
                    className="inp-3d w-full"
                  />
                  <div
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      border: `1px solid ${accentColor}`,
                      fontSize: 16,
                      fontWeight: 800,
                      color: accentColor
                    }}
                  >
                    {t('वापस करने योग्य छुट्टे', 'Change to Return')}: ₹{changeBack}
                  </div>
                </div>
              )}

              {tab === 'supplier' && (
                <div className="space-y-3">
                  <form onSubmit={saveSupplierEntry} className="space-y-2">
                    <input
                      required
                      value={supForm.agencyName}
                      onChange={(e) => setSupForm({ ...supForm, agencyName: e.target.value })}
                      placeholder={t('एजेंसी / सप्लायर का नाम *', 'Agency / Supplier Name *')}
                      className="inp-3d w-full"
                    />
                    <input
                      value={supForm.contactPerson}
                      onChange={(e) => setSupForm({ ...supForm, contactPerson: e.target.value })}
                      placeholder={t('संपर्क व्यक्ति', 'Contact Person')}
                      className="inp-3d w-full"
                    />
                    <input
                      value={supForm.contactPhone}
                      onChange={(e) => setSupForm({ ...supForm, contactPhone: e.target.value })}
                      placeholder={t('फ़ोन नंबर', 'Phone Number')}
                      className="inp-3d w-full"
                    />
                    <input
                      type="number"
                      value={supForm.amount}
                      onChange={(e) => setSupForm({ ...supForm, amount: e.target.value })}
                      placeholder={t('खरीद राशि (₹)', 'Purchase Amount (₹)')}
                      className="inp-3d w-full"
                    />
                    <button type="submit" className="btn-3d btn-pri w-full py-2.5 text-xs">
                      {t('सप्लायर सेव करें', 'Save Supplier')}
                    </button>
                  </form>

                  <div className="space-y-1.5">
                    {[...suppliersList, ...purchases].map((row, idx) => {
                      const agency = row.agencyName || row.sup || t('सप्लायर', 'Supplier');
                      const person = row.contactPerson || row.contactName || '';
                      const phone = row.contactPhone || '';
                      return (
                        <div
                          key={row.id || idx}
                          onClick={() => setSelectedSupplierRow({ agency, person, phone })}
                          style={{
                            padding: 10,
                            border: '1px solid rgba(148, 163, 184, 0.25)',
                            borderRadius: 10,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            cursor: 'pointer'
                          }}
                        >
                          <div><strong>{agency}</strong> {person ? `(${person})` : ''}</div>
                          {phone && (
                            <a
                              href={`tel:${phone}`}
                              onClick={(e) => e.stopPropagation()}
                              style={{
                                padding: '6px 10px',
                                borderRadius: 999,
                                background: accentColor,
                                color: '#fff',
                                textDecoration: 'none',
                                fontWeight: 700,
                                fontSize: 12
                              }}
                            >
                              {t('कॉल करें', 'Call')}
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {selectedSupplierRow && (
                    <div style={{ padding: 10, borderRadius: 10, border: '1px solid rgba(148, 163, 184, 0.3)' }}>
                      <div><b>{t('एजेंसी', 'Agency')}:</b> {selectedSupplierRow.agency}</div>
                      <div><b>{t('संपर्क', 'Contact')}:</b> {selectedSupplierRow.person || '—'}</div>
                      <div><b>{t('फ़ोन', 'Phone')}:</b> {selectedSupplierRow.phone || '—'}</div>
                    </div>
                  )}
                </div>
              )}

              {tab === 'khata' && (
                <div className="space-y-2.5">
                  <select
                    value={khataCustId}
                    onChange={(e) => {
                      setKhataCustId(e.target.value);
                      setCheckedBillIds({});
                    }}
                    className="sel-theme w-full"
                  >
                    {customers.map((c) => (
                      <option key={c.id || c.key} value={c.id || c.key}>
                        {c.name} ({t('बकाया', 'Due')}: ₹{c.due || c.udhar || 0})
                      </option>
                    ))}
                  </select>

                  {customerDueBills.map((b) => {
                    const bid = b.id || b.no;
                    const bDue = Number(b.due ?? Math.max(0, (b.total || 0) - (b.paid || 0)));
                    return (
                      <label
                        key={bid}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          padding: '7px 10px',
                          border: '1px solid rgba(148, 163, 184, 0.25)',
                          borderRadius: 8
                        }}
                      >
                        <span>
                          <input
                            type="checkbox"
                            checked={!!checkedBillIds[bid]}
                            onChange={(e) => setCheckedBillIds((p) => ({ ...p, [bid]: e.target.checked }))}
                          />{' '}
                          #{b.no || bid}
                        </span>
                        <strong>₹{bDue}</strong>
                      </label>
                    );
                  })}

                  <input
                    type="number"
                    value={customSettleAmt}
                    onChange={(e) => setCustomSettleAmt(e.target.value)}
                    placeholder={t('जमा राशि लिखें (₹)...', 'Settlement Amount (₹)...')}
                    className="inp-3d w-full"
                  />

                  <div style={{ textAlign: 'center', margin: '8px 0' }}>
                    <img
                      src={qrImageUrl}
                      alt="UPI QR"
                      style={{ width: 140, height: 140, borderRadius: 10, border: '1px solid #cbd5e1', background: '#fff', padding: 4 }}
                    />
                    <div style={{ fontWeight: 700, marginTop: 4 }}>UPI QR: ₹{selectedDueTotal}</div>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <select
                      value={settleMode}
                      onChange={(e) => setSettleMode(e.target.value)}
                      className="sel-theme"
                    >
                      <option value="UPI">UPI</option>
                      <option value="CASH">{t('नकद', 'Cash')}</option>
                    </select>
                    <button type="button" onClick={recordKhataSettlement} className="btn-3d btn-pri flex-1 py-2.5 text-xs">
                      {t(`₹${selectedDueTotal} जमा करें`, `Settle ₹${selectedDueTotal}`)}
                    </button>
                    <button
                      type="button"
                      onClick={openWhatsAppReminder}
                      style={{
                        padding: '8px 12px',
                        borderRadius: 12,
                        border: 'none',
                        background: '#16a34a',
                        color: '#fff',
                        fontWeight: 700,
                        fontSize: 12,
                        cursor: 'pointer'
                      }}
                    >
                      WhatsApp
                    </button>
                  </div>
                </div>
              )}

              {tab === 'reports' && (
                <div className="space-y-2.5">
                  <div
                    id="md-galla-pdf-sheet"
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      border: '1px solid #cbd5e1',
                      background: '#ffffff',
                      color: '#0f172a'
                    }}
                  >
                    <h4 style={{ margin: '0 0 8px' }}>
                      {shopName} — {t('गल्ला रिपोर्ट', 'Galla Report')}
                    </h4>
                    <div>{t('नकद बिक्री', 'Cash Sales')}: <b>₹{todayStats.cashSales}</b></div>
                    <div>{t('UPI बिक्री', 'UPI Sales')}: <b>₹{todayStats.upiSales}</b></div>
                    <div>{t('नया उधार', 'New Credit')}: <b>₹{todayStats.newUdhar}</b></div>
                    <div>{t('रिफंड', 'Refunds')}: <b>₹{todayStats.refundsOut}</b></div>
                    <div style={{ marginTop: 8, fontWeight: 800, color: accentColor }}>
                      {t('गल्ले में शुद्ध नकद', 'Net Cash in Drawer')}: ₹{todayStats.netCashInDrawer}
                    </div>
                  </div>

                  <button type="button" onClick={downloadGallaPdf} className="btn-3d btn-pri w-full py-2.5 text-xs">
                    {t('गल्ला रिपोर्ट PDF डाउनलोड करें', 'Download Galla PDF')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
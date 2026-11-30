import React, { useEffect, useMemo, useRef, useState } from 'react';

const LS_KEYS = {
  RETURNS: 'md_smart_returns_v2',
  HELD: 'md_smart_held_bills_v2',
  VARIANTS: 'md_smart_variants_v2',
  SUPPLIERS: 'md_smart_suppliers_v2',
  SETTLEMENTS: 'md_smart_khata_settlements_v2'
};

const RETURN_REASONS = [
  'Size / Pack Change',
  'Not Liked',
  'Damaged / Expired',
  'Other Reason'
];

const DEFAULT_PACK_PRESETS = ['100 g', '250 g', '1 kg', '5 kg'];

function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeStore(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function detectApiBase() {
  return (
    import.meta?.env?.VITE_API_BASE_URL ||
    import.meta?.env?.VITE_API_URL ||
    window.__MD_API_BASE__ ||
    ''
  ).replace(/\/+$/, '');
}

function detectShopId() {
  try {
    for (const k of Object.keys(localStorage)) {
      const val = localStorage.getItem(k);
      if (val && val.includes('shop')) {
        const parsed = JSON.parse(val);
        if (parsed?.shopId) return parsed.shopId;
        if (parsed?.shop?.id) return parsed.shop.id;
        if (parsed?.id && k.toLowerCase().includes('shop')) return parsed.id;
      }
    }
  } catch {}
  return '';
}

export default function MockupSmartDrawer({
  bills = [],
  items = [],
  customers = [],
  purchases = [],
  currentCart = [],
  shopUpiId = 'shop@upi',
  shopName = 'Meri Dukaan',
  onRestoreHeldCart,
  onAfterStockSync
}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('return');
  const [accentColor, setAccentColor] = useState('#ff6b00');
  const touchStartY = useRef(null);

  const apiBase = useMemo(() => detectApiBase(), []);
  const shopId = useMemo(() => detectShopId(), [open]);

  const [returnsList, setReturnsList] = useState(() => readStore(LS_KEYS.RETURNS, []));
  const [heldBills, setHeldBills] = useState(() => readStore(LS_KEYS.HELD, []));
  const [variantsMap, setVariantsMap] = useState(() => readStore(LS_KEYS.VARIANTS, {}));
  const [suppliersList, setSuppliersList] = useState(() => readStore(LS_KEYS.SUPPLIERS, []));
  const [settlements, setSettlements] = useState(() => readStore(LS_KEYS.SETTLEMENTS, []));

  useEffect(() => writeStore(LS_KEYS.RETURNS, returnsList), [returnsList]);
  useEffect(() => writeStore(LS_KEYS.HELD, heldBills), [heldBills]);
  useEffect(() => writeStore(LS_KEYS.VARIANTS, variantsMap), [variantsMap]);
  useEffect(() => writeStore(LS_KEYS.SUPPLIERS, suppliersList), [suppliersList]);
  useEffect(() => writeStore(LS_KEYS.SETTLEMENTS, settlements), [settlements]);

  useEffect(() => {
    const syncThemeColor = () => {
      try {
        const rootEl = document.getElementById('app-shell') || document.documentElement;
        const val = getComputedStyle(rootEl).getPropertyValue('--pri').trim();
        if (val) setAccentColor(val);
      } catch {}
    };
    syncThemeColor();
    const obs = new MutationObserver(syncThemeColor);
    obs.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['style', 'class'] });
    return () => obs.disconnect();
  }, [open]);

  useEffect(() => {
    if (!open || !apiBase || !shopId) return;
    fetch(`${apiBase}/api/returns?shopId=${encodeURIComponent(shopId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.ok && Array.isArray(data.returns) && data.returns.length > 0) {
          setReturnsList(
            data.returns.map((row) => ({
              id: row.slip_no,
              origBillNo: row.original_bill_no || row.original_bill_id,
              reason: row.reason,
              returnedLines: row.returned_items || [],
              exchangeLines: row.exchange_items || [],
              retCredit: Number(row.return_credit || 0),
              exTotal: Number(row.exchange_total || 0),
              netDiff: Number(row.net_diff || 0),
              createdAt: new Date(row.created_at).getTime()
            }))
          );
        }
      })
      .catch(() => {});
  }, [open, apiBase, shopId]);

  const [billSearch, setBillSearch] = useState('');
  const [selectedBillId, setSelectedBillId] = useState('');
  const [retQtys, setRetQtys] = useState({});
  const [retReason, setRetReason] = useState(RETURN_REASONS[0]);
  const [exchangeLines, setExchangeLines] = useState([]);
  const [exPickId, setExPickId] = useState('');
  const [retSaving, setRetSaving] = useState(false);

  const matchedBills = useMemo(() => {
    const q = billSearch.trim().toLowerCase();
    if (!q) return bills.slice(0, 15);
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
          itemId: line.itemId || line.id,
          variantId: line.variantId || null,
          name: line.name || line.title || 'Item',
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
      if (apiBase && shopId) {
        const res = await fetch(`${apiBase}/api/returns`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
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
        if (data?.ok && data.slip?.slip_no) {
          slip.id = data.slip.slip_no;
        }
      }
    } catch {}

    setReturnsList((prev) => [slip, ...prev]);
    setRetQtys({});
    setExchangeLines([]);
    setRetSaving(false);
    if (typeof onAfterStockSync === 'function') onAfterStockSync(slip);
  }

  const [varItemId, setVarItemId] = useState('');
  const activeVarItem = useMemo(
    () => items.find((i) => String(i.id) === String(varItemId)) || items[0] || null,
    [items, varItemId]
  );

  const currentVariants = useMemo(() => {
    if (!activeVarItem) return [];
    return (
      variantsMap[activeVarItem.id] ||
      activeVarItem.variants ||
      DEFAULT_PACK_PRESETS.map((label, idx) => ({
        id: `${activeVarItem.id}-v${idx}`,
        label,
        price: Number(activeVarItem.price || 0),
        cost: Number(activeVarItem.cost || 0),
        stock: idx === 2 ? Number(activeVarItem.stock || 0) : 0,
        barcode: ''
      }))
    );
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

  async function saveVariantsToBackend() {
    if (!activeVarItem || !apiBase) return;
    try {
      await fetch(`${apiBase}/api/items/${encodeURIComponent(activeVarItem.id)}/variants`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shopId, variants: currentVariants })
      });
    } catch {}
  }

  const [holdLabel, setHoldLabel] = useState('');
  function parkCartNow() {
    if (!currentCart.length) return;
    const entry = {
      id: 'HOLD-' + Date.now().toString(36).toUpperCase(),
      label: holdLabel.trim() || `Customer #${heldBills.length + 1}`,
      lines: currentCart,
      total: currentCart.reduce((s, l) => s + Number(l.price || 0) * Number(l.qty || 1), 0),
      createdAt: Date.now()
    };
    setHeldBills((prev) => [entry, ...prev]);
    setHoldLabel('');
  }

  const [billAmt, setBillAmt] = useState('');
  const [cashTendered, setCashTendered] = useState('');
  const changeBack = Math.max(0, Number(cashTendered || 0) - Number(billAmt || 0));

  const [supForm, setSupForm] = useState({
    agencyName: '',
    contactPerson: '',
    contactPhone: '',
    amount: '',
    note: ''
  });
  const [selectedSupplierRow, setSelectedSupplierRow] = useState(null);

  function saveSupplierEntry(e) {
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
    setSupForm({ agencyName: '', contactPerson: '', contactPhone: '', amount: '', note: '' });
  }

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
      return targetKey && bKey === targetKey && bDue > 0;
    });
  }, [bills, activeKhataCustomer]);

  const selectedDueTotal = useMemo(() => {
    const picked = customerDueBills.filter((b) => checkedBillIds[b.id || b.no]);
    if (picked.length > 0) {
      return picked.reduce((s, b) => s + Number(b.due ?? Math.max(0, (b.total || 0) - (b.paid || 0))), 0);
    }
    return Number(customSettleAmt || activeKhataCustomer?.due || activeKhataCustomer?.udhar || 0);
  }, [customerDueBills, checkedBillIds, customSettleAmt, activeKhataCustomer]);

  const upiDeepLink = useMemo(() => {
    const amt = Math.max(0, Number(selectedDueTotal || 0)).toFixed(2);
    return `upi://pay?pa=${encodeURIComponent(shopUpiId)}&pn=${encodeURIComponent(shopName)}&am=${amt}&cu=INR`;
  }, [shopUpiId, shopName, selectedDueTotal]);

  const qrImageUrl = useMemo(
    () => `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(upiDeepLink)}`,
    [upiDeepLink]
  );

  async function recordKhataSettlement() {
    if (!activeKhataCustomer || selectedDueTotal <= 0) return;
    const settledIds = Object.keys(checkedBillIds).filter((id) => checkedBillIds[id]);
    const rec = {
      id: 'SET-' + Date.now().toString(36).toUpperCase(),
      customerId: activeKhataCustomer.id || activeKhataCustomer.key,
      customerName: activeKhataCustomer.name,
      settledBillIds: settledIds,
      paymentMode: settleMode,
      amountPaid: selectedDueTotal,
      createdAt: Date.now()
    };
    try {
      if (apiBase && shopId) {
        await fetch(`${apiBase}/api/khata/settle`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            shopId,
            customerId: rec.customerId,
            customerName: rec.customerName,
            settledBillIds: settledIds,
            paymentMode: settleMode,
            amountPaid: selectedDueTotal
          })
        });
      }
    } catch {}
    setSettlements((prev) => [rec, ...prev]);
    setCheckedBillIds({});
    setCustomSettleAmt('');
  }

  function openWhatsAppReminder() {
    if (!activeKhataCustomer) return;
    const phone = String(activeKhataCustomer.phone || '').replace(/\D/g, '');
    const msg = `Hello ${activeKhataCustomer.name}, pending balance at ${shopName} is Rs.${selectedDueTotal}. Pay via UPI: ${upiDeepLink}`;
    const target = phone.length === 10 ? `91${phone}` : phone;
    window.open(`https://wa.me/${target}?text=${encodeURIComponent(msg)}`, '_blank');
  }

  const todayStats = useMemo(() => {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const t0 = startOfDay.getTime();

    const todayBills = bills.filter((b) => Number(b.date || b.createdAt || t0) >= t0);
    const todayReturns = returnsList.filter((r) => Number(r.createdAt || t0) >= t0);
    const todaySettles = settlements.filter((s) => Number(s.createdAt || t0) >= t0);

    const cashSales = todayBills
      .filter((b) => String(b.mode || 'CASH').toUpperCase().includes('CASH') || String(b.mode || '').includes('नकद'))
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
      .filter((x) => x.paymentMode === 'CASH')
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
        POS Tools
      </button>

      {open && (
        <div
          onClick={() => setOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(15,23,42,0.52)',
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
              maxWidth: 640,
              maxHeight: '88vh',
              background: '#ffffff',
              color: '#0f172a',
              borderTopLeftRadius: 22,
              borderTopRightRadius: 22,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              boxShadow: '0 -10px 30px rgba(0,0,0,0.22)'
            }}
          >
            <div style={{ padding: '10px 16px 8px', borderBottom: '1px solid #e2e8f0' }}>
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
                <strong style={{ fontSize: 15 }}>Smart POS & Khata Tools</strong>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close"
                  style={{
                    border: 'none',
                    background: '#f1f5f9',
                    color: '#0f172a',
                    borderRadius: 999,
                    width: 28,
                    height: 28,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  X
                </button>
              </div>

              <div style={{ display: 'flex', gap: 6, overflowX: 'auto', padding: '8px 0 2px' }}>
                {[
                  ['return', 'Return / Exchange'],
                  ['variants', 'Pack Variants'],
                  ['hold', `Hold (${heldBills.length})`],
                  ['change', 'Change Calc'],
                  ['supplier', 'Supplier Call'],
                  ['khata', 'Khata QR'],
                  ['reports', 'Galla PDF']
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setTab(key)}
                    style={{
                      whiteSpace: 'nowrap',
                      padding: '6px 11px',
                      borderRadius: 999,
                      border: tab === key ? `1px solid ${accentColor}` : '1px solid #cbd5e1',
                      background: tab === key ? accentColor : '#f8fafc',
                      color: tab === key ? '#ffffff' : '#334155',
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
                <div>
                  <input
                    value={billSearch}
                    onChange={(e) => setBillSearch(e.target.value)}
                    placeholder="Search Bill No..."
                    style={{ width: '100%', padding: 9, borderRadius: 10, border: '1px solid #cbd5e1', marginBottom: 8 }}
                  />
                  {matchedBills.length > 0 && (
                    <select
                      value={selectedBillId}
                      onChange={(e) => {
                        setSelectedBillId(e.target.value);
                        setRetQtys({});
                      }}
                      style={{ width: '100%', padding: 9, borderRadius: 10, border: '1px solid #cbd5e1', marginBottom: 10 }}
                    >
                      {matchedBills.map((b, i) => {
                        const id = b.id || b.no || b.billNo || i;
                        return (
                          <option key={id} value={id}>
                            #{b.no || b.billNo || id} - Rs.{b.total || 0}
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
                          border: '1px solid #e2e8f0',
                          borderRadius: 10,
                          marginBottom: 6
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600 }}>{line.name || 'Item'}</div>
                          <div style={{ color: '#64748b', fontSize: 12 }}>
                            Sold: {maxQ} x Rs.{line.price || 0}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <button
                            type="button"
                            onClick={() => setRetQtys((p) => ({ ...p, [idx]: Math.max(0, curQ - 1) }))}
                            style={{ width: 28, height: 28, borderRadius: 8 }}
                          >
                            -
                          </button>
                          <strong>{curQ}</strong>
                          <button
                            type="button"
                            onClick={() => setRetQtys((p) => ({ ...p, [idx]: Math.min(maxQ, curQ + 1) }))}
                            style={{ width: 28, height: 28, borderRadius: 8 }}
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
                    style={{ width: '100%', padding: 9, borderRadius: 10, border: '1px solid #cbd5e1', margin: '8px 0 10px' }}
                  >
                    {RETURN_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>

                  <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                    <select
                      value={exPickId}
                      onChange={(e) => setExPickId(e.target.value)}
                      style={{ flex: 1, padding: 8, borderRadius: 10, border: '1px solid #cbd5e1' }}
                    >
                      <option value="">-- Optional Exchange Item --</option>
                      {items.map((it) => (
                        <option key={it.id} value={it.id}>
                          {it.name} (Rs.{it.price || 0})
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
                          { itemId: found.id, name: found.name, price: Number(found.price || 0), qty: 1 }
                        ]);
                      }}
                      style={{
                        padding: '8px 12px',
                        borderRadius: 10,
                        background: accentColor,
                        color: '#fff',
                        border: 'none',
                        fontWeight: 600
                      }}
                    >
                      + Add
                    </button>
                  </div>

                  {exchangeLines.map((ex, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        padding: '6px 10px',
                        background: '#f8fafc',
                        borderRadius: 8,
                        marginBottom: 4
                      }}
                    >
                      <span>Exchange: {ex.name} x {ex.qty}</span>
                      <strong>Rs.{ex.price * ex.qty}</strong>
                    </div>
                  ))}

                  <div style={{ marginTop: 10, padding: 12, borderRadius: 12, background: '#f8fafc', border: '1px solid #cbd5e1' }}>
                    <div>Return Credit: Rs.{returnSummary.retCredit}</div>
                    <div>Exchange Total: Rs.{returnSummary.exTotal}</div>
                    <div style={{ fontWeight: 700, fontSize: 14, marginTop: 4, color: accentColor }}>
                      {returnSummary.netDiff < 0
                        ? `Refund to Customer: Rs.${Math.abs(returnSummary.netDiff)}`
                        : returnSummary.netDiff > 0
                        ? `Collect Extra: Rs.${returnSummary.netDiff}`
                        : 'Settled (Rs.0)'}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={retSaving || returnSummary.pickedReturn.length === 0}
                    onClick={handleCreateReturnSlip}
                    style={{
                      width: '100%',
                      marginTop: 10,
                      padding: 11,
                      borderRadius: 12,
                      border: 'none',
                      background: accentColor,
                      color: '#fff',
                      fontWeight: 700
                    }}
                  >
                    {retSaving ? 'Saving...' : 'Issue Credit Note (RET)'}
                  </button>
                </div>
              )}

              {tab === 'variants' && (
                <div>
                  <select
                    value={varItemId}
                    onChange={(e) => setVarItemId(e.target.value)}
                    style={{ width: '100%', padding: 9, borderRadius: 10, border: '1px solid #cbd5e1', marginBottom: 10 }}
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
                        gap: 6,
                        marginBottom: 8
                      }}
                    >
                      <input
                        value={v.label}
                        onChange={(e) => updateVariantField(idx, 'label', e.target.value)}
                        placeholder="Pack (1 kg)"
                        style={{ padding: 7, borderRadius: 8, border: '1px solid #cbd5e1' }}
                      />
                      <input
                        type="number"
                        value={v.price}
                        onChange={(e) => updateVariantField(idx, 'price', e.target.value)}
                        placeholder="Price"
                        style={{ padding: 7, borderRadius: 8, border: '1px solid #cbd5e1' }}
                      />
                      <input
                        type="number"
                        value={v.stock}
                        onChange={(e) => updateVariantField(idx, 'stock', e.target.value)}
                        placeholder="Stock"
                        style={{ padding: 7, borderRadius: 8, border: '1px solid #cbd5e1' }}
                      />
                      <input
                        value={v.barcode || ''}
                        onChange={(e) => updateVariantField(idx, 'barcode', e.target.value)}
                        placeholder="Barcode"
                        style={{ padding: 7, borderRadius: 8, border: '1px solid #cbd5e1' }}
                      />
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={saveVariantsToBackend}
                    style={{
                      width: '100%',
                      padding: 10,
                      borderRadius: 10,
                      border: 'none',
                      background: accentColor,
                      color: '#fff',
                      fontWeight: 700
                    }}
                  >
                    Save Pack Variants
                  </button>
                </div>
              )}

              {tab === 'hold' && (
                <div>
                  <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
                    <input
                      value={holdLabel}
                      onChange={(e) => setHoldLabel(e.target.value)}
                      placeholder="Customer / Hold label..."
                      style={{ flex: 1, padding: 9, borderRadius: 10, border: '1px solid #cbd5e1' }}
                    />
                    <button
                      type="button"
                      onClick={parkCartNow}
                      style={{
                        padding: '9px 14px',
                        borderRadius: 10,
                        border: 'none',
                        background: accentColor,
                        color: '#fff',
                        fontWeight: 700
                      }}
                    >
                      Hold Cart
                    </button>
                  </div>

                  {heldBills.map((hb) => (
                    <div
                      key={hb.id}
                      style={{
                        padding: 10,
                        border: '1px solid #e2e8f0',
                        borderRadius: 10,
                        marginBottom: 8,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <div><strong>{hb.label}</strong> ({hb.lines.length} items) - Rs.{hb.total}</div>
                      <button
                        type="button"
                        onClick={() => {
                          if (typeof onRestoreHeldCart === 'function') onRestoreHeldCart(hb.lines);
                          setHeldBills((p) => p.filter((x) => x.id !== hb.id));
                          setOpen(false);
                        }}
                        style={{ padding: '6px 10px', borderRadius: 8, background: accentColor, color: '#fff', border: 'none' }}
                      >
                        Resume
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'change' && (
                <div>
                  <input
                    type="number"
                    value={billAmt}
                    onChange={(e) => setBillAmt(e.target.value)}
                    placeholder="Bill Amount (Rs.)"
                    style={{ width: '100%', padding: 9, borderRadius: 10, border: '1px solid #cbd5e1', marginBottom: 8 }}
                  />
                  <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
                    {[100, 200, 500, 2000].map((note) => (
                      <button
                        key={note}
                        type="button"
                        onClick={() => setCashTendered(String(note))}
                        style={{ flex: 1, padding: 8, borderRadius: 8, border: '1px solid #cbd5e1', background: '#f8fafc', fontWeight: 700 }}
                      >
                        Rs.{note}
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    value={cashTendered}
                    onChange={(e) => setCashTendered(e.target.value)}
                    placeholder="Cash Received (Rs.)"
                    style={{ width: '100%', padding: 9, borderRadius: 10, border: '1px solid #cbd5e1', marginBottom: 12 }}
                  />
                  <div style={{ padding: 14, borderRadius: 12, background: '#f8fafc', border: '1px solid #cbd5e1', fontSize: 16, fontWeight: 800 }}>
                    Change to Return: Rs.{changeBack}
                  </div>
                </div>
              )}

              {tab === 'supplier' && (
                <div>
                  <form onSubmit={saveSupplierEntry} style={{ display: 'grid', gap: 8 }}>
                    <input
                      required
                      value={supForm.agencyName}
                      onChange={(e) => setSupForm({ ...supForm, agencyName: e.target.value })}
                      placeholder="Agency / Supplier Name *"
                      style={{ padding: 9, borderRadius: 10, border: '1px solid #cbd5e1' }}
                    />
                    <input
                      value={supForm.contactPerson}
                      onChange={(e) => setSupForm({ ...supForm, contactPerson: e.target.value })}
                      placeholder="Contact Person"
                      style={{ padding: 9, borderRadius: 10, border: '1px solid #cbd5e1' }}
                    />
                    <input
                      value={supForm.contactPhone}
                      onChange={(e) => setSupForm({ ...supForm, contactPhone: e.target.value })}
                      placeholder="Contact Phone"
                      style={{ padding: 9, borderRadius: 10, border: '1px solid #cbd5e1' }}
                    />
                    <button type="submit" style={{ padding: 10, borderRadius: 10, border: 'none', background: accentColor, color: '#fff', fontWeight: 700 }}>
                      Save Supplier
                    </button>
                  </form>

                  <div style={{ marginTop: 12 }}>
                    {[...suppliersList, ...purchases].map((row, idx) => {
                      const agency = row.agencyName || row.sup || 'Supplier';
                      const person = row.contactPerson || row.contactName || '';
                      const phone = row.contactPhone || '';
                      return (
                        <div
                          key={row.id || idx}
                          onClick={() => setSelectedSupplierRow({ agency, person, phone })}
                          style={{ padding: 10, border: '1px solid #e2e8f0', borderRadius: 10, marginBottom: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                        >
                          <div><strong>{agency}</strong> {person ? `(${person})` : ''}</div>
                          {phone && (
                            <a href={`tel:${phone}`} style={{ padding: '6px 10px', borderRadius: 999, background: accentColor, color: '#fff', textDecoration: 'none', fontWeight: 700, fontSize: 12 }}>
                              Call
                            </a>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {tab === 'khata' && (
                <div>
                  <select
                    value={khataCustId}
                    onChange={(e) => {
                      setKhataCustId(e.target.value);
                      setCheckedBillIds({});
                    }}
                    style={{ width: '100%', padding: 9, borderRadius: 10, border: '1px solid #cbd5e1', marginBottom: 10 }}
                  >
                    {customers.map((c) => (
                      <option key={c.id || c.key} value={c.id || c.key}>
                        {c.name} (Due: Rs.{c.due || 0})
                      </option>
                    ))}
                  </select>

                  <input
                    type="number"
                    value={customSettleAmt}
                    onChange={(e) => setCustomSettleAmt(e.target.value)}
                    placeholder="Settlement Amount (Rs.)..."
                    style={{ width: '100%', padding: 9, borderRadius: 10, border: '1px solid #cbd5e1', marginBottom: 10 }}
                  />

                  <div style={{ textAlign: 'center', margin: '10px 0' }}>
                    <img src={qrImageUrl} alt="Dynamic UPI QR" style={{ width: 140, height: 140, borderRadius: 10, border: '1px solid #cbd5e1' }} />
                    <div style={{ fontWeight: 700, marginTop: 4 }}>UPI QR: Rs.{selectedDueTotal}</div>
                  </div>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <select value={settleMode} onChange={(e) => setSettleMode(e.target.value)} style={{ padding: 9, borderRadius: 10, border: '1px solid #cbd5e1' }}>
                      <option value="UPI">UPI</option>
                      <option value="CASH">Cash</option>
                    </select>
                    <button type="button" onClick={recordKhataSettlement} style={{ flex: 1, padding: 10, borderRadius: 10, border: 'none', background: accentColor, color: '#fff', fontWeight: 700 }}>
                      Settle Rs.{selectedDueTotal}
                    </button>
                    <button type="button" onClick={openWhatsAppReminder} style={{ padding: '10px 12px', borderRadius: 10, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 700 }}>
                      WhatsApp
                    </button>
                  </div>
                </div>
              )}

              {tab === 'reports' && (
                <div>
                  <div id="md-galla-pdf-sheet" style={{ padding: 14, borderRadius: 12, border: '1px solid #cbd5e1', background: '#fff' }}>
                    <h4 style={{ margin: '0 0 8px' }}>{shopName} - Galla Report</h4>
                    <div>Cash: <b>Rs.{todayStats.cashSales}</b></div>
                    <div>UPI: <b>Rs.{todayStats.upiSales}</b></div>
                    <div>New Credit: <b>Rs.{todayStats.newUdhar}</b></div>
                    <div>Refunds: <b>Rs.{todayStats.refundsOut}</b></div>
                    <div style={{ marginTop: 8, fontWeight: 800, color: accentColor }}>
                      Net Cash in Drawer: Rs.{todayStats.netCashInDrawer}
                    </div>
                  </div>
                  <button type="button" onClick={downloadGallaPdf} style={{ width: '100%', marginTop: 10, padding: 11, borderRadius: 12, border: 'none', background: accentColor, color: '#fff', fontWeight: 700 }}>
                    Download PDF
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
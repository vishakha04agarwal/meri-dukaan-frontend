import { pullStateFromBackend, pushStateToBackend, postEventToBackend } from "./lib/backendSync.js";

export const POS_STORAGE_KEY = "meridukaan_pos_full_v1";

export const POS_PERMS = [
  ["sell", "बिल बनाना / Billing"],
  ["viewStock", "स्टॉक देखना / View Stock"],
  ["editStock", "स्टॉक जोड़ना व बदलना / Edit Stock"],
  ["buy", "खरीद दर्ज करना / Purchase"],
  ["viewKhata", "उधारी देखना / View Khata"],
  ["addUdhar", "उधारी पर बिल / Add Udhar"],
  ["collect", "उधारी वसूली / Collect Dues"],
  ["sendKhata", "QR व WhatsApp भेजना / Share"],
  ["disc", "डिस्काउंट देना / Discount"],
  ["report", "रिपोर्ट व गल्ला / Reports"],
];

export const DEFAULT_STAFF_PERMS = {
  sell: true,
  viewStock: true,
  editStock: false,
  buy: false,
  viewKhata: true,
  addUdhar: true,
  collect: false,
  sendKhata: true,
  disc: true,
  report: false,
};

export function createInitialPosState() {
  return {
    staff: [{ id: "st_demo_1", name: "रवि (सेल्समैन)", phone: "9900011122", perm: { ...DEFAULT_STAFF_PERMS }, maxDisc: 5 }],
    items: [],
    bills: [],
    returns: [],
    held: [],
    buys: [],
    pays: [],
    set: {
      shop: "मेरी दुकान",
      phone: "9876501234",
      upi: "meridukaan@okaxis",
      pal: "केसरी",
      lang: "hi",
      sound: true,
      dark: false,
      me: "owner",
      pin: "",
    },
    seq: 1,
    retSeq: 1,
  };
}

export function loadPosState() {
  const base = createInitialPosState();
  try {
    const raw = localStorage.getItem(POS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...base,
        ...parsed,
        set: { ...base.set, ...(parsed.set || {}) },
      };
    }
  } catch {}
  return base;
}

export function savePosState(state) {
  try {
    localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(state));
  } catch {}
  pushStateToBackend(state).catch(() => {});
}

export async function syncPosStateWithCloud(currentState, onUpdated) {
  const remote = await pullStateFromBackend(currentState);
  if (remote) {
    try {
      localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(remote));
    } catch {}
    if (typeof onUpdated === "function") onUpdated(remote);
    return remote;
  }
  await pushStateToBackend(currentState);
  return currentState;
}

// Return & Exchange processor: keeps original bill untouched, generates RET slip, updates stock & khata if needed
export function processReturnAndExchange(state, {
  sourceBill,
  retQtys = {},
  reason = "अन्य कारण",
  exchangeLines = [],
  settleMode = "नकद",
}) {
  if (!sourceBill) return { ok: false, error: "मूल बिल नहीं मिला" };

  const returnedLines = [];
  let retCredit = 0;

  const nextItems = (state.items || []).map((it) => ({
    ...it,
    variants: Array.isArray(it.variants) ? it.variants.map((v) => ({ ...v })) : [],
  }));

  const addStockBack = (line, qty) => {
    if (!line.id || qty <= 0) return;
    const it = nextItems.find((x) => x.id === line.id);
    if (!it) return;
    if (line.varId && it.variants.length) {
      const vr = it.variants.find((v) => v.id === line.varId);
      if (vr) vr.stock = (+vr.stock || 0) + qty;
    } else {
      it.stock = (+it.stock || 0) + qty;
    }
  };

  const deductStock = (line, qty) => {
    if (!line.id || qty <= 0) return;
    const it = nextItems.find((x) => x.id === line.id);
    if (!it) return;
    if (line.varId && it.variants.length) {
      const vr = it.variants.find((v) => v.id === line.varId);
      if (vr) vr.stock = Math.max(0, (+vr.stock || 0) - qty);
    } else {
      it.stock = Math.max(0, (+it.stock || 0) - qty);
    }
  };

  (sourceBill.lines || []).forEach((l, idx) => {
    const qRet = Math.min(Math.max(0, +retQtys[idx] || 0), +l.qty || 0);
    if (qRet > 0) {
      returnedLines.push({ ...l, qty: qRet, lineTotal: qRet * (+l.price || 0) });
      retCredit += qRet * (+l.price || 0);
      addStockBack(l, qRet);
    }
  });

  const cleanExLines = (exchangeLines || []).filter((ex) => (+ex.qty || 0) > 0);
  const exTotal = cleanExLines.reduce((sum, ex) => sum + (+ex.qty || 0) * (+ex.price || 0), 0);
  cleanExLines.forEach((ex) => deductStock(ex, +ex.qty || 0));

  if (!returnedLines.length && !cleanExLines.length) {
    return { ok: false, error: "कम से कम 1 आइटम की वापसी या एक्सचेंज चुनें" };
  }

  const netDiff = exTotal - retCredit; // < 0 means refund to customer, > 0 means extra payment from customer
  const retSeq = +(state.retSeq || 1);
  const slipNo = `RET-${retSeq}`;

  const slip = {
    id: `ret_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    no: slipNo,
    origBillNo: sourceBill.no,
    date: Date.now(),
    name: sourceBill.name || "",
    phone: sourceBill.phone || "",
    reason,
    settleMode,
    returnedLines,
    exchangeLines: cleanExLines,
    retCredit,
    exTotal,
    netDiff,
  };

  // If original bill had udhar and customer has refund/credit, record credit adjustment in pays
  const nextPays = [...(state.pays || [])];
  const origDue = Math.max(0, (+sourceBill.total || 0) - (+sourceBill.paid || 0));
  if (netDiff < 0 && origDue > 0 && (sourceBill.phone || sourceBill.name)) {
    const adj = Math.min(origDue, Math.abs(netDiff));
    nextPays.unshift({
      id: `pay_ret_${Date.now().toString(36)}`,
      key: sourceBill.phone || sourceBill.name,
      amount: adj,
      date: Date.now(),
      note: `Return credit (${slipNo})`,
    });
  }

  const nextState = {
    ...state,
    items: nextItems,
    returns: [slip, ...(state.returns || [])],
    pays: nextPays,
    retSeq: retSeq + 1,
  };

  postEventToBackend("/api/returns", { slip, state: nextState }).catch(() => {});
  return { ok: true, slip, nextState };
}

// Purchase processor supporting base item or specific variant
export function recordPurchaseEntry(state, {
  itemId,
  varId = "",
  qty,
  cost = 0,
  sup = "",
  contactName = "",
  contactPhone = "",
}) {
  const numQty = +qty;
  const numCost = +cost || 0;
  if (!itemId || !(numQty > 0)) {
    return { ok: false, error: "सही आइटम और मात्रा डालें" };
  }

  let matchedName = "";
  let matchedVarLabel = "";

  const nextItems = (state.items || []).map((it) => {
    if (it.id !== itemId) return it;
    matchedName = it.name;
    const vars = Array.isArray(it.variants) ? it.variants.map((v) => ({ ...v })) : [];
    if (vars.length > 0) {
      const targetVar = vars.find((v) => v.id === varId) || vars[0];
      targetVar.stock = (+targetVar.stock || 0) + numQty;
      if (numCost > 0) targetVar.cost = numCost;
      matchedVarLabel = targetVar.label || "";
      return { ...it, variants: vars };
    }
    return {
      ...it,
      stock: (+it.stock || 0) + numQty,
      cost: numCost > 0 ? numCost : it.cost,
    };
  });

  if (!matchedName) {
    return { ok: false, error: "आइटम नहीं मिला" };
  }

  const entry = {
    id: `buy_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    item: itemId,
    varId: varId || null,
    name: matchedName,
    varLabel: matchedVarLabel,
    qty: numQty,
    cost: numCost,
    sup: (sup || "").trim(),
    contactName: (contactName || "").trim(),
    contactPhone: (contactPhone || "").trim(),
    date: Date.now(),
  };

  const nextState = {
    ...state,
    items: nextItems,
    buys: [entry, ...(state.buys || [])],
  };

  postEventToBackend("/api/purchases", { purchase: entry, state: nextState }).catch(() => {});
  return { ok: true, entry, nextState };
}
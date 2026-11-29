const fs = require('fs');
const path = require('path');

const appPath = path.join(process.cwd(), 'src', 'App.jsx');
let app = fs.readFileSync(appPath, 'utf8');

// 1. Replace JSON export button in Report tab with PDF export button
app = app.replace(
  /<button type="button" onClick=\{handleExportFilteredJson\} className="btn-3d !py-1 !px-2\.5 text-xs">JSON<\/button>/g,
  `<button type="button" onClick={handleDownloadReportPdf} className="btn-3d !py-1 !px-2.5 text-xs" style={{ color: 'var(--pri)', borderColor: 'var(--pri)' }}>PDF</button>`
);

// 2. Fix template literal inside selectedBillDetail if present
app = app.replace(
  /अभी ₹\{fmt\(Math\.max\(0, \(\+selectedBillDetail\.total \|\| 0\) - \(\+selectedBillDetail\.paid \|\| 0\)\)\)\)} उधार बाकी है।/g,
  'अभी ₹${fmt(Math.max(0, (+selectedBillDetail.total || 0) - (+selectedBillDetail.paid || 0)))} उधार बाकी है।'
);

// 3. Upgrade activeBillModal with full details + PDF button + formatted WhatsApp link
const billModalStart = '{activeBillModal && (() => {';
const billModalAnchorEnd = '      {activeReturnModal && (';
const sIdx = app.indexOf(billModalStart);
const eIdx = app.indexOf(billModalAnchorEnd);

const newBillModalJsx = `{activeBillModal && (() => {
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
          ? \`https://wa.me/91\${waPhone}?text=\${encodeURIComponent(waText)}\`
          : \`https://wa.me/?text=\${encodeURIComponent(waText)}\`;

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
                    ग्राहक: {activeBillModal.name || 'ग्राहक'}{activeBillModal.phone ? \` (\${activeBillModal.phone})\` : ''}
                  </div>
                )}
                <hr />
                {(activeBillModal.lines || []).map((l, i) => (
                  <div key={i} className="kv-row text-xs">
                    <div>
                      <div className="font-bold">{l.name} {l.varLabel && \`(\${l.varLabel})\`}</div>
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
      })()}

`;

if (sIdx !== -1 && eIdx !== -1 && eIdx > sIdx) {
  app = app.slice(0, sIdx) + newBillModalJsx + app.slice(eIdx);
}

fs.writeFileSync(appPath, app, 'utf8');
console.log('Successfully updated src/App.jsx');
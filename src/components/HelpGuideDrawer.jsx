import React, { useEffect, useState } from 'react';

const GUIDE_PAGES = [
  {
    id: 'overview',
    titleHi: 'शुरुआत व लॉगिन',
    titleEn: 'Getting Started',
    summaryHi: 'दुकान के अकाउंट में लॉगिन करने, डेटा सिंक करने और मुख्य नेविगेशन समझने की गाइड।',
    summaryEn: 'How to sign in to your shop account, sync data with the server, and navigate tabs.',
    stepsHi: [
      '10 अंकों का मोबाइल नंबर और पासवर्ड डालकर लॉगिन करें (या स्टाफ इनवाइट कोड से स्टाफ अकाउंट एक्टिव करें)।',
      'हेडर में Sync बटन दबाकर सर्वर से लेटेस्ट आइटम, बिल और उधारी डेटा सिंक करें।',
      'नीचे दिए गए 5 मुख्य टैब्स (बिल, स्टॉक, उधारी, रिपोर्ट, सेटिंग) से सभी काम करें।'
    ],
    stepsEn: [
      'Sign in with your 10-digit mobile number and password (or activate a staff account using an invite code).',
      'Tap the Sync button in the top bar to fetch latest items, bills, and khata records.',
      'Use the 5 bottom tabs (Bill, Stock, Khata, Report, Settings) for daily shop operations.'
    ],
    tipHi: 'रोज़ाना काम शुरू करने से पहले एक बार Sync जरूर करें ताकि मल्टी-डिवाइस डेटा अपडेट रहे।',
    tipEn: 'Run Sync once before starting peak hours so data stays aligned across sessions.'
  },
  {
    id: 'billing',
    titleHi: 'बिल बनाना व कार्ट',
    titleEn: 'Billing & Cart',
    summaryHi: 'आइटम खोजने/स्कैन करने, मात्रा बदलने, पेमेंट मोड चुनने और बिल जनरेट करने का तरीका।',
    summaryEn: 'How to search or scan items, adjust quantities, choose payment mode, and create bills.',
    stepsHi: [
      'सर्च बॉक्स में आइटम का नाम या बारकोड लिखें या Scan बटन से बारकोड स्कैन करें।',
      'कार्ट में आइटम की मात्रा (- / +) बदलें; ज़रूरत हो तो ग्राहक का नाम और 10 अंकों का मोबाइल नंबर भरें।',
      'पूरा जमा, आंशिक जमा या उधार चुनें, नकद या UPI मोड सेलेक्ट करें और बिल बनाएं।'
    ],
    stepsEn: [
      'Type item name or barcode in search, or use Scan to read a barcode.',
      'Adjust item quantities (- / +) in cart and enter customer name & 10-digit phone when needed.',
      'Select Paid, Partial, or Credit, pick Cash or UPI mode, and tap Create Bill.'
    ],
    tipHi: 'उधारी बिल बनाते समय ग्राहक का नाम और सही 10-अंकों का मोबाइल नंबर ज़रूर दर्ज करें।',
    tipEn: 'Always enter customer name and a valid 10-digit phone number for credit bills.'
  },
  {
    id: 'returns',
    titleHi: 'रिटर्न व एक्सचेंज',
    titleEn: 'Return & Exchange',
    summaryHi: 'पुराने बिल से आइटम वापस लेने, एक्सचेंज जोड़ने और क्रेडिट नोट (RET) स्लिप बनाने की प्रक्रिया।',
    summaryEn: 'How to process returns from an existing bill, add exchange items, and issue credit notes.',
    stepsHi: [
      'POS Tools ड्रॉअर में Return / Exchange टैब खोलें और पुराना बिल नंबर खोजें।',
      'जिन आइटम की वापसी हो रही है उनकी मात्रा (+ / -) चुनें और वापसी का कारण सेलेक्ट करें।',
      'यदि ग्राहक कोई नया आइटम बदलकर ले रहा है तो उसे एक्सचेंज में जोड़ें और RET स्लिप जारी करें।'
    ],
    stepsEn: [
      'Open Return / Exchange inside POS Tools and locate the original bill number.',
      'Pick return quantities (+ / -) for eligible items and choose a return reason.',
      'Add any replacement item if exchanging, then issue the RET credit note slip.'
    ],
    tipHi: 'रिटर्न स्लिप बनते ही वापस लिए गए आइटम का स्टॉक अपने आप जुड़ जाता है।',
    tipEn: 'Returning items automatically restores stock for the returned quantities.'
  },
  {
    id: 'stock',
    titleHi: 'स्टॉक व पैक वेरिएंट',
    titleEn: 'Stock & Variants',
    summaryHi: 'नए आइटम जोड़ने, अलग-अलग पैक साइज (जैसे 100g, 250g, 1kg, 5kg) और सप्लायर एंट्री मैनेज करने की गाइड।',
    summaryEn: 'How to add items, configure pack variants, and log supplier purchases.',
    stepsHi: [
      'Stock टैब में आइटम का नाम, बारकोड, बिक्री दर और स्टॉक मात्रा डालकर सेव करें।',
      'अलग-अलग पैक साइज या दाम के लिए POS Tools -> Pack Variants से वेरिएंट रेट व स्टॉक सेट करें।',
      'सप्लायर या एजेंसी की खरीद व कॉल नंबर के लिए Supplier Call सेक्शन का उपयोग करें।'
    ],
    stepsEn: [
      'Enter item name, barcode, sale price, and stock quantity in the Stock tab and save.',
      'Configure pack sizes (such as 100 g, 250 g, 1 kg, 5 kg) with prices in Pack Variants.',
      'Save supplier/agency details and phone numbers in Supplier Call for quick calling.'
    ],
    tipHi: 'कम स्टॉक वाले आइटम पर नज़र रखें ताकि पीक टाइम में सामान खत्म न हो।',
    tipEn: 'Keep an eye on low-stock items so fast-moving products do not run out.'
  },
  {
    id: 'khata',
    titleHi: 'खाता, UPI QR व रिमाइंडर',
    titleEn: 'Khata, QR & Reminder',
    summaryHi: 'ग्राहक का बकाया देखने, पूरा या आंशिक भुगतान जमा करने, UPI QR दिखाने और WhatsApp रिमाइंडर भेजने का तरीका।',
    summaryEn: 'How to track dues, record full or partial payments, display UPI QR, and send WhatsApp reminders.',
    stepsHi: [
      'Khata टैब में ग्राहक के नाम या नंबर से उसका कुल बकाया (Due) देखें।',
      'भुगतान लेने के लिए जमा लें / Settle खोलें, पूरी या आधी/आंशिक राशि डालें और नकद या UPI चुनें।',
      'ग्राहक को बकाया याद दिलाने के लिए डायनामिक UPI QR दिखाएं या WhatsApp रिमाइंडर भेजें।'
    ],
    stepsEn: [
      'Search customers in the Khata tab to inspect pending due balances.',
      'Open Settle, enter full or partial payment amount, and select Cash or UPI.',
      'Show dynamic UPI QR or send a WhatsApp payment reminder with one tap.'
    ],
    tipHi: 'आंशिक भुगतान दर्ज करने पर बाकी बकाया राशि अपने आप अपडेट हो जाती है।',
    tipEn: 'Partial settlements automatically recalculate the remaining due balance.'
  },
  {
    id: 'reports',
    titleHi: 'रिपोर्ट, गल्ला व PDF',
    titleEn: 'Reports, Galla & PDF',
    summaryHi: 'दैनिक नकद आवक, UPI कलेक्शन, नया उधार, रिफंड, गल्ले की शुद्ध नकदी और PDF रिपोर्ट डाउनलोड करने की गाइड।',
    summaryEn: 'How to review cash in, UPI collections, new credit, refunds, net drawer cash, and export PDF.',
    stepsHi: [
      'Report टैब में आज की नकद जमा, UPI, नया उधार और गल्ले में शुद्ध नकद (Net Cash) देखें।',
      'बिल विवरण पर टैप करके किसी भी बिल की पूरी आइटम लिस्ट और भुगतान स्थिति जांचें।',
      'रिपोर्ट या बिल की कॉपी सेव करने के लिए PDF बटन दबाकर Save as PDF चुनें।'
    ],
    stepsEn: [
      'Check cash collected, UPI receipts, new credit, and net cash in drawer in the Report tab.',
      'Tap any bill row to view line items and settlement history.',
      'Tap PDF to open the print sheet and save as a PDF document.'
    ],
    tipHi: 'दिन के अंत में गल्ले की भौतिक नकदी का मिलान Net Cash से जरूर करें।',
    tipEn: 'Reconcile physical cash in your drawer against Net Cash at the end of the day.'
  },
  {
    id: 'prefs',
    titleHi: 'भाषा, डार्क मोड व बैकअप',
    titleEn: 'Language, Dark Mode & Backup',
    summaryHi: 'हिंदी/अंग्रेज़ी भाषा, डार्क/लाइट थीम, दुकान की UPI जानकारी और डेटा बैकअप/रिस्टोर की सेटिंग्स।',
    summaryEn: 'How to switch Hindi/English, toggle dark/light theme, update shop UPI details, and backup data.',
    stepsHi: [
      'Settings में दुकान का नाम, मोबाइल नंबर, UPI ID और QR कोड अपडेट करके सेव करें।',
      'अपनी पसंद के अनुसार हिन्दी (Hindi) या English तथा लाइट या डार्क मोड चुनें।',
      'डेटा सुरक्षित रखने के लिए नियमित रूप से Backup JSON डाउनलोड करें या ज़रूरत पड़ने पर Restore/Import करें।'
    ],
    stepsEn: [
      'Update shop name, mobile number, UPI ID, and QR code in Settings and save.',
      'Choose Hindi or English and switch between Light Mode and Dark Mode.',
      'Download JSON backups regularly or restore/import data whenever needed.'
    ],
    tipHi: 'भाषा या डार्क मोड बदलने के बाद पेज रीलोड करने पर भी आपकी पसंद सुरक्षित रहती है।',
    tipEn: 'Language and dark mode selections are saved and persist across reloads.'
  }
];

export default function HelpGuideDrawer({ open, onClose, lang = 'hi' }) {
  const isEn = lang === 'en';
  const [activePageId, setActivePageId] = useState('overview');
  const [accentColor, setAccentColor] = useState('#ff6b00');

  useEffect(() => {
    try {
      const el = document.getElementById('app-shell') || document.documentElement;
      const pri = getComputedStyle(el).getPropertyValue('--pri').trim();
      if (pri) setAccentColor(pri);
    } catch {}
  }, [open]);

  if (!open) return null;

  const currentPage = GUIDE_PAGES.find((p) => p.id === activePageId) || GUIDE_PAGES[0];
  const steps = isEn ? currentPage.stepsEn : currentPage.stepsHi;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1100,
        background: 'rgba(15, 23, 42, 0.56)',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 680,
          maxHeight: '88vh',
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
        <div style={{ padding: '12px 16px 10px', borderBottom: '1px solid rgba(148, 163, 184, 0.25)' }}>
          <div
            style={{
              width: 42,
              height: 4,
              borderRadius: 99,
              background: '#cbd5e1',
              margin: '0 auto 10px'
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16 }}>
                {isEn ? 'Application Help Guide' : 'एप्लिकेशन हेल्प गाइड'}
              </div>
              <div style={{ fontSize: 11, opacity: 0.75 }}>
                {isEn
                  ? 'Select a feature below to view step-by-step usage'
                  : 'हर फीचर को इस्तेमाल करने का तरीका देखने के लिए नीचे पेज चुनें'}
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Help Guide"
              className="btn-3d !py-1 !px-2.5 text-xs font-extrabold"
            >
              ✕
            </button>
          </div>

          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', padding: '10px 0 4px' }}>
            {GUIDE_PAGES.map((pg, idx) => {
              const selected = pg.id === currentPage.id;
              return (
                <button
                  key={pg.id}
                  type="button"
                  onClick={() => setActivePageId(pg.id)}
                  style={{
                    whiteSpace: 'nowrap',
                    padding: '6px 12px',
                    borderRadius: 999,
                    border: selected ? `1px solid ${accentColor}` : '1px solid rgba(148, 163, 184, 0.35)',
                    background: selected ? accentColor : 'transparent',
                    color: selected ? '#ffffff' : 'inherit',
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                >
                  {idx + 1}. {isEn ? pg.titleEn : pg.titleHi}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ padding: 16, overflowY: 'auto', flex: 1, fontSize: 13 }} className="space-y-3">
          <div className="card-3d space-y-2">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 800, fontSize: 15, color: accentColor }}>
                {isEn ? currentPage.titleEn : currentPage.titleHi}
              </span>
              <span style={{ fontSize: 11, opacity: 0.7 }}>
                {isEn ? 'Sub-Page' : 'फीचर गाइड'}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: 12, opacity: 0.85, lineHeight: 1.5 }}>
              {isEn ? currentPage.summaryEn : currentPage.summaryHi}
            </p>
          </div>

          <div className="card-3d space-y-2.5">
            <div style={{ fontWeight: 800, fontSize: 13 }}>
              {isEn ? 'Step-by-Step Instructions' : 'कैसे इस्तेमाल करें (स्टेप-बाय-स्टेप)'}
            </div>
            <div className="space-y-2">
              {steps.map((st, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '9px 11px',
                    borderRadius: 12,
                    border: '1px solid rgba(148, 163, 184, 0.22)',
                    lineHeight: 1.5,
                    fontSize: 12.5
                  }}
                >
                  {st}
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              padding: '11px 13px',
              borderRadius: 14,
              border: `1px solid ${accentColor}`,
              background: 'rgba(255, 107, 0, 0.08)',
              fontSize: 12,
              lineHeight: 1.5
            }}
          >
            <strong>{isEn ? 'Quick Tip: ' : 'जरूरी सुझाव: '}</strong>
            {isEn ? currentPage.tipEn : currentPage.tipHi}
          </div>
        </div>
      </div>
    </div>
  );
}
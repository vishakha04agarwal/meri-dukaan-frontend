import React, { useEffect, useState } from 'react';

const DETAILED_GUIDE_PAGES = [
  {
    id: 'overview',
    titleHi: 'शुरुआत, लॉगिन व सिंक',
    titleEn: 'Getting Started & Sync',
    badgeHi: 'पेज 1 / 7',
    badgeEn: 'Page 1 / 7',
    overviewHi:
      'यह पेज दुकान के अकाउंट में सुरक्षित लॉगिन करने, मालिक और स्टाफ की भूमिका समझने, सर्वर डेटा सिंक करने और मुख्य नेविगेशन का सही उपयोग करने की पूरी जानकारी देता है।',
    overviewEn:
      'This guide covers signing in to your shop account, understanding owner vs. staff access, syncing server data, and navigating the core app layout.',
    stepsHi: [
      'लॉगिन स्क्रीन पर अपना 10 अंकों का मोबाइल नंबर और पासवर्ड दर्ज करें; यदि नया स्टाफ अकाउंट जोड़ना है तो इनवाइट कोड से स्टाफ रजिस्ट्रेशन पूरा करें।',
      'लॉगिन के बाद ऊपरी हेडर में दुकान का नाम, मोबाइल नंबर और लॉगिन भूमिका (मालिक / स्टाफ) दिखाई देती है।',
      'सर्वर से ताज़ा आइटम, बिल, रिटर्न और उधारी डेटा लाने के लिए हेडर में Sync (रीफ्रेश) बटन दबाएं।',
      'नीचे दिए गए 5 मुख्य टैब्स—बिल (Bill), स्टॉक (Stock), उधारी (Khata), रिपोर्ट (Report), और सेटिंग (Settings)—से रोज़मर्रा के सभी काम करें।'
    ],
    stepsEn: [
      'Enter your 10-digit mobile number and password on the login screen, or activate a staff account using an invite code.',
      'After signing in, the top header shows your shop name, phone number, and active role (Owner or Staff).',
      'Tap the Sync button in the header to pull updated items, bills, returns, and ledger records from the server.',
      'Use the 5 bottom navigation tabs—Bill, Stock, Khata, Report, and Settings—to access every workspace.'
    ],
    areasHi: [
      'टॉप हेडर: दुकान विवरण, Sync बटन, Logout बटन',
      'बॉटम नेविगेशन: बिल, स्टॉक, उधारी, रिपोर्ट, सेटिंग'
    ],
    areasEn: [
      'Top Header: Shop details, Sync button, Logout button',
      'Bottom Navigation: Bill, Stock, Khata, Report, Settings'
    ],
    tipHi:
      'पीक ग्राहकों के समय से पहले एक बार Sync जरूर चलाएं और काम पूरा होने पर Logout करें ताकि सेशन सुरक्षित रहे।',
    tipEn:
      'Run Sync before busy billing hours and log out when wrapping up sessions on shared devices.'
  },
  {
    id: 'billing',
    titleHi: 'बिल बनाना व कार्ट प्रबंधन',
    titleEn: 'Billing & Cart Workflow',
    badgeHi: 'पेज 2 / 7',
    badgeEn: 'Page 2 / 7',
    overviewHi:
      'काउंटर पर तेज़ बिलिंग करने के लिए आइटम खोजने/स्कैन करने, त्वरित आइटम जोड़ने, कार्ट की मात्रा बदलने, ग्राहक विवरण भरने और नकद/आंशिक/उधार भुगतान दर्ज करने की पूरी प्रक्रिया।',
    overviewEn:
      'Complete workflow for searching or scanning items, adding quick items, adjusting cart quantities, recording customer details, and completing paid, partial, or credit bills.',
    stepsHi: [
      'सर्च इनपुट में आइटम का नाम या बारकोड लिखें, या Scan बटन दबाकर कैमरे/बारकोड से आइटम खोजें।',
      'यदि आइटम के अलग-अलग पैक या वेरिएंट हैं तो सही वेरिएंट चुनें, वरना सीधे कार्ट में जोड़ें।',
      'यदि कोई नया आइटम तुरंत बिल में डालना है तो क्विक-ऐड फ़ॉर्म में नाम और कीमत (₹) भरकर जोड़ें।',
      'कार्ट में प्रत्येक आइटम की मात्रा घटाने या बढ़ाने के लिए - और + बटन का उपयोग करें; पूरा कार्ट खाली करना हो तो साफ़ करें दबाएं।',
      'ग्राहक का नाम और 10 अंकों का मोबाइल नंबर डालें; फिर पूरा जमा, आंशिक या उधार चुनें और नकद या UPI मोड सेलेक्ट करके बिल बनाएं दबाएं।'
    ],
    stepsEn: [
      'Type an item name or barcode in the search box, or tap Scan to scan a barcode.',
      'Select a pack variant when available, or add the item directly to the cart.',
      'To add an ad-hoc item on the fly, enter its name and price (₹) in the quick-add row and add it.',
      'Use - and + buttons on each cart line to adjust quantities, or clear the cart when starting fresh.',
      'Enter customer name and 10-digit mobile number, choose Paid, Partial, or Credit, pick Cash or UPI, and tap Create Bill.'
    ],
    areasHi: [
      'बिल टैब: सर्च व Scan, क्विक-ऐड, कार्ट आइटम कंट्रोल, ग्राहक व भुगतान विकल्प',
      'POS Tools -> Hold: चालू कार्ट को होल्ड करके बाद में Resume करना'
    ],
    areasEn: [
      'Bill Tab: Search & Scan, Quick-add, Cart controls, Customer & Payment selector',
      'POS Tools -> Hold: Park an active cart and resume it later'
    ],
    tipHi:
      'उधार या आंशिक भुगतान वाले बिल में ग्राहक का सही नाम और 10 अंकों का मोबाइल नंबर अवश्य डालें ताकि खाता लेज़र में सही एंट्री बने।',
    tipEn:
      'Always provide customer name and a valid 10-digit phone number on credit or partial bills so Khata tracking stays accurate.'
  },
  {
    id: 'returns',
    titleHi: 'रिटर्न, एक्सचेंज व क्रेडिट नोट',
    titleEn: 'Return, Exchange & Credit Note',
    badgeHi: 'पेज 3 / 7',
    badgeEn: 'Page 3 / 7',
    overviewHi:
      'बिके हुए बिल से आइटम वापस लेने, बदले में नया आइटम देने, रिफंड या अतिरिक्त वसूली की राशि निकालने और क्रेडिट नोट (RET) स्लिप बनाने की विस्तृत गाइड।',
    overviewEn:
      'Detailed guide for returning items from a past bill, adding exchange items, calculating net refund or extra collection, and generating a credit note (RET).',
    stepsHi: [
      'POS Tools ड्रॉअर खोलें और Return / Exchange टैब चुनें।',
      'बिल नंबर सर्च करके वह पुराना बिल चुनें जिसमें से आइटम वापस करना है।',
      'वापस होने वाले आइटम की मात्रा - और + से चुनें (बिकी मात्रा से अधिक नहीं हो सकती)।',
      'वापसी का कारण (जैसे साइज/पैक बदलना, पसंद नहीं आया, डैमेज/एक्सपायरी या अन्य कारण) चुनें।',
      'यदि ग्राहक कोई दूसरा आइटम एक्सचेंज में ले रहा है तो उसे जोड़ें; सिस्टम रिटर्न क्रेडिट, एक्सचेंज कुल और शुद्ध अंतर (रिफंड या वसूली) दिखाएगा।'
    ],
    stepsEn: [
      'Open the POS Tools drawer and switch to the Return / Exchange tab.',
      'Search by bill number and select the original bill containing the items to return.',
      'Adjust return quantities with - and + up to the quantity originally billed.',
      'Select the return reason (such as size/pack change, not liked, damaged/expired, or other).',
      'Add any exchange items if applicable; the summary shows return credit, exchange total, and net refund or extra amount due.'
    ],
    areasHi: [
      'POS Tools -> Return / Exchange: बिल खोज, मात्रा चयन, कारण, एक्सचेंज आइटम व RET स्लिप'
    ],
    areasEn: [
      'POS Tools -> Return / Exchange: Bill lookup, quantity picker, reason, exchange items & RET slip'
    ],
    tipHi:
      'रिटर्न दर्ज करते ही वापस लिए गए आइटम का स्टॉक बढ़ जाता है और एक्सचेंज आइटम का स्टॉक घट जाता है।',
    tipEn:
      'Returned quantities are added back to stock while exchanged items are deducted from stock.'
  },
  {
    id: 'stock',
    titleHi: 'स्टॉक, पैक वेरिएंट व सप्लायर',
    titleEn: 'Stock, Pack Variants & Suppliers',
    badgeHi: 'पेज 4 / 7',
    badgeEn: 'Page 4 / 7',
    overviewHi:
      'नए आइटम जोड़ने, स्टॉक मात्रा व बारकोड संभालने, अलग-अलग पैक साइज के दाम/स्टॉक सेट करने और सप्लायर संपर्क व कॉल करने की पूरी जानकारी।',
    overviewEn:
      'How to add inventory items, manage barcodes and stock counts, configure pack-size variants, and track supplier contacts with direct calling.',
    stepsHi: [
      'Stock टैब में नया आइटम जोड़ें फ़ॉर्म भरें: आइटम का नाम, बारकोड, बिक्री दर (₹) और स्टॉक मात्रा डालकर स्टॉक सेव करें दबाएं।',
      'मौजूदा स्टॉक सूची में सर्च बॉक्स से आइटम खोजें, उसका स्टॉक देखें या + Bill से सीधे बिलिंग में जोड़ें।',
      'अलग-अलग पैक साइज (जैसे 100 g, 250 g, 1 kg, 5 kg) के अलग दाम व स्टॉक के लिए POS Tools -> Pack Variants का उपयोग करें।',
      'सप्लायर या एजेंसी का नाम, संपर्क व्यक्ति, फ़ोन नंबर और खरीद विवरण सहेजने के लिए POS Tools -> Supplier Call खोलें और सीधे कॉल करें।'
    ],
    stepsEn: [
      'In the Stock tab, fill out item name, barcode, sale price (₹), and stock quantity, then save.',
      'Search existing stock items to check availability or tap + Bill to add directly to billing.',
      'Use POS Tools -> Pack Variants to manage prices, stock, and barcodes per pack size (e.g., 100 g, 250 g, 1 kg, 5 kg).',
      'Use POS Tools -> Supplier Call to save agency/supplier details and phone numbers for quick phone calls.'
    ],
    areasHi: [
      'Stock टैब: नया आइटम फ़ॉर्म, स्टॉक लिस्ट, + Bill बटन',
      'POS Tools -> Pack Variants व Supplier Call'
    ],
    areasEn: [
      'Stock Tab: Add item form, inventory list, + Bill action',
      'POS Tools -> Pack Variants & Supplier Call'
    ],
    tipHi:
      'बारकोड और सही बिक्री दर पहले से दर्ज रखने से बिलिंग के समय गलती कम होती है और काम तेज़ चलता है।',
    tipEn:
      'Keeping barcodes and selling prices accurate in Stock speeds up counter checkout and reduces pricing mistakes.'
  },
  {
    id: 'khata',
    titleHi: 'उधारी खाता, UPI QR व WhatsApp',
    titleEn: 'Khata Ledger, UPI QR & WhatsApp',
    badgeHi: 'पेज 5 / 7',
    badgeEn: 'Page 5 / 7',
    overviewHi:
      'ग्राहकों का बकाया उधार देखने, पूरा या आंशिक भुगतान दर्ज करने, डायनामिक UPI QR कोड दिखाने और WhatsApp पर भुगतान रिमाइंडर भेजने की विस्तृत गाइड।',
    overviewEn:
      'How to monitor customer credit balances, record full or partial settlements, display dynamic UPI QR codes, and send WhatsApp reminders.',
    stepsHi: [
      'Khata टैब खोलें और ग्राहक के नाम या फ़ोन नंबर से उसका कुल बकाया देखें।',
      'भुगतान प्राप्त होने पर ग्राहक के सामने जमा लें / Settle बटन दबाएं।',
      'जितनी राशि जमा हो रही है वह लिखें (या आधा / पूरा चुनें) और पेमेंट का तरीका (नकद या UPI) चुनकर जमा दर्ज करें दबाएं।',
      'डायनामिक UPI QR दिखाने या WhatsApp रिमाइंडर भेजने के लिए POS Tools -> Khata QR का उपयोग करें।'
    ],
    stepsEn: [
      'Open the Khata tab and search by customer name or mobile number to check pending dues.',
      'Tap Settle next to a customer when receiving payment.',
      'Enter the amount being paid (or pick Half / Full), choose Cash or UPI, and record the payment.',
      'Use POS Tools -> Khata QR to display a dynamic UPI QR code for the selected amount or send a WhatsApp reminder.'
    ],
    areasHi: [
      'Khata टैब: बकाया सूची व आंशिक/पूरा सेटलमेंट मोडल',
      'POS Tools -> Khata QR: डायनामिक QR व WhatsApp रिमाइंडर'
    ],
    areasEn: [
      'Khata Tab: Due list & partial/full settlement modal',
      'POS Tools -> Khata QR: Dynamic UPI QR & WhatsApp reminder'
    ],
    tipHi:
      'आंशिक भुगतान लेने के बाद शेष बकाया अपने आप घट जाता है और बिल विवरण में सेटलमेंट हिस्ट्री दिखती है।',
    tipEn:
      'Partial payments automatically reduce remaining due balances and appear in bill settlement details.'
  },
  {
    id: 'reports',
    titleHi: 'रिपोर्ट, गल्ला व PDF एक्सपोर्ट',
    titleEn: 'Reports, Galla & PDF Export',
    badgeHi: 'पेज 6 / 7',
    badgeEn: 'Page 6 / 7',
    overviewHi:
      'दैनिक नकद जमा, UPI कलेक्शन, नया उधार, रिफंड, गल्ले में शुद्ध नकदी (Net Cash), हाल के बिल देखने और PDF रिपोर्ट बनाने की पूरी प्रक्रिया।',
    overviewEn:
      'How to review cash collected, UPI receipts, new credit, refunds, net cash in drawer, recent bills, and export PDF reports.',
    stepsHi: [
      'Report टैब खोलें और नकद जमा, UPI, नया उधार तथा गल्ले में नकद के आँकड़े देखें।',
      'किसी भी बिल का पूरा विवरण (आइटम, मात्रा, भुगतान मोड, जमा राशि और बकाया) देखने के लिए उस बिल पर टैप करें।',
      'रिपोर्ट की प्रिंट या PDF कॉपी बनाने के लिए PDF बटन दबाएं और ब्राउज़र प्रिंट संवाद में Save as PDF चुनें।'
    ],
    stepsEn: [
      'Open the Report tab to review Cash In, UPI collections, New Credit, and Net Cash in drawer.',
      'Tap any bill in Recent Bills to inspect line items, payment mode, paid amount, and remaining due.',
      'Tap PDF to open the printable report sheet and select Save as PDF in your browser print dialog.'
    ],
    areasHi: [
      'Report टैब: समरी कार्ड, हाल के बिल सूची, बिल विवरण ड्रॉअर व PDF बटन',
      'POS Tools -> Galla PDF: त्वरित गल्ला रिपोर्ट व PDF डाउनलोड'
    ],
    areasEn: [
      'Report Tab: Summary cards, recent bills list, bill detail drawer & PDF button',
      'POS Tools -> Galla PDF: Quick galla summary & PDF download'
    ],
    tipHi:
      'PDF डाउनलोड करते समय यदि ब्राउज़र पॉपअप ब्लॉक करे तो पॉपअप की अनुमति दें ताकि रिपोर्ट विंडो सही से खुल सके।',
    tipEn:
      'Allow popups for the site if your browser blocks the PDF print sheet window.'
  },
  {
    id: 'prefs',
    titleHi: 'सेटिंग्स, भाषा, डार्क मोड व बैकअप',
    titleEn: 'Settings, Language, Dark Mode & Backup',
    badgeHi: 'पेज 7 / 7',
    badgeEn: 'Page 7 / 7',
    overviewHi:
      'दुकान की जानकारी व UPI QR सेट करने, हिन्दी/अंग्रेज़ी भाषा चुनने, लाइट/डार्क मोड स्विच करने और डेटा का JSON बैकअप या रिस्टोर/इंपोर्ट करने की गाइड।',
    overviewEn:
      'How to configure shop details and UPI QR, switch Hindi/English language, toggle light/dark mode, and backup or restore/import data.',
    stepsHi: [
      'Settings टैब में दुकान का नाम, 10 अंकों का मोबाइल नंबर, UPI ID और UPI QR कोड इमेज अपलोड करके सेटिंग सेव करें दबाएं।',
      'अपनी पसंद के अनुसार हिन्दी (Hindi) या English चुनें और लाइट मोड या डार्क मोड सेलेक्ट करें।',
      'डेटा सुरक्षित रखने के लिए बैकअप लें (Backup JSON) दबाएं या डेटा वापस लाने के लिए रिस्टोर / इंपोर्ट (Restore / Import) से फ़ाइल चुनें।'
    ],
    stepsEn: [
      'In Settings, update shop name, 10-digit mobile number, UPI ID, and UPI QR image, then save settings.',
      'Select Hindi or English and toggle between Light Mode and Dark Mode.',
      'Use Backup JSON to save a local backup file, or Restore / Import to load a backup/import file.'
    ],
    areasHi: [
      'Settings टैब: दुकान सेटिंग्स, रंग पैलेट, भाषा व थीम, बैकअप/PDF/इंपोर्ट व हेल्प गाइड'
    ],
    areasEn: [
      'Settings Tab: Shop settings, color palette, language & theme, backup/PDF/import & Help Guide'
    ],
    tipHi:
      'भाषा या डार्क मोड बदलने के बाद पेज रीलोड करने पर भी आपकी चुनी हुई सेटिंग्स सेव रहती हैं।',
    tipEn:
      'Language and dark mode choices are saved locally so they persist across page reloads.'
  }
];

export default function HelpGuideDrawer({ open, onClose, lang = 'hi' }) {
  const [activePageId, setActivePageId] = useState('overview');
  const [accentColor, setAccentColor] = useState('#ff6b00');
  const [resolvedLang, setResolvedLang] = useState(lang === 'en' ? 'en' : 'hi');

  useEffect(() => {
    if (lang === 'en' || lang === 'hi') {
      setResolvedLang(lang);
      return;
    }
    try {
      const saved = localStorage.getItem('md_app_lang_v1') || localStorage.getItem('lang') || 'hi';
      setResolvedLang(saved === 'en' ? 'en' : 'hi');
    } catch {
      setResolvedLang('hi');
    }
  }, [lang, open]);

  useEffect(() => {
    try {
      const el = document.getElementById('app-shell') || document.documentElement;
      const pri = getComputedStyle(el).getPropertyValue('--pri').trim();
      if (pri) setAccentColor(pri);
    } catch {}
  }, [open]);

  if (!open) return null;

  const isEn = resolvedLang === 'en';
  const currentPage = DETAILED_GUIDE_PAGES.find((p) => p.id === activePageId) || DETAILED_GUIDE_PAGES[0];
  const currentIdx = DETAILED_GUIDE_PAGES.findIndex((p) => p.id === currentPage.id);
  const steps = isEn ? currentPage.stepsEn : currentPage.stepsHi;
  const areas = isEn ? currentPage.areasEn : currentPage.areasHi;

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
          maxWidth: 700,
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
                {isEn ? 'Complete Application Help Guide' : 'संपूर्ण एप्लिकेशन हेल्प गाइड'}
              </div>
              <div style={{ fontSize: 11, opacity: 0.75 }}>
                {isEn
                  ? 'Feature-wise sub-pages for shopkeepers (English)'
                  : 'दुकानदारों के लिए हर फीचर की विस्तृत गाइड (हिन्दी)'}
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
            {DETAILED_GUIDE_PAGES.map((pg, idx) => {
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
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontWeight: 800, fontSize: 15, color: accentColor }}>
                {isEn ? currentPage.titleEn : currentPage.titleHi}
              </span>
              <span style={{ fontSize: 11, fontWeight: 700, opacity: 0.75 }}>
                {isEn ? currentPage.badgeEn : currentPage.badgeHi}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: 12.5, opacity: 0.88, lineHeight: 1.55 }}>
              {isEn ? currentPage.overviewEn : currentPage.overviewHi}
            </p>
          </div>

          <div className="card-3d space-y-2.5">
            <div style={{ fontWeight: 800, fontSize: 13 }}>
              {isEn ? 'Step-by-Step Guide' : 'कैसे उपयोग करें (चरणबद्ध निर्देश)'}
            </div>
            <div className="space-y-2">
              {steps.map((st, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '9px 12px',
                    borderRadius: 12,
                    border: '1px solid rgba(148, 163, 184, 0.22)',
                    lineHeight: 1.55,
                    fontSize: 12.5
                  }}
                >
                  <strong>{idx + 1}. </strong>
                  {st}
                </div>
              ))}
            </div>
          </div>

          <div className="card-3d space-y-2">
            <div style={{ fontWeight: 800, fontSize: 13 }}>
              {isEn ? 'Where to Find This Feature' : 'यह फीचर कहाँ मिलेगा'}
            </div>
            <div className="space-y-1.5">
              {areas.map((ar, idx) => (
                <div
                  key={idx}
                  style={{
                    padding: '7px 11px',
                    borderRadius: 10,
                    background: 'rgba(148, 163, 184, 0.1)',
                    fontSize: 12,
                    lineHeight: 1.45
                  }}
                >
                  {ar}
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
              lineHeight: 1.55
            }}
          >
            <strong>{isEn ? 'Important Tip: ' : 'महत्वपूर्ण सुझाव: '}</strong>
            {isEn ? currentPage.tipEn : currentPage.tipHi}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, paddingTop: 4 }}>
            <button
              type="button"
              disabled={currentIdx <= 0}
              onClick={() => {
                if (currentIdx > 0) setActivePageId(DETAILED_GUIDE_PAGES[currentIdx - 1].id);
              }}
              className="btn-3d !py-2 !px-3 text-xs font-bold disabled:opacity-40"
            >
              {isEn ? '← Previous Page' : '← पिछला पेज'}
            </button>
            <button
              type="button"
              disabled={currentIdx >= DETAILED_GUIDE_PAGES.length - 1}
              onClick={() => {
                if (currentIdx < DETAILED_GUIDE_PAGES.length - 1) {
                  setActivePageId(DETAILED_GUIDE_PAGES[currentIdx + 1].id);
                }
              }}
              className="btn-3d btn-pri !py-2 !px-3 text-xs font-bold disabled:opacity-40"
            >
              {isEn ? 'Next Page →' : 'अगला पेज →'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
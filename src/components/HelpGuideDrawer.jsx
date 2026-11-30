import React, { useState } from 'react';

const GUIDES = [
  {
    id: 'bill',
    titleHi: 'नया बिल (New Bill)',
    titleEn: 'New Bill',
    badgeHi: 'बिल टैब',
    badgeEn: 'Bill Tab',
    stepsHi: [
      'सर्च बॉक्स पर क्लिक करते ही दुकान के स्टॉक/आइटम की लिस्ट खुलती है — नाम या बारकोड से एक टैप में कार्ट में जोड़ें।',
      'तेज़ बिलिंग (Fast Billing) कार्ड्स से एक क्लिक में आइटम या पैक/वेरिएंट चुनें; लिस्ट में न हो तो "लिस्ट में नहीं है? नया आइटम तुरंत जोड़ें" खोलकर तुरंत जोड़ें।',
      'कार्ट में मात्रा (- / +) सेट करें, ग्राहक का नाम/मोबाइल डालें और पूरा जमा / आंशिक / उधार तथा नकद / UPI चुनकर बिल बनाएं।'
    ],
    stepsEn: [
      'Clicking the search box opens existing stock/items so you can add by name or barcode in one tap.',
      'Use Fast Billing cards for one-tap adding, or expand quick-add to add an unlisted item on the spot.',
      'Adjust item quantities (- / +), enter optional customer details, select Paid / Partial / Credit + Cash / UPI, and create the bill.'
    ]
  },
  {
    id: 'return',
    titleHi: 'रिटर्न और एक्सचेंज (Credit Note)',
    titleEn: 'Return & Exchange (Credit Note)',
    badgeHi: 'रिटर्न / एक्सचेंज',
    badgeEn: 'Return / Exchange',
    stepsHi: [
      'बिल टैब के ऊपर "रिटर्न / एक्सचेंज" बटन चुनें और पुराना बिल नंबर (जैसे 1 या 2) डालकर "बिल खोजें" दबाएं।',
      'वापस आने वाले आइटम की मात्रा और रिटर्न कारण चुनें; चाहें तो एक्सचेंज आइटम भी जोड़ें।',
      'रिटर्न क्रेडिट, एक्सचेंज राशि और ग्राहक को वापसी (Refund) या अतिरिक्त देय (Extra) देखकर रिटर्न स्लिप जारी करें।'
    ],
    stepsEn: [
      'Select "Return / Exchange" at the top of the Bill tab, enter the old bill number (e.g. 1 or 2), and tap Find Bill.',
      'Enter return quantities and reason, and optionally add replacement/exchange items.',
      'Review Return Credit, Exchange Total, and net Refund or Extra amount, then issue the return slip.'
    ]
  },
  {
    id: 'stock',
    titleHi: 'स्टॉक, खरीद व सप्लायर',
    titleEn: 'Stock, Purchases & Suppliers',
    badgeHi: 'स्टॉक टैब',
    badgeEn: 'Stock Tab',
    stepsHi: [
      '"नया स्टॉक आइटम जोड़ें" फॉर्म से नाम, बारकोड, बिक्री दर, स्टॉक मात्रा और वैकल्पिक पैक/वेरिएंट (100g, 250g, 1kg, 5kg) सेव करें।',
      '"खरीद व सप्लायर दर्ज करें" से आइटम की मात्रा, खरीद दर, एजेंसी/सप्लायर नाम और संपर्क नंबर दर्ज करें।',
      'खरीद हिस्ट्री के किसी भी एंट्री पर टैप करके सप्लायर विवरण देखें और सीधे कॉल करें।'
    ],
    stepsEn: [
      'Save new items with name, barcode, selling price, stock quantity, and optional pack variants (100g, 250g, 1kg, 5kg).',
      'Record stock purchases along with cost price, supplier/agency name, contact person, and phone number.',
      'Tap any purchase history row to inspect supplier details or call directly.'
    ]
  },
  {
    id: 'khata',
    titleHi: 'उधारी खाता (Khata)',
    titleEn: 'Credit Ledger (Khata)',
    badgeHi: 'उधारी टैब',
    badgeEn: 'Khata Tab',
    stepsHi: [
      'ग्राहक के नाम या मोबाइल नंबर से बकाया उधारी खोजें और कुल बाकी राशि देखें।',
      '"जमा लें" पर टैप करके पूरा या आंशिक भुगतान ("आधा" / "पूरा" या कस्टम राशि) और नकद / UPI माध्यम चुनें।',
      '"जमा दर्ज करें" दबाते ही ग्राहक का बकाया तुरंत अपडेट हो जाता है।'
    ],
    stepsEn: [
      'Search customers by name or phone number to view outstanding credit balances.',
      'Tap Settle to enter a full or partial payment (Half / Full / custom amount) and choose Cash or UPI.',
      'Confirm to immediately update the customer balance.'
    ]
  },
  {
    id: 'report',
    titleHi: 'रिपोर्ट व गल्ला (Cashbook)',
    titleEn: 'Reports & Cashbook',
    badgeHi: 'रिपोर्ट टैब',
    badgeEn: 'Report Tab',
    stepsHi: [
      'आज, कल, 7 दिन, महीना या कस्टम तारीख चुनकर नकद जमा, UPI, नया उधार, रिटर्न रिफंड और गल्ले में शुद्ध नकद देखें।',
      'किसी भी बिल पर टैप करके आइटम व भुगतान विवरण देखें और ऊपर "PDF" बटन से रिपोर्ट प्रिंट/सेव करें।'
    ],
    stepsEn: [
      'Filter by Today, Yesterday, 7 Days, Month, or Custom dates to review Cash In, UPI, New Credit, Return Refund, and Net Cash.',
      'Tap any bill for full line-item details or use PDF to print/save the report.'
    ]
  },
  {
    id: 'settings',
    titleHi: 'सेटिंग्स, थीम व सीड डेटा',
    titleEn: 'Settings, Theme & Seed Data',
    badgeHi: 'सेटिंग टैब',
    badgeEn: 'Settings Tab',
    stepsHi: [
      'दुकान का नाम, मोबाइल नंबर, UPI ID और UPI QR कोड सेव करें; रंग पैलेट, हिन्दी/English भाषा और लाइट/डार्क मोड चुनें।',
      'JSON बैकअप डाउनलोड/रिस्टोर करें, PDF एक्सपोर्ट करें या डेमो टेस्टिंग के लिए 12+ आइटम का सीड डेटा लोड करें।'
    ],
    stepsEn: [
      'Save shop name, phone, UPI ID, and QR code, and customize color palette, Hindi/English language, and Light/Dark mode.',
      'Download/restore JSON backups, export PDF, or load 12+ item seed data for testing.'
    ]
  }
];

export default function HelpGuideDrawer({ open, onClose, lang = 'hi' }) {
  const [activeId, setActiveId] = useState('bill');
  if (!open) return null;

  const isEn = lang === 'en';
  const current = GUIDES.find(g => g.id === activeId) || GUIDES[0];
  const steps = isEn ? current.stepsEn : current.stepsHi;

  return (
    <div
      className="drawer-backdrop"
      style={{ zIndex: 1100 }}
      onClick={onClose}
    >
      <div
        className="bottom-drawer space-y-3 text-xs"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-500/15">
          <div>
            <div className="font-extrabold text-sm">
              {isEn ? 'Meri Dukaan Help Guide' : 'मेरी दुकान हेल्प गाइड'}
            </div>
            <div className="text-[11px] opacity-70">
              {isEn ? 'Step-by-step guide for every feature' : 'हर फीचर चलाने की आसान स्टेप-बाय-स्टेप गाइड'}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-3d !py-1 !px-2.5 text-xs font-extrabold"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {GUIDES.map(g => (
            <button
              key={g.id}
              type="button"
              onClick={() => setActiveId(g.id)}
              className={'chip !py-1 !px-2.5 text-[11px] ' + (activeId === g.id ? 'on' : '')}
            >
              {isEn ? g.badgeEn : g.badgeHi}
            </button>
          ))}
        </div>

        <div className="p-3 rounded-2xl border border-slate-500/15 space-y-2">
          <div className="font-extrabold text-xs" style={{ color: 'var(--pri, #ff6b00)' }}>
            {isEn ? current.titleEn : current.titleHi}
          </div>
          <ol className="list-decimal pl-4 space-y-1.5 text-[11.5px] leading-relaxed">
            {steps.map((st, idx) => (
              <li key={idx}>{st}</li>
            ))}
          </ol>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="btn-3d btn-pri w-full py-2.5 text-xs font-extrabold"
        >
          {isEn ? 'Got It' : 'ठीक है, बंद करें'}
        </button>
      </div>
    </div>
  );
}
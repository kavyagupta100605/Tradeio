import type { LanguageCode } from '@/types';

export interface UiDictionary {
  deliverTo: string;
  selectLocation: string;
  searchPlaceholder: string;
  loginSignUp: string;
  sellTo: string;
  help: string;
  wishlist: string;
  cart: string;
  account: string;
  home: string;
  sell: string;
  allDevices: string;
  smartphones: string;
  tablets: string;
  laptops: string;
  accessories: string;
}

const EN: UiDictionary = {
  deliverTo: 'Deliver to',
  selectLocation: 'Select State/City',
  searchPlaceholder: 'Search by product name, brand, or SKU',
  loginSignUp: 'Login / Sign Up',
  sellTo: 'Sell to',
  help: 'Help',
  wishlist: 'Wishlist',
  cart: 'Cart',
  account: 'Account',
  home: 'Home',
  sell: 'Sell',
  allDevices: 'All Devices',
  smartphones: 'Smartphones',
  tablets: 'Tablets',
  laptops: 'Laptops',
  accessories: 'Accessories',
};

/**
 * Lightweight Phase 1 dictionary for shared navigation labels across all 8 languages.
 * Persists via usePreferencesStore; full page-level i18n expands in Phase 3.
 */
const DICTIONARIES: Record<LanguageCode, UiDictionary> = {
  en: EN,
  hi: {
    deliverTo: 'डिलीवरी स्थान',
    selectLocation: 'राज्य/शहर चुनें',
    searchPlaceholder: 'उत्पाद, ब्रांड या SKU खोजें',
    loginSignUp: 'लॉगिन / साइन अप',
    sellTo: 'बेचें',
    help: 'सहायता',
    wishlist: 'विशलिस्ट',
    cart: 'कार्ट',
    account: 'खाता',
    home: 'होम',
    sell: 'बेचें',
    allDevices: 'सभी डिवाइस',
    smartphones: 'स्मार्टफोन',
    tablets: 'टैबलेट',
    laptops: 'लैपटॉप',
    accessories: 'एक्सेसरीज़',
  },
  mr: {
    deliverTo: 'डिलिव्हरी ठिकाण',
    selectLocation: 'राज्य/शहर निवडा',
    searchPlaceholder: 'उत्पादन, ब्रँड किंवा SKU शोधा',
    loginSignUp: 'लॉगिन / साइन अप',
    sellTo: 'विका',
    help: 'मदत',
    wishlist: 'विशलिस्ट',
    cart: 'कार्ट',
    account: 'खाते',
    home: 'होम',
    sell: 'विका',
    allDevices: 'सर्व डिव्हाइसेस',
    smartphones: 'स्मार्टफोन',
    tablets: 'टॅबलेट',
    laptops: 'लॅपटॉप',
    accessories: 'अॅक्सेसरीज',
  },
  te: {
    deliverTo: 'డెలివరీ స్థలం',
    selectLocation: 'రాష్ట్రం/నగరం ఎంచుకోండి',
    searchPlaceholder: 'ఉత్పత్తి, బ్రాండ్ లేదా SKU వెతకండి',
    loginSignUp: 'లాగిన్ / సైన్ అప్',
    sellTo: 'అమ్మండి',
    help: 'సహాయం',
    wishlist: 'విష్‌లిస్ట్',
    cart: 'కార్ట్',
    account: 'ఖాతా',
    home: 'హోమ్',
    sell: 'అమ్మండి',
    allDevices: 'అన్ని పరికరాలు',
    smartphones: 'స్మార్ట్‌ఫోన్లు',
    tablets: 'టాబ్లెట్లు',
    laptops: 'ల్యాప్‌టాప్‌లు',
    accessories: 'యాక్సెసరీస్',
  },
  gu: {
    deliverTo: 'ડિલિવરી સ્થળ',
    selectLocation: 'રાજ્ય/શહેર પસંદ કરો',
    searchPlaceholder: 'ઉત્પાદન, બ્રાન્ડ અથવા SKU શોધો',
    loginSignUp: 'લોગિન / સાઇન અપ',
    sellTo: 'વેચો',
    help: 'મદદ',
    wishlist: 'વિશલિસ્ટ',
    cart: 'કાર્ટ',
    account: 'ખાતું',
    home: 'હોમ',
    sell: 'વેચો',
    allDevices: 'બધા ઉપકરણો',
    smartphones: 'સ્માર્ટફોન',
    tablets: 'ટેબ્લેટ',
    laptops: 'લેપટોપ',
    accessories: 'એક્સેસરીઝ',
  },
  bn: {
    deliverTo: 'ডেলিভারি স্থান',
    selectLocation: 'রাজ্য/শহর নির্বাচন করুন',
    searchPlaceholder: 'পণ্য, ব্র্যান্ড বা SKU খুঁজুন',
    loginSignUp: 'লগইন / সাইন আপ',
    sellTo: 'বিক্রি করুন',
    help: 'সাহায্য',
    wishlist: 'উইশলিস্ট',
    cart: 'কার্ট',
    account: 'অ্যাকাউন্ট',
    home: 'হোম',
    sell: 'বিক্রি',
    allDevices: 'সব ডিভাইস',
    smartphones: 'স্মার্টফোন',
    tablets: 'ট্যাবলেট',
    laptops: 'ল্যাপটপ',
    accessories: 'অ্যাক্সেসরিজ',
  },
  ta: {
    deliverTo: 'டெலிவரி இடம்',
    selectLocation: 'மாநிலம்/நகரம் தேர்வு செய்க',
    searchPlaceholder: 'பொருள், பிராண்ட் அல்லது SKU தேடு',
    loginSignUp: 'உள்நுழை / பதிவு',
    sellTo: 'விற்க',
    help: 'உதவி',
    wishlist: 'விருப்பப்பட்டியல்',
    cart: 'கார்ட்',
    account: 'கணக்கு',
    home: 'முகப்பு',
    sell: 'விற்க',
    allDevices: 'அனைத்து சாதனங்கள்',
    smartphones: 'ஸ்மார்ட்போன்கள்',
    tablets: 'டேப்லெட்டுகள்',
    laptops: 'லேப்டாப்புகள்',
    accessories: 'துணைக்கருவிகள்',
  },
  as: {
    deliverTo: 'ডেলিভাৰী স্থান',
    selectLocation: 'ৰাজ্য/চহৰ বাছনি কৰক',
    searchPlaceholder: 'সামগ্ৰী, ব্ৰেণ্ড বা SKU বিচাৰক',
    loginSignUp: 'লগইন / ছাইন আপ',
    sellTo: 'বিক্ৰী কৰক',
    help: 'সহায়',
    wishlist: 'উইছলিষ্ট',
    cart: 'কাৰ্ট',
    account: 'একাউণ্ট',
    home: 'হোম',
    sell: 'বিক্ৰী',
    allDevices: 'সকলো ডিভাইচ',
    smartphones: 'স্মাৰ্টফোন',
    tablets: 'টেবলেট',
    laptops: 'লেপটপ',
    accessories: 'এক্সেচৰিজ',
  },
};

export function getUiDictionary(code: LanguageCode): UiDictionary {
  return DICTIONARIES[code] ?? EN;
}

export function getCategoryLabel(slug: string, dict: UiDictionary): string {
  switch (slug) {
    case 'all':
      return dict.allDevices;
    case 'smartphones':
      return dict.smartphones;
    case 'tablets':
      return dict.tablets;
    case 'laptops':
      return dict.laptops;
    case 'accessories':
      return dict.accessories;
    default:
      return slug;
  }
}

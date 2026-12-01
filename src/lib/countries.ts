export type ShippingZone = 'domestic' | 'europe' | 'apac_mena' | 'intl';

export interface CurrencyInfo {
  code: string;
  symbol: string;
  name: string;
  rateFromUsd: number;
  decimals: number;
}

export interface CountryInfo {
  code: string;
  name: string;
  flag: string;
  currency: string;
  zone: ShippingZone;
  taxRate: number;
}

export const CURRENCIES: Record<string, CurrencyInfo> = {
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', rateFromUsd: 1, decimals: 2 },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', rateFromUsd: 0.92, decimals: 2 },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', rateFromUsd: 0.79, decimals: 2 },
  CAD: { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', rateFromUsd: 1.38, decimals: 2 },
  AUD: { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', rateFromUsd: 1.53, decimals: 2 },
  NZD: { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar', rateFromUsd: 1.67, decimals: 2 },
  CHF: { code: 'CHF', symbol: 'CHF ', name: 'Swiss Franc', rateFromUsd: 0.88, decimals: 2 },
  JPY: { code: 'JPY', symbol: '¥', name: 'Japanese Yen', rateFromUsd: 152, decimals: 0 },
  CNY: { code: 'CNY', symbol: '¥', name: 'Chinese Yuan', rateFromUsd: 7.24, decimals: 2 },
  HKD: { code: 'HKD', symbol: 'HK$', name: 'Hong Kong Dollar', rateFromUsd: 7.78, decimals: 2 },
  SGD: { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', rateFromUsd: 1.34, decimals: 2 },
  KRW: { code: 'KRW', symbol: '₩', name: 'South Korean Won', rateFromUsd: 1390, decimals: 0 },
  INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', rateFromUsd: 84.4, decimals: 2 },
  PKR: { code: 'PKR', symbol: 'Rs ', name: 'Pakistani Rupee', rateFromUsd: 278.5, decimals: 0 },
  AED: { code: 'AED', symbol: 'AED ', name: 'UAE Dirham', rateFromUsd: 3.67, decimals: 2 },
  SAR: { code: 'SAR', symbol: 'SAR ', name: 'Saudi Riyal', rateFromUsd: 3.75, decimals: 2 },
  QAR: { code: 'QAR', symbol: 'QAR ', name: 'Qatari Riyal', rateFromUsd: 3.64, decimals: 2 },
  KWD: { code: 'KWD', symbol: 'KWD ', name: 'Kuwaiti Dinar', rateFromUsd: 0.31, decimals: 2 },
  BHD: { code: 'BHD', symbol: 'BHD ', name: 'Bahraini Dinar', rateFromUsd: 0.38, decimals: 2 },
  OMR: { code: 'OMR', symbol: 'OMR ', name: 'Omani Rial', rateFromUsd: 0.38, decimals: 2 },
  TRY: { code: 'TRY', symbol: '₺', name: 'Turkish Lira', rateFromUsd: 34.5, decimals: 2 },
  SEK: { code: 'SEK', symbol: 'kr ', name: 'Swedish Krona', rateFromUsd: 10.8, decimals: 2 },
  NOK: { code: 'NOK', symbol: 'kr ', name: 'Norwegian Krone', rateFromUsd: 11.0, decimals: 2 },
  DKK: { code: 'DKK', symbol: 'kr ', name: 'Danish Krone', rateFromUsd: 6.87, decimals: 2 },
  PLN: { code: 'PLN', symbol: 'zł', name: 'Polish Zloty', rateFromUsd: 4.02, decimals: 2 },
  CZK: { code: 'CZK', symbol: 'Kč', name: 'Czech Koruna', rateFromUsd: 23.4, decimals: 2 },
  HUF: { code: 'HUF', symbol: 'Ft ', name: 'Hungarian Forint', rateFromUsd: 382, decimals: 0 },
  RON: { code: 'RON', symbol: 'lei ', name: 'Romanian Leu', rateFromUsd: 4.58, decimals: 2 },
  BRL: { code: 'BRL', symbol: 'R$', name: 'Brazilian Real', rateFromUsd: 5.75, decimals: 2 },
  MXN: { code: 'MXN', symbol: 'MX$', name: 'Mexican Peso', rateFromUsd: 20.1, decimals: 2 },
  ARS: { code: 'ARS', symbol: 'AR$', name: 'Argentine Peso', rateFromUsd: 995, decimals: 0 },
  CLP: { code: 'CLP', symbol: 'CLP$', name: 'Chilean Peso', rateFromUsd: 960, decimals: 0 },
  COP: { code: 'COP', symbol: 'COL$', name: 'Colombian Peso', rateFromUsd: 4380, decimals: 0 },
  PEN: { code: 'PEN', symbol: 'S/', name: 'Peruvian Sol', rateFromUsd: 3.76, decimals: 2 },
  ZAR: { code: 'ZAR', symbol: 'R', name: 'South African Rand', rateFromUsd: 17.9, decimals: 2 },
  NGN: { code: 'NGN', symbol: '₦', name: 'Nigerian Naira', rateFromUsd: 1650, decimals: 0 },
  EGP: { code: 'EGP', symbol: 'E£', name: 'Egyptian Pound', rateFromUsd: 49.5, decimals: 2 },
  MAD: { code: 'MAD', symbol: 'MAD ', name: 'Moroccan Dirham', rateFromUsd: 9.95, decimals: 2 },
  KES: { code: 'KES', symbol: 'KSh ', name: 'Kenyan Shilling', rateFromUsd: 129, decimals: 0 },
  BDT: { code: 'BDT', symbol: '৳', name: 'Bangladeshi Taka', rateFromUsd: 119.5, decimals: 0 },
  LKR: { code: 'LKR', symbol: 'Rs ', name: 'Sri Lankan Rupee', rateFromUsd: 293, decimals: 0 },
  MYR: { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit', rateFromUsd: 4.44, decimals: 2 },
  THB: { code: 'THB', symbol: '฿', name: 'Thai Baht', rateFromUsd: 34.4, decimals: 2 },
  IDR: { code: 'IDR', symbol: 'Rp ', name: 'Indonesian Rupiah', rateFromUsd: 15850, decimals: 0 },
  PHP: { code: 'PHP', symbol: '₱', name: 'Philippine Peso', rateFromUsd: 58.6, decimals: 2 },
  VND: { code: 'VND', symbol: '₫', name: 'Vietnamese Dong', rateFromUsd: 25350, decimals: 0 },
  ILS: { code: 'ILS', symbol: '₪', name: 'Israeli Shekel', rateFromUsd: 3.72, decimals: 2 },
  TWD: { code: 'TWD', symbol: 'NT$', name: 'New Taiwan Dollar', rateFromUsd: 32.3, decimals: 0 },
};

// Raw ISO country tuples: [code, name, currency, zone, taxRate]
const RAW_COUNTRIES: Array<[string, string, string, ShippingZone, number]> = [
  ['AF', 'Afghanistan', 'USD', 'intl', 0.05],
  ['AL', 'Albania', 'EUR', 'europe', 0.2],
  ['DZ', 'Algeria', 'USD', 'intl', 0.19],
  ['AD', 'Andorra', 'EUR', 'europe', 0.045],
  ['AO', 'Angola', 'USD', 'intl', 0.14],
  ['AG', 'Antigua and Barbuda', 'USD', 'intl', 0.15],
  ['AR', 'Argentina', 'ARS', 'intl', 0.21],
  ['AM', 'Armenia', 'USD', 'apac_mena', 0.2],
  ['AU', 'Australia', 'AUD', 'apac_mena', 0.1],
  ['AT', 'Austria', 'EUR', 'europe', 0.2],
  ['AZ', 'Azerbaijan', 'USD', 'apac_mena', 0.18],
  ['BS', 'Bahamas', 'USD', 'intl', 0.1],
  ['BH', 'Bahrain', 'BHD', 'apac_mena', 0.1],
  ['BD', 'Bangladesh', 'BDT', 'apac_mena', 0.15],
  ['BB', 'Barbados', 'USD', 'intl', 0.175],
  ['BY', 'Belarus', 'EUR', 'europe', 0.2],
  ['BE', 'Belgium', 'EUR', 'europe', 0.21],
  ['BZ', 'Belize', 'USD', 'intl', 0.125],
  ['BJ', 'Benin', 'USD', 'intl', 0.18],
  ['BT', 'Bhutan', 'INR', 'apac_mena', 0.05],
  ['BO', 'Bolivia', 'USD', 'intl', 0.13],
  ['BA', 'Bosnia and Herzegovina', 'EUR', 'europe', 0.17],
  ['BW', 'Botswana', 'ZAR', 'intl', 0.14],
  ['BR', 'Brazil', 'BRL', 'intl', 0.17],
  ['BN', 'Brunei', 'SGD', 'apac_mena', 0],
  ['BG', 'Bulgaria', 'EUR', 'europe', 0.2],
  ['BF', 'Burkina Faso', 'USD', 'intl', 0.18],
  ['BI', 'Burundi', 'USD', 'intl', 0.18],
  ['CV', 'Cabo Verde', 'EUR', 'intl', 0.15],
  ['KH', 'Cambodia', 'USD', 'apac_mena', 0.1],
  ['CM', 'Cameroon', 'USD', 'intl', 0.19],
  ['CA', 'Canada', 'CAD', 'domestic', 0.13],
  ['CF', 'Central African Republic', 'USD', 'intl', 0.19],
  ['TD', 'Chad', 'USD', 'intl', 0.18],
  ['CL', 'Chile', 'CLP', 'intl', 0.19],
  ['CN', 'China', 'CNY', 'apac_mena', 0.13],
  ['CO', 'Colombia', 'COP', 'intl', 0.19],
  ['KM', 'Comoros', 'USD', 'intl', 0.1],
  ['CG', 'Congo', 'USD', 'intl', 0.18],
  ['CD', 'Congo (Democratic Republic)', 'USD', 'intl', 0.16],
  ['CR', 'Costa Rica', 'USD', 'intl', 0.13],
  ['CI', "Côte d'Ivoire", 'USD', 'intl', 0.18],
  ['HR', 'Croatia', 'EUR', 'europe', 0.25],
  ['CU', 'Cuba', 'USD', 'intl', 0.1],
  ['CY', 'Cyprus', 'EUR', 'europe', 0.19],
  ['CZ', 'Czechia', 'CZK', 'europe', 0.21],
  ['DK', 'Denmark', 'DKK', 'europe', 0.25],
  ['DJ', 'Djibouti', 'USD', 'intl', 0.1],
  ['DM', 'Dominica', 'USD', 'intl', 0.15],
  ['DO', 'Dominican Republic', 'USD', 'intl', 0.18],
  ['EC', 'Ecuador', 'USD', 'intl', 0.15],
  ['EG', 'Egypt', 'EGP', 'apac_mena', 0.14],
  ['SV', 'El Salvador', 'USD', 'intl', 0.13],
  ['GQ', 'Equatorial Guinea', 'USD', 'intl', 0.15],
  ['ER', 'Eritrea', 'USD', 'intl', 0.05],
  ['EE', 'Estonia', 'EUR', 'europe', 0.22],
  ['SZ', 'Eswatini', 'ZAR', 'intl', 0.15],
  ['ET', 'Ethiopia', 'USD', 'intl', 0.15],
  ['FJ', 'Fiji', 'AUD', 'apac_mena', 0.15],
  ['FI', 'Finland', 'EUR', 'europe', 0.255],
  ['FR', 'France', 'EUR', 'europe', 0.2],
  ['GA', 'Gabon', 'USD', 'intl', 0.18],
  ['GM', 'Gambia', 'USD', 'intl', 0.15],
  ['GE', 'Georgia', 'USD', 'europe', 0.18],
  ['DE', 'Germany', 'EUR', 'europe', 0.19],
  ['GH', 'Ghana', 'USD', 'intl', 0.15],
  ['GR', 'Greece', 'EUR', 'europe', 0.24],
  ['GD', 'Grenada', 'USD', 'intl', 0.15],
  ['GT', 'Guatemala', 'USD', 'intl', 0.12],
  ['GN', 'Guinea', 'USD', 'intl', 0.18],
  ['GW', 'Guinea-Bissau', 'USD', 'intl', 0.15],
  ['GY', 'Guyana', 'USD', 'intl', 0.14],
  ['HT', 'Haiti', 'USD', 'intl', 0.1],
  ['HN', 'Honduras', 'USD', 'intl', 0.15],
  ['HK', 'Hong Kong', 'HKD', 'apac_mena', 0],
  ['HU', 'Hungary', 'HUF', 'europe', 0.27],
  ['IS', 'Iceland', 'EUR', 'europe', 0.24],
  ['IN', 'India', 'INR', 'apac_mena', 0.12],
  ['ID', 'Indonesia', 'IDR', 'apac_mena', 0.11],
  ['IR', 'Iran', 'USD', 'apac_mena', 0.09],
  ['IQ', 'Iraq', 'USD', 'apac_mena', 0.05],
  ['IE', 'Ireland', 'EUR', 'europe', 0.23],
  ['IL', 'Israel', 'ILS', 'apac_mena', 0.17],
  ['IT', 'Italy', 'EUR', 'europe', 0.22],
  ['JM', 'Jamaica', 'USD', 'intl', 0.15],
  ['JP', 'Japan', 'JPY', 'apac_mena', 0.1],
  ['JO', 'Jordan', 'USD', 'apac_mena', 0.16],
  ['KZ', 'Kazakhstan', 'USD', 'apac_mena', 0.12],
  ['KE', 'Kenya', 'KES', 'intl', 0.16],
  ['KI', 'Kiribati', 'AUD', 'apac_mena', 0.1],
  ['KP', 'North Korea', 'USD', 'apac_mena', 0],
  ['KR', 'South Korea', 'KRW', 'apac_mena', 0.1],
  ['KW', 'Kuwait', 'KWD', 'apac_mena', 0],
  ['KG', 'Kyrgyzstan', 'USD', 'apac_mena', 0.12],
  ['LA', 'Laos', 'USD', 'apac_mena', 0.1],
  ['LV', 'Latvia', 'EUR', 'europe', 0.21],
  ['LB', 'Lebanon', 'USD', 'apac_mena', 0.11],
  ['LS', 'Lesotho', 'ZAR', 'intl', 0.15],
  ['LR', 'Liberia', 'USD', 'intl', 0.1],
  ['LY', 'Libya', 'USD', 'intl', 0.05],
  ['LI', 'Liechtenstein', 'CHF', 'europe', 0.081],
  ['LT', 'Lithuania', 'EUR', 'europe', 0.21],
  ['LU', 'Luxembourg', 'EUR', 'europe', 0.17],
  ['MG', 'Madagascar', 'USD', 'intl', 0.2],
  ['MW', 'Malawi', 'USD', 'intl', 0.165],
  ['MY', 'Malaysia', 'MYR', 'apac_mena', 0.08],
  ['MV', 'Maldives', 'USD', 'apac_mena', 0.08],
  ['ML', 'Mali', 'USD', 'intl', 0.18],
  ['MT', 'Malta', 'EUR', 'europe', 0.18],
  ['MH', 'Marshall Islands', 'USD', 'apac_mena', 0.04],
  ['MR', 'Mauritania', 'USD', 'intl', 0.16],
  ['MU', 'Mauritius', 'USD', 'intl', 0.15],
  ['MX', 'Mexico', 'MXN', 'domestic', 0.16],
  ['FM', 'Micronesia', 'USD', 'apac_mena', 0.05],
  ['MD', 'Moldova', 'EUR', 'europe', 0.2],
  ['MC', 'Monaco', 'EUR', 'europe', 0.2],
  ['MN', 'Mongolia', 'USD', 'apac_mena', 0.1],
  ['ME', 'Montenegro', 'EUR', 'europe', 0.21],
  ['MA', 'Morocco', 'MAD', 'intl', 0.2],
  ['MZ', 'Mozambique', 'USD', 'intl', 0.16],
  ['MM', 'Myanmar', 'USD', 'apac_mena', 0.05],
  ['NA', 'Namibia', 'ZAR', 'intl', 0.15],
  ['NR', 'Nauru', 'AUD', 'apac_mena', 0],
  ['NP', 'Nepal', 'INR', 'apac_mena', 0.13],
  ['NL', 'Netherlands', 'EUR', 'europe', 0.21],
  ['NZ', 'New Zealand', 'NZD', 'apac_mena', 0.15],
  ['NI', 'Nicaragua', 'USD', 'intl', 0.15],
  ['NE', 'Niger', 'USD', 'intl', 0.19],
  ['NG', 'Nigeria', 'NGN', 'intl', 0.075],
  ['MK', 'North Macedonia', 'EUR', 'europe', 0.18],
  ['NO', 'Norway', 'NOK', 'europe', 0.25],
  ['OM', 'Oman', 'OMR', 'apac_mena', 0.05],
  ['PK', 'Pakistan', 'PKR', 'apac_mena', 0.17],
  ['PW', 'Palau', 'USD', 'apac_mena', 0.04],
  ['PS', 'Palestine', 'ILS', 'apac_mena', 0.16],
  ['PA', 'Panama', 'USD', 'intl', 0.07],
  ['PG', 'Papua New Guinea', 'AUD', 'apac_mena', 0.1],
  ['PY', 'Paraguay', 'USD', 'intl', 0.1],
  ['PE', 'Peru', 'PEN', 'intl', 0.18],
  ['PH', 'Philippines', 'PHP', 'apac_mena', 0.12],
  ['PL', 'Poland', 'PLN', 'europe', 0.23],
  ['PT', 'Portugal', 'EUR', 'europe', 0.23],
  ['QA', 'Qatar', 'QAR', 'apac_mena', 0],
  ['RO', 'Romania', 'RON', 'europe', 0.19],
  ['RU', 'Russia', 'EUR', 'europe', 0.2],
  ['RW', 'Rwanda', 'USD', 'intl', 0.18],
  ['KN', 'Saint Kitts and Nevis', 'USD', 'intl', 0.17],
  ['LC', 'Saint Lucia', 'USD', 'intl', 0.125],
  ['VC', 'Saint Vincent and the Grenadines', 'USD', 'intl', 0.16],
  ['WS', 'Samoa', 'NZD', 'apac_mena', 0.15],
  ['SM', 'San Marino', 'EUR', 'europe', 0.17],
  ['ST', 'São Tomé and Príncipe', 'EUR', 'intl', 0.15],
  ['SA', 'Saudi Arabia', 'SAR', 'apac_mena', 0.15],
  ['SN', 'Senegal', 'USD', 'intl', 0.18],
  ['RS', 'Serbia', 'EUR', 'europe', 0.2],
  ['SC', 'Seychelles', 'USD', 'intl', 0.15],
  ['SL', 'Sierra Leone', 'USD', 'intl', 0.15],
  ['SG', 'Singapore', 'SGD', 'apac_mena', 0.09],
  ['SK', 'Slovakia', 'EUR', 'europe', 0.2],
  ['SI', 'Slovenia', 'EUR', 'europe', 0.22],
  ['SB', 'Solomon Islands', 'AUD', 'apac_mena', 0.1],
  ['SO', 'Somalia', 'USD', 'intl', 0.05],
  ['ZA', 'South Africa', 'ZAR', 'intl', 0.15],
  ['SS', 'South Sudan', 'USD', 'intl', 0.18],
  ['ES', 'Spain', 'EUR', 'europe', 0.21],
  ['LK', 'Sri Lanka', 'LKR', 'apac_mena', 0.18],
  ['SD', 'Sudan', 'USD', 'intl', 0.17],
  ['SR', 'Suriname', 'USD', 'intl', 0.1],
  ['SE', 'Sweden', 'SEK', 'europe', 0.25],
  ['CH', 'Switzerland', 'CHF', 'europe', 0.081],
  ['SY', 'Syria', 'USD', 'apac_mena', 0.05],
  ['TW', 'Taiwan', 'TWD', 'apac_mena', 0.05],
  ['TJ', 'Tajikistan', 'USD', 'apac_mena', 0.14],
  ['TZ', 'Tanzania', 'USD', 'intl', 0.18],
  ['TH', 'Thailand', 'THB', 'apac_mena', 0.07],
  ['TL', 'Timor-Leste', 'USD', 'apac_mena', 0.05],
  ['TG', 'Togo', 'USD', 'intl', 0.18],
  ['TO', 'Tonga', 'NZD', 'apac_mena', 0.15],
  ['TT', 'Trinidad and Tobago', 'USD', 'intl', 0.125],
  ['TN', 'Tunisia', 'EUR', 'intl', 0.19],
  ['TR', 'Türkiye', 'TRY', 'europe', 0.2],
  ['TM', 'Turkmenistan', 'USD', 'apac_mena', 0.15],
  ['TV', 'Tuvalu', 'AUD', 'apac_mena', 0.05],
  ['UG', 'Uganda', 'USD', 'intl', 0.18],
  ['UA', 'Ukraine', 'EUR', 'europe', 0.2],
  ['AE', 'United Arab Emirates', 'AED', 'apac_mena', 0.05],
  ['GB', 'United Kingdom', 'GBP', 'europe', 0.2],
  ['US', 'United States', 'USD', 'domestic', 0.0897],
  ['UY', 'Uruguay', 'USD', 'intl', 0.22],
  ['UZ', 'Uzbekistan', 'USD', 'apac_mena', 0.12],
  ['VU', 'Vanuatu', 'AUD', 'apac_mena', 0.15],
  ['VA', 'Vatican City', 'EUR', 'europe', 0],
  ['VE', 'Venezuela', 'USD', 'intl', 0.16],
  ['VN', 'Vietnam', 'VND', 'apac_mena', 0.1],
  ['YE', 'Yemen', 'USD', 'apac_mena', 0.05],
  ['ZM', 'Zambia', 'USD', 'intl', 0.16],
  ['ZW', 'Zimbabwe', 'USD', 'intl', 0.15],
];

export function countryCodeToFlag(code: string): string {
  const clean = code.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(clean)) return '🌐';
  return String.fromCodePoint(
    0x1f1e6 + clean.charCodeAt(0) - 65,
    0x1f1e6 + clean.charCodeAt(1) - 65
  );
}

export const COUNTRY_LIST: CountryInfo[] = RAW_COUNTRIES.map(
  ([code, name, currency, zone, taxRate]) => ({
    code,
    name,
    flag: countryCodeToFlag(code),
    currency: CURRENCIES[currency] ? currency : 'USD',
    zone,
    taxRate,
  })
);

const COUNTRY_MAP = new Map<string, CountryInfo>(COUNTRY_LIST.map((c) => [c.code, c]));

export function getCountryByCode(code?: string | null): CountryInfo {
  const upper = (code || 'US').trim().toUpperCase();
  return COUNTRY_MAP.get(upper) || COUNTRY_MAP.get('US')!;
}

export function getCurrencyInfo(code?: string | null): CurrencyInfo {
  const upper = (code || 'USD').trim().toUpperCase();
  return CURRENCIES[upper] || CURRENCIES.USD;
}

export function convertUsdToCurrency(usdAmount: number, currencyCode?: string | null): number {
  const info = getCurrencyInfo(currencyCode);
  const converted = usdAmount * info.rateFromUsd;
  const factor = Math.pow(10, info.decimals);
  return Math.round((converted + Number.EPSILON) * factor) / factor;
}

export function formatMoney(usdAmount: number, currencyCode?: string | null): string {
  const info = getCurrencyInfo(currencyCode);
  const converted = convertUsdToCurrency(usdAmount, info.code);
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: info.code,
      minimumFractionDigits: info.decimals,
      maximumFractionDigits: info.decimals,
    })
      .format(converted)
      .replace(/[\u00A0\u202F]+/g, ' ');
  } catch {
    return `${info.symbol}${converted.toFixed(info.decimals)}`;
  }
}

export function formatMoneyParts(
  usdAmount: number,
  currencyCode?: string | null
): { prefix: string; amount: string; code: string; full: string } {
  const info = getCurrencyInfo(currencyCode);
  const full = formatMoney(usdAmount, info.code);
  const match = /^([^\d-]+?)\s*(-?[\d,.]+)$/.exec(full.trim());
  if (match) {
    return {
      prefix: match[1].trim(),
      amount: match[2].trim(),
      code: info.code,
      full,
    };
  }
  return {
    prefix: info.symbol.trim(),
    amount: convertUsdToCurrency(usdAmount, info.code).toFixed(info.decimals),
    code: info.code,
    full,
  };
}

const TIMEZONE_TO_COUNTRY: Record<string, string> = {
  'America/New_York': 'US',
  'America/Los_Angeles': 'US',
  'America/Chicago': 'US',
  'America/Denver': 'US',
  'America/Toronto': 'CA',
  'America/Vancouver': 'CA',
  'America/Mexico_City': 'MX',
  'America/Sao_Paulo': 'BR',
  'Europe/London': 'GB',
  'Europe/Paris': 'FR',
  'Europe/Berlin': 'DE',
  'Europe/Rome': 'IT',
  'Europe/Madrid': 'ES',
  'Europe/Amsterdam': 'NL',
  'Europe/Zurich': 'CH',
  'Europe/Stockholm': 'SE',
  'Europe/Oslo': 'NO',
  'Europe/Copenhagen': 'DK',
  'Europe/Warsaw': 'PL',
  'Europe/Istanbul': 'TR',
  'Asia/Karachi': 'PK',
  'Asia/Dubai': 'AE',
  'Asia/Riyadh': 'SA',
  'Asia/Doha': 'QA',
  'Asia/Kolkata': 'IN',
  'Asia/Calcutta': 'IN',
  'Asia/Dhaka': 'BD',
  'Asia/Tokyo': 'JP',
  'Asia/Seoul': 'KR',
  'Asia/Shanghai': 'CN',
  'Asia/Singapore': 'SG',
  'Asia/Hong_Kong': 'HK',
  'Asia/Bangkok': 'TH',
  'Asia/Jakarta': 'ID',
  'Asia/Manila': 'PH',
  'Asia/Kuala_Lumpur': 'MY',
  'Australia/Sydney': 'AU',
  'Australia/Melbourne': 'AU',
  'Pacific/Auckland': 'NZ',
  'Africa/Cairo': 'EG',
  'Africa/Johannesburg': 'ZA',
  'Africa/Lagos': 'NG',
  'Africa/Nairobi': 'KE',
};

export function detectCountryFromHints(params: {
  geoCountry?: string | null;
  acceptLanguage?: string | null;
  timeZone?: string | null;
}): CountryInfo {
  if (params.geoCountry) {
    const clean = params.geoCountry.trim().toUpperCase();
    if (COUNTRY_MAP.has(clean)) {
      return COUNTRY_MAP.get(clean)!;
    }
  }
  if (params.timeZone && TIMEZONE_TO_COUNTRY[params.timeZone]) {
    return getCountryByCode(TIMEZONE_TO_COUNTRY[params.timeZone]);
  }
  if (params.acceptLanguage) {
    const match = /[-_]([A-Z]{2})\b/i.exec(params.acceptLanguage);
    if (match) {
      const code = match[1].toUpperCase();
      if (COUNTRY_MAP.has(code)) {
        return COUNTRY_MAP.get(code)!;
      }
    }
  }
  return getCountryByCode('US');
}

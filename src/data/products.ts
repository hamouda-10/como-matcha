export type SizeKey = 'S' | 'M' | 'L';

export interface Cup3DTheme {
  pureeColor: string;
  pureeDark: string;
  milkColor: string;
  swirlColor: string;
  cloudBase: string;
  cloudDust: string;
  strawPrimary: string;
  strawSecondary: string;
  labelBg: string;
  labelInk: string;
  labelSubtitle: string;
  garnishColor: string;
}

export interface Product {
  id: string;
  nameAr: string;
  shortNameAr: string;
  category: 'matcha' | 'berry' | 'special';
  categoryLabelAr: string;
  descriptionAr: string;
  storyTagAr?: string;
  ingredientsAr: string[];
  calories: number;
  caffeineLabelAr: string;
  rating: number;
  reviewCount: number;
  prices: Record<SizeKey, number>;
  image: string;
  cupTheme: Cup3DTheme;
}

export interface MilkOption {
  id: string;
  labelAr: string;
  extraEgp: number;
}

export interface SweetnessOption {
  id: string;
  labelAr: string;
}

export interface ToppingOption {
  id: string;
  labelAr: string;
  extraEgp: number;
}

export interface CartItem {
  cartKey: string;
  productId: string;
  nameAr: string;
  image: string;
  size: SizeKey;
  milkId: string;
  milkLabelAr: string;
  sweetnessId: string;
  sweetnessLabelAr: string;
  toppingIds: string[];
  toppingLabelsAr: string[];
  unitPrice: number;
  quantity: number;
}

export interface Governorate {
  id: string;
  nameAr: string;
  deliveryFee: number;
  etaAr: string;
}

export type PaymentMethodId = 'instapay' | 'wallet' | 'card' | 'cod';

export const FREE_DELIVERY_THRESHOLD = 350;

export const SIZE_LABELS: Record<SizeKey, { shortAr: string; volumeAr: string; code: SizeKey }> = {
  S: { shortAr: 'صغير', volumeAr: '٣٥٠ مل', code: 'S' },
  M: { shortAr: 'وسط', volumeAr: '٤٧٠ مل', code: 'M' },
  L: { shortAr: 'كبير', volumeAr: '٦٠٠ مل', code: 'L' },
};

export const MILK_OPTIONS: MilkOption[] = [
  { id: 'whole', labelAr: 'حليب طازج كامل الدسم', extraEgp: 0 },
  { id: 'oat', labelAr: 'حليب شوفان عضوي', extraEgp: 25 },
  { id: 'almond', labelAr: 'حليب لوز محمّص', extraEgp: 25 },
  { id: 'coconut', labelAr: 'حليب جوز هند كريمي', extraEgp: 20 },
];

export const SWEETNESS_OPTIONS: SweetnessOption[] = [
  { id: 'balanced', labelAr: 'حلاوة متوازنة (موصى به)' },
  { id: 'light', labelAr: 'سكر خفيف (٥٠٪)' },
  { id: 'none', labelAr: 'بدون سكر مضاف' },
];

export const TOPPING_OPTIONS: ToppingOption[] = [
  { id: 'extra_cloud', labelAr: 'سحابة ماتشا إضافية', extraEgp: 30 },
  { id: 'fresh_strawberry', labelAr: 'قطع فراولة طازجة', extraEgp: 20 },
  { id: 'boba', labelAr: 'لآلئ بوبا التابيوكا', extraEgp: 25 },
  { id: 'pistachio_crumble', labelAr: 'رشة فستق محمّص', extraEgp: 25 },
];

export const GOVERNORATES: Governorate[] = [
  { id: 'cairo', nameAr: 'القاهرة (المعادي، الزمالك، مصر الجديدة، مدينة نصر)', deliveryFee: 35, etaAr: '٣٠ – ٤٥ دقيقة' },
  { id: 'new_cairo', nameAr: 'التجمع الخامس والقاهرة الجديدة', deliveryFee: 40, etaAr: '٣٥ – ٥٠ دقيقة' },
  { id: 'giza', nameAr: 'الجيزة (المهندسين، الدقي، الهرم)', deliveryFee: 35, etaAr: '٣٠ – ٤٥ دقيقة' },
  { id: 'zayed', nameAr: 'الشيخ زايد و٦ أكتوبر', deliveryFee: 45, etaAr: '٤٠ – ٥٥ دقيقة' },
  { id: 'alex', nameAr: 'الإسكندرية', deliveryFee: 50, etaAr: '٤٥ – ٦٠ دقيقة' },
  { id: 'delta', nameAr: 'المنصورة وطنطا ومدن الدلتا', deliveryFee: 60, etaAr: 'توصيل مبرد في نفس اليوم' },
];

export const PRODUCTS: Product[] = [
  {
    id: 'kumo-matcha-strawberry',
    nameAr: 'كومو ماتشا فراولة كلاود',
    shortNameAr: 'ماتشا فراولة',
    category: 'matcha',
    categoryLabelAr: 'سحابة الماتشا',
    storyTagAr: 'الأكثر مبيعاً',
    descriptionAr:
      'طبقات من حليب الفراولة الطبيعية المهروسة يعلوها سحابة مخملية من الماتشا اليابانية الاحتفالية المخفوقة يدوياً.',
    ingredientsAr: ['ماتشا أوجي احتفالية', 'بيوريه فراولة طازج', 'حليب مثلج بارد', 'كريمة سحابة مخفوقة'],
    calories: 215,
    caffeineLabelAr: 'كافيين ناعم ٦٥ ملجم',
    rating: 4.9,
    reviewCount: 418,
    prices: { S: 125, M: 145, L: 170 },
    image: '/src/assets/images/kumo_matcha_strawberry_1796398936986.jpg',
    cupTheme: {
      pureeColor: '#C82348',
      pureeDark: '#8F1230',
      milkColor: '#FBCAD7',
      swirlColor: '#E55B7E',
      cloudBase: '#77A844',
      cloudDust: '#537E2A',
      strawPrimary: '#EE7C9D',
      strawSecondary: '#FFF7F9',
      labelBg: '#FFF0F3',
      labelInk: '#7A1F3D',
      labelSubtitle: 'ماتشا فراولة',
      garnishColor: '#D62848',
    },
  },
  {
    id: 'kumo-matcha-mango',
    nameAr: 'كومو ماتشا مانجو استوائي',
    shortNameAr: 'ماتشا مانجو',
    category: 'matcha',
    categoryLabelAr: 'سحابة الماتشا',
    storyTagAr: 'إصدار الموسم',
    descriptionAr:
      'بيوريه مانجو إسماعيلاوي ذهبي ناضج مع حليب بارد وسحابة ماتشا خضراء منعشة بمذاق صيفي لا يُقاوم.',
    ingredientsAr: ['ماتشا يابانية فاخرة', 'مانجو عويس طبيعي', 'حليب مبرد', 'فوم ماتشا كريمي'],
    calories: 230,
    caffeineLabelAr: 'كافيين ناعم ٦٥ ملجم',
    rating: 4.9,
    reviewCount: 274,
    prices: { S: 135, M: 155, L: 180 },
    image: '/src/assets/images/kumo_matcha_mango_1796398938798.jpg',
    cupTheme: {
      pureeColor: '#F4A61D',
      pureeDark: '#C97A08',
      milkColor: '#FFF7E8',
      swirlColor: '#F8C652',
      cloudBase: '#72A63F',
      cloudDust: '#4D7825',
      strawPrimary: '#E3A93A',
      strawSecondary: '#FFFBF2',
      labelBg: '#FFF9EC',
      labelInk: '#6B4210',
      labelSubtitle: 'ماتشا مانجو',
      garnishColor: '#F59E0B',
    },
  },
  {
    id: 'kumo-blueberry-matcha',
    nameAr: 'كومو توت أزرق وماتشا',
    shortNameAr: 'توت وماتشا',
    category: 'matcha',
    categoryLabelAr: 'سحابة الماتشا',
    descriptionAr:
      'كومبوت التوت الأزرق البري الممزوج بحليب مخملي بنفسجي ناعم وتاج كثيف من سحابة الماتشا الفاخرة.',
    ingredientsAr: ['توت أزرق بري مطهو', 'ماتشا أوجي أصلية', 'حليب بارد حريري', 'كريمة فانيليا خفيفة'],
    calories: 225,
    caffeineLabelAr: 'كافيين ناعم ٦٥ ملجم',
    rating: 4.8,
    reviewCount: 196,
    prices: { S: 140, M: 160, L: 185 },
    image: '/src/assets/images/kumo_blueberry_matcha_1796398939770.jpg',
    cupTheme: {
      pureeColor: '#5B348E',
      pureeDark: '#3A1C63',
      milkColor: '#E5D8F6',
      swirlColor: '#8B62BE',
      cloudBase: '#87B558',
      cloudDust: '#598232',
      strawPrimary: '#9E7AC8',
      strawSecondary: '#FAF7FF',
      labelBg: '#F6F0FF',
      labelInk: '#4B2878',
      labelSubtitle: 'توت وماتشا',
      garnishColor: '#5B348E',
    },
  },
  {
    id: 'kumo-pink-berry-vanilla',
    nameAr: 'كومو بينك بيري فانيليا',
    shortNameAr: 'بينك بيري',
    category: 'berry',
    categoryLabelAr: 'فواكه وتوت',
    storyTagAr: 'خالٍ من الكافيين',
    descriptionAr:
      'مزيج التوت الأحمر والفراولة المهروسة مع حليب وردي بارد يعلوه سحابة فانيليا مدغشقر الطبيعية الفاخرة.',
    ingredientsAr: ['توت أحمر وفراولة', 'فانيليا مدغشقر طبيعية', 'حليب مثلج', 'سحابة كريمة بيضاء'],
    calories: 240,
    caffeineLabelAr: 'خالٍ من الكافيين',
    rating: 4.9,
    reviewCount: 312,
    prices: { S: 115, M: 135, L: 160 },
    image: '/src/assets/images/kumo_pink_berry_vanilla_1796398940013.jpg',
    cupTheme: {
      pureeColor: '#A91B47',
      pureeDark: '#720C2C',
      milkColor: '#FDE0EA',
      swirlColor: '#DF4F7C',
      cloudBase: '#FFFDF7',
      cloudDust: '#E8DEC8',
      strawPrimary: '#C93565',
      strawSecondary: '#FFF5F8',
      labelBg: '#FFF0F5',
      labelInk: '#7A1F3D',
      labelSubtitle: 'بينك بيري',
      garnishColor: '#BE185D',
    },
  },
  {
    id: 'kumo-pistachio-matcha',
    nameAr: 'كومو ماتشا بيستاشيو كريمي',
    shortNameAr: 'ماتشا بيستاشيو',
    category: 'special',
    categoryLabelAr: 'خلطات خاصة',
    storyTagAr: 'إصدار خاص',
    descriptionAr:
      'كريمة الفستق الحلبي المحمص بتموجات الماتشا الزمردية وفوم بيستاشيو مخملي مرشوش بفتات الفستق المقرمش.',
    ingredientsAr: ['كريمة فستق حلبي ١٠٠٪', 'ماتشا أوجي يابانية', 'حليب كامل الدسم', 'فستق مجروش محمص'],
    calories: 285,
    caffeineLabelAr: 'كافيين ناعم ٦٠ ملجم',
    rating: 5.0,
    reviewCount: 229,
    prices: { S: 155, M: 175, L: 205 },
    image: '/src/assets/images/kumo_pistachio_matcha_1796398942585.jpg',
    cupTheme: {
      pureeColor: '#487A30',
      pureeDark: '#2E561D',
      milkColor: '#E8EBD5',
      swirlColor: '#76A654',
      cloudBase: '#AFC98B',
      cloudDust: '#75964C',
      strawPrimary: '#769B49',
      strawSecondary: '#F8FAF2',
      labelBg: '#F4F8EC',
      labelInk: '#365221',
      labelSubtitle: 'بيستاشيو ماتشا',
      garnishColor: '#7FA84B',
    },
  },
  {
    id: 'kumo-strawberry-taro',
    nameAr: 'كومو فراولة تارو حريري',
    shortNameAr: 'فراولة تارو',
    category: 'special',
    categoryLabelAr: 'خلطات خاصة',
    descriptionAr:
      'حليب التارو الآسيوي الليلكي الحريري فوق طبقة كومبوت الفراولة الحمراء، متوّج بسحابة كريمة فراولة ناعمة.',
    ingredientsAr: ['تارو طبيعي فاخر', 'كومبوت فراولة طازجة', 'سحابة كريمة فراولة', 'حليب بارد'],
    calories: 250,
    caffeineLabelAr: 'خالٍ من الكافيين',
    rating: 4.8,
    reviewCount: 164,
    prices: { S: 130, M: 150, L: 175 },
    image: '/src/assets/images/kumo_strawberry_taro_1796398950760.jpg',
    cupTheme: {
      pureeColor: '#C2274B',
      pureeDark: '#871530',
      milkColor: '#D6C4EA',
      swirlColor: '#B89BD8',
      cloudBase: '#FAD5DF',
      cloudDust: '#E69FB2',
      strawPrimary: '#E89EB2',
      strawSecondary: '#FFF8FA',
      labelBg: '#FFF0F5',
      labelInk: '#6B2452',
      labelSubtitle: 'فراولة تارو',
      garnishColor: '#D62848',
    },
  },
];

export function formatEgp(amount: number): string {
  return `${Math.round(amount).toLocaleString('ar-EG')} ج.م`;
}

export function formatNumberAr(num: number): string {
  return num.toLocaleString('ar-EG');
}

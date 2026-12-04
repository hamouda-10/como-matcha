import { useMemo, useState } from 'react';
import {
  Check,
  CreditCard,
  Eye,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Star,
  Truck,
  X,
} from 'lucide-react';
import {
  FREE_DELIVERY_THRESHOLD,
  MILK_OPTIONS,
  PRODUCTS,
  SIZE_LABELS,
  SWEETNESS_OPTIONS,
  TOPPING_OPTIONS,
  formatEgp,
  formatNumberAr,
  type Product,
  type SizeKey,
} from '../data/products';

interface ShopSectionProps {
  active3DProductId: string;
  onPreview3D: (product: Product) => void;
  onAddToCart: (payload: {
    product: Product;
    size: SizeKey;
    milkId: string;
    sweetnessId: string;
    toppingIds: string[];
    quantity: number;
  }) => void;
}

type CategoryFilter = 'all' | 'matcha' | 'berry' | 'special';

export function ShopSection({
  active3DProductId,
  onPreview3D,
  onAddToCart,
}: ShopSectionProps) {
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const [customizingProduct, setCustomizingProduct] = useState<Product | null>(null);

  // Customizer modal state
  const [customSize, setCustomSize] = useState<SizeKey>('M');
  const [customMilk, setCustomMilk] = useState<string>('whole');
  const [customSweetness, setCustomSweetness] = useState<string>('balanced');
  const [customToppings, setCustomToppings] = useState<string[]>([]);
  const [customQty, setCustomQty] = useState<number>(1);
  const [justAddedId, setJustAddedId] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const list =
      category === 'all' ? [...PRODUCTS] : PRODUCTS.filter((p) => p.category === category);
    if (sortBy === 'price-asc') {
      list.sort((a, b) => a.prices.M - b.prices.M);
    } else if (sortBy === 'price-desc') {
      list.sort((a, b) => b.prices.M - a.prices.M);
    }
    return list;
  }, [category, sortBy]);

  const openCustomizer = (product: Product) => {
    setCustomizingProduct(product);
    setCustomSize('M');
    setCustomMilk('whole');
    setCustomSweetness('balanced');
    setCustomToppings([]);
    setCustomQty(1);
  };

  const handleQuickAdd = (product: Product) => {
    onAddToCart({
      product,
      size: 'M',
      milkId: 'whole',
      sweetnessId: 'balanced',
      toppingIds: [],
      quantity: 1,
    });
    setJustAddedId(product.id);
    window.setTimeout(() => setJustAddedId((curr) => (curr === product.id ? null : curr)), 1500);
  };

  const toggleTopping = (id: string) => {
    setCustomToppings((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const customUnitPrice = useMemo(() => {
    if (!customizingProduct) return 0;
    const base = customizingProduct.prices[customSize];
    const milkExtra = MILK_OPTIONS.find((m) => m.id === customMilk)?.extraEgp ?? 0;
    const toppingsExtra = customToppings.reduce(
      (sum, tid) => sum + (TOPPING_OPTIONS.find((t) => t.id === tid)?.extraEgp ?? 0),
      0,
    );
    return base + milkExtra + toppingsExtra;
  }, [customizingProduct, customSize, customMilk, customToppings]);

  const submitCustomizer = () => {
    if (!customizingProduct) return;
    onAddToCart({
      product: customizingProduct,
      size: customSize,
      milkId: customMilk,
      sweetnessId: customSweetness,
      toppingIds: customToppings,
      quantity: customQty,
    });
    setCustomizingProduct(null);
  };

  const categories: Array<{ id: CategoryFilter; label: string }> = [
    { id: 'all', label: 'جميع المشروبات' },
    { id: 'matcha', label: 'سحابة الماتشا' },
    { id: 'berry', label: 'فواكه وتوت' },
    { id: 'special', label: 'خلطات خاصة' },
  ];

  return (
    <section
      id="shop"
      className="relative w-full bg-[#FFF5F7] text-[#4A1B2C] pt-24 pb-28 px-5 sm:px-8 lg:px-14"
      style={{ zIndex: 7 }}
    >
      {/* Top curved transition band from Kumo pink stage into cream boutique store */}
      <div
        className="pointer-events-none absolute top-0 left-0 right-0 h-14 -translate-y-full overflow-hidden"
        aria-hidden="true"
      >
        <svg viewBox="0 0 1440 80" preserveAspectRatio="none" className="w-full h-full">
          <path
            d="M0,44 C360,88 1080,0 1440,48 L1440,80 L0,80 Z"
            fill="#FFF5F7"
          />
        </svg>
      </div>

      <div className="max-w-7xl mx-auto">
        {/* Section header & filters */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-10 border-b border-[#4A1B2C]/12">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-[#C9476E] mb-3">
              متجر كومو الرسمي · توصيل مبرد في مصر
            </p>
            <h2
              className="font-ruqaa text-4xl sm:text-5xl lg:text-6xl leading-[1.2] text-[#4A1B2C] mb-4"
              style={{ textWrap: 'balance' }}
            >
              قائمة سحابات كومو المثلجة
            </h2>
            <p className="text-base sm:text-lg text-[#4A1B2C]/80 leading-relaxed">
              كل كوب يُحضّر طازجاً لحظة الطلب بماتشا أوجي اليابانية الأصلية وفواكه مصرية طبيعية. اختر
              نكهتك المفضلة أو عاينها ثلاثية الأبعاد قبل إضافتها لسلتك.
            </p>
          </div>

          {/* Interactive category filter bar & sort */}
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div
              className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#F4A3B8]/25 border border-[#4A1B2C]/10"
              role="tablist"
              aria-label="تصنيفات المشروبات"
            >
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={category === cat.id}
                  onClick={() => setCategory(cat.id)}
                  className={`px-4 py-2.5 text-sm font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    category === cat.id
                      ? 'bg-[#4A1B2C] text-white'
                      : 'text-[#4A1B2C]/80 hover:text-[#4A1B2C] hover:bg-white/60'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <select
              aria-label="ترتيب المنتجات"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="px-4 py-2.5 rounded-xl bg-white border border-[#4A1B2C]/15 text-sm font-semibold text-[#4A1B2C] focus:outline-none focus:ring-2 focus:ring-[#C9476E] cursor-pointer"
            >
              <option value="featured">الأكثر طلباً</option>
              <option value="price-asc">السعر: من الأقل للأعلى</option>
              <option value="price-desc">السعر: من الأعلى للأقل</option>
            </select>
          </div>
        </div>

        {/* Product Catalog Grid (3-column desktop, uniform 4:3 imagery, zero pill spam) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 lg:gap-8 mt-12">
          {filteredProducts.map((product) => {
            const is3DActive = product.id === active3DProductId;
            const isAdded = justAddedId === product.id;

            return (
              <article
                key={product.id}
                className="group flex flex-col bg-white rounded-3xl overflow-hidden border border-[#4A1B2C]/10 transition-transform duration-300 hover:-translate-y-1 shadow-[0_14px_34px_-22px_rgba(74,27,44,0.28)]"
              >
                {/* Product Photography (4:3 uniform) */}
                <div className="relative aspect-[4/3] w-full bg-[#F8E9EE] overflow-hidden">
                  <img
                    src={product.image}
                    alt={product.nameAr}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />

                  {/* Subtle top-right action to inspect flavor in the live 3D stage */}
                  <button
                    type="button"
                    onClick={() => onPreview3D(product)}
                    className={`absolute top-3.5 left-3.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      is3DActive
                        ? 'bg-[#4A1B2C] text-white'
                        : 'bg-[#FFF5F7]/92 text-[#4A1B2C] hover:bg-[#4A1B2C] hover:text-white'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{is3DActive ? 'معروض ٣D الآن' : 'معاينة ٣D'}</span>
                  </button>
                </div>

                {/* Clean Card Body */}
                <div className="flex flex-col flex-1 p-6">
                  {/* Clean unboxed metadata row with middot separators */}
                  <div className="flex items-center flex-wrap gap-2 text-xs font-semibold text-[#4A1B2C]/65 mb-2">
                    <span>{product.categoryLabelAr}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#C9476E]">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      <span className="tabular-nums">{product.rating.toFixed(1)}</span>
                    </span>
                    {product.storyTagAr && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#4A1B2C] font-bold">{product.storyTagAr}</span>
                      </>
                    )}
                  </div>

                  {/* Ruq'ah Title */}
                  <h3 className="font-ruqaa text-2xl sm:text-[26px] leading-snug text-[#4A1B2C] mb-2">
                    {product.nameAr}
                  </h3>

                  <p className="text-sm text-[#4A1B2C]/75 leading-relaxed mb-5 flex-1">
                    {product.descriptionAr}
                  </p>

                  {/* Nutrition & Size Price Preview */}
                  <div className="flex items-baseline justify-between gap-3 pt-4 border-t border-[#4A1B2C]/10 mb-5">
                    <div>
                      <span className="text-xs text-[#4A1B2C]/60 block">السعر (حجم وسط)</span>
                      <span className="font-ruqaa text-2xl text-[#4A1B2C] tabular-nums">
                        {formatEgp(product.prices.M)}
                      </span>
                    </div>
                    <div className="text-xs text-[#4A1B2C]/65 text-left tabular-nums">
                      <div>
                        S {formatNumberAr(product.prices.S)} · L {formatNumberAr(product.prices.L)} ج.م
                      </div>
                      <div className="mt-0.5">{product.caffeineLabelAr}</div>
                    </div>
                  </div>

                  {/* Action Row */}
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleQuickAdd(product)}
                      className={`flex-1 inline-flex items-center justify-center gap-2 h-12 px-4 rounded-2xl text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        isAdded
                          ? 'bg-[#3F7A38] text-white'
                          : 'bg-[#4A1B2C] text-white hover:bg-[#64253C]'
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>تمت الإضافة للسلة</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4" />
                          <span>إضافة سريعة</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => openCustomizer(product)}
                      className="inline-flex items-center justify-center gap-1.5 h-12 px-4 rounded-2xl border border-[#4A1B2C]/20 text-sm font-bold text-[#4A1B2C] hover:bg-[#F4A3B8]/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <SlidersHorizontal className="w-4 h-4" />
                      <span>تخصيص</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Local Egyptian Payment & Cold Delivery Trust Strip */}
        <div className="mt-20 pt-14 border-t border-[#4A1B2C]/12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-2xl bg-[#F4A3B8]/30 text-[#4A1B2C] flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-ruqaa text-xl text-[#4A1B2C] mb-1">توصيل مبرد خلال ٤٥ دقيقة</h4>
                <p className="text-sm text-[#4A1B2C]/75 leading-relaxed">
                  شحن مجاني للطلبات فوق {formatEgp(FREE_DELIVERY_THRESHOLD)} بعبوات عازلة للحفاظ على
                  السحابة والثلج.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-2xl bg-[#F4A3B8]/30 text-[#4A1B2C] flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-ruqaa text-xl text-[#4A1B2C] mb-1">إنستا باي وفودافون كاش</h4>
                <p className="text-sm text-[#4A1B2C]/75 leading-relaxed">
                  تحويل لحظي مباشر عبر InstaPay أو جميع المحافظ الإلكترونية المصرية بالجنيه المصري.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-2xl bg-[#F4A3B8]/30 text-[#4A1B2C] flex items-center justify-center shrink-0">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-ruqaa text-xl text-[#4A1B2C] mb-1">ميزة · فيزا · ماستركارد</h4>
                <p className="text-sm text-[#4A1B2C]/75 leading-relaxed">
                  دفع إلكتروني آمن ومشفر بالكامل لبطاقات البنوك المصرية المحلية بدون رسوم إضافية.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-2xl bg-[#F4A3B8]/30 text-[#4A1B2C] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-ruqaa text-xl text-[#4A1B2C] mb-1">الدفع عند الاستلام</h4>
                <p className="text-sm text-[#4A1B2C]/75 leading-relaxed">
                  ادفع نقداً أو ببطاقتك على ماكينة المندوب عند استلام مشروباتك طازجة ومثلجة.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Product Customization Modal */}
      {customizingProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#4A1B2C]/55"
          role="dialog"
          aria-modal="true"
          aria-labelledby="customizer-title"
          onClick={() => setCustomizingProduct(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#FFF5F7] text-[#4A1B2C] rounded-3xl shadow-2xl border border-[#4A1B2C]/15"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header with photo */}
            <div className="flex items-center justify-between gap-4 p-5 sm:p-6 border-b border-[#4A1B2C]/10 bg-white">
              <div className="flex items-center gap-4 min-w-0">
                <img
                  src={customizingProduct.image}
                  alt={customizingProduct.nameAr}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-[#4A1B2C]/10"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#C9476E]">تخصيص مشروبك</p>
                  <h3 id="customizer-title" className="font-ruqaa text-2xl text-[#4A1B2C] truncate">
                    {customizingProduct.nameAr}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                aria-label="إغلاق نافذة التخصيص"
                onClick={() => setCustomizingProduct(null)}
                className="w-10 h-10 rounded-full bg-[#F4A3B8]/25 hover:bg-[#F4A3B8]/45 flex items-center justify-center text-[#4A1B2C] cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-6">
              {/* Size selection */}
              <div>
                <h4 className="font-bold text-sm text-[#4A1B2C] mb-3">اختر الحجم</h4>
                <div className="grid grid-cols-3 gap-3">
                  {(['S', 'M', 'L'] as SizeKey[]).map((sz) => {
                    const active = customSize === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setCustomSize(sz)}
                        className={`p-3.5 rounded-2xl border text-center transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#4A1B2C] text-white border-[#4A1B2C]'
                            : 'bg-white text-[#4A1B2C] border-[#4A1B2C]/15 hover:border-[#4A1B2C]/40'
                        }`}
                      >
                        <div className="font-ruqaa text-lg">{SIZE_LABELS[sz].shortAr}</div>
                        <div className={`text-xs mt-0.5 ${active ? 'text-white/80' : 'text-[#4A1B2C]/60'}`}>
                          {SIZE_LABELS[sz].volumeAr}
                        </div>
                        <div className="text-sm font-bold mt-1.5 tabular-nums">
                          {formatEgp(customizingProduct.prices[sz])}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Milk options */}
              <div>
                <h4 className="font-bold text-sm text-[#4A1B2C] mb-3">نوع الحليب</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {MILK_OPTIONS.map((milk) => {
                    const active = customMilk === milk.id;
                    return (
                      <button
                        key={milk.id}
                        type="button"
                        onClick={() => setCustomMilk(milk.id)}
                        className={`flex items-center justify-between px-4 py-3 rounded-2xl border text-sm font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#4A1B2C] text-white border-[#4A1B2C]'
                            : 'bg-white text-[#4A1B2C] border-[#4A1B2C]/15 hover:border-[#4A1B2C]/40'
                        }`}
                      >
                        <span>{milk.labelAr}</span>
                        <span className={`text-xs tabular-nums ${active ? 'text-white/85' : 'text-[#C9476E]'}`}>
                          {milk.extraEgp > 0 ? `+${formatEgp(milk.extraEgp)}` : 'مجاني'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Sweetness */}
              <div>
                <h4 className="font-bold text-sm text-[#4A1B2C] mb-3">درجة الحلاوة</h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {SWEETNESS_OPTIONS.map((sw) => {
                    const active = customSweetness === sw.id;
                    return (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => setCustomSweetness(sw.id)}
                        className={`px-3.5 py-3 rounded-2xl border text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#4A1B2C] text-white border-[#4A1B2C]'
                            : 'bg-white text-[#4A1B2C] border-[#4A1B2C]/15 hover:border-[#4A1B2C]/40'
                        }`}
                      >
                        {sw.labelAr}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Extras / Toppings */}
              <div>
                <h4 className="font-bold text-sm text-[#4A1B2C] mb-3">إضافات مميزة (اختياري)</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {TOPPING_OPTIONS.map((top) => {
                    const checked = customToppings.includes(top.id);
                    return (
                      <button
                        key={top.id}
                        type="button"
                        onClick={() => toggleTopping(top.id)}
                        className={`flex items-center justify-between px-4 py-3 rounded-2xl border text-sm font-semibold transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#F4A3B8]/35 text-[#4A1B2C] border-[#4A1B2C]'
                            : 'bg-white text-[#4A1B2C] border-[#4A1B2C]/15 hover:border-[#4A1B2C]/40'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <span
                            className={`w-4 h-4 rounded flex items-center justify-center border ${
                              checked ? 'bg-[#4A1B2C] border-[#4A1B2C] text-white' : 'border-[#4A1B2C]/35'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3" />}
                          </span>
                          <span>{top.labelAr}</span>
                        </span>
                        <span className="text-xs font-bold text-[#C9476E] tabular-nums">
                          +{formatEgp(top.extraEgp)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Sticky bottom confirmation bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6 border-t border-[#4A1B2C]/10 bg-white">
              <div className="inline-flex items-center gap-3">
                <button
                  type="button"
                  aria-label="تقليل الكمية"
                  onClick={() => setCustomQty((q) => Math.max(1, q - 1))}
                  className="w-10 h-10 rounded-full bg-[#4A1B2C] text-white font-bold text-lg flex items-center justify-center cursor-pointer"
                >
                  −
                </button>
                <span className="w-8 text-center font-bold text-lg tabular-nums">
                  {formatNumberAr(customQty)}
                </span>
                <button
                  type="button"
                  aria-label="زيادة الكمية"
                  onClick={() => setCustomQty((q) => Math.min(9, q + 1))}
                  className="w-10 h-10 rounded-full bg-[#4A1B2C] text-white font-bold text-lg flex items-center justify-center cursor-pointer"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={submitCustomizer}
                className="flex-1 sm:flex-initial min-w-[220px] h-12 px-7 rounded-2xl bg-[#4A1B2C] hover:bg-[#64253C] text-white font-bold text-sm sm:text-base transition-colors flex items-center justify-between gap-4 cursor-pointer"
              >
                <span>إضافة للسلة</span>
                <span className="font-ruqaa text-xl tabular-nums">
                  {formatEgp(customUnitPrice * customQty)}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

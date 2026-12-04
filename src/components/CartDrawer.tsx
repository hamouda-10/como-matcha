import { useState } from 'react';
import { ArrowLeft, ShoppingBag, Tag, Trash2, Truck, X } from 'lucide-react';
import {
  FREE_DELIVERY_THRESHOLD,
  SIZE_LABELS,
  formatEgp,
  formatNumberAr,
  type CartItem,
} from '../data/products';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  promoCode: string;
  discountPercent: number;
  onClose: () => void;
  onUpdateQty: (cartKey: string, delta: number) => void;
  onRemove: (cartKey: string) => void;
  onApplyPromo: (code: string) => { ok: boolean; message: string };
  onClearPromo: () => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  items,
  promoCode,
  discountPercent,
  onClose,
  onUpdateQty,
  onRemove,
  onApplyPromo,
  onClearPromo,
  onCheckout,
}: CartDrawerProps) {
  const [promoInput, setPromoInput] = useState(promoCode);
  const [promoFeedback, setPromoFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - afterDiscount);
  const freeProgress = Math.min(100, (afterDiscount / FREE_DELIVERY_THRESHOLD) * 100);

  const handlePromoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onApplyPromo(promoInput.trim());
    setPromoFeedback({ ok: res.ok, text: res.message });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#4A1B2C]/55"
      role="dialog"
      aria-modal="true"
      aria-label="سلة المشتريات"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-md h-full bg-[#FFF5F7] text-[#4A1B2C] flex flex-col shadow-2xl border-r border-[#4A1B2C]/15"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 bg-white border-b border-[#4A1B2C]/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#4A1B2C] text-white flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-ruqaa text-2xl leading-none text-[#4A1B2C]">سلة مشترياتك</h2>
              <p className="text-xs text-[#4A1B2C]/65 mt-1 tabular-nums">
                {items.reduce((acc, i) => acc + i.quantity, 0) > 0
                  ? `${formatNumberAr(items.reduce((acc, i) => acc + i.quantity, 0))} مشروبات جاهزة للتحضير`
                  : 'السلة فارغة حالياً'}
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="إغلاق السلة"
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-[#F4A3B8]/25 hover:bg-[#F4A3B8]/45 flex items-center justify-center text-[#4A1B2C] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free delivery meter */}
        {items.length > 0 && (
          <div className="px-6 py-3.5 bg-[#F4A3B8]/20 border-b border-[#4A1B2C]/10">
            <div className="flex items-center justify-between text-xs font-bold mb-2">
              <span className="inline-flex items-center gap-1.5 text-[#4A1B2C]">
                <Truck className="w-4 h-4 text-[#C9476E]" />
                {remainingForFree === 0
                  ? 'تهانينا! حصلت على توصيل مبرد مجاني'
                  : `أضف بقيمة ${formatEgp(remainingForFree)} للحصول على توصيل مجاني`}
              </span>
              <span className="tabular-nums text-[#C9476E]">{Math.round(freeProgress)}٪</span>
            </div>
            <div className="w-full h-2 rounded-full bg-white overflow-hidden">
              <div
                className="h-full rounded-full bg-[#C9476E] transition-all duration-300"
                style={{ width: `${freeProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Items list */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-16 h-16 rounded-full bg-[#F4A3B8]/30 text-[#4A1B2C] flex items-center justify-center mb-4">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <h3 className="font-ruqaa text-2xl text-[#4A1B2C] mb-2">سلتك تنتظر أول رشفة</h3>
              <p className="text-sm text-[#4A1B2C]/70 max-w-xs mb-6 leading-relaxed">
                تصفّح قائمة سحابات كومو المثلجة وأضف نكهات الماتشا والفراولة المفضلة لديك.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-3 rounded-2xl bg-[#4A1B2C] text-white text-sm font-bold hover:bg-[#64253C] transition-colors cursor-pointer"
              >
                استكشاف القائمة
              </button>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.cartKey}
                className="flex gap-4 p-4 rounded-2xl bg-white border border-[#4A1B2C]/10"
              >
                <img
                  src={item.image}
                  alt={item.nameAr}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-xl object-cover shrink-0 bg-[#F8E9EE]"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-ruqaa text-lg leading-snug text-[#4A1B2C] truncate">
                      {item.nameAr}
                    </h4>
                    <button
                      type="button"
                      aria-label={`حذف ${item.nameAr}`}
                      onClick={() => onRemove(item.cartKey)}
                      className="text-[#4A1B2C]/45 hover:text-[#C9476E] transition-colors cursor-pointer p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs text-[#4A1B2C]/65 mt-1 leading-relaxed">
                    الحجم: {SIZE_LABELS[item.size].shortAr} · {item.milkLabelAr} ·{' '}
                    {item.sweetnessLabelAr}
                  </p>
                  {item.toppingLabelsAr.length > 0 && (
                    <p className="text-xs text-[#C9476E] mt-0.5 font-semibold">
                      إضافات: {item.toppingLabelsAr.join('، ')}
                    </p>
                  )}

                  <div className="flex items-center justify-between mt-3">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="تقليل الكمية"
                        onClick={() => onUpdateQty(item.cartKey, -1)}
                        className="w-7 h-7 rounded-full bg-[#4A1B2C] text-white text-sm font-bold flex items-center justify-center cursor-pointer"
                      >
                        −
                      </button>
                      <span className="w-6 text-center text-sm font-bold tabular-nums">
                        {formatNumberAr(item.quantity)}
                      </span>
                      <button
                        type="button"
                        aria-label="زيادة الكمية"
                        onClick={() => onUpdateQty(item.cartKey, 1)}
                        className="w-7 h-7 rounded-full bg-[#4A1B2C] text-white text-sm font-bold flex items-center justify-center cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <span className="font-ruqaa text-xl text-[#4A1B2C] tabular-nums">
                      {formatEgp(item.unitPrice * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Promo & Summary Footer */}
        {items.length > 0 && (
          <div className="p-6 bg-white border-t border-[#4A1B2C]/12 space-y-4">
            {/* Promo Code Box */}
            <form onSubmit={handlePromoSubmit} className="space-y-1.5">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 text-[#4A1B2C]/45 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="كود الخصم (جرّب KUMO15)"
                    className="w-full h-10 pr-9 pl-3 rounded-xl bg-[#FFF5F7] border border-[#4A1B2C]/15 text-xs font-semibold text-[#4A1B2C] placeholder:text-[#4A1B2C]/45 focus:outline-none focus:border-[#C9476E]"
                  />
                </div>
                {discountPercent > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClearPromo();
                      setPromoInput('');
                      setPromoFeedback(null);
                    }}
                    className="px-4 h-10 rounded-xl border border-[#4A1B2C]/20 text-xs font-bold text-[#4A1B2C] hover:bg-[#F4A3B8]/25 cursor-pointer whitespace-nowrap"
                  >
                    إزالة
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="px-4 h-10 rounded-xl bg-[#4A1B2C] text-white text-xs font-bold hover:bg-[#64253C] cursor-pointer whitespace-nowrap"
                  >
                    تطبيق
                  </button>
                )}
              </div>
              {promoFeedback && (
                <p
                  className={`text-xs font-semibold ${
                    promoFeedback.ok ? 'text-[#3F7A38]' : 'text-[#C9476E]'
                  }`}
                >
                  {promoFeedback.text}
                </p>
              )}
            </form>

            {/* Price breakdown */}
            <div className="space-y-2 text-sm pt-2 border-t border-[#4A1B2C]/10">
              <div className="flex justify-between text-[#4A1B2C]/75">
                <span>المجموع الفرعي</span>
                <span className="font-bold tabular-nums">{formatEgp(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#3F7A38] font-semibold">
                  <span>خصم الكوبون ({discountPercent}٪)</span>
                  <span className="tabular-nums">−{formatEgp(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#4A1B2C]/75">
                <span>التوصيل المبرد</span>
                <span className="font-semibold">
                  {remainingForFree === 0 ? 'مجاني' : 'يُحسب حسب المحافظة'}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-[#4A1B2C]/10">
                <span className="font-bold text-base">الإجمالي التقديري</span>
                <span className="font-ruqaa text-2xl text-[#4A1B2C] tabular-nums">
                  {formatEgp(afterDiscount)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onCheckout}
              className="w-full h-13 px-6 rounded-2xl bg-[#4A1B2C] hover:bg-[#64253C] text-white font-bold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <span>متابعة للدفع بالجنيه المصري</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}

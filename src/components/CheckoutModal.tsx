import { useMemo, useState } from 'react';
import {
  Banknote,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  MapPin,
  ShieldCheck,
  Smartphone,
  Wallet,
  X,
} from 'lucide-react';
import {
  FREE_DELIVERY_THRESHOLD,
  GOVERNORATES,
  SIZE_LABELS,
  formatEgp,
  formatNumberAr,
  type CartItem,
  type PaymentMethodId,
} from '../data/products';

interface CheckoutModalProps {
  open: boolean;
  items: CartItem[];
  discountPercent: number;
  onClose: () => void;
  onOrderSuccess: () => void;
}

interface OrderReceipt {
  orderNumber: string;
  customerName: string;
  phone: string;
  governorateName: string;
  address: string;
  etaAr: string;
  paymentLabelAr: string;
  totalEgp: number;
  itemsCount: number;
}

export function CheckoutModal({
  open,
  items,
  discountPercent,
  onClose,
  onOrderSuccess,
}: CheckoutModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Delivery state
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [govId, setGovId] = useState(GOVERNORATES[0].id);
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [step1Error, setStep1Error] = useState('');

  // Step 2: Payment state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>('instapay');
  const [instapayRef, setInstapayRef] = useState('');
  const [walletProvider, setWalletProvider] = useState<'vodafone' | 'orange' | 'etisalat' | 'we'>(
    'vodafone',
  );
  const [walletSenderPhone, setWalletSenderPhone] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [codType, setCodType] = useState<'cash' | 'pos'>('cash');
  const [step2Error, setStep2Error] = useState('');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Step 3: Confirmed receipt
  const [receipt, setReceipt] = useState<OrderReceipt | null>(null);

  const selectedGov = useMemo(
    () => GOVERNORATES.find((g) => g.id === govId) ?? GOVERNORATES[0],
    [govId],
  );

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [items],
  );
  const discountAmount = Math.round((subtotal * discountPercent) / 100);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const deliveryFee = afterDiscount >= FREE_DELIVERY_THRESHOLD ? 0 : selectedGov.deliveryFee;
  const grandTotal = afterDiscount + deliveryFee;

  if (!open) return null;

  const detectedCardBrand = (() => {
    const clean = cardNumber.replace(/\s+/g, '');
    if (clean.startsWith('5078')) return 'ميزة (Meeza)';
    if (clean.startsWith('4')) return 'فيزا (Visa)';
    if (clean.startsWith('5')) return 'ماستركارد (Mastercard)';
    return 'بطاقة بنكية مصرية';
  })();

  const copyValue = async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedField(key);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Fallback if clipboard blocked in iframe
      setCopiedField(key);
      window.setTimeout(() => setCopiedField(null), 1800);
    }
  };

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = phone.replace(/[\s-]/g, '');
    if (customerName.trim().length < 3) {
      setStep1Error('يرجى كتابة الاسم بالكامل (٣ أحرف على الأقل).');
      return;
    }
    if (!/^01[0125]\d{8}$/.test(cleanPhone)) {
      setStep1Error('يرجى إدخال رقم موبايل مصري صحيح مكوّن من ١١ رقماً (مثال: 01012345678).');
      return;
    }
    if (address.trim().length < 8) {
      setStep1Error('يرجى كتابة العنوان بالتفصيل (الشارع، رقم العمارة، الدور).');
      return;
    }
    setStep1Error('');
    setStep(2);
  };

  const handleConfirmOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setStep2Error('');

    if (paymentMethod === 'instapay' && instapayRef.trim().length < 4) {
      setStep2Error('يرجى إدخال حساب إنستا باي المُرسل أو آخر ٤ أرقام من رقم العملية.');
      return;
    }
    if (paymentMethod === 'wallet' && !/^01[0125]\d{8}$/.test(walletSenderPhone.replace(/\s/g, ''))) {
      setStep2Error('يرجى إدخال رقم المحفظة الإلكترونية المحوَّل منها (١١ رقماً).');
      return;
    }
    if (paymentMethod === 'card') {
      const digits = cardNumber.replace(/\D/g, '');
      if (digits.length < 16 || cardExpiry.trim().length < 4 || cardCvv.trim().length < 3) {
        setStep2Error('يرجى التحقق من بيانات البطاقة البنكية (١٦ رقم، تاريخ الانتهاء، رمز CVV).');
        return;
      }
    }

    setSubmitting(true);
    window.setTimeout(() => {
      const paymentLabels: Record<PaymentMethodId, string> = {
        instapay: 'إنستا باي (InstaPay)',
        wallet:
          walletProvider === 'vodafone'
            ? 'فودافون كاش'
            : walletProvider === 'orange'
              ? 'أورانج كاش'
              : walletProvider === 'etisalat'
                ? 'اتصالات كاش'
                : 'WE Pay',
        card: detectedCardBrand,
        cod: codType === 'cash' ? 'الدفع نقداً عند الاستلام' : 'الدفع بالفيزا عند الاستلام',
      };

      const randId = Math.floor(100000 + Math.random() * 899999);
      setReceipt({
        orderNumber: `KM-${randId}`,
        customerName: customerName.trim(),
        phone: phone.trim(),
        governorateName: selectedGov.nameAr,
        address: address.trim(),
        etaAr: selectedGov.etaAr,
        paymentLabelAr: paymentLabels[paymentMethod],
        totalEgp: grandTotal,
        itemsCount: items.reduce((acc, i) => acc + i.quantity, 0),
      });
      setSubmitting(false);
      setStep(3);
      onOrderSuccess();
    }, 650);
  };

  const resetAndClose = () => {
    setStep(1);
    setReceipt(null);
    setStep1Error('');
    setStep2Error('');
    onClose();
  };

  const formatCardInput = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const formatExpiryInput = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 4);
    if (digits.length <= 2) return digits;
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  };

  const paymentOptions: Array<{
    id: PaymentMethodId;
    title: string;
    subtitle: string;
    icon: typeof Smartphone;
  }> = [
    {
      id: 'instapay',
      title: 'إنستا باي (InstaPay)',
      subtitle: 'تحويل فوري مجاني عبر شبكة المدفوعات اللحظية',
      icon: Smartphone,
    },
    {
      id: 'wallet',
      title: 'المحافظ الإلكترونية',
      subtitle: 'فودافون كاش · أورانج كاش · اتصالات كاش · WE Pay',
      icon: Wallet,
    },
    {
      id: 'card',
      title: 'ميزة · فيزا · ماستركارد',
      subtitle: 'جميع البطاقات البنكية المصرية بالجنيه المصري',
      icon: CreditCard,
    },
    {
      id: 'cod',
      title: 'الدفع عند الاستلام',
      subtitle: 'نقداً أو عبر ماكينة الفيزا مع المندوب',
      icon: Banknote,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#4A1B2C]/60"
      role="dialog"
      aria-modal="true"
      aria-label="إتمام الطلب والدفع"
      onClick={resetAndClose}
    >
      <div
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-[#FFF5F7] text-[#4A1B2C] rounded-3xl shadow-2xl border border-[#4A1B2C]/15"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-6 py-5 bg-white border-b border-[#4A1B2C]/10 sticky top-0 z-10">
          <div>
            <h2 className="font-ruqaa text-2xl sm:text-3xl text-[#4A1B2C]">
              {step === 1 && 'بيانات التوصيل المبرد'}
              {step === 2 && 'اختر طريقة الدفع بالجنيه المصري'}
              {step === 3 && 'تم تأكيد طلبك بنجاح'}
            </h2>
            {step < 3 && (
              <div className="flex items-center gap-3 text-xs font-bold mt-1.5">
                <span className={step === 1 ? 'text-[#C9476E]' : 'text-[#4A1B2C]/55'}>
                  ١. العنوان والتوصيل
                </span>
                <span aria-hidden="true">·</span>
                <span className={step === 2 ? 'text-[#C9476E]' : 'text-[#4A1B2C]/55'}>
                  ٢. الدفع المحلي ({formatEgp(grandTotal)})
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            aria-label="إغلاق نافذة الدفع"
            onClick={resetAndClose}
            className="w-10 h-10 rounded-full bg-[#F4A3B8]/25 hover:bg-[#F4A3B8]/45 flex items-center justify-center text-[#4A1B2C] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* STEP 1: Delivery Details */}
        {step === 1 && (
          <form onSubmit={handleStep1Next} className="p-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold mb-1.5" htmlFor="chk-name">
                  الاسم بالكامل
                </label>
                <input
                  id="chk-name"
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="مثال: سارة محمود"
                  className="w-full h-11 px-4 rounded-xl bg-white border border-[#4A1B2C]/15 text-sm font-medium focus:outline-none focus:border-[#C9476E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1.5" htmlFor="chk-phone">
                  رقم الموبايل المصري (للتنسيق مع المندوب)
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  dir="ltr"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01012345678"
                  className="w-full h-11 px-4 rounded-xl bg-white border border-[#4A1B2C]/15 text-sm font-semibold text-left tabular-nums focus:outline-none focus:border-[#C9476E]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5" htmlFor="chk-gov">
                المحافظة / المنطقة
              </label>
              <select
                id="chk-gov"
                value={govId}
                onChange={(e) => setGovId(e.target.value)}
                className="w-full h-11 px-4 rounded-xl bg-white border border-[#4A1B2C]/15 text-sm font-semibold focus:outline-none focus:border-[#C9476E] cursor-pointer"
              >
                {GOVERNORATES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.nameAr} — التوصيل:{' '}
                    {afterDiscount >= FREE_DELIVERY_THRESHOLD ? 'مجاني' : formatEgp(g.deliveryFee)} (
                    {g.etaAr})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5" htmlFor="chk-addr">
                العنوان بالتفصيل
              </label>
              <textarea
                id="chk-addr"
                rows={2}
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="اسم الشارع، رقم العمارة، الدور، الشقة، وعلامة مميزة قريبة..."
                className="w-full p-3.5 rounded-xl bg-white border border-[#4A1B2C]/15 text-sm font-medium focus:outline-none focus:border-[#C9476E]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5" htmlFor="chk-notes">
                ملاحظات إضافية للباريستا أو المندوب (اختياري)
              </label>
              <input
                id="chk-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="مثال: ثلج إضافي، عدم رن الجرس، إلخ..."
                className="w-full h-11 px-4 rounded-xl bg-white border border-[#4A1B2C]/15 text-sm font-medium focus:outline-none focus:border-[#C9476E]"
              />
            </div>

            {/* Compact Order Summary */}
            <div className="p-4 rounded-2xl bg-white border border-[#4A1B2C]/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-[#4A1B2C]/75">
                <MapPin className="w-4 h-4 text-[#C9476E]" />
                <span>
                  الوقت المتوقع للوصول: <strong className="text-[#4A1B2C]">{selectedGov.etaAr}</strong>
                </span>
              </div>
              <div className="text-sm font-bold tabular-nums">
                الإجمالي شامل التوصيل:{' '}
                <span className="font-ruqaa text-2xl text-[#C9476E] mr-1">
                  {formatEgp(grandTotal)}
                </span>
              </div>
            </div>

            {step1Error && (
              <p className="text-xs font-bold text-[#C9476E] bg-[#C9476E]/10 px-4 py-2.5 rounded-xl">
                {step1Error}
              </p>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="w-full sm:w-auto px-8 h-12 rounded-2xl bg-[#4A1B2C] hover:bg-[#64253C] text-white font-bold text-sm sm:text-base transition-colors cursor-pointer"
              >
                المتابعة لاختيار طريقة الدفع
              </button>
            </div>
          </form>
        )}

        {/* STEP 2: Egyptian Payment Options */}
        {step === 2 && (
          <form onSubmit={handleConfirmOrder} className="p-6 space-y-6">
            {/* Payment Method Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {paymentOptions.map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setPaymentMethod(opt.id);
                      setStep2Error('');
                    }}
                    className={`flex items-start gap-3.5 p-4 rounded-2xl border text-right transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#4A1B2C] text-white border-[#4A1B2C]'
                        : 'bg-white text-[#4A1B2C] border-[#4A1B2C]/15 hover:border-[#4A1B2C]/40'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        active ? 'bg-white/15 text-white' : 'bg-[#F4A3B8]/30 text-[#4A1B2C]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm">{opt.title}</div>
                      <div
                        className={`text-xs mt-0.5 leading-snug ${
                          active ? 'text-white/80' : 'text-[#4A1B2C]/65'
                        }`}
                      >
                        {opt.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Method-Specific Interactive Panel */}
            <div className="p-5 rounded-2xl bg-white border border-[#4A1B2C]/12 space-y-4">
              {paymentMethod === 'instapay' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FFF5F7] border border-[#4A1B2C]/10">
                    <div>
                      <span className="text-xs text-[#4A1B2C]/65 block">
                        عنوان الدفع الفوري (IPA)
                      </span>
                      <span dir="ltr" className="font-bold text-base text-[#4A1B2C] select-all">
                        kumo.egypt@instapay
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyValue('ipa', 'kumo.egypt@instapay')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#4A1B2C] text-white text-xs font-bold cursor-pointer"
                    >
                      {copiedField === 'ipa' ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>تم النسخ</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>نسخ العنوان</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-[#4A1B2C]/75 leading-relaxed">
                    افتح تطبيق <strong>InstaPay</strong> وحوّل مبلغ{' '}
                    <strong className="text-[#C9476E] tabular-nums">{formatEgp(grandTotal)}</strong>{' '}
                    إلى الحساب أعلاه، ثم أدخل عنوان حسابك أو رقم مرجع التحويل للتأكيد الفوري.
                  </p>
                  <div>
                    <label className="block text-xs font-bold mb-1.5" htmlFor="ipa-ref">
                      حساب إنستا باي المُرسل أو رقم العملية
                    </label>
                    <input
                      id="ipa-ref"
                      type="text"
                      dir="ltr"
                      value={instapayRef}
                      onChange={(e) => setInstapayRef(e.target.value)}
                      placeholder="yourname@instapay أو 482910"
                      className="w-full h-11 px-4 rounded-xl bg-[#FFF5F7] border border-[#4A1B2C]/15 text-sm font-semibold text-left focus:outline-none focus:border-[#C9476E]"
                    />
                  </div>
                </>
              )}

              {paymentMethod === 'wallet' && (
                <>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: 'vodafone', label: 'فودافون كاش' },
                        { id: 'orange', label: 'أورانج كاش' },
                        { id: 'etisalat', label: 'اتصالات كاش' },
                        { id: 'we', label: 'WE Pay' },
                      ] as const
                    ).map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => setWalletProvider(w.id)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                          walletProvider === w.id
                            ? 'bg-[#4A1B2C] text-white border-[#4A1B2C]'
                            : 'bg-[#FFF5F7] text-[#4A1B2C] border-[#4A1B2C]/15'
                        }`}
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[#FFF5F7] border border-[#4A1B2C]/10">
                    <div>
                      <span className="text-xs text-[#4A1B2C]/65 block">
                        رقم محفظة متجر كومو للتحويل
                      </span>
                      <span
                        dir="ltr"
                        className="font-bold text-base text-[#4A1B2C] tabular-nums select-all"
                      >
                        01098421104
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyValue('wallet', '01098421104')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#4A1B2C] text-white text-xs font-bold cursor-pointer"
                    >
                      {copiedField === 'wallet' ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>تم النسخ</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>نسخ الرقم</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-bold mb-1.5" htmlFor="wallet-phone">
                      رقم المحفظة المحوَّل منها
                    </label>
                    <input
                      id="wallet-phone"
                      type="tel"
                      dir="ltr"
                      value={walletSenderPhone}
                      onChange={(e) => setWalletSenderPhone(e.target.value)}
                      placeholder="01012345678"
                      className="w-full h-11 px-4 rounded-xl bg-[#FFF5F7] border border-[#4A1B2C]/15 text-sm font-semibold text-left tabular-nums focus:outline-none focus:border-[#C9476E]"
                    />
                  </div>
                </>
              )}

              {paymentMethod === 'card' && (
                <>
                  <div className="flex items-center justify-between text-xs font-bold text-[#4A1B2C]/75">
                    <span>دفع آمن بالعملة المحلية (EGP)</span>
                    <span className="text-[#C9476E]">{detectedCardBrand}</span>
                  </div>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold mb-1" htmlFor="card-num">
                        رقم البطاقة (ميزة / فيزا / ماستركارد)
                      </label>
                      <input
                        id="card-num"
                        type="text"
                        dir="ltr"
                        inputMode="numeric"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardInput(e.target.value))}
                        placeholder="5078 0000 0000 0000"
                        className="w-full h-11 px-4 rounded-xl bg-[#FFF5F7] border border-[#4A1B2C]/15 text-sm font-semibold text-left tabular-nums focus:outline-none focus:border-[#C9476E]"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-1">
                        <label className="block text-xs font-bold mb-1" htmlFor="card-exp">
                          تاريخ الانتهاء
                        </label>
                        <input
                          id="card-exp"
                          type="text"
                          dir="ltr"
                          inputMode="numeric"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                          placeholder="08/28"
                          className="w-full h-11 px-4 rounded-xl bg-[#FFF5F7] border border-[#4A1B2C]/15 text-sm font-semibold text-left tabular-nums focus:outline-none focus:border-[#C9476E]"
                        />
                      </div>
                      <div className="sm:col-span-1">
                        <label className="block text-xs font-bold mb-1" htmlFor="card-cvv">
                          رمز الأمان CVV
                        </label>
                        <input
                          id="card-cvv"
                          type="password"
                          dir="ltr"
                          maxLength={4}
                          inputMode="numeric"
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          placeholder="123"
                          className="w-full h-11 px-4 rounded-xl bg-[#FFF5F7] border border-[#4A1B2C]/15 text-sm font-semibold text-left tabular-nums focus:outline-none focus:border-[#C9476E]"
                        />
                      </div>
                      <div className="sm:col-span-1">
                        <label className="block text-xs font-bold mb-1" htmlFor="card-name">
                          الاسم على البطاقة
                        </label>
                        <input
                          id="card-name"
                          type="text"
                          value={cardHolder}
                          onChange={(e) => setCardHolder(e.target.value)}
                          placeholder="SARA MAHMOUD"
                          className="w-full h-11 px-4 rounded-xl bg-[#FFF5F7] border border-[#4A1B2C]/15 text-sm font-semibold focus:outline-none focus:border-[#C9476E]"
                        />
                      </div>
                    </div>
                  </div>
                </>
              )}

              {paymentMethod === 'cod' && (
                <div className="space-y-3">
                  <p className="text-sm text-[#4A1B2C]/80 leading-relaxed">
                    ادفع المبلغ الإجمالي{' '}
                    <strong className="text-[#C9476E] tabular-nums">{formatEgp(grandTotal)}</strong>{' '}
                    مباشرة لمندوب كومو عند وصول طلبك مبرداً.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setCodType('cash')}
                      className={`px-4 py-3 rounded-xl border text-xs font-bold cursor-pointer ${
                        codType === 'cash'
                          ? 'bg-[#4A1B2C] text-white border-[#4A1B2C]'
                          : 'bg-[#FFF5F7] text-[#4A1B2C] border-[#4A1B2C]/15'
                      }`}
                    >
                      الدفع كاش (نقداً)
                    </button>
                    <button
                      type="button"
                      onClick={() => setCodType('pos')}
                      className={`px-4 py-3 rounded-xl border text-xs font-bold cursor-pointer ${
                        codType === 'pos'
                          ? 'bg-[#4A1B2C] text-white border-[#4A1B2C]'
                          : 'bg-[#FFF5F7] text-[#4A1B2C] border-[#4A1B2C]/15'
                      }`}
                    >
                      ماكينة فيزا / ميزة مع المندوب
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Final Bill Summary */}
            <div className="p-4 rounded-2xl bg-[#F4A3B8]/20 border border-[#4A1B2C]/10 space-y-1.5 text-sm">
              <div className="flex justify-between text-[#4A1B2C]/80">
                <span>قيمة المشروبات ({formatNumberAr(items.reduce((a, b) => a + b.quantity, 0))} أكواب)</span>
                <span className="font-bold tabular-nums">{formatEgp(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#3F7A38] font-semibold">
                  <span>خصم الكوبون</span>
                  <span className="tabular-nums">−{formatEgp(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#4A1B2C]/80">
                <span>التوصيل المبرد ({selectedGov.nameAr.split(' ')[0]})</span>
                <span className="font-bold tabular-nums">
                  {deliveryFee === 0 ? 'مجاني' : formatEgp(deliveryFee)}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-[#4A1B2C]/15">
                <span className="font-bold">المبلغ النهائي المطلوب</span>
                <span className="font-ruqaa text-2xl text-[#4A1B2C] tabular-nums">
                  {formatEgp(grandTotal)}
                </span>
              </div>
            </div>

            {step2Error && (
              <p className="text-xs font-bold text-[#C9476E] bg-[#C9476E]/10 px-4 py-2.5 rounded-xl">
                {step2Error}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="px-5 h-12 rounded-2xl border border-[#4A1B2C]/20 text-sm font-bold text-[#4A1B2C] hover:bg-white cursor-pointer"
              >
                تعديل العنوان
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="flex-1 sm:flex-initial min-w-[230px] px-8 h-12 rounded-2xl bg-[#4A1B2C] hover:bg-[#64253C] disabled:opacity-60 text-white font-bold text-sm sm:text-base transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{submitting ? 'جارٍ تأكيد الطلب...' : `تأكيد الطلب (${formatEgp(grandTotal)})`}</span>
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: Order Confirmed Receipt */}
        {step === 3 && receipt && (
          <div className="p-6 sm:p-8 text-center space-y-6">
            <div className="w-16 h-16 rounded-full bg-[#3F7A38]/15 text-[#3F7A38] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>

            <div>
              <p className="text-xs font-bold text-[#C9476E] mb-1">
                رقم الطلب · <span dir="ltr" className="tabular-nums">{receipt.orderNumber}</span>
              </p>
              <h3 className="font-ruqaa text-3xl sm:text-4xl text-[#4A1B2C] mb-2">
                بالهنا والشفا يا {receipt.customerName}
              </h3>
              <p className="text-sm text-[#4A1B2C]/75 max-w-md mx-auto leading-relaxed">
                بدأ فريق الباريستا في كومو خفق سحابة الماتشا وتحضير طلبك الآن. سيصلك مبرداً خلال{' '}
                <strong className="text-[#4A1B2C]">{receipt.etaAr}</strong>.
              </p>
            </div>

            <div className="max-w-lg mx-auto p-5 rounded-2xl bg-white border border-[#4A1B2C]/12 text-right space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-[#4A1B2C]/65">عدد المشروبات</span>
                <span className="font-bold tabular-nums">{formatNumberAr(receipt.itemsCount)} أكواب</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#4A1B2C]/65">طريقة الدفع</span>
                <span className="font-bold">{receipt.paymentLabelAr}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#4A1B2C]/65">رقم التواصل</span>
                <span dir="ltr" className="font-bold tabular-nums">{receipt.phone}</span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#4A1B2C]/65 shrink-0">عنوان التوصيل</span>
                <span className="font-semibold text-left">
                  {receipt.governorateName.split(' ')[0]} — {receipt.address}
                </span>
              </div>
              <div className="flex justify-between items-baseline pt-3 border-t border-[#4A1B2C]/10">
                <span className="font-bold">الإجمالي المدفوع / المستحق</span>
                <span className="font-ruqaa text-2xl text-[#C9476E] tabular-nums">
                  {formatEgp(receipt.totalEgp)}
                </span>
              </div>
            </div>

            {items.length > 0 && (
              <div className="sr-only">
                {items.map((i) => `${i.nameAr} (${SIZE_LABELS[i.size].shortAr})`).join(', ')}
              </div>
            )}

            <button
              type="button"
              onClick={resetAndClose}
              className="px-9 h-12 rounded-2xl bg-[#4A1B2C] hover:bg-[#64253C] text-white font-bold text-sm sm:text-base transition-colors cursor-pointer"
            >
              العودة إلى متجر كومو
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

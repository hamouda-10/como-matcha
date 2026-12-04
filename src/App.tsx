import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import { Check, ShoppingBag } from 'lucide-react';
import { Kumo3DCanvas, type Kumo3DHandle } from './components/Kumo3DCanvas';
import { FloatingProps, PROP_SPRITE_URL } from './components/FloatingProps';
import { ShopSection } from './components/ShopSection';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import {
  MILK_OPTIONS,
  PRODUCTS,
  SIZE_LABELS,
  SWEETNESS_OPTIONS,
  TOPPING_OPTIONS,
  formatEgp,
  formatNumberAr,
  type CartItem,
  type Product,
  type SizeKey,
} from './data/products';

const STORY_SECTION_IDS: [string, string, string, string] = ['hero', 's2', 's3', 's4'];
const STORAGE_CART_KEY = 'kumo_egypt_cart_v1';

const PROMO_CODES: Record<string, { percent: number; message: string }> = {
  KUMO15: { percent: 15, message: 'تم تفعيل خصم ١٥٪ بنجاح على سلتك!' },
  CAIRO10: { percent: 10, message: 'تم تفعيل خصم ١٠٪ بنجاح!' },
};

function loadInitialCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_CART_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  // Seed one signature item so the badge shows immediately & user can test checkout seamlessly
  const sig = PRODUCTS[0];
  return [
    {
      cartKey: `${sig.id}|M|whole|balanced|`,
      productId: sig.id,
      nameAr: sig.nameAr,
      image: sig.image,
      size: 'M',
      milkId: 'whole',
      milkLabelAr: MILK_OPTIONS[0].labelAr,
      sweetnessId: 'balanced',
      sweetnessLabelAr: SWEETNESS_OPTIONS[0].labelAr,
      toppingIds: [],
      toppingLabelsAr: [],
      unitPrice: sig.prices.M,
      quantity: 2,
    },
  ];
}

export default function App() {
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const [isSmallScreen, setIsSmallScreen] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.innerWidth <= 820 || window.innerWidth / Math.max(window.innerHeight, 1) < 0.8
      : false,
  );

  // Active 3D cup product & hero controls
  const [activeProductId, setActiveProductId] = useState<string>(PRODUCTS[0].id);
  const [heroSize, setHeroSize] = useState<SizeKey>('M');
  const [heroQty, setHeroQty] = useState<number>(2);
  const [activeThumb, setActiveThumb] = useState<0 | 1>(0);
  const [cupThumbUrl, setCupThumbUrl] = useState<string>('');

  // Opening choreography states
  const [introStarted, setIntroStarted] = useState<boolean>(reducedMotion);
  const [stageFadedIn, setStageFadedIn] = useState<boolean>(reducedMotion);
  const [uiVisible, setUiVisible] = useState<boolean>(reducedMotion);
  const [propsVisible, setPropsVisible] = useState<boolean>(reducedMotion);
  const [priceVisible, setPriceVisible] = useState<boolean>(reducedMotion);
  const [stepperVisible, setStepperVisible] = useState<boolean>(reducedMotion);

  // Story section reveal visibility
  const [revealedBlocks, setRevealedBlocks] = useState<Record<string, boolean>>(
    (): Record<string, boolean> => (reducedMotion ? { s2: true, s3: true, s4: true } : {}),
  );

  // Cart & Checkout states
  const [cart, setCart] = useState<CartItem[]>(loadInitialCart);
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [checkoutOpen, setCheckoutOpen] = useState<boolean>(false);
  const [promoCode, setPromoCode] = useState<string>('');
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Refs for WebGL, Lenis, Ribbon marquee, and Hero stage
  const cupRef = useRef<Kumo3DHandle | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const scrollYRef = useRef<number>(0);
  const dragLastXRef = useRef<number>(0);
  const textPathRef = useRef<SVGTextPathElement | null>(null);
  const toastTimerRef = useRef<number>(0);

  const activeProduct = useMemo(
    () => PRODUCTS.find((p) => p.id === activeProductId) ?? PRODUCTS[0],
    [activeProductId],
  );

  const totalCartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  // Persist cart to localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota
    }
  }, [cart]);

  // Viewport & reduced motion listeners
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMq = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onMq);

    const onResize = () => {
      setIsSmallScreen(
        window.innerWidth <= 820 || window.innerWidth / Math.max(window.innerHeight, 1) < 0.8,
      );
    };
    window.addEventListener('resize', onResize);
    return () => {
      mq.removeEventListener('change', onMq);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // Pause Lenis smooth scrolling while Cart or Checkout overlays are open
  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (cartOpen || checkoutOpen) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [cartOpen, checkoutOpen]);

  // Lenis + Ribbon Marquee unified requestAnimationFrame loop
  useEffect(() => {
    let lenis: Lenis | null = null;
    if (!reducedMotion) {
      lenis = new Lenis({
        duration: 1.15,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenisRef.current = lenis;
    }

    const onNativeScroll = () => {
      if (!lenis) {
        scrollYRef.current = window.scrollY;
      }
    };
    window.addEventListener('scroll', onNativeScroll, { passive: true });

    let phraseLen = 460;
    let marqueeOffset = 0;
    let lastNow = performance.now();
    let rafId = 0;

    const measureRibbon = () => {
      const tp = textPathRef.current;
      if (tp && typeof tp.getComputedTextLength === 'function') {
        const totalLen = tp.getComputedTextLength();
        if (totalLen > 120) {
          phraseLen = totalLen / 6;
        }
      }
    };

    document.fonts.ready.then(measureRibbon).catch(() => {});

    const loop = (now: number) => {
      const dt = Math.min((now - lastNow) / 1000, 0.05);
      lastNow = now;

      if (lenis) {
        lenis.raf(now);
        scrollYRef.current = lenis.scroll;
      } else {
        scrollYRef.current = window.scrollY;
      }

      // Continuous curved ribbon marquee
      if (!reducedMotion && textPathRef.current) {
        marqueeOffset -= 70 * dt;
        if (marqueeOffset <= -phraseLen) {
          marqueeOffset += phraseLen;
        }
        textPathRef.current.setAttribute('startOffset', `${marqueeOffset.toFixed(1)}px`);
      }

      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onNativeScroll);
      lenis?.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  // Opening choreography sequence (triggered when 3D cup ready, failsafe at 3s)
  const triggerIntro = useCallback(() => {
    setIntroStarted((already) => (already ? already : true));
  }, []);

  useEffect(() => {
    const failsafe = window.setTimeout(triggerIntro, 3000);
    return () => window.clearTimeout(failsafe);
  }, [triggerIntro]);

  useEffect(() => {
    if (!introStarted) return;
    if (reducedMotion) {
      setStageFadedIn(true);
      setUiVisible(true);
      setPropsVisible(true);
      setPriceVisible(true);
      setStepperVisible(true);
      return;
    }

    const heroEl = heroRef.current;
    if (heroEl && typeof heroEl.animate === 'function') {
      const anim = heroEl.animate(
        [
          { opacity: 0, filter: 'blur(24px)' },
          { opacity: 1, filter: 'blur(0px)' },
        ],
        { duration: 480, easing: 'ease-out', fill: 'forwards' },
      );
      anim.onfinish = () => {
        setStageFadedIn(true);
        anim.cancel();
      };
    } else {
      setStageFadedIn(true);
    }

    const t1 = window.setTimeout(() => setUiVisible(true), 350);
    const t2 = window.setTimeout(() => setPropsVisible(true), 700);
    const t3 = window.setTimeout(() => setPriceVisible(true), 1150);
    const t4 = window.setTimeout(() => setStepperVisible(true), 1250);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [introStarted, reducedMotion]);

  // IntersectionObserver for story sections 2, 3, 4 copy reveals (threshold 0.45)
  useEffect(() => {
    if (reducedMotion) {
      setRevealedBlocks({ s2: true, s3: true, s4: true });
      return;
    }

    const blocks = document.querySelectorAll<HTMLElement>('[data-story-block]');
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const key = entry.target.getAttribute('data-story-block');
            if (key) {
              setRevealedBlocks((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
              io.unobserve(entry.target);
            }
          }
        });
      },
      { threshold: 0.45 },
    );

    blocks.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [reducedMotion]);

  const getScrollY = useCallback(() => scrollYRef.current, []);

  const scrollToSection = useCallback(
    (id: string) => {
      const target = document.getElementById(id);
      if (!target) return;
      if (lenisRef.current && !reducedMotion) {
        lenisRef.current.scrollTo(target, { duration: 1.6 });
      } else {
        target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    },
    [reducedMotion],
  );

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMsg(null), 3200);
  }, []);

  const handle3DReady = useCallback(
    (thumbDataUrl: string) => {
      if (thumbDataUrl) setCupThumbUrl(thumbDataUrl);
      triggerIntro();
    },
    [triggerIntro],
  );

  // Drag handle pointer capture controls
  const onDragPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragLastXRef.current = e.clientX;
    cupRef.current?.setDragging(true);
  };

  const onDragPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const dx = e.clientX - dragLastXRef.current;
    dragLastXRef.current = e.clientX;
    cupRef.current?.dragDelta(dx);
  };

  const onDragPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    cupRef.current?.setDragging(false);
  };

  // Cart Operations
  const addToCart = useCallback(
    (payload: {
      product: Product;
      size: SizeKey;
      milkId: string;
      sweetnessId: string;
      toppingIds: string[];
      quantity: number;
    }) => {
      const milk = MILK_OPTIONS.find((m) => m.id === payload.milkId) ?? MILK_OPTIONS[0];
      const sweet =
        SWEETNESS_OPTIONS.find((s) => s.id === payload.sweetnessId) ?? SWEETNESS_OPTIONS[0];
      const sortedTops = [...payload.toppingIds].sort();
      const topObjs = sortedTops
        .map((id) => TOPPING_OPTIONS.find((t) => t.id === id))
        .filter((t): t is (typeof TOPPING_OPTIONS)[number] => Boolean(t));

      const unitPrice =
        payload.product.prices[payload.size] +
        milk.extraEgp +
        topObjs.reduce((acc, t) => acc + t.extraEgp, 0);

      const cartKey = `${payload.product.id}|${payload.size}|${milk.id}|${sweet.id}|${sortedTops.join(',')}`;

      setCart((prev) => {
        const idx = prev.findIndex((i) => i.cartKey === cartKey);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = {
            ...next[idx],
            quantity: Math.min(9, next[idx].quantity + payload.quantity),
          };
          return next;
        }
        return [
          ...prev,
          {
            cartKey,
            productId: payload.product.id,
            nameAr: payload.product.nameAr,
            image: payload.product.image,
            size: payload.size,
            milkId: milk.id,
            milkLabelAr: milk.labelAr,
            sweetnessId: sweet.id,
            sweetnessLabelAr: sweet.labelAr,
            toppingIds: sortedTops,
            toppingLabelsAr: topObjs.map((t) => t.labelAr),
            unitPrice,
            quantity: payload.quantity,
          },
        ];
      });

      showToast(
        `تمت إضافة ${formatNumberAr(payload.quantity)} × ${payload.product.shortNameAr} (${SIZE_LABELS[payload.size].shortAr}) إلى سلتك`,
      );
    },
    [showToast],
  );

  const handleHeroSipIt = () => {
    addToCart({
      product: activeProduct,
      size: heroSize,
      milkId: 'whole',
      sweetnessId: 'balanced',
      toppingIds: [],
      quantity: heroQty,
    });
  };

  const handleUpdateQty = (cartKey: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.cartKey === cartKey
            ? { ...item, quantity: Math.max(0, Math.min(9, item.quantity + delta)) }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleRemoveItem = (cartKey: string) => {
    setCart((prev) => prev.filter((item) => item.cartKey !== cartKey));
  };

  const handleApplyPromo = (code: string) => {
    const normalized = code.toUpperCase();
    const match = PROMO_CODES[normalized];
    if (!match) {
      return { ok: false, message: 'الكود غير صالح. جرّب KUMO15 للحصول على خصم ١٥٪.' };
    }
    setPromoCode(normalized);
    setDiscountPercent(match.percent);
    return { ok: true, message: match.message };
  };

  const handleClearPromo = () => {
    setPromoCode('');
    setDiscountPercent(0);
  };

  const handlePreview3DFromShop = (product: Product) => {
    setActiveProductId(product.id);
    setActiveThumb(0);
    scrollToSection('hero');
    cupRef.current?.nudgeSpin(Math.PI * 2);
    showToast(`يتم الآن عرض ${product.nameAr} ثلاثي الأبعاد`);
  };

  const handleOrderSuccess = () => {
    setCart([]);
    setPromoCode('');
    setDiscountPercent(0);
  };

  const ribbonPhrase = 'ارتشف السحابة مع كومو — '.repeat(6);

  return (
    <div className="relative w-full min-h-screen overflow-x-clip">
      {/* Fixed full-screen transparent Three.js canvas (z-index: 6) */}
      <Kumo3DCanvas
        ref={cupRef}
        theme={activeProduct.cupTheme}
        sectionIds={STORY_SECTION_IDS}
        getScrollY={getScrollY}
        reducedMotion={reducedMotion}
        onReady={handle3DReady}
      />

      {/* ==================== SECTION 1: HERO ==================== */}
      <section
        id="hero"
        ref={heroRef}
        className={`kumo-section kumo-bg-hero overflow-hidden ${!stageFadedIn ? 'stagefade' : ''}`}
      >
        {/* Top Navigation Bar (absolute, z-index 8, exact Kumo geometry) */}
        <header
          dir="ltr"
          className={`absolute left-0 right-0 flex items-center justify-between hero-ui-fade ${
            uiVisible ? 'is-visible' : ''
          }`}
          style={{
            top: `calc(${isSmallScreen ? 18 : 40} * var(--u))`,
            height: `calc(${isSmallScreen ? 36 : 50} * var(--u))`,
            paddingLeft: `calc(${isSmallScreen ? 16 : 56} * var(--u))`,
            paddingRight: `calc(${isSmallScreen ? 16 : 56} * var(--u))`,
            zIndex: 8,
          }}
        >
          {/* Left: Arabic Ruq'ah Brand Wordmark "كومو" + SVG Swash */}
          <a
            href="#hero"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('hero');
            }}
            className="relative inline-block shrink-0 no-underline select-none"
            style={{
              paddingBottom: `calc(${isSmallScreen ? 4 : 6} * var(--u))`,
            }}
          >
            <span
              className="font-ruqaa block leading-none text-[#4A1B2C] whitespace-nowrap"
              style={{
                fontSize: `calc(${isSmallScreen ? 28 : 52} * var(--u))`,
              }}
            >
              كومو
            </span>
            <svg
              viewBox="0 0 200 14"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="absolute"
              style={{
                left: '4%',
                width: '96%',
                height: `calc(${isSmallScreen ? 8 : 14} * var(--u))`,
                bottom: `calc(${isSmallScreen ? -3 : -6} * var(--u))`,
              }}
            >
              <path
                d="M2 11 C60 3 120 2 198 6 C140 5 70 7 6 13 Z"
                fill="#4A1B2C"
              />
            </svg>
          </a>

          {/* Centre: Two pill links */}
          <nav
            aria-label="التنقل الرئيسي"
            className="absolute left-1/2 -translate-x-1/2 flex items-center"
            style={{ gap: `calc(${isSmallScreen ? 5 : 10} * var(--u))` }}
          >
            <button
              type="button"
              onClick={() => scrollToSection('shop')}
              className="font-ruqaa rounded-full bg-white text-[#4A1B2C] flex items-center justify-center whitespace-nowrap shrink-0 kumo-btn-scale cursor-pointer"
              style={{
                height: `calc(${isSmallScreen ? 30 : 50} * var(--u))`,
                paddingLeft: `calc(${isSmallScreen ? 11 : 24} * var(--u))`,
                paddingRight: `calc(${isSmallScreen ? 11 : 24} * var(--u))`,
                fontSize: `calc(${isSmallScreen ? 13 : 21} * var(--u))`,
              }}
            >
              المنتجات
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('s2')}
              className="font-ruqaa rounded-full bg-[#4A1B2C] text-white flex items-center justify-center whitespace-nowrap shrink-0 kumo-btn-scale cursor-pointer"
              style={{
                height: `calc(${isSmallScreen ? 30 : 50} * var(--u))`,
                paddingLeft: `calc(${isSmallScreen ? 11 : 24} * var(--u))`,
                paddingRight: `calc(${isSmallScreen ? 11 : 24} * var(--u))`,
                fontSize: `calc(${isSmallScreen ? 13 : 21} * var(--u))`,
              }}
            >
              التشكيلة
            </button>
          </nav>

          {/* Right: SHOP pill + Cart Bag Circle with live count badge */}
          <div
            className="flex items-center shrink-0"
            style={{ gap: `calc(${isSmallScreen ? 6 : 10} * var(--u))` }}
          >
            <button
              type="button"
              onClick={() => scrollToSection('shop')}
              className="font-ui font-bold rounded-full bg-white text-[#4A1B2C] flex items-center justify-center whitespace-nowrap shrink-0 kumo-btn-scale cursor-pointer"
              style={{
                height: `calc(${isSmallScreen ? 30 : 50} * var(--u))`,
                paddingLeft: `calc(${isSmallScreen ? 11 : 24} * var(--u))`,
                paddingRight: `calc(${isSmallScreen ? 11 : 24} * var(--u))`,
                fontSize: `calc(${isSmallScreen ? 11 : 16} * var(--u))`,
              }}
            >
              المتجر
            </button>

            <button
              type="button"
              aria-label={`فتح سلة المشتريات (${totalCartCount} عناصر)`}
              onClick={() => setCartOpen(true)}
              className="relative rounded-full bg-[#4A1B2C] text-white flex items-center justify-center shrink-0 kumo-btn-scale cursor-pointer"
              style={{
                width: `calc(${isSmallScreen ? 30 : 50} * var(--u))`,
                height: `calc(${isSmallScreen ? 30 : 50} * var(--u))`,
              }}
            >
              <ShoppingBag
                strokeWidth={2}
                style={{
                  width: '46%',
                  height: '46%',
                }}
              />
              {totalCartCount > 0 && (
                <span
                  className="absolute rounded-full bg-[#4A1B2C] text-white font-bold flex items-center justify-center tabular-nums"
                  style={{
                    width: `calc(${isSmallScreen ? 17 : 24} * var(--u))`,
                    height: `calc(${isSmallScreen ? 17 : 24} * var(--u))`,
                    top: `calc(${isSmallScreen ? -5 : -8} * var(--u))`,
                    right: `calc(${isSmallScreen ? -5 : -8} * var(--u))`,
                    fontSize: `calc(${isSmallScreen ? 9 : 12} * var(--u))`,
                    border: '2px solid #F4A3B8',
                  }}
                >
                  {formatNumberAr(totalCartCount)}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Vertical Arabic Ruq'ah Headline (rotates -90deg from left bottom, reads bottom to top) */}
        <h1
          dir="rtl"
          className={`font-ruqaa absolute text-[#4A1B2C] whitespace-nowrap select-none pointer-events-none hero-ui-fade ${
            uiVisible ? 'is-visible' : ''
          }`}
          style={{
            left: `calc(${isSmallScreen ? 14 : 40} * var(--u))`,
            bottom: isSmallScreen ? '38vh' : '28vh',
            fontSize: `calc(${isSmallScreen ? 44 : 68} * var(--u))`,
            lineHeight: 1.05,
            transformOrigin: 'left bottom',
            transform: 'rotate(-90deg) translateY(100%)',
            zIndex: 7,
          }}
        >
          <span className="block">ليس مجرد</span>
          <span className="block">لاتيه عادي.</span>
        </h1>

        {/* Four Floating Props around the 3D cup */}
        <FloatingProps visible={propsVisible} isSmallScreen={isSmallScreen} />

        {/* Orbit Ring (z-index: 5, behind the 3D cup canvas at z-index: 6) */}
        <svg
          viewBox="0 0 900 130"
          aria-hidden="true"
          className={`pointer-events-none absolute hero-ui-fade ${uiVisible ? 'is-visible' : ''}`}
          style={{
            left: isSmallScreen ? '62%' : '50%',
            top: isSmallScreen ? '50.5%' : '70.5%',
            width: `calc(${isSmallScreen ? 250 : 900} * var(--u))`,
            height: `calc(${isSmallScreen ? 56 : 130} * var(--u))`,
            transform: 'translate(-50%, -50%)',
            zIndex: 5,
          }}
        >
          <ellipse
            cx="450"
            cy="65"
            rx="447"
            ry="62"
            fill="none"
            stroke="rgba(74, 27, 44, 0.55)"
            strokeWidth="1.6"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* Interactive Turntable Drag Handle (z-index: 9) */}
        <button
          type="button"
          aria-label="اسحب لتدوير الكوب ثلاثي الأبعاد"
          title="اسحب يميناً أو يساراً لتدوير الكوب"
          onPointerDown={onDragPointerDown}
          onPointerMove={onDragPointerMove}
          onPointerUp={onDragPointerUp}
          onPointerCancel={onDragPointerUp}
          className={`drag-handle absolute rounded-full bg-[#4A1B2C] text-white flex items-center justify-center shadow-md hero-ui-fade ${
            uiVisible ? 'is-visible' : ''
          }`}
          style={{
            left: isSmallScreen ? '62%' : '50%',
            top: isSmallScreen ? '54%' : '76%',
            width: `calc(${isSmallScreen ? 28 : 34} * var(--u))`,
            height: `calc(${isSmallScreen ? 28 : 34} * var(--u))`,
            transform: 'translate(-50%, -50%)',
            zIndex: 9,
          }}
        >
          <svg
            viewBox="0 0 20 20"
            aria-hidden="true"
            style={{ width: '56%', height: '56%' }}
          >
            <path
              d="M7.5 5.5 3 10l4.5 4.5zM12.5 5.5 17 10l-4.5 4.5z"
              fill="#FFFFFF"
            />
          </svg>
        </button>

        {/* Bottom-Left: Thumbnails (single-select, switches cup angle/flavor preview) */}
        <div
          dir="ltr"
          className={`absolute flex items-center hero-ui-fade ${uiVisible ? 'is-visible' : ''}`}
          style={{
            left: `calc(${isSmallScreen ? 16 : 48} * var(--u))`,
            top: isSmallScreen ? '74%' : '78%',
            gap: `calc(${isSmallScreen ? 8 : 12} * var(--u))`,
            zIndex: 7,
          }}
        >
          <button
            type="button"
            aria-label="عرض الكوب الكامل ثلاثي الأبعاد"
            onClick={() => {
              setActiveThumb(0);
              setActiveProductId(PRODUCTS[0].id);
              cupRef.current?.nudgeSpin(-Math.PI / 2);
            }}
            className="overflow-hidden cursor-pointer transition-colors"
            style={{
              width: `calc(${isSmallScreen ? 50 : 80} * var(--u))`,
              height: `calc(${isSmallScreen ? 50 : 80} * var(--u))`,
              borderRadius: `calc(${isSmallScreen ? 11 : 16} * var(--u))`,
              backgroundColor: '#EDE6D6',
              borderWidth: `calc(3 * var(--u))`,
              borderStyle: 'solid',
              borderColor: activeThumb === 0 ? '#4A1B2C' : 'transparent',
            }}
          >
            <img
              src={cupThumbUrl || activeProduct.image}
              alt={activeProduct.nameAr}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </button>

          <button
            type="button"
            aria-label="تبديل النكهة التالية على المسرح ثلاثي الأبعاد"
            onClick={() => {
              setActiveThumb(1);
              const currIdx = PRODUCTS.findIndex((p) => p.id === activeProductId);
              const nextProd = PRODUCTS[(currIdx + 1) % PRODUCTS.length];
              setActiveProductId(nextProd.id);
              cupRef.current?.nudgeSpin(Math.PI / 2);
            }}
            className="overflow-hidden cursor-pointer transition-colors relative"
            style={{
              width: `calc(${isSmallScreen ? 50 : 80} * var(--u))`,
              height: `calc(${isSmallScreen ? 50 : 80} * var(--u))`,
              borderRadius: `calc(${isSmallScreen ? 11 : 16} * var(--u))`,
              backgroundColor: '#FFE3EA',
              backgroundImage: `url("${PROP_SPRITE_URL}")`,
              backgroundSize: '220% 220%',
              backgroundPosition: '4% 4%',
              backgroundRepeat: 'no-repeat',
              borderWidth: `calc(3 * var(--u))`,
              borderStyle: 'solid',
              borderColor: activeThumb === 1 ? '#4A1B2C' : 'transparent',
            }}
          />
        </div>

        {/* Bottom-Left: Customer Review Quote */}
        <p
          dir="rtl"
          className={`absolute font-ui font-medium text-[#4A1B2C] hero-ui-fade ${
            uiVisible ? 'is-visible' : ''
          }`}
          style={{
            left: `calc(${isSmallScreen ? 16 : 48} * var(--u))`,
            top: isSmallScreen ? '82.5%' : '88%',
            width: `calc(${isSmallScreen ? 175 : 390} * var(--u))`,
            fontSize: `calc(${isSmallScreen ? 11.5 : 16} * var(--u))`,
            lineHeight: 1.4,
            zIndex: 7,
          }}
        >
          «كريمي، ناعم وساحر في كل تفصيلة. دلعي اليومي الجديد اللي ما أقدرش أستغنى عنه!»
        </p>

        {/* Bottom-Centre: Price in Egyptian Pounds (Ruq'ah display, rises at 1.15s) */}
        <div
          dir="rtl"
          className="absolute text-center pointer-events-none"
          style={{
            left: isSmallScreen ? '60%' : '49.5%',
            top: isSmallScreen ? '60.5%' : '85.5%',
            transform: 'translate(-50%, -50%)',
            zIndex: 7,
          }}
        >
          <div className={`hero-rise ${priceVisible ? 'is-visible' : ''}`}>
            <span
              className="font-ruqaa block text-[#4A1B2C] whitespace-nowrap tabular-nums"
              style={{
                fontSize: `calc(${isSmallScreen ? 42 : 76} * var(--u))`,
                lineHeight: 1,
              }}
            >
              {formatEgp(activeProduct.prices[heroSize])}
            </span>
            <span
              className="font-ui block font-bold text-[#4A1B2C]/80 whitespace-nowrap"
              style={{
                fontSize: `calc(${isSmallScreen ? 11 : 14} * var(--u))`,
                marginTop: `calc(4 * var(--u))`,
              }}
            >
              {activeProduct.nameAr}
            </span>
          </div>
        </div>

        {/* Bottom-Centre: Quantity Stepper (rises at 1.25s) */}
        <div
          dir="ltr"
          className="absolute"
          style={{
            left: isSmallScreen ? '60%' : '49.8%',
            top: isSmallScreen ? '67%' : '94.2%',
            transform: 'translate(-50%, -50%)',
            zIndex: 7,
          }}
        >
          <div
            className={`flex items-center hero-rise ${stepperVisible ? 'is-visible' : ''}`}
            style={{ gap: `calc(6 * var(--u))` }}
          >
            <button
              type="button"
              aria-label="تقليل الكمية"
              onClick={() => setHeroQty((q) => Math.max(1, q - 1))}
              className="rounded-full bg-[#4A1B2C] text-white font-bold flex items-center justify-center kumo-btn-scale cursor-pointer"
              style={{
                width: `calc(${isSmallScreen ? 34 : 46} * var(--u))`,
                height: `calc(${isSmallScreen ? 34 : 46} * var(--u))`,
                fontSize: `calc(${isSmallScreen ? 15 : 20} * var(--u))`,
              }}
            >
              −
            </button>

            <span
              className="rounded-full bg-[#4A1B2C] text-white font-bold flex items-center justify-center tabular-nums select-none"
              style={{
                width: `calc(${isSmallScreen ? 34 : 46} * var(--u))`,
                height: `calc(${isSmallScreen ? 34 : 46} * var(--u))`,
                fontSize: `calc(${isSmallScreen ? 15 : 20} * var(--u))`,
              }}
            >
              {formatNumberAr(heroQty)}
            </span>

            <button
              type="button"
              aria-label="زيادة الكمية"
              onClick={() => setHeroQty((q) => Math.min(9, q + 1))}
              className="rounded-full bg-[#4A1B2C] text-white font-bold flex items-center justify-center kumo-btn-scale cursor-pointer"
              style={{
                width: `calc(${isSmallScreen ? 34 : 46} * var(--u))`,
                height: `calc(${isSmallScreen ? 34 : 46} * var(--u))`,
                fontSize: `calc(${isSmallScreen ? 15 : 20} * var(--u))`,
              }}
            >
              +
            </button>
          </div>
        </div>

        {/* Bottom-Right: Quarter-turn Arrows */}
        <div
          dir="ltr"
          className={`absolute flex items-center hero-ui-fade ${uiVisible ? 'is-visible' : ''}`}
          style={{
            right: `calc(${isSmallScreen ? 16 : 100} * var(--u))`,
            top: isSmallScreen ? '74%' : '75.5%',
            gap: `calc(${isSmallScreen ? 8 : 12} * var(--u))`,
            transform: 'translateY(-50%)',
            zIndex: 7,
          }}
        >
          <button
            type="button"
            aria-label="تدوير الكوب لليسار ربع دورة"
            onClick={() => cupRef.current?.nudgeSpin(-Math.PI / 2)}
            className="rounded-full flex items-center justify-center kumo-btn-scale cursor-pointer bg-transparent"
            style={{
              width: `calc(${isSmallScreen ? 44 : 66} * var(--u))`,
              height: `calc(${isSmallScreen ? 44 : 66} * var(--u))`,
              borderWidth: `calc(2 * var(--u))`,
              borderStyle: 'solid',
              borderColor: 'rgba(74, 27, 44, 0.85)',
            }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="#4A1B2C"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ width: '40%', height: '40%' }}
              aria-hidden="true"
            >
              <path d="M19 12H5" />
              <path d="m12 19-7-7 7-7" />
            </svg>
          </button>

          <button
            type="button"
            aria-label="تدوير الكوب لليمين ربع دورة"
            onClick={() => cupRef.current?.nudgeSpin(Math.PI / 2)}
            className="rounded-full bg-white flex items-center justify-center kumo-btn-scale cursor-pointer"
            style={{
              width: `calc(${isSmallScreen ? 44 : 66} * var(--u))`,
              height: `calc(${isSmallScreen ? 44 : 66} * var(--u))`,
            }}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="#4A1B2C"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ width: '40%', height: '40%' }}
              aria-hidden="true"
            >
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </button>
        </div>

        {/* Bottom-Right: Single-Select Size Chips (S / M / L) */}
        <div
          dir="ltr"
          className={`absolute flex items-center hero-ui-fade ${uiVisible ? 'is-visible' : ''}`}
          style={{
            right: `calc(${isSmallScreen ? 16 : 52} * var(--u))`,
            top: isSmallScreen ? '82%' : '84%',
            gap: `calc(8 * var(--u))`,
            transform: 'translateY(-50%)',
            zIndex: 7,
          }}
        >
          {(['S', 'M', 'L'] as SizeKey[]).map((sz) => {
            const active = heroSize === sz;
            const isLightDefault = sz === 'S' && !active;
            return (
              <button
                key={sz}
                type="button"
                onClick={() => setHeroSize(sz)}
                className="rounded-full font-bold whitespace-nowrap cursor-pointer"
                style={{
                  height: `calc(${isSmallScreen ? 30 : 44} * var(--u))`,
                  paddingLeft: `calc(${isSmallScreen ? 10 : 18} * var(--u))`,
                  paddingRight: `calc(${isSmallScreen ? 10 : 18} * var(--u))`,
                  fontSize: `calc(${isSmallScreen ? 11.5 : 15} * var(--u))`,
                  borderWidth: `calc(1.5 * var(--u))`,
                  borderStyle: 'solid',
                  borderColor: active
                    ? '#4A1B2C'
                    : isLightDefault
                      ? '#FFFFFF'
                      : 'rgba(74, 27, 44, 0.85)',
                  backgroundColor: active
                    ? '#4A1B2C'
                    : isLightDefault
                      ? '#FFFFFF'
                      : 'transparent',
                  color: active ? '#FFFFFF' : '#4A1B2C',
                  transition: 'background-color 0.35s, color 0.35s, border-color 0.35s',
                }}
              >
                {SIZE_LABELS[sz].shortAr}
              </button>
            );
          })}
        </div>

        {/* Bottom-Right: Hero Primary CTA "ارتشفها الآن" */}
        <button
          type="button"
          onClick={handleHeroSipIt}
          className={`font-ruqaa absolute rounded-full bg-[#4A1B2C] text-white flex items-center justify-center whitespace-nowrap kumo-btn-scale cursor-pointer hero-ui-fade ${
            uiVisible ? 'is-visible' : ''
          }`}
          style={{
            right: `calc(${isSmallScreen ? 16 : 80} * var(--u))`,
            top: isSmallScreen ? '91.5%' : '93%',
            height: `calc(${isSmallScreen ? 46 : 64} * var(--u))`,
            paddingLeft: `calc(${isSmallScreen ? 24 : 34} * var(--u))`,
            paddingRight: `calc(${isSmallScreen ? 24 : 34} * var(--u))`,
            fontSize: `calc(${isSmallScreen ? 19 : 27} * var(--u))`,
            transform: 'translateY(-50%)',
            zIndex: 7,
          }}
        >
          ارتشفها الآن
        </button>
      </section>

      {/* ==================== SECTION 2: RIBBON MARQUEE + DISCOVER ==================== */}
      <section id="s2" className="kumo-section kumo-bg-s2 overflow-visible">
        {/* Flowing Cream Ribbon Band with Continuous Arabic Ruq'ah Marquee (z-index 4) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 right-0 w-full"
          style={{
            top: `calc(${isSmallScreen ? -8 : -30} * var(--u))`,
            height: `calc(${isSmallScreen ? 80 : 260} * var(--u))`,
            zIndex: 4,
          }}
        >
          <svg
            viewBox="0 0 1440 260"
            preserveAspectRatio="none"
            className="w-full h-full overflow-visible"
          >
            <defs>
              <path
                id="kumo-ribbon-path"
                d="M-260 70 C 120 30, 380 210, 760 190 S 1300 40, 1700 70"
              />
            </defs>
            <use
              href="#kumo-ribbon-path"
              fill="none"
              stroke="#FFF5F7"
              strokeWidth="150"
            />
            <text
              dy="26"
              fill="#C9476E"
              className="font-ruqaa"
              style={{ fontSize: isSmallScreen ? '92px' : '76px' }}
            >
              <textPath ref={textPathRef} href="#kumo-ribbon-path" startOffset="0px">
                {ribbonPhrase}
              </textPath>
            </text>
          </svg>
        </div>

        {/* Section 2 Copy Block (z-index 7, sits above the 3D canvas) */}
        <div
          dir="rtl"
          data-story-block="s2"
          className={`absolute ${revealedBlocks.s2 ? 'story-block-visible' : ''}`}
          style={
            isSmallScreen
              ? {
                  left: `calc(22 * var(--u))`,
                  right: `calc(22 * var(--u))`,
                  top: `calc(110 * var(--u))`,
                  zIndex: 7,
                }
              : {
                  left: `calc(56 * var(--u))`,
                  top: '54%',
                  transform: 'translateY(-50%)',
                  width: `calc(520 * var(--u))`,
                  zIndex: 7,
                }
          }
        >
          <h2
            className="font-ruqaa text-[#4A1B2C] story-reveal-item"
            style={{
              fontSize: `calc(${isSmallScreen ? 42 : 70} * var(--u))`,
              lineHeight: 1.08,
              marginBottom: `calc(24 * var(--u))`,
            }}
          >
            اكتشف السحابة
            <br />
            في كل
            <br />
            رشفة.
          </h2>
          <p
            className="font-ui text-[#4A1B2C]/92 story-reveal-item story-delay-1"
            style={{
              fontSize: `calc(${isSmallScreen ? 14.5 : 19} * var(--u))`,
              lineHeight: 1.55,
              maxWidth: `calc(430 * var(--u))`,
              marginBottom: `calc(34 * var(--u))`,
            }}
          >
            ماتشا يابانية مخملية، فراولة طبيعية حلوة وحليب مثلج بارد تجتمع في لاتيه حالم خفيف
            كالسحاب. ناعم، منعش وبروح كومو.
          </p>
          <button
            type="button"
            onClick={() => scrollToSection('shop')}
            className="font-ruqaa rounded-full bg-[#4A1B2C] text-white inline-flex items-center justify-center whitespace-nowrap kumo-btn-scale cursor-pointer story-reveal-item story-delay-2"
            style={{
              height: `calc(${isSmallScreen ? 46 : 58} * var(--u))`,
              paddingLeft: `calc(32 * var(--u))`,
              paddingRight: `calc(32 * var(--u))`,
              fontSize: `calc(${isSmallScreen ? 17 : 23} * var(--u))`,
            }}
          >
            اكتشف النكهات
          </button>
        </div>
      </section>

      {/* ==================== SECTION 3: CRAFT + WAVE ==================== */}
      <section id="s3" className="kumo-section kumo-bg-s3 overflow-visible">
        <div
          dir="rtl"
          data-story-block="s3"
          className={`absolute ${revealedBlocks.s3 ? 'story-block-visible' : ''}`}
          style={
            isSmallScreen
              ? {
                  left: `calc(22 * var(--u))`,
                  right: `calc(22 * var(--u))`,
                  top: `calc(120 * var(--u))`,
                  zIndex: 7,
                }
              : {
                  left: '56.5%',
                  top: '47%',
                  transform: 'translateY(-50%)',
                  width: `calc(580 * var(--u))`,
                  zIndex: 7,
                }
          }
        >
          <h2
            className="font-ruqaa text-[#4A1B2C] story-reveal-item"
            style={{
              fontSize: `calc(${isSmallScreen ? 42 : 70} * var(--u))`,
              lineHeight: 1.08,
              marginBottom: `calc(24 * var(--u))`,
            }}
          >
            مزيج يمنحك
            <br />
            إحساساً مختلفاً
          </h2>
          <p
            className="font-ui text-[#4A1B2C]/92 story-reveal-item story-delay-1"
            style={{
              fontSize: `calc(${isSmallScreen ? 14.5 : 19} * var(--u))`,
              lineHeight: 1.55,
              maxWidth: `calc(450 * var(--u))`,
              marginBottom: `calc(34 * var(--u))`,
            }}
          >
            ماتشا احتفالية من الدرجة الأولى تُخفق يدوياً حتى تصبح سحابة هوائية وتُسكب فوق حليب
            الفراولة الطازجة. لونان، طبقتان، ورشفة واحدة لا تُنسى.
          </p>
          <button
            type="button"
            onClick={() => scrollToSection('shop')}
            className="font-ruqaa rounded-full bg-[#4A1B2C] text-white inline-flex items-center justify-center whitespace-nowrap kumo-btn-scale cursor-pointer story-reveal-item story-delay-2"
            style={{
              height: `calc(${isSmallScreen ? 46 : 58} * var(--u))`,
              paddingLeft: `calc(32 * var(--u))`,
              paddingRight: `calc(32 * var(--u))`,
              fontSize: `calc(${isSmallScreen ? 17 : 23} * var(--u))`,
            }}
          >
            تسوّق التشكيلة
          </button>
        </div>

        {/* Cream Wave Band straddling the Section 3 / Section 4 boundary (z-index 4) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 right-0 w-full"
          style={{
            bottom: `calc(${isSmallScreen ? -50 : -150} * var(--u))`,
            height: `calc(${isSmallScreen ? 100 : 300} * var(--u))`,
            zIndex: 4,
          }}
        >
          <svg
            viewBox="0 0 1440 300"
            preserveAspectRatio="none"
            className="w-full h-full overflow-visible"
          >
            <path
              d="M-80 150 C 140 60, 330 40, 560 110 S 980 250, 1180 170 S 1420 40, 1540 80"
              fill="none"
              stroke="#FFF5F7"
              strokeWidth="130"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </section>

      {/* ==================== SECTION 4: DESIGNED TO BE SEEN ==================== */}
      <section id="s4" className="kumo-section kumo-bg-s4 overflow-hidden">
        <div
          dir="rtl"
          data-story-block="s4"
          className={`absolute ${revealedBlocks.s4 ? 'story-block-visible' : ''}`}
          style={
            isSmallScreen
              ? {
                  left: `calc(22 * var(--u))`,
                  right: `calc(22 * var(--u))`,
                  top: `calc(140 * var(--u))`,
                  zIndex: 7,
                }
              : {
                  left: `calc(56 * var(--u))`,
                  top: '55%',
                  transform: 'translateY(-50%)',
                  width: `calc(520 * var(--u))`,
                  zIndex: 7,
                }
          }
        >
          <h2
            className="font-ruqaa text-[#4A1B2C] story-reveal-item"
            style={{
              fontSize: `calc(${isSmallScreen ? 42 : 70} * var(--u))`,
              lineHeight: 1.08,
              marginBottom: `calc(24 * var(--u))`,
            }}
          >
            صُمّم ليُرى
            <br />
            قبل أن
            <br />
            يُرتشف.
          </h2>
          <p
            className="font-ui text-[#4A1B2C]/92 story-reveal-item story-delay-1"
            style={{
              fontSize: `calc(${isSmallScreen ? 14.5 : 19} * var(--u))`,
              lineHeight: 1.55,
              maxWidth: `calc(430 * var(--u))`,
              marginBottom: `calc(34 * var(--u))`,
            }}
          >
            كوب شفاف يكشف كل طبقة وردية وخضراء بتدرّجها الطبيعي، صُنع ليبدو مبهجاً في يدك بقدر
            روعة مذاقه في أمسياتك الهادئة.
          </p>
          <div className="flex flex-wrap items-center gap-3 story-reveal-item story-delay-2">
            <button
              type="button"
              onClick={() => scrollToSection('shop')}
              className="font-ruqaa rounded-full bg-[#4A1B2C] text-white inline-flex items-center justify-center whitespace-nowrap kumo-btn-scale cursor-pointer"
              style={{
                height: `calc(${isSmallScreen ? 46 : 58} * var(--u))`,
                paddingLeft: `calc(32 * var(--u))`,
                paddingRight: `calc(32 * var(--u))`,
                fontSize: `calc(${isSmallScreen ? 17 : 23} * var(--u))`,
              }}
            >
              اطلب كوبك الآن
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('hero')}
              className="font-ui font-bold rounded-full border-2 border-[#4A1B2C]/75 text-[#4A1B2C] inline-flex items-center justify-center whitespace-nowrap kumo-btn-scale cursor-pointer"
              style={{
                height: `calc(${isSmallScreen ? 46 : 58} * var(--u))`,
                paddingLeft: `calc(24 * var(--u))`,
                paddingRight: `calc(24 * var(--u))`,
                fontSize: `calc(${isSmallScreen ? 14 : 16} * var(--u))`,
              }}
            >
              استعراض الكوب
            </button>
          </div>
        </div>
      </section>

      {/* ==================== SECTION 5: ARABIC E-COMMERCE SHOP ==================== */}
      <ShopSection
        active3DProductId={activeProductId}
        onPreview3D={handlePreview3DFromShop}
        onAddToCart={addToCart}
      />

      {/* ==================== FOOTER ==================== */}
      <footer
        className="relative w-full bg-[#4A1B2C] text-[#FFF5F7] py-14 px-6 sm:px-10"
        style={{ zIndex: 7 }}
      >
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <span className="font-ruqaa text-4xl text-white block mb-2">كومو</span>
            <p className="text-sm text-[#FFF5F7]/75 max-w-md leading-relaxed">
              ماتشا وفراولة لاتيه السحابة — يُحضّر طازجاً يومياً مع توصيل مبرد في القاهرة والجيزة
              والإسكندرية والدلتا.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm font-semibold text-[#FFF5F7]/85">
            <button
              type="button"
              onClick={() => scrollToSection('hero')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              الرئيسية
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('s2')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              قصة كومو
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('shop')}
              className="hover:text-white transition-colors cursor-pointer"
            >
              قائمة المشروبات
            </button>
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="hover:text-white transition-colors cursor-pointer"
            >
              سلة المشتريات ({formatNumberAr(totalCartCount)})
            </button>
          </div>
        </div>

        <div className="max-w-7xl mx-auto mt-10 pt-6 border-t border-white/12 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FFF5F7]/65">
          <span>© ٢٠٢٦ كومو مصر — جميع الحقوق محفوظة.</span>
          <span>العملة: الجنيه المصري (ج.م) · إنستا باي · فودافون كاش · ميزة · الدفع عند الاستلام</span>
        </div>
      </footer>

      {/* ==================== CART DRAWER ==================== */}
      <CartDrawer
        open={cartOpen}
        items={cart}
        promoCode={promoCode}
        discountPercent={discountPercent}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveItem}
        onApplyPromo={handleApplyPromo}
        onClearPromo={handleClearPromo}
        onCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      {/* ==================== EGYPTIAN CHECKOUT MODAL ==================== */}
      <CheckoutModal
        open={checkoutOpen}
        items={cart}
        discountPercent={discountPercent}
        onClose={() => setCheckoutOpen(false)}
        onOrderSuccess={handleOrderSuccess}
      />

      {/* ==================== ADD-TO-CART TOAST ==================== */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 px-5 py-3.5 rounded-2xl bg-[#4A1B2C] text-white shadow-xl border border-white/15 max-w-sm"
        >
          <span className="w-7 h-7 rounded-full bg-[#3F7A38] text-white flex items-center justify-center shrink-0">
            <Check className="w-4 h-4" />
          </span>
          <span className="text-xs sm:text-sm font-bold leading-snug">{toastMsg}</span>
          <button
            type="button"
            onClick={() => {
              setToastMsg(null);
              setCartOpen(true);
            }}
            className="text-xs font-bold text-[#F4A3B8] hover:text-white underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            عرض السلة
          </button>
        </div>
      )}
    </div>
  );
}

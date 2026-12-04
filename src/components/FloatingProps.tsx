import { useEffect, useState } from 'react';

export const PROP_SPRITE_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261204_135328_48def163-4c13-47a0-9ed2-1f4cffa869c5.png&w=1024&q=85';

interface FloatingPropsLayerProps {
  visible: boolean;
  isSmallScreen: boolean;
}

function HalvedStrawberrySvg() {
  return (
    <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
      <path
        d="M60 18 C88 18 102 42 94 70 C87 94 70 108 60 110 C50 108 33 94 26 70 C18 42 32 18 60 18 Z"
        fill="#E03152"
      />
      <path
        d="M60 28 C80 28 90 46 84 68 C78 86 66 98 60 100 C54 98 42 86 36 68 C30 46 40 28 60 28 Z"
        fill="#F89EB0"
      />
      <path
        d="M60 36 C70 36 76 48 72 64 C68 78 63 86 60 88 C57 86 52 78 48 64 C44 48 50 36 60 36 Z"
        fill="#FFF1F4"
      />
      <path d="M44 20 C52 8 68 8 76 20 C68 24 52 24 44 20 Z" fill="#4C8B3E" />
      <path d="M58 6 L62 6 L61 20 L59 20 Z" fill="#3B7230" />
      <g fill="#F8D29D">
        <ellipse cx="42" cy="52" rx="1.8" ry="3" />
        <ellipse cx="78" cy="52" rx="1.8" ry="3" />
        <ellipse cx="45" cy="72" rx="1.8" ry="3" />
        <ellipse cx="75" cy="72" rx="1.8" ry="3" />
        <ellipse cx="52" cy="88" rx="1.6" ry="2.6" />
        <ellipse cx="68" cy="88" rx="1.6" ry="2.6" />
      </g>
    </svg>
  );
}

function MatchaWhiskSvg() {
  return (
    <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
      <rect x="47" y="74" width="26" height="36" rx="8" fill="#D5AE78" />
      <rect x="46" y="70" width="28" height="7" rx="3" fill="#B68B52" />
      <path
        d="M47 72 C32 54 28 32 36 16 C44 10 76 10 84 16 C92 32 88 54 73 72 Z"
        fill="none"
        stroke="#CFA468"
        strokeWidth="4"
      />
      <g stroke="#DFB982" strokeWidth="2.4" fill="none" strokeLinecap="round">
        <path d="M51 72 C41 52 38 30 44 14" />
        <path d="M56 72 C51 50 50 30 53 12" />
        <path d="M60 72 L60 12" />
        <path d="M64 72 C69 50 70 30 67 12" />
        <path d="M69 72 C79 52 82 30 76 14" />
      </g>
      <ellipse cx="60" cy="24" rx="22" ry="6" fill="#77A844" opacity="0.55" />
    </svg>
  );
}

function WholeStrawberrySvg() {
  return (
    <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
      <path
        d="M60 22 C86 22 100 44 92 72 C84 96 70 108 60 110 C50 108 36 96 28 72 C20 44 34 22 60 22 Z"
        fill="#D62346"
      />
      <ellipse cx="47" cy="46" rx="8" ry="14" fill="#F05D78" opacity="0.45" transform="rotate(-18 47 46)" />
      <path d="M38 24 C48 12 72 12 82 24 C70 30 50 30 38 24 Z" fill="#4C8B3E" />
      <path d="M46 18 L60 28 L74 18 L68 30 L52 30 Z" fill="#63A84F" />
      <g fill="#FDE08D">
        <circle cx="44" cy="48" r="2" />
        <circle cx="60" cy="45" r="2" />
        <circle cx="76" cy="48" r="2" />
        <circle cx="38" cy="64" r="2" />
        <circle cx="52" cy="62" r="2" />
        <circle cx="68" cy="62" r="2" />
        <circle cx="80" cy="64" r="2" />
        <circle cx="48" cy="80" r="2" />
        <circle cx="60" cy="78" r="2" />
        <circle cx="72" cy="80" r="2" />
        <circle cx="60" cy="95" r="2" />
      </g>
    </svg>
  );
}

function MatchaPuffSvg() {
  return (
    <svg viewBox="0 0 120 120" className="w-full h-full" aria-hidden="true">
      <circle cx="58" cy="62" r="28" fill="#74A842" opacity="0.88" />
      <circle cx="38" cy="68" r="19" fill="#88B955" opacity="0.86" />
      <circle cx="78" cy="64" r="21" fill="#669836" opacity="0.84" />
      <circle cx="56" cy="44" r="20" fill="#92C160" opacity="0.88" />
      <circle cx="30" cy="42" r="5" fill="#7CAF4A" opacity="0.7" />
      <circle cx="88" cy="42" r="6" fill="#6D9F3C" opacity="0.65" />
      <circle cx="96" cy="76" r="4" fill="#84B552" opacity="0.75" />
      <circle cx="24" cy="84" r="3.5" fill="#74A842" opacity="0.6" />
    </svg>
  );
}

export function FloatingProps({ visible, isSmallScreen }: FloatingPropsLayerProps) {
  const [spriteOk, setSpriteOk] = useState(false);

  useEffect(() => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.onload = () => setSpriteOk(true);
    img.onerror = () => setSpriteOk(false);
    img.src = PROP_SPRITE_URL;
  }, []);

  const propsConfig = [
    {
      id: 'c1',
      bgPos: '0% 0%',
      desktop: { left: '22.5%', top: '15.5%', size: 165, transform: 'rotate(-8deg)' },
      mobile: { left: '38%', top: '12.5%', size: 80, transform: 'rotate(-8deg)' },
      fallback: <HalvedStrawberrySvg />,
    },
    {
      id: 'c2',
      bgPos: '100% 0%',
      desktop: { left: '69.2%', top: '23%', size: 170, transform: 'rotate(14deg)' },
      mobile: { left: '79%', top: '15%', size: 76, transform: 'rotate(14deg)' },
      fallback: <MatchaWhiskSvg />,
    },
    {
      id: 'c3',
      bgPos: '0% 100%',
      desktop: { left: '73.6%', top: '43.5%', size: 150, transform: 'rotate(-6deg) scaleY(.92)' },
      mobile: { left: '80%', top: '41%', size: 66, transform: 'rotate(-6deg) scaleY(.92)' },
      fallback: <WholeStrawberrySvg />,
    },
    {
      id: 'c4',
      bgPos: '100% 100%',
      desktop: { left: '22%', top: '61.5%', size: 165, transform: 'rotate(-24deg)' },
      mobile: { left: '31%', top: '44%', size: 76, transform: 'rotate(-24deg)' },
      fallback: <MatchaPuffSvg />,
    },
  ];

  return (
    <>
      {propsConfig.map((p, idx) => {
        const pos = isSmallScreen ? p.mobile : p.desktop;
        return (
          <div
            key={p.id}
            aria-hidden="true"
            className="pointer-events-none absolute"
            style={{
              left: pos.left,
              top: pos.top,
              width: `calc(${pos.size} * var(--u))`,
              height: `calc(${pos.size} * var(--u))`,
              zIndex: 7,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <div
              className={`w-full h-full hero-prop-pop ${visible ? 'is-visible' : ''}`}
              style={{ transitionDelay: `${idx * 65}ms` }}
            >
              <div
                className="w-full h-full prop-shadow"
                style={{
                  transform: pos.transform,
                  ...(spriteOk
                    ? {
                        backgroundImage: `url("${PROP_SPRITE_URL}")`,
                        backgroundSize: '200% 200%',
                        backgroundPosition: p.bgPos,
                        backgroundRepeat: 'no-repeat',
                      }
                    : {}),
                }}
              >
                {!spriteOk && p.fallback}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}

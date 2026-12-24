import { useState } from 'react';
import {
  Activity,
  Bandage,
  Droplets,
  Package,
  Pill,
  ShieldPlus,
  Stethoscope,
} from 'lucide-react';

export const HERO_IMAGE_URL = '/src/assets/images/hero_pharmacy_editorial_1797846730034.jpg';

const PRODUCT_IMAGES: Record<string, string> = {
  vitamins: '/src/assets/images/product_vitamins_bottle_1797846730205.jpg',
  bp_monitor: '/src/assets/images/product_bp_monitor_1797846731718.jpg',
  skincare: '/src/assets/images/product_skincare_derma_1797846732085.jpg',
  ayurvedic: '/src/assets/images/product_ayurvedic_wellness_1797846731583.jpg',
  baby_care: '/src/assets/images/product_baby_care_1797846730736.jpg',
  rx_tablet: '/src/assets/images/product_rx_tablet_1797850571061.jpg',
  rx_capsule: '/src/assets/images/product_rx_capsule_1797850570162.jpg',
  otc_tablet: '/src/assets/images/product_otc_tablet_1797850570316.jpg',
  diabetes: '/src/assets/images/product_diabetes_strips_1797850568134.jpg',
  first_aid: '/src/assets/images/product_first_aid_kit_1797850569710.jpg',
  nutrition: '/src/assets/images/product_nutrition_sachets_1797850569755.jpg',
};

const CATEGORY_IMAGE_MAP: Record<string, string> = {
  'prescription-medicines': 'rx_tablet',
  'otc-medicines': 'otc_tablet',
  'vitamins-supplements': 'vitamins',
  'diabetes-care': 'diabetes',
  'personal-care': 'skincare',
  'baby-care': 'baby_care',
  'medical-devices': 'bp_monitor',
  'first-aid': 'first_aid',
  nutrition: 'nutrition',
  'ayurvedic-products': 'ayurvedic',
};

export function getCategoryImageKey(slug: string): string {
  return CATEGORY_IMAGE_MAP[slug] ?? 'rx_capsule';
}

export function MediNestLogo({
  className = '',
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0 drop-shadow-xs"
      >
        <defs>
          <linearGradient id="mnLogoGrad" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#10B981" />
            <stop offset="50%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#6366F1" />
          </linearGradient>
        </defs>
        <rect
          width="32"
          height="32"
          rx="8"
          fill={inverted ? 'rgba(255,255,255,0.22)' : 'url(#mnLogoGrad)'}
          stroke={inverted ? 'rgba(255,255,255,0.55)' : 'none'}
          strokeWidth={inverted ? '1.2' : '0'}
        />
        <path
          d="M16 7.5C11.3056 7.5 7.5 11.3056 7.5 16C7.5 20.6944 11.3056 24.5 16 24.5C20.6944 24.5 24.5 20.6944 24.5 16"
          stroke="white"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M16 11.5V20.5M11.5 16H20.5"
          stroke="white"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display text-[15px] font-bold tracking-tight ${
            inverted ? 'text-white' : 'text-mn-gradient'
          }`}
        >
          Shri Ram Medical
        </span>
        <span
          className={`mt-0.5 text-[10px] font-semibold tracking-wide ${
            inverted ? 'text-[#CCFBF1]' : 'text-[#475569]'
          }`}
        >
          And General Stores
        </span>
      </span>
    </span>
  );
}

interface ProductVisualProps {
  imageKey: string;
  alt: string;
  dosageForm?: string;
  className?: string;
}

export function ProductVisual({ imageKey, alt, dosageForm, className = '' }: ProductVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = PRODUCT_IMAGES[imageKey];

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  // Bespoke clinical studio vector fallback for slots beyond the 6 generated photos
  const palette: Record<string, { bg: string; accent: string; label: string; Icon: typeof Pill }> = {
    rx_tablet: { bg: 'from-[#EFF6FF] to-[#E2E8F0]', accent: '#2563EB', label: dosageForm || 'Prescription Tablet', Icon: Pill },
    rx_capsule: { bg: 'from-[#F0FDFA] to-[#E2E8F0]', accent: '#0D9488', label: dosageForm || 'Prescription Capsule', Icon: ShieldPlus },
    otc_tablet: { bg: 'from-[#F8FAFC] to-[#E2E8F0]', accent: '#0F766E', label: dosageForm || 'OTC Relief', Icon: Pill },
    diabetes: { bg: 'from-[#EFF6FF] to-[#DBEAFE]', accent: '#1D4ED8', label: dosageForm || 'Glucose Care', Icon: Activity },
    first_aid: { bg: 'from-[#FEF2F2] to-[#F1F5F9]', accent: '#DC2626', label: dosageForm || 'First Aid', Icon: Bandage },
    nutrition: { bg: 'from-[#F0FDFA] to-[#CCFBF1]', accent: '#0D9488', label: dosageForm || 'Hydration', Icon: Droplets },
    bp_monitor: { bg: 'from-[#F8FAFC] to-[#E2E8F0]', accent: '#2563EB', label: dosageForm || 'Diagnostic', Icon: Stethoscope },
  };
  const cfg = palette[imageKey] ?? {
    bg: 'from-[#F8FAFC] to-[#E2E8F0]',
    accent: '#0D9488',
    label: dosageForm || 'Pharmacy Item',
    Icon: Package,
  };
  const Icon = cfg.Icon;

  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br ${cfg.bg} p-6 ${className}`}
    >
      <div className="relative flex h-24 w-32 items-center justify-center rounded-lg border border-white/80 bg-white shadow-sm">
        <div
          className="absolute inset-x-0 top-0 h-2 rounded-t-lg"
          style={{ backgroundColor: cfg.accent }}
        />
        <Icon className="h-9 w-9" style={{ color: cfg.accent }} strokeWidth={1.6} />
      </div>
      <span className="mt-3 text-[11px] font-medium text-[#475569]">{cfg.label}</span>
    </div>
  );
}

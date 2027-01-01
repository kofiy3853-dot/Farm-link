'use client';

import React, { useId } from 'react';

interface IllustrationProps {
  size?: number;
  className?: string;
}

export interface CategoryIllustrationProps extends IllustrationProps {
  category?: string;
}

export interface CropIllustrationProps extends IllustrationProps {
  crop?: string;
}

const CATEGORY_ACCENTS: Record<string, string> = {
  ALL: '#10b981',
  VEGETABLES: '#22c55e',
  FRUITS: '#f59e0b',
  GRAINS: '#eab308',
  TUBERS: '#d97706',
  LEGUMES: '#34d399',
  SPICES: '#ef4444',
  NUTS: '#f59e0b',
  CASH_CROPS: '#b45309',
  DAIRY: '#38bdf8',
  MEAT: '#f43f5e',
  POULTRY: '#fbbf24',
  SEAFOOD: '#06b6d4',
  LIVESTOCK: '#a3e635',
  PROCESSED: '#f97316',
  INPUTS: '#10b981',
  OTHER: '#8b5cf6',
};

/** Returns a curated accent hex color for a given product category. */
export function getCategoryAccent(category?: string): string {
  if (!category) return CATEGORY_ACCENTS.OTHER;
  return CATEGORY_ACCENTS[category.trim().toUpperCase()] ?? CATEGORY_ACCENTS.OTHER;
}

function SvgFrame({
  size = 48,
  className,
  children,
}: IllustrationProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {children}
    </svg>
  );
}

/** Woven Ghanaian harvest basket brimming with fresh produce, grain & leaves. */
function AllProduceArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-bask`} x1="12" y1="30" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#92400e" />
        </linearGradient>
        <linearGradient id={`${uid}-rim`} x1="10" y1="28" x2="54" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id={`${uid}-leaf`} x1="18" y1="12" x2="36" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id={`${uid}-tom`} x1="28" y1="16" x2="44" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="100%" stopColor="#dc2626" />
        </linearGradient>
      </defs>
      {/* Back grain sheaf */}
      <path d="M44 10 C42 18, 41 24, 41 30" stroke="#fcd34d" strokeWidth="2.2" strokeLinecap="round" />
      <ellipse cx="45" cy="14" rx="2.4" ry="4.5" transform="rotate(18 45 14)" fill="#fde68a" />
      <ellipse cx="42" cy="19" rx="2.2" ry="4" transform="rotate(12 42 19)" fill="#fbbf24" />
      {/* Leafy greens */}
      <path d="M18 30 C13 21, 17 12, 26 14 C31 18, 28 27, 24 30 Z" fill={`url(#${uid}-leaf)`} />
      <path d="M19 28 C21 22, 23 18, 25 15" stroke="#a7f3d0" strokeWidth="1.2" strokeLinecap="round" />
      {/* Citrus / Fruit */}
      <circle cx="29" cy="24" r="6.5" fill="#f59e0b" />
      <circle cx="27" cy="22" r="2" fill="#fde68a" opacity="0.55" />
      {/* Ripe tomato */}
      <circle cx="38" cy="24.5" r="6.5" fill={`url(#${uid}-tom)`} />
      <path d="M36 18.5 L38 20.5 L40 18.5 M38 17.5 L38 20" stroke="#10b981" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      {/* Basket body */}
      <path d="M13 32 L51 32 L46 51 C45.2 53.6, 42.8 55, 40 55 L24 55 C21.2 55, 18.8 53.6, 18 51 Z" fill={`url(#${uid}-bask)`} />
      {/* Woven texture */}
      <path d="M15.5 39 H48.5 M17.5 46 H46.5" stroke="#78350f" strokeWidth="1.5" opacity="0.7" />
      <path d="M23 32 L25 55 M32 32 L32 55 M41 32 L39 55" stroke="#fbbf24" strokeWidth="1.3" opacity="0.45" />
      {/* Basket rim */}
      <rect x="10" y="28.5" width="44" height="5.5" rx="2.75" fill={`url(#${uid}-rim)`} />
    </>
  );
}

/** Crisp leafy greens beside a glossy vine tomato. */
function VegetablesArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-cab`} x1="12" y1="14" x2="40" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="100%" stopColor="#15803d" />
        </linearGradient>
        <radialGradient id={`${uid}-tom`} cx="41" cy="36" r="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f87171" />
          <stop offset="65%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#b91c1c" />
        </radialGradient>
      </defs>
      {/* Leafy cabbage */}
      <path d="M12 34 C10 21, 20 12, 31 15 C39 17, 42 26, 38 38 C34 48, 15 48, 12 34 Z" fill={`url(#${uid}-cab)`} />
      <path d="M16 37 C17 26, 24 21, 33 21 C31 29, 26 37, 19 42 Z" fill="#86efac" opacity="0.42" />
      <path d="M25 46 C25 36, 27 28, 30 20" stroke="#dcfce7" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
      <path d="M25.5 34 L20 29 M26.5 29 L32 26" stroke="#dcfce7" strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
      {/* Vine tomato */}
      <ellipse cx="42" cy="40" rx="12" ry="11" fill={`url(#${uid}-tom)`} />
      <ellipse cx="38" cy="36" rx="3.2" ry="2" transform="rotate(-25 38 36)" fill="#fecaca" opacity="0.55" />
      {/* Tomato calyx */}
      <path d="M37 29.5 L42 32 L47 29.5 M39 27.5 L42 32 L45 27.5 M42 25 V31" stroke="#10b981" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

/** Tropical Ghanaian pineapple with diamond pattern & citrus slice. */
function FruitsArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-pine`} x1="20" y1="22" x2="42" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id={`${uid}-crown`} x1="24" y1="8" x2="36" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34d399" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
      </defs>
      {/* Crown */}
      <path d="M28 24 C22 18, 17 15, 16 11 C21 12, 26 15, 29 21 Z" fill={`url(#${uid}-crown)`} />
      <path d="M32 24 C38 18, 43 15, 44 11 C39 12, 34 15, 31 21 Z" fill={`url(#${uid}-crown)`} />
      <path d="M27 23 C26 15, 28 9, 30 7 C32 9, 34 15, 33 23 Z" fill="#10b981" />
      {/* Pineapple body */}
      <ellipse cx="30" cy="39" rx="12" ry="15" fill={`url(#${uid}-pine)`} />
      {/* Diamond lattice */}
      <path d="M22 30 L38 46 M20 38 L33 51 M26 26 L40 40" stroke="#92400e" strokeWidth="1.2" opacity="0.45" strokeLinecap="round" />
      <path d="M38 30 L22 46 M40 38 L27 51 M34 26 L20 40" stroke="#92400e" strokeWidth="1.2" opacity="0.45" strokeLinecap="round" />
      {/* Mango / citrus slice */}
      <path d="M38 46 A11 11 0 0 0 54 38 L46 38 Z" fill="#f97316" />
      <path d="M40 45 A9 9 0 0 0 52 39 L46 39 Z" fill="#fde047" />
    </>
  );
}

/** Golden sorghum / rice wheat stalks tied into a harvest sheaf. */
function GrainsArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-grain`} x1="16" y1="10" x2="48" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#ca8a04" />
        </linearGradient>
      </defs>
      {/* Stalk stems */}
      <path d="M27 54 C28 40, 25 26, 20 14" stroke="#eab308" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M32 55 L32 10" stroke="#facc15" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M37 54 C36 40, 39 26, 44 14" stroke="#eab308" strokeWidth="2.2" strokeLinecap="round" />
      {/* Center ear */}
      {[14, 20, 26, 32].map((y) => (
        <React.Fragment key={y}>
          <ellipse cx="28.5" cy={y} rx="2.6" ry="4.5" transform={`rotate(-28 28.5 ${y})`} fill={`url(#${uid}-grain)`} />
          <ellipse cx="35.5" cy={y} rx="2.6" ry="4.5" transform={`rotate(28 35.5 ${y})`} fill={`url(#${uid}-grain)`} />
        </React.Fragment>
      ))}
      <ellipse cx="32" cy="10" rx="2.4" ry="4.2" fill="#fef08a" />
      {/* Side ear grains */}
      <ellipse cx="19" cy="19" rx="2.2" ry="4" transform="rotate(-35 19 19)" fill="#fbbf24" />
      <ellipse cx="23.5" cy="24" rx="2.2" ry="4" transform="rotate(-25 23.5 24)" fill="#fbbf24" />
      <ellipse cx="45" cy="19" rx="2.2" ry="4" transform="rotate(35 45 19)" fill="#fbbf24" />
      <ellipse cx="40.5" cy="24" rx="2.2" ry="4" transform="rotate(25 40.5 24)" fill="#fbbf24" />
      {/* Sheaf tie */}
      <rect x="24" y="42" width="16" height="4.5" rx="2.25" fill="#10b981" />
      <path d="M27 46 L23 52 M37 46 L41 52" stroke="#10b981" strokeWidth="2" strokeLinecap="round" />
    </>
  );
}

/** Authentic West African yam tubers with cut cross-section. */
function TubersArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-yam`} x1="12" y1="20" x2="50" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#57260a" />
        </linearGradient>
        <linearGradient id={`${uid}-flesh`} x1="36" y1="36" x2="50" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="100%" stopColor="#fde68a" />
        </linearGradient>
      </defs>
      {/* Sprout leaf */}
      <path d="M22 21 C20 14, 24 10, 29 12 C28 17, 25 20, 22 21 Z" fill="#10b981" />
      {/* Large curved yam */}
      <path
        d="M12 31 C11 22, 23 18, 34 22 C43 25, 48 33, 44 41 C40 47, 26 47, 17 42 C13 39, 12 35, 12 31 Z"
        fill={`url(#${uid}-yam)`}
      />
      {/* Bark ridges */}
      <path d="M18 28 C21 27, 23 28, 25 29 M29 27 C32 27, 34 28, 36 30 M20 36 C23 36, 25 37, 28 37" stroke="#fde68a" strokeWidth="1.2" opacity="0.32" strokeLinecap="round" />
      {/* Cut yam front piece */}
      <path d="M30 46 C30 39, 36 34, 44 35 C51 36, 54 43, 51 49 C48 54, 37 54, 32 50 C30 49, 30 47, 30 46 Z" fill="#78350f" />
      <ellipse cx="44.5" cy="43.5" rx="7.5" ry="6.2" transform="rotate(-12 44.5 43.5)" fill={`url(#${uid}-flesh)`} />
      <ellipse cx="44.5" cy="43.5" rx="4.5" ry="3.5" transform="rotate(-12 44.5 43.5)" fill="#fef9c3" opacity="0.65" />
    </>
  );
}

/** Botanical split legume/soybean pod revealing plump beans. */
function LegumesArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-pod`} x1="12" y1="14" x2="52" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4ade80" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
      </defs>
      {/* Vine & leaf */}
      <path d="M16 18 C12 12, 16 8, 22 10 C23 14, 20 17, 16 18 Z" fill="#34d399" />
      {/* Pod outer curve */}
      <path
        d="M14 19 C17 34, 30 47, 49 50 C52 50, 53 45, 50 42 C36 36, 26 26, 21 15 C19 13, 14 15, 14 19 Z"
        fill={`url(#${uid}-pod)`}
      />
      {/* Inner pod trough */}
      <path d="M18 20 C22 32, 33 43, 47 46" stroke="#064e3b" strokeWidth="5.5" strokeLinecap="round" opacity="0.55" />
      {/* Plump beans */}
      <circle cx="22" cy="23" r="4.2" fill="#bbf7d0" />
      <circle cx="21" cy="21.8" r="1.4" fill="#ffffff" opacity="0.7" />
      <circle cx="29.5" cy="32" r="4.4" fill="#a7f3d0" />
      <circle cx="28.3" cy="30.8" r="1.4" fill="#ffffff" opacity="0.7" />
      <circle cx="38.5" cy="40.5" r="4.4" fill="#bbf7d0" />
      <circle cx="37.3" cy="39.3" r="1.4" fill="#ffffff" opacity="0.7" />
      <circle cx="46.5" cy="45" r="3.6" fill="#a7f3d0" />
    </>
  );
}

/** Ghanaian chili pepper & aromatic herb leaf. */
function SpicesArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-chili`} x1="20" y1="16" x2="48" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f87171" />
          <stop offset="55%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
      </defs>
      {/* Aromatic herb leaf */}
      <path d="M14 40 C12 29, 20 20, 31 23 C31 33, 24 41, 14 40 Z" fill="#10b981" />
      <path d="M16 39 C20 34, 24 29, 29 25" stroke="#a7f3d0" strokeWidth="1.3" strokeLinecap="round" />
      {/* Chili stem */}
      <path d="M40 12 C42 15, 42 19, 39 22" stroke="#10b981" strokeWidth="3" strokeLinecap="round" />
      <path d="M34 21 C37 19, 43 20, 46 24" stroke="#34d399" strokeWidth="2.6" strokeLinecap="round" />
      {/* Chili pod */}
      <path
        d="M34 21 C41 20, 48 25, 47 34 C46 43, 35 51, 22 53 C20 53.5, 19 51, 21 49 C29 43, 32 36, 32 27 C32 24, 33 22, 34 21 Z"
        fill={`url(#${uid}-chili)`}
      />
      {/* Highlight */}
      <path d="M41 28 C41 35, 37 42, 29 47" stroke="#fecaca" strokeWidth="1.8" strokeLinecap="round" opacity="0.65" />
    </>
  );
}

/** Groundnut / peanut pod & roasted cashew curve. */
function NutsArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-shell`} x1="12" y1="18" x2="42" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fcd34d" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id={`${uid}-cash`} x1="34" y1="22" x2="52" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      {/* Peanut shell */}
      <path
        d="M16 25 C13 19, 19 13, 25 16 C29 18, 29 22, 32 26 C35 30, 39 30, 41 35 C44 42, 38 49, 31 46 C26 44, 26 39, 23 35 C20 31, 17 29, 16 25 Z"
        fill={`url(#${uid}-shell)`}
      />
      {/* Reticulated shell marks */}
      <path d="M19 21 L25 23 M29 36 L36 39 M21 26 L26 28" stroke="#78350f" strokeWidth="1.2" opacity="0.45" strokeLinecap="round" />
      {/* Cashew nut */}
      <path
        d="M42 20 C51 20, 54 31, 48 39 C44 44, 38 44, 37 40 C36 37, 42 35, 42 30 C42 26, 38 25, 38 22 C38 20, 40 20, 42 20 Z"
        fill={`url(#${uid}-cash)`}
      />
    </>
  );
}

/** Iconic Ghanaian ridged cocoa pod revealing cacao beans. */
function CashCropsArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-cocoa`} x1="18" y1="12" x2="46" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f59e0b" />
          <stop offset="60%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
      </defs>
      {/* Cocoa leaf */}
      <path d="M14 24 C10 15, 18 8, 28 13 C27 21, 21 25, 14 24 Z" fill="#10b981" />
      <path d="M16 22 L25 14" stroke="#a7f3d0" strokeWidth="1.2" strokeLinecap="round" />
      {/* Cocoa pod body */}
      <path
        d="M34 11 C44 13, 50 25, 47 39 C45 48, 36 55, 29 53 C21 51, 18 39, 21 26 C24 16, 29 10, 34 11 Z"
        fill={`url(#${uid}-cocoa)`}
      />
      {/* Pod ridges */}
      <path d="M32 13 C26 24, 24 38, 29 51" stroke="#fde68a" strokeWidth="1.3" opacity="0.45" strokeLinecap="round" />
      <path d="M38 15 C42 27, 40 40, 33 52" stroke="#451a03" strokeWidth="1.3" opacity="0.45" strokeLinecap="round" />
      {/* Cut window with beans */}
      <ellipse cx="36" cy="34" rx="7.5" ry="11" transform="rotate(14 36 34)" fill="#fef3c7" />
      <ellipse cx="37" cy="28" rx="3" ry="2.2" fill="#78350f" />
      <ellipse cx="35.5" cy="34" rx="3.2" ry="2.3" fill="#92400e" />
      <ellipse cx="34.5" cy="40" rx="3" ry="2.2" fill="#78350f" />
    </>
  );
}

/** Farm-fresh glass milk bottle & ceramic cream pitcher. */
function DairyArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-glass`} x1="16" y1="14" x2="36" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e0f2fe" />
          <stop offset="100%" stopColor="#7dd3fc" />
        </linearGradient>
      </defs>
      {/* Glass milk bottle */}
      <path d="M20 12 H30 V19 L34 26 V50 C34 52.5, 32 54, 29.5 54 H20.5 C18 54, 16 52.5, 16 50 V26 L20 19 Z" fill={`url(#${uid}-glass)`} />
      {/* Milk inside */}
      <path d="M17.5 29 H32.5 V49.5 C32.5 51, 31.2 52.2, 29.5 52.2 H20.5 C18.8 52.2, 17.5 51, 17.5 49.5 Z" fill="#ffffff" />
      {/* Bottle cap */}
      <rect x="19" y="9" width="12" height="4.5" rx="2" fill="#0ea5e9" />
      {/* Bottle badge */}
      <circle cx="25" cy="40" r="4" fill="#bae6fd" />
      <path d="M25 37.5 C26.5 39.5, 27 40.8, 25 42.2 C23 40.8, 23.5 39.5, 25 37.5 Z" fill="#0284c7" />
      {/* Cream jug */}
      <path d="M36 33 H48 C51 33, 52 38, 49 41 V51 C49 52.6, 47.6 54, 46 54 H38 C36.4 54, 35 52.6, 35 51 V36 Z" fill="#f8fafc" />
      <path d="M48 36 C52 36, 53 43, 49 45" stroke="#cbd5e1" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <ellipse cx="42" cy="33" rx="6" ry="2" fill="#e2e8f0" />
    </>
  );
}

/** Artisanal pasture-raised cut with rosemary sprig. */
function MeatArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-meat`} x1="12" y1="18" x2="50" y2="50" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="100%" stopColor="#be123c" />
        </linearGradient>
      </defs>
      {/* Rosemary garnish */}
      <path d="M42 15 L49 26" stroke="#10b981" strokeWidth="2" strokeLinecap="round" />
      <path d="M43 18 L48 16 M45 21 L51 19 M47 24 L52 22" stroke="#34d399" strokeWidth="1.8" strokeLinecap="round" />
      {/* Steak cut */}
      <path
        d="M12 37 C11 26, 20 19, 32 20 C42 21, 50 28, 49 38 C48 47, 36 51, 24 49 C16 47, 13 43, 12 37 Z"
        fill="#ffe4e6"
      />
      <path
        d="M15 36 C14 28, 22 22, 32 23 C40 24, 46 29, 45 37 C44 44, 34 47, 25 46 C18 44, 16 41, 15 36 Z"
        fill={`url(#${uid}-meat)`}
      />
      {/* Marbling & bone */}
      <circle cx="24" cy="35" r="4.5" fill="#fff1f2" />
      <circle cx="24" cy="35" r="2" fill="#fda4af" />
      <path d="M31 28 C34 31, 38 30, 40 34 M32 39 C35 41, 38 39, 41 40" stroke="#ffe4e6" strokeWidth="1.5" strokeLinecap="round" opacity="0.7" />
    </>
  );
}

/** Farm-fresh eggs nested on golden straw alongside heritage hen silhouette. */
function PoultryArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-hen`} x1="14" y1="12" x2="40" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      {/* Comb */}
      <path d="M21 15 C21 11, 24 10, 26 13 C27 10, 30 11, 29 15 Z" fill="#ef4444" />
      {/* Hen silhouette */}
      <path
        d="M18 39 C15 34, 16 25, 22 22 C21 18, 23 14, 27 15 C30 15, 31 18, 30 22 C35 24, 42 22, 46 18 C47 25, 44 35, 35 40 Z"
        fill={`url(#${uid}-hen)`}
      />
      {/* Beak & eye */}
      <path d="M21 18 L16 20 L21 22 Z" fill="#f59e0b" />
      <circle cx="25" cy="18.5" r="1.2" fill="#451a03" />
      {/* Straw nest */}
      <path d="M16 47 C22 53, 44 53, 50 46 C44 43, 22 43, 16 47 Z" fill="#b45309" />
      <path d="M19 48 C26 51, 38 51, 47 47" stroke="#fcd34d" strokeWidth="1.5" strokeLinecap="round" />
      {/* Farm eggs */}
      <ellipse cx="36" cy="42" rx="5.5" ry="7.2" transform="rotate(-12 36 42)" fill="#fef3c7" />
      <ellipse cx="44" cy="43" rx="5" ry="6.6" transform="rotate(14 44 43)" fill="#fde68a" />
      <circle cx="35" cy="40" r="0.8" fill="#d97706" opacity="0.5" />
      <circle cx="37.5" cy="43" r="0.7" fill="#d97706" opacity="0.5" />
    </>
  );
}

/** Ghanaian tilapia with dorsal fins & water wave. */
function SeafoodArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-fish`} x1="12" y1="20" x2="52" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="60%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#0f766e" />
        </linearGradient>
      </defs>
      {/* Dorsal fin */}
      <path d="M26 22 C31 15, 39 16, 42 23 Z" fill="#0ea5e9" />
      {/* Tail fin */}
      <path d="M44 32 L54 22 L51 32 L54 42 Z" fill="#06b6d4" />
      {/* Fish body */}
      <path
        d="M11 32 C16 21, 32 19, 45 32 C32 45, 16 43, 11 32 Z"
        fill={`url(#${uid}-fish)`}
      />
      {/* Belly shimmer */}
      <path d="M15 34 C22 40, 33 40, 41 34" stroke="#bae6fd" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
      {/* Gill & scale arcs */}
      <path d="M22 25 C24 29, 24 35, 22 39" stroke="#e0f2fe" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
      <path d="M29 27 C30 30, 30 34, 29 37 M34 28 C35 30, 35 34, 34 36" stroke="#bae6fd" strokeWidth="1.3" strokeLinecap="round" opacity="0.5" />
      <circle cx="17.5" cy="30" r="1.8" fill="#ffffff" />
      <circle cx="17.2" cy="30" r="0.9" fill="#0f172a" />
      {/* Water waves */}
      <path d="M12 49 Q20 45 28 49 T44 49 T54 49" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
    </>
  );
}

/** Noble horned livestock profile over green pasture grass. */
function LivestockArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-coat`} x1="18" y1="16" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e7e5e4" />
          <stop offset="100%" stopColor="#a8a29e" />
        </linearGradient>
      </defs>
      {/* Horns */}
      <path d="M27 18 C28 11, 34 9, 39 11" stroke="#78350f" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M23 19 C23 13, 27 10, 31 10" stroke="#92400e" strokeWidth="2.5" strokeLinecap="round" />
      {/* Ear */}
      <ellipse cx="29" cy="23" rx="4.2" ry="2.2" transform="rotate(-20 29 23)" fill="#d6d3d1" />
      {/* Head & neck */}
      <path
        d="M14 27 L23 18 C28 18, 32 22, 34 28 L46 31 C50 32, 51 37, 49 47 H25 V33 L18 33 C15 33, 13 30, 14 27 Z"
        fill={`url(#${uid}-coat)`}
      />
      {/* Beard */}
      <path d="M17 33 L16 38 L20 34" fill="#d6d3d1" />
      <circle cx="22.5" cy="23.5" r="1.4" fill="#1c1917" />
      {/* Pasture blades */}
      <path d="M12 52 H52" stroke="#10b981" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M18 52 L16 46 M22 52 L24 47 M42 52 L44 46 M46 52 L49 47" stroke="#34d399" strokeWidth="1.8" strokeLinecap="round" />
    </>
  );
}

/** Amber palm-oil / pressed oil bottle alongside golden honeycomb honey jar. */
function ProcessedArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-oil`} x1="15" y1="12" x2="31" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fb923c" />
          <stop offset="100%" stopColor="#c2410c" />
        </linearGradient>
        <linearGradient id={`${uid}-jar`} x1="33" y1="28" x2="51" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>
      {/* Palm oil bottle */}
      <path d="M20 14 H26 V21 L30 28 V51 C30 52.8, 28.6 54, 27 54 H19 C17.4 54, 16 52.8, 16 51 V28 L20 21 Z" fill={`url(#${uid}-oil)`} />
      <rect x="19" y="10" width="8" height="4.5" rx="1.5" fill="#78350f" />
      <rect x="18" y="34" width="10" height="10" rx="2" fill="#fff7ed" opacity="0.9" />
      <circle cx="23" cy="39" r="2.2" fill="#ea580c" />
      {/* Golden shea/honey jar */}
      <rect x="33" y="30" width="17" height="24" rx="5" fill={`url(#${uid}-jar)`} />
      <rect x="35" y="25" width="13" height="5.5" rx="2" fill="#92400e" />
      <rect x="36" y="37" width="11" height="8" rx="2" fill="#fefce8" opacity="0.9" />
      <path d="M39 41 H44" stroke="#b45309" strokeWidth="1.8" strokeLinecap="round" />
    </>
  );
}

/** Thriving twin emerald seedlings emerging from rich nursery soil. */
function InputsArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-soil`} x1="16" y1="40" x2="48" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#92400e" />
          <stop offset="100%" stopColor="#451a03" />
        </linearGradient>
      </defs>
      {/* Water droplet */}
      <path d="M47 13 C50 17, 51 20, 47 22 C43 20, 44 17, 47 13 Z" fill="#38bdf8" />
      {/* Seedling stems */}
      <path d="M32 42 V24" stroke="#10b981" strokeWidth="2.8" strokeLinecap="round" />
      {/* Left leaf */}
      <path d="M32 29 C23 29, 17 23, 18 16 C25 16, 31 21, 32 29 Z" fill="#34d399" />
      <path d="M21 19 L30 27" stroke="#a7f3d0" strokeWidth="1.2" strokeLinecap="round" />
      {/* Right leaf */}
      <path d="M32 25 C41 25, 47 19, 46 12 C39 12, 33 17, 32 25 Z" fill="#10b981" />
      <path d="M43 15 L34 23" stroke="#a7f3d0" strokeWidth="1.2" strokeLinecap="round" />
      {/* Rich soil mound & pot */}
      <path d="M14 44 C18 37, 46 37, 50 44 Z" fill="#78350f" />
      <path d="M17 44 H47 L44 54 H20 Z" fill={`url(#${uid}-soil)`} />
      <circle cx="24" cy="41" r="1.3" fill="#fbbf24" opacity="0.6" />
      <circle cx="38" cy="40" r="1.3" fill="#fbbf24" opacity="0.6" />
    </>
  );
}

/** Wooden farm harvest crate with emerald quality tag. */
function OtherArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-wood`} x1="12" y1="20" x2="52" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#78350f" />
        </linearGradient>
      </defs>
      {/* Crate back & slats */}
      <rect x="12" y="22" width="40" height="30" rx="4" fill="#92400e" />
      <rect x="10" y="20" width="44" height="7" rx="2.5" fill={`url(#${uid}-wood)`} />
      <rect x="12" y="31" width="40" height="6" rx="2" fill={`url(#${uid}-wood)`} />
      <rect x="12" y="41" width="40" height="7" rx="2" fill={`url(#${uid}-wood)`} />
      {/* Vertical corner braces */}
      <rect x="14" y="20" width="6" height="32" rx="1.5" fill="#b45309" />
      <rect x="44" y="20" width="6" height="32" rx="1.5" fill="#b45309" />
      {/* Emerald produce tag */}
      <circle cx="48" cy="20" r="7.5" fill="#10b981" />
      <path d="M45 20.5 C46 17.5, 49 16.5, 51 17.5 C50 20.5, 47.5 21.5, 45 20.5 Z" fill="#ecfdf5" />
    </>
  );
}

/** Golden corn cob wrapped in layered green husks. */
function MaizeArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-cob`} x1="24" y1="10" x2="40" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#eab308" />
        </linearGradient>
      </defs>
      {/* Silk */}
      <path d="M30 12 C28 8, 29 7, 32 7 C35 7, 36 9, 34 12" stroke="#fcd34d" strokeWidth="1.8" strokeLinecap="round" />
      {/* Cob */}
      <ellipse cx="32" cy="28" rx="9" ry="17" fill={`url(#${uid}-cob)`} />
      {/* Kernel grid */}
      <path d="M26 20 H38 M24 26 H40 M24 32 H40 M26 38 H38" stroke="#ca8a04" strokeWidth="1.2" opacity="0.55" />
      <path d="M29 13 V42 M35 13 V42" stroke="#ca8a04" strokeWidth="1.2" opacity="0.55" />
      {/* Green husks */}
      <path d="M21 26 C18 39, 23 50, 32 54 C28 45, 25 36, 21 26 Z" fill="#10b981" />
      <path d="M43 26 C46 39, 41 50, 32 54 C36 45, 39 36, 43 26 Z" fill="#059669" />
      <path d="M25 40 C28 47, 31 52, 32 55 C33 52, 36 47, 39 40 C35 45, 29 45, 25 40 Z" fill="#34d399" />
    </>
  );
}

/** Tapered cassava tubers with characteristic palmate leaf. */
function CassavaArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-cas`} x1="16" y1="24" x2="50" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a16207" />
          <stop offset="100%" stopColor="#713f12" />
        </linearGradient>
      </defs>
      {/* Palmate cassava leaf */}
      <path d="M32 27 C27 18, 22 15, 19 16 C22 20, 26 23, 32 27 Z" fill="#34d399" />
      <path d="M32 27 C31 16, 31 10, 32 9 C34 11, 34 17, 32 27 Z" fill="#10b981" />
      <path d="M32 27 C37 18, 42 15, 45 16 C42 20, 38 23, 32 27 Z" fill="#34d399" />
      {/* Tapered root tubers */}
      <path d="M31 27 C21 29, 13 38, 12 48 C17 47, 25 41, 32 32 Z" fill={`url(#${uid}-cas)`} />
      <path d="M32 27 C30 37, 30 46, 34 54 C38 47, 38 37, 34 27 Z" fill="#854d0e" />
      <path d="M33 27 C42 30, 49 38, 51 47 C45 46, 39 40, 33 32 Z" fill={`url(#${uid}-cas)`} />
      {/* Cut white tip */}
      <ellipse cx="34" cy="51" rx="2.5" ry="1.6" fill="#fef3c7" />
    </>
  );
}

/** Ripe glossy red vine tomato. */
function TomatoArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${uid}-tom`} cx="26" cy="28" r="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f87171" />
          <stop offset="65%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#991b1b" />
        </radialGradient>
      </defs>
      <ellipse cx="32" cy="36" rx="19" ry="17" fill={`url(#${uid}-tom)`} />
      <ellipse cx="24" cy="29" rx="5" ry="3" transform="rotate(-25 24 29)" fill="#fecaca" opacity="0.55" />
      <path d="M23 20 L32 25 L41 20 M27 16 L32 25 L37 16 M32 12 V23" stroke="#10b981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

/** Curved bunch of golden-green Ghanaian plantains. */
function PlantainArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}-pl1`} x1="16" y1="14" x2="48" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#ca8a04" />
        </linearGradient>
      </defs>
      {/* Stem crown */}
      <rect x="26" y="10" width="8" height="7" rx="2.5" fill="#15803d" />
      {/* Back finger */}
      <path d="M32 16 C45 20, 52 34, 46 47 C43 49, 39 46, 41 42 C43 34, 38 24, 29 19 Z" fill="#a3e635" />
      {/* Middle finger */}
      <path d="M29 16 C40 23, 44 38, 35 50 C32 52, 28 49, 30 45 C34 36, 32 25, 26 19 Z" fill={`url(#${uid}-pl1)`} />
      {/* Front finger */}
      <path d="M26 16 C34 25, 34 40, 23 51 C20 53, 16 49, 19 45 C25 36, 25 25, 23 19 Z" fill="#facc15" />
    </>
  );
}

/** Red-purple layered Ghanaian bulb onion. */
function OnionArtwork({ uid }: { uid: string }) {
  return (
    <>
      <defs>
        <radialGradient id={`${uid}-on`} cx="28" cy="34" r="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#e879f9" />
          <stop offset="55%" stopColor="#a21caf" />
          <stop offset="100%" stopColor="#581c87" />
        </radialGradient>
      </defs>
      {/* Green shoot */}
      <path d="M32 21 V11 M29 20 L26 13 M35 20 L38 13" stroke="#34d399" strokeWidth="2.4" strokeLinecap="round" />
      {/* Onion bulb */}
      <path d="M32 19 C43 24, 49 32, 49 41 C49 49, 41 54, 32 54 C23 54, 15 49, 15 41 C15 32, 21 24, 32 19 Z" fill={`url(#${uid}-on)`} />
      {/* Skin ribs */}
      <path d="M32 21 C26 29, 24 41, 29 53 M32 21 C38 29, 40 41, 35 53" stroke="#f5d0fe" strokeWidth="1.2" opacity="0.4" />
      {/* Rootlets */}
      <path d="M29 54 L28 57 M32 54 V58 M35 54 L36 57" stroke="#d97706" strokeWidth="1.5" strokeLinecap="round" />
    </>
  );
}

/** Maps each product category id to a representative public image path. */
const CATEGORY_IMAGES: Record<string, string> = {
  VEGETABLES:  '/images/tomatoes.jpg',
  FRUITS:      '/images/pineapples.jpg',
  GRAINS:      '/images/maize.jpg',
  TUBERS:      '/images/yam.jpg',
  LEGUMES:     '/images/groundnut.jpg',
  SPICES:      '/images/pepper.jpg',
  NUTS:        '/images/cashew.jpg',
  CASH_CROPS:  '/images/palm-oil.jpg',
  DAIRY:       '/images/milk.jpg',
  MEAT:        '/images/goats.jpg',
  POULTRY:     '/images/chicken.jpg',
  SEAFOOD:     '/images/tilapia.jpg',
  LIVESTOCK:   '/images/goats.jpg',
  PROCESSED:   '/images/palm-oil.jpg',
  INPUTS:      '/images/maize.jpg',
  ALL:         '/images/hero-agriculture.jpg',
  OTHER:       '/images/hero-agriculture.jpg',
};

/** Renders a real category image (replaces icon-style category artwork). */
export function CategoryIllustration({ category, size = 48, className }: CategoryIllustrationProps) {
  const key = (category ?? 'OTHER').trim().toUpperCase();
  const src = CATEGORY_IMAGES[key] ?? CATEGORY_IMAGES.OTHER;
  const radius = Math.max(8, Math.round(size * 0.22));
  return (
    <img
      src={src}
      alt=""
      width={size}
      height={size}
      className={className}
      loading="lazy"
      draggable={false}
      aria-hidden="true"
      style={{
        display: 'block',
        width: size,
        height: size,
        minWidth: size,
        objectFit: 'cover',
        borderRadius: radius,
        flexShrink: 0,
        backgroundColor: 'rgba(255,255,255,0.06)',
      }}
    />
  );
}

/** Renders a bespoke agricultural SVG illustration for a specific Ghanaian crop. */
export function CropIllustration({ crop, size = 48, className }: CropIllustrationProps) {
  const uid = useId().replace(/:/g, '');
  const key = (crop ?? '').trim().toLowerCase();

  let artwork: React.ReactNode | null = null;
  if (key.includes('maize') || key.includes('corn')) artwork = <MaizeArtwork uid={uid} />;
  else if (key.includes('cassava')) artwork = <CassavaArtwork uid={uid} />;
  else if (key.includes('rice')) artwork = <GrainsArtwork uid={uid} />;
  else if (key.includes('soy')) artwork = <LegumesArtwork uid={uid} />;
  else if (key.includes('cocoa')) artwork = <CashCropsArtwork uid={uid} />;
  else if (key.includes('tomato')) artwork = <TomatoArtwork uid={uid} />;
  else if (key.includes('yam')) artwork = <TubersArtwork uid={uid} />;
  else if (key.includes('plantain') || key.includes('banana')) artwork = <PlantainArtwork uid={uid} />;
  else if (key.includes('pepper') || key.includes('chili')) artwork = <SpicesArtwork uid={uid} />;
  else if (key.includes('onion')) artwork = <OnionArtwork uid={uid} />;

  if (!artwork) {
    return <CategoryIllustration category="ALL" size={size} className={className} />;
  }

  return (
    <SvgFrame size={size} className={className}>
      {artwork}
    </SvgFrame>
  );
}

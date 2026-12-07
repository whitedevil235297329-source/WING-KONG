import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, MapPin, MessageCircle, Phone, Sparkles } from 'lucide-react';
import { BUSINESS_INFO } from '../data/wingKongMenu';
import { useStore } from '../contexts/StoreContext';
import { MenuItemCard } from '../components/MenuItemCard';
import { RevealOnScroll } from '../components/RevealOnScroll';

export function HomePage() {
  const { menuItems, settings, activeOffers } = useStore();

  // Pick 6 curated signature items across categories
  const signatureNames = [
    'WK Wings',
    'Korean Wings',
    'Butter Garlic Chicken Sando',
    'Spinach Mushroom Sando',
    'WK Fries',
    'Smoke House Cola',
  ];
  const featuredItems = signatureNames
    .map((name) => menuItems.find((m) => m.name === name))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  const displayFeatured = featuredItems.length > 0 ? featuredItems : menuItems.slice(0, 6);
  const primaryOffer = activeOffers[0];

  return (
    <div className="bg-white">
      {/* Slim Shop Closed OR Active Festival Offer Notice */}
      {!settings.shop_is_open ? (
        <div className="border-b border-red-200 bg-red-50/90">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 text-xs sm:text-sm text-red-900">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-red-700 shrink-0" />
              <span className="font-semibold">Kitchen Closed:</span>
              <span>{settings.closed_message}</span>
            </div>
            <span className="hidden sm:inline font-mono text-xs text-red-700">Menu browsing open</span>
          </div>
        </div>
      ) : primaryOffer ? (
        <div className="border-b border-orange-200 bg-orange-50/80">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-orange-950">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-orange-600 shrink-0" />
              <span className="font-semibold">{primaryOffer.badge_label}:</span>
              <span>{primaryOffer.title}</span>
              {primaryOffer.subtitle && (
                <span className="hidden md:inline text-orange-800">— {primaryOffer.subtitle}</span>
              )}
            </div>
            <div className="flex items-center gap-3">
              {primaryOffer.promo_code && (
                <span className="font-mono text-xs font-bold text-orange-800">
                  Code: {primaryOffer.promo_code} ({primaryOffer.discount_percent}% off)
                </span>
              )}
              <Link
                to="/menu"
                className="font-semibold text-orange-700 hover:text-orange-900 underline underline-offset-4 whitespace-nowrap"
              >
                Order Now
              </Link>
            </div>
          </div>
        </div>
      ) : null}

      {/* Section 1: Hero Showcase */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-10 pb-14 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-wide text-orange-600">
              {BUSINESS_INFO.cuisine} · {BUSINESS_INFO.tagline}
            </p>

            <h1 className="mt-3 font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-neutral-950 leading-[1.08] text-balance">
              Sauced-up wings, UFO sandos &amp; craft colas.
            </h1>

            <p className="mt-5 max-w-xl text-base sm:text-lg text-neutral-600 leading-relaxed">
              Freshly double-fried wings glazed to order, loaded wraps, crispy fries, and house-steeped
              WK Creations—served hot on Hightension Road, Vijayawada.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to="/menu"
                className="wk-press inline-flex items-center gap-2 rounded-xl bg-orange-600 px-6 py-3.5 text-sm font-semibold text-white shadow-md shadow-orange-600/20 hover:bg-orange-700 whitespace-nowrap"
              >
                <span>Explore Menu</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/orders"
                className="wk-press inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-5 py-3.5 text-sm font-semibold text-neutral-900 hover:bg-neutral-50 whitespace-nowrap"
              >
                Track My Order
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 flex">
            <div className="wk-reflect wk-shadow-card relative w-full overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-950 min-h-[280px] lg:h-full">
              <img
                src={BUSINESS_INFO.signboardPhoto}
                alt="WING KONG illuminated signboard in Vijayawada"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-5 text-white">
                <p className="font-display text-base font-bold">{BUSINESS_INFO.name}</p>
                <p className="text-xs text-neutral-200 mt-0.5">{BUSINESS_INFO.addressLine1}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Clean 4-Column Highlights Strip */}
        <div className="mt-12 grid grid-cols-2 gap-4 border-t border-neutral-200 pt-8 md:grid-cols-4 md:gap-8">
          <div>
            <p className="font-mono text-2xl font-bold tabular-nums text-neutral-950">7</p>
            <p className="mt-1 text-sm font-medium text-neutral-700">Signature Wing Glazes</p>
            <p className="text-xs text-neutral-500">From WK House to Korean</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-bold tabular-nums text-neutral-950">₹160</p>
            <p className="mt-1 text-sm font-medium text-neutral-700">UFO Pressed Sandos</p>
            <p className="text-xs text-neutral-500">Spinach Mushroom &amp; Chicken</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-bold tabular-nums text-neutral-950">9</p>
            <p className="mt-1 text-sm font-medium text-neutral-700">WK Craft Creations</p>
            <p className="text-xs text-neutral-500">Smoked colas &amp; fruit coolers</p>
          </div>
          <div>
            <p className="font-mono text-2xl font-bold tabular-nums text-orange-600">
              {settings.points_earned_per_unit} pt / ₹{settings.points_per_rupee_unit}
            </p>
            <p className="mt-1 text-sm font-medium text-neutral-700">Loyalty Rewards</p>
            <p className="text-xs text-neutral-500">Redeemable on future orders</p>
          </div>
        </div>
      </section>

      {/* Section 2: Featured Menu Showcase */}
      <section className="border-t border-neutral-100 bg-neutral-50/45 py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <RevealOnScroll>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-orange-600">Kitchen Highlights</p>
                <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
                  House Favorites
                </h2>
              </div>
              <Link
                to="/menu"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-900 hover:text-orange-600 transition-colors whitespace-nowrap"
              >
                <span>View All {menuItems.length} Items</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </RevealOnScroll>

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {displayFeatured.map((item, idx) => (
              <RevealOnScroll key={item.id} delay={idx * 0.05}>
                <MenuItemCard item={item} />
              </RevealOnScroll>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: Location & Loyalty Story */}
      <section className="border-t border-neutral-100 bg-white py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <RevealOnScroll>
            <div className="wk-shadow-card grid grid-cols-1 gap-8 rounded-2xl border border-neutral-200 bg-white p-8 lg:grid-cols-12 lg:p-10">
              <div className="lg:col-span-7">
                <p className="text-xs font-medium text-orange-600">Vijayawada Kitchen</p>
                <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-neutral-950">
                  Drop by Hightension Road or order ahead.
                </h2>
                <p className="mt-3 text-sm sm:text-base text-neutral-600 leading-relaxed max-w-xl">
                  Order online for express counter pickup, track your kitchen status live from
                  Placed to Ready, and earn loyalty points every time a meal is completed.
                </p>

                <div className="mt-6 space-y-2.5 text-sm text-neutral-700">
                  <p className="flex items-start gap-2.5">
                    <MapPin className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
                    <span>
                      {BUSINESS_INFO.addressLine1}, {BUSINESS_INFO.addressLine2}
                    </span>
                  </p>
                  <p className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 text-orange-600 shrink-0" />
                    <a href={BUSINESS_INFO.phoneHref} className="font-mono tabular-nums hover:text-orange-600">
                      {BUSINESS_INFO.phoneDisplay}
                    </a>
                  </p>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-neutral-200 bg-neutral-50/70 p-6">
                <div>
                  <h3 className="font-display text-lg font-bold text-neutral-950">
                    WING KONG Loyalty Club
                  </h3>
                  <p className="mt-2 text-sm text-neutral-600 leading-relaxed">
                    Earn <span className="font-semibold text-neutral-950">{settings.points_earned_per_unit} point</span> for every{' '}
                    <span className="font-mono font-semibold text-neutral-950">₹{settings.points_per_rupee_unit}</span> spent on
                    completed orders. Redeem{' '}
                    <span className="font-mono font-semibold text-neutral-950">{settings.redeem_points_per_rupee} pts = ₹1 off</span> at checkout.
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    to="/signup"
                    className="wk-press rounded-lg bg-neutral-950 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-neutral-800"
                  >
                    Join Loyalty Club
                  </Link>
                  <a
                    href={BUSINESS_INFO.whatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className="wk-press inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-neutral-800 hover:bg-neutral-50"
                  >
                    <MessageCircle className="h-4 w-4 text-emerald-600" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

// ======================================================
// TYPES
// ======================================================

type ProductVariant = {
  id: string;
  name: string;
  price: number;
  stock: number;
};

type Product = {
  id: string;
  name: string;
  description?: string;
  category?: string;
  image?: string;
  variants: ProductVariant[];
  isPublished?: boolean;
  isAvailable?: boolean;
};

// ======================================================
// CATEGORY IMAGES
// ======================================================

const categories = [
  { name: "Tomatoes", image: "/images/products/tomatoes.jpeg", description: "Fresh and juicy" },
  { name: "Yam", image: "/images/products/yam.jpeg", description: "Wholesome and hearty" },
  { name: "Onions", image: "/images/products/onions.jpeg", description: "Naturally flavourful" },
  { name: "Chilli peppers", image: "/images/products/chilli.jpeg", description: "A little spice" },
  { name: "Okra", image: "/images/products/okra.jpeg", description: "Fresh from the farm" },
  { name: "Plantain", image: "/images/products/plantain.jpg", description: "Nature's sweetness" },
  { name: "Crayfish", image: "/images/products/big-crayfish.jpeg", description: "A taste of home" },
  { name: "Sweet Potatoes", image: "/images/products/sweet-potatoes.jpeg", description: "Goodness in every bite" },
  { name: "Beans", image: "/images/categories/beans.jpeg", description: "Nutritious and wholesome" },
  { name: "Bell peppers", image: "/images/products/bell-peppers.jpeg", description: "Colourful and fresh" },
  { name: "Garri", image: "/images/products/white-garri.jpeg", description: "A Nigerian favourite" },
];

// ======================================================
// PRICE FORMATTER
// ======================================================

function formatPrice(price: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(price);
}

// ======================================================
// HOMEPAGE
// ======================================================

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [menuOpen, setMenuOpen] = useState(false);

  // ====================================================
  // FETCH PRODUCTS
  // ====================================================

  useEffect(() => {
    async function fetchProducts() {
      try {
        const response = await fetch("/api/products");

        if (!response.ok) {
          throw new Error("Failed to fetch products");
        }

        const data = await response.json();
        setProducts(Array.isArray(data) ? data : data.products ?? []);
      } catch (error) {
        console.error("Product fetching error:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, []);

  // ====================================================
  // FILTER PRODUCTS
  // ====================================================

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const searchTerm = search.toLowerCase();

      const matchesSearch =
        product.name.toLowerCase().includes(searchTerm) ||
        (product.category ?? "").toLowerCase().includes(searchTerm);

      const matchesCategory =
        selectedCategory === "All" ||
        (product.category ?? "")
          .toLowerCase()
          .includes(selectedCategory.toLowerCase());

      const hasStock = product.variants?.some(
        (variant) => variant.stock > 0
      );

      return (
        matchesSearch &&
        matchesCategory &&
        product.isPublished !== false &&
        product.isAvailable !== false &&
        hasStock
      );
    });
  }, [products, search, selectedCategory]);

  // ====================================================
  // HELPERS
  // ====================================================

  function scrollToProducts() {
    document.getElementById("products")?.scrollIntoView({
      behavior: "smooth",
    });
  }

  function selectCategory(category: string) {
    setSelectedCategory(category);
    setSearch("");
    scrollToProducts();
  }

  function getStartingPrice(product: Product) {
    const prices = product.variants?.map((variant) => variant.price) ?? [];

    if (!prices.length) return null;

    return Math.min(...prices);
  }

  // ====================================================
  // PAGE
  // ====================================================

  return (
    <main className="min-h-screen bg-[#DCFCE7] text-[#14532D]">

      {/* PREMIUM NAVBAR */}

      <header className="sticky top-0 z-50 border-b border-lime-300/10 bg-gradient-to-r from-[#103B23] via-[#14532D] to-[#166534] shadow-lg shadow-green-950/10 backdrop-blur-xl">

        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 md:px-8">

          {/* LOGO */}

          <Link
            href="/"
            onClick={() => setMenuOpen(false)}
            className="group flex shrink-0 items-center gap-3"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#BEF264] to-[#84CC16] shadow-md shadow-lime-900/20 transition duration-300 group-hover:-rotate-6 group-hover:scale-105">
              <span className="text-2xl text-[#14532D]">🌿</span>
            </div>

            <div>
              <h1 className="font-serif text-2xl font-bold tracking-wide text-white">
                NriMart
              </h1>
              <p className="text-[9px] font-medium tracking-[3px] text-lime-200">
                ROOTED IN NATURE
              </p>
            </div>
          </Link>

          {/* DESKTOP NAVIGATION */}

          <nav className="hidden items-center gap-8 lg:flex">
            <Link href="/" className="text-sm font-medium text-white/90 transition hover:text-[#BEF264]">
              Home
            </Link>

            <Link href="/products" className="text-sm font-medium text-white/90 transition hover:text-[#BEF264]">
              Shop
            </Link>

            <a href="#categories" className="text-sm font-medium text-white/90 transition hover:text-[#BEF264]">
              Categories
            </a>

            <a href="#our-story" className="text-sm font-medium text-white/90 transition hover:text-[#BEF264]">
              Our Story
            </a>
          </nav>

          {/* RIGHT SIDE ACTIONS */}

          <div className="flex items-center gap-2 sm:gap-3">

            {/* LOGIN */}

            <Link
              href="/login"
              className="hidden rounded-full border border-white/30 px-4 py-2.5 text-sm font-semibold text-white transition hover:border-[#BEF264] hover:bg-white/10 hover:text-[#BEF264] md:inline-flex"
            >
              Login
            </Link>

            {/* SIGN UP */}

            <Link
              href="/register"
              className="hidden rounded-full bg-gradient-to-r from-[#BEF264] to-[#A3E635] px-5 py-2.5 text-sm font-bold text-[#14532D] shadow-md transition hover:-translate-y-0.5 hover:brightness-105 md:inline-flex"
            >
              Sign Up
            </Link>

            {/* SHOP BUTTON */}

            <Link
              href="/products"
              className="hidden rounded-full bg-gradient-to-r from-[#BEF264] to-[#A3E635] px-5 py-2.5 text-sm font-bold text-[#14532D] shadow-md transition hover:-translate-y-0.5 hover:brightness-105 xl:inline-flex"
            >
              Shop Fresh <span className="ml-2">→</span>
            </Link>

            {/* CART */}

            <Link
              href="/cart"
              aria-label="Shopping cart"
              className="relative flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md transition hover:border-lime-300/50 hover:bg-lime-300 hover:text-[#14532D]"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
            </Link>

            {/* MOBILE MENU BUTTON */}

            <button
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-lime-300 hover:text-[#14532D] lg:hidden"
            >
              {menuOpen ? (
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* MOBILE NAVIGATION */}

        {menuOpen && (
          <div className="border-t border-white/10 bg-[#103B23] px-5 py-5 shadow-xl lg:hidden">
            <nav className="flex flex-col gap-2">

              <Link href="/" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 text-sm font-medium text-white transition hover:bg-lime-300/10 hover:text-lime-200">
                🏡 Home
              </Link>

              <Link href="/products" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 text-sm font-medium text-white transition hover:bg-lime-300/10 hover:text-lime-200">
                🛍️ Shop
              </Link>

              <a href="#categories" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 text-sm font-medium text-white transition hover:bg-lime-300/10 hover:text-lime-200">
                🌱 Categories
              </a>

              <a href="#our-story" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 text-sm font-medium text-white transition hover:bg-lime-300/10 hover:text-lime-200">
                💚 Our Story
              </a>

              {/* MOBILE LOGIN */}

              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className="mt-3 rounded-xl border border-white/30 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Login
              </Link>

              {/* MOBILE SIGN UP */}

              <Link
                href="/register"
                onClick={() => setMenuOpen(false)}
                className="rounded-full bg-gradient-to-r from-[#BEF264] to-[#A3E635] px-5 py-3.5 text-center text-sm font-bold text-[#14532D] shadow-lg transition hover:brightness-105"
              >
                Sign Up
              </Link>

              <Link
                href="/products"
                onClick={() => setMenuOpen(false)}
                className="mt-2 rounded-full border border-lime-300/40 px-5 py-3.5 text-center text-sm font-bold text-lime-200 transition hover:bg-lime-300/10"
              >
                Explore Fresh Produce →
              </Link>
            </nav>
          </div>
        )}
      </header>

      {/* HERO SECTION */}

      <section className="relative min-h-[580px] overflow-hidden bg-[#14532D] sm:min-h-[650px] lg:min-h-[720px]">
        <img
          src="/images/products/background.jpeg"
          alt="Abundant freshly harvested Nigerian farm produce"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />

        <div className="absolute inset-0 bg-gradient-to-r from-[#052E16]/90 via-[#14532D]/65 to-[#14532D]/10" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#052E16]/40 via-transparent to-[#052E16]/10" />

        <div className="relative z-10 mx-auto flex min-h-[580px] max-w-7xl items-center px-5 py-20 sm:min-h-[650px] md:px-10 lg:min-h-[720px] lg:px-14">
          <div className="max-w-3xl">

            <div className="mb-7 inline-flex items-center gap-3 rounded-full border border-[#BEF264]/50 bg-[#14532D]/40 px-4 py-2 backdrop-blur-md">
              <span className="text-[#BEF264]">✦</span>
              <span className="text-[10px] font-semibold tracking-[3px] text-white sm:text-xs">
                FRESH FROM NATURE&apos;S HARVEST
              </span>
            </div>

            <h2
              className="font-serif text-5xl font-medium leading-[1.12] tracking-tight text-white sm:text-6xl md:text-7xl lg:text-[82px]"
              style={{ textShadow: "0 3px 22px rgba(0,0,0,0.25)" }}
            >
              Rooted in Nature.
              <span className="mt-3 block italic text-[#BEF264]">
                Harvested for Your Home.
              </span>
            </h2>

            <p className="mt-7 max-w-xl text-base leading-8 text-green-50 sm:text-lg sm:leading-9">
              From the richness of the earth to the heart of your kitchen,
              discover fresh Nigerian produce and wholesome everyday essentials.
              Bring natural goodness, vibrant flavours and the joy of farm-fresh
              food to your family&apos;s table.
            </p>

            <div className="mt-9 flex flex-col gap-4 sm:flex-row">
              <button
                onClick={scrollToProducts}
                className="rounded-full bg-[#84CC16] px-8 py-4 text-center font-bold text-[#14532D] shadow-xl transition duration-300 hover:bg-[#BEF264] hover:shadow-2xl"
              >
                Explore the Harvest →
              </button>

              <a
                href="#categories"
                className="rounded-full border border-white/75 bg-white/10 px-8 py-4 text-center font-medium text-white backdrop-blur-sm transition hover:bg-white hover:text-[#14532D]"
              >
                Discover Our Produce
              </a>
            </div>

            <div className="mt-10 max-w-xl">
              <div className="flex items-center rounded-full border border-white/50 bg-white p-2 shadow-2xl">
                <span className="pl-4 text-xl text-[#16A34A]">⌕</span>

                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setSelectedCategory("All");
                  }}
                  placeholder="What goodness are you looking for?"
                  className="w-full bg-transparent px-3 py-3 text-sm text-[#14532D] outline-none placeholder:text-green-700/50"
                />

                <button
                  onClick={scrollToProducts}
                  className="rounded-full bg-[#14532D] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#16A34A]"
                >
                  Search
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 right-0 h-14 bg-gradient-to-t from-[#DCFCE7] to-transparent" />
      </section>

      {/* BENEFITS */}

      <section className="bg-[#DCFCE7]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-5 py-8 md:grid-cols-4 md:px-10">
          {[
            ["🌱", "Farm Fresh", "Nature's finest"],
            ["🍃", "Quality Produce", "Selected with care"],
            ["🏡", "Shop from Home", "Convenience made easy"],
            ["🚚", "NriMart Delivery", "Delivered with care"],
          ].map(([icon, title, text]) => (
            <div
              key={title}
              className="flex items-center gap-3 rounded-2xl border border-green-200 bg-white p-4 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#D9F99D] text-xl">
                {icon}
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#14532D]">{title}</h3>
                <p className="mt-1 text-xs text-green-800/65">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SHOP BY CATEGORY */}

      <section id="categories" className="scroll-mt-24 bg-[#BBF7D0] py-20 md:py-24">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <div className="mb-10 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="mb-3 text-xs font-bold uppercase tracking-[3px] text-[#15803D]">
                Explore nature&apos;s abundance
              </p>
              <h2 className="font-serif text-4xl text-[#14532D] md:text-5xl">
                Shop by Category
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-7 text-green-900/75 md:text-base">
                From everyday essentials to nature&apos;s finest harvest,
                discover something wonderful for your kitchen.
              </p>
            </div>

            <Link href="/products" className="w-fit text-sm font-bold text-[#166534] transition hover:text-[#052E16]">
              View All Produce →
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {categories.map((category) => (
              <button
                key={category.name}
                onClick={() => selectCategory(category.name)}
                className="group overflow-hidden rounded-2xl border border-green-100 bg-white text-left shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-[#D9F99D]">
                  <img
                    src={category.image}
                    alt={category.name}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#14532D]/35 to-transparent" />
                  <div className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#14532D] transition group-hover:bg-[#84CC16]">
                    →
                  </div>
                </div>

                <div className="p-4">
                  <h3 className="font-serif text-xl text-[#14532D]">{category.name}</h3>
                  <p className="mt-1 text-xs text-green-800/60">{category.description}</p>
                </div>
              </button>
            ))}
          </div>

          <div className="mt-9 text-center">
            <Link
              href="/products"
              className="inline-block rounded-full border-2 border-[#16A34A] bg-white px-7 py-3 text-sm font-bold text-[#14532D] transition hover:bg-[#16A34A] hover:text-white"
            >
              Discover More Categories →
            </Link>
          </div>
        </div>
      </section>

      {/* PRODUCTS */}

      <section id="products" className="scroll-mt-24 bg-[#F0FDF4] py-20 md:py-24">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <div className="mb-9">
            <p className="mb-3 text-xs font-bold uppercase tracking-[3px] text-[#16A34A]">
              Handpicked for your home
            </p>
            <h2 className="font-serif text-4xl text-[#14532D] md:text-5xl">
              Fresh from the Harvest
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-7 text-green-900/70 md:text-base">
              Discover wholesome produce, beautiful flavours and everyday
              essentials from the goodness of nature.
            </p>
          </div>

          <div className="mb-8 flex gap-3 overflow-x-auto pb-3">
            {["All", ...categories.map((category) => category.name)].map((category) => (
              <button
                key={category}
                onClick={() => setSelectedCategory(category)}
                className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-medium transition ${
                  selectedCategory === category
                    ? "bg-[#14532D] text-white shadow-md"
                    : "border border-green-200 bg-white text-[#166534] hover:bg-[#DCFCE7]"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {loading && (
            <div className="py-20 text-center">
              <p className="text-4xl">🌿</p>
              <p className="mt-4 text-green-800">Gathering the harvest...</p>
            </div>
          )}

          {!loading && filteredProducts.length === 0 && (
            <div className="rounded-3xl border border-green-200 bg-white p-12 text-center shadow-sm">
              <p className="text-5xl">🧺</p>
              <h3 className="mt-4 font-serif text-2xl text-[#14532D]">
                Nothing found just yet
              </h3>
              <p className="mt-3 text-sm text-green-800/60">
                Try another category or search for something else.
              </p>
              <button
                onClick={() => {
                  setSelectedCategory("All");
                  setSearch("");
                }}
                className="mt-6 rounded-full bg-[#16A34A] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#14532D]"
              >
                View All Produce
              </button>
            </div>
          )}

          {!loading && filteredProducts.length > 0 && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {filteredProducts.map((product) => {
                const price = getStartingPrice(product);

                return (
                  <Link
                    key={product.id}
                    href={`/products/${product.id}`}
                    className="group overflow-hidden rounded-2xl border border-green-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                  >
                    <div className="relative aspect-square overflow-hidden bg-[#DCFCE7]">
                      <img
                        src={product.image || "/images/categories/tomatoes.jpg"}
                        alt={product.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                      <span className="absolute left-3 top-3 rounded-full bg-[#16A34A] px-3 py-1 text-xs font-bold text-white shadow">
                        Fresh
                      </span>
                    </div>

                    <div className="p-4">
                      <p className="text-xs text-green-700/60">{product.category}</p>
                      <h3 className="mt-1 line-clamp-2 font-semibold text-[#14532D]">
                        {product.name}
                      </h3>

                      {price !== null && (
                        <p className="mt-3 font-bold text-[#16A34A]">
                          From {formatPrice(price)}
                        </p>
                      )}

                      <div className="mt-4 flex items-center justify-between border-t border-green-100 pt-3">
                        <span className="text-xs text-green-800/60">View options</span>
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#DCFCE7] text-[#14532D] transition group-hover:bg-[#84CC16]">
                          →
                        </span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}

          <div className="mt-12 text-center">
            <Link
              href="/products"
              className="inline-block rounded-full bg-[#14532D] px-8 py-4 text-sm font-bold text-white shadow-lg transition hover:bg-[#16A34A]"
            >
              Shop All Products →
            </Link>
          </div>
        </div>
      </section>

      {/* OUR STORY */}

      <section id="our-story" className="relative overflow-hidden bg-[#14532D] py-20 md:py-28">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#16A34A]/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-[#84CC16]/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 md:grid-cols-2 md:px-10">
          <div className="relative overflow-hidden rounded-[28px] border border-white/10 shadow-2xl">
            <img
              src="/images/products/b1.jpeg"
              alt="Fresh harvest and nature"
              className="aspect-[4/5] w-full object-cover"
            />
            <div className="absolute bottom-5 left-5 rounded-2xl border border-white/40 bg-white/90 px-5 py-4 shadow-xl backdrop-blur">
              <p className="font-serif text-xl text-[#14532D]">Nature&apos;s goodness.</p>
              <p className="text-sm text-green-700">Brought closer to home.</p>
            </div>
          </div>

          <div>
            <p className="mb-4 text-xs font-bold uppercase tracking-[3px] text-[#BEF264]">
              More than food
            </p>
            <h2 className="font-serif text-4xl leading-tight text-white md:text-5xl">
              Good food. Beautiful living. A taste of nature.
            </h2>
            <p className="mt-6 text-base leading-8 text-green-50/90">
              We believe the best meals begin with the goodness of nature.
              That is why NriMart makes discovering fresh produce and everyday
              Nigerian food essentials simple and convenient.
            </p>
            <p className="mt-4 text-base leading-8 text-green-50/90">
              Whether you are preparing a family meal, stocking your kitchen
              or shopping for everyday needs, find the goodness you love in one place.
            </p>
            <Link
              href="/products"
              className="mt-8 inline-block rounded-full bg-[#84CC16] px-7 py-4 font-bold text-[#14532D] shadow-lg transition hover:bg-[#BEF264]"
            >
              Discover NriMart →
            </Link>
          </div>
        </div>
      </section>

      {/* DELIVERY SECTION */}

      <section className="bg-[#BBF7D0] py-16 md:py-20">
        <div className="mx-auto max-w-7xl px-5 md:px-10">
          <div className="overflow-hidden rounded-[30px] border border-green-200 bg-white px-6 py-12 shadow-sm md:px-14 md:py-16">
            <div className="grid items-center gap-8 md:grid-cols-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-[3px] text-[#16A34A]">
                  Freshness delivered
                </p>
                <h2 className="mt-4 font-serif text-4xl leading-tight text-[#14532D] md:text-5xl">
                  A little nature, delivered to your doorstep.
                </h2>
                <p className="mt-5 max-w-lg text-base leading-8 text-green-900/70">
                  Your favourite fresh produce is just a few clicks away.
                  Shop conveniently from home and let NriMart bring the
                  goodness straight to you.
                </p>
                <Link
                  href="/products"
                  className="mt-7 inline-block rounded-full bg-[#16A34A] px-8 py-4 font-bold text-white shadow-lg transition hover:bg-[#14532D]"
                >
                  Start Shopping →
                </Link>
              </div>

              <div className="flex items-center justify-center">
                <div className="relative flex h-64 w-64 items-center justify-center rounded-full bg-[#DCFCE7] md:h-80 md:w-80">
                  <div className="absolute h-48 w-48 rounded-full bg-[#BBF7D0] md:h-64 md:w-64" />
                  <span className="relative text-8xl md:text-9xl">🧺</span>
                  <span className="absolute right-5 top-8 text-4xl">🌿</span>
                  <span className="absolute bottom-8 left-5 text-4xl">🍅</span>
                  <span className="absolute left-7 top-10 text-3xl">🍃</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PREMIUM FOOTER */}

      <footer className="relative overflow-hidden bg-[#052E16] text-white">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#16A34A]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-[#84CC16]/10 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-5 md:px-10">

          {/* FOOTER BRAND BANNER */}

          <div className="border-b border-white/10 py-12 md:py-16">
            <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#84CC16]/30 bg-[#84CC16]/10 px-4 py-2">
                  <span>🌱</span>
                  <span className="text-[10px] font-bold tracking-[3px] text-[#BEF264]">
                    ROOTED IN NATURE
                  </span>
                </div>

                <h2 className="mt-5 font-serif text-4xl leading-tight text-white md:text-5xl">
                  Goodness from the earth.
                  <span className="block italic text-[#84CC16]">
                    Goodness for your home.
                  </span>
                </h2>

                <p className="mt-4 max-w-xl text-sm leading-7 text-green-100/65 md:text-base">
                  Bringing the beauty of fresh Nigerian produce and everyday
                  food essentials closer to you.
                </p>
              </div>

              <Link
                href="/products"
                className="inline-flex w-fit items-center gap-3 rounded-full bg-[#84CC16] px-7 py-4 font-bold text-[#052E16] shadow-lg transition hover:bg-[#BEF264] hover:shadow-green-500/20"
              >
                Shop the Harvest <span>→</span>
              </Link>
            </div>
          </div>

          {/* FOOTER COLUMNS */}

          <div className="grid gap-12 py-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-8">

            {/* BRAND */}

            <div>
              <Link href="/" className="inline-flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#84CC16] text-2xl shadow-lg">
                  🌿
                </div>
                <div>
                  <span className="font-serif text-2xl font-bold tracking-wide text-white">
                    NriMart
                  </span>
                  <p className="text-[9px] tracking-[3px] text-[#BEF264]">
                    FRESHNESS & GOODNESS
                  </p>
                </div>
              </Link>

              <p className="mt-5 max-w-xs text-sm leading-7 text-green-100/65">
                Rooted in nature. Full of goodness. Bringing fresh produce
                and wholesome food essentials closer to your home.
              </p>

              <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-green-400/20 bg-green-400/5 px-4 py-2">
                <span className="text-[#84CC16]">✦</span>
                <span className="text-xs text-green-100/80">A taste of nature</span>
              </div>
            </div>

            {/* EXPLORE */}

            <div>
              <h3 className="flex items-center gap-2 font-bold text-white">
                <span className="h-5 w-1 rounded-full bg-[#84CC16]" />
                Explore
              </h3>

              <div className="mt-6 flex flex-col gap-4 text-sm text-green-100/65">
                <Link href="/" className="transition hover:translate-x-1 hover:text-[#BEF264]">
                  Home
                </Link>
                <Link href="/products" className="transition hover:translate-x-1 hover:text-[#BEF264]">
                  Shop All Products
                </Link>
                <a href="#categories" className="transition hover:translate-x-1 hover:text-[#BEF264]">
                  Shop by Category
                </a>
                <a href="#our-story" className="transition hover:translate-x-1 hover:text-[#BEF264]">
                  Our Story
                </a>
              </div>
            </div>

            {/* CUSTOMER CARE */}

            <div>
              <h3 className="flex items-center gap-2 font-bold text-white">
                <span className="h-5 w-1 rounded-full bg-[#84CC16]" />
                Customer Care
              </h3>

              <div className="mt-6 flex flex-col gap-4 text-sm text-green-100/65">
                <Link href="/contact" className="transition hover:translate-x-1 hover:text-[#BEF264]">
                  Contact Us
                </Link>
                <Link href="/account" className="transition hover:translate-x-1 hover:text-[#BEF264]">
                  My Account
                </Link>
                <Link href="/cart" className="transition hover:translate-x-1 hover:text-[#BEF264]">
                  Shopping Cart
                </Link>
                <Link href="/products" className="transition hover:translate-x-1 hover:text-[#BEF264]">
                  Browse Produce
                </Link>
              </div>
            </div>

            {/* CONTACT */}

            <div>
              <h3 className="flex items-center gap-2 font-bold text-white">
                <span className="h-5 w-1 rounded-full bg-[#84CC16]" />
                Get in Touch
              </h3>

              <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                <p className="text-sm leading-6 text-green-100/65">
                  Have a question or need help with your order?
                  We would love to hear from you.
                </p>

                <div className="mt-5 flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#84CC16]/10 text-[#BEF264]">
                    ✉
                  </span>
                  <div>
                    <p className="text-xs text-green-100/40">Email</p>
                    <p className="mt-1 text-sm text-white">YOUR-EMAIL-HERE</p>
                  </div>
                </div>

                <div className="mt-4 flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#84CC16]/10 text-[#BEF264]">
                    ☎
                  </span>
                  <div>
                    <p className="text-xs text-green-100/40">Phone</p>
                    <p className="mt-1 text-sm text-white">YOUR-PHONE-HERE</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* FOOTER BOTTOM */}

          <div className="border-t border-white/10 py-6">
            <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
              <p className="text-xs text-green-100/45">
                © {new Date().getFullYear()} NriMart. All rights reserved.
              </p>
              <p className="font-serif text-sm italic text-[#BEF264]">
                Rooted in Nature. Full of Goodness. 🌿
              </p>
              <a
                href="#"
                className="flex items-center gap-2 text-xs text-green-100/50 transition hover:text-[#BEF264]"
              >
                Back to top <span className="text-[#84CC16]">↑</span>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  FiSearch,
  FiShoppingCart,
  FiPlus,
  FiArrowUpRight,
  FiPackage,
  FiRefreshCw,
  FiSliders,
} from "react-icons/fi";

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
  image?: string;
  category?: string;
  variants: ProductVariant[];
};

type CartItem = {
  productId: string;
  variantId: string;
  name: string;
  variantName: string;
  price: number;
  image: string;
  quantity: number;
};

// ======================================================
// CONSTANTS
// ======================================================

const CART_STORAGE_KEY = "nrimart-cart";

const categories = [
  "All Products",
  "Tomatoes",
  "Yam",
  "Onions",
  "Peppers",
  "Vegetables",
  "Plantain",
  "Rice",
  "Garri",
  "Beans",
  "Potatoes",
];

const formatPrice = (price: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(price);

// ======================================================
// MAIN PAGE
// ======================================================

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All Products");
  const [selectedVariants, setSelectedVariants] = useState<
    Record<string, string>
  >({});
  const [cartCount, setCartCount] = useState(0);
  const [message, setMessage] = useState("");

  // ======================================================
  // FETCH PRODUCTS
  // ======================================================

  useEffect(() => {
    async function fetchProducts() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch("/api/products");

        if (!response.ok) {
          throw new Error("Unable to load products.");
        }

        const result = await response.json();

        const productList: Product[] = Array.isArray(result)
          ? result
          : result.products ?? result.data ?? [];

        setProducts(productList);

        // Select the first available variant for each product
        const initialVariants: Record<string, string> = {};

        productList.forEach((product) => {
          if (product.variants?.length > 0) {
            initialVariants[product.id] = product.variants[0].id;
          }
        });

        setSelectedVariants(initialVariants);
      } catch (err) {
        console.error(err);
        setError("We couldn't load our fresh products. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, []);

  // ======================================================
  // LOAD CART COUNT
  // ======================================================

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);

      if (savedCart) {
        const cart: CartItem[] = JSON.parse(savedCart);

        setCartCount(
          cart.reduce((total, item) => total + item.quantity, 0)
        );
      }
    } catch {
      setCartCount(0);
    }
  }, []);

  // ======================================================
  // FILTER PRODUCTS
  // ======================================================

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(search.toLowerCase()) ||
        product.category?.toLowerCase().includes(search.toLowerCase()) ||
        product.description?.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        activeCategory === "All Products" ||
        product.category?.toLowerCase() === activeCategory.toLowerCase() ||
        (activeCategory === "Vegetables" &&
          ["okra", "vegetables", "pepper", "tomatoes", "onions"].some(
            (word) => product.category?.toLowerCase().includes(word)
          ));

      return matchesSearch && matchesCategory;
    });
  }, [products, search, activeCategory]);

  // ======================================================
  // ADD TO CART
  // ======================================================

  function addToCart(product: Product) {
    const variantId = selectedVariants[product.id];

    const variant = product.variants?.find(
      (item) => item.id === variantId
    );

    if (!variant) {
      setMessage("Please select a product quantity.");
      return;
    }

    if (variant.stock <= 0) {
      setMessage("Sorry, this option is currently out of stock.");
      return;
    }

    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);

      const cart: CartItem[] = savedCart
        ? JSON.parse(savedCart)
        : [];

      const existingItem = cart.find(
        (item) =>
          item.productId === product.id &&
          item.variantId === variant.id
      );

      if (existingItem) {
        if (existingItem.quantity >= variant.stock) {
          setMessage("You've reached the available stock quantity.");
          return;
        }

        existingItem.quantity += 1;
      } else {
        cart.push({
          productId: product.id,
          variantId: variant.id,
          name: product.name,
          variantName: variant.name,
          price: variant.price,
          image: product.image || "",
          quantity: 1,
        });
      }

      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));

      const newCount = cart.reduce(
        (total, item) => total + item.quantity,
        0
      );

      setCartCount(newCount);
      setMessage(`${product.name} added to your cart!`);
    } catch {
      setMessage("We couldn't update your cart. Please try again.");
    }

    window.setTimeout(() => setMessage(""), 3000);
  }

  // ======================================================
  // PAGE
  // ======================================================

  return (
    <main className="min-h-screen bg-[#F5F8F0] text-[#183D25]">

      {/* ==================================================
          NAVBAR
      ================================================== */}

      <header className="sticky top-0 z-50 border-b border-white/10 bg-gradient-to-r from-[#052E16] via-[#14532D] to-[#166534] shadow-lg">

        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">

          {/* LOGO */}

          <Link href="/" className="flex items-center gap-2.5">

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-lime-200 shadow-md">
              <span className="text-xl">🌿</span>
            </div>

            <div className="leading-tight">
              <span className="text-xl font-extrabold tracking-tight text-white">
                Nri<span className="text-lime-300">Mart</span>
              </span>

              <p className="text-[9px] font-semibold uppercase tracking-[2px] text-green-100">
                Fresh from nature
              </p>
            </div>

          </Link>

          {/* NAVIGATION */}

          <nav className="hidden items-center gap-7 md:flex">

            <Link
              href="/"
              className="text-sm font-medium text-white/80 transition hover:text-lime-300"
            >
              Home
            </Link>

            <Link
              href="/products"
              className="text-sm font-semibold text-lime-300"
            >
              Shop
            </Link>

            <Link
              href="/#our-story"
              className="text-sm font-medium text-white/80 transition hover:text-lime-300"
            >
              Our Story
            </Link>

          </nav>

          {/* CART */}

          <Link
            href="/cart"
            className="relative flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-lime-300 hover:text-green-950"
          >

            <FiShoppingCart size={18} />

            <span className="hidden sm:inline">My Cart</span>

            {cartCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-lime-300 px-1 text-xs font-bold text-green-950">
                {cartCount}
              </span>
            )}

          </Link>

        </div>

      </header>

      {/* ==================================================
          HERO
      ================================================== */}

      <section className="relative overflow-hidden bg-gradient-to-br from-[#E5F5D8] via-[#F5F8F0] to-[#D1FAE5]">

        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-green-300/20 blur-3xl" />

        <div className="absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-lime-300/20 blur-3xl" />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">

          <div className="max-w-3xl">

            <span className="inline-flex items-center gap-2 rounded-full border border-green-200 bg-white/70 px-4 py-2 text-xs font-bold uppercase tracking-[2px] text-green-800 shadow-sm">
              <span>🌱</span>
              Freshness starts here
            </span>

            <h1 className="mt-6 text-4xl font-black leading-tight tracking-tight text-[#123B23] sm:text-5xl lg:text-6xl">
              Good food.
              <br />

              <span className="text-[#419447]">
                Straight from nature.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-green-900/70 sm:text-lg">
              Discover fresh farm produce and everyday Nigerian foodstuff.
              Shop naturally, eat beautifully, and bring the goodness
              of the farm home.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">

              <a
                href="#shop-products"
                className="inline-flex items-center gap-2 rounded-full bg-[#14532D] px-7 py-3.5 font-bold text-white shadow-lg shadow-green-900/10 transition hover:bg-[#166534]"
              >
                Explore Products
                <FiArrowUpRight />
              </a>

              <Link
                href="/"
                className="rounded-full border border-green-800/20 bg-white/70 px-7 py-3.5 font-bold text-green-900 transition hover:bg-white"
              >
                Back Home
              </Link>

            </div>

          </div>

        </div>

      </section>

      {/* ==================================================
          BENEFITS
      ================================================== */}

      <section className="border-y border-green-100 bg-white">

        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-4 py-5 sm:grid-cols-3 sm:px-6 lg:px-8">

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-green-100 text-xl">
              🌱
            </div>

            <div>
              <p className="font-bold text-green-950">
                Naturally fresh
              </p>

              <p className="text-xs text-gray-500">
                Quality farm produce
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-lime-100 text-xl">
              🧺
            </div>

            <div>
              <p className="font-bold text-green-950">
                Shop with ease
              </p>

              <p className="text-xs text-gray-500">
                Your essentials in one place
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-100 text-xl">
              🚚
            </div>

            <div>
              <p className="font-bold text-green-950">
                Convenient delivery
              </p>

              <p className="text-xs text-gray-500">
                Get your orders delivered
              </p>
            </div>
          </div>

        </div>

      </section>

      {/* ==================================================
          PRODUCTS SECTION
      ================================================== */}

      <section
        id="shop-products"
        className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
      >

        {/* SECTION HEADER */}

        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">

          <div>

            <p className="text-xs font-bold uppercase tracking-[3px] text-green-600">
              The goodness of nature
            </p>

            <h2 className="mt-2 text-3xl font-black tracking-tight text-green-950 sm:text-4xl">
              Shop fresh produce
            </h2>

            <p className="mt-3 max-w-xl text-sm leading-6 text-gray-600 sm:text-base">
              Find the ingredients you love, carefully selected
              for your kitchen and everyday meals.
            </p>

          </div>

          <div className="flex items-center gap-2 text-sm font-semibold text-green-800">
            <FiPackage size={18} />
            {products.length} products available
          </div>

        </div>

        {/* SEARCH */}

        <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center">

          <div className="relative w-full lg:max-w-md">

            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-green-600" size={19} />

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tomatoes, yam, rice..."
              className="w-full rounded-2xl border border-green-100 bg-white py-4 pl-12 pr-4 text-sm outline-none transition focus:border-green-400 focus:ring-4 focus:ring-green-100"
            />

          </div>

          <div className="flex items-center gap-2 text-green-700">
            <FiSliders size={18} />

            <span className="text-xs font-bold uppercase tracking-wider">
              Categories
            </span>
          </div>

        </div>

        {/* CATEGORY FILTERS */}

        <div className="mt-5 flex gap-2 overflow-x-auto pb-3">

          {categories.map((category) => (

            <button
              key={category}
              onClick={() => setActiveCategory(category)}
              className={`whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-semibold transition ${
                activeCategory === category
                  ? "bg-[#14532D] text-white shadow-md"
                  : "border border-green-100 bg-white text-green-800 hover:border-green-300 hover:bg-green-50"
              }`}
            >
              {category}
            </button>

          ))}

        </div>

        {/* MESSAGE */}

        {message && (

          <div className="fixed bottom-5 left-1/2 z-[100] -translate-x-1/2 rounded-2xl bg-green-950 px-6 py-4 text-sm font-semibold text-white shadow-2xl">
            {message}
          </div>

        )}

        {/* ==================================================
            LOADING
        ================================================== */}

        {loading && (

          <div className="flex min-h-64 flex-col items-center justify-center">

            <FiRefreshCw className="animate-spin text-3xl text-green-600" />

            <p className="mt-4 font-medium text-green-800">
              Gathering fresh goodness...
            </p>

          </div>

        )}

        {/* ==================================================
            ERROR
        ================================================== */}

        {!loading && error && (

          <div className="mt-10 rounded-3xl border border-red-100 bg-red-50 p-8 text-center">

            <p className="font-semibold text-red-700">
              {error}
            </p>

            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-full bg-green-800 px-6 py-3 text-sm font-bold text-white"
            >
              Refresh page
            </button>

          </div>

        )}

        {/* ==================================================
            EMPTY PRODUCTS
        ================================================== */}

        {!loading && !error && filteredProducts.length === 0 && (

          <div className="mt-10 rounded-3xl border border-green-100 bg-white px-6 py-16 text-center">

            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-50 text-4xl">
              🧺
            </div>

            <h3 className="mt-5 text-xl font-bold text-green-950">
              Nothing found just yet
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Try another search or choose a different category.
            </p>

            <button
              onClick={() => {
                setSearch("");
                setActiveCategory("All Products");
              }}
              className="mt-5 rounded-full bg-green-800 px-6 py-3 text-sm font-bold text-white"
            >
              Show all products
            </button>

          </div>

        )}

        {/* ==================================================
            PRODUCT GRID
        ================================================== */}

        {!loading && !error && filteredProducts.length > 0 && (

          <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">

            {filteredProducts.map((product) => {

              const variant =
                product.variants?.find(
                  (item) => item.id === selectedVariants[product.id]
                ) || product.variants?.[0];

              const outOfStock = !variant || variant.stock <= 0;

              return (

                <article
                  key={product.id}
                  className="group overflow-hidden rounded-3xl border border-green-100/80 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl"
                >

                  {/* PRODUCT IMAGE */}

                  <Link
                    href={`/products/${product.id}`}
                    className="relative block overflow-hidden bg-[#EAF4E3]"
                  >

                    <div className="aspect-square overflow-hidden">

                      {product.image ? (

                        <img
                          src={product.image}
                          alt={product.name}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                        />

                      ) : (

                        <div className="flex h-full items-center justify-center text-6xl">
                          🌿
                        </div>

                      )}

                    </div>

                    {/* CATEGORY BADGE */}

                    {product.category && (

                      <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-green-800 shadow-sm backdrop-blur">
                        {product.category}
                      </span>

                    )}

                    {/* OUT OF STOCK */}

                    {outOfStock && (

                      <span className="absolute bottom-3 left-3 rounded-full bg-red-600 px-3 py-1.5 text-xs font-bold text-white">
                        Out of stock
                      </span>

                    )}

                    <div className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-green-800 shadow-md transition group-hover:bg-green-800 group-hover:text-white">
                      <FiArrowUpRight />
                    </div>

                  </Link>

                  {/* PRODUCT DETAILS */}

                  <div className="p-3 sm:p-4">

                    <Link href={`/products/${product.id}`}>

                      <h3 className="line-clamp-2 min-h-[40px] text-sm font-bold leading-5 text-green-950 transition hover:text-green-600 sm:text-base">
                        {product.name}
                      </h3>

                    </Link>

                    {product.description && (

                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-gray-500">
                        {product.description}
                      </p>

                    )}

                    {/* VARIANT SELECT */}

                    {product.variants?.length > 0 && (

                      <div className="mt-3">

                        <select
                          value={variant?.id || ""}
                          onChange={(e) =>
                            setSelectedVariants((prev) => ({
                              ...prev,
                              [product.id]: e.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-green-100 bg-green-50/70 px-2 py-2 text-xs font-medium text-green-900 outline-none focus:border-green-400"
                        >

                          {product.variants.map((item) => (

                            <option
                              key={item.id}
                              value={item.id}
                              disabled={item.stock <= 0}
                            >
                              {item.name}
                              {item.stock <= 0 ? " (Sold out)" : ""}
                            </option>

                          ))}

                        </select>

                      </div>

                    )}

                    {/* PRICE */}

                    <div className="mt-3">

                      {variant ? (

                        <div>

                          <p className="text-lg font-black text-green-800 sm:text-xl">
                            {formatPrice(variant.price)}
                          </p>

                          <p className="mt-1 text-[10px] text-gray-500">
                            {variant.stock > 0
                              ? `${variant.stock} available`
                              : "Currently unavailable"}
                          </p>

                        </div>

                      ) : (

                        <p className="text-xs text-gray-400">
                          Price unavailable
                        </p>

                      )}

                    </div>

                    {/* ADD TO CART */}

                    <button
                      onClick={() => addToCart(product)}
                      disabled={outOfStock}
                      className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold transition sm:text-sm ${
                        outOfStock
                          ? "cursor-not-allowed bg-gray-100 text-gray-400"
                          : "bg-[#14532D] text-white hover:bg-[#166534] active:scale-[0.98]"
                      }`}
                    >

                      <FiPlus size={17} />

                      {outOfStock ? "Unavailable" : "Add to cart"}

                    </button>

                  </div>

                </article>

              );

            })}

          </div>

        )}

      </section>

      {/* ==================================================
          BOTTOM BANNER
      ================================================== */}

      <section className="mx-4 mb-12 overflow-hidden rounded-[2rem] bg-gradient-to-r from-[#052E16] via-[#14532D] to-[#166534] sm:mx-6 lg:mx-auto lg:max-w-7xl">

        <div className="relative px-6 py-10 sm:px-12 sm:py-14">

          <div className="absolute -right-10 -top-20 h-60 w-60 rounded-full bg-lime-300/10 blur-3xl" />

          <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">

            <div>

              <p className="text-xs font-bold uppercase tracking-[3px] text-lime-300">
                From farm to your table
              </p>

              <h2 className="mt-3 max-w-xl text-2xl font-black text-white sm:text-3xl">
                Fill your kitchen with the goodness of nature.
              </h2>

              <p className="mt-3 max-w-lg text-sm leading-6 text-green-100/80">
                Fresh ingredients, everyday essentials and the
                food you love — all in one place.
              </p>

            </div>

            <Link
              href="/"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-lime-300 px-7 py-4 font-bold text-green-950 shadow-lg transition hover:bg-lime-200"
            >
              Visit NriMart Home
              <FiArrowUpRight size={18} />
            </Link>

          </div>

        </div>

      </section>

      {/* ==================================================
          FOOTER
      ================================================== */}

      <footer className="bg-[#052E16] text-white">

        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">

          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">

            {/* BRAND */}

            <div className="max-w-sm">

              <Link href="/" className="flex items-center gap-3">

                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-lime-200 text-xl">
                  🌿
                </div>

                <div>
                  <p className="text-xl font-black">
                    Nri<span className="text-lime-300">Mart</span>
                  </p>

                  <p className="text-[9px] uppercase tracking-[2px] text-green-100">
                    Fresh from nature
                  </p>
                </div>

              </Link>

              <p className="mt-4 text-sm leading-6 text-green-100/70">
                Bringing the goodness of fresh farm produce and
                everyday Nigerian foodstuff closer to your home.
              </p>

            </div>

            {/* LINKS */}

            <div className="grid grid-cols-2 gap-10">

              <div>

                <h3 className="text-sm font-bold text-lime-300">
                  Explore
                </h3>

                <div className="mt-4 flex flex-col gap-3 text-sm text-green-100/70">

                  <Link href="/" className="hover:text-white">
                    Home
                  </Link>

                  <Link href="/products" className="hover:text-white">
                    Shop Products
                  </Link>

                  <Link href="/cart" className="hover:text-white">
                    My Cart
                  </Link>

                </div>

              </div>

              <div>

                <h3 className="text-sm font-bold text-lime-300">
                  Your Account
                </h3>

                <div className="mt-4 flex flex-col gap-3 text-sm text-green-100/70">

                  <Link href="/login" className="hover:text-white">
                    Login
                  </Link>

                  <Link href="/register" className="hover:text-white">
                    Create Account
                  </Link>

                  <Link href="/dashboard" className="hover:text-white">
                    My Dashboard
                  </Link>

                </div>

              </div>

            </div>

          </div>

          <div className="mt-10 border-t border-white/10 pt-5 text-center text-xs text-green-100/50">
            © {new Date().getFullYear()} NriMart. All rights reserved.
          </div>

        </div>

      </footer>

    </main>
  );
}
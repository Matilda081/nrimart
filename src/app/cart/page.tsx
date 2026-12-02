"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FiShoppingBag,
  FiTrash2,
  FiPlus,
  FiMinus,
  FiArrowLeft,
  FiArrowRight,
  FiShoppingCart,
} from "react-icons/fi";

// ======================================================
// TYPES
// ======================================================

type CartItem = {
  productId: string;
  variantId: string;
  name: string;
  variantName: string;
  price: number;
  image: string;
  quantity: number;
};

const CART_STORAGE_KEY = "nrimart-cart";

// ======================================================
// HELPERS
// ======================================================

const formatPrice = (price: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 0,
  }).format(price);

// ======================================================
// CART PAGE
// ======================================================

export default function CartPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  // ======================================================
  // LOAD CART
  // ======================================================

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);

      if (savedCart) {
        setCart(JSON.parse(savedCart));
      }
    } catch (error) {
      console.error("Unable to load cart:", error);
      setCart([]);
    } finally {
      setLoaded(true);
    }
  }, []);

  // ======================================================
  // SAVE CART
  // ======================================================

  useEffect(() => {
    if (!loaded) return;

    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart, loaded]);

  // ======================================================
  // UPDATE QUANTITY
  // ======================================================

  function increaseQuantity(productId: string, variantId: string) {
    setCart((previousCart) =>
      previousCart.map((item) =>
        item.productId === productId &&
        item.variantId === variantId
          ? { ...item, quantity: item.quantity + 1 }
          : item
      )
    );
  }

  function decreaseQuantity(productId: string, variantId: string) {
    setCart((previousCart) =>
      previousCart
        .map((item) =>
          item.productId === productId &&
          item.variantId === variantId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  // ======================================================
  // REMOVE ITEM
  // ======================================================

  function removeItem(productId: string, variantId: string) {
    setCart((previousCart) =>
      previousCart.filter(
        (item) =>
          item.productId !== productId ||
          item.variantId !== variantId
      )
    );
  }

  // ======================================================
  // CLEAR CART
  // ======================================================

  function clearCart() {
    setCart([]);
  }

  // ======================================================
  // TOTALS
  // ======================================================

  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const totalItems = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  // Delivery will be calculated during checkout.
  const deliveryFee = 0;

  const total = subtotal + deliveryFee;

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

            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-lime-200 text-xl shadow-md">
              🌿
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
              className="text-sm font-medium text-white/80 transition hover:text-lime-300"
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

          {/* CART ICON */}

          <Link
            href="/cart"
            className="flex items-center gap-2 rounded-full border border-lime-300/30 bg-lime-300 px-4 py-2.5 text-sm font-bold text-green-950"
          >
            <FiShoppingCart size={18} />
            <span>Cart</span>
          </Link>

        </div>

      </header>

      {/* ==================================================
          PAGE HEADER
      ================================================== */}

      <section className="bg-gradient-to-br from-[#E5F5D8] via-[#F5F8F0] to-[#D1FAE5]">

        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">

          <Link
            href="/products"
            className="inline-flex items-center gap-2 text-sm font-semibold text-green-700 transition hover:text-green-950"
          >
            <FiArrowLeft />
            Continue shopping
          </Link>

          <div className="mt-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">

            <div>

              <p className="text-xs font-bold uppercase tracking-[3px] text-green-600">
                Your shopping basket
              </p>

              <h1 className="mt-2 text-4xl font-black tracking-tight text-green-950 sm:text-5xl">
                My Cart
              </h1>

              <p className="mt-3 text-sm text-green-900/70 sm:text-base">
                Everything you've selected, ready for your kitchen.
              </p>

            </div>

            {loaded && cart.length > 0 && (

              <div className="flex items-center gap-2 rounded-full border border-green-200 bg-white/70 px-4 py-2 text-sm font-semibold text-green-800">

                <FiShoppingBag />

                {totalItems} {totalItems === 1 ? "item" : "items"}

              </div>

            )}

          </div>

        </div>

      </section>

      {/* ==================================================
          CART CONTENT
      ================================================== */}

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">

        {!loaded ? (

          // LOADING

          <div className="flex min-h-60 items-center justify-center">

            <p className="font-medium text-green-800">
              Loading your basket...
            </p>

          </div>

        ) : cart.length === 0 ? (

          // EMPTY CART

          <div className="rounded-[2rem] border border-green-100 bg-white px-5 py-16 text-center shadow-sm sm:py-20">

            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-green-50 text-4xl">
              🧺
            </div>

            <h2 className="mt-6 text-2xl font-black text-green-950 sm:text-3xl">
              Your cart is waiting for goodness!
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-gray-500">
              You haven't added anything to your cart yet.
              Explore our fresh farm produce and find something
              delicious for your home.
            </p>

            <Link
              href="/products"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-green-800 px-7 py-4 font-bold text-white shadow-lg transition hover:bg-green-700"
            >
              Start Shopping
              <FiArrowRight />
            </Link>

          </div>

        ) : (

          // CART WITH ITEMS

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">

            {/* ==================================================
                CART ITEMS
            ================================================== */}

            <div className="space-y-5 lg:col-span-2">

              <div className="flex items-center justify-between">

                <h2 className="text-lg font-bold text-green-950 sm:text-xl">
                  Your selected items
                </h2>

                <button
                  onClick={clearCart}
                  className="text-xs font-semibold text-red-500 transition hover:text-red-700"
                >
                  Clear cart
                </button>

              </div>

              {cart.map((item) => (

                <article
                  key={`${item.productId}-${item.variantId}`}
                  className="flex gap-3 rounded-3xl border border-green-100 bg-white p-3 shadow-sm sm:gap-5 sm:p-5"
                >

                  {/* IMAGE */}

                  <Link
                    href={`/products/${item.productId}`}
                    className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-green-50 sm:h-32 sm:w-32"
                  >

                    {item.image ? (

                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />

                    ) : (

                      <div className="flex h-full items-center justify-center text-3xl">
                        🌿
                      </div>

                    )}

                  </Link>

                  {/* DETAILS */}

                  <div className="flex min-w-0 flex-1 flex-col justify-between">

                    <div>

                      <div className="flex items-start justify-between gap-2">

                        <div className="min-w-0">

                          <Link
                            href={`/products/${item.productId}`}
                            className="line-clamp-2 text-sm font-bold text-green-950 hover:text-green-700 sm:text-base"
                          >
                            {item.name}
                          </Link>

                          <p className="mt-1 text-xs text-gray-500">
                            {item.variantName}
                          </p>

                        </div>

                        {/* REMOVE */}

                        <button
                          onClick={() =>
                            removeItem(item.productId, item.variantId)
                          }
                          aria-label={`Remove ${item.name}`}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-500 transition hover:bg-red-100"
                        >
                          <FiTrash2 size={16} />
                        </button>

                      </div>

                      <p className="mt-2 text-sm font-bold text-green-800 sm:text-base">
                        {formatPrice(item.price)}
                        <span className="ml-1 text-xs font-normal text-gray-400">
                          / unit
                        </span>
                      </p>

                    </div>

                    {/* QUANTITY + ITEM TOTAL */}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">

                      {/* QUANTITY */}

                      <div className="flex items-center gap-1 rounded-full border border-green-100 bg-green-50 p-1">

                        <button
                          onClick={() =>
                            decreaseQuantity(
                              item.productId,
                              item.variantId
                            )
                          }
                          aria-label="Decrease quantity"
                          className="flex h-8 w-8 items-center justify-center rounded-full text-green-800 transition hover:bg-white"
                        >
                          <FiMinus size={14} />
                        </button>

                        <span className="min-w-7 text-center text-sm font-bold text-green-950">
                          {item.quantity}
                        </span>

                        <button
                          onClick={() =>
                            increaseQuantity(
                              item.productId,
                              item.variantId
                            )
                          }
                          aria-label="Increase quantity"
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-green-800 text-white transition hover:bg-green-700"
                        >
                          <FiPlus size={14} />
                        </button>

                      </div>

                      {/* TOTAL FOR THIS ITEM */}

                      <p className="text-sm font-black text-green-950 sm:text-base">
                        {formatPrice(item.price * item.quantity)}
                      </p>

                    </div>

                  </div>

                </article>

              ))}

              {/* CONTINUE SHOPPING */}

              <Link
                href="/products"
                className="inline-flex items-center gap-2 py-3 text-sm font-semibold text-green-800 transition hover:text-green-600"
              >
                <FiArrowLeft />
                Continue shopping
              </Link>

            </div>

            {/* ==================================================
                ORDER SUMMARY
            ================================================== */}

            <aside className="h-fit rounded-[2rem] border border-green-100 bg-white p-5 shadow-sm sm:p-7 lg:sticky lg:top-24">

              <h2 className="text-xl font-black text-green-950">
                Order Summary
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Review your order before proceeding.
              </p>

              <div className="mt-6 space-y-4">

                {/* ITEMS */}

                <div className="flex justify-between text-sm">

                  <span className="text-gray-500">
                    Items ({totalItems})
                  </span>

                  <span className="font-semibold text-green-950">
                    {formatPrice(subtotal)}
                  </span>

                </div>

                {/* SUBTOTAL */}

                <div className="flex justify-between text-sm">

                  <span className="text-gray-500">
                    Subtotal
                  </span>

                  <span className="font-semibold text-green-950">
                    {formatPrice(subtotal)}
                  </span>

                </div>

                {/* DELIVERY */}

                <div className="flex justify-between text-sm">

                  <span className="text-gray-500">
                    Delivery
                  </span>

                  <span className="font-semibold text-green-700">
                    Calculated at checkout
                  </span>

                </div>

                <div className="border-t border-dashed border-green-200 pt-4">

                  <div className="flex items-center justify-between">

                    <span className="font-bold text-green-950">
                      Total
                    </span>

                    <span className="text-xl font-black text-green-800 sm:text-2xl">
                      {formatPrice(total)}
                    </span>

                  </div>

                  <p className="mt-2 text-xs leading-5 text-gray-400">
                    Delivery charges will be calculated based on
                    your delivery location during checkout.
                  </p>

                </div>

              </div>

              {/* CHECKOUT */}

              <Link
                href="/checkout"
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#14532D] to-[#166534] px-6 py-4 font-bold text-white shadow-lg shadow-green-900/10 transition hover:from-[#166534] hover:to-[#15803D]"
              >
                Proceed to Checkout
                <FiArrowRight />
              </Link>

              {/* PAYMENT NOTE */}

              <div className="mt-4 rounded-2xl bg-green-50 p-4">

                <div className="flex items-start gap-3">

                  <div className="text-xl">
                    🔒
                  </div>

                  <div>

                    <p className="text-xs font-bold text-green-950">
                      Secure shopping
                    </p>

                    <p className="mt-1 text-xs leading-5 text-green-800/70">
                      Your order details will be reviewed
                      before payment.
                    </p>

                  </div>

                </div>

              </div>

            </aside>

          </div>

        )}

      </section>

      {/* ==================================================
          FOOTER
      ================================================== */}

      <footer className="mt-8 bg-[#052E16] text-white">

        <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 lg:px-8">

          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">

            {/* BRAND */}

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

            {/* LINKS */}

            <div className="flex flex-wrap gap-5 text-sm text-green-100/70">

              <Link href="/" className="transition hover:text-white">
                Home
              </Link>

              <Link href="/products" className="transition hover:text-white">
                Shop
              </Link>

              <Link href="/login" className="transition hover:text-white">
                My Account
              </Link>

            </div>

          </div>

          <div className="mt-7 border-t border-white/10 pt-5 text-center text-xs text-green-100/50">
            © {new Date().getFullYear()} NriMart. All rights reserved.
          </div>

        </div>

      </footer>

    </main>
  );
}
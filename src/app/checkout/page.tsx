"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type CartItem = {
  productId: string;
  variantId: string;
  name: string;
  variantName: string;
  price: number;
  image: string;
  quantity: number;
};

type DeliveryDetails = {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  deliveryNote: string;
};

export default function CheckoutPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  // Keep the created order ID so a failed payment initialization
  // can be retried without creating another order.
  const [createdOrderId, setCreatedOrderId] = useState("");

  const [details, setDetails] = useState<DeliveryDetails>({
    fullName: "",
    phone: "",
    email: "",
    address: "",
    city: "",
    state: "",
    deliveryNote: "",
  });

  // ======================================================
  // LOAD CART
  // ======================================================

  useEffect(() => {
    const savedCart = localStorage.getItem("nrimart-cart");

    if (savedCart) {
      try {
        const parsedCart = JSON.parse(savedCart);

        if (Array.isArray(parsedCart)) {
          setCart(parsedCart);
        }
      } catch {
        setCart([]);
      }
    }

    setLoading(false);
  }, []);

  // ======================================================
  // CALCULATIONS
  // ======================================================

  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const totalItems = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  // ======================================================
  // HANDLE INPUT
  // ======================================================

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;

    setDetails((previous) => ({
      ...previous,
      [name]: value,
    }));

    setMessage("");
  }

  // ======================================================
  // HANDLE CHECKOUT AND PAYMENT
  // ======================================================

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (isSubmitting) return;

    setIsSubmitting(true);
    setMessage("");

    try {
      let orderId = createdOrderId;

      // 1. CREATE ORDER IF ONE HAS NOT ALREADY BEEN CREATED
      if (!orderId) {
        const orderResponse = await fetch("/api/orders", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            customerName: details.fullName.trim(),
            phone: details.phone.trim(),
            email: details.email.trim(),
            address: details.address.trim(),
            city: details.city.trim(),
            state: details.state.trim(),
            deliveryNote: details.deliveryNote.trim(),
            items: cart.map((item) => ({
              productId: item.productId,
              variantId: item.variantId,
              quantity: item.quantity,
            })),
          }),
        });

        const orderResult = await orderResponse.json();

        if (!orderResponse.ok) {
          setMessage(
            orderResult.message || "Unable to create your order."
          );
          return;
        }

        if (!orderResult.order?.id) {
          setMessage(
            "Your order was created, but we could not retrieve its ID. Please contact support."
          );
          return;
        }

        orderId = orderResult.order.id;
        setCreatedOrderId(orderId);
      }

      // 2. INITIALIZE FLUTTERWAVE PAYMENT
      const paymentResponse = await fetch(
        "/api/payments/initialize",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            orderId,
          }),
        }
      );

      const paymentResult = await paymentResponse.json();

      if (!paymentResponse.ok) {
        setMessage(
          paymentResult.message ||
            "Your order was created, but payment could not be started. Please try again."
        );
        return;
      }

      // 3. REDIRECT CUSTOMER TO FLUTTERWAVE
      if (
        typeof paymentResult.paymentLink !== "string" ||
        !paymentResult.paymentLink.startsWith("https://")
      ) {
        setMessage(
          "Payment was initialized, but the checkout link is invalid. Please contact support."
        );
        return;
      }

      window.location.assign(paymentResult.paymentLink);
    } catch (error) {
      console.error("CHECKOUT ERROR:", error);

      setMessage(
        "Something went wrong. Please check your connection and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  // ======================================================
  // LOADING
  // ======================================================

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f5f8ef] flex items-center justify-center">
        <p className="text-green-800 font-medium">
          Preparing your checkout...
        </p>
      </div>
    );
  }

  // ======================================================
  // EMPTY CART
  // ======================================================

  if (cart.length === 0) {
    return (
      <div className="min-h-screen bg-[#f5f8ef] px-5 py-20">
        <div className="max-w-xl mx-auto bg-white rounded-3xl p-10 text-center shadow-sm">
          <div className="text-5xl mb-5">🧺</div>

          <h1 className="text-3xl font-bold text-green-950 mb-3">
            Your basket is empty
          </h1>

          <p className="text-gray-600 mb-8">
            Add some fresh farm produce before checking out.
          </p>

          <Link
            href="/products"
            className="inline-block bg-green-800 hover:bg-green-900 text-white px-7 py-3 rounded-full font-semibold transition"
          >
            Explore Products
          </Link>
        </div>
      </div>
    );
  }

  // ======================================================
  // MAIN CHECKOUT
  // ======================================================

  return (
    <main className="min-h-screen bg-[#f5f8ef] text-gray-900">
      {/* HEADER */}

      <header className="bg-white border-b border-green-100">
        <div className="max-w-7xl mx-auto px-5 py-5 flex items-center justify-between">
          <Link
            href="/"
            className="text-2xl sm:text-3xl font-extrabold text-green-900"
          >
            NriMart<span className="text-lime-600">.</span>
          </Link>

          <Link
            href="/cart"
            className="text-sm font-semibold text-green-800 hover:text-green-600"
          >
            ← Back to cart
          </Link>
        </div>
      </header>

      {/* PAGE INTRO */}

      <section className="max-w-7xl mx-auto px-5 pt-10 pb-6">
        <p className="text-green-700 font-semibold text-sm mb-2">
          FRESH FROM THE FARM TO YOUR DOOR
        </p>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-green-950">
          Checkout
        </h1>

        <p className="text-gray-600 mt-3">
          Tell us where you would like your fresh produce delivered.
        </p>
      </section>

      {/* CHECKOUT CONTENT */}

      <section className="max-w-7xl mx-auto px-5 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* DELIVERY FORM */}

          <div className="lg:col-span-2">
            <form
              onSubmit={handleSubmit}
              className="bg-white rounded-3xl p-5 sm:p-8 shadow-sm border border-green-100"
            >
              {/* DELIVERY INFORMATION */}

              <div className="mb-8">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-11 h-11 rounded-full bg-green-100 flex items-center justify-center text-xl">
                    📍
                  </div>

                  <div>
                    <h2 className="text-xl font-bold text-green-950">
                      Delivery Information
                    </h2>

                    <p className="text-sm text-gray-500">
                      Where should we deliver your order?
                    </p>
                  </div>
                </div>

                {/* FULL NAME */}

                <div className="mb-5">
                  <label
                    htmlFor="fullName"
                    className="block text-sm font-semibold text-gray-800 mb-2"
                  >
                    Full Name *
                  </label>

                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    required
                    autoComplete="name"
                    value={details.fullName}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    className="w-full bg-white text-gray-900 placeholder:text-gray-400 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  />
                </div>

                {/* PHONE */}

                <div className="mb-5">
                  <label
                    htmlFor="phone"
                    className="block text-sm font-semibold text-gray-800 mb-2"
                  >
                    Phone Number *
                  </label>

                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    value={details.phone}
                    onChange={handleChange}
                    placeholder="e.g. 08012345678"
                    className="w-full bg-white text-gray-900 placeholder:text-gray-400 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  />
                </div>

                {/* EMAIL */}

                <div className="mb-5">
                  <label
                    htmlFor="email"
                    className="block text-sm font-semibold text-gray-800 mb-2"
                  >
                    Email Address
                  </label>

                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={details.email}
                    onChange={handleChange}
                    placeholder="Enter your email address"
                    className="w-full bg-white text-gray-900 placeholder:text-gray-400 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  />
                </div>

                {/* STREET ADDRESS */}

                <div className="mb-5">
                  <label
                    htmlFor="address"
                    className="block text-sm font-semibold text-gray-800 mb-2"
                  >
                    Delivery Address *
                  </label>

                  <textarea
                    id="address"
                    name="address"
                    required
                    autoComplete="street-address"
                    value={details.address}
                    onChange={handleChange}
                    rows={3}
                    placeholder="House number, street name, landmark..."
                    className="w-full bg-white text-gray-900 placeholder:text-gray-400 border border-gray-200 rounded-xl px-4 py-3 resize-none focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                  />
                </div>

                {/* CITY AND STATE */}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label
                      htmlFor="city"
                      className="block text-sm font-semibold text-gray-800 mb-2"
                    >
                      City / Town *
                    </label>

                    <input
                      id="city"
                      name="city"
                      type="text"
                      required
                      autoComplete="address-level2"
                      value={details.city}
                      onChange={handleChange}
                      placeholder="Enter your city"
                      className="w-full bg-white text-gray-900 placeholder:text-gray-400 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="state"
                      className="block text-sm font-semibold text-gray-800 mb-2"
                    >
                      State *
                    </label>

                    <input
                      id="state"
                      name="state"
                      type="text"
                      required
                      autoComplete="address-level1"
                      value={details.state}
                      onChange={handleChange}
                      placeholder="Enter your state"
                      className="w-full bg-white text-gray-900 placeholder:text-gray-400 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                    />
                  </div>
                </div>
              </div>

              {/* DELIVERY NOTES */}

              <div className="border-t border-gray-100 pt-7">
                <h2 className="text-xl font-bold text-green-950 mb-2">
                  Delivery Notes
                </h2>

                <p className="text-sm text-gray-500 mb-5">
                  Any extra information to help us deliver your order?
                </p>

                <label
                  htmlFor="deliveryNote"
                  className="block text-sm font-semibold text-gray-800 mb-2"
                >
                  Additional Instructions
                </label>

                <textarea
                  id="deliveryNote"
                  name="deliveryNote"
                  value={details.deliveryNote}
                  onChange={handleChange}
                  rows={3}
                  placeholder="Optional instructions, landmarks, preferred delivery time..."
                  className="w-full bg-white text-gray-900 placeholder:text-gray-400 border border-gray-200 rounded-xl px-4 py-3 resize-none focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500"
                />
              </div>

              {/* MESSAGE */}

              {message && (
                <div className="mt-6 bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-900 text-sm leading-relaxed">
                  {message}
                </div>
              )}

              {/* PAYMENT BUTTON */}

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full mt-7 bg-green-800 hover:bg-green-900 disabled:bg-green-400 disabled:cursor-not-allowed text-white font-bold py-4 rounded-xl transition shadow-sm"
              >
                {isSubmitting
                  ? "Preparing your payment..."
                  : "Continue to Secure Payment"}
              </button>

              <p className="text-center text-xs text-gray-500 mt-4">
                You will be redirected to Flutterwave's secure checkout to
                complete your payment.
              </p>
            </form>
          </div>

          {/* ORDER SUMMARY */}

          <aside className="lg:col-span-1">
            <div className="bg-white rounded-3xl p-5 sm:p-7 shadow-sm border border-green-100 lg:sticky lg:top-6">
              <h2 className="text-xl font-bold text-green-950 mb-6">
                Your Order
              </h2>

              {/* ITEMS */}

              <div className="space-y-5">
                {cart.map((item) => (
                  <div
                    key={item.variantId}
                    className="flex gap-4 items-center"
                  >
                    <div className="w-16 h-16 rounded-xl bg-green-50 overflow-hidden flex-shrink-0">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-gray-900 truncate">
                        {item.name}
                      </h3>

                      <p className="text-sm text-gray-500">
                        {item.variantName} × {item.quantity}
                      </p>

                      <p className="text-green-800 font-semibold mt-1">
                        ₦
                        {(item.price * item.quantity).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* TOTALS */}

              <div className="border-t border-gray-100 mt-6 pt-5 space-y-3">
                <div className="flex justify-between text-gray-600">
                  <span>Items ({totalItems})</span>
                  <span>₦{subtotal.toLocaleString()}</span>
                </div>

                <div className="flex justify-between text-gray-600">
                  <span>Delivery</span>
                  <span className="text-sm">Calculated later</span>
                </div>

                <div className="border-t border-gray-100 pt-4 flex justify-between items-center">
                  <span className="font-bold text-gray-900">
                    Subtotal
                  </span>

                  <span className="text-xl font-extrabold text-green-900">
                    ₦{subtotal.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* DELIVERY INFO */}

              <div className="mt-6 bg-green-50 rounded-2xl p-4">
                <div className="flex gap-3 items-start">
                  <span className="text-xl">🚚</span>

                  <div>
                    <h3 className="font-bold text-green-950 text-sm">
                      Fresh delivery
                    </h3>

                    <p className="text-xs text-green-800 mt-1 leading-relaxed">
                      Delivery arrangements and fees will be confirmed
                      based on your delivery location.
                    </p>
                  </div>
                </div>
              </div>

              {/* BACK TO CART */}

              <Link
                href="/cart"
                className="block text-center mt-6 text-green-800 font-semibold text-sm hover:text-green-600"
              >
                ← Edit your basket
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {/* FOOTER */}

      <footer className="bg-green-950 text-green-100 py-8">
        <div className="max-w-7xl mx-auto px-5 text-center">
          <Link
            href="/"
            className="text-2xl font-extrabold text-white"
          >
            NriMart.
          </Link>

          <p className="text-sm text-green-200 mt-3">
            Fresh from the farm. Naturally.
          </p>

          <p className="text-xs text-green-300 mt-5">
            © {new Date().getFullYear()} NriMart. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
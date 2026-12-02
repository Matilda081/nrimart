import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    // 1. CHECK CUSTOMER LOGIN
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { message: "Please login to continue." },
        { status: 401 }
      );
    }

    if (session.user.role !== "USER") {
      return NextResponse.json(
        { message: "Only customers can make payments." },
        { status: 403 }
      );
    }

    // 2. GET ORDER ID
    const body = await request.json();
    const { orderId } = body;

    if (
      typeof orderId !== "string" ||
      !/^[a-fA-F0-9]{24}$/.test(orderId)
    ) {
      return NextResponse.json(
        { message: "A valid order ID is required." },
        { status: 400 }
      );
    }

    // 3. FIND THE CUSTOMER'S ORDER
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId: session.user.id,
      },
    });

    if (!order) {
      return NextResponse.json(
        { message: "Order not found." },
        { status: 404 }
      );
    }

    // 4. CHECK PAYMENT STATUS
    if (order.paymentStatus !== "PENDING") {
      return NextResponse.json(
        { message: "This order is not awaiting payment." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(order.total) || order.total <= 0) {
      return NextResponse.json(
        { message: "Invalid order payment amount." },
        { status: 400 }
      );
    }

    // 5. CHECK CUSTOMER EMAIL
    const customerEmail = order.email || session.user.email;

    if (!customerEmail) {
      return NextResponse.json(
        { message: "A valid customer email is required." },
        { status: 400 }
      );
    }

    // 6. CHECK FLUTTERWAVE CONFIGURATION
    const secretKey = process.env.FLUTTER_WAVE_SECRET;
    const appUrl = process.env.APP_URL;

    if (!secretKey || !appUrl) {
      console.error("Flutterwave environment variables are missing.");

      return NextResponse.json(
        { message: "Payment service is not properly configured." },
        { status: 500 }
      );
    }

    // 7. GENERATE UNIQUE PAYMENT REFERENCE
    const txRef = `NRM-${order.orderNumber}-${randomUUID()}`;

    // 8. CREATE PAYMENT RECORD
    const payment = await prisma.payment.create({
      data: {
        orderId: order.id,
        txRef,
        amount: order.total,
        currency: "NGN",
        status: "PENDING",
      },
    });

    // 9. PREPARE FLUTTERWAVE REDIRECT URL
    const redirectUrl = `${appUrl.replace(/\/+$/, "")}/payment/callback`;

    // 10. INITIALIZE PAYMENT WITH FLUTTERWAVE
    const flutterwaveResponse = await fetch(
      "https://api.flutterwave.com/v3/payments",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          tx_ref: txRef,
          amount: order.total,
          currency: "NGN",
          redirect_url: redirectUrl,

          customer: {
            email: customerEmail,
            name: order.customerName,
            phone_number: order.phone,
          },

          customizations: {
            title: "NriMart",
            description: `Payment for order ${order.orderNumber}`,
          },

          meta: {
            orderId: order.id,
            orderNumber: order.orderNumber,
          },
        }),
      }
    );

    const result = await flutterwaveResponse.json();

    // 11. CHECK FLUTTERWAVE RESPONSE
    if (
      !flutterwaveResponse.ok ||
      result.status !== "success" ||
      !result.data?.link
    ) {
      console.error("FLUTTERWAVE INITIALIZATION ERROR:", result);

      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: "FAILED" },
      });

      return NextResponse.json(
        { message: "Unable to initialize payment. Please try again." },
        { status: 502 }
      );
    }

    // 12. SAVE CHECKOUT LINK
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        paymentLink: result.data.link,
      },
    });

    // 13. RETURN CHECKOUT LINK TO FRONTEND
    return NextResponse.json(
      {
        message: "Payment initialized successfully.",
        paymentLink: result.data.link,
        txRef,
        orderNumber: order.orderNumber,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("INITIALIZE PAYMENT ERROR:", error);

    return NextResponse.json(
      { message: "Something went wrong while initializing payment." },
      { status: 500 }
    );
  }
}
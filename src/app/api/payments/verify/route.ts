import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";

// ======================================================
// VERIFY FLUTTERWAVE PAYMENT
// ======================================================

export async function POST(request: Request) {
  try {
    // 1. CHECK CUSTOMER LOGIN
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { message: "Please login to verify your payment." },
        { status: 401 }
      );
    }

    if (session.user.role !== "USER") {
      return NextResponse.json(
        { message: "Only customers can verify payments." },
        { status: 403 }
      );
    }

    // 2. GET TRANSACTION DETAILS
    const body = await request.json();

    const transactionId = String(body.transactionId ?? "");
    const txRef = body.txRef;

    if (
      !/^\d+$/.test(transactionId) ||
      typeof txRef !== "string" ||
      !txRef.trim()
    ) {
      return NextResponse.json(
        { message: "Valid transaction details are required." },
        { status: 400 }
      );
    }

    // 3. FIND PAYMENT IN OUR DATABASE
    const payment = await prisma.payment.findUnique({
      where: {
        txRef,
      },
      include: {
        order: true,
      },
    });

    if (!payment || payment.order.userId !== session.user.id) {
      return NextResponse.json(
        { message: "Payment record not found." },
        { status: 404 }
      );
    }

    // 4. PREVENT DUPLICATE VERIFICATION
    if (payment.status === "PAID") {
      return NextResponse.json({
        message: "Payment has already been verified.",
        paymentStatus: "PAID",
        orderNumber: payment.order.orderNumber,
      });
    }

    if (payment.order.paymentStatus === "PAID") {
      return NextResponse.json(
        { message: "This order has already been paid." },
        { status: 409 }
      );
    }

    // 5. GET FLUTTERWAVE SECRET KEY
    const secretKey = process.env.FLUTTER_WAVE_SECRET;

    if (!secretKey) {
      console.error("FLUTTERWAVE SECRET KEY IS MISSING.");

      return NextResponse.json(
        { message: "Payment verification is not configured." },
        { status: 500 }
      );
    }

    // 6. VERIFY TRANSACTION DIRECTLY WITH FLUTTERWAVE
    const flutterwaveResponse = await fetch(
      `https://api.flutterwave.com/v3/transactions/${transactionId}/verify`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
        },
      }
    );

    const result = await flutterwaveResponse.json();

    if (
      !flutterwaveResponse.ok ||
      result.status !== "success" ||
      !result.data
    ) {
      console.error("FLUTTERWAVE VERIFICATION ERROR:", result);

      return NextResponse.json(
        { message: "Unable to verify this transaction." },
        { status: 502 }
      );
    }

    const transaction = result.data;

    // 7. CHECK ALL PAYMENT DETAILS
    const isValidPayment =
      transaction.status === "successful" &&
      transaction.tx_ref === payment.txRef &&
      transaction.currency === payment.currency &&
      Number(transaction.id) === Number(transactionId) &&
      Number.isFinite(Number(transaction.amount)) &&
      Number(transaction.amount) >= payment.amount;

    if (!isValidPayment) {
      return NextResponse.json(
        {
          message:
            "Payment verification failed. The transaction details do not match.",
        },
        { status: 400 }
      );
    }

    // 8. UPDATE PAYMENT AND ORDER TOGETHER
    await prisma.$transaction([
      prisma.payment.update({
        where: {
          id: payment.id,
        },
        data: {
          status: "PAID",
          flwTransactionId: String(transaction.id),
          verifiedAt: new Date(),
        },
      }),

      prisma.order.update({
        where: {
          id: payment.orderId,
        },
        data: {
          paymentStatus: "PAID",
          orderStatus: "CONFIRMED",
        },
      }),
    ]);

    // 9. RETURN SUCCESS
    return NextResponse.json(
      {
        message: "Payment verified successfully.",
        paymentStatus: "PAID",
        orderStatus: "CONFIRMED",
        orderNumber: payment.order.orderNumber,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("VERIFY PAYMENT ERROR:", error);

    return NextResponse.json(
      { message: "Something went wrong while verifying payment." },
      { status: 500 }
    );
  }
}
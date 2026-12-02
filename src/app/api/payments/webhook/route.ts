import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(request: Request) {
  console.info("[NriMart Webhook] Request received from Flutterwave.");

  try {
    // 1. Authenticate the webhook request.
    const receivedHash = request.headers.get("verif-hash");
    const secretHash = process.env.FLW_SECRET_HASH;

    if (!receivedHash || !secretHash) {
      console.error("[NriMart Webhook] Missing webhook signature or secret.");

      return NextResponse.json(
        { message: "Unauthorized webhook request." },
        { status: 401 }
      );
    }

    const receivedBuffer = Buffer.from(receivedHash);
    const secretBuffer = Buffer.from(secretHash);

    if (
      receivedBuffer.length !== secretBuffer.length ||
      !timingSafeEqual(receivedBuffer, secretBuffer)
    ) {
      console.error("[NriMart Webhook] Invalid webhook signature.");

      return NextResponse.json(
        { message: "Invalid webhook signature." },
        { status: 401 }
      );
    }

    console.info("[NriMart Webhook] Signature verified.");

    // 2. Read the webhook event.
    const webhook = await request.json();

    console.info("[NriMart Webhook] Event received:", webhook.event);

    if (webhook.event !== "charge.completed") {
      console.info("[NriMart Webhook] Event ignored:", webhook.event);

      return NextResponse.json(
        { message: "Event received and ignored." },
        { status: 200 }
      );
    }

    const transactionId = webhook.data?.id;
    const txRef = webhook.data?.tx_ref;

    console.info("[NriMart Webhook] Transaction details:", {
      transactionId,
      hasTxRef: Boolean(txRef),
    });

    if (!transactionId || !txRef) {
      console.error("[NriMart Webhook] Transaction information is missing.");

      return NextResponse.json(
        { message: "Transaction information is missing." },
        { status: 400 }
      );
    }

    // 3. Find the corresponding NriMart payment.
    const payment = await prisma.payment.findUnique({
      where: {
        txRef: String(txRef),
      },
      include: {
        order: true,
      },
    });

    if (!payment) {
      console.error("[NriMart Webhook] Payment record not found.");

      return NextResponse.json(
        { message: "Payment record not found. Event ignored." },
        { status: 200 }
      );
    }

    console.info("[NriMart Webhook] Payment record found:", {
      paymentId: payment.id,
      paymentStatus: payment.status,
    });

    // 4. Verify the transaction directly with Flutterwave.
    const flutterwaveSecret = process.env.FLUTTER_WAVE_SECRET;

    if (!flutterwaveSecret) {
      console.error("[NriMart Webhook] Flutterwave API secret is missing.");

      return NextResponse.json(
        { message: "Payment verification is not configured." },
        { status: 500 }
      );
    }

    const verificationResponse = await fetch(
      `https://api.flutterwave.com/v3/transactions/${transactionId}/verify`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${flutterwaveSecret}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      }
    );

    const verificationResult = await verificationResponse.json();

    console.info("[NriMart Webhook] Flutterwave verification response:", {
      httpStatus: verificationResponse.status,
      responseStatus: verificationResult.status,
      transactionStatus: verificationResult.data?.status,
    });

    if (!verificationResponse.ok) {
      console.error("[NriMart Webhook] Flutterwave verification failed.");

      return NextResponse.json(
        { message: "Could not verify the transaction." },
        { status: 500 }
      );
    }

    const transaction = verificationResult.data;

    // 5. Confirm that the transaction matches our payment record.
    const isValidPayment =
      verificationResult.status === "success" &&
      transaction?.status === "successful" &&
      String(transaction.tx_ref) === payment.txRef &&
      String(transaction.id) === String(transactionId) &&
      transaction.currency === payment.currency &&
      Number.isFinite(Number(transaction.amount)) &&
      Number(transaction.amount) >= Number(payment.amount);

    if (!isValidPayment) {
      console.error("[NriMart Webhook] Transaction failed validation.");

      return NextResponse.json(
        { message: "Payment verification failed." },
        { status: 400 }
      );
    }

    console.info("[NriMart Webhook] Transaction successfully verified.");

    // 6. Update payment and order together.
    if (
      payment.status !== "PAID" ||
      payment.order.paymentStatus !== "PAID"
    ) {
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

      console.info("[NriMart Webhook] Payment and order updated.");
    } else {
      console.info(
        "[NriMart Webhook] Payment was already confirmed. No duplicate update needed."
      );
    }

    console.info("[NriMart Webhook] Processing completed successfully.");

    return NextResponse.json(
      { message: "Webhook processed successfully." },
      { status: 200 }
    );
  } catch (error) {
    console.error("[NriMart Webhook] Processing error:", error);

    return NextResponse.json(
      { message: "An error occurred while processing the webhook." },
      { status: 500 }
    );
  }
}
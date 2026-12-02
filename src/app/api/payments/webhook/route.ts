import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    // 1. Check that the request came from Flutterwave.
    const receivedHash = request.headers.get("verif-hash");
    const secretHash = process.env.FLW_SECRET_HASH;

    if (!receivedHash || !secretHash) {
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
      return NextResponse.json(
        { message: "Invalid webhook signature." },
        { status: 401 }
      );
    }

    // 2. Read the webhook information.
    const webhook = await request.json();

    // We only need to process completed payment events.
    if (webhook.event !== "charge.completed") {
      return NextResponse.json(
        { message: "Event received and ignored." },
        { status: 200 }
      );
    }

    const transactionId = webhook.data?.id;
    const txRef = webhook.data?.tx_ref;

    if (!transactionId || !txRef) {
      return NextResponse.json(
        { message: "Transaction information is missing." },
        { status: 400 }
      );
    }

    // 3. Find the payment using its unique transaction reference.
    const payment = await prisma.payment.findUnique({
      where: {
        txRef: String(txRef),
      },
      include: {
        order: true,
      },
    });

    if (!payment) {
      return NextResponse.json(
        { message: "Payment record not found. Event ignored." },
        { status: 200 }
      );
    }

    // 4. Verify the transaction directly with Flutterwave.
    // Never rely only on the information in the webhook.
    const flutterwaveSecret = process.env.FLUTTER_WAVE_SECRET;

    if (!flutterwaveSecret) {
      console.error("FLUTTER_WAVE_SECRET is missing.");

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

    if (!verificationResponse.ok) {
      console.error(
        "Flutterwave verification failed:",
        verificationResult
      );

      return NextResponse.json(
        { message: "Could not verify the transaction." },
        { status: 500 }
      );
    }

    const transaction = verificationResult.data;

    // 5. Confirm that the verified transaction matches our payment.
    const isValidPayment =
      verificationResult.status === "success" &&
      transaction?.status === "successful" &&
      String(transaction.tx_ref) === payment.txRef &&
      String(transaction.id) === String(transactionId) &&
      transaction.currency === payment.currency &&
      Number.isFinite(Number(transaction.amount)) &&
      Number(transaction.amount) >= Number(payment.amount);

    if (!isValidPayment) {
      console.error("Flutterwave transaction did not pass verification.");

      return NextResponse.json(
        { message: "Payment verification failed." },
        { status: 400 }
      );
    }

    // 6. Update the payment and order together.
    // This also makes repeated webhook notifications safe.
    if (payment.status !== "PAID" || payment.order.paymentStatus !== "PAID") {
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
    }

    return NextResponse.json(
      { message: "Webhook processed successfully." },
      { status: 200 }
    );
  } catch (error) {
    console.error("Flutterwave webhook error:", error);

    return NextResponse.json(
      { message: "An error occurred while processing the webhook." },
      { status: 500 }
    );
  }
}
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";

// ======================================================
// CREATE CUSTOMER ORDER
// ======================================================

export async function POST(request: Request) {
  try {
    // 1. CHECK LOGIN
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { message: "Please login to place an order." },
        { status: 401 }
      );
    }

    // Only registered customers can place orders
    if (session.user.role !== "USER") {
      return NextResponse.json(
        { message: "Only registered customers can place orders." },
        { status: 403 }
      );
    }

    // 2. GET CUSTOMER DETAILS AND CART ITEMS
    const body = await request.json();

    const {
      customerName,
      phone,
      email,
      address,
      city,
      state,
      deliveryNote,
      items,
    } = body;

    // 3. VALIDATE CUSTOMER DETAILS
    if (
      !customerName ||
      !phone ||
      !address ||
      !city ||
      !state
    ) {
      return NextResponse.json(
        { message: "Please provide all required delivery details." },
        { status: 400 }
      );
    }

    if (
      typeof customerName !== "string" ||
      typeof phone !== "string" ||
      typeof address !== "string" ||
      typeof city !== "string" ||
      typeof state !== "string"
    ) {
      return NextResponse.json(
        { message: "Invalid delivery information." },
        { status: 400 }
      );
    }

    // 4. VALIDATE CART ITEMS
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { message: "Your cart is empty." },
        { status: 400 }
      );
    }

    // Check product and variant IDs
    for (const item of items) {
      if (
        !item.productId ||
        !item.variantId ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1
      ) {
        return NextResponse.json(
          { message: "Invalid cart item." },
          { status: 400 }
        );
      }

      if (
        !/^[a-fA-F0-9]{24}$/.test(item.productId) ||
        !/^[a-fA-F0-9]{24}$/.test(item.variantId)
      ) {
        return NextResponse.json(
          { message: "Invalid product or variant ID." },
          { status: 400 }
        );
      }
    }

    // 5. PREVENT DUPLICATE VARIANTS
    const variantIds = items.map(
      (item: { variantId: string }) => item.variantId
    );

    if (new Set(variantIds).size !== variantIds.length) {
      return NextResponse.json(
        { message: "Duplicate cart items are not allowed." },
        { status: 400 }
      );
    }

    // 6. FETCH VARIANTS FROM DATABASE
    const variants = await prisma.productVariant.findMany({
      where: {
        id: {
          in: variantIds,
        },
      },
      include: {
        product: true,
      },
    });

    // Ensure every requested variant exists
    if (variants.length !== items.length) {
      return NextResponse.json(
        { message: "Some products are no longer available." },
        { status: 400 }
      );
    }

    // 7. VALIDATE PRODUCTS, PRICES AND STOCK
    let subtotal = 0;

    const orderItems = [];

    for (const item of items) {
      const variant = variants.find(
        (v) => v.id === item.variantId
      );

      if (!variant) {
        return NextResponse.json(
          { message: "Product variant not found." },
          { status: 404 }
        );
      }

      // Ensure the variant belongs to the submitted product
      if (variant.productId !== item.productId) {
        return NextResponse.json(
          { message: "Invalid product and variant combination." },
          { status: 400 }
        );
      }

      const product = variant.product;

      // Ensure product is available for customers
      if (
        product.status !== "APPROVED" ||
        !product.isPublished ||
        !product.isAvailable
      ) {
        return NextResponse.json(
          {
            message: `${product.name} is currently unavailable.`,
          },
          { status: 400 }
        );
      }

      // Check stock
      if (variant.stock < item.quantity) {
        return NextResponse.json(
          {
            message: `Insufficient stock for ${product.name} - ${variant.name}.`,
          },
          { status: 400 }
        );
      }

      // Use the actual database price
      const itemSubtotal = variant.price * item.quantity;

      subtotal += itemSubtotal;

      // Save a snapshot of the product information
      orderItems.push({
        productId: product.id,
        variantId: variant.id,
        productName: product.name,
        variantName: variant.name,
        price: variant.price,
        quantity: item.quantity,
        subtotal: itemSubtotal,
      });
    }

    // 8. CALCULATE TOTAL
    // Delivery fee will be calculated separately later
    const deliveryFee = 0;

    const total = subtotal + deliveryFee;

    // 9. GENERATE ORDER NUMBER
    const orderNumber = `NRM-${Date.now()}-${crypto
      .randomUUID()
      .slice(0, 6)
      .toUpperCase()}`;

    // 10. CREATE ORDER IN DATABASE
    const order = await prisma.order.create({
      data: {
        orderNumber,

        // Link order to logged-in customer
        userId: session.user.id,

        // Save customer delivery details
        customerName: customerName.trim(),
        phone: phone.trim(),
        email: email || session.user.email,
        address: address.trim(),
        city: city.trim(),
        state: state.trim(),
        deliveryNote: deliveryNote || null,

        // Save calculated amounts
        subtotal,
        deliveryFee,
        total,

        // Initial order statuses
        paymentStatus: "PENDING",
        orderStatus: "PENDING",
        deliveryStatus: "PENDING",

        // Save order items
        items: {
          create: orderItems,
        },
      },

      include: {
        items: true,
      },
    });

    // 11. RETURN SUCCESS
    return NextResponse.json(
      {
        message: "Order created successfully.",
        order,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("CREATE ORDER ERROR:", error);

    return NextResponse.json(
      { message: "Something went wrong while creating your order." },
      { status: 500 }
    );
  }
}
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";

// GET: Fetch all products for the admin
export async function GET() {
  try {
    // 1. Check who is logged in
    const session = await auth();

    // 2. Make sure the user is logged in
    if (!session?.user) {
      return NextResponse.json(
        { message: "You must be logged in" },
        { status: 401 }
      );
    }

    // 3. Only admins can access this endpoint
    if (session.user.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }

    // 4. Fetch products, their variants and their farmers
    const products = await prisma.product.findMany({
      include: {
        variants: true,
        farmer: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(products);

  } catch (error) {
    console.error("Fetch admin products error:", error);

    return NextResponse.json(
      { message: "Failed to fetch products" },
      { status: 500 }
    );
  }
}

// POST: Create a new product as an admin
export async function POST(request: Request) {
  try {
    // 1. Check who is logged in
    const session = await auth();

    if (!session?.user) {
      return NextResponse.json(
        { message: "You must be logged in" },
        { status: 401 }
      );
    }

    // 2. Only admins can create products
    if (session.user.role !== "ADMIN") {
      return NextResponse.json(
        { message: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }

    // 3. Receive the product information
    const body = await request.json();

    const {
      name,
      category,
      description,
      image,
      farmerId,
      variants,
    } = body;

    // 4. Validate the basic product information
    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof category !== "string" ||
      !category.trim() ||
      typeof description !== "string" ||
      !description.trim() ||
      typeof image !== "string" ||
      !image.trim()
    ) {
      return NextResponse.json(
        {
          message:
            "Name, category, description and image are required",
        },
        { status: 400 }
      );
    }

    // 5. Make sure at least one variant is provided
    if (!Array.isArray(variants) || variants.length === 0) {
      return NextResponse.json(
        { message: "At least one product variant is required" },
        { status: 400 }
      );
    }

    // 6. Validate every variant
    const invalidVariant = variants.some((variant) => {
      return (
        typeof variant.name !== "string" ||
        !variant.name.trim() ||
        typeof variant.price !== "number" ||
        !Number.isFinite(variant.price) ||
        variant.price <= 0 ||
        !Number.isInteger(variant.stock) ||
        variant.stock < 0
      );
    });

    if (invalidVariant) {
      return NextResponse.json(
        {
          message:
            "Each variant must have a name, a valid price and a valid stock quantity",
        },
        { status: 400 }
      );
    }

    // 7. Validate the farmer ID if one was provided
    if (
      farmerId !== undefined &&
      farmerId !== null &&
      (
        typeof farmerId !== "string" ||
        !/^[a-f\d]{24}$/i.test(farmerId)
      )
    ) {
      return NextResponse.json(
        { message: "Invalid farmer ID" },
        { status: 400 }
      );
    }

    // 8. Confirm that the farmer exists
    if (farmerId) {
      const farmer = await prisma.farmer.findUnique({
        where: { id: farmerId },
      });

      if (!farmer) {
        return NextResponse.json(
          { message: "Farmer not found" },
          { status: 404 }
        );
      }
    }

    // 9. Create the product and its variants
    const product = await prisma.product.create({
      data: {
        name: name.trim(),
        category: category.trim(),
        description: description.trim(),
        image: image.trim(),

        status: "APPROVED",
        reviewedAt: new Date(),
        isPublished: false,

        ...(farmerId && {
          farmer: {
            connect: { id: farmerId },
          },
        }),

        variants: {
          create: variants.map((variant) => ({
            name: variant.name.trim(),
            price: variant.price,
            stock: variant.stock,
          })),
        },
      },
      include: {
        variants: true,
        farmer: true,
      },
    });

    return NextResponse.json(
      {
        message: "Product created successfully",
        product,
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Create admin product error:", error);

    return NextResponse.json(
      { message: "Failed to create product" },
      { status: 500 }
    );
  }
}
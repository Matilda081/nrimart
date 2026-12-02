import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";

type Context = {
  params: Promise<{ id: string }>;
};

// CHECK ADMIN ACCESS
async function checkAdmin() {
  const session = await auth();

  if (!session?.user) {
    return {
      authorized: false,
      status: 401,
      message: "You must be logged in",
    };
  }

  if (session.user.role !== "ADMIN") {
    return {
      authorized: false,
      status: 403,
      message: "Admin access required",
    };
  }

  return {
    authorized: true,
    status: 200,
    message: "Authorized",
  };
}

// GET ONE PRODUCT
export async function GET(
  request: Request,
  { params }: Context
) {
  try {
    const access = await checkAdmin();

    if (!access.authorized) {
      return NextResponse.json(
        { message: access.message },
        { status: access.status }
      );
    }

    const { id } = await params;

    if (!/^[a-f\d]{24}$/i.test(id)) {
      return NextResponse.json(
        { message: "Invalid product ID" },
        { status: 400 }
      );
    }

    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        variants: true,
        farmer: true,
      },
    });

    if (!product) {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(product);
  } catch (error) {
    console.error("Get product error:", error);

    return NextResponse.json(
      { message: "Failed to fetch product" },
      { status: 500 }
    );
  }
}

// UPDATE PRODUCT
export async function PUT(
  request: Request,
  { params }: Context
) {
  try {
    const access = await checkAdmin();

    if (!access.authorized) {
      return NextResponse.json(
        { message: access.message },
        { status: access.status }
      );
    }

    const { id } = await params;

    if (!/^[a-f\d]{24}$/i.test(id)) {
      return NextResponse.json(
        { message: "Invalid product ID" },
        { status: 400 }
      );
    }

    const body = await request.json();

    const {
      name,
      description,
      image,
      category,
      variants,
      farmerId,
    } = body;

    // VALIDATE PRODUCT DETAILS
    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof description !== "string" ||
      !description.trim() ||
      typeof image !== "string" ||
      !image.trim() ||
      typeof category !== "string" ||
      !category.trim()
    ) {
      return NextResponse.json(
        { message: "Invalid product information" },
        { status: 400 }
      );
    }

    // VALIDATE VARIANTS
    if (!Array.isArray(variants) || variants.length === 0) {
      return NextResponse.json(
        { message: "At least one product variant is required" },
        { status: 400 }
      );
    }

    for (const variant of variants) {
      if (
        typeof variant.name !== "string" ||
        !variant.name.trim() ||
        typeof variant.price !== "number" ||
        !Number.isFinite(variant.price) ||
        variant.price <= 0 ||
        !Number.isInteger(variant.stock) ||
        variant.stock < 0
      ) {
        return NextResponse.json(
          { message: "Invalid product variant information" },
          { status: 400 }
        );
      }
    }

    // VALIDATE OPTIONAL FARMER ID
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

    // CONFIRM PRODUCT EXISTS
    const existingProduct = await prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 }
      );
    }

    // CONFIRM FARMER EXISTS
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

    // UPDATE PRODUCT AND ITS VARIANTS
    const product = await prisma.product.update({
      where: { id },
      data: {
        name: name.trim(),
        description: description.trim(),
        image: image.trim(),
        category: category.trim(),

        ...(farmerId !== undefined && {
          farmer:
            farmerId === null
              ? { disconnect: true }
              : { connect: { id: farmerId } },
        }),

        variants: {
          deleteMany: {},
          create: variants.map(
            (variant: {
              name: string;
              price: number;
              stock: number;
            }) => ({
              name: variant.name.trim(),
              price: variant.price,
              stock: variant.stock,
            })
          ),
        },
      },
      include: {
        variants: true,
        farmer: true,
      },
    });

    return NextResponse.json({
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    console.error("Update product error:", error);

    return NextResponse.json(
      { message: "Failed to update product" },
      { status: 500 }
    );
  }
}

// DELETE PRODUCT
export async function DELETE(
  request: Request,
  { params }: Context
) {
  try {
    const access = await checkAdmin();

    if (!access.authorized) {
      return NextResponse.json(
        { message: access.message },
        { status: access.status }
      );
    }

    const { id } = await params;

    if (!/^[a-f\d]{24}$/i.test(id)) {
      return NextResponse.json(
        { message: "Invalid product ID" },
        { status: 400 }
      );
    }

    const existingProduct = await prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 }
      );
    }

    // DELETE VARIANTS AND PRODUCT TOGETHER
    await prisma.$transaction([
      prisma.productVariant.deleteMany({
        where: { productId: id },
      }),

      prisma.product.delete({
        where: { id },
      }),
    ]);

    return NextResponse.json({
      message: "Product and its variants deleted successfully",
    });
  } catch (error) {
    console.error("Delete product error:", error);

    return NextResponse.json(
      { message: "Failed to delete product" },
      { status: 500 }
    );
  }
}

// PUBLISH OR UNPUBLISH PRODUCT
export async function PATCH(
  request: Request,
  { params }: Context
) {
  try {
    const access = await checkAdmin();

    if (!access.authorized) {
      return NextResponse.json(
        { message: access.message },
        { status: access.status }
      );
    }

    const { id } = await params;

    if (!/^[a-f\d]{24}$/i.test(id)) {
      return NextResponse.json(
        { message: "Invalid product ID" },
        { status: 400 }
      );
    }

    const body = await request.json();

    if (typeof body.isPublished !== "boolean") {
      return NextResponse.json(
        { message: "isPublished must be true or false" },
        { status: 400 }
      );
    }

    const existingProduct = await prisma.product.findUnique({
      where: { id },
    });

    if (!existingProduct) {
      return NextResponse.json(
        { message: "Product not found" },
        { status: 404 }
      );
    }

    // ONLY APPROVED PRODUCTS CAN BE PUBLISHED
    if (
      body.isPublished === true &&
      existingProduct.status !== "APPROVED"
    ) {
      return NextResponse.json(
        { message: "Only approved products can be published" },
        { status: 400 }
      );
    }

    const product = await prisma.product.update({
      where: { id },
      data: {
        isPublished: body.isPublished,
        publishedAt: body.isPublished
          ? existingProduct.publishedAt ?? new Date()
          : null,
      },
    });

    return NextResponse.json({
      message: body.isPublished
        ? "Product published successfully"
        : "Product unpublished successfully",
      product,
    });
  } catch (error) {
    console.error("Publish product error:", error);

    return NextResponse.json(
      { message: "Failed to update publishing status" },
      { status: 500 }
    );
  }
}
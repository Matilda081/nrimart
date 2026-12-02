import prisma from "@/lib/prisma";

// GET ALL PUBLISHED PRODUCTS FOR THE STOREFRONT
export async function GET() {
  try {
    const products = await prisma.product.findMany({
      where: {
        status: "APPROVED",
        isPublished: true,
      },
      include: {
        variants: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return Response.json(products);
  } catch (error) {
    console.error("Fetch products error:", error);

    return Response.json(
      { message: "Failed to fetch products" },
      { status: 500 }
    );
  }
}

// PRODUCT CREATION IS HANDLED BY THE ADMIN API
export async function POST() {
  return Response.json(
    {
      message: "Product creation is not available through this endpoint.",
    },
    { status: 405 }
  );
}
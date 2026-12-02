import prisma from "@/lib/prisma";

type Context = {
  params: Promise<{ id: string }>;
};

// GET ONE PUBLISHED PRODUCT FOR THE STOREFRONT
export async function GET(
  request: Request,
  { params }: Context
) {
  try {
    const { id } = await params;

    // Validate the product ID
    if (!/^[a-f\d]{24}$/i.test(id)) {
      return Response.json(
        { message: "Invalid product ID" },
        { status: 400 }
      );
    }

    // Fetch the product
    const product = await prisma.product.findFirst({
      where: {
        id,
        status: "APPROVED",
        isPublished: true,
      },
      include: {
        variants: true,
      },
    });

    // Check whether the product exists and is published
    if (!product) {
      return Response.json(
        { message: "Product not found" },
        { status: 404 }
      );
    }

    return Response.json(product);
  } catch (error) {
    console.error("Fetch product error:", error);

    return Response.json(
      { message: "Failed to fetch product" },
      { status: 500 }
    );
  }
}
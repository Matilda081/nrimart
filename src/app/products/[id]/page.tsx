import { notFound } from "next/navigation";
import Link from "next/link";
import prisma from "@/lib/prisma";

type ProductDetailsPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ProductDetailsPage({
  params,
}: ProductDetailsPageProps) {
  const { id } = await params;

  // Find the product and load its available size/quantity options.
  const product = await prisma.product.findUnique({
    where: {
      id,
    },
    include: {
      variants: {
        orderBy: {
          price: "asc",
        },
      },
    },
  });

  // Only show products approved and published by the admin.
  if (
    !product ||
    product.status !== "APPROVED" ||
    !product.isPublished ||
    !product.isAvailable
  ) {
    notFound();
  }

  const availableVariants = product.variants.filter(
    (variant) => variant.stock > 0
  );

  const formatPrice = (price: number) =>
    new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      maximumFractionDigits: 0,
    }).format(price);

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/"
          className="mb-8 inline-block text-sm font-medium text-green-700 hover:text-green-900"
        >
          ← Back to NriMart
        </Link>

        <div className="grid gap-10 rounded-2xl bg-white p-5 shadow-sm md:grid-cols-2 md:p-8">
          <div className="flex min-h-[300px] items-center justify-center overflow-hidden rounded-xl bg-gray-100">
            <img
              src={product.image}
              alt={product.name}
              className="h-full max-h-[500px] w-full object-cover"
            />
          </div>

          <div className="flex flex-col">
            {product.category && (
              <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-green-700">
                {product.category}
              </p>
            )}

            <h1 className="text-3xl font-bold text-gray-900">
              {product.name}
            </h1>

            <p className="mt-5 leading-7 text-gray-600">
              {product.description}
            </p>

            <div className="mt-8">
              <h2 className="mb-4 text-lg font-bold text-gray-900">
                Available Options
              </h2>

              {availableVariants.length > 0 ? (
                <div className="space-y-3">
                  {availableVariants.map((variant) => (
                    <div
                      key={variant.id}
                      className="flex items-center justify-between rounded-xl border border-gray-200 p-4"
                    >
                      <div>
                        <p className="font-semibold text-gray-900">
                          {variant.name}
                        </p>
                        <p className="mt-1 text-sm text-gray-500">
                          {variant.stock} in stock
                        </p>
                      </div>

                      <p className="font-bold text-green-700">
                        {formatPrice(variant.price)}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
                  This product is currently out of stock.
                </p>
              )}
            </div>

            <div className="mt-8 rounded-xl bg-green-50 p-4">
              <p className="font-semibold text-green-800">
                Farm-fresh products, delivered to your doorstep.
              </p>
              <p className="mt-1 text-sm text-green-700">
                NriMart makes it easy to shop for quality Nigerian agricultural
                produce.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
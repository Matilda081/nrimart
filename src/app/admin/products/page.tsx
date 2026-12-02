"use client";

import { useEffect, useState } from "react";
import {
  FiPlus,
  FiEdit2,
  FiTrash2,
  FiPackage,
  FiRefreshCw,
  FiX,
  FiSave,
  FiSearch,
  FiGlobe,
} from "react-icons/fi";
import { toast } from "sonner";

// ==============================
// TYPES
// ==============================

type ProductStatus = "PENDING" | "APPROVED" | "REJECTED";

type ProductVariant = {
  id?: string;
  name: string;
  price: number;
  stock: number;
};

type Farmer = {
  id: string;
  name: string;
  farmName?: string | null;
};

type Product = {
  id: string;
  name: string;
  category: string;
  description: string;
  image: string;
  variants: ProductVariant[];
  farmer?: Farmer | null;
  status: ProductStatus;
  isPublished: boolean;
  isAvailable: boolean;
  createdAt?: string;
  updatedAt?: string;
};

type VariantForm = {
  name: string;
  price: string;
  stock: string;
};

type ProductForm = {
  name: string;
  category: string;
  description: string;
  image: string;
  variants: VariantForm[];
};

// ==============================
// INITIAL FORM VALUES
// ==============================

const productCategories = [
  "Tomatoes",
  "Peppers",
  "Tubers",
  "Vegetables",
  "Fruits",
  "Onions",
  "Grains & Beans",
  "Other",
];

const emptyForm: ProductForm = {
  name: "",
  category: "",
  description: "",
  image: "",
  variants: [
    {
      name: "",
      price: "",
      stock: "",
    },
  ],
};

// ==============================
// HELPER FUNCTIONS
// ==============================

function formatPrice(price: number) {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: 2,
  }).format(price);
}

function getStatusLabel(status: ProductStatus) {
  switch (status) {
    case "APPROVED":
      return "Approved";

    case "PENDING":
      return "Pending Review";

    case "REJECTED":
      return "Rejected";

    default:
      return status;
  }
}

// ==============================
// MAIN PAGE
// ==============================

export default function AdminProductsPage() {
  // Products from the database
  const [products, setProducts] = useState<Product[]>([]);

  // Loading state
  const [loading, setLoading] = useState(true);

  // Saving state
  const [saving, setSaving] = useState(false);

  // Deleting state
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Publishing state
  const [publishingId, setPublishingId] = useState<string | null>(null);

  // Search
  const [search, setSearch] = useState("");

  // Filter
  const [filter, setFilter] = useState("ALL");

  // Form visibility
  const [showForm, setShowForm] = useState(false);

  // Editing product
  const [editingProduct, setEditingProduct] =
    useState<Product | null>(null);

  // Form data
  const [form, setForm] = useState<ProductForm>(emptyForm);

  // ==============================
  // FETCH PRODUCTS
  // ==============================

  async function fetchProducts() {
    try {
      setLoading(true);

      const response = await fetch("/api/admin/products", {
        method: "GET",
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Failed to fetch products");
      }

      const data = await response.json();

      // Supports either an array or an object containing products
      const productList = Array.isArray(data)
        ? data
        : Array.isArray(data.products)
        ? data.products
        : [];

      setProducts(productList);
    } catch (error) {
      console.error("FETCH PRODUCTS ERROR:", error);

      toast.error("Unable to load products");
    } finally {
      setLoading(false);
    }
  }

  // Fetch products when page loads
  useEffect(() => {
    fetchProducts();
  }, []);

  // ==============================
  // OPEN ADD PRODUCT FORM
  // ==============================

  function openAddForm() {
    setEditingProduct(null);

    setForm({
      name: "",
      category: "",
      description: "",
      image: "",
      variants: [
        {
          name: "",
          price: "",
          stock: "",
        },
      ],
    });

    setShowForm(true);
  }

  // ==============================
  // OPEN EDIT PRODUCT FORM
  // ==============================

  function openEditForm(product: Product) {
    setEditingProduct(product);

    setForm({
      name: product.name,
      category: product.category || "",
      description: product.description,
      image: product.image,
      variants:
        product.variants?.length > 0
          ? product.variants.map((variant) => ({
              name: variant.name,
              price: String(variant.price),
              stock: String(variant.stock),
            }))
          : [
              {
                name: "",
                price: "",
                stock: "",
              },
            ],
    });

    setShowForm(true);
  }

  // ==============================
  // CLOSE FORM
  // ==============================

  function closeForm() {
    if (saving) return;

    setShowForm(false);
    setEditingProduct(null);
    setForm(emptyForm);
  }

  // ==============================
  // UPDATE FORM FIELDS
  // ==============================

  function updateFormField(
    field: keyof ProductForm,
    value: string
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  // ==============================
  // UPDATE VARIANT
  // ==============================

  function updateVariant(
    index: number,
    field: keyof VariantForm,
    value: string
  ) {
    setForm((previous) => {
      const updatedVariants = [...previous.variants];

      updatedVariants[index] = {
        ...updatedVariants[index],
        [field]: value,
      };

      return {
        ...previous,
        variants: updatedVariants,
      };
    });
  }

  // ==============================
  // ADD VARIANT
  // ==============================

  function addVariant() {
    setForm((previous) => ({
      ...previous,
      variants: [
        ...previous.variants,
        {
          name: "",
          price: "",
          stock: "",
        },
      ],
    }));
  }

  // ==============================
  // REMOVE VARIANT
  // ==============================

  function removeVariant(index: number) {
    if (form.variants.length === 1) {
      toast.error("A product must have at least one variant");
      return;
    }

    setForm((previous) => ({
      ...previous,
      variants: previous.variants.filter(
        (_, variantIndex) => variantIndex !== index
      ),
    }));
  }

  // ==============================
  // SAVE PRODUCT
  // ==============================

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    // Validate product name
    if (!form.name.trim()) {
      toast.error("Please enter the product name");
      return;
    }

    if (!form.category) {
       toast.error("Please select a product category");
       return;
    }

    // Validate description
    if (!form.description.trim()) {
      toast.error("Please enter the product description");
      return;
    }

    // Validate image
    if (!form.image.trim()) {
      toast.error("Please enter the product image URL");
      return;
    }

    // Validate variants
    if (form.variants.length === 0) {
      toast.error("A product must have at least one variant");
      return;
    }

    for (const variant of form.variants) {
      if (!variant.name.trim()) {
        toast.error("Please enter a name for every variant");
        return;
      }

      const price = Number(variant.price);
      const stock = Number(variant.stock);

      if (!variant.price || !Number.isFinite(price) || price <= 0) {
        toast.error("Variant price must be greater than zero");
        return;
      }

      if (
        variant.stock === "" ||
        !Number.isInteger(stock) ||
        stock < 0
      ) {
        toast.error("Stock must be a whole number of zero or more");
        return;
      }
    }

    // Convert variant form values to numbers
    const preparedVariants = form.variants.map((variant) => ({
      name: variant.name.trim(),
      price: Number(variant.price),
      stock: Number(variant.stock),
    }));

    const productData = {
      name: form.name.trim(),
      category: form.category,
      description: form.description.trim(),
      image: form.image.trim(),
      variants: preparedVariants,
    };

    try {
      setSaving(true);

      // Determine whether we are creating or editing
      const isEditing = Boolean(editingProduct);

      const url = isEditing
        ? `/api/admin/products/${editingProduct!.id}`
        : "/api/admin/products";

      const method = isEditing ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(productData),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to save product"
        );
      }

      toast.success(
        isEditing
          ? "Product updated successfully"
          : "Product created successfully"
      );

      // Close the form
      setShowForm(false);
      setEditingProduct(null);
      setForm(emptyForm);

      // Refresh products from the database
      await fetchProducts();
    } catch (error) {
      console.error("SAVE PRODUCT ERROR:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  }

  // ==============================
  // DELETE PRODUCT
  // ==============================

  async function handleDelete(product: Product) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setDeletingId(product.id);

      const response = await fetch(
        `/api/admin/products/${product.id}`,
        {
          method: "DELETE",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to delete product"
        );
      }

      toast.success("Product deleted successfully");

      await fetchProducts();
    } catch (error) {
      console.error("DELETE PRODUCT ERROR:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to delete product"
      );
    } finally {
      setDeletingId(null);
    }
  }

  // ==============================
  // PUBLISH / UNPUBLISH PRODUCT
  // ==============================

  async function handlePublish(product: Product) {
    const newPublishedState = !product.isPublished;

    // Only approved products can be published
    if (
      newPublishedState &&
      product.status !== "APPROVED"
    ) {
      toast.error(
        "Only approved products can be published"
      );

      return;
    }

    try {
      setPublishingId(product.id);

      const response = await fetch(
        `/api/admin/products/${product.id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            isPublished: newPublishedState,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Failed to update publication status"
        );
      }

      toast.success(
        newPublishedState
          ? "Product published successfully"
          : "Product unpublished successfully"
      );

      await fetchProducts();
    } catch (error) {
      console.error("PUBLISH PRODUCT ERROR:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to update product"
      );
    } finally {
      setPublishingId(null);
    }
  }

  // ==============================
  // SEARCH AND FILTER
  // ==============================

  const filteredProducts = products.filter((product) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      product.name.toLowerCase().includes(searchText) ||
      product.description.toLowerCase().includes(searchText) ||
      product.farmer?.name?.toLowerCase().includes(searchText) ||
      product.variants?.some((variant) =>
        variant.name.toLowerCase().includes(searchText)
      );

    let matchesFilter = true;

    switch (filter) {
      case "PUBLISHED":
        matchesFilter = product.isPublished;
        break;

      case "UNPUBLISHED":
        matchesFilter = !product.isPublished;
        break;

      case "PENDING":
        matchesFilter = product.status === "PENDING";
        break;

      case "REJECTED":
        matchesFilter = product.status === "REJECTED";
        break;

      case "APPROVED":
        matchesFilter = product.status === "APPROVED";
        break;

      default:
        matchesFilter = true;
    }

    return matchesSearch && matchesFilter;
  });

  // ==============================
  // STATISTICS
  // ==============================

  const totalProducts = products.length;

  const publishedProducts = products.filter(
    (product) => product.isPublished
  ).length;

  const unpublishedProducts = products.filter(
    (product) => !product.isPublished
  ).length;

  const pendingProducts = products.filter(
    (product) => product.status === "PENDING"
  ).length;

  const rejectedProducts = products.filter(
    (product) => product.status === "REJECTED"
  ).length;

  // ==============================
  // PAGE UI
  // ==============================

  return (
    <div className="min-h-screen bg-[#F7F8F4] p-4 sm:p-6 lg:p-8">

      {/* PAGE HEADER */}

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <h1 className="text-2xl font-bold text-[#164B35] sm:text-3xl">
            Products
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage your products, prices, stock and publication.
          </p>
        </div>

        <div className="flex gap-2">

          {/* REFRESH BUTTON */}

          <button
            type="button"
            onClick={fetchProducts}
            disabled={loading}
            className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
          >
            <FiRefreshCw
              className={loading ? "animate-spin" : ""}
            />

            Refresh
          </button>

          {/* ADD PRODUCT BUTTON */}

          <button
            type="button"
            onClick={openAddForm}
            className="flex items-center gap-2 rounded-xl bg-[#176B45] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#125536]"
          >
            <FiPlus size={18} />

            Add Product
          </button>

        </div>
      </div>

      {/* STATISTICS */}

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">

        {/* TOTAL */}

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Total Products
            </p>

            <FiPackage className="text-[#176B45]" size={22} />
          </div>

          <h2 className="mt-3 text-3xl font-bold text-gray-800">
            {totalProducts}
          </h2>
        </div>

        {/* PUBLISHED */}

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">
            Published
          </p>

          <h2 className="mt-3 text-3xl font-bold text-green-600">
            {publishedProducts}
          </h2>
        </div>

        {/* UNPUBLISHED */}

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">
            Unpublished
          </p>

          <h2 className="mt-3 text-3xl font-bold text-gray-700">
            {unpublishedProducts}
          </h2>
        </div>

        {/* PENDING */}

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">
            Pending Review
          </p>

          <h2 className="mt-3 text-3xl font-bold text-amber-500">
            {pendingProducts}
          </h2>
        </div>

        {/* REJECTED */}

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">
            Rejected
          </p>

          <h2 className="mt-3 text-3xl font-bold text-red-500">
            {rejectedProducts}
          </h2>
        </div>

      </div>

      {/* SEARCH AND FILTER */}

      <div className="mb-6 flex flex-col gap-3 sm:flex-row">

        {/* SEARCH */}

        <div className="relative flex-1">

          <FiSearch
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            size={18}
          />

          <input
            type="text"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search products..."
            className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-4 text-sm font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-none focus:border-[#176B45] focus:ring-2 focus:ring-[#176B45]/10"
          />

        </div>

        {/* FILTER */}

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#176B45]"
        >
          <option value="ALL">All Products</option>
          <option value="PUBLISHED">Published</option>
          <option value="UNPUBLISHED">Unpublished</option>
          <option value="APPROVED">Approved</option>
          <option value="PENDING">Pending Review</option>
          <option value="REJECTED">Rejected</option>
        </select>

      </div>

      {/* PRODUCTS */}

      {loading ? (
        <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center">
          <FiRefreshCw
            className="mx-auto animate-spin text-[#176B45]"
            size={30}
          />

          <p className="mt-4 text-gray-500">
            Loading products...
          </p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center">

          <FiPackage
            className="mx-auto text-gray-300"
            size={48}
          />

          <h3 className="mt-4 text-lg font-semibold text-gray-700">
            No products found
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            {search || filter !== "ALL"
              ? "Try changing your search or filter."
              : "Start by adding your first product."}
          </p>

          {!search && filter === "ALL" && (
            <button
              type="button"
              onClick={openAddForm}
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#176B45] px-5 py-3 text-sm font-semibold text-white hover:bg-[#125536]"
            >
              <FiPlus />

              Add Your First Product
            </button>
          )}

        </div>
      ) : (

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">

          {filteredProducts.map((product) => {

            const totalStock =
              product.variants?.reduce(
                (total, variant) => total + variant.stock,
                0
              ) ?? 0;

            const prices =
              product.variants?.map((variant) => variant.price) ?? [];

            const lowestPrice =
              prices.length > 0 ? Math.min(...prices) : 0;

            const highestPrice =
              prices.length > 0 ? Math.max(...prices) : 0;

            const priceDisplay =
              lowestPrice === highestPrice
                ? formatPrice(lowestPrice)
                : `${formatPrice(lowestPrice)} - ${formatPrice(highestPrice)}`;

            return (
              <div
                key={product.id}
                className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition hover:shadow-md"
              >

                {/* PRODUCT IMAGE */}

                <div className="relative h-52 bg-gray-100">

                  {product.image ? (
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <FiPackage
                        size={50}
                        className="text-gray-300"
                      />
                    </div>
                  )}

                  {/* PUBLICATION BADGE */}

                  <div className="absolute left-3 top-3">

                    {product.isPublished ? (
                      <span className="rounded-full bg-green-600 px-3 py-1.5 text-xs font-semibold text-white shadow">
                        Published
                      </span>
                    ) : (
                      <span className="rounded-full bg-gray-700 px-3 py-1.5 text-xs font-semibold text-white shadow">
                        Unpublished
                      </span>
                    )}

                  </div>

                  {/* APPROVAL STATUS */}

                  <div className="absolute right-3 top-3">

                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold shadow ${
                        product.status === "APPROVED"
                          ? "bg-emerald-100 text-emerald-800"
                          : product.status === "PENDING"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {getStatusLabel(product.status)}
                    </span>

                  </div>

                </div>

                {/* PRODUCT DETAILS */}

                <div className="p-5">

                  <h3 className="text-lg font-bold text-gray-800">
                    {product.name}
                  </h3>

                  {product.category && (
                    <span className="mt-2 inline-flex rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-[#176B45]">
                      {product.category}
                    </span>
                  )}

                  <p className="mt-2 line-clamp-2 text-sm text-gray-500">
                    {product.description}
                  </p>

                  {/* PRICE */}

                  <div className="mt-4">

                    <p className="text-xs font-medium text-gray-400">
                      PRICE
                    </p>

                    <p className="mt-1 text-lg font-bold text-[#176B45]">
                      {priceDisplay}
                    </p>

                  </div>

                  {/* VARIANTS */}

                  <div className="mt-4 rounded-xl bg-[#F7F8F4] p-3">

                    <p className="mb-2 text-xs font-semibold uppercase text-gray-500">
                      Variants
                    </p>

                    <div className="space-y-2">

                      {product.variants?.map((variant, index) => (
                        <div
                          key={variant.id ?? index}
                          className="flex items-center justify-between gap-2 text-sm"
                        >

                          <span className="font-medium text-gray-700">
                            {variant.name}
                          </span>

                          <span className="text-gray-600">
                            {formatPrice(variant.price)}
                          </span>

                          <span
                            className={`text-xs ${
                              variant.stock > 0
                                ? "text-green-600"
                                : "text-red-500"
                            }`}
                          >
                            {variant.stock} in stock
                          </span>

                        </div>
                      ))}

                    </div>

                  </div>

                  {/* TOTAL STOCK */}

                  <div className="mt-3 flex items-center justify-between text-sm">

                    <span className="text-gray-500">
                      Total Stock
                    </span>

                    <span className="font-semibold text-gray-700">
                      {totalStock}
                    </span>

                  </div>

                  {/* FARMER */}

                  <div className="mt-3 border-t border-gray-100 pt-3">

                    <p className="text-xs text-gray-400">
                      FARMER
                    </p>

                    <p className="mt-1 text-sm font-medium text-gray-700">
                      {product.farmer?.name ?? "No farmer assigned"}
                    </p>

                  </div>

                  {/* ACTION BUTTONS */}

                  <div className="mt-5 grid grid-cols-2 gap-2">

                    {/* EDIT */}

                    <button
                      type="button"
                      onClick={() => openEditForm(product)}
                      className="flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                    >
                      <FiEdit2 size={16} />

                      Edit
                    </button>

                    {/* PUBLISH / UNPUBLISH */}

                    <button
                      type="button"
                      onClick={() => handlePublish(product)}
                      disabled={
                        publishingId === product.id ||
                        (!product.isPublished &&
                          product.status !== "APPROVED")
                      }
                      className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${
                        product.isPublished
                          ? "border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                          : "border border-green-200 bg-green-50 text-green-700 hover:bg-green-100"
                      }`}
                    >
                      <FiGlobe size={16} />

                      {publishingId === product.id
                        ? "Updating..."
                        : product.isPublished
                        ? "Unpublish"
                        : "Publish"}
                    </button>

                    {/* DELETE */}

                    <button
                      type="button"
                      onClick={() => handleDelete(product)}
                      disabled={deletingId === product.id}
                      className="col-span-2 flex items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-100 disabled:opacity-50"
                    >
                      <FiTrash2 size={16} />

                      {deletingId === product.id
                        ? "Deleting..."
                        : "Delete Product"}
                    </button>

                  </div>

                </div>

              </div>
            );
          })}

        </div>
      )}

      {/* ============================== */}
      {/* ADD / EDIT PRODUCT FORM MODAL */}
      {/* ============================== */}

      {showForm && (

        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-6">

          <div className="flex max-h-[95vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">

            {/* MODAL HEADER */}

            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-6">

              <div>

                <h2 className="text-xl font-bold text-[#164B35]">
                  {editingProduct
                    ? "Edit Product"
                    : "Add New Product"}
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Enter product information and variants.
                </p>

              </div>

              {/* CLOSE */}

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                className="rounded-lg p-2 text-gray-500 transition hover:bg-gray-100 hover:text-gray-800 disabled:opacity-50"
              >
                <FiX size={22} />
              </button>

            </div>

            {/* FORM CONTENT */}

            <form
              onSubmit={handleSubmit}
              className="flex min-h-0 flex-1 flex-col"
            >

              <div className="flex-1 overflow-y-auto p-5 sm:p-6">

                {/* PRODUCT NAME */}

                <div className="mb-5">

                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Product Name *
                  </label>

                  <input
                    type="text"
                    value={form.name}
                    onChange={(event) =>
                      updateFormField("name", event.target.value)
                    }
                    placeholder="e.g. Fresh Sweet Potatoes"
                    required
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-none focus:border-[#176B45] focus:ring-2 focus:ring-[#176B45]/10"
                  />

                </div>

                 {/* PRODUCT CATEGORY */}

                 <div className="mb-5">
                   <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Product Category *
                  </label>

                  <select
                    value={form.category}
                    onChange={(event) =>
                      updateFormField("category", event.target.value)
                    }
                    required
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-900 outline-none transition focus:border-[#176B45] focus:ring-2 focus:ring-[#176B45]/10"
                  >
                    <option value="">Select a category</option>

                    {productCategories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                  </div>

                {/* DESCRIPTION */}

                <div className="mb-5">

                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Description *
                  </label>

                  <textarea
                    value={form.description}
                    onChange={(event) =>
                      updateFormField(
                        "description",
                        event.target.value
                      )
                    }
                    placeholder="Describe the product..."
                    rows={4}
                    required
                    className="w-full resize-none rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-none focus:border-[#176B45] focus:ring-2 focus:ring-[#176B45]/10"
                  />

                </div>

                {/* IMAGE URL */}

                <div className="mb-5">

                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Product Image URL *
                  </label>

                  <input
                    type="url"
                    value={form.image}
                    onChange={(event) =>
                      updateFormField("image", event.target.value)
                    }
                    placeholder="https://example.com/product-image.jpg"
                    required
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-none focus:border-[#176B45] focus:ring-2 focus:ring-[#176B45]/10"
                  />

                  {/* IMAGE PREVIEW */}

                  {form.image && (
                    <div className="mt-3 overflow-hidden rounded-xl border border-gray-100">

                      <img
                        src={form.image}
                        alt="Product preview"
                        className="h-40 w-full object-cover"
                      />

                    </div>
                  )}

                </div>

                {/* VARIANTS */}

                <div className="mb-5">

                  <div className="mb-3 flex items-center justify-between">

                    <h3 className="text-sm font-bold text-gray-800">
                      Product Variants *
                    </h3>

                    <button
                      type="button"
                      onClick={addVariant}
                      className="flex items-center gap-1.5 rounded-lg bg-green-50 px-3 py-2 text-sm font-semibold text-[#176B45] transition hover:bg-green-100"
                    >
                      <FiPlus size={16} />

                      Add Variant
                    </button>

                  </div>

                  <p className="mb-4 text-xs text-gray-500">
                    Add different sizes or quantities with their
                    prices and stock.
                  </p>

                  {/* VARIANT LIST */}

                  <div className="space-y-4">

                    {form.variants.map((variant, index) => (

                      <div
                        key={index}
                        className="rounded-xl border border-gray-200 bg-gray-50 p-4"
                      >

                        <div className="mb-3 flex items-center justify-between">

                          <h4 className="text-sm font-semibold text-gray-700">
                            Variant {index + 1}
                          </h4>

                          {form.variants.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeVariant(index)}
                              className="flex items-center gap-1 rounded-lg p-2 text-red-500 transition hover:bg-red-50"
                            >
                              <FiTrash2 size={15} />

                              <span className="text-xs">
                                Remove
                              </span>
                            </button>
                          )}

                        </div>

                        {/* VARIANT NAME */}

                        <div className="mb-3">

                          <label className="mb-1.5 block text-xs font-medium text-gray-600">
                            Variant Name *
                          </label>

                          <input
                            type="text"
                            value={variant.name}
                            onChange={(event) =>
                              updateVariant(
                                index,
                                "name",
                                event.target.value
                              )
                            }
                            placeholder="e.g. 1kg, 5kg, Basket"
                            required
                            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-none focus:border-[#176B45]"
                          />

                        </div>

                        {/* PRICE AND STOCK */}

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                          {/* PRICE */}

                          <div>

                            <label className="mb-1.5 block text-xs font-medium text-gray-600">
                              Price (₦) *
                            </label>

                            <input
                              type="number"
                              value={variant.price}
                              onChange={(event) =>
                                updateVariant(
                                  index,
                                  "price",
                                  event.target.value
                                )
                              }
                              placeholder="1500"
                              min="0.01"
                              step="0.01"
                              required
                              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-none focus:border-[#176B45]"
                            />

                          </div>

                          {/* STOCK */}

                          <div>

                            <label className="mb-1.5 block text-xs font-medium text-gray-600">
                              Stock Quantity *
                            </label>

                            <input
                              type="number"
                              value={variant.stock}
                              onChange={(event) =>
                                updateVariant(
                                  index,
                                  "stock",
                                  event.target.value
                                )
                              }
                              placeholder="10"
                              min="0"
                              step="1"
                              required
                              className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm font-medium text-gray-900 placeholder:text-gray-400 outline-none transition-none focus:border-[#176B45]"
                            />

                          </div>

                        </div>

                      </div>

                    ))}

                  </div>

                </div>

              </div>

              {/* FORM FOOTER */}

              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 bg-gray-50 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">

                {/* CANCEL BUTTON */}

                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 disabled:opacity-50"
                >
                  Cancel
                </button>

                {/* SAVE BUTTON */}

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#176B45] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#125536] disabled:cursor-not-allowed disabled:opacity-50"
                >

                  {saving ? (
                    <>
                      <FiRefreshCw className="animate-spin" />

                      Saving...
                    </>
                  ) : (
                    <>
                      <FiSave />

                      {editingProduct
                        ? "Save Changes"
                        : "Save Product"}
                    </>
                  )}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type StripeProduct = {
  id: string;
  name: string;
  description: string | null;
  image: string | null;
  priceId: string;
  amount: number;
  currency: string;
};

type Basket = Record<string, number>;

const formatPrice = (amount: number, currency: string) =>
  new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount / 100);

export function StripeProductPane() {
  const [products, setProducts] = useState<StripeProduct[]>([]);
  const [basket, setBasket] = useState<Basket>({});
  const [selectedProduct, setSelectedProduct] =
    useState<StripeProduct | null>(null);
  const [basketOpen, setBasketOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [error, setError] = useState("");

  const loadProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/stripe/products", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Unable to load products.");
      }

      const data = await response.json();
      setProducts(data.products ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedProduct(null);
        setBasketOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const basketProducts = useMemo(
    () =>
      products
        .filter((product) => (basket[product.priceId] ?? 0) > 0)
        .map((product) => ({
          ...product,
          quantity: basket[product.priceId],
        })),
    [products, basket]
  );

  const basketCount = basketProducts.reduce(
    (total, product) => total + product.quantity,
    0
  );

  const subtotal = basketProducts.reduce(
    (total, product) => total + product.amount * product.quantity,
    0
  );

  const addToBasket = (product: StripeProduct, quantity = 1) => {
    setBasket((current) => ({
      ...current,
      [product.priceId]: Math.min(
        (current[product.priceId] ?? 0) + quantity,
        10
      ),
    }));

    setSelectedProduct(null);
  };

  const changeQuantity = (priceId: string, quantity: number) => {
    setBasket((current) => {
      const next = { ...current };

      if (quantity <= 0) {
        delete next[priceId];
      } else {
        next[priceId] = Math.min(quantity, 10);
      }

      return next;
    });
  };

  const handleCheckout = async () => {
    if (!basketProducts.length) return;

    try {
      setCheckoutLoading(true);
      setError("");

      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          items: basketProducts.map((product) => ({
            priceId: product.priceId,
            quantity: product.quantity,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.url) {
        throw new Error(data.error || "Unable to start checkout.");
      }

      window.location.href = data.url;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Checkout failed."
      );
      setCheckoutLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#101010] text-white">
      {/* HEADER */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#101010]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-white/45">
              Collection
            </p>
            <h1 className="mt-1 text-xl font-medium tracking-wide">
              Artwork
            </h1>
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedProduct(null);
              setBasketOpen(true);
            }}
            className="flex items-center gap-3 border border-white/25 px-5 py-3 text-sm transition hover:bg-white hover:text-black"
          >
            Basket
            <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-white px-2 text-xs font-semibold text-black">
              {basketCount}
            </span>
          </button>
        </div>
      </header>

      {/* PRODUCT COLLECTION */}
      <section className="mx-auto max-w-7xl px-6 py-12 md:py-20">
        <div className="mb-10 flex items-end justify-between">
          <div>
            <p className="mb-3 text-xs uppercase tracking-[0.25em] text-white/45">
              Available works
            </p>
            <h2 className="text-3xl font-light tracking-tight md:text-5xl">
              The collection
            </h2>
          </div>

          <p className="hidden text-sm text-white/45 sm:block">
            {products.length} works
          </p>
        </div>

        {loading && (
          <p className="py-20 text-center text-sm text-white/50">
            Loading collection...
          </p>
        )}

        {error && (
          <p className="mb-6 text-sm text-red-400">{error}</p>
        )}

        {!loading && !products.length && !error && (
          <p className="py-20 text-center text-white/50">
            No products are currently available.
          </p>
        )}

        <div className="grid grid-cols-1 gap-x-7 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <article
              key={product.id}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedProduct(product)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  setSelectedProduct(product);
                }
              }}
              className="group cursor-pointer text-left outline-none"
            >
              <div className="relative aspect-[4/5] overflow-hidden bg-[#202020]">
                {product.image ? (
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#292929] to-[#151515]">
                    <span className="text-xs uppercase tracking-[0.3em] text-white/25">
                      Artwork
                    </span>
                  </div>
                )}

                <div className="absolute inset-0 flex items-end justify-between bg-black/0 p-5 opacity-0 transition duration-300 group-hover:bg-black/20 group-hover:opacity-100">
                  <span className="text-xs uppercase tracking-[0.2em]">
                    View artwork
                  </span>
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white">
                    ↗
                  </span>
                </div>
              </div>

              <div className="flex items-start justify-between gap-4 pt-5">
                <div>
                  <h3 className="text-base font-medium">
                    {product.name}
                  </h3>
                  {product.description && (
                    <p className="mt-2 line-clamp-2 text-sm text-white/45">
                      {product.description}
                    </p>
                  )}
                </div>

                <p className="shrink-0 text-sm">
                  {formatPrice(product.amount, product.currency)}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* PRODUCT DETAIL MODAL */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedProduct(null);
            }
          }}
        >
          <section className="relative max-h-[92vh] w-full max-w-5xl overflow-y-auto bg-[#181818] md:grid md:grid-cols-2">
            <button
              type="button"
              onClick={() => setSelectedProduct(null)}
              aria-label="Close product"
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-xl hover:bg-white hover:text-black"
            >
              ×
            </button>

            <div className="flex min-h-[300px] items-center justify-center bg-[#222]">
              {selectedProduct.image ? (
                <img
                  src={selectedProduct.image}
                  alt={selectedProduct.name}
                  className="h-full max-h-[75vh] w-full object-contain"
                />
              ) : (
                <div className="flex aspect-square w-full items-center justify-center">
                  <span className="text-xs uppercase tracking-[0.3em] text-white/25">
                    Artwork
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-col justify-center p-7 md:p-12">
              <p className="mb-5 text-xs uppercase tracking-[0.25em] text-white/40">
                Selected artwork
              </p>

              <h2 className="text-2xl font-light leading-tight md:text-4xl">
                {selectedProduct.name}
              </h2>

              {selectedProduct.description && (
                <p className="mt-6 text-sm leading-7 text-white/55">
                  {selectedProduct.description}
                </p>
              )}

              <p className="mt-8 text-xl">
                {formatPrice(
                  selectedProduct.amount,
                  selectedProduct.currency
                )}
              </p>

              <button
                type="button"
                onClick={() => addToBasket(selectedProduct)}
                className="mt-8 w-full bg-white px-6 py-4 text-sm font-medium text-black transition hover:bg-white/80"
              >
                Add to basket
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedProduct(null);
                  setBasketOpen(true);
                }}
                className="mt-4 w-full border border-white/25 px-6 py-4 text-sm transition hover:bg-white/10"
              >
                View basket ({basketCount})
              </button>
            </div>
          </section>
        </div>
      )}

      {/* BASKET DRAWER */}
      {basketOpen && (
        <div
            className="stripe-basket-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setBasketOpen(false);
            }
          }}
        >
          <aside className="ml-auto flex h-full w-full max-w-xl flex-col bg-[#181818] shadow-2xl">
            <header className="flex items-center justify-between border-b border-white/10 px-7 py-6">
              <div>
                <p className="text-xs uppercase tracking-[0.25em] text-white/40">
                  Your selection
                </p>
                <h2 className="mt-1 text-2xl font-light">
                  Basket ({basketCount})
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setBasketOpen(false)}
                aria-label="Close basket"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-xl hover:bg-white hover:text-black"
              >
                ×
              </button>
            </header>

            <div className="flex-1 overflow-y-auto px-7 py-6">
              {!basketProducts.length ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <p className="text-lg font-light">Your basket is empty</p>
                  <p className="mt-3 text-sm text-white/45">
                    Select an artwork to get started.
                  </p>
                  <button
                    type="button"
                    onClick={() => setBasketOpen(false)}
                    className="mt-7 border border-white/30 px-6 py-3 text-sm hover:bg-white hover:text-black"
                  >
                    Continue browsing
                  </button>
                </div>
              ) : (
                <div className="space-y-7">
                  {basketProducts.map((product) => (
                    <div
                      key={product.priceId}
                      className="flex gap-5 border-b border-white/10 pb-7"
                    >
                      <div className="h-28 w-24 shrink-0 bg-[#292929]">
                        {product.image && (
                          <img
                            src={product.image}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col">
                        <h3 className="text-sm font-medium">
                          {product.name}
                        </h3>

                        <p className="mt-2 text-sm text-white/55">
                          {formatPrice(product.amount, product.currency)}
                        </p>

                        <div className="mt-auto flex items-center justify-between pt-4">
                          <div className="flex items-center border border-white/20">
                            <button
                              type="button"
                              aria-label="Decrease quantity"
                              onClick={() =>
                                changeQuantity(
                                  product.priceId,
                                  product.quantity - 1
                                )
                              }
                              className="px-3 py-2 hover:bg-white/10"
                            >
                              −
                            </button>

                            <span className="min-w-8 text-center text-sm">
                              {product.quantity}
                            </span>

                            <button
                              type="button"
                              aria-label="Increase quantity"
                              onClick={() =>
                                changeQuantity(
                                  product.priceId,
                                  product.quantity + 1
                                )
                              }
                              disabled={product.quantity >= 10}
                              className="px-3 py-2 hover:bg-white/10 disabled:opacity-30"
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              changeQuantity(product.priceId, 0)
                            }
                            className="text-xs text-white/40 underline hover:text-white"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {basketProducts.length > 0 && (
              <footer className="border-t border-white/10 px-7 py-6">
                <div className="mb-6 flex items-center justify-between">
                  <span className="text-sm text-white/55">Subtotal</span>
                  <span className="text-xl">
                    {formatPrice(
                      subtotal,
                      basketProducts[0].currency
                    )}
                  </span>
                </div>

                <p className="mb-5 text-xs leading-5 text-white/35">
                  Shipping and any applicable taxes are calculated at checkout.
                </p>

                {error && (
                  <p className="mb-4 text-sm text-red-400">{error}</p>
                )}

                <button
                  type="button"
                  onClick={handleCheckout}
                  disabled={checkoutLoading}
                  className="w-full bg-white px-6 py-4 text-sm font-medium text-black transition hover:bg-white/80 disabled:cursor-wait disabled:opacity-50"
                >
                  {checkoutLoading
                    ? "Redirecting to checkout..."
                    : "Proceed to checkout"}
                </button>

                <button
                  type="button"
                  onClick={() => setBasketOpen(false)}
                  className="mt-4 w-full py-2 text-sm text-white/50 hover:text-white"
                >
                  Continue shopping
                </button>
              </footer>
            )}
          </aside>
        </div>
      )}
    </main>
  );
}

export default StripeProductPane;

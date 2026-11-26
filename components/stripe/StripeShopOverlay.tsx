
"use client";

import { useEffect, useState } from "react";
import StripeProductPane from "./StripeProductPane";

export default function StripeShopOverlay() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <>
      <button
        type="button"
        className="clay-shop-trigger"
        onClick={() => setIsOpen(true)}
        aria-label="Open roller shop"
      >
        <span>Shop Collection</span>
        <span aria-hidden="true">↗</span>
      </button>

      {isOpen && (
        <div
          className="clay-shop-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setIsOpen(false);
            }
          }}
        >
          <section
            className="clay-shop-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Clay roller shop"
          >
            <header className="clay-shop-header">
              <div>
                <span className="clay-shop-eyebrow">THE COLLECTION</span>
                <h2>Shop Clay Rollers</h2>
              </div>

              <button
                type="button"
                className="clay-shop-close"
                onClick={() => setIsOpen(false)}
                aria-label="Close shop"
              >
                ×
              </button>
            </header>

            <div className="clay-shop-content">
              <div className="stripe-demo-page">
                <StripeProductPane />
              </div>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

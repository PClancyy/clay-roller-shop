
import { NextResponse } from "next/server";
import { stripe } from "../../../../lib/stripe";

// GET: Keep the existing single-product lookup working.
export async function GET() {
  try {
    const priceId = process.env.STRIPE_PRICE_ID;

    if (!priceId) {
      throw new Error("Missing STRIPE_PRICE_ID");
    }

    const price = await stripe.prices.retrieve(priceId, {
      expand: ["product"],
    });

    const product = price.product;

    const productName =
      typeof product === "string" || !("name" in product)
        ? "Custom Clay Roller"
        : product.name;

    return NextResponse.json({
      name: productName,
      amount: price.unit_amount,
      currency: price.currency,
    });
  } catch (error) {
    console.error("Stripe product error:", error);

    return NextResponse.json(
      { error: "Unable to retrieve product details" },
      { status: 500 }
    );
  }
}

// POST: Create a Checkout Session from multiple basket items.
export async function POST(request: Request) {
  try {
    const domainURL = process.env.NEXT_PUBLIC_SITE_URL;

    if (!domainURL) {
      throw new Error("Missing NEXT_PUBLIC_SITE_URL");
    }

    const body = await request.json();
    const items = body.items;

    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
      return NextResponse.json(
        { error: "Your basket is empty or invalid." },
        { status: 400 }
      );
    }

    // Validate the submitted basket structure.
    for (const item of items) {
      if (
        typeof item.priceId !== "string" ||
        !item.priceId.startsWith("price_") ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 10
      ) {
        return NextResponse.json(
          { error: "One or more basket items are invalid." },
          { status: 400 }
        );
      }
    }

    // Retrieve every price from Stripe.
    // Never trust prices or product details submitted by the browser.
    const validatedItems = await Promise.all(
      items.map(async (item: { priceId: string; quantity: number }) => {
        const price = await stripe.prices.retrieve(item.priceId, {
          expand: ["product"],
        });

        const product = price.product;

        if (!price.active || price.type !== "one_time") {
          throw new Error("A selected product is no longer available.");
        }

        if (price.unit_amount === null) {
          throw new Error("A selected product has no fixed price.");
        }

        if (
          typeof product === "string" ||
          !("active" in product) ||
          !product.active
        ) {
          throw new Error("A selected product is no longer available.");
        }

        return {
          priceId: price.id,
          quantity: item.quantity,
          currency: price.currency,
        };
      })
    );

    // Keep the basket to one currency.
    const currencies = new Set(
      validatedItems.map((item) => item.currency)
    );

    if (currencies.size !== 1) {
      return NextResponse.json(
        { error: "Please select products in the same currency." },
        { status: 400 }
      );
    }

    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: validatedItems.map((item) => ({
        price: item.priceId,
        quantity: item.quantity,
      })),
      success_url: `${domainURL}/stripe-demo/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${domainURL}/stripe-demo?cancelled=true`,
    });

    if (!session.url) {
      throw new Error("Stripe did not return a checkout URL");
    }

    return NextResponse.json({ url: session.url });
  } catch (error) {
    console.error("Stripe checkout error:", error);

    return NextResponse.json(
      { error: "Unable to create checkout session. Please check your basket and try again." },
      { status: 500 }
    );
  }
}

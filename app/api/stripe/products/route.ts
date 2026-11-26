
import { NextResponse } from "next/server";
import { stripe } from "../../../../lib/stripe";

export async function GET() {
  try {
    // Retrieve active Stripe products and expand their default prices.
    const products = await stripe.products.list({
      active: true,
      limit: 100,
      expand: ["data.default_price"],
    });

    const catalogue = products.data.flatMap((product) => {
      const price = product.default_price;

      // Exclude missing, unexpanded or inactive prices.
      if (
        price == null ||
        typeof price === "string" ||
        !price.active
      ) {
        return [];
      }

      return [
        {
          id: product.id,
          name: product.name,
          description: product.description,
          image: product.images[0] ?? null,
          priceId: price.id,
          amount: price.unit_amount,
          currency: price.currency,
        },
      ];
    });

    return NextResponse.json({
      products: catalogue,
    });
  } catch (error) {
    console.error("Stripe catalogue error:", error);

    return NextResponse.json(
      { error: "Unable to retrieve product catalogue" },
      { status: 500 }
    );
  }
}

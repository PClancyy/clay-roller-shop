
import { stripe } from "../../../lib/stripe";

type SuccessPageProps = {
  searchParams: Promise<{
    session_id?: string;
  }>;
};

export default async function SuccessPage({
  searchParams,
}: SuccessPageProps) {
  const { session_id } = await searchParams;

  const pageStyle = {
    minHeight: "100vh",
    width: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px",
    boxSizing: "border-box" as const,
    background: "#08090b",
    color: "#ffffff",
    fontFamily: "Arial, sans-serif",
  };

  const cardStyle = {
    width: "100%",
    maxWidth: "520px",
    padding: "40px",
    boxSizing: "border-box" as const,
    border: "1px solid #333333",
    borderRadius: "20px",
    background: "#151515",
    textAlign: "center" as const,
  };

  if (!session_id) {
    return (
      <main style={pageStyle}>
        <section style={cardStyle}>
          <h1>No payment session found</h1>
          <p>We couldn't find a Stripe Checkout Session.</p>
          <a href="/stripe-demo" style={{ color: "#ffffff" }}>
            Return to shop
          </a>
        </section>
      </main>
    );
  }

  let session;

  try {
    session = await stripe.checkout.sessions.retrieve(session_id);
  } catch (error) {
    console.error("Success page: Stripe session retrieval failed", error);

    return (
      <main style={pageStyle}>
        <section style={cardStyle}>
          <h1>Unable to verify payment</h1>
          <p>
            We couldn't retrieve your payment details. Please contact us
            before attempting another payment.
          </p>
          <a href="/stripe-demo" style={{ color: "#ffffff" }}>
            Return to shop
          </a>
        </section>
      </main>
    );
  }

  const paid = session.payment_status === "paid";

  const formattedAmount =
    session.amount_total != null
      ? new Intl.NumberFormat("en-GB", {
          style: "currency",
          currency: (session.currency || "gbp").toUpperCase(),
        }).format(session.amount_total / 100)
      : null;

  return (
    <main style={pageStyle}>
      <section style={cardStyle}>
        <div style={{ fontSize: "52px", marginBottom: "20px" }}>
          {paid ? "✓" : "!"}
        </div>

        <h1 style={{ fontSize: "30px", margin: "0 0 16px" }}>
          {paid ? "Payment successful" : "Payment not yet confirmed"}
        </h1>

        <p style={{ color: "#aaaaaa", lineHeight: 1.7 }}>
          {paid
            ? "Thank you for your order. Your payment has been securely confirmed."
            : "Stripe has not yet confirmed payment for this session. Please allow a moment for processing."}
        </p>

        {paid && (
          <div
            style={{
              marginTop: "30px",
              padding: "20px 0",
              borderTop: "1px solid #333",
              borderBottom: "1px solid #333",
              textAlign: "left",
            }}
          >
            {formattedAmount && (
              <p>
                Amount paid: <strong>{formattedAmount}</strong>
              </p>
            )}

            {session.customer_details?.email && (
              <p style={{ overflowWrap: "anywhere" }}>
                Email: {session.customer_details.email}
              </p>
            )}

            <p style={{ color: "#999", fontSize: "12px", overflowWrap: "anywhere" }}>
              Payment reference: {session.id}
            </p>
          </div>
        )}

        <a
          href="/"
          style={{
            display: "inline-block",
            marginTop: "30px",
            padding: "14px 26px",
            borderRadius: "10px",
            background: "#c46a4a",
            color: "#ffffff",
            textDecoration: "none",
            fontWeight: 600,
          }}
        >
          Return to shop
        </a>
      </section>
    </main>
  );
}

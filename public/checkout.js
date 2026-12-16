// Paddle.js opens a default payment link with _ptxn during initialization.
// Calling open() as well would show two checkouts. Only older links need it.
export async function startCheckout(search, paddle, get, say) {
  const params = new URLSearchParams(search);
  const key = params.has("_ptxn") ? "_ptxn" : "intent";
  if (!params.has(key)) return;
  const failed = () => say("Checkout could not open. Try again or contact support.");
  try {
    say("Opening Paddle checkout…");
    const result = await get("/api/checkout?" + new URLSearchParams({ [key]: params.get(key) }), {
      credentials: "omit", cache: "no-store",
    });
    if (!result.ok || !paddle) return failed();
    const config = await result.json();
    if (config.sandbox) paddle.Environment.set("sandbox");
    const settings = config.success ? { successUrl: config.success } : {};
    paddle.Initialize({
      token: config.token,
      checkout: { settings },
      eventCallback(event) {
        if (event.name === "checkout.loaded" || event.name === "checkout.closed") say("");
        if (event.name === "checkout.error") failed();
        if (event.name === "checkout.completed") say("Payment received. Check your email for your licence.");
      },
    });
    if (key === "intent") {
      paddle.Checkout.open({
        items: [{ priceId: config.price, quantity: config.quantity }],
        customer: { email: config.email },
        customData: { fistron_intent: config.intent },
        ...(config.discount ? { discountId: config.discount } : {}),
        settings,
      });
    }
  } catch {
    failed();
  }
}

if (typeof window !== "undefined") {
  startCheckout(window.location.search, window.Paddle, window.fetch.bind(window), (text) => {
    document.getElementById("payment-status").textContent = text;
  });
}

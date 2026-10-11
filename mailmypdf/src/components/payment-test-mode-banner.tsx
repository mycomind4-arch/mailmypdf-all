const clientToken = import.meta.env.VITE_PAYMENTS_CLIENT_TOKEN;
const localTestCheckoutBypass = import.meta.env.VITE_MAILMYPDF_TEST_CHECKOUT_BYPASS === "true";

export function PaymentTestModeBanner() {
  if (localTestCheckoutBypass) {
    return (
      <div className="w-full border-b border-emerald-300 bg-emerald-50 px-4 py-2 text-center text-sm text-emerald-900">
        Local QA mode: payment is simulated and the document is submitted to Lob’s test environment.
      </div>
    );
  }
  if (!clientToken) {
    return (
      <div className="w-full border-b border-amber-300 bg-amber-50 px-4 py-2 text-center text-sm text-amber-900">
        Local preview: checkout is disabled until test payment credentials are configured. No payment will be collected.
      </div>
    );
  }
  if (clientToken.startsWith("pk_test_")) {
    return (
      <div className="w-full border-b border-orange-300 bg-orange-100 px-4 py-2 text-center text-sm text-orange-800">
        All payments in the preview are in test mode. Use card{" "}
        <span className="font-mono">4242 4242 4242 4242</span> with any future date & CVC.
      </div>
    );
  }
  return null;
}

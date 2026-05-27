import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { packageAPI } from "@/lib/api";

export default function Packages() {
  const navigate = useNavigate();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [paymentPlan, setPaymentPlan] = useState<string | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [isPaidPlan, setIsPaidPlan] = useState(false);
  const [paymentName, setPaymentName] = useState('');
  const [paymentEmail, setPaymentEmail] = useState('');
  const [paymentMobile, setPaymentMobile] = useState('');
  const upiId = 'handalvaishnavi@okicici';
  const [savingPayment, setSavingPayment] = useState(false);

  const plans = [
    {
      id: 'starter',
      name: 'Starter',
      priceText: 'Free for 2 months',
      amount: '₹0',
      features: ['Basic listing', 'Contact support', 'Up to 5 listings'],
    },
    {
      id: 'pro',
      name: 'Pro',
      priceText: '₹1 / month',
      amount: '1₹',
      features: ['Priority listing', 'Email support', 'Up to 25 listings'],
    },
    {
      id: 'premium',
      name: 'Premium',
      priceText: '₹5000 / year',
      amount: '₹5000',
      features: ['Featured placement', 'Phone support', 'Unlimited listings'],
    },
  ];

  const currentPlan = selectedPlan ? plans.find((plan) => plan.id === selectedPlan) : null;
  const paymentPlanDetails = paymentPlan ? plans.find((plan) => plan.id === paymentPlan) : null;
  const isOwnerInfoComplete = paymentName.trim() !== '' && paymentEmail.trim() !== '' && paymentMobile.trim() !== '';

  useEffect(() => {
    const storedPlan = localStorage.getItem('businessPlan');
    const paid = localStorage.getItem('businessPlanPaid') === 'true';
    if (storedPlan) {
      setSelectedPlan(storedPlan);
    }
    setIsPaidPlan(paid);
  }, []);

  const startPaymentForPlan = (planId: string) => {
    if (planId === 'starter') {
      const now = Date.now().toString();
      localStorage.setItem('businessPlan', planId);
      localStorage.setItem('businessPlanSelectedAt', now);
      localStorage.removeItem('businessPlanPaid');
      setSelectedPlan(planId);
      setIsPaidPlan(false);
      setPaymentSuccess(false);
      alert('You selected the Starter plan. Enjoy 3 months free — after that your dashboard will ask you to upgrade.');
      return;
    }

    setPaymentPlan(planId);
    setPaymentSuccess(false);
  };

  const confirmPayment = async () => {
    if (!paymentPlanDetails) return;

    if (!paymentName.trim() || !paymentEmail.trim() || !paymentMobile.trim() || !upiId.trim()) {
      alert('Please fill name, email, mobile number, and UPI ID before confirming payment.');
      return;
    }

    try {
      setSavingPayment(true);
      await packageAPI.createPayment({
        name: paymentName.trim(),
        email: paymentEmail.trim(),
        phone: paymentMobile.trim(),
        upiId: upiId.trim(),
        planId: paymentPlanDetails.id,
        planName: paymentPlanDetails.name,
        amount: paymentPlanDetails.amount,
        status: 'confirmed',
      });

      const now = Date.now().toString();
      localStorage.setItem('businessPlan', paymentPlanDetails.id);
      localStorage.setItem('businessPlanSelectedAt', now);
      localStorage.setItem('businessPlanPaid', 'true');
      setSelectedPlan(paymentPlanDetails.id);
      setIsPaidPlan(true);
      setPaymentSuccess(true);
      setPaymentPlan(null);

      alert(`Payment confirmed for the ${paymentPlanDetails.name} plan. Your paid plan is now active.`);
    } catch (error) {
      console.error('Saving payment info failed:', error);
      alert('Unable to save payment details. Please try again.');
    } finally {
      setSavingPayment(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f7fb] p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Packages</h1>
        <p className="text-gray-500 mb-4">Choose a plan that works for your business. The Starter plan is free for the first 3 months.</p>
        {currentPlan ? (
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-4 text-indigo-700 mb-6">
            Current selected plan: <span className="font-semibold">{currentPlan.name}</span>
            {isPaidPlan ? ' (Paid plan active)' : ' (Free trial plan)'}
          </div>
        ) : null}

        {paymentPlanDetails && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm mb-6">
            <h2 className="text-2xl font-semibold text-gray-800">Payment Scanner</h2>
            <p className="mt-2 text-sm text-gray-500">Scan the QR code below using your payment app to pay {paymentPlanDetails.amount}. After completing the payment, tap Confirm Payment.</p>

            <div className="mt-6 grid gap-6">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-slate-700">Name</label>
                  <input
                    type="text"
                    value={paymentName}
                    onChange={(e) => setPaymentName(e.target.value)}
                    className="mt-2 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-black outline-none focus:border-indigo-500"
                    placeholder="Business owner name"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Email</label>
                  <input
                    type="email"
                    value={paymentEmail}
                    onChange={(e) => setPaymentEmail(e.target.value)}
                    className="mt-2 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-black outline-none focus:border-indigo-500"
                    placeholder="email@example.com"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700">Mobile Number</label>
                  <input
                    type="tel"
                    value={paymentMobile}
                    onChange={(e) => setPaymentMobile(e.target.value)}
                    className="mt-2 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-black outline-none focus:border-indigo-500"
                    placeholder="Mobile number"
                  />
                </div>
              </div>

              <div className="grid gap-6 md:grid-cols-[1fr_auto] items-start">
                <div className="rounded-3xl bg-slate-50 p-6 flex items-center justify-center border border-dashed border-slate-200 h-[320px]">
                  {isOwnerInfoComplete ? (
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(`upi://pay?pa=${upiId}&pn=${encodeURIComponent('Business Matrix')}&tn=${encodeURIComponent(`${paymentPlanDetails.name} payment`)}&am=${paymentPlanDetails.amount.replace(/[^0-9.]/g, '')}&cu=INR`)}`}
                      alt="UPI QR code"
                      className="h-52 w-52 rounded-3xl"
                    />
                  ) : (
                    <div className="flex h-52 w-52 items-center justify-center rounded-3xl bg-white text-center text-sm text-slate-500 p-4">
                      Fill Name, Email, and Mobile Number to display the scanner.
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="rounded-3xl bg-white p-5 border border-slate-200 shadow-sm">
                    <p className="text-sm text-slate-500">Plan</p>
                    <p className="mt-1 text-lg font-semibold text-slate-900">{paymentPlanDetails.name}</p>
                    <p className="mt-2 text-sm text-slate-600">Amount to pay</p>
                    <p className="text-2xl font-bold text-slate-900">{paymentPlanDetails.amount}</p>
                  </div>

                  <button
                    onClick={confirmPayment}
                    disabled={savingPayment || !isOwnerInfoComplete}
                    className={`w-full rounded-2xl px-5 py-3 text-white font-semibold transition ${savingPayment || !isOwnerInfoComplete ? 'bg-slate-400 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700'}`}
                  >
                    {savingPayment ? 'Saving...' : 'Confirm Payment'}
                  </button>

                  <button
                    onClick={() => setPaymentPlan(null)}
                    className="w-full rounded-2xl border border-slate-300 px-5 py-3 text-slate-700 hover:bg-slate-100 transition"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <div key={plan.id} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
              <h3 className="text-xl font-semibold text-gray-800">{plan.name}</h3>
              <p className="text-indigo-600 font-bold text-lg mt-2">{plan.priceText}</p>
              <ul className="mt-4 space-y-2 text-sm text-gray-600">
                {plan.features.map((f, idx) => (
                  <li key={idx}>• {f}</li>
                ))}
              </ul>
              <div className="mt-6">
                <button
                  onClick={() => startPaymentForPlan(plan.id)}
                  className={`w-full rounded-xl py-2 font-semibold transition ${selectedPlan === plan.id ? 'bg-slate-300 text-slate-700 cursor-not-allowed' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
                  disabled={selectedPlan === plan.id}
                >
                  {selectedPlan === plan.id ? 'Current Plan' : 'Select Plan'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

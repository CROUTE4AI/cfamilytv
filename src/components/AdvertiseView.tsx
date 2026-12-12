import React, { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { doc, serverTimestamp, writeBatch } from 'firebase/firestore';
import { CheckCircle2, DollarSign } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { AD_PRODUCTS, MAX_LENGTHS } from '../types';

interface AdvertiseViewProps {
  user: User | null;
  onSignIn: () => void;
}

export const AdvertiseView: React.FC<AdvertiseViewProps> = ({ user, onSignIn }) => {
  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    for (const p of AD_PRODUCTS) {
      init[p.id] = p.defaultTargetQty;
    }
    return init;
  });

  const estimatedMonthlyRevenue = useMemo(() => {
    return AD_PRODUCTS.reduce((sum, p) => sum + (quantities[p.id] || 0) * p.monthlyValue, 0);
  }, [quantities]);

  const [businessName, setBusinessName] = useState('');
  const [contactName, setContactName] = useState(user?.displayName || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [adProduct, setAdProduct] = useState(AD_PRODUCTS[0].name);
  const [monthlyBudget, setMonthlyBudget] = useState<number>(AD_PRODUCTS[0].monthlyValue);
  const [headline, setHeadline] = useState('');
  const [targetUrl, setTargetUrl] = useState('https://');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleProductChange = (name: string) => {
    setAdProduct(name);
    const match = AD_PRODUCTS.find((p) => p.name === name);
    if (match) setMonthlyBudget(match.monthlyValue);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!user) {
      onSignIn();
      return;
    }

    const bName = businessName.trim();
    const cName = contactName.trim();
    const cEmail = contactEmail.trim();
    const adHead = headline.trim();
    const url = targetUrl.trim();
    const cleanNotes = notes.trim();

    if (bName.length < 2 || cName.length < 2) {
      setErrorMsg('Please enter your business name and contact name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cEmail)) {
      setErrorMsg('Please enter a valid business email address.');
      return;
    }
    if (adHead.length < 3) {
      setErrorMsg('Please provide a short campaign headline.');
      return;
    }
    if (!/^https?:\/\/.+/.test(url)) {
      setErrorMsg('Destination URL must start with https:// or http://.');
      return;
    }

    setSubmitting(true);
    const inquiryId = `adq_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'adInquiries', inquiryId), {
        id: inquiryId,
        ownerUid: user.uid,
        businessName: bName.slice(0, MAX_LENGTHS.businessName),
        contactName: cName.slice(0, MAX_LENGTHS.contactName),
        contactEmail: cEmail.slice(0, MAX_LENGTHS.contactEmail),
        adProduct,
        monthlyBudget: Math.max(0, Number(monthlyBudget) || 0),
        headline: adHead.slice(0, MAX_LENGTHS.adHeadline),
        targetUrl: url.slice(0, MAX_LENGTHS.targetUrl),
        notes: cleanNotes.slice(0, MAX_LENGTHS.adNotes),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setSubmittedId(inquiryId);
      setBusinessName('');
      setHeadline('');
      setNotes('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `adInquiries/${inquiryId}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 space-y-12">
      <section className="max-w-3xl space-y-3">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>Family Advertising</span>
          <span aria-hidden="true">·</span>
          <span>Direct Commercial Ad Sales</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white [text-wrap:balance]">
          Direct commercial sponsorships across streaming, social, and editorial.
        </h1>
        <p className="text-base text-slate-300 leading-relaxed">
          Book homepage banners, skippable 15s/30s pre-roll commercials, and sponsored business
          spotlights directly with Family House Hold Services Inc.—no middleman ad network fees.
        </p>
      </section>

      {/* Rate Card + Revenue Scenario Calculator */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 rounded-xl border border-[#232834] bg-[#131720] overflow-hidden">
          <div className="border-b border-[#232834] px-5 py-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Introductory Ad Rate Card</h2>
            <span className="text-xs text-slate-400">Suggested Starting Rates</span>
          </div>
          <div className="divide-y divide-[#1D222D]">
            {AD_PRODUCTS.map((product) => (
              <div
                key={product.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#181D29] transition-colors"
              >
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-white">{product.name}</div>
                  <p className="text-xs text-slate-400">{product.description}</p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="text-sm font-mono font-semibold text-amber-400 tabular-nums">
                    {product.priceLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleProductChange(product.name)}
                    className="px-3 py-1.5 rounded-lg border border-[#2D3545] text-xs font-medium text-slate-200 hover:border-amber-500 hover:text-white cursor-pointer whitespace-nowrap"
                  >
                    Select
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Monthly Revenue Target Planner */}
        <div className="lg:col-span-5 rounded-xl border border-[#232834] bg-[#131720] p-5 space-y-5">
          <div className="flex items-center justify-between gap-4 border-b border-[#232834] pb-4">
            <div>
              <h2 className="text-base font-semibold text-white">Monthly Ad Target Model</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Adjust active monthly sponsors to model gross ad revenue.
              </p>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-400">Projected Gross</div>
              <div className="text-2xl font-bold font-mono text-amber-400 tabular-nums">
                ${estimatedMonthlyRevenue.toLocaleString()}/mo
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {AD_PRODUCTS.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 text-xs">
                <span className="text-slate-300 truncate">{p.name}</span>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setQuantities((prev) => ({
                        ...prev,
                        [p.id]: Math.max(0, (prev[p.id] || 0) - 1),
                      }))
                    }
                    className="w-7 h-7 rounded border border-[#232834] bg-[#0B0D11] text-slate-200 hover:border-slate-500 cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-7 text-center font-mono tabular-nums text-white">
                    {quantities[p.id] || 0}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantities((prev) => ({
                        ...prev,
                        [p.id]: (prev[p.id] || 0) + 1,
                      }))
                    }
                    className="w-7 h-7 rounded border border-[#232834] bg-[#0B0D11] text-slate-200 hover:border-slate-500 cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed border-t border-[#232834] pt-3">
            Illustrative sales target before taxes, commissions, and production expenses—not
            guaranteed earnings.
          </p>
        </div>
      </section>

      {/* Validated Advertiser Booking Form */}
      <section className="rounded-xl border border-[#232834] bg-[#131720] p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-white inline-flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-amber-400" />
            Reserve Advertising Placement
          </h2>
          <p className="text-sm text-slate-400">
            Submit your campaign details below. Approved creatives publish directly to the
            cfamilys.com banner and pre-roll slots.
          </p>
        </div>

        {submittedId ? (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-5 space-y-3">
            <div className="flex items-center gap-2 text-emerald-300 font-semibold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              Campaign inquiry received ({submittedId})
            </div>
            <p className="text-sm text-slate-300">
              Your campaign request has been saved to the Family Advertising review queue. You can
              track status or approve campaigns inside the Studio dashboard.
            </p>
            <button
              type="button"
              onClick={() => setSubmittedId(null)}
              className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 text-xs font-semibold hover:bg-amber-400 cursor-pointer"
            >
              Submit Another Campaign
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">Business Name</label>
              <input
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                maxLength={MAX_LENGTHS.businessName}
                placeholder="Oakridge Leather Goods"
                className="w-full rounded-lg border border-[#232834] bg-[#0B0D11] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">Contact Name</label>
              <input
                type="text"
                required
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                maxLength={MAX_LENGTHS.contactName}
                placeholder="Your full name"
                className="w-full rounded-lg border border-[#232834] bg-[#0B0D11] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">Business Email</label>
              <input
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                maxLength={MAX_LENGTHS.contactEmail}
                placeholder="marketing@company.com"
                className="w-full rounded-lg border border-[#232834] bg-[#0B0D11] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">Ad Product</label>
              <select
                value={adProduct}
                onChange={(e) => handleProductChange(e.target.value)}
                className="w-full rounded-lg border border-[#232834] bg-[#0B0D11] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
              >
                {AD_PRODUCTS.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name} ({p.priceLabel})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Campaign Headline (shown on banner/pre-roll)
              </label>
              <input
                type="text"
                required
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                maxLength={MAX_LENGTHS.adHeadline}
                placeholder="Handcrafted leather goods — 15% off first local order"
                className="w-full rounded-lg border border-[#232834] bg-[#0B0D11] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Destination Website URL
              </label>
              <input
                type="url"
                required
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                maxLength={MAX_LENGTHS.targetUrl}
                placeholder="https://example.com"
                className="w-full rounded-lg border border-[#232834] bg-[#0B0D11] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div className="md:col-span-2 space-y-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Campaign Notes &amp; Schedule (Optional)
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={MAX_LENGTHS.adNotes}
                placeholder="Preferred start month, target categories, or custom production request..."
                className="w-full rounded-lg border border-[#232834] bg-[#0B0D11] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
              />
            </div>

            {errorMsg && (
              <div className="md:col-span-2 text-xs text-red-400">{errorMsg}</div>
            )}

            <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-4 pt-2">
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                Selected monthly tier: ${monthlyBudget}/mo
              </span>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-lg bg-amber-500 text-slate-950 text-sm font-semibold hover:bg-amber-400 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {user ? (submitting ? 'Submitting...' : 'Submit Campaign Inquiry') : 'Sign In & Submit'}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
};

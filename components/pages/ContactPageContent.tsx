"use client";

import { Suspense, useCallback, useEffect, useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Send } from "lucide-react";
import { contactInfo, whatsappPhone, companyNameFor, addressFor } from "@/lib/contact";
import { Turnstile, type TurnstileInstance } from "@marsidev/react-turnstile";
import { useLocale } from "@/lib/i18n/use-locale";
import { localizedHref } from "@/lib/i18n/routes";
import { getPagesContent } from "@/lib/i18n/pages-content";
import { PageMediaHero } from "@/components/ui/PageMediaHero";
import { pageHeroImages } from "@/lib/site-images";
import { trackLead } from "@/lib/analytics";

// Reads ?product= (set by the product page's inquiry button). Kept apart from
// the form because useSearchParams opts its Suspense boundary out of
// prerendering, and the form should stay in the static HTML.
function ProductFromUrl({ onProduct }: { onProduct: (key: string) => void }) {
  const key = useSearchParams().get("product");
  useEffect(() => {
    if (key) onProduct(key);
  }, [key, onProduct]);
  return null;
}

export default function ContactPageContent({
  nav,
  productNames,
}: {
  nav?: { home: string; current: string };
  // Localized product names keyed "division/category/product".
  productNames: Record<string, string>;
}) {
  const locale = useLocale();
  const c = getPagesContent(locale).contact;
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    company: "",
    country: "",
    phone: "",
    division: "general",
    product_interest: "",
    message: "",
  });
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const turnstileRef = useRef<TurnstileInstance>(null);
  const [sourcePage, setSourcePage] = useState<string | null>(null);

  const prefillProduct = useCallback(
    (key: string) => {
      if (!Object.hasOwn(productNames, key)) return;
      const [division, category, product] = key.split("/");
      setSourcePage(
        localizedHref(division === "carbon" ? "carbon-product" : "glass-product", locale, { category, product }),
      );
      setFormData((data) => ({ ...data, division, product_interest: productNames[key] }));
    },
    [locale, productNames],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          source_page: sourcePage ?? window.location.pathname,
          turnstileToken,
        }),
      });
      if (res.ok) {
        trackLead("contact_form", { division: formData.division, product_interest: formData.product_interest || undefined });
        setStatus("success");
        setFormData({
          name: "",
          email: "",
          company: "",
          country: "",
          phone: "",
          division: "general",
          product_interest: "",
          message: "",
        });
        setTurnstileToken(null);
        turnstileRef.current?.reset();
      } else {
        setStatus("error");
      }
    } catch {
      setStatus("error");
    }
  };

  const inputClass =
    "w-full px-4 py-3.5 bg-neutral-50 border border-neutral-200 text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 transition-colors text-sm rounded-lg";

  return (
    <>
      <Suspense fallback={null}>
        <ProductFromUrl onProduct={prefillProduct} />
      </Suspense>
      <PageMediaHero
        eyebrow={c.eyebrow}
        title={c.title}
        description={c.lead}
        image={pageHeroImages.contact}
        imageAlt={c.contactInfoHeading}
        objectPosition="center 48%"
        breadcrumbs={
          nav ? (
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2">
              <Link href={localizedHref("home", locale)}>{nav.home}</Link>
              <span>/</span>
              <span className="text-white/90">{nav.current}</span>
            </nav>
          ) : undefined
        }
      />

      {/* Form + Sidebar */}
      <section className="pt-16 pb-24 sm:pt-20 sm:pb-32">
        <div className="container-wide">
          <div className="grid lg:grid-cols-3 gap-12 lg:gap-16">
            {/* Form */}
            <div className="lg:col-span-2">
              <form
                onSubmit={handleSubmit}
                className="p-8 sm:p-10 bg-white border border-neutral-100 rounded-xl shadow-sm"
              >
                <div className="grid sm:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="name" className="block text-xs font-medium text-neutral-600 mb-1.5">
                      {c.labels.name}
                    </label>
                    <input
                      id="name"
                      name="name"
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className={inputClass}
                      placeholder={c.placeholders.name}
                    />
                  </div>
                  <div>
                    <label htmlFor="email" className="block text-xs font-medium text-neutral-600 mb-1.5">
                      {c.labels.email}
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      className={inputClass}
                      placeholder={c.placeholders.email}
                    />
                  </div>
                  <div>
                    <label htmlFor="company" className="block text-xs font-medium text-neutral-600 mb-1.5">
                      {c.labels.company}
                    </label>
                    <input
                      id="company"
                      name="company"
                      type="text"
                      value={formData.company}
                      onChange={(e) =>
                        setFormData({ ...formData, company: e.target.value })
                      }
                      className={inputClass}
                      placeholder={c.placeholders.company}
                    />
                  </div>
                  <div>
                    <label htmlFor="country" className="block text-xs font-medium text-neutral-600 mb-1.5">
                      {c.labels.country}
                    </label>
                    <input
                      id="country"
                      name="country"
                      type="text"
                      value={formData.country}
                      onChange={(e) =>
                        setFormData({ ...formData, country: e.target.value })
                      }
                      className={inputClass}
                      placeholder={c.placeholders.country}
                    />
                  </div>
                  <div>
                    <label htmlFor="phone" className="block text-xs font-medium text-neutral-600 mb-1.5">
                      {c.labels.phone}
                    </label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                      className={inputClass}
                      placeholder="+1 234 567 890"
                    />
                  </div>
                  <div>
                    <label htmlFor="division" className="block text-xs font-medium text-neutral-600 mb-1.5">
                      {c.labels.interestedIn}
                    </label>
                    <select
                      id="division"
                      name="division"
                      value={formData.division}
                      onChange={(e) =>
                        setFormData({ ...formData, division: e.target.value })
                      }
                      className={inputClass}
                    >
                      <option value="general">{c.divisionOptions.general}</option>
                      <option value="carbon">{c.divisionOptions.carbon}</option>
                      <option value="glass">{c.divisionOptions.glass}</option>
                    </select>
                  </div>
                </div>
                <div className="mt-6">
                  <label htmlFor="product_interest" className="block text-xs font-medium text-neutral-600 mb-1.5">
                    {c.labels.productInterest}
                  </label>
                  <input
                    id="product_interest"
                    name="product_interest"
                    type="text"
                    value={formData.product_interest}
                    onChange={(e) =>
                      setFormData({ ...formData, product_interest: e.target.value })
                    }
                    className={inputClass}
                    placeholder={c.placeholders.productInterest}
                  />
                </div>
                <div className="mt-6">
                  <label htmlFor="message" className="block text-xs font-medium text-neutral-600 mb-1.5">
                    {c.labels.message}
                  </label>
                  <textarea
                    id="message"
                    name="message"
                    required
                    rows={4}
                    value={formData.message}
                    onChange={(e) =>
                      setFormData({ ...formData, message: e.target.value })
                    }
                    className={`${inputClass} resize-none`}
                    placeholder={c.placeholders.message}
                  />
                </div>
                {process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && (
                  <div className="mt-3">
                    <Turnstile
                      ref={turnstileRef}
                      siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY}
                      onSuccess={setTurnstileToken}
                      onExpire={() => setTurnstileToken(null)}
                    />
                  </div>
                )}
                <button
                  type="submit"
                  disabled={status === "sending" || (!!process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !turnstileToken)}
                  className="mt-8 inline-flex items-center gap-2 px-8 py-3.5 bg-accent-500 hover:bg-accent-600 disabled:opacity-50 text-white text-sm font-semibold rounded-full transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {status === "sending" ? c.sending : c.submit}
                </button>
                {status === "success" && (
                  <p className="mt-4 text-sm text-green-600">
                    {c.success}
                  </p>
                )}
                {status === "error" && (
                  <p className="mt-4 text-sm text-red-600">
                    {c.error}
                  </p>
                )}
              </form>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              <div className="p-8 bg-white border border-neutral-100 rounded-xl shadow-sm">
                <div className="relative -mx-8 -mt-8 mb-8 aspect-[16/8] overflow-hidden rounded-t-xl bg-neutral-100">
                  <Image
                    src="/images/showcase/warehouse-stock.webp"
                    alt={c.contactInfoHeading}
                    fill
                    sizes="(max-width: 1024px) 100vw, 33vw"
                    className="object-cover"
                  />
                </div>
                <h2 className="text-base font-semibold text-neutral-900 mb-6">
                  {c.contactInfoHeading}
                </h2>
                <div className="space-y-8">
                  <div>
                    <p className="text-xs uppercase tracking-[0.15em] text-neutral-400">{c.companyLabel}</p>
                    <p className="text-base text-neutral-700 mt-2">
                      {companyNameFor(locale)}
                    </p>
                  </div>
                  <div className="border-t border-neutral-100 pt-8">
                    <p className="text-xs uppercase tracking-[0.15em] text-neutral-400">{c.emailLabel}</p>
                    <div className="space-y-1.5 mt-2">
                      {contactInfo.emails.map((email) => (
                        <a
                          key={email}
                          href={`mailto:${email}`}
                          className="block text-base text-neutral-700 hover:text-neutral-900 transition-colors"
                        >
                          {email}
                        </a>
                      ))}
                    </div>
                  </div>
                  <div className="border-t border-neutral-100 pt-8">
                    <p className="text-xs uppercase tracking-[0.15em] text-neutral-400">{c.phoneLabel}</p>
                    <a
                      href={`https://wa.me/${whatsappPhone}`}
                      className="block text-base text-neutral-700 hover:text-neutral-900 transition-colors mt-2"
                    >
                      {contactInfo.phones[1]}
                    </a>
                    <a
                      href={`tel:${contactInfo.phones[0]}`}
                      className="block text-base text-neutral-700 hover:text-neutral-900 transition-colors mt-1.5"
                    >
                      {contactInfo.phones[0]}
                    </a>
                  </div>
                  <div className="border-t border-neutral-100 pt-8">
                    <p className="text-xs uppercase tracking-[0.15em] text-neutral-400">{c.addressLabel}</p>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(contactInfo.address)}&hl=en`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-base text-neutral-700 hover:text-neutral-900 transition-colors mt-2"
                    >
                      {addressFor(locale)}
                    </a>
                  </div>
                </div>
              </div>

              <div className="p-8 bg-white border border-neutral-100 rounded-xl shadow-sm">
                <h2 className="text-base font-semibold text-neutral-900 mb-6">
                  {c.faqHeading}
                </h2>
                <div className="space-y-6">
                  {c.faqs.map((faq) => (
                    <div key={faq.q}>
                      <p className="text-sm text-neutral-800">{faq.q}</p>
                      <p className="text-sm text-neutral-500 mt-1.5">{faq.a}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-8 bg-white border border-neutral-100 rounded-xl shadow-sm">
                <h2 className="text-base font-semibold text-neutral-900 mb-6">
                  {c.fasterHeading}
                </h2>
                <p className="text-sm text-neutral-500 leading-relaxed">
                  {c.fasterIntro}
                </p>
                <ul className="mt-4 space-y-2 text-sm text-neutral-600">
                  {c.fasterList.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <p className="mt-4 text-sm text-neutral-500 leading-relaxed">
                  {c.fasterOutro}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

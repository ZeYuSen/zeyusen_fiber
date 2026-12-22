import { absoluteUrl, siteConfig } from "@/lib/seo";
import { contactInfo, companyNameFor, addressFor } from "@/lib/contact";
import type { Locale } from "@/lib/i18n/config";
import {
  localizedHref,
  type PageKey,
  type RouteParams,
} from "@/lib/i18n/routes";
import { getPageContent } from "@/data/page-content";
import { getPagesContent } from "@/lib/i18n/pages-content";
import { getCategories, getApplicationDetail, getProductContent } from "@/lib/data-i18n";
import { getBlogPost, getBlogPosts } from "@/data/blog";

// Renders a plain-text/markdown representation of a resolved page for AI agents
// that request `Accept: text/markdown`. Returns null when the page type is not
// supported (caller falls back to HTML).

function abs(key: PageKey, locale: Locale, params?: RouteParams): string {
  return absoluteUrl(localizedHref(key, locale, params));
}

// Canonical URL + contact block appended to every generated page.
function footer(locale: Locale, key: PageKey, params?: RouteParams): string {
  return `
---

Canonical: ${abs(key, locale, params)}

## Contact
- Company: ${contactInfo.company}
- Email: ${contactInfo.emails[0]}
- Phone: ${contactInfo.phones[0]}
- Address: ${contactInfo.address}
`;
}

type QA = { question: string; answer: string };

function bullets(items: string[]): string {
  return items.map((item) => `- ${item}`).join("\n");
}

function faqSection(items: QA[] | undefined): string {
  if (!items?.length) return "";
  return `\n## FAQ\n${items.map((f) => `### ${f.question}\n${f.answer}`).join("\n\n")}\n`;
}

function categoryLinks(division: "carbon" | "glass", locale: Locale): string {
  const key = division === "carbon" ? "carbon-category" : "glass-category";
  return getCategories(division, locale)
    .map((c) => `- [${c.name}](${abs(key, locale, { category: c.slug })}): ${c.description}`)
    .join("\n");
}

function buildHome(locale: Locale): string {
  const content = getPageContent(locale);
  const seo = content.seo.home;
  return `# ${siteConfig.name}

> ${seo.description}

${siteConfig.description}

## Carbon Fiber
${categoryLinks("carbon", locale)}
- [Carbon Fiber Division](${abs("carbon-fiber", locale)})

## Glass Fiber
${categoryLinks("glass", locale)}
- [Glass Fiber Division](${abs("glass-fiber", locale)})

## Company
- [About](${abs("about", locale)})
- [Services](${abs("services", locale)})
- [Applications](${abs("applications", locale)})
- [Contact](${abs("contact", locale)})
- [Blog](${abs("blog-index", locale)})
${footer(locale, "home")}`;
}

function buildBlogPost(locale: Locale, slug: string): string | null {
  const post = getBlogPost(locale, slug);
  if (!post) return null;
  const faq = post.faq.length
    ? `\n\n## FAQ\n${post.faq.map((f) => `### ${f.question}\n${f.answer}`).join("\n\n")}`
    : "";
  // The body already opens with an H1 matching the title; drop it so we don't
  // emit the heading twice.
  const body = post.content.trim().replace(/^#\s+.*(\r?\n)+/, "");
  return `# ${post.title}

> ${post.excerpt}

Published: ${post.date}${post.dateModified ? ` · Updated: ${post.dateModified}` : ""}
${post.tags.length ? `Tags: ${post.tags.join(", ")}` : ""}

${body}${faq}
${footer(locale, "blog-post", { slug })}`;
}

function buildBlogIndex(locale: Locale): string {
  const posts = getBlogPosts(locale);
  const list = posts
    .map((p) => `- [${p.title}](${abs("blog-post", locale, { slug: p.slug })}): ${p.excerpt}`)
    .join("\n");
  return `# Blog — ${siteConfig.name}

${list}
${footer(locale, "blog-index")}`;
}

function buildLegal(locale: Locale, key: "privacy" | "terms"): string {
  const copy = getPageContent(locale).legal[key];
  const sections = copy.sections
    .map((s) => `## ${s.heading}\n${s.body}`)
    .join("\n\n");
  return `# ${copy.title}

> ${copy.intro}

${sections}
${footer(locale, key)}`;
}

function buildCatalog(locale: Locale, division: "carbon" | "glass"): string {
  const content = getPageContent(locale);
  const copy = content.catalog[division];
  const key = division === "carbon" ? "carbon-fiber" : "glass-fiber";
  return `# ${copy.title}

> ${copy.intro}

${copy.body}

## Product Categories
${categoryLinks(division, locale)}

## ${copy.closingTitle}
${copy.closingBody}
${faqSection(content.divisionFaq[division])}${footer(locale, key)}`;
}

function buildApplications(locale: Locale, key: "applications" | "applications-glass"): string {
  const app = getPageContent(locale).applications;
  const hub = app.hubParagraphs.join("\n\n");
  return `# ${app.title}

> ${app.intro}

${hub}
${footer(locale, key)}`;
}

function buildAbout(locale: Locale): string {
  const { about } = getPagesContent(locale);
  const { labels } = about.profile;
  const { story2, story3 } = about;
  return `# ${about.title}

> ${getPageContent(locale).seo.about.description}

${about.story1}

${story2.pre}${story2.carbonLink}${story2.mid}${story2.glassLink}${story2.post}

${story3.pre}${story3.servicesLink}${story3.post}

## ${about.profile.title}
- ${labels.englishName}: ${siteConfig.legalName}
- ${labels.chineseName}: ${contactInfo.zhCompany}
- ${labels.brand}: ${siteConfig.name}, ${siteConfig.zhName}, ${siteConfig.zhShortName}
- ${labels.founded}: ${contactInfo.foundingDate}
- ${labels.neeq}: ${contactInfo.neeq.code} (${contactInfo.neeq.listingDate})
- ${labels.creditCode}: ${contactInfo.creditCode}
- ${labels.address}: ${addressFor(locale)}
- ${labels.website}: ${siteConfig.url}

## ${about.factory.title}
${about.factory.intro}

${bullets(about.factory.stats.map((s) => `${s.label}: ${s.num}${s.unit ? ` ${s.unit}` : ""}`))}

## ${about.whyTitle}
${bullets(about.values.map((v) => `**${v.title}**: ${v.description}`))}

## ${about.journeyTitle}
${bullets(about.milestones.map((m) => `${m.year}: ${m.event}`))}
${faqSection(about.profile.faq)}${footer(locale, "about")}`;
}

function buildServices(locale: Locale): string {
  const { services } = getPagesContent(locale);
  const { lead2 } = services;
  return `# ${services.title}

> ${getPageContent(locale).seo.services.description}

${services.lead1}

${lead2.pre}${lead2.carbonLink}${lead2.mid}${lead2.glassLink}${lead2.post}

## ${services.servicesHeading}
${services.services.map((s) => `### ${s.title}\n${s.description}\n\n${bullets(s.features)}`).join("\n\n")}

## ${services.processTitle}
${services.steps.map((s, i) => `${i + 1}. **${s.title}**: ${s.desc}`).join("\n")}
${footer(locale, "services")}`;
}

function buildContact(locale: Locale): string {
  const { contact } = getPagesContent(locale);
  return `# ${contact.title}

> ${contact.lead}

## ${contact.contactInfoHeading}
- ${contact.companyLabel}: ${companyNameFor(locale)}
- ${contact.emailLabel}: ${contactInfo.emails[0]}
- ${contact.phoneLabel}: ${contactInfo.phones[0]}
- WhatsApp: ${contactInfo.phones[1]}
- ${contact.addressLabel}: ${addressFor(locale)}

## ${contact.fasterHeading}
${contact.fasterIntro}

${bullets(contact.fasterList)}

${contact.fasterOutro}
${faqSection(contact.faqs.map((f) => ({ question: f.q, answer: f.a })))}${footer(locale, "contact")}`;
}

function buildCategory(locale: Locale, division: "carbon" | "glass", params: RouteParams): string | null {
  const category = getCategories(division, locale, { includeOnRequest: true }).find((c) => c.slug === params.category);
  if (!category) return null;
  const products = category.products
    .map((p) => `- [${p.name}](${abs(division === "carbon" ? "carbon-product" : "glass-product", locale, { category: category.slug, product: p.slug })}): ${p.description}`)
    .join("\n");
  const key = division === "carbon" ? "carbon-category" : "glass-category";
  return `# ${category.name}

> ${category.description}

## Products
${products}
${footer(locale, key, params)}`;
}

function buildProduct(locale: Locale, division: "carbon" | "glass", params: RouteParams): string | null {
  const category = getCategories(division, locale, { includeOnRequest: true }).find((c) => c.slug === params.category);
  const product = category?.products.find((p) => p.slug === params.product);
  if (!category || !product) return null;
  const key = division === "carbon" ? "carbon-product" : "glass-product";
  const content = getProductContent(locale, division, category.slug, product.slug);
  const overview = content?.overview?.length ? `\n## Overview\n${content.overview.join("\n\n")}\n` : "";
  const guides = (product.relatedPosts ?? [])
    .map((slug) => getBlogPost(locale, slug))
    .filter((post) => post !== undefined)
    .map((post) => `[${post.title}](${abs("blog-post", locale, { slug: post.slug })})`);
  return `# ${product.name}

> ${product.description}
${product.onRequest ? "\nAvailability: supplied on request (not a stocked catalog item). Send a specification to confirm availability, MOQ, and lead time.\n" : ""}
Category: [${category.name}](${abs(division === "carbon" ? "carbon-category" : "glass-category", locale, { category: category.slug })})

## Key Features
${bullets(product.features)}

## Specifications
| Parameter | Value |
| --- | --- |
${product.specs.map((spec) => `| ${spec.label} | ${spec.value} |`).join("\n")}
${overview}
## Applications
${bullets(product.applications)}
${faqSection(content?.faqs)}${guides.length ? `\n## Related Guides\n${bullets(guides)}\n` : ""}${footer(locale, key, params)}`;
}

function buildApplicationDetail(locale: Locale, division: "carbon" | "glass", params: RouteParams): string | null {
  const detail = getApplicationDetail(locale, division, params.slug);
  if (!detail) return null;
  const key = division === "carbon" ? "carbon-application" : "glass-application";
  return `# ${detail.title}

> ${detail.metaDescription}

${detail.description}

## Challenge
${detail.challenge}

## Typical Components
${bullets(detail.components)}

## Benefits
${bullets(detail.benefits)}

## Selection Criteria
${bullets(detail.selectionCriteria)}

## Products
${bullets(
    detail.products.map(({ name, key: ref }) => {
      const href =
        "product" in ref
          ? abs(ref.division === "carbon" ? "carbon-product" : "glass-product", locale, { category: ref.category, product: ref.product })
          : abs(ref.division === "carbon" ? "carbon-category" : "glass-category", locale, { category: ref.category });
      return `[${name}](${href})`;
    }),
  )}
${footer(locale, key, params)}`;
}

export function renderMarkdownPage(
  locale: Locale,
  pageKey: PageKey,
  params: RouteParams,
): string | null {
  switch (pageKey) {
    case "home":
      return buildHome(locale);
    case "blog-index":
      return buildBlogIndex(locale);
    case "blog-post":
      return buildBlogPost(locale, params.slug);
    case "privacy":
    case "terms":
      return buildLegal(locale, pageKey);
    case "carbon-fiber":
      return buildCatalog(locale, "carbon");
    case "glass-fiber":
      return buildCatalog(locale, "glass");
    case "applications":
    case "applications-glass":
      return buildApplications(locale, pageKey);
    case "carbon-category":
      return buildCategory(locale, "carbon", params);
    case "glass-category":
      return buildCategory(locale, "glass", params);
    case "carbon-product":
      return buildProduct(locale, "carbon", params);
    case "glass-product":
      return buildProduct(locale, "glass", params);
    case "carbon-application":
      return buildApplicationDetail(locale, "carbon", params);
    case "glass-application":
      return buildApplicationDetail(locale, "glass", params);
    case "about":
      return buildAbout(locale);
    case "services":
      return buildServices(locale);
    case "contact":
      return buildContact(locale);
    default:
      return null;
  }
}

// Rough token estimate for the x-markdown-tokens response header.
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

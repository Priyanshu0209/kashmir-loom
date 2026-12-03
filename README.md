# 15-11 Website Redesign — Angular

A redesign of [15-11.com](https://15-11.com/) ("Everything. Done Better."), built by me with **Angular + TypeScript** as a fully responsive storefront. I kept the original brand, content and categories, and rebuilt the layout, navigation and shopping flow.

**Author:** Priyanshu Pal

**Live demo:** https://kashmir-loom.vercel.app/
**Source code:** https://github.com/Priyanshu0209/kashmir-loom

---

## How to run it

You need Node.js (I used Node 24) and npm.

```bash
npm install     # install dependencies
npm start       # dev server — open http://localhost:4200
```

To make a production build:

```bash
npx ng build    # output goes to dist/kashmir-loom/browser
```

That folder can be hosted on any static server. (If you host it from a sub-path instead of the domain root, build with `npx ng build --base-href /your-path/`.)

---

## What the site has

| Page | Route | What is on it |
|---|---|---|
| Home | `/` | Full-bleed photo hero, perks strip, photo category tiles, a sideways-scrolling Bestsellers rail, the Kashmir craft story (with a weaver photo), a Wedding Edit lookbook banner, New Arrivals, customer testimonials, newsletter signup |
| Shop | `/shop` | Full catalogue with category filters, search, max-price slider and sorting. Accepts `?category=shawls` style links from the header/footer |
| Product | `/product/:slug` | Breadcrumb, size + quantity selection, live price total, highlights, trust points, related products |
| About | `/about` | Brand story, values, journey timeline |
| Contact | `/contact` | Help cards + a validated contact form |

All 14 real categories from the original site are here: Shirts, Kurtas, Shawls, Ethnic, Formal, Casual, Winter, Western, Accessories, Jewellery, Bags, Kids, Footwear, Watches — with 28 products, prices in ₹, MRP and discount % (calculated from MRP, not stored twice).

## Project structure

```
src/app/
  core/
    models/product.model.ts      — Product & Category types, discount/price helpers
    services/product.service.ts  — all catalogue data + queries (trending, new, related…)
  shared/components/
    header/          — sticky header, offers marquee, category bar, mobile hamburger menu
    footer/          — footer with shop/company links
    hero/            — full-bleed photo banner with headline, two CTAs and a stats strip
    perks-strip/     — Free Shipping / Easy Returns / Secure Payment / Authentic Products
    category-grid/   — the 14 category photo tiles
    product-card/    — one reusable card (photo, badges, rating, wishlist, price block)
    section-heading/ — consistent section titles with optional "view all" link
    lookbook-banner/ — "The Wedding Edit" editorial banner with two photos
    testimonials/    — customer review cards
    newsletter-cta/  — member signup section with validation
  shared/directives/
    reveal.ts        — scroll-in fade/slide animation (IntersectionObserver)
  pages/
    home/  shop/  product-detail/  about/  contact/
  app.routes.ts      — the five routes + wildcard redirect home
  app.ts / app.html  — root component: header + router-outlet + footer
src/styles.scss      — my design system (colour tokens, type scale, buttons, breakpoints)
```

I used standalone components throughout, and signals for component state (menu open/close, filters, wishlist, quantity). The header, footer and product card are used on every page, so nothing is copy-pasted between pages.

## Design decisions (the short version)

The full analysis is in the assignment's `Website_Analysis.md`. The main calls I made:

- **One strong photo hero instead of a repeating slider.** The original repeated the same text slide four times. I replaced it with a single full-bleed fashion photo, the headline over it, two clear buttons (Shop New Arrivals / Our Kashmir Story) and a stats strip along the bottom. The page flow is also re-organised end to end — categories as photo tiles, bestsellers in a sideways rail, a craft story with a real weaver photo, an editorial lookbook banner and customer testimonials. It is a new layout, not the old one with new colours.
- **Real photos everywhere.** Every product and category has a proper photo (see the note below), cards zoom the photo slightly on hover, and there is a "Quick View" bar and a wishlist heart on every card. Sections fade/slide in gently as you scroll, using a small IntersectionObserver directive I wrote — no animation library.
- **Categories moved into the header area.** On the original site I kept hunting for them. Now they are one tap away on every page, and on mobile they sit behind a hamburger menu plus a scrollable strip.
- **Perks moved up.** Free shipping / returns / secure payment / authenticity now sit right under the hero — trust first, products second.
- **Shop page got real filters.** Category chips, search, a price slider and sorting. With 14 categories, scrolling alone was not working.
- **One card design everywhere.** Same badge positions, same price block (price, MRP strike-through, % off in green), ratings added.
- **Colours and fonts.** Ivory background, deep ink text, one maroon accent for anything clickable or discounted — it fits the Kashmiri craft identity. Playfair Display for headings, Inter for body text. If the fonts cannot load, the site falls back to Georgia/system fonts and still looks fine.

## Responsive approach

Mobile-first SCSS, with the four breakpoints from the brief:

| Device | Width | What changes |
|---|---|---|
| Mobile | 320–767px | Hamburger menu, product grids 2 per row (1 per row under 360px), stacked shop filters |
| Tablet | 768–1023px | Grids 3 per row, perks 2×2, header actions get text labels |
| Laptop | 1024–1439px | Full nav appears, grids 4 per row, shop gets a sticky filter sidebar |
| Desktop | 1440px+ | Same layout, wider container padding, larger hero |

I checked 320px specifically — no horizontal scrolling anywhere (`overflow-x: hidden` on the body as a safety net, and every grid uses flexible tracks).

## A note on the photos

The company did not provide me their product photo library, so the photos on this site are free stock photos (from Unsplash, Pexels and similar free libraries) that I picked to match each product and category — a pashmina still-life for the shawl, a loom photo for the craft story, and so on. The URLs live in the data model (`image` field in `product.service.ts`), so when the real product photos are available, swapping them in is a data change, not a code change. Every image is lazy-loaded (except the hero), has alt text, and if a photo ever fails to load the card quietly falls back to the product's colour tint instead of showing a broken-image box.

## Notes

- No backend: the catalogue lives in `ProductService`, forms validate on the client and confirm in the UI.
- No third-party UI libraries — just Angular, TypeScript and hand-written SCSS, as the brief asked.
- Semantic HTML (header/nav/main/section/article/footer), one `h1` per page, alt/aria labels on interactive elements, and a per-page title through the router.

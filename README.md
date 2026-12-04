# Derycode Store

Laptops, tablets, desktops, monitors, printers and accessories, sold in Uganda.

Live: https://asiimwe3.github.io/derycode-store/

## What this is

A static storefront, no build step, no framework. `catalog.js` holds the products,
`store.js` holds the filters, cart and checkout, `store.css` holds the styling, and
`assets/` holds the photography.

## Prices

Benchmarked against Jumia Uganda and Ugandan dealer listings, checked December 2026.
Prices are indicative: stock and the final price are confirmed by phone or WhatsApp
before dispatch. Update `catalog.js` when the market moves.

## Photography

Fifteen studio product photographs in `assets/`, one per product line, compressed to
WebP (about 20 KB each). They illustrate the class of machine rather than the exact
unit, and every order is confirmed against the real item before payment.

## Orders

The cart hands off to WhatsApp (+256 762 306 675) with the full order written out.
Payment on delivery in Kampala. Free delivery above UGX 1,500,000.

## Deploy

Push to `main`. `.github/workflows/deploy.yml` publishes to GitHub Pages.

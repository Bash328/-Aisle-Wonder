# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS/JS, no framework (user's choice). The ten wedding designs live in `designs/` as standalone HTML files.

## Users

Engaged couples anywhere in the world, usually in the months after the engagement, comparing ways to tell guests about their wedding and collect RSVPs. They arrive from social media videos, search, or a planner's recommendation, mostly on phones. Secondary: wedding planners and stationers who might refer couples.

## Product Purpose

Aisle & Wonder is a done-for-you studio that makes interactive wedding websites. The couple picks one of the studio's signature designs (or commissions a new one), sends their details, and receives a finished site for their guests: story, day schedule, travel, and RSVP built into the design's interaction. The storefront's job is to let a couple see their own names and date inside each design within seconds, so they want it, then order.

Success for the storefront: a visitor personalises a preview, explores at least one design end to end, and requests a site.

## Positioning

Free builders (Joy, Zola, The Knot) give every couple the same templates; bespoke studios cost thousands. Aisle & Wonder sells a finished interactive world per wedding, where the RSVP itself is the experience (a planted flower, a lit candle, a thrown paper plane), made for the couple rather than assembled by them.

## Operating Context

- Worldwide: no single country, currency, or language assumed.
- Done-for-you: the studio builds each site; couples do not use an editor.
- The storefront is a calm frame; the interactive wow belongs to the designs being sold (user decision).

## Capabilities and Constraints

- Ten signature designs are finished and ready to sell: The Red Thread, The Garden of Yes, Side A / Side B, By Candlelight, Two Inks, Par Avion, The Pop-up Book, The Lovers' Deck, The Wrong Train, Sparklers. These ten hang in the 3D walk and in the collection.
- Newer designs hang in the collection only (rooms Keepsakes, At the party, and Wishes and promises), not in the 3D walk: Sealed with Love, The Music Box, The Glitter Globe, The Polaroid Wall, The Wedding Cake, The Long Table, Love Locks, A Thousand Cranes, The Dandelion, Written in the Stars.
- In the storefront, designs show sample content (Ana & Leo, 18 September 2027, Sintra) and keep a visitor's reply only in their browser.
- An order becomes a couple's site with `node tools/new-site.mjs <design> <slug> "<name A>" "<name B>" <YYYY-MM-DD> ["<choices>"]`: it copies the design to `/<slug>/`, writes in their names and date (and the choices the order lists, made in the storefront's Make it yours: which box, porcelain couple, key or stamp), registers the site with the backend (`worker/`, Cloudflare D1) and prints the guests' link and the couple's private guest-list link (`guests.html`). The studio then rewrites the sample story, schedule and venue and pushes. Guests see each other's replies; the sample notes disappear.
- A privacy notice (`privacy.html`) is linked from the order form, the storefront footer and every couple's site.
- Tiers confirmed for display: Signature $299 (an existing design with the couple's details) and Bespoke from $1,500 (a new design from the couple's story). Currency handling for other countries is undecided.
- Order requests from the storefront go into the `orders` table of the same database (read them in the Cloudflare dashboard); nobody is notified by email yet. No payments or accounts.
- Undecided: turnaround time, languages offered, hosting duration, add-on prices, domain availability for the name.

## Brand Commitments

- Name: Aisle & Wonder (chosen by the user; trademark and domain availability not yet checked).

## Evidence on Hand

- The twenty designs in `designs/`.
- No customers, testimonials, reviews, press, or sales figures exist. None may be invented.

## Product Principles

1. The couple sees themselves first: personalisation happens before any selling.
2. The designs are the show; the storefront frames them and gets out of the way.
3. Honest and plain about price, what's included, and what happens after ordering.
4. Works on a phone first; every design preview must be explorable on a small screen.

## Accessibility & Inclusion

WCAG 2.2 AA for the storefront. Names of any length, script, and order; couples of any genders; dates optional (many couples haven't set one).

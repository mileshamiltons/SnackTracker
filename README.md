# Snack Tracker

A web app for discovering, reviewing, and tracking limited-time snacks and beverages. Search for products, rate them, leave reviews, check nutrition info, and see what the community thinks — all before a snack disappears from shelves.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [External Data](#external-data)
- [Possible Future Changes](#possible-future-changes)
- [Retrospective](#retrospective)

---

## Project Overview

Snack Tracker helps users decide whether a limited-time product is worth trying before it's gone. Users can search for snacks and drinks, see ratings and reviews from other users, check nutritional information, and keep track of what they've tried or want to try.

---

## Features

### User Features
- Create an account or sign in with Google
- Search for snacks and drinks
- View nutritional information
- Rate products from 1 to 5 stars
- Write and read reviews
- Mark snacks as tried or want to try
- Follow other users
- Activity feed — see what people you follow are trying and reviewing
- View trending and recently added snacks

### Admin Features
- Remove snacks from the database (deletes all associated reviews too)
- Manage inappropriate reviews

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React + Vite |
| Backend | Node.js + Express |
| Database | MongoDB Atlas |
| Auth | JWT (httpOnly cookies) + Google OAuth via Passport.js |
| Snack Data | Open Food Facts API |

---

## External Data

Snack Tracker pulls product names, brand names, images, and nutrition facts primarily from the [Open Food Facts API](https://world.openfoodfacts.org/) — a free, community-run food database. Because OFF can be unreliable, the app uses a three-tier fallback when loading the home page:

1. **Open Food Facts** — fetches popular US snacks with images (preferred, has photos)
2. **Database cache** — if OFF is down, serves whatever was already stored from a previous successful fetch
3. **USDA FoodData Central + UPCitemdb** — last resort; USDA provides nutrition data for known US branded foods, and UPCitemdb is used to look up product images by UPC barcode

When a user loads the home page, results are stored in memory for one hour before the app checks for fresh data again — this cache makes repeat loads noticeably faster.

Search results aren't cached the same way since every query is different. Once a user clicks into a specific snack, that product is saved permanently in the database so future lookups are instant.

---

## Possible Future Changes

These are options that came up during development but weren't added yet.

### Switch to Nutritionix API
Nutritionix is a commercial food database focused on US products. It has official brand photos and reliable uptime. The free tier allows 500 API calls per day, which is enough for early-stage use. This would be worth considering if Open Food Facts continues to have outages or if image quality becomes a priority.

### Switch to USDA FoodData Central
The USDA offers a completely free API with no daily call limits. It has accurate nutrition data for US branded foods. The downside is that it doesn't provide product images, so snack cards would have no photos unless another image source was added alongside it.

### Cache Search Results
Right now every search sends a new request to the Open Food Facts API. Adding a short cache for common searches would reduce load times and API usage. This would matter more if the app ever had a significant number of users.

### User-Submitted Snacks
Right now every snack in the app comes from an external API. There's no way for a user to manually add a snack that isn't in Open Food Facts or the USDA database — which is a real gap since a lot of limited-time or regional snacks aren't well represented in either. Adding a submission form where users could enter a name, brand, and upload a photo would make the app much more useful for niche or hard-to-find products. Ideally admin would review and approve submissions before they go live to keep the data clean.

---

## Retrospective

### Risks Going In

The biggest risk from the start was relying on a free, community-run API for core functionality. Open Food Facts is maintained by volunteers and has no service level agreement — there's no guarantee it'll be available at any given moment. For a school project that's acceptable, but it wouldn't be for a real product.

A second risk was data quality. Open Food Facts is open to contributions from anyone, which means some entries are incomplete, duplicated, or from outside the US even when a US filter is applied. The app handles this with a deduplication step and a country filter, but the filter depends on the API working correctly and products being tagged properly, which isn't always the case.

A third risk was performance. Fetching from an external API on every page load adds latency the app can't control. Early builds had noticeable loading delays on the home page because no caching was in place.

### Problems Encountered

Working with food APIs in general turned out to be one of the bigger challenges of this project. A lot of them were just down or unreliable at random times. Some products that showed up in search results didn't actually have images attached — the API would return an entry but the image field would be empty or point to a broken URL, so snack cards would just show nothing. On top of that, some products in the database simply don't exist anymore. They've been discontinued or pulled from shelves, but old entries stick around in Open Food Facts because it's community-maintained and no one has removed them. That made it hard to guarantee that what the app shows is something a user can actually go buy.

During development, Open Food Facts also returned a 503 error, meaning their server was temporarily unavailable. When that happened, the app fell back to whatever was already stored in the database. At the time, the database had old entries from before the US country filter was added, so the home page was showing international brands instead of American ones. That got fixed by clearing out database entries that had no associated reviews.

The loading time issue was real too. Every visit to the home page triggered a fresh API call, which added one to two seconds of wait time. Switching to an in-memory cache that holds results for one hour brought repeat loads down to under 10 milliseconds.

There was also a stretch where the app was switched over to the USDA FoodData Central API to solve the speed and reliability problem. USDA is faster and more stable, but it doesn't provide product images at all. Since images are a big part of the user experience, the app was switched back to Open Food Facts with the caching fix applied instead.

### How Problems Were Handled

The loading time problem was solved by adding a cache. On the first request after the server starts or after an hour passes, the app fetches from Open Food Facts and stores the results in memory. Every request after that returns the stored results instantly until the hour is up.

The data quality problem was partially solved by adding deduplication logic that checks for products with the same name and brand before adding them to the results. The US country filter was already in the API query but still depends on Open Food Facts being available and products being properly tagged.

The 503 outage problem was handled by the existing fallback, which returns whatever is in the database when the external API fails. The old international data was removed manually so future fallbacks would either return nothing or return properly filtered US snacks from a previous successful fetch.

### What Could Have Been Done Better

The choice to rely on a single free API for all product data was the main thing that could've been approached differently. Building in a secondary data source from the beginning, even just as a fallback, would have made the app way more resilient. For example, the USDA API could supply nutrition data when Open Food Facts is down, even without images.

The database also should have been seeded with a small set of known US snacks early on. That way the fallback would always have something useful to show instead of either international products or nothing at all.

Adding a brief cache for search results is something that was identified as a future improvement but not done yet. For now every search hits the API directly, which means search speed depends entirely on Open Food Facts being responsive.

Overall the project handled its core requirements. Users can search, review, and track snacks. The main lesson from this phase is that external dependencies need backup plans, and that even "free" APIs come with real costs in reliability, data completeness, and image availability. Performance issues are also easier to fix early than after the rest of the app is built around them.

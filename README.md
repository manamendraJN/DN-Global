# DN Global website

Website for DN Global Companies (Pvt) Ltd: AC sales, installation, repair and service in Colombo, Sri Lanka.

A direct site: visitors see what DN Global does and can WhatsApp or call straight away.
Built with Astro 7 and Tailwind CSS 4. Static pages, very little JavaScript.

## Run it

You need Node.js 22.23.4 or newer.

```bash
npm install        # once
npm run dev        # work on it at http://localhost:4321
npm run build      # make the final site in the dist/ folder
npm run preview    # look at the final site before uploading
npm run check      # check for code errors
```

## Change text, prices and contact details

Almost everything is in one file: **`src/content/site.ts`**.
Anything in `[square brackets]` is a placeholder. Replace it with the real detail and save.
Placeholders are never sent to Google as facts. They are left out of the business info until they are real.

## Placeholders to replace

| What | Where |
|---|---|
| Phone number | `site.ts` → `phone` |
| WhatsApp number (country code, e.g. 9477…) | `site.ts` → `whatsapp` |
| Email | `site.ts` → `email` |
| Opening hours (short line and full table) | `site.ts` → `hoursShort`, `hours` |
| Google Maps link (optional) | `site.ts` → `mapUrl`. It now searches Maps for the address. If the pin lands in the wrong place, paste the business's own Maps link (Share → Copy link) |
| Google reviews link and rating line | `site.ts` → `reviewsUrl`, `reviewsSummary` |
| Warranty details | `site.ts` → `warranty` |
| Price for each service, and what it includes | `site.ts` → each service's `price` and `priceNote` |
| How often to service an AC | `site.ts` → AC service → `listNote` |
| AC types, brands, sizes and prices you sell | `site.ts` → `products`, and the intro line in `src/pages/new-acs.astro` |
| Web address (domain) | `astro.config.mjs` → `SITE_URL` (turns on the sitemap and full share links) |
| Photos | See below |

Also check the spelling of the company name: "DN Global Companies (Pvt) Ltd".

## Photos

### Temporary AI-made photos (replace before launch)

The client has not sent photos yet, so the four service photos (top-of-page slats and the top of each service page) were **made with an AI image tool (Canva)**.
They only show the kind of work. They are **not** DN Global's team, showroom or jobs, so swap them for real photos before the site goes live.

| Service | File | Shows |
|---|---|---|
| New ACs | `src/assets/photos/new-acs.jpg` | AC shop with split ACs on the wall and boxed units on the floor |
| Before and after (Home page) | `src/assets/photos/before.jpg`, `after.jpg` | The same AC with dusty filters, then clean filters |
| Installation | `src/assets/photos/installation.jpg` | Technician fitting a split AC on a living room wall |
| AC repair | `src/assets/photos/repair.jpg` | Technician testing an open AC's circuit board with a multimeter |
| AC service | `src/assets/photos/service.jpg` | Technician cleaning an AC coil with a cleaning bag fitted |

To replace one: save the real photo over the file with the same name (JPG, at least 1600px wide), then update its `alt` text in `src/content/site.ts` (in each service's `photo`).
If the important part gets cropped, change `focus` (desktop) or `focusPhone` (phones) there: `"50% 50%"` is the centre, `"20% 50%"` keeps the left side.
The site makes small AVIF and WebP copies by itself.

### Still placeholders (on purpose)

These spots show a labelled box with a line drawing, because a made-up photo would say something untrue:

- One photo for each AC you sell (New ACs page): a stock photo would show a model or brand you may not stock
- Optional: the showroom front

When these arrive, put them in `src/assets/photos/` and replace the `PlaceholderArt` boxes with `ServicePhoto` or Astro's `<Image>`, with alt text.
The before and after slider shows an AI-made example, marked "Sample". When the client has a real pair (the same AC or filter, same angle and light, before and after one of their services), save them as `before.jpg` and `after.jpg`, then remove the "Sample" tag in `src/components/Proof.astro`.

## Map

Until the address is known, the map is a drawn placeholder (`src/components/Showroom.astro`).
Once it is known, replace it with a Google Maps embed (`loading="lazy"`) or keep the drawing and the "Get directions" button.

## Upload (hosting)

Cloudflare Pages or Netlify, both free:

- Build command: `npm run build`
- Output folder: `dist`
- Node version: set the `NODE_VERSION` setting to `24`

## Files

- `src/content/site.ts`: all text and details
- `src/components/`: one file per section (`Hero`, `ServiceAccordion`, `ServicesList`, `Proof`, `BeforeAfter`, `Showroom`, `ContactBand`, `ServicePage`, `ServicePhoto`, `Header`, `Footer`, `PhoneBar`)
- `src/pages/`: Home, New ACs, AC installation, AC repair, AC service, Contact, 404
- `src/assets/photos/`: the service photos (temporary AI-made photos for now)
- `src/styles/global.css`: colours, fonts and sizes (design tokens)
- `public/`: favicon, app icon, share image (`og-image.png`)
- `themes.html` and `hero-demo.html` in the main folder were used to choose the colours and approve the top-of-page effect.
  They are not part of the website and can be deleted.

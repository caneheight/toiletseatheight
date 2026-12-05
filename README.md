# toiletseatheight

Large-print (18px+ WCAG AAA contrast) raised toilet seat height calculator, Round vs. Elongated bowl shape detector, and side-by-side product review guide for seniors, caregivers, and post-op hip or knee replacement recovery.

## Ergonomic & OT Sizing Rules (`src/lib/calculator.mjs`)

1. **ADA 17"–19" Target Comfort Band & Post-Op Elevation:**
   Estimates popliteal-adjusted seat height (`standingHeightIn × 0.276`) and adds `+1.5"` for hip or knee replacement recovery so seated hips stay above knees (`>90°` hip angle). Snaps the needed lift to standard riser heights (`2"`, `3.5"`, `4"`, `5"`).
2. **Round vs. Elongated Bowl Auto-Detection:**
   Measures bolt-to-front-rim length: `≤ 17.25"` maps to **Round (~16.5")** and `> 17.25"` maps to **Elongated (~18.5")**.
3. **Armrest, Hinged Seat & Weight Capacity Screening:**
   Matches hinged under-seat risers to shared family bathrooms, requires armrests or stand-alone safety frames for post-op recovery, and flags standard 300–350 lb units when user weight calls for a 520 lb frame or 1,000 lb bolted seat.

## Local Development

```bash
npm test
npm run build
npm run dev
```

To build with an Amazon Associate tag locally:

```bash
AMAZON_AFFILIATE_TAG=yourtag-20 npm run build
```

## GitHub Pages Deployment

No affiliate tag is hardcoded in source files. `.github/workflows/deploy.yml` injects `vars.AMAZON_AFFILIATE_TAG` at build time:

1. Enable **Settings → Pages → Source: GitHub Actions**.
2. Set Repository Variable `AMAZON_AFFILIATE_TAG` under **Settings → Secrets and variables → Actions → Variables**.
3. Push to `main`.

## Disclosure & License

- **Affiliate Disclosure:** As an Amazon Associate I earn from qualifying purchases.
- **License:** [MIT](./LICENSE)

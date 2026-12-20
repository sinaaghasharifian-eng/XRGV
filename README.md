# XRGV — Stellar Token Website (Cloudflare Pages Package)

Ready-to-deploy static website and SEP-1 `stellar.toml` token manifest for **XRGV** on the Stellar blockchain.

- **Target URL:** `https://xrgv.pages.dev/`
- **Issuer Public Key:** `GDGUVQ7LWTMBBASDSPYTVQQ4T43CTCLCM3R4O53SJZVNRGVSCTN6XRGV`
- **Trading Link:** `https://stellarterm.com/`
- **Token Manifest:** `https://xrgv.pages.dev/.well-known/stellar.toml`
- **Token Logo:** `https://xrgv.pages.dev/assets/xrgv-logo.png` (512×512 px circular transparent PNG, ~196 KB)

## Folder Structure

```text
/
├── index.html                  # Main single-page website
├── styles.css                  # Dark PCB theme, zoom transitions & responsive layout
├── script.js                   # Live electronic circuit flow + cursor electric sparks
├── _headers                    # Cloudflare Pages CORS & Content-Type rules for stellar.toml
├── _redirects                  # Convenience redirect from /stellar.toml
├── assets/
│   ├── xrgv-logo.png           # Circular XRGV chipset logo (512x512 RGBA PNG, ~196 KB)
│   └── circuit-bg.jpg          # Dark motherboard / GPU PCB background texture
└── .well-known/
    └── stellar.toml            # SEP-1 compliant Stellar token manifest
```

## Deploy to Cloudflare Pages

1. Go to the [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Upload assets**.
2. Name the project **`xrgv`** so it deploys directly to `https://xrgv.pages.dev/`.
3. Upload the contents of this archive (ensure `index.html`, `_headers`, and `.well-known/stellar.toml` are at the root).
4. After deployment, verify these live URLs:
   - `https://xrgv.pages.dev/`
   - `https://xrgv.pages.dev/.well-known/stellar.toml` (confirm it returns `Access-Control-Allow-Origin: *`)
   - `https://xrgv.pages.dev/assets/xrgv-logo.png`

## Link Your Stellar Issuer Account to `xrgv.pages.dev`

To allow Stellar wallets and exchanges like StellarTerm to automatically discover your `stellar.toml` manifest, set the **Home Domain** of your issuing account (`GDGUVQ7LWTMBBASDSPYTVQQ4T43CTCLCM3R4O53SJZVNRGVSCTN6XRGV`) to:

```text
xrgv.pages.dev
```

(No `https://` or trailing slash.) You can do this via Stellar Laboratory (`Set Options` → `Home Domain`).

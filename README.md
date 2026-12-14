# Munk Byg ApS – munkbyg.dk

Ny, hurtig og mobilvenlig hjemmeside for Munk Byg ApS, bygget i ren HTML, CSS og JavaScript.
Ingen WordPress, ingen plugins og intet build-trin. Samme logo, farver, billeder og tekster som den tidligere side.

## Struktur

```
index.html                          Forside (hero, ydelser, om os, projekter, tilbud)
projekter/index.html                Oversigt over projekter
kratvej-58-vejers-nordstrand/       Projektside med galleri
tane-hedevej-15/                    Projektside med galleri
cookiepolitik/index.html            Cookiepolitik (siden sætter ingen cookies)
404.html                            Side ved ukendt adresse
assets/css/style.css                Al styling (farver øverst i :root)
assets/js/main.js                   Menu, slideshow, galleri, formular
assets/img/                         Logoer og billeder (WebP i flere størrelser)
assets/fonts/                       Montserrat og Lato (hostet selv, ingen Google-cookies)
_headers, _redirects                Cloudflare Pages-indstillinger
```

Projektsiderne ligger på de samme adresser som på den gamle WordPress-side, så eksisterende links virker stadig.

## Se siden lokalt

```bash
python3 -m http.server 8080
# åbn http://localhost:8080
```

(Siden bruger stier der starter med `/`, så den skal åbnes via en server og ikke ved at dobbeltklikke på filen.)

## Deploy på Cloudflare Pages

1. Log ind på Cloudflare → **Workers & Pages** → **Create** → fanen **Pages** → **Connect to Git**.
2. Vælg repoet `MunkByg` og branchen `main`.
3. Build-indstillinger:
   - **Framework preset:** None
   - **Build command:** *(tom)*
   - **Build output directory:** `/`
4. Klik **Save and Deploy**. Siden ligger nu på `https://<projektnavn>.pages.dev`.
5. Domæne: åbn projektet → **Custom domains** → **Set up a custom domain** → `munkbyg.dk` (og evt. `www.munkbyg.dk`).
   Ligger domænet allerede i Cloudflare, sættes DNS op automatisk. Ellers følg Cloudflares vejledning for DNS-records.

Hver gang der pushes til `main`, udgiver Cloudflare automatisk den nye version.

## Tilbudsformularen (Resend)

Formularen sender til `/api/kontakt`, som er en Cloudflare Pages Function (`functions/api/kontakt.js`).
Den sender mailen via [Resend](https://resend.com) til `info@munkbyg.dk` med kundens e-mail som "svar til".

Opsætning:

1. **Resend → Domains → Add domain:** `munkbyg.dk`. Læg de viste DNS-records (MX/TXT for SPF og DKIM) ind der, hvor domænets DNS ligger, og vent på "Verified".
2. **Resend → API Keys:** opret en nøgle med "Sending access".
3. **Cloudflare → Workers & Pages → munkbyg → Settings → Variables and Secrets** (Production):
   - `RESEND_API_KEY` = nøglen (som *Secret*). `RESEND_API` virker også.
   - valgfrit `MAIL_FROM` = `Munk Byg <kontakt@munkbyg.dk>` (standard)
   - valgfrit `MAIL_TO` = `info@munkbyg.dk` (standard, flere adresser adskilles med komma)
   - valgfrit `SEND_CONFIRMATION` = `true` hvis kunden også skal have en kvittering
4. Lav et nyt deploy (Deployments → Retry deployment), da nye variabler først virker efter næste deploy.

**Spam-beskyttelse (Cloudflare Turnstile):** Site key står i `data-turnstile-sitekey` på formularen.
Secret key lægges som `TURNSTILE_SECRET_KEY` (Secret) i Pages-variablerne. Funktionen tjekker tokenet hos
Cloudflare før mailen sendes. Uden secret springes tjekket over. Turnstile-widgetten skal have både
`munkbyg.dk`, `www.munkbyg.dk` og `munkbyg.pages.dev` som hostnames.

Hvis funktionen ikke er sat op eller fejler, falder formularen automatisk tilbage til at åbne kundens mailprogram.
Fejl kan ses under Cloudflare → projektet → Functions → Real-time logs.

## Cookies og tracking (GTM, Google Ads, Meta Pixel)

`assets/js/consent.js` er et selvhostet cookie-banner med Google Consent Mode v2.
Uden ID'er sætter siden ingen cookies, og banneret vises ikke.

Sådan slår du tracking til – ret toppen af `assets/js/consent.js` og push til main:

```js
gtmId: "GTM-XXXXXXX",        // Google Tag Manager
metaPixelId: "123456789012", // Meta Pixel
```

- Banneret ("Afvis alle" / "Tilpas" / "Accepter alle", lige synlige) vises så automatisk ved første besøg.
- Alt er afvist som standard. GTM indlæses med Consent Mode, så Google-tags selv respekterer valget.
  Læg GA4 og Google Ads-tags i GTM (Google-tags har indbygget Consent Mode). Andre tags i GTM
  kan bruge eventet `samtykke_opdateret` og variablerne `samtykke_statistik` / `samtykke_marketing`.
- Meta Pixel indlæses kun, hvis besøgende accepterer marketing. Læg den derfor ikke også i GTM.
- Valget gemmes i 12 måneder. Hæv `version` for at spørge alle igen.
- "Cookie-indstillinger" i footeren og på /cookiepolitik/ åbner banneret igen.
- Husk at opdatere /cookiepolitik/ hvis du tilføjer andre værktøjer end Google Analytics, Google Ads og Meta.

## Tilføj et nyt projekt

1. Læg billeder i `assets/img/projekter/` som WebP i to bredder: `navn-1-1600.webp` og `navn-1-800.webp` osv.
2. Kopiér en af projektmapperne (fx `tane-hedevej-15/`), omdøb den og ret titel, sted og billeder.
3. Tilføj et kort i `projekter/index.html` (og evt. forsiden) og en linje i `sitemap.xml`.

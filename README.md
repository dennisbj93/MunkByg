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

## Tilbudsformularen

Som standard åbner formularen besøgendes mailprogram med en færdigudfyldt mail til `info@munkbyg.dk`.
Vil du hellere have, at beskeden sendes direkte fra siden, så opret en gratis formular hos f.eks.
[Formspree](https://formspree.io) eller [Web3Forms](https://web3forms.com) og indsæt deres URL i
`data-endpoint=""` på `<form id="tilbud-form">` i HTML-filerne. Så sendes formularen med det samme,
og der vises en tak-besked på siden.

## Tilføj et nyt projekt

1. Læg billeder i `assets/img/projekter/` som WebP i to bredder: `navn-1-1600.webp` og `navn-1-800.webp` osv.
2. Kopiér en af projektmapperne (fx `tane-hedevej-15/`), omdøb den og ret titel, sted og billeder.
3. Tilføj et kort i `projekter/index.html` (og evt. forsiden) og en linje i `sitemap.xml`.

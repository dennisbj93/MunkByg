/* ==========================================================================
   Munk Byg – cookie-samtykke (selvhostet, ingen tredjepart)
   Understøtter Google Consent Mode v2, Google Tag Manager og Meta Pixel.

   SÅDAN TILFØJER DU TRACKING:
   Udfyld ID'erne herunder og push til main. Banneret vises automatisk,
   så snart mindst ét ID er udfyldt. Uden ID'er sætter siden ingen cookies,
   og der vises intet banner.
   ========================================================================== */
(function () {
  "use strict";

  var CONFIG = {
    gtmId: "",          // fx "GTM-ABC1234"  (Google Tag Manager / GA4 / Google Ads)
    metaPixelId: "",    // fx "123456789012345" (Meta/Facebook Pixel)
    version: 1,         // hæv tallet for at bede alle om samtykke igen
    maxAgeDays: 365     // samtykke fornyes efter et år
  };

  var KEY = "munkbyg-samtykke";
  var trackingEnabled = !!(CONFIG.gtmId || CONFIG.metaPixelId);

  /* ---------- Google Consent Mode v2: alt afvist som standard ---------- */
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;
  gtag("consent", "default", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
    functionality_storage: "granted",
    security_storage: "granted",
    wait_for_update: 500
  });
  gtag("set", "ads_data_redaction", true);
  gtag("set", "url_passthrough", false);

  /* ---------- Gemt valg ---------- */
  function read() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY) || "null");
      if (!c || c.v !== CONFIG.version) return null;
      if (Date.now() - c.t > CONFIG.maxAgeDays * 864e5) return null;
      return c;
    } catch (e) { return null; }
  }
  function save(statistik, marketing) {
    var c = { v: CONFIG.version, t: Date.now(), statistik: !!statistik, marketing: !!marketing };
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {}
    return c;
  }

  /* ---------- Anvend samtykke ---------- */
  var gtmLoaded = false, pixelLoaded = false;
  function apply(c) {
    gtag("consent", "update", {
      analytics_storage: c.statistik ? "granted" : "denied",
      ad_storage: c.marketing ? "granted" : "denied",
      ad_user_data: c.marketing ? "granted" : "denied",
      ad_personalization: c.marketing ? "granted" : "denied"
    });
    window.dataLayer.push({ event: "samtykke_opdateret", samtykke_statistik: c.statistik, samtykke_marketing: c.marketing });

    // GTM indlæses altid når der er et ID – Consent Mode styrer hvad tags må
    if (CONFIG.gtmId && !gtmLoaded) {
      gtmLoaded = true;
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      var s = document.createElement("script");
      s.async = true;
      s.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(CONFIG.gtmId);
      document.head.appendChild(s);
    }

    // Meta Pixel indlæses kun ved samtykke til marketing
    if (CONFIG.metaPixelId) {
      if (c.marketing && !pixelLoaded) {
        pixelLoaded = true;
        /* eslint-disable */
        !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,"script","https://connect.facebook.net/en_US/fbevents.js");
        /* eslint-enable */
        window.fbq("consent", "grant");
        window.fbq("init", CONFIG.metaPixelId);
        window.fbq("track", "PageView");
      } else if (!c.marketing && window.fbq) {
        window.fbq("consent", "revoke");
      }
    }
  }

  var current = read();
  if (trackingEnabled && current) apply(current);
  else if (CONFIG.gtmId) apply({ statistik: false, marketing: false });

  /* ---------- Banner ---------- */
  function buildBanner() {
    var el = document.createElement("div");
    el.className = "consent";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "false");
    el.setAttribute("aria-labelledby", "consent-title");
    el.innerHTML =
      '<div class="consent__box">' +
        '<h2 id="consent-title" class="consent__title">Vi passer på dine data</h2>' +
        '<p class="consent__text">Vi vil gerne bruge cookies til statistik og til at vise relevante annoncer. ' +
        'Det sker kun, hvis du siger ja. Du kan altid ændre dit valg under „Cookie-indstillinger“ nederst på siden. ' +
        '<a href="/cookiepolitik/">Læs cookiepolitik</a></p>' +
        '<div class="consent__options" hidden>' +
          '<label class="consent__opt"><input type="checkbox" checked disabled><span><strong>Nødvendige</strong>Får siden til at virke og husker dit valg. Altid aktive.</span></label>' +
          '<label class="consent__opt"><input type="checkbox" name="statistik"><span><strong>Statistik</strong>Anonym måling af, hvordan siden bruges (fx Google Analytics).</span></label>' +
          '<label class="consent__opt"><input type="checkbox" name="marketing"><span><strong>Marketing</strong>Måling og visning af annoncer hos Google og Meta (Facebook/Instagram).</span></label>' +
        "</div>" +
        '<div class="consent__actions">' +
          '<button type="button" class="consent__btn" data-c="afvis">Afvis alle</button>' +
          '<button type="button" class="consent__btn" data-c="tilpas">Tilpas</button>' +
          '<button type="button" class="consent__btn" data-c="gem" hidden>Gem valg</button>' +
          '<button type="button" class="consent__btn" data-c="accepter">Accepter alle</button>' +
        "</div>" +
      "</div>";

    var opts = el.querySelector(".consent__options");
    var stat = el.querySelector('input[name="statistik"]');
    var mark = el.querySelector('input[name="marketing"]');
    if (current) { stat.checked = current.statistik; mark.checked = current.marketing; }

    function done(s, m) {
      current = save(s, m);
      apply(current);
      el.classList.remove("is-open");
      setTimeout(function () { el.remove(); }, 400);
    }
    el.addEventListener("click", function (e) {
      var b = e.target.closest("[data-c]");
      if (!b) return;
      var a = b.getAttribute("data-c");
      if (a === "accepter") done(true, true);
      if (a === "afvis") done(false, false);
      if (a === "gem") done(stat.checked, mark.checked);
      if (a === "tilpas") {
        opts.hidden = false;
        b.hidden = true;
        el.querySelector('[data-c="gem"]').hidden = false;
      }
    });
    return el;
  }

  function openBanner(showOptions) {
    var old = document.querySelector(".consent");
    if (old) old.remove();
    var el = buildBanner();
    document.body.appendChild(el);
    if (showOptions) el.querySelector('[data-c="tilpas"]').click();
    requestAnimationFrame(function () { el.classList.add("is-open"); });
  }

  function init() {
    // Links/knapper med data-cookie-settings åbner indstillingerne igen
    document.querySelectorAll("[data-cookie-settings]").forEach(function (a) {
      if (!trackingEnabled) { a.hidden = true; return; }
      a.addEventListener("click", function (e) { e.preventDefault(); openBanner(true); });
    });
    if (trackingEnabled && !current) openBanner(false);
  }

  window.munkbygCookies = { open: function () { openBanner(true); }, config: CONFIG };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

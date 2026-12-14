/* Munk Byg ApS – lille, afhængighedsfri JavaScript */
(function () {
  "use strict";

  var doc = document.documentElement;
  doc.classList.remove("no-js");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Header: solid baggrund når man scroller ---------- */
  var header = document.querySelector(".site-header");
  var fab = document.querySelector(".call-fab");
  function onScroll() {
    var y = window.scrollY;
    if (header) header.classList.toggle("is-solid", y > 40 || header.hasAttribute("data-solid"));
    if (fab) fab.classList.toggle("is-visible", y > 500);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Mobilmenu ---------- */
  var toggle = document.querySelector(".nav-toggle");
  if (toggle) {
    var closeNav = function () {
      doc.classList.remove("nav-open");
      toggle.setAttribute("aria-expanded", "false");
    };
    toggle.addEventListener("click", function () {
      var open = doc.classList.toggle("nav-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.querySelectorAll(".nav a").forEach(function (a) {
      a.addEventListener("click", closeNav);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeNav();
    });
  }

  /* ---------- Hero-slideshow (fade + Ken Burns) ---------- */
  var slides = document.querySelectorAll(".hero__slide");
  var dotsWrap = document.querySelector(".hero__dots");
  if (slides.length > 1) {
    var current = 0;
    var timer;
    var dots = [];
    if (dotsWrap) {
      slides.forEach(function (_, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.setAttribute("aria-label", "Vis billede " + (i + 1));
        b.addEventListener("click", function () { go(i); restart(); });
        dotsWrap.appendChild(b);
        dots.push(b);
      });
    }
    var go = function (i) {
      slides[current].classList.remove("is-active");
      current = (i + slides.length) % slides.length;
      var img = slides[current].querySelector("img");
      if (img && img.loading === "lazy") img.loading = "eager";
      slides[current].classList.add("is-active");
      dots.forEach(function (d, n) { d.setAttribute("aria-current", n === current ? "true" : "false"); });
    };
    var restart = function () {
      clearInterval(timer);
      if (!reduceMotion) timer = setInterval(function () { go(current + 1); }, 6000);
    };
    go(0);
    restart();
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) clearInterval(timer); else restart();
    });
  }

  /* ---------- Fade-in ved scroll ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("is-in");
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- Galleri-lightbox ---------- */
  var galleryLinks = Array.prototype.slice.call(document.querySelectorAll(".gallery a"));
  if (galleryLinks.length) {
    var icon = function (d) {
      return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
    };
    var lb = document.createElement("div");
    lb.className = "lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Billedgalleri");
    lb.innerHTML =
      '<img alt="">' +
      '<button type="button" class="lightbox__close" aria-label="Luk">' + icon("M6 6l12 12M18 6L6 18") + "</button>" +
      '<button type="button" class="lightbox__prev" aria-label="Forrige billede">' + icon("M15 5l-7 7 7 7") + "</button>" +
      '<button type="button" class="lightbox__next" aria-label="Næste billede">' + icon("M9 5l7 7-7 7") + "</button>" +
      '<div class="lightbox__count"></div>';
    document.body.appendChild(lb);
    var lbImg = lb.querySelector("img");
    var lbCount = lb.querySelector(".lightbox__count");
    var idx = 0;
    var lastFocus = null;

    var show = function (i) {
      idx = (i + galleryLinks.length) % galleryLinks.length;
      var a = galleryLinks[idx];
      lbImg.src = a.href;
      lbImg.alt = (a.querySelector("img") || {}).alt || "";
      lbCount.textContent = idx + 1 + " / " + galleryLinks.length;
      // forudindlæs næste billede
      var next = galleryLinks[(idx + 1) % galleryLinks.length];
      new Image().src = next.href;
    };
    var open = function (i) {
      lastFocus = document.activeElement;
      show(i);
      lb.classList.add("is-open");
      doc.style.overflow = "hidden";
      lb.querySelector(".lightbox__close").focus();
    };
    var close = function () {
      lb.classList.remove("is-open");
      doc.style.overflow = "";
      if (lastFocus) lastFocus.focus();
    };

    galleryLinks.forEach(function (a, i) {
      a.addEventListener("click", function (e) { e.preventDefault(); open(i); });
    });
    lb.querySelector(".lightbox__close").addEventListener("click", close);
    lb.querySelector(".lightbox__prev").addEventListener("click", function () { show(idx - 1); });
    lb.querySelector(".lightbox__next").addEventListener("click", function () { show(idx + 1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("is-open")) return;
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") show(idx - 1);
      if (e.key === "ArrowRight") show(idx + 1);
    });
    // swipe på mobil
    var startX = null;
    lb.addEventListener("touchstart", function (e) { startX = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
      startX = null;
    });
  }

  /* ---------- Tilbudsformular ---------- */
  var form = document.querySelector("#tilbud-form");
  if (form) {
    var msg = form.querySelector("textarea");
    var counter = form.querySelector(".field__count");
    var status = form.querySelector(".form__status");
    var updateCount = function () {
      if (counter) counter.textContent = msg.value.length + " / " + msg.maxLength;
    };
    msg.addEventListener("input", updateCount);
    updateCount();

    var setStatus = function (text, isError) {
      status.hidden = false;
      status.textContent = text;
      status.classList.toggle("is-error", !!isError);
    };

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var data = new FormData(form);
      if (data.get("website")) return; // spam-fælde

      var endpoint = form.getAttribute("data-endpoint");
      var button = form.querySelector("button[type=submit]");

      // Reserve-løsning: åbn brugerens mailprogram med en udfyldt mail
      var openMail = function () {
        var name = (data.get("fornavn") + " " + data.get("efternavn")).trim();
        var body =
          data.get("besked") + "\n\n" +
          "Navn: " + name + "\n" +
          "E-mail: " + data.get("email") + "\n" +
          "Telefon: " + data.get("telefon");
        var to = form.getAttribute("data-mailto") || "info@munkbyg.dk";
        window.location.href =
          "mailto:" + to +
          "?subject=" + encodeURIComponent("Tilbudsforespørgsel fra " + name) +
          "&body=" + encodeURIComponent(body);
        setStatus("Dit mailprogram åbner nu med beskeden klar. Tryk send for at sende den til os – eller ring på 51 22 65 25.");
      };

      if (!endpoint) { openMail(); return; }

      button.disabled = true;
      setStatus("Sender…");
      fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
        .then(function (res) {
          if (res.status === 422) throw new Error("invalid");
          if (!res.ok) throw new Error("server");
          form.reset();
          updateCount();
          setStatus("Tak for din henvendelse! Vi har modtaget din besked og vender tilbage hurtigst muligt.");
        })
        .catch(function (err) {
          if (err.message === "invalid") {
            setStatus("Udfyld venligst navn, en gyldig e-mail og en besked.", true);
          } else {
            openMail();
          }
        })
        .then(function () { button.disabled = false; });
    });
  }

  /* ---------- Årstal i footer ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();

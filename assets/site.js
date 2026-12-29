/* Collapse — tiny progressive enhancement. No tracking, no external requests. */
(function () {
  var doc = document.documentElement;
  doc.classList.remove("no-js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var header = document.querySelector(".site-header");
  var how = document.querySelector(".how");
  var steps = how ? [].slice.call(how.querySelectorAll(".step")) : [];
  var meter = how ? [].slice.call(how.querySelectorAll(".meter i")) : [];
  var chip = how ? how.querySelector(".demo-chip") : null;
  var manifesto = document.querySelector(".manifesto p");
  var words = [];

  // Split manifesto into words for the scroll reveal
  if (manifesto && !reduce) {
    var walk = function (node) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var s = document.createElement("span"); s.className = "w"; s.textContent = part; frag.appendChild(s); words.push(s);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1) { walk(n); }
      });
    };
    walk(manifesto);
  }

  var mistLevels = [0, 0.28, 0.62, 0.62];
  var current = -1;

  function setStep(i) {
    if (i === current) return;
    current = i;
    how.setAttribute("data-step", String(i));
    how.style.setProperty("--mist", mistLevels[i]);
    steps.forEach(function (s, k) { s.classList.toggle("active", k === i); });
    meter.forEach(function (m, k) { m.classList.toggle("on", k <= i); });
    if (chip) chip.textContent = steps[i].getAttribute("data-chip") || "";
  }

  var ticking = false;
  function onScroll() {
    ticking = false;
    var y = window.scrollY || window.pageYOffset;
    var max = Math.max(1, doc.scrollHeight - window.innerHeight);
    doc.style.setProperty("--p", reduce ? 0 : Math.min(1, y / max).toFixed(4));
    if (header) header.classList.toggle("scrolled", y > 20);

    if (steps.length) {
      var mid = window.innerHeight * 0.55, idx = 0;
      steps.forEach(function (s, k) { if (s.getBoundingClientRect().top < mid) idx = k; });
      setStep(idx);
    }

    if (words.length) {
      var r = manifesto.getBoundingClientRect();
      var start = window.innerHeight * 0.85, end = window.innerHeight * 0.35;
      var t = (start - r.top) / ((start - end) + r.height * 0.6);
      t = Math.max(0, Math.min(1, t));
      var n = Math.round(t * words.length);
      for (var k = 0; k < words.length; k++) words[k].classList.toggle("on", k < n);
    }
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener("resize", onScroll);
  if (how) setStep(0);
  onScroll();

  // Reveal on enter
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -10% 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }


  // Legal pages: highlight current section in the table of contents
  var tocLinks = [].slice.call(document.querySelectorAll(".toc a"));
  if (tocLinks.length && "IntersectionObserver" in window) {
    var byId = {};
    tocLinks.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
    var tocIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          tocLinks.forEach(function (a) { a.classList.remove("active"); });
          var a = byId[e.target.id]; if (a) a.classList.add("active");
        }
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    document.querySelectorAll(".prose section[id]").forEach(function (s) { tocIO.observe(s); });
  }


  // Hero calculator
  [].slice.call(document.querySelectorAll("[data-calc]")).forEach(function (box) {
    var r = box.querySelector("input[type=range]");
    var oh = box.querySelector("[data-out-h]"), od = box.querySelector("[data-out-days]"), op = box.querySelector("[data-out-pct]");
    var unit = box.getAttribute("data-unit-h") || "h";
    function upd() {
      var h = parseFloat(r.value);
      oh.textContent = (document.documentElement.lang === "pt" ? String(h).replace(".", ",") : String(h)) + " " + unit;
      od.textContent = Math.round(h * 365 / 24);
      op.textContent = Math.round(h / 16 * 100) + "%";
      r.style.setProperty("--fill", ((h - r.min) / (r.max - r.min) * 100) + "%");
    }
    r.addEventListener("input", upd); upd();
  });


  // Hero calculator v2: pick hours, then results appear and count up
  [].slice.call(document.querySelectorAll("[data-calc2]")).forEach(function (box) {
    var r = box.querySelector("input[type=range]");
    var bars = [].slice.call(box.querySelectorAll(".c2-barset i"));
    var oh = box.querySelector("[data-c2-h]"), od = box.querySelector("[data-c2-days]"), op = box.querySelector("[data-c2-pct]");
    var cur = { d: 0, p: 0 }, raf = null;
    function tween(toD, toP) {
      if (raf) cancelAnimationFrame(raf);
      var fromD = cur.d, fromP = cur.p, t0 = null, dur = reduce ? 0 : 650;
      function step(t) {
        if (t0 === null) t0 = t;
        var k = dur ? Math.min(1, (t - t0) / dur) : 1, e = 1 - Math.pow(1 - k, 3);
        cur.d = fromD + (toD - fromD) * e; cur.p = fromP + (toP - fromP) * e;
        od.textContent = Math.round(cur.d); op.textContent = Math.round(cur.p);
        if (k < 1) raf = requestAnimationFrame(step);
      }
      raf = requestAnimationFrame(step);
    }
    function upd() {
      var h = parseInt(r.value, 10);
      oh.textContent = h;
      bars.forEach(function (b, i) { b.classList.toggle("on", i < h); b.classList.toggle("top", i === h - 1); });
      box.classList.toggle("on", h > 0);
      tween(h > 0 ? h * 365 / 24 : 0, h > 0 ? h / 16 * 100 : 0);
    }
    r.addEventListener("input", upd);
  });

  var yr = document.querySelector("[data-year]");
  if (yr) yr.textContent = new Date().getFullYear();
})();

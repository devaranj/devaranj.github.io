(function () {
  "use strict";
  var root = document.documentElement;

  /* theme toggle */
  var themeBtn = document.getElementById("theme");
  function isDark() {
    return root.getAttribute("data-theme") !== "light";
  }
  themeBtn.addEventListener("click", function () {
    var next = isDark() ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("theme", next); } catch (e) {}
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute("content", next === "dark" ? "#14171a" : "#d9dcdf");
  });

  /* mobile menu */
  var menuBtn = document.getElementById("menu-btn");
  var menu = document.getElementById("menu");
  function setMenu(open) {
    menu.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
  }
  menuBtn.addEventListener("click", function () { setMenu(!menu.classList.contains("open")); });
  menu.addEventListener("click", function (e) { if (e.target.tagName === "A") setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });

  /* chassis tabs */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('#viewer [role="tab"]'));
  function select(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { select(t); });
    t.addEventListener("keydown", function (e) {
      var n = null;
      if (e.key === "ArrowRight") n = tabs[(i + 1) % tabs.length];
      else if (e.key === "ArrowLeft") n = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === "Home") n = tabs[0];
      else if (e.key === "End") n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); select(n, true); }
    });
  });

  /* lightbox */
  var lb = document.getElementById("lb");
  var lbImg = document.getElementById("lb-img");
  var lbCap = document.getElementById("lb-cap");
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-zoom]");
    if (!b) return;
    var img = b.querySelector("img");
    var cap = b.parentNode.querySelector("figcaption");
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt;
    lbCap.textContent = cap ? cap.textContent : "";
    if (typeof lb.showModal === "function") lb.showModal(); else window.open(img.src, "_blank");
  });
  document.getElementById("lb-close").addEventListener("click", function () { lb.close(); });
  lb.addEventListener("click", function (e) { if (e.target === lb) lb.close(); });

  /* reveal on scroll */
  var els = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    els.forEach(function (el) { io.observe(el); });
  } else {
    els.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---- moving machinery ---- */
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var NS = "http://www.w3.org/2000/svg";
  var trains = Array.prototype.slice.call(document.querySelectorAll("[data-train]")).map(function (svg) {
    var gears = Array.prototype.slice.call(svg.querySelectorAll("g[data-n]")).map(function (g) {
      return { el: g, n: +g.getAttribute("data-n"), x: g.getAttribute("data-x"), y: g.getAttribute("data-y") };
    });
    return { svg: svg, gears: gears, dir: +svg.getAttribute("data-dir"), speed: +svg.getAttribute("data-speed"), k: +svg.getAttribute("data-k"), vis: true };
  });
  function setTrain(tr, a) {
    var prev = null, rot = a;
    tr.gears.forEach(function (g, i) {
      if (i) rot = 180 / g.n - prev.rot * prev.n / g.n;
      g.rot = rot; g.n = g.n; prev = g;
      g.el.setAttribute("transform", "translate(" + g.x + " " + g.y + ") rotate(" + rot.toFixed(2) + ")");
    });
  }
  var needle = document.getElementById("needle");
  var pr = {
    fly: document.getElementById("pFly"), rod: document.getElementById("pRod"), crank: document.getElementById("pCrank"),
    piston: document.getElementById("pPiston"), pin: document.getElementById("pPin"), press: document.getElementById("pPress")
  };
  var machineVisible = true, machine = document.querySelector(".machine");
  function setPiston(th) {
    if (!pr.fly) return;
    var cx = 90, cy = 150, r = 30, L = 112;
    var px = cx + r * Math.cos(th), py = cy + r * Math.sin(th);
    var sx = px + Math.sqrt(L * L - (py - cy) * (py - cy));
    pr.fly.setAttribute("transform", "rotate(" + (th * 180 / Math.PI).toFixed(1) + " 90 150)");
    pr.crank.setAttribute("x2", px); pr.crank.setAttribute("y2", py);
    pr.pin.setAttribute("cx", px); pr.pin.setAttribute("cy", py);
    pr.rod.setAttribute("x1", px); pr.rod.setAttribute("y1", py); pr.rod.setAttribute("x2", sx); pr.rod.setAttribute("y2", cy);
    pr.piston.setAttribute("x", sx); pr.press.setAttribute("x", sx + 32); pr.press.setAttribute("width", Math.max(0, 268 - sx - 32));
    pr.press.setAttribute("opacity", (0.12 + 0.5 * (1 - (sx - 172) / 56)).toFixed(2));
  }
  function setNeedle(v) { if (needle) needle.setAttribute("transform", "rotate(" + (-120 + 240 * v).toFixed(1) + " 70 76)"); }

  if ("IntersectionObserver" in window) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        trains.forEach(function (t) { if (t.svg === e.target || t.svg.parentNode === e.target) t.vis = e.isIntersecting; });
        if (machine && e.target === machine) machineVisible = e.isIntersecting;
      });
    });
    trains.forEach(function (t) { vio.observe(t.svg.classList.contains("train-hero") ? t.svg : (t.svg.parentNode.classList.contains("bg-train") ? t.svg.parentNode : t.svg)); });
    if (machine) vio.observe(machine);
  }

  var lastY = window.scrollY, vel = 0, rpm = 0.15, theta = 0, lastT = 0;
  function frame(ts) {
    var y = window.scrollY, t = ts / 1000, dt = Math.min(0.05, t - lastT); lastT = t;
    vel += (Math.abs(y - lastY) - vel) * 0.15; lastY = y;
    trains.forEach(function (tr) { if (tr.vis) setTrain(tr, tr.dir * (t * tr.speed + y * tr.k)); });
    var target = 0.2 + 0.05 * Math.sin(t * 1.7) + 0.03 * Math.sin(t * 4.1) + Math.min(0.65, vel / 40);
    rpm += (target - rpm) * 0.1; setNeedle(rpm);
    if (machineVisible) { theta += dt * (2.2 + Math.min(8, vel * 0.25)); setPiston(theta); }
    requestAnimationFrame(frame);
  }
  if (reduce) {
    trains.forEach(function (tr) { setTrain(tr, 0); });
    setNeedle(0.3); setPiston(0.6);
  } else {
    requestAnimationFrame(frame);
  }

  /* scroll progress (torque bar) */
  var torque = document.querySelector(".torque");
  function prog() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    torque.style.setProperty("--p", h > 0 ? Math.min(1, Math.max(0, window.scrollY / h)).toFixed(4) : 0);
  }
  window.addEventListener("scroll", prog, { passive: true });
  window.addEventListener("resize", prog);
  prog();
})();

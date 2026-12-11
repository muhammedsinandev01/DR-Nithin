// Dr. Nithin's Pulmocare: site behaviour
(function () {
  const CLINIC_PHONE = "916238198605";

  // Clinic sessions in minutes since midnight (IST). 0 = Sunday.
  const SESSIONS = {
    0: [],
    1: [[540, 600], [840, 960]],
    2: [[540, 600], [840, 1170]],
    3: [[540, 600], [840, 960]],
    4: [[540, 600], [840, 1170]],
    5: [[540, 600], [840, 1170]],
    6: [[540, 600], [840, 1170]],
  };
  const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  // ---- Current time in India (works wherever the visitor is) ----
  function nowInIST() {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Kolkata", weekday: "short", hour: "numeric", minute: "numeric", hour12: false,
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t).value;
    const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
    const hour = parseInt(get("hour"), 10) % 24;
    return { day, minutes: hour * 60 + parseInt(get("minute"), 10) };
  }

  function fmt(mins) {
    const h = Math.floor(mins / 60), m = mins % 60;
    const suffix = h >= 12 ? "PM" : "AM";
    const h12 = ((h + 11) % 12) + 1;
    return h12 + (m ? ":" + String(m).padStart(2, "0") : "") + " " + suffix;
  }

  function openStatus() {
    const { day, minutes } = nowInIST();
    const today = SESSIONS[day];
    const current = today.find(([s, e]) => minutes >= s && minutes < e);
    if (current) return { open: true, text: "Open now · until " + fmt(current[1]), day };

    const laterToday = today.find(([s]) => minutes < s);
    if (laterToday) return { open: false, text: "Closed now · opens " + fmt(laterToday[0]) + " today", day };

    for (let i = 1; i <= 7; i++) {
      const d = (day + i) % 7;
      if (SESSIONS[d].length) {
        const label = i === 1 ? "tomorrow" : DAY_NAMES[d];
        return { open: false, text: "Closed now · opens " + label + " " + fmt(SESSIONS[d][0][0]), day };
      }
    }
    return { open: false, text: "Closed", day };
  }

  function renderStatus() {
    const s = openStatus();
    document.querySelectorAll("[data-open-status]").forEach((el) => {
      el.classList.toggle("is-open", s.open);
      el.classList.toggle("is-closed", !s.open);
      el.querySelector(".label").textContent = s.text;
    });
    document.querySelectorAll(".hours__table tr").forEach((tr) => {
      tr.classList.toggle("is-today", Number(tr.dataset.day) === s.day);
    });
  }
  renderStatus();
  setInterval(renderStatus, 60 * 1000);

  // ---- Sticky nav shadow + mobile menu ----
  const nav = document.querySelector(".nav");
  const toggle = document.querySelector(".nav__toggle");
  window.addEventListener("scroll", () => nav.classList.toggle("is-scrolled", window.scrollY > 10), { passive: true });

  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  document.querySelectorAll(".nav__links a").forEach((a) =>
    a.addEventListener("click", () => {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    })
  );

  // ---- Active nav link on scroll ----
  const links = [...document.querySelectorAll(".nav__links a")];
  const sections = links.map((a) => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  const spy = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          links.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === "#" + e.target.id));
        }
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  sections.forEach((s) => spy.observe(s));

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---- Split headings into words for the rise-in animation ----
  function splitWords(root) {
    let i = 0;
    (function walk(node) {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            const outer = document.createElement("span");
            outer.className = "w";
            const inner = document.createElement("span");
            inner.textContent = part;
            inner.style.setProperty("--i", i++);
            outer.appendChild(inner);
            frag.appendChild(outer);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== "BR") {
          walk(child);
        }
      });
    })(root);
  }
  document.querySelectorAll(".split").forEach(splitWords);

  // Kick off the hero entrance once the first frame is painted
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add("is-loaded")));

  // ---- Rotating word in the hero ----
  const rotator = document.querySelector(".rotator");
  if (rotator && !reduceMotion) {
    const words = rotator.dataset.words.split("|");
    let idx = 0;
    setInterval(() => {
      rotator.classList.remove("is-in");
      rotator.classList.add("is-out");
      setTimeout(() => {
        idx = (idx + 1) % words.length;
        rotator.textContent = words[idx];
        rotator.classList.remove("is-out");
        void rotator.offsetWidth; // restart the animation
        rotator.classList.add("is-in");
      }, 350);
    }, 2600);
  }

  // ---- Count-up numbers ----
  function countUp(el) {
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    const duration = 1600;
    const start = performance.now();
    function tick(now) {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = (target * eased).toFixed(decimals);
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if (!reduceMotion) {
    const counter = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            // Hero numbers wait for the entrance sequence to bring them in
            setTimeout(() => countUp(e.target), e.target.closest(".hero") ? 1000 : 150);
            counter.unobserve(e.target);
          }
        });
      },
      { threshold: 0.6 }
    );
    document.querySelectorAll("[data-count]").forEach((el) => {
      el.textContent = (0).toFixed(parseInt(el.dataset.decimals || "0", 10));
      counter.observe(el);
    });
  }

  // ---- Reveal on scroll ----
  const revealer = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("is-visible");
          revealer.unobserve(e.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  document.querySelectorAll(".reveal").forEach((el, i) => {
    el.style.transitionDelay = (i % 4) * 70 + "ms";
    revealer.observe(el);
  });

  // ---- Booking form → WhatsApp ----
  const form = document.getElementById("booking");
  const dateInput = form.querySelector("#date");
  const errorEl = form.querySelector(".booking__error");
  const todayISO = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  dateInput.min = todayISO;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = form.elements["name"].value.trim();
    const phone = form.elements["phone"].value.replace(/[^\d+]/g, "");
    const date = dateInput.value;
    const problems = [];

    form.querySelectorAll("input").forEach((i) => i.classList.remove("is-invalid"));
    if (!name) { problems.push("your name"); form.elements["name"].classList.add("is-invalid"); }
    if (phone.replace(/\D/g, "").length < 10) { problems.push("a valid phone number"); form.elements["phone"].classList.add("is-invalid"); }
    if (!date) { problems.push("a preferred date"); dateInput.classList.add("is-invalid"); }
    else if (new Date(date + "T00:00:00").getDay() === 0) {
      problems.push("a date other than Sunday (clinic closed)"); dateInput.classList.add("is-invalid");
    }

    if (problems.length) {
      errorEl.textContent = "Please enter " + problems.join(", ") + ".";
      errorEl.hidden = false;
      return;
    }
    errorEl.hidden = true;

    const niceDate = new Date(date + "T00:00:00").toLocaleDateString("en-IN", {
      weekday: "long", day: "numeric", month: "long", year: "numeric",
    });
    const lines = [
      "Hello Dr. Nithin's Pulmocare, I'd like to book an appointment.",
      "",
      "Name: " + name,
      "Phone: " + phone,
      "Preferred date: " + niceDate,
      "Consultation: " + form.elements["type"].value,
    ];
    const reason = form.elements["reason"].value.trim();
    if (reason) lines.push("Reason: " + reason);

    window.open("https://wa.me/" + CLINIC_PHONE + "?text=" + encodeURIComponent(lines.join("\n")), "_blank", "noopener");
  });

  document.getElementById("year").textContent = new Date().getFullYear();
})();

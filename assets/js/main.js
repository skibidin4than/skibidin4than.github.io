"use strict";

function highlightCurrentNavLink() {
  const currentPath = window.location.pathname;
  const currentHash = window.location.hash;

  document.querySelectorAll(".nav-link").forEach((link) => {
    const url = new URL(link.href);
    // Anchor links (/#whoami) share the homepage pathname, so match them
    // by hash instead of pathname, or every link would light up at once.
    const isActive = url.hash.length > 0
      ? url.pathname === currentPath && url.hash === currentHash
      : url.pathname === currentPath && currentHash === "";
    link.classList.toggle("active", isActive);

    if (isActive) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function initReveal() {
  document.documentElement.classList.add("js");

  const targets = document.querySelectorAll(".hero, .section");
  if (!("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  targets.forEach((el) => el.classList.add("reveal"));
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });
  targets.forEach((el) => observer.observe(el));
}

document.addEventListener("DOMContentLoaded", () => {
  highlightCurrentNavLink();
  window.addEventListener("hashchange", highlightCurrentNavLink);
  initReveal();
});


// Theme switcher: defaults to the Japanese night palette and remembers the choice.
(() => {
  const root = document.documentElement;
  const button = document.querySelector(".theme-toggle");
  if (!button) return;
  let saved = null;
  try { saved = localStorage.getItem("nathan-theme"); } catch (_) {}
  if (saved === "light" || saved === "dark") root.dataset.theme = saved;
  const update = () => {
    const light = root.dataset.theme === "light";
    button.setAttribute("aria-label", light ? "Switch to dark theme" : "Switch to light theme");
    button.setAttribute("aria-pressed", String(light));
  };
  update();
  button.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
    try { localStorage.setItem("nathan-theme", root.dataset.theme); } catch (_) {}
    update();
  });
})();

// Keep the active section visible in the navigation while scrolling.
(() => {
  const links = [...document.querySelectorAll(".nav-link[href^='#']")];
  const sections = links.map(link => document.querySelector(link.getAttribute("href"))).filter(Boolean);
  if (!("IntersectionObserver" in window) || !sections.length) return;
  const observer = new IntersectionObserver(entries => {
    const visible = entries.filter(entry => entry.isIntersecting).sort((a,b) => b.intersectionRatio-a.intersectionRatio)[0];
    if (!visible) return;
    links.forEach(link => {
      const active = link.getAttribute("href") === "#" + visible.target.id;
      link.classList.toggle("active", active);
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }, {rootMargin:"-22% 0px -62% 0px",threshold:[0,.1,.25,.5]});
  sections.forEach(section => observer.observe(section));
})();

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

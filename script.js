const themeButton = document.querySelector(".theme-toggle");
const siteHeader = document.querySelector(".site-header");
const navigationItems = document.querySelectorAll('.nav-links a[href^="#"]');
const sections = document.querySelectorAll("main section[id]");

// Keep the scroll-spy and click state synchronized, including aria-current.
function setActiveNavigationLink(activeLink) {
  navigationItems.forEach((link) => {
    const isActive = link === activeLink;
    link.classList.toggle("active", isActive);
    if (isActive) {
      link.setAttribute("aria-current", "true");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function setTheme(theme) {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark-theme", isDark);
  themeButton.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
}

const savedTheme = localStorage.getItem("portfolio-theme");
setTheme(savedTheme || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));

themeButton.addEventListener("click", () => {
  const nextTheme = document.body.classList.contains("dark-theme") ? "light" : "dark";
  setTheme(nextTheme);
  localStorage.setItem("portfolio-theme", nextTheme);
});

navigationItems.forEach((link) => {
  link.addEventListener("click", () => {
    setActiveNavigationLink(link);
  });
});

// Apply the scrolled state with hysteresis so slow scrolling cannot flicker.
function updateNavigationScrollState() {
  const isScrolled = siteHeader.classList.contains("is-scrolled");
  if (!isScrolled && window.scrollY > 40) {
    siteHeader.classList.add("is-scrolled");
  } else if (isScrolled && window.scrollY < 10) {
    siteHeader.classList.remove("is-scrolled");
  }
}

// Coalesce scroll events into one state check per animation frame.
let navigationUpdateScheduled = false;
function scheduleNavigationUpdate() {
  if (navigationUpdateScheduled) return;
  navigationUpdateScheduled = true;
  window.requestAnimationFrame(() => {
    navigationUpdateScheduled = false;
    updateNavigationScrollState();
  });
}

window.addEventListener("scroll", scheduleNavigationUpdate, { passive: true });
updateNavigationScrollState();
// Prevent a refresh mid-page from briefly painting the wrong navbar state.
window.requestAnimationFrame(() => {
  updateNavigationScrollState();
  siteHeader.classList.remove("no-transition");
});
const initialActiveLink = Array.from(navigationItems).find((link) => link.hash === window.location.hash);
if (initialActiveLink) setActiveNavigationLink(initialActiveLink);

const photoCards = Array.from(document.querySelectorAll(".photo-card"));
const previousPhotoButton = document.querySelector(".gallery-previous");
const nextPhotoButton = document.querySelector(".gallery-next");

if (photoCards.length && previousPhotoButton && nextPhotoButton) {
  const currentPhotoCount = document.querySelector("#gallery-current");
  const totalPhotoCount = document.querySelector("#gallery-total");
  let activePhotoIndex = 0;
  let isGalleryAnimating = false;

  function renderPhotoStack() {
    photoCards.forEach((card, index) => {
      const depth = (index - activePhotoIndex + photoCards.length) % photoCards.length;
      const isActive = depth === 0;
      card.dataset.depth = String(depth);
      card.setAttribute("aria-hidden", String(!isActive));
      card.tabIndex = isActive ? 0 : -1;
    });

    currentPhotoCount.textContent = String(activePhotoIndex + 1).padStart(2, "0");
    totalPhotoCount.textContent = String(photoCards.length).padStart(2, "0");
  }

  function movePhoto(direction) {
    if (isGalleryAnimating) return;

    isGalleryAnimating = true;
    previousPhotoButton.disabled = true;
    nextPhotoButton.disabled = true;

    const activeCard = photoCards[activePhotoIndex];
    const shouldRestoreCardFocus = document.activeElement === activeCard;
    activeCard.classList.add(direction > 0 ? "is-leaving-next" : "is-leaving-previous");

    const finishMove = () => {
      activeCard.classList.remove("is-leaving-next", "is-leaving-previous");
      activePhotoIndex = (activePhotoIndex + direction + photoCards.length) % photoCards.length;
      renderPhotoStack();
      previousPhotoButton.disabled = false;
      nextPhotoButton.disabled = false;
      isGalleryAnimating = false;

      if (shouldRestoreCardFocus) photoCards[activePhotoIndex].focus();
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finishMove();
    } else {
      window.setTimeout(finishMove, 620);
    }
  }

  photoCards.forEach((card, index) => {
    card.addEventListener("click", () => {
      if (index === activePhotoIndex) movePhoto(1);
    });
  });
  previousPhotoButton.addEventListener("click", () => movePhoto(-1));
  nextPhotoButton.addEventListener("click", () => movePhoto(1));
  renderPhotoStack();
}

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  document.querySelectorAll(".reveal").forEach((element) => revealObserver.observe(element));

  const sectionObserver = new IntersectionObserver((entries) => {
    const visibleEntries = entries.filter((entry) => entry.isIntersecting);
    if (!visibleEntries.length) return;
    const activeEntry = visibleEntries.reduce((closest, entry) => {
      const center = window.innerHeight * 0.35;
      return Math.abs(entry.boundingClientRect.top - center) < Math.abs(closest.boundingClientRect.top - center)
        ? entry
        : closest;
    });
    const activeLink = Array.from(navigationItems).find((link) => link.hash === `#${activeEntry.target.id}`);
    if (activeLink) setActiveNavigationLink(activeLink);
  }, { rootMargin: "-30% 0px -60% 0px" });

  sections.forEach((section) => sectionObserver.observe(section));
} else {
  document.querySelectorAll(".reveal").forEach((element) => element.classList.add("is-visible"));
}

document.querySelector("#current-year").textContent = new Date().getFullYear();
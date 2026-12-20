const articleLinks = [...document.querySelectorAll<HTMLAnchorElement>(
  '.article-toc a[href^="#"], .article-body .heading-anchor[href^="#"]',
)];

let pendingHeading: HTMLElement | undefined;
let highlightedHeading: HTMLElement | undefined;
let scrollFallback: number | undefined;
let highlightTimer: number | undefined;

function stopPendingHighlight() {
  if (scrollFallback !== undefined) window.clearTimeout(scrollFallback);
  window.removeEventListener('scrollend', finishScroll);
  window.removeEventListener('scroll', scheduleFallback);
  document.removeEventListener('scrollend', finishScroll);
  scrollFallback = undefined;
}

function scheduleFallback() {
  if (scrollFallback !== undefined) window.clearTimeout(scrollFallback);
  scrollFallback = window.setTimeout(finishScroll, 180);
}

function flashHeading(heading: HTMLElement) {
  stopPendingHighlight();
  clearHighlight();
  highlightedHeading = heading;
  heading.classList.add('is-current-section');
  highlightTimer = window.setTimeout(() => {
    heading.classList.remove('is-current-section');
    if (highlightedHeading === heading) highlightedHeading = undefined;
    highlightTimer = undefined;
  }, 2000);
}

function clearHighlight() {
  if (highlightTimer !== undefined) window.clearTimeout(highlightTimer);
  highlightedHeading?.classList.remove('is-current-section');
  highlightedHeading = undefined;
  highlightTimer = undefined;
}

function finishScroll() {
  stopPendingHighlight();
  if (pendingHeading) flashHeading(pendingHeading);
  pendingHeading = undefined;
}

for (const link of articleLinks) {
  link.addEventListener('click', () => {
    let id: string;
    try {
      id = decodeURIComponent(link.hash.slice(1));
    } catch {
      return;
    }
    const heading = document.getElementById(id);
    if (!heading) return;

    stopPendingHighlight();
    clearHighlight();
    pendingHeading = heading;
    window.addEventListener('scrollend', finishScroll, { once: true });
    document.addEventListener('scrollend', finishScroll, { once: true });
    window.addEventListener('scroll', scheduleFallback, { passive: true });
    // Keep a debounce fallback for browsers that do not emit `scrollend`.
    scrollFallback = window.setTimeout(finishScroll, 500);
  });
}

if (location.hash) {
  requestAnimationFrame(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    const heading = document.getElementById(id);
    if (heading) flashHeading(heading);
  });
}

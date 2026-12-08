const topics = document.querySelector(".topics");
const scroller = topics.querySelector(".topics-scroll");
const track = topics.querySelector(".topics-track");
const articles = [...track.children];
const motion = matchMedia("(prefers-reduced-motion: reduce)");

function replicas() {
  return articles.map(article => {
    const copy = article.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    const button = copy.firstElementChild;
    const card = document.createElement("span");
    card.className = button.className;
    card.append(...button.childNodes);
    button.replaceWith(card);
    return copy;
  });
}

const after = replicas();
track.prepend(...replicas());
track.append(...after);
articles.forEach((article, index) => {
  article.querySelector(".topic-description").id = "topic-description-" + index;
  const card = article.firstElementChild;
  card.setAttribute("aria-controls", "topic-description-" + index);
  card.setAttribute("aria-describedby", "topic-description-" + index);
  card.setAttribute("aria-labelledby", "topic-title-" + index);
  article.querySelector("strong").id = "topic-title-" + index;
});

let cycleWidth = 0;
let aperture = 0;
let cardPositions = [];
function applyPerspective() {
  const center = scroller.scrollLeft + aperture / 2;
  for (const { card, midpoint } of cardPositions) {
    const offset = (midpoint - center) / (aperture / 2);
    if (Math.abs(offset) > 1.65) continue;
    const edge = Math.min(1, Math.abs(offset));
    card.style.setProperty("--depth-scale", String(1 - edge * edge * 0.19));
    card.style.setProperty("--depth-turn", (Math.sign(offset) * edge * edge * -24) + "deg");
    card.style.setProperty("--depth-drop", (edge * edge * 17) + "px");
  }
}
const measure = () => {
  const width = after[0].offsetLeft - articles[0].offsetLeft;
  aperture = scroller.clientWidth;
  if (width !== cycleWidth) {
    const fraction = cycleWidth ? (scroller.scrollLeft - cycleWidth) / cycleWidth : 0;
    cycleWidth = width;
    scroller.scrollLeft = cycleWidth * (1 + fraction);
  }
  cardPositions = [...track.children].map(card => ({ card, midpoint: card.offsetLeft + card.offsetWidth / 2 }));
  applyPerspective();
};
measure();
const observer = new ResizeObserver(measure);
observer.observe(track);
observer.observe(scroller);
scroller.addEventListener("scroll", applyPerspective, { passive: true });
scroller.dataset.ready = "";

let expanded;
let pointerType;
function closeDescription() {
  expanded?.setAttribute("aria-expanded", "false");
  expanded = undefined;
}

track.addEventListener("pointerdown", event => { pointerType = event.pointerType; });
track.addEventListener("click", event => {
  const card = event.target.closest(".topic-card");
  if (!card || (event.detail !== 0 && (event.pointerType || pointerType) === "mouse")) return;
  const wasOpen = card === expanded;
  closeDescription();
  if (wasOpen) return;
  card.setAttribute("aria-expanded", "true");
  expanded = card;
});
document.addEventListener("click", event => { if (!track.contains(event.target)) closeDescription(); });
track.addEventListener("keydown", event => { if (event.key === "Escape") closeDescription(); });
track.addEventListener("focusout", event => { if (expanded === event.target) closeDescription(); });

let visible = false;
let hoveredCard;
let manualUntil = 0;
let request = 0;
let lastTick = 0;
let remainder = 0;

function wrap() {
  if (scroller.scrollLeft >= cycleWidth * 2) scroller.scrollLeft -= cycleWidth;
  else if (scroller.scrollLeft < cycleWidth) scroller.scrollLeft += cycleWidth;
}

function tick(now) {
  request = 0;
  const elapsed = lastTick ? Math.min(now - lastTick, 34) : 0;
  lastTick = now;
  if (now >= manualUntil && !hoveredCard && !expanded && !track.querySelector(":focus-visible")) {
    wrap();
    remainder += elapsed * 0.029;
    const pixels = Math.floor(remainder);
    scroller.scrollLeft += pixels;
    remainder -= pixels;
  }
  updateAnimation();
}

function updateAnimation() {
  if (visible && !motion.matches) {
    if (!request) request = requestAnimationFrame(tick);
  } else {
    cancelAnimationFrame(request);
    request = 0;
    lastTick = 0;
  }
}

track.addEventListener("pointerover", event => {
  if (event.pointerType === "mouse") hoveredCard = event.target.closest(".topic-card");
});
track.addEventListener("pointerout", event => {
  if (event.pointerType === "mouse") hoveredCard = event.relatedTarget?.closest?.(".topic-card");
});
scroller.addEventListener("pointerdown", () => { manualUntil = performance.now() + 1300; });
scroller.addEventListener("pointerup", () => { manualUntil = performance.now() + 750; });
scroller.addEventListener("wheel", () => { manualUntil = performance.now() + 750; }, { passive: true });

motion.addEventListener("change", updateAnimation);
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; updateAnimation(); }).observe(scroller);

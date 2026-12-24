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
    // The projected arc compresses the gaps and the cards together.
    const distance = midpoint - center;
    const radius = Math.max(300, aperture * .49);
    const angle = distance / radius;
    const hidden = Math.abs(angle) > 1.54;
    card.style.opacity = hidden ? "0" : String(Math.min(1, (1.54 - Math.abs(angle)) * 6));
    card.firstElementChild.style.pointerEvents = hidden ? "none" : "";
    if (hidden) continue;
    const depth = 1 - Math.cos(angle);
    const x = radius * Math.sin(angle);
    const margin = Math.min(120, aperture / 2);
    const limit = aperture / 2 - margin;
    card.style.setProperty("--arc", (x - distance) + "px");
    card.style.setProperty("--inset", (Math.max(-limit, Math.min(limit, x)) - x) + "px");
    card.style.setProperty("--depth-scale", String(1 - depth * .21));
    card.style.setProperty("--depth-turn", (-angle * 57.296) + "deg");
    card.style.zIndex = String(Math.round(100 - depth * 99));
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

track.addEventListener("focusin", event => {
  if (!event.target.matches(":focus-visible")) return;
  const item = event.target.closest("li");
  scroller.scrollLeft = item.offsetLeft + item.offsetWidth / 2 - aperture / 2;
  applyPerspective();
});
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

for (const item of track.children) {
  item.addEventListener("pointerenter", event => {
    if (event.pointerType !== "mouse") return;
    hoveredCard = item;
    item.dataset.active = "";
  });
  item.addEventListener("pointerleave", () => {
    delete item.dataset.active;
    if (hoveredCard === item) hoveredCard = undefined;
  });
}
scroller.addEventListener("pointerdown", () => { manualUntil = performance.now() + 1300; });
scroller.addEventListener("pointerup", () => { manualUntil = performance.now() + 750; });
scroller.addEventListener("wheel", () => { manualUntil = performance.now() + 750; }, { passive: true });

motion.addEventListener("change", updateAnimation);
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; updateAnimation(); }).observe(scroller);

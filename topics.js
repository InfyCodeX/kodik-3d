const topics = document.querySelector(".topics");
const scroller = topics.querySelector(".topics-scroll");
const track = topics.querySelector(".topics-track");
const controls = topics.querySelector(".topics-controls");
const toggle = controls.querySelector(".topics-toggle");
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
const measure = () => {
  const width = after[0].offsetLeft - articles[0].offsetLeft;
  if (width === cycleWidth) return;
  const fraction = cycleWidth ? (scroller.scrollLeft - cycleWidth) / cycleWidth : 0;
  cycleWidth = width;
  scroller.scrollLeft = cycleWidth * (1 + fraction);
};
measure();
new ResizeObserver(measure).observe(track);
controls.hidden = false;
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

let paused = false;
let visible = false;
let hoveredCard;
let manualUntil = 0;
let request = 0;
let lastTick = 0;
let remainder = 0;

function updateMotionButton() {
  toggle.hidden = motion.matches;
  toggle.setAttribute("aria-pressed", String(paused));
  toggle.firstElementChild.textContent = paused ? "▶" : "❚❚";
}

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
  if (visible && !paused && !motion.matches) {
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

controls.querySelectorAll("[data-step]").forEach(button => button.addEventListener("click", () => {
  closeDescription();
  wrap();
  manualUntil = performance.now() + 750;
  const step = articles[1].offsetLeft - articles[0].offsetLeft;
  scroller.scrollBy({ left: Number(button.dataset.step) * step, behavior: motion.matches ? "instant" : "smooth" });
}));
toggle.addEventListener("click", () => { paused = !paused; updateMotionButton(); updateAnimation(); });
motion.addEventListener("change", () => { updateMotionButton(); updateAnimation(); });
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; updateAnimation(); }).observe(scroller);
updateMotionButton();

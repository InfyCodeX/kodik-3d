const trigger = document.querySelector(".logo-motion");
const clip = trigger.querySelector("video");
let active = false;

function reset() {
  active = false;
  clip.pause();
  if (clip.readyState > 0) clip.currentTime = 0;
  trigger.removeAttribute("aria-disabled");
  trigger.removeAttribute("data-playing");
}

trigger.addEventListener("click", () => {
  if (active) return;
  active = true;
  trigger.setAttribute("aria-disabled", "true");
  if (!clip.hasAttribute("src")) clip.src = clip.dataset.src;
  void clip.play().catch(reset);
});
clip.addEventListener("playing", () => {
  if (active) trigger.setAttribute("data-playing", "");
});
clip.addEventListener("ended", reset);
clip.addEventListener("error", () => {
  clip.removeAttribute("src");
  reset();
});

const trigger = document.querySelector(".logo-motion");
const clip = trigger.querySelector("video");
const finalFrame = trigger.querySelector(".logo-end");
let active = false;
let watchdog;

function markFinalFrame() {
  if (finalFrame.naturalWidth) trigger.setAttribute("data-final-frame", "");
}
finalFrame.addEventListener("load", markFinalFrame);
markFinalFrame();

function settle() {
  clearTimeout(watchdog);
  active = false;
  trigger.removeAttribute("aria-disabled");
  trigger.removeAttribute("data-playing");
}

function stop() {
  settle();
  clip.pause();
  clip.removeAttribute("src");
  clip.load();
}

function waitForFrames() {
  clearTimeout(watchdog);
  watchdog = setTimeout(stop, 12_000);
}

trigger.addEventListener("click", () => {
  if (active) return;
  active = true;
  trigger.setAttribute("aria-disabled", "true");
  waitForFrames();
  if (!clip.hasAttribute("src")) clip.src = clip.dataset.src;
  else clip.currentTime = 0;
  void clip.play().catch(error => {
    if (active && error.name !== "AbortError") stop();
  });
});
clip.addEventListener("playing", () => {
  if (!active) return;
  clearTimeout(watchdog);
  trigger.setAttribute("data-playing", "");
});
clip.addEventListener("waiting", () => { if (active) waitForFrames(); });
clip.addEventListener("ended", () => {
  trigger.setAttribute("data-complete", "");
  trigger.setAttribute("aria-label", "Повторить анимацию логотипа");
  settle();
});
clip.addEventListener("error", () => { if (active) stop(); });

const videos = [...document.querySelectorAll(".queue [data-id]")];
function selectVideo() {
  const match = location.hash.match(/^#([A-Za-z0-9_-]{11})(?:-(\d+))?$/);
  const selected =
    videos.find((link) => link.dataset.id === match?.[1]) || videos[0];
  const id = selected.dataset.id;
  const start = selected.dataset.id === match?.[1] ? Number(match[2] || 0) : 0;
  const title = selected.querySelector("span").textContent;
  for (const link of videos)
    link.setAttribute("aria-current", String(link === selected));
  const frame = document.createElement("iframe");
  frame.title = title;
  frame.allowFullscreen = true;
  frame.allow = "encrypted-media; picture-in-picture; fullscreen";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.src =
    "https://www.youtube-nocookie.com/embed/" +
    id +
    "?playsinline=1&start=" +
    start;
  document.querySelector("#current").textContent = title;
  document.querySelector("#goal").textContent = selected.dataset.goal;
  document.querySelector("#tip").textContent = selected.dataset.tip;
  document.querySelector("#watch").href =
    "https://www.youtube.com/watch?v=" +
    id +
    (start ? "&t=" + start + "s" : "");
  const player = document.querySelector("#screen");
  player.replaceChildren(frame);
  if (match) {
    const exercise = player.closest(".play-along") || player;
    exercise.scrollIntoView({ block: "nearest" });
  }
}
window.addEventListener("hashchange", selectVideo);
selectVideo();

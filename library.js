const videos = [...document.querySelectorAll(".queue [data-id]")];
const links = [...document.querySelectorAll(".queue a")];
const replay = document.querySelector("#replay");
const notice = document.querySelector("#notice");
// Keep direct YouTube destinations in the HTML for readers without scripts.
// Enhance them into the existing shareable in-page bookmarks.
for (const link of document.querySelectorAll(".queue a, .solo-jump")) {
  const params = new URL(link.href).searchParams;
  const start = params.get("t");
  link.href = "#" + params.get("v") + (start ? "-" + parseInt(start, 10) : "");
}
for (const link of links) {
  const time = link.querySelector("time");
  if (link.dataset.id) time.append(" total");
  else time.prepend("Jump to ");
}

let announcement;
function selectVideo(repeating = false) {
  const hash = location.hash;
  const match = links.find((link) => link.hash === hash);
  const video =
    videos.find(
      (link) => hash === link.hash || hash.startsWith(link.hash + "-")
    ) || videos[0];
  const selected = match || video;
  const id = video.dataset.id;
  const chapter = selected !== video;
  const start = chapter ? Number(hash.slice(video.hash.length + 1)) : 0;
  const timestamp =
    Math.floor(start / 60) + ":" + String(start % 60).padStart(2, "0");
  const name = selected.querySelector("span").textContent;
  const title = chapter ? name + " · starts at " + timestamp : name;
  for (const link of links)
    link.setAttribute("aria-current", String(link === selected));

  replay.hidden = false;
  replay.textContent = chapter ? "Replay from " + timestamp : "Replay video";
  clearTimeout(announcement);
  notice.textContent =
    hash && !match
      ? "This chapter is unavailable. Showing the full video from the start. Choose another chapter from the list."
      : "";
  if (repeating) {
    // Give assistive technology a fresh status change even on consecutive taps.
    announcement = setTimeout(() => {
      notice.textContent =
        name + " ready at " + timestamp + ". Press play to continue.";
    }, 100);
  }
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
  if (!repeating) document.querySelector("#current").textContent = title;
  document.querySelector("#goal").textContent = video.dataset.goal;
  document.querySelector("#tip").textContent = video.dataset.tip;
  document.querySelector("#watch").href =
    "https://www.youtube.com/watch?v=" +
    id +
    (start ? "&t=" + start + "s" : "");
  const player = document.querySelector("#screen");
  player.replaceChildren(frame);
  if (hash || repeating) {
    const exercise = player.closest(".play-along") || player;
    exercise.scrollIntoView({ block: "nearest" });
  }
}
window.addEventListener("hashchange", () => selectVideo());
replay.addEventListener("click", () => selectVideo(true));
// Native navigation handles new selections and history, but the same hash
// does not fire hashchange. Re-cue it without adding a history entry.
for (const link of document.querySelectorAll(".queue a, .solo-jump")) {
  link.addEventListener("click", (event) => {
    if (
      link.hash !== location.hash ||
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    selectVideo(true);
  });
}
selectVideo();

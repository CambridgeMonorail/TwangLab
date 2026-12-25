const get = (id) => document.getElementById(id);
function show(isE) {
  const chord = isE ? [4, 8, 11, 2] : [9, 0, 4, 7];
  const text = (x, y, s, fill = "#dce9fb") =>
    '<text text-anchor="middle" x="' +
    x +
    '" y="' +
    y +
    '" fill="' +
    fill +
    '" font-size="16" font-weight="650">' +
    s +
    "</text>";
  let html = "";
  for (let j = 0; j < 6; j++) {
    const x = 39 + j * 92;
    html += '<path stroke="#61718a" stroke-width="3" d="M' + x + ' 33v224"/>';
    if (j < 5) html += text(x + 46, 20, j + 5);
  }
  [4, 11, 7, 2, 9, 4].forEach((open, i) => {
    const y = 50 + i * 38;
    html +=
      text(16, y + 5, "eBGDAE"[i]) +
      '<path stroke="#a3b7cd" stroke-width="' +
      (1 + i * 0.45) +
      '" d="M39 ' +
      y +
      'h460"/>';
    for (let j = 0; j < 5; j++) {
      const n = (open + 5 + j) % 12,
        x = 85 + j * 92,
        held = i === 2 && j === 2,
        gold = chord.includes(n);
      if (!gold && !held) continue;
      if (held)
        html +=
          '<circle cx="' +
          x +
          '" cy="' +
          y +
          '" r="18" fill="none" stroke="white" stroke-width="2.5"/>';
      html +=
        '<circle cx="' +
        x +
        '" cy="' +
        y +
        '" r="14.5" fill="' +
        (gold ? "#ffca42" : "#325273") +
        '"/>';
      html += text(
        x,
        y + 5,
        ["C", "", "D", "", "E", "", "", "G", "G♯", "A", "", "B"][n],
        gold ? "#10192b" : "white"
      );
    }
  });
  get("neck").innerHTML = html;
  get("am").setAttribute("aria-pressed", !isE);
  get("e").setAttribute("aria-pressed", isE);
  get("caption").innerHTML = isE
    ? "<b>E7 · E, G♯, B, D</b><br>Now D belongs to the chord. Try ending your phrase here."
    : "<b>Am7 · A, C, E, G</b><br>D sits between C and E. Use it to move from one to the other.";
}
let context = null, timer;
function stop() {
  clearTimeout(timer);
  if (context) context.close();
  context = null;
  get("hear").textContent = "▶ Hear both";
}
get("am").onclick = () => {
  stop();
  show(false);
};
get("e").onclick = () => {
  stop();
  show(true);
};
get("hear").onclick = async () => {
  if (context) {
    stop();
    return;
  }
  const help = get("sound-help");
  help.textContent = "";
  let ctx = null;
  function unavailable() {
    if (context !== ctx) return;
    stop();
    help.textContent = "No sound? Select Am7 and E7 in turn to see how D changes on the fretboard.";
  }
  try {
    ctx = context = new AudioContext();
    timer = setTimeout(unavailable, 3000);
    await ctx.resume();
    if (context !== ctx) return;
    clearTimeout(timer);
    if (ctx.state !== "running") return unavailable();
  } catch {
    return unavailable();
  }
  show(false);
  function note(midi, delay, duration, level) {
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      t = ctx.currentTime + delay;
    o.type = "triangle";
    o.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(level, t + 0.035);
    g.gain.exponentialRampToValueAtTime(level * 0.6, t + duration - 0.18);
    g.gain.linearRampToValueAtTime(0, t + duration);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + duration);
  }
  [
    [45, 52, 55, 60],
    [40, 47, 50, 56],
  ].forEach((notes, i) =>
    notes.forEach((m, j) => note(m, i * 2.4 + 0.02 * j, 2.35, 0.075))
  );
  note(62, 0.22, 4.55, 0.17);
  get("hear").textContent = "■ Stop";
  timer = setTimeout(() => {
    show(true);
    timer = setTimeout(stop, 2500);
  }, 2400);
};
show(false);

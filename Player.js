import audio from "audio";
import fs from "fs";

const SONGS_DIR = "./songs";

const songs = fs.readdirSync(SONGS_DIR).filter((f) => f.endsWith(".mp3")).sort();

if (songs.length === 0) {
  console.log("no songs found in ./songs");
  process.exit(0);
}

let selected = 0;
let currentIndex = -1;
let song = null;
let progressTimer = null;

function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  return `${m}:${(s % 60).toString().padStart(2, "0")}`;
}

function makeBar(current, total, width = 28) {
  if (!total || total <= 0) return "\u2591".repeat(width);
  const ratio = Math.min(current / total, 1);
  const filled = Math.round(ratio * width);
  return "\u2588".repeat(filled) + "\u2591".repeat(width - filled);
}

function render() {
  process.stdout.write("\x1B[2J\x1B[H");

  console.log("\u2554\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2557");
  console.log("\u2551       \u2669  CLI Music Player  \u2669           \u2551");
  console.log("\u2560\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2563");
  console.log("\u2551  \u2191/\u2193 navigate  Enter play  p pause  r resume  q quit  \u2551");
  console.log("\u255a\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u255d");
  console.log("");
  console.log("  Songs:");
  console.log("  \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500");

  for (let i = 0; i < songs.length; i++) {
    const name = songs[i].replace(/\.mp3$/i, "");
    const cursor = i === selected ? "\u25b6" : " ";
    let badge = "";
    if (i === currentIndex && song) {
      badge = song.playing ? "  \u25b6 playing" : "  \u23f8 paused";
    }
    console.log(`  ${cursor}  ${(i + 1).toString().padStart(2)}. ${name}${badge}`);
  }

  console.log("");
  console.log("  \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500");

  if (song && currentIndex >= 0) {
    const current = song.currentTime || 0;
    const total = song.duration || 0;
    const percent = total > 0 ? Math.floor((current / total) * 100) : 0;
    const bar = makeBar(current, total);
    const name = songs[currentIndex].replace(/\.mp3$/i, "");
    const state = song.playing ? "\u25b6  Playing" : "\u23f8  Paused ";
    console.log(`  ${state}:  ${name}`);
    console.log(`  [${bar}]`);
    console.log(`  ${formatTime(current)} / ${formatTime(total)}    ${percent}% complete`);
  } else {
    console.log("  No song loaded. Use \u2191 \u2193 to navigate, Enter to play.");
  }

  console.log("  \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500");
}

async function stopCurrent() {
  if (progressTimer) { clearInterval(progressTimer); progressTimer = null; }
  if (song) { try { song.stop(); } catch (e) {} song = null; }
  currentIndex = -1;
}

async function playSong(index) {
  await stopCurrent();
  currentIndex = index;
  song = audio(`${SONGS_DIR}/${songs[index]}`);
  await song;
  song.play();
  await song.played;
  song.on("ended", () => { clearInterval(progressTimer); progressTimer = null; render(); });
  progressTimer = setInterval(() => render(), 1000);
  render();
}

process.stdin.setRawMode(true);
process.stdin.setEncoding("utf8");

process.stdin.on("data", async (data) => {
  const bytes = Buffer.from(data, "utf8");

  if (data === "q" || data === "Q" || bytes[0] === 0x03) {
    await stopCurrent();
    process.stdin.setRawMode(false);
    process.stdout.write("\x1B[2J\x1B[H");
    console.log("Goodbye!");
    process.exit(0);
  }

  if ((data === "p" || data === "P") && song && song.playing) { song.pause(); render(); return; }
  if ((data === "r" || data === "R") && song && song.paused)  { song.resume(); render(); return; }

  if (bytes[0] === 0x1b && bytes[1] === 0x5b) {
    if (bytes[2] === 0x41) { selected = selected === 0 ? songs.length - 1 : selected - 1; render(); return; }
    if (bytes[2] === 0x42) { selected = selected === songs.length - 1 ? 0 : selected + 1; render(); return; }
  }

  if (data === "\r") { await playSong(selected); return; }
});

process.on("SIGINT", async () => {
  await stopCurrent();
  process.stdin.setRawMode(false);
  process.stdout.write("\x1B[2J\x1B[H");
  console.log("Goodbye!");
  process.exit(0);
});

process.on("exit", () => { if (song) try { song.stop(); } catch (e) {} });

render();

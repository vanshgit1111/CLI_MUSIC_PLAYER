import audio from "audio";
import fs from "fs";

const SONGS_DIR = "./songs";

const songs = fs
  .readdirSync(SONGS_DIR)
  .filter((f) => f.endsWith(".mp3"))
  .sort();

if (songs.length === 0) {
  console.log("No .mp3 files found in ./songs");
  process.exit(0);
}

let selected = 0;
let currentIndex = -1;
let song = null;
let progressTimer = null;

function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function makeBar(current, total, width = 28) {
  if (!total || total <= 0) return "░".repeat(width);
  const ratio = Math.min(current / total, 1);
  const filled = Math.round(ratio * width);
  return "█".repeat(filled) + "░".repeat(width - filled);
}

function render() {
  process.stdout.write("\x1B[2J\x1B[H");

  console.log("╔══════════════════════════════════════════╗");
  console.log("║       🎵  CLI Music Player  🎵           ║");
  console.log("╠══════════════════════════════════════════╣");
  console.log("║  ↑ / ↓   Navigate songs                  ║");
  console.log("║  Enter   Play selected song               ║");
  console.log("║  P       Pause        R  Resume           ║");
  console.log("║  Q / ^C  Quit                             ║");
  console.log("╚══════════════════════════════════════════╝");
  console.log("");

  console.log("  Songs:");
  console.log("  ──────────────────────────────────────────");

  for (let i = 0; i < songs.length; i++) {
    const name = songs[i].replace(/\.mp3$/i, "");
    const cursor = i === selected ? "▶" : " ";

    let badge = "";
    if (i === currentIndex && song) {
      if (song.playing) badge = "  ▶ playing";
      else if (song.paused) badge = "  ⏸ paused";
    }

    console.log(`  ${cursor}  ${(i + 1).toString().padStart(2)}. ${name}${badge}`);
  }

  console.log("");
  console.log("  ──────────────────────────────────────────");

  if (song && currentIndex >= 0) {
    const current = song.currentTime || 0;
    const total = song.duration || 0;
    const percent = total > 0 ? Math.floor((current / total) * 100) : 0;
    const bar = makeBar(current, total);
    const name = songs[currentIndex].replace(/\.mp3$/i, "");
    const state = song.playing ? "▶  Playing" : song.paused ? "⏸  Paused " : "■  Stopped";

    console.log(`  ${state}:  ${name}`);
    console.log(`  [${bar}]`);
    console.log(`  ${formatTime(current)} / ${formatTime(total)}    ${percent}% complete`);
  } else {
    console.log("  No song loaded. Use ↑ ↓ to navigate, Enter to play.");
  }

  console.log("  ──────────────────────────────────────────");
}

function stopCurrent() {
  if (progressTimer) {
    clearInterval(progressTimer);
    progressTimer = null;
  }

  if (song) {
    try { song.stop(); } catch (e) {}
    song = null;
  }

  currentIndex = -1;
}

async function playSong(index) {
  stopCurrent();

  const filePath = `${SONGS_DIR}/${songs[index]}`;
  currentIndex = index;

  song = audio(filePath);
  await song;

  song.play();
  await song.played;

  song.on("ended", () => {
    if (progressTimer) {
      clearInterval(progressTimer);
      progressTimer = null;
    }
    render();
  });

  progressTimer = setInterval(() => {
    render();
  }, 1000);

  render();
}

process.stdin.setRawMode(true);
process.stdin.setEncoding("utf8");

process.stdin.on("data", async (data) => {
  const bytes = Buffer.from(data, "utf8");

  if (data === "q" || data === "Q" || bytes[0] === 0x03) {
    stopCurrent();
    process.stdin.setRawMode(false);
    process.stdout.write("\x1B[2J\x1B[H");
    console.log("👋  Goodbye!");
    process.exit(0);
  }

  if (data === "p" || data === "P") {
    if (song && song.playing) {
      song.pause();
      render();
    }
    return;
  }

  if (data === "r" || data === "R") {
    if (song && song.paused) {
      song.resume();
      if (!progressTimer) {
        progressTimer = setInterval(() => render(), 1000);
      }
      render();
    }
    return;
  }

  if (data === "\r" || data === "\n") {
    await playSong(selected);
    return;
  }

  if (bytes[0] === 0x1b && bytes[1] === 0x5b) {
    if (bytes[2] === 0x41) {
      selected = selected === 0 ? songs.length - 1 : selected - 1;
      render();
    } else if (bytes[2] === 0x42) {
      selected = selected === songs.length - 1 ? 0 : selected + 1;
      render();
    }
    return;
  }
});

process.on("SIGINT", () => {
  stopCurrent();
  process.stdin.setRawMode(false);
  process.stdout.write("\x1B[2J\x1B[H");
  console.log("👋  Goodbye!");
  process.exit(0);
});

process.on("exit", () => {
  if (song) {
    try { song.stop(); } catch (e) {}
  }
});

render();

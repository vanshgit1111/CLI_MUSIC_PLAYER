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

function showList() {
  console.clear();
  console.log("\u2191\u2193 navigate  Enter play  p pause  r resume  q quit\n");
  for (let i = 0; i < songs.length; i++) {
    const cursor = i === selected ? "->" : "  ";
    let tag = "";
    if (i === currentIndex && song) {
      const cur = formatTime(song.currentTime || 0);
      const dur = formatTime(song.duration || 0);
      tag = song.playing ? ` [playing ${cur}/${dur}]` : ` [paused ${cur}/${dur}]`;
    }
    console.log(`${cursor} ${i + 1}: ${songs[i].replace(/\.mp3$/i, "")}${tag}`);
  }
}

async function playSong(index) {
  if (progressTimer) { clearInterval(progressTimer); progressTimer = null; }
  if (song) song.stop();

  currentIndex = index;
  song = audio(`${SONGS_DIR}/${songs[index]}`);
  await song;
  song.play();
  await song.played;

  song.on("ended", () => {
    clearInterval(progressTimer);
    progressTimer = null;
    showList();
  });

  progressTimer = setInterval(() => showList(), 1000);
  showList();
}

process.stdin.setRawMode(true);
process.stdin.setEncoding("utf8");

process.stdin.on("data", async (data) => {
  const bytes = Buffer.from(data, "utf8");

  if (data === "q" || bytes[0] === 0x03) {
    if (progressTimer) clearInterval(progressTimer);
    if (song) song.stop();
    process.stdin.setRawMode(false);
    process.exit(0);
  }

  if (data === "p" && song && song.playing) { song.pause(); showList(); return; }
  if (data === "r" && song && song.paused)  { song.resume(); showList(); return; }

  if (bytes[0] === 0x1b && bytes[1] === 0x5b) {
    if (bytes[2] === 0x41) { selected = selected === 0 ? songs.length - 1 : selected - 1; showList(); return; }
    if (bytes[2] === 0x42) { selected = selected === songs.length - 1 ? 0 : selected + 1; showList(); return; }
  }

  if (data === "\r") { await playSong(selected); return; }
});

showList();

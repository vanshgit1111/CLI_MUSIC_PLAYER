const { spawn } = require("child_process");
const fs = require("fs");

const songs = fs.readdirSync("./songs").filter((f) => f.endsWith(".mp3"));

process.stdin.setEncoding("utf-8");
process.stdin.setRawMode(true);

let current = null;
let selected = 1;
let playingIndex = -1;
let isPaused = false;

// TODO: afplay does not expose currentTime at all
// SIGSTOP pauses the OS process but our Date.now() math
// keeps ticking, so if you pause for 30s on a 25s song it
// shows 100% even though nothing played. switching to audio pkg

function showList() {
  console.clear();
  const status = isPaused ? "paused" : playingIndex >= 0 ? "playing" : "";
  console.log("\u2191\u2193 navigate  Enter play  p pause  r resume  q quit\n");
  for (let i = 0; i < songs.length; i++) {
    const tag = i === playingIndex ? ` [${status}]` : "";
    if (selected === i + 1) {
      console.log(`-> ${i + 1}: ${songs[i].split(".")[0]}${tag}`);
    } else {
      console.log(`   ${i + 1}: ${songs[i].split(".")[0]}${tag}`);
    }
  }
}

function playSong(index) {
  if (current) current.kill();
  playingIndex = index;
  isPaused = false;
  current = spawn("afplay", [`./songs/${songs[index]}`]);
  current.on("close", () => {
    playingIndex = -1;
    isPaused = false;
    showList();
  });
}

showList();

process.stdin.on("data", (input) => {
  const key = input.trim().toString();
  const bytes = Buffer.from(input);

  if (key === "q") {
    if (current) current.kill();
    process.stdin.setRawMode(false);
    process.exit(0);
  }

  if (key === "p" && current && !isPaused) {
    current.kill("SIGSTOP");
    isPaused = true;
    showList();
    return;
  }

  if (key === "r" && current && isPaused) {
    current.kill("SIGCONT");
    isPaused = false;
    showList();
    return;
  }

  if (bytes[0] === 0x1b && bytes[1] === 0x5b && bytes[2] === 0x41) {
    selected = selected === 1 ? songs.length : selected - 1;
    showList();
    return;
  }

  if (bytes[0] === 0x1b && bytes[1] === 0x5b && bytes[2] === 0x42) {
    selected = selected === songs.length ? 1 : selected + 1;
    showList();
    return;
  }

  if (input === "\r") {
    playSong(selected - 1);
    showList();
    return;
  }
});

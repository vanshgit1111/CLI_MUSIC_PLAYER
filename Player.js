const { spawn } = require("child_process");
const fs = require("fs");

const songs = fs.readdirSync("./songs").filter((f) => f.endsWith(".mp3"));

process.stdin.setEncoding("utf-8");
process.stdin.setRawMode(true);

let current = null;
let selected = 1;
let playingIndex = -1;

function showList() {
  console.clear();
  console.log("\u2191\u2193 navigate  Enter play  p pause  r resume  q quit\n");
  for (let i = 0; i < songs.length; i++) {
    const playing = i === playingIndex ? " [playing]" : "";
    if (selected === i + 1) {
      console.log(`-> ${i + 1}: ${songs[i].split(".")[0]}${playing}`);
    } else {
      console.log(`   ${i + 1}: ${songs[i].split(".")[0]}${playing}`);
    }
  }
}

function playSong(index) {
  if (current) current.kill();
  playingIndex = index;
  current = spawn("afplay", [`./songs/${songs[index]}`]);
  current.on("close", () => {
    playingIndex = -1;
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

  if (key === "p" && current) { current.kill("SIGSTOP"); return; }
  if (key === "r" && current) { current.kill("SIGCONT"); return; }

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

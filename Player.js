const { spawn } = require("child_process");
const fs = require("fs");

const songs = fs.readdirSync("./songs").filter((f) => f.endsWith(".mp3"));

process.stdin.setEncoding("utf-8");
process.stdin.setRawMode(true);

let current = null;
let selected = 1;

function showList() {
  console.clear();
  console.log("Use arrow keys to navigate, Enter to play, q to quit\n");
  for (let i = 0; i < songs.length; i++) {
    if (selected === i + 1) {
      console.log(`-> ${i + 1}: ${songs[i].split(".")[0]}`);
    } else {
      console.log(`   ${i + 1}: ${songs[i].split(".")[0]}`);
    }
  }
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

  const num = Number(key);
  if (!isNaN(num) && num >= 1 && num <= songs.length) {
    if (current) current.kill();
    current = spawn("afplay", [`./songs/${songs[num - 1]}`]);
    showList();
  }
});

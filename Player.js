const { spawn } = require("child_process");
const fs = require("fs");

const songs = fs.readdirSync("./songs").filter((f) => f.endsWith(".mp3"));

console.log("Songs:\n");
for (let i = 0; i < songs.length; i++) {
  console.log(`${i + 1}: ${songs[i].split(".")[0]}`);
}

process.stdin.setEncoding("utf-8");
process.stdin.setRawMode(true);

let current = null;
let selected = 1;

process.stdin.on("data", (input) => {
  const key = input.trim().toString();

  if (key === "q") {
    if (current) current.kill();
    process.stdin.setRawMode(false);
    process.exit(0);
  }

  // arrow keys send escape sequences
  // up = ESC [ A, down = ESC [ B
  console.log("raw bytes:", JSON.stringify(input));

  const num = Number(key);
  if (!isNaN(num) && num >= 1 && num <= songs.length) {
    if (current) current.kill();
    current = spawn("afplay", [`./songs/${songs[num - 1]}`]);
  }
});

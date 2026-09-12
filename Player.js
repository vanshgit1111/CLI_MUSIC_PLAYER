const { spawn } = require("child_process");
const fs = require("fs");

const songs = fs.readdirSync("./songs").filter((f) => f.endsWith(".mp3"));

console.log("Songs:\n");
for (let i = 0; i < songs.length; i++) {
  console.log(`${i + 1}: ${songs[i].split(".")[0]}`);
}
console.log("\nType a number to play, q to quit");

process.stdin.setEncoding("utf-8");
process.stdin.setRawMode(true);

let current = null;

process.stdin.on("data", (input) => {
  const key = input.trim().toString();

  if (key === "q") {
    if (current) current.kill();
    process.stdin.setRawMode(false);
    process.exit(0);
  }

  const num = Number(key);

  if (num < 1 || num > songs.length) return;

  if (current) current.kill();

  console.log(`\nPlaying: ${songs[num - 1]}`);
  current = spawn("afplay", [`./songs/${songs[num - 1]}`]);
});

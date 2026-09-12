const { spawn } = require("child_process");
const fs = require("fs");

const songs = fs.readdirSync("./songs").filter((f) => f.endsWith(".mp3"));

console.log("Songs:\n");
for (let i = 0; i < songs.length; i++) {
  console.log(`${i + 1}: ${songs[i].split(".")[0]}`);
}
console.log("\nType a number to play a song");

process.stdin.setEncoding("utf-8");

let current = null;

process.stdin.on("data", (input) => {
  const num = Number(input.trim());

  if (num < 1 || num > songs.length) {
    console.log("invalid number");
    return;
  }

  if (current) {
    current.kill();
  }

  console.log(`Playing: ${songs[num - 1]}`);
  current = spawn("afplay", [`./songs/${songs[num - 1]}`]);

  current.on("close", () => {
    console.log("song finished");
  });
});

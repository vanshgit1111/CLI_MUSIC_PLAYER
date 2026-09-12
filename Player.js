const fs = require("fs");

const songs = fs.readdirSync("./songs").filter((f) => f.endsWith(".mp3"));

console.log("Songs:\n");
for (let i = 0; i < songs.length; i++) {
  console.log(`${i + 1}: ${songs[i].split(".")[0]}`);
}
console.log("\nType a number to play a song");

process.stdin.setEncoding("utf-8");

process.stdin.on("data", (input) => {
  const num = Number(input.trim());
  console.log("you typed:", num);
});

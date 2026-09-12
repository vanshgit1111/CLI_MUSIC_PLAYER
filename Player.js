const fs = require("fs");

const songs = fs.readdirSync("./songs").filter((f) => f.endsWith(".mp3"));

console.log(songs);

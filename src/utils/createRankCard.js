const { createCanvas, loadImage } = require("canvas");

module.exports = async function createRankCard(data) {
    const canvas = createCanvas(512, 512);
    const ctx = canvas.getContext("2d");

    // background
    ctx.fillStyle = "#1e1e2f";
    ctx.beginPath();
    ctx.roundRect(0, 0, 512, 512, 48);
    ctx.fill();

    // card box
    ctx.fillStyle = "#2a2a3d";
    ctx.beginPath();
    ctx.roundRect(32, 32, 448, 448, 16);
    ctx.fill();

    const size = 200;
    const x = (512 - size) / 2;
    const y = 64;

    // avatar
    const avatar = await loadImage(data.avatar);
    ctx.save();
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(avatar, x, y, size, size);
    ctx.restore();

    // nama
    ctx.fillStyle = "white";
    ctx.font = "bold 32px Arial";
    ctx.textAlign = "center";
    ctx.fillText(data.name, 512 / 2, y + 256);

    // level
    ctx.fillStyle = "yellow";
    ctx.font = "bold 24px Arial";
    ctx.fillText(`Level ${data.level}`, 512 / 2, y + 288);

    // progress bar background
    ctx.fillStyle = "#555";
    ctx.beginPath();
    ctx.roundRect(56, y + 312, 400, 40, 16);
    ctx.fill();

    // progress bar isi
    const progress = data.xp / data.maxXp;
    ctx.fillStyle = "gold";
    ctx.beginPath();
    ctx.roundRect(56, y + 312, 400 * progress, 40, 16);
    ctx.fill();

    // XP text
    ctx.fillStyle = "white";
    ctx.font = "bold 24px Arial";
    ctx.fillText(`${data.xp} / ${data.maxXp} XP`, 512 / 2, y + 384);

    return canvas.toBuffer();
}
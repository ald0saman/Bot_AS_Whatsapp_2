const fs = require("fs");

function loadJadwal() {
    return JSON.parse(fs.readFileSync("./src/data/jadwal.json", "utf8"));
}

function findByCourseCode(data, code) {
    for (const day in data) {
        const found = data[day].find(i => i.course_code === code);
        if (found) return found;
    }
    return null;
};

module.exports = {
    loadJadwal,
    findByCourseCode
};
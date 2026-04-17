const fs = require("fs");

const { sendCommandButtons } = require("../../services/whatsapp/sendCommandButtons");

module.exports = {
    name: "jadwal",
    alias: ["jadwal"],

    async execute({ sock, msg, sender, pushName, body, reply }, args, db) {
        if (!args[0]) return sendCommandButtons(sock, sender, "Jadwal", "Menampilkan jadwal perkuliahan", "jadwal [hari]", "jadwal senin");

        const hari = args[0]?.toLowerCase();
        const hariMap = { senin: "Monday", selasa: "Tuesday", rabu: "Wednesday", kamis: "Thursday", jumat: "Friday", sabtu: "Saturday", minggu: "Sunday" };
        const hariKey = hariMap[hari];
        if (!hariKey) return sendCommandButtons(sock, sender, "Jadwal", "❌ Hari yang dimasukkan tidak valid.", "jadwal [hari]", "jadwal senin");

        const json = JSON.parse(fs.readFileSync("./src/data/jadwal.json","utf8"));
        let data = json[hariKey];
        if (!data) return sendCommandButtons(sock, sender, "Jadwal", `❌ Tidak terdapat jadwal pada hari ${hari.charAt(0).toUpperCase() + hari.slice(1)}.`, "jadwal [hari]", "jadwal senin");
        if (!Array.isArray(data)) data = [data];

        let text = `📅 Jadwal ${hari.charAt(0).toUpperCase()+hari.slice(1)}`;

        for (const item of data) 
        {
            text += `\n\n# ${item.course_code}`;
            text += `\n📑 ${item.course_name}`;
            text += `\n⏰ ${item.start_time.slice(0,5)} - ${item.finish_time.slice(0,5)}`;
            text += `\n🏢 ${item.room}`;
            
            if (args[1] === "lecturer")
            {
                let lecturers = Array.from({ length: 4 }, (_, i) => item[`teaching_lecturer_${i+1}_name`]).filter(Boolean).map(name => `👨‍🏫 ${name}`).join("\n");
                text += `\n👨‍🏫 ${item.supervising_lecturer_name}`;
                text += `\n${lecturers}`;
            }
            
            text += `\n👨‍🎓 ${item.student_name || "Tidak diset"}`;
        }

        await reply(text);
    }
};
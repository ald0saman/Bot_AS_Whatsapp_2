// File System
const fs = require("fs");

// Validator
const { isValidDate, isValidTime, isValidTimeSF } = require("../utils/validator");

exports.execute = async (message, args, db) => {
    if (args[0] === "add") {
        if (!args[1]) return message.reply("HELP: !mk add [course code] [hari tanggal]");
    
        const data = JSON.parse(fs.readFileSync("./database/jadwal.json","utf8"));
        function findByCourseCode(code) {
            for (const day in data) {
                const result = data[day].find(item => item.course_code === code);
                if (result) return result;
            }
            return null;
        }
    
        const course = findByCourseCode(args[1]);
        const tanggal = args[2];
    
        if (!course) return message.reply("❌ Mata Kuliah tidak ditemukan.");
        else if (!isValidDate(tanggal)) return message.reply("❌ Format tanggal salah. Gunakan DD-MM-YYYY");
    
        const [day, month, year] = tanggal.split("-");
        const dateEx = `${year}-${month}-${day}`;

        db.query(
            "SELECT * FROM mata_kuliah WHERE hari_tanggal = ? AND course_code = ? AND deleted_at IS NULL", [dateEx, course.course_code],
            (err, result) => {
                if (err) {
                    console.log(err);
                    return message.reply("❌ Terjadi kesalahan pada database.");
                }
    
                if (result.length > 0) {
                    return message.reply("⚠️ Mata Kuliah ini sudah dijadwalkan pada tanggal tersebut.");
                }
    
                db.query("INSERT INTO mata_kuliah (hari_tanggal, course_code, course_name, start_time, finish_time, room, student_name) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    [dateEx, course.course_code, course.course_name, course.start_time, course.finish_time, course.room, course.student_name]);
    
                message.reply("✅ Mata Kuliah berhasil ditambahkan.");
            }
        );
    } else if (args[0] === "view") {
        let date = new Date();
        if (args[1]) {
            if (args[1] === "besok") {
                date.setDate(date.getDate() + 1);
            } else {
                if (!isValidDate(args[1])) return message.reply("❌ Format tanggal salah. Gunakan DD-MM-YYYY");                
                const [day, month, year] = args[1].split("-").map(Number);
                date = new Date(Date.UTC(year, month - 1, day));
            }
        }
        
        const tanggal = date.toISOString().slice(0, 10);
        const hari_tanggal = date.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

        db.query(
            "SELECT * FROM `mata_kuliah` WHERE hari_tanggal = ? AND deleted_at IS NULL ORDER BY start_time ASC", [tanggal],
            async (err, result) => {
                if (err) {
                    console.log(err);
                    return message.reply("❌ Terjadi kesalahan pada database.");
                }

                if (result.length === 0) {
                    return message.reply(`❌ Tidak terdapat mata kuliah pada ${hari_tanggal}.`);
                }

                let text = `📅 Mata Kuliah ${hari_tanggal}`;

                for (const item of result) 
                {
                    text += `\n\n# ${item.id}`;
                    text += `\n📑 ${item.course_name}`;
                    text += `\n⏰ ${item.start_time.slice(0,5)} - ${item.finish_time.slice(0,5)}`;
                    text += `\n🏢 ${item.room}`;
                    text += `\n👨‍🎓 ${item.student_name || "Tidak diset"}`;
                }

                await message.reply(text);
            }
        );
    } else if (args[0] === "edit") {
        if (!args[1]) return message.reply("HELP: !mk edit [id] [hari_tanggal / start_time / finish_time / room] [new value]");

        db.query(
            "SELECT * FROM `mata_kuliah` WHERE id = ? AND deleted_at IS NULL", [args[1]],
            async (err1, result1) => {
                if (err1) {
                    console.log(err1);
                    return message.reply("❌ Terjadi kesalahan pada database.");
                }

                if (result1.length === 0) {
                    return message.reply("❌ Mata Kuliah tidak ditemukan.");
                }

                let updateField = args[2];
                let updateValue = args.slice(3).join(" ");

                if (updateField === "hari_tanggal") {
                    if (!isValidDate(updateValue)) 
                        return message.reply("❌ Format tanggal salah. Gunakan DD-MM-YYYY");

                    const [day, month, year] = updateValue.split("-");
                    updateValue = `${year}-${month}-${day}`;
                } else if (updateField === "start_time") {
                    if (!isValidTime(updateValue)) 
                        return message.reply("❌ Format waktu salah. Gunakan HH:MM");
                    if (!isValidTimeSF(updateValue, result1[0].finish_time)) 
                        return message.reply("❌ Start time tidak boleh lebih besar atau sama dengan finish time.");
                } else if (updateField === "finish_time") {
                    if (!isValidTime(updateValue)) 
                        return message.reply("❌ Format waktu salah. Gunakan HH:MM");
                    if (!isValidTimeSF(result1[0].start_time, updateValue)) 
                        return message.reply("❌ Finish time tidak boleh lebih kecil atau sama dengan start time.");
                } else if (updateField === "room") {
                    if (updateValue.length > 64) 
                        return message.reply("❌ Room tidak boleh lebih dari 64 karakter.");
                } else return message.reply("HELP: !mk edit [id] [hari_tanggal / start_time / finish_time / room] [new value]");

                db.query(
                    `UPDATE mata_kuliah SET ${updateField} = ? WHERE id = ?`, [updateValue, args[1]], 
                    async(err2) => {
                        if (err2) {
                            console.log(err2);
                            return message.reply("❌ Terjadi kesalahan pada database.");
                        }

                        await message.reply("✅ Mata Kuliah berhasil diubah.");
                    }
                );
            }
        )
    } else if (args[0] === "remove") {
        if (!args[1]) return message.reply("HELP: !mk remove [id]");

        db.query(
            "SELECT * FROM `mata_kuliah` WHERE id = ? AND deleted_at IS NULL", [args[1]],
            async (err1, result1) => {
                if (err1) {
                    console.log(err1);
                    return message.reply("❌ Terjadi kesalahan pada database.");
                }

                if (result1.length === 0) {
                    return message.reply("❌ Mata Kuliah tidak ditemukan.");
                }

                db.query(
                    "UPDATE mata_kuliah SET deleted_at = NOW() WHERE id = ?", [args[1]],
                    async (err2) => {
                        if (err2) {
                            console.log(err2);
                            return message.reply("❌ Terjadi kesalahan pada database.");
                        }

                        await message.reply("✅ Mata Kuliah berhasil dihapus.");
                    }
                );
            }
        );
    } else return message.reply("HELP: !mk [add / view / edit / remove]");
};
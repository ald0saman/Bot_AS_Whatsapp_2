// File System
const fs = require("fs");

// Validator
const { isValidDate, isValidTime, isValidTimeSF } = require("../utils/validator");

// Functions
const { sendCommandButtons } = require("../functions/sendCommandButtons");

exports.execute = async ({ sock, msg, sender, pushName, body, reply }, args, db) => {
    if (args[0] === "add") {
        if (!args[1]) return sendCommandButtons(sock, sender, "Mata Kuliah", "Menambahkan jadwal mata kuliah baru.", "mk add [course code] [hari tanggal]", "mk add LAB61123 01-01-1997");
    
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
    
        if (!course) return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Mata Kuliah tidak ditemukan.", "mk add [course code] [hari tanggal]", "mk add LAB61123 01-01-1997");
        else if (!isValidDate(tanggal)) return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Format tanggal salah. Gunakan DD-MM-YYYY", "mk add [course code] [hari tanggal]", "mk add LAB61123 01-01-1997");
    
        const [day, month, year] = tanggal.split("-");
        const dateEx = `${year}-${month}-${day}`;

        db.query(
            "SELECT * FROM mata_kuliah WHERE hari_tanggal = ? AND course_code = ? AND deleted_at IS NULL", [dateEx, course.course_code],
            (err, result) => {
                if (err) {
                    console.log(err);
                    return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Terjadi kesalahan pada database.");
                }
    
                if (result.length > 0) {
                    return sendCommandButtons(sock, sender, "Mata Kuliah", "⚠️ Mata Kuliah ini sudah dijadwalkan pada tanggal tersebut.");
                }
    
                db.query("INSERT INTO mata_kuliah (hari_tanggal, course_code, course_name, start_time, finish_time, room, student_name) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    [dateEx, course.course_code, course.course_name, course.start_time, course.finish_time, course.room, course.student_name]);
    
                sendCommandButtons(sock, sender, "Mata Kuliah", "✅ Mata Kuliah berhasil ditambahkan.");
            }
        );
    } else if (args[0] === "view") {
        let date = new Date();
        if (args[1]) {
            if (args[1] === "besok") {
                date.setDate(date.getDate() + 1);
            } else {
                if (!isValidDate(args[1])) return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Format tanggal salah. Gunakan DD-MM-YYYY", "mk view [hari tanggal]", "mk view 01-01-1997");         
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
                    return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Terjadi kesalahan pada database.");
                }

                if (result.length === 0) {
                    return sendCommandButtons(sock, sender, "Mata Kuliah", `❌ Tidak terdapat mata kuliah pada ${hari_tanggal}.`);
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

                await reply(text);
            }
        );
    } else if (args[0] === "edit") {
        if (!args[1]) return sendCommandButtons(sock, sender, "Mata Kuliah", "Mengubah jadwal mata kuliah yang ada.", "mk edit [id] [hari_tanggal / start_time / finish_time / room] [new value]", "mk edit 1 hari_tanggal 01-01-1997");

        db.query(
            "SELECT * FROM `mata_kuliah` WHERE id = ? AND deleted_at IS NULL", [args[1]],
            async (err1, result1) => {
                if (err1) {
                    console.log(err1);
                    return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Terjadi kesalahan pada database.");
                }

                if (result1.length === 0) {
                    return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Mata Kuliah tidak ditemukan.");
                }

                let updateField = args[2];
                let updateValue = args.slice(3).join(" ");

                if (updateField === "hari_tanggal") {
                    if (!isValidDate(updateValue)) 
                        return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Format tanggal salah. Gunakan DD-MM-YYYY", "mk edit [id] hari_tanggal [new value]", `mk edit ${args[1]} hari_tanggal 01-01-1997`);
                    
                    const [day, month, year] = updateValue.split("-");
                    updateValue = `${year}-${month}-${day}`;
                } else if (updateField === "start_time") {
                    if (!isValidTime(updateValue)) 
                        return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Format waktu salah. Gunakan HH:MM", "mk edit [id] start_time [new value]", `mk edit ${args[1]} start_time 10:00`);
                    if (!isValidTimeSF(updateValue, result1[0].finish_time)) 
                        return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Start time tidak boleh lebih besar atau sama dengan finish time.", "mk edit [id] start_time [new value]", `mk edit ${args[1]} start_time 10:00`);
                } else if (updateField === "finish_time") {
                    if (!isValidTime(updateValue)) 
                        return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Format waktu salah. Gunakan HH:MM", "mk edit [id] finish_time [new value]", `mk edit ${args[1]} finish_time 11:00`);
                    if (!isValidTimeSF(result1[0].start_time, updateValue)) 
                        return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Finish time tidak boleh lebih kecil atau sama dengan start time.", "mk edit [id] finish_time [new value]", `mk edit ${args[1]} finish_time 11:00`);
                } else if (updateField === "room") {
                    if (updateValue.length > 64) 
                        return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Room tidak boleh lebih dari 64 karakter.", "mk edit [id] room [new value]", `mk edit ${args[1]} room Laboratorium TRPL`);
                } else 
                    return sendCommandButtons(sock, sender, "Mata Kuliah", "Mengubah jadwal mata kuliah yang ada.", "mk edit [id] [hari_tanggal / start_time / finish_time / room] [new value]", "mk edit 1 hari_tanggal 01-01-1997");

                db.query(
                    `UPDATE mata_kuliah SET ${updateField} = ? WHERE id = ?`, [updateValue, args[1]], 
                    async(err2) => {
                        if (err2) {
                            console.log(err2);
                            return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Terjadi kesalahan pada database.");
                        }

                        await sendCommandButtons(sock, sender, "Mata Kuliah", "✅ Mata Kuliah berhasil diubah.");
                    }
                );
            }
        )
    } else if (args[0] === "remove") {
        if (!args[1]) return sendCommandButtons(sock, sender, "Mata Kuliah", "Menghapus jadwal mata kuliah.", "mk remove [id]", "mk remove 1");

        db.query(
            "SELECT * FROM `mata_kuliah` WHERE id = ? AND deleted_at IS NULL", [args[1]],
            async (err1, result1) => {
                if (err1) {
                    console.log(err1);
                    return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Terjadi kesalahan pada database.");
                }

                if (result1.length === 0) {
                    return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Mata Kuliah tidak ditemukan.");
                }

                db.query(
                    "UPDATE mata_kuliah SET deleted_at = NOW() WHERE id = ?", [args[1]],
                    async (err2) => {
                        if (err2) {
                            console.log(err2);
                            return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Terjadi kesalahan pada database.");
                        }

                        await sendCommandButtons(sock, sender, "Mata Kuliah", "✅ Mata Kuliah berhasil dihapus.");
                    }
                );
            }
        );
    } else return sendCommandButtons(sock, sender, "Mata Kuliah", "Menampilkan dan mengelola mata kuliah.", "mk [add / view / edit / remove]", "mk view");
};
const fs = require("fs");

const query = require("../../database/query");

const { isValidDate, isValidTime, isValidTimeSF } = require("../../utils/validator");
const { sendCommandButtons } = require("../../services/whatsapp/sendCommandButtons");

const hasPermission = async (db, msg) => {
    const res = await query(db, "SELECT 1 FROM users WHERE remote_jid = ? AND is_leader = 1", [(msg.key.participant || msg.key.remoteJid)]);
    return res.length > 0;
};

const loadJadwal = () => JSON.parse(fs.readFileSync("./src/data/jadwal.json", "utf8"));

const findByCourseCode = (data, code) => {
    for (const day in data) {
        const found = data[day].find(i => i.course_code === code);
        if (found) return found;
    }
    return null;
};

module.exports = {
    name: "matakuliah",
    aliases: ["mk"],

    async execute({ sock, msg, sender, pushName, body, reply }, args, db) {
        if (args[0] === "add") {
            if (!(await hasPermission(db, msg)))
                return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Anda tidak memiliki izin untuk menggunakan perintah ini.");
            
            if (!args[1]) return sendCommandButtons(sock, sender, "Mata Kuliah", 
                "Menambahkan jadwal mata kuliah baru.", 
                "mk add [course code] [hari tanggal]", 
                "mk add LAB61123 01-01-1997"
            );
            
            const data = loadJadwal();
            const course = findByCourseCode(data, args[1]);
            const tanggal = args[2];
        
            if (!course) 
                return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Mata Kuliah tidak ditemukan.");
            
            if (!isValidDate(tanggal)) 
                return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Format tanggal salah. Gunakan DD-MM-YYYY");
            
            const [day, month, year] = tanggal.split("-");
            const dateEx = `${year}-${month}-${day}`;

            const exists = await query(db,
                "SELECT * FROM mata_kuliah WHERE hari_tanggal = ? AND course_code = ? AND deleted_at IS NULL",
                [dateEx, course.course_code]
            );

            if (exists.length > 0) {
                return sendCommandButtons(sock, sender, "Mata Kuliah", "⚠️ Mata Kuliah ini sudah dijadwalkan pada tanggal tersebut.");
            }

            await query(db,
                "INSERT INTO mata_kuliah (hari_tanggal, course_code, course_name, start_time, finish_time, room, student_name) VALUES (?, ?, ?, ?, ?, ?, ?)",
                [dateEx, course.course_code, course.course_name, course.start_time, course.finish_time, course.room, course.student_name]
            );

            return sendCommandButtons(sock, sender, "Mata Kuliah", "✅ Mata Kuliah berhasil ditambahkan.");
        }
        
        if (args[0] === "view") {
            let date = new Date();

            if (args[1]) {
                if (args[1] === "besok") {
                    date.setDate(date.getDate() + 1);
                } else {
                    if (!isValidDate(args[1]))
                        return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Format tanggal salah. Gunakan DD-MM-YYYY");
                    
                    const [day, month, year] = args[1].split("-").map(Number);
                    date = new Date(Date.UTC(year, month - 1, day));
                }
            }
            
            const tanggal = date.toISOString().slice(0, 10);
            const hari_tanggal = date.toLocaleDateString("id-ID", { 
                weekday: "long", day: "numeric", month: "long", year: "numeric"
            });

            const result = await query(db,
                "SELECT * FROM mata_kuliah WHERE hari_tanggal = ? AND deleted_at IS NULL ORDER BY start_time ASC",
                [tanggal]
            );

            if (result.length === 0) {
                return sendCommandButtons(sock, sender, "Mata Kuliah", `❌ Tidak ada mata kuliah pada ${hari_tanggal}.`);
            }

            let text = `📅 Mata Kuliah ${hari_tanggal}`;
            result.forEach(i => {
                text += `\n\n# ${i.id}`;
                text += `\n📑 ${i.course_name}`;
                text += `\n⏰ ${i.start_time.slice(0,5)} - ${i.finish_time.slice(0,5)}`;
                text += `\n🏢 ${i.room}`;
                text += `\n👨‍🎓 ${i.student_name || "Tidak diset"}`;
            });

            return reply(text);
        }
        
        if (args[0] === "edit") {
            if (!(await hasPermission(db, msg)))
                return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Anda tidak memiliki izin untuk menggunakan perintah ini.");

            if (!args[1]) return sendCommandButtons(sock, sender, "Mata Kuliah", 
                "Mengubah jadwal mata kuliah yang ada.", 
                "mk edit [id] [hari_tanggal / start_time / finish_time / room] [new value]",
                "mk edit 1 hari_tanggal 01-01-1997"
            );

            const data = await query(db, "SELECT * FROM mata_kuliah WHERE id = ? AND deleted_at IS NULL", [args[1]]);
            if (data.length === 0) return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Mata Kuliah tidak ditemukan.");

            let field = args[2];
            let value = args.slice(3).join(" ");

            if (field === "hari_tanggal") {
                if (!isValidDate(value)) 
                    return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Format tanggal salah. Gunakan DD-MM-YYYY", "mk edit [id] hari_tanggal [new value]", `mk edit ${args[1]} hari_tanggal 01-01-1997`);

                const [day, month, year] = value.split("-");
                value = `${year}-${month}-${day}`;
            } else if (field === "start_time") {
                if (!isValidTime(value)) 
                    return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Format waktu salah. Gunakan HH:MM", "mk edit [id] start_time [new value]", `mk edit ${args[1]} start_time 10:00`);

                if (!isValidTimeSF(value, data[0].finish_time)) 
                    return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Start time tidak boleh lebih besar atau sama dengan finish time.", "mk edit [id] start_time [new value]", `mk edit ${args[1]} start_time 10:00`);
            } else if (field === "finish_time") {
                if (!isValidTime(value)) 
                    return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Format waktu salah. Gunakan HH:MM", "mk edit [id] finish_time [new value]", `mk edit ${args[1]} finish_time 11:00`);
                
                if (!isValidTimeSF(data[0].start_time, value)) 
                    return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Finish time tidak boleh lebih kecil atau sama dengan start time.", "mk edit [id] finish_time [new value]", `mk edit ${args[1]} finish_time 11:00`);
            } else if (field === "room") {
                if (value.length > 64) 
                    return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Room tidak boleh lebih dari 64 karakter.", "mk edit [id] room [new value]", `mk edit ${args[1]} room Laboratorium TRPL`);
            } else 
                return sendCommandButtons(sock, sender, "Mata Kuliah", "Mengubah jadwal mata kuliah yang ada.", "mk edit [id] [hari_tanggal / start_time / finish_time / room] [new value]", "mk edit 1 hari_tanggal 01-01-1997");

            await query(db, `UPDATE mata_kuliah SET ${field} = ? WHERE id = ?`, [value, args[1]]);
            return sendCommandButtons(sock, sender, "Mata Kuliah", "✅ Mata Kuliah berhasil diubah.");
        }
        
        if (args[0] === "remove") {
            if (!(await hasPermission(db, msg)))
                return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Anda tidak memiliki izin untuk menggunakan perintah ini.");

            if (!args[1]) return sendCommandButtons(sock, sender, "Mata Kuliah", 
                "Menghapus jadwal mata kuliah.", 
                "mk remove [id]", 
                "mk remove 1"
            );

            const data = await query(db, "SELECT * FROM mata_kuliah WHERE id = ? AND deleted_at IS NULL", [args[1]]);
            if (data.length === 0) return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Mata Kuliah tidak ditemukan.");

            await query(db, "UPDATE mata_kuliah SET deleted_at = NOW() WHERE id = ?", [args[1]]);
            return sendCommandButtons(sock, sender, "Mata Kuliah", "✅ Mata Kuliah berhasil dihapus.");
        } 

        return sendCommandButtons(sock, sender, "Mata Kuliah", "Menampilkan dan mengelola mata kuliah.", "mk [add / view / edit / remove]", "mk view");
    }
};
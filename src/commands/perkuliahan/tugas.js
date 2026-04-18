const query = require("../../database/query");
const config = require("../../utils/config");

const { hasPermission } = require("../../utils/permission");
const { loadJadwal, findByCourseCode } = require("../../services/courseService");
const { isValidDate, isValidTime, formatDate, formatDateEx } = require("../../utils/validator");
const { sendCommandButtons } = require("../../services/whatsapp/sendCommandButtons");

const renderDetail = (data) => {
    let text = "📚 Detail Tugas Kuliah";
    text += `\n\n📌 ID: ${data.id}`;
    text += `\n📑 ${data.course_name}`;
    text += `\n👤 Tipe: ${data.type}`;
    text += `\n📝 Deskripsi: ${data.description || "-"}`;
    text += `\n⏰ Penugasan: ${formatDateEx(data.given_date)}`;
    text += `\n⏰ Deadline: ${formatDateEx(data.deadline_date)}, ${data.deadline_time.slice(0, 5)}`;

    return text;
};

const renderList = (data) => {
    let text = `📚 Daftar Tugas Kuliah`;
    data.forEach(t => {
        text += `\n\n📑 ${t.course_name}`;
        text += `\n📌 ID: ${t.id}`;
        text += `\n👤 Tipe: ${t.type}`;
        text += `\n⏰ Deadline: ${formatDateEx(t.deadline_date)}, ${t.deadline_time.slice(0, 5)}`;
    });

    text += `\n\n🔎 Gunakan command \`${config.prefix}tugas view [id]\` untuk melihat detail tugas.`;
    return text;
};

module.exports = {
    name: "tugas",
    aliases: ["tgs"],

    async execute({ sock, msg, sender, pushName, body, reply }, args, db) {
        if (args[0]?.toLowerCase() === "add") {
            if (!(await hasPermission(db, msg)))
                return sendCommandButtons(sock, sender, "Tugas Kuliah", "❌ Anda tidak memiliki izin untuk menggunakan perintah ini.");
            
            if (!args[1]) return sendCommandButtons(sock, sender, "Tugas Kuliah", 
                "Menambahkan tugas kuliah baru.", 
                "tugas add [course code] [type] [tanggal pemberian] [tanggal pengumpulan] [waktu pengumpulan]", 
                "tugas add LAB61123 individu 01-01-1997 01-01-1997 23:59"
            );
            
            const data = loadJadwal();
            const course = findByCourseCode(data, args[1]);
            const tgs_type = args[2];
            const tgs_given_date = args[3];
            const tgs_deadline_date = args[4];
            const tgs_deadline_time = args[5];
            
            if (!course) 
                return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Mata Kuliah tidak ditemukan.");

            if (tgs_type !== "individu" && tgs_type !== "kelompok")
                return sendCommandButtons(sock, sender, "Tugas Kuliah", "❌ Tipe tugas tidak valid. Gunakan 'individu' atau 'kelompok'.");

            if (!isValidDate(tgs_given_date))
                return sendCommandButtons(sock, sender, "Tugas Kuliah", "❌ Format tanggal pemberian salah. Gunakan DD-MM-YYYY");

            if (!isValidDate(tgs_deadline_date))
                return sendCommandButtons(sock, sender, "Tugas Kuliah", "❌ Format tanggal pengumpulan salah. Gunakan DD-MM-YYYY");

            if (!isValidTime(tgs_deadline_time))
                return sendCommandButtons(sock, sender, "Tugas Kuliah", "❌ Format waktu pengumpulan salah. Gunakan HH:MM");

            await query(db,
                "INSERT INTO tugas_kuliah (type, course_code, course_name, given_date, deadline_date, deadline_time) VALUES (?, ?, ?, ?, ?, ?)",
                [tgs_type, course.course_code, course.course_name, formatDate(tgs_given_date), formatDate(tgs_deadline_date), tgs_deadline_time]
            );

            return sendCommandButtons(sock, sender, "Tugas Kuliah", "✅ Tugas Kuliah berhasil ditambahkan.");
        }

        if (args[0]?.toLowerCase() === "view") {
            const id = args[1];

            if (id) {
                const result = await query(db,
                    "SELECT * FROM tugas_kuliah WHERE id = ? AND deleted_at IS NULL", [id]
                );

                if (!result.length)
                    return sendCommandButtons(sock, sender, "Tugas Kuliah", "❌ Tugas kuliah tidak ditemukan.");

                return reply(renderDetail(result[0]));
            }

            const result = await query(db,
                "SELECT * FROM tugas_kuliah WHERE deadline_date >= CURDATE() AND deleted_at IS NULL"
            );

            if (!result.length)
                return sendCommandButtons(sock, sender, "Tugas Kuliah", "📭 Tidak ada tugas kuliah yang tersedia.");

            return reply(renderList(result));
        }

        if (args[0]?.toLowerCase() === "edit") {
            if (!(await hasPermission(db, msg)))
                return sendCommandButtons(sock, sender, "Tugas Kuliah", "❌ Anda tidak memiliki izin untuk menggunakan perintah ini.");
            
            if (!args[1]) return sendCommandButtons(sock, sender, "Tugas Kuliah", 
                "Mengubah tugas kuliah yang ada.", 
                "tugas edit [id] [type / description / given_date / deadline_date / deadline_time] [new value]",
                "tugas edit 1 description Membuat search engine menggunakan PHP"
            );

            const data = await query(db, "SELECT * FROM tugas_kuliah WHERE id = ? AND deleted_at IS NULL", [args[1]]);
            if (data.length === 0) return sendCommandButtons(sock, sender, "Tugas Kuliah", "❌ Tugas Kuliah tidak ditemukan.");

            let field = args[2];
            let value = args.slice(3).join(" ");

            if (field === "type") {
                const validTypes = ["individu", "kelompok"];

                if (!validTypes.includes(value?.toLowerCase())) 
                    return sendCommandButtons(sock, sender, "Tugas Kuliah", "❌ Tipe tugas tidak valid. Gunakan 'individu' atau 'kelompok'.");
            } else if (field === "description") {
                if (value.length > 255) 
                    return sendCommandButtons(sock, sender, "Tugas Kuliah", "❌ Deskripsi tidak boleh lebih dari 255 karakter.");
            } else if (field === "given_date") {
                if (!isValidDate(value))
                    return sendCommandButtons(sock, sender, "Tugas Kuliah", "❌ Format tanggal pemberian salah. Gunakan DD-MM-YYYY");
            
                value = formatDate(value);
            } else if (field === "deadline_date") {
                if (!isValidDate(value))
                    return sendCommandButtons(sock, sender, "Tugas Kuliah", "❌ Format tanggal pengumpulan salah. Gunakan DD-MM-YYYY");
            
                value = formatDate(value);
            } else if (field === "deadline_time") {
                if (!isValidTime(value))
                    return sendCommandButtons(sock, sender, "Tugas Kuliah", "❌ Format waktu pengumpulan salah. Gunakan HH:MM");
            } else
                return sendCommandButtons(sock, sender, "Tugas Kuliah", 
                    "Mengubah tugas kuliah yang ada.", 
                    "tugas edit [id] [type / description / given_date / deadline_date / deadline_time] [new value]",
                    "tugas edit 1 description Membuat search engine menggunakan PHP"
                );

            await query(db, `UPDATE tugas_kuliah SET ${field} = ?, updated_at = NOW() WHERE id = ?`, [value, args[1]]);
            return sendCommandButtons(sock, sender, "Tugas Kuliah", "✅ Tugas Kuliah berhasil diubah.");
        }

        if (args[0]?.toLowerCase() === "remove") {
            if (!(await hasPermission(db, msg)))
                return sendCommandButtons(sock, sender, "Mata Kuliah", "❌ Anda tidak memiliki izin untuk menggunakan perintah ini.");

            if (!args[1]) return sendCommandButtons(sock, sender, "Tugas Kuliah", 
                "Menghapus tugas kuliah yang ada.", 
                "tugas remove [id]", 
                "tugas remove 1"
            );

            const data = await query(db, "SELECT * FROM tugas_kuliah WHERE id = ? AND deleted_at IS NULL", [args[1]]);
            if (data.length === 0) return sendCommandButtons(sock, sender, "Tugas Kuliah", "❌ Tugas Kuliah tidak ditemukan.");

            await query(db, "UPDATE tugas_kuliah SET deleted_at = NOW() WHERE id = ?", [args[1]]);
            return sendCommandButtons(sock, sender, "Tugas Kuliah", "✅ Tugas Kuliah berhasil dihapus.");
        }

        return sendCommandButtons(sock, sender, "Tugas Kuliah", "Menampilkan dan mengelola tugas kuliah.", "tugas [add / view / edit / remove]", "tugas view");
    }
}
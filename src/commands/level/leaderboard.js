const { sendButtons } = require('baileys_helper');

const config = require('../../utils/config');
const query = require("../../database/query");

module.exports = {
    name: "leaderboard",
    aliases: ["lb"],

    async execute({ sock, msg, sender, pushName, body, reply }, args, db) {
        const result = await query(db,
            "SELECT name, level, xp FROM users ORDER BY xp DESC LIMIT 5"
        );

        if (!result.length)
            return await sendButtons(sock, sender, {
                title: "🏆 Leaderboard",
                text: "❌ Belum ada data leaderboard.",
                footer: config.footer,
                buttons: [
                    {
                        id: 'a!help',
                        text: 'Explore Commands',
                    }
                ]
            });

        const medals = ["🥇", "🥈", "🥉"];

        const text = result
            .map((user, index) => {
                const medal = medals[index] || "";
                return [
                    `${index + 1}. ${user.name || "Unknown"} ${medal}`,
                    `• ⭐ Level ${user.level} • ✨ ${user.xp} XP`
                ].join("\n");
            })
            .join("\n");

        return await sendButtons(sock, sender, {
            title: "🏆 Leaderboard",
            text,
            footer: config.footer,
            buttons: [
                {
                    id: 'a!help',
                    text: 'Explore Commands',
                }
            ]
        });
    }
}
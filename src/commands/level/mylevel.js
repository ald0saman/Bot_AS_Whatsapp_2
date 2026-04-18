const createRankCard = require("../../utils/createRankCard");

const { sendButtons } = require('baileys_helper');
const { Sticker } = require("wa-sticker-formatter");

const config = require('../../utils/config');
const query = require("../../database/query");

module.exports = {
    name: "mylevel",
    aliases: ["mlv"],

    async execute({ sock, msg, sender, pushName, body, reply }, args, db) {
        const userId = msg.key.participant || msg.key.remoteJid;

        const getProfilePic = async (sock, userId) => {
            try {
                return await sock.profilePictureUrl(userId, "image");
            } catch {
                return "./src/data/avatar/image.jpg";
            }
        };
        
        let profilePic = await getProfilePic(sock, userId);

        const getUser = async () => {
            const res = await query(db, "SELECT * FROM users WHERE remote_jid = ?", [userId]);
            return res[0] || null;
        };

        let user = await getUser();
        if (!user)
            return await sendButtons(sock, sender, {
                title: config.name,
                text: `❌ Anda belum terdaftar.`,
                footer: config.footer,
                buttons: [
                    {
                        id: 'a!help',
                        text: 'Explore Commands',
                    }
                ]
            });

        const DAILY_LIMIT = 1000;
        const xpForNextLevel = (level) => level * level * DAILY_LIMIT;

        const buffer = await createRankCard({
            name: pushName,
            level: user.level,
            xp: user.xp,
            maxXp: xpForNextLevel(user.level),
            avatar: profilePic
        });

        const sticker = new Sticker(buffer, {
            author: config.name,
        });

        await sock.sendMessage(sender, {
            sticker: await sticker.toBuffer()
        });
    }
}
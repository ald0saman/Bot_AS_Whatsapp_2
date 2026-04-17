const { sendButtons } = require('baileys_helper');

const config = require("../utils/config");

module.exports = async function handleLevel({ sock, db, msg, query }) {
    const userId = msg.key.participant || msg.key.remoteJid || "";
    const userName = msg.pushName || "";
    const today = new Date().toISOString().slice(0, 10);

    const getUser = async () => {
        const res = await query(db, "SELECT * FROM users WHERE remote_jid = ?", [userId]);
        return res[0] || null;
    };

    const createUser = async () => {
        await query(db, "INSERT INTO users (remote_jid, name) VALUES (?, ?)", [userId, userName]);
    };

    const isSameDay = (date) =>
        date && new Date(date).toISOString().slice(0, 10) === today;

    const calculateXp = (len = 0) => Math.min(len, 20);

    const DAILY_LIMIT = 1000;

    const calculateLevel = (xp) => {
        return Math.floor(Math.sqrt(xp / DAILY_LIMIT)) + 1;
    };

    let user = await getUser();

    if (!user) {
        await createUser();
        return;
    }
    
    let xpToday = isSameDay(user.updated_at) ? user.xp_today : 0;
    
    const messageLength = msg.message?.conversation?.length || 0;
    const gainedXp = calculateXp(messageLength);

    if (xpToday + gainedXp > DAILY_LIMIT) return;
    
    const newXp = user.xp + gainedXp;
    const oldLevel = user.level || 1;
    const newLevel = calculateLevel(newXp);

    const levelUp = newLevel > oldLevel;

    await query(db,
        "UPDATE users SET name = ?, xp_today = ?, xp = ?, level = ?, updated_at = NOW() WHERE id = ?",
        [userName, xpToday + gainedXp, newXp, newLevel, user.id]
    );

    if (levelUp) {
        await sendButtons(sock, msg.key.remoteJid, {
            title: config.name,
            text: `🎉 Selamat ${msg.pushName}, kamu baru saja naik ke level ${newLevel}!`,
            footer: config.footer,
            buttons: [
                {
                    id: '!mylevel',
                    text: 'My Level',
                }
            ]
        });
    }
};
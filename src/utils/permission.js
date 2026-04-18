const query = require("../database/query");

async function hasPermission(db, msg) {
    const res = await query(db, "SELECT 1 FROM users WHERE remote_jid = ? AND is_leader = 1", [(msg.key.participant || msg.key.remoteJid)]);
    return res.length > 0;
};

module.exports = { hasPermission };
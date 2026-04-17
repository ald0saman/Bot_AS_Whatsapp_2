require('dotenv').config();

module.exports = {
    prefix: process.env.CONFIG_PREFIX,
    name: process.env.CONFIG_NAME,
    footer: process.env.CONFIG_FOOTER,
    usePairingCode: process.env.CONFIG_PAIRING_CODE === 'true'
};
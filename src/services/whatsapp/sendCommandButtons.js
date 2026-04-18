const config = require('../../utils/config');
const { sendButtons } = require('baileys_helper');

const createQuickReply = (id, text) => ({ id, text });

const createUrlButton = (text, url) => ({
    name: 'cta_url',
    buttonParamsJson: JSON.stringify({
        display_text: text,
        url
    })
});

const sendCommandButtons = async (sock, sender, name, desc, usag, exam) => {
    try {
        if (!sock || !sender) return;

        return await sendButtons(sock, sender, {
            title: `📘 Command - ${name}`,
            text: [desc, usag && `• Usage: ${config.prefix}${usag}`, exam && `• Example: ${config.prefix}${exam}`].filter(Boolean).join('\n'),
            footer: config.footer,
            buttons: [
                {
                    id: 'a!help',
                    text: 'Explore Commands',
                }
            ]
        });
    } catch (err) {
        console.error('[sendCommandButtons ERROR]:', err.message);
    }
};

module.exports = {
    sendCommandButtons,
    createQuickReply,
    createUrlButton
};
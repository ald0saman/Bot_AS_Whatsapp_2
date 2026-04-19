const { downloadContentFromMessage } = require('@whiskeysockets/baileys');
const { sendButtons } = require('baileys_helper');

const config = require('../../utils/config');

module.exports = {
    name: "resend",
    aliases: ["rs", "save", "sv"],

    async execute({ sock, msg, sender, pushName, body, reply }, args, db) {
        const quoted = msg.message?.extendedTextMessage?.contextInfo?.quotedMessage;
        const viewOnce = quoted?.viewOnceMessage?.message;
        const media =
            viewOnce?.imageMessage ||
            viewOnce?.videoMessage ||
            viewOnce?.audioMessage ||
            quoted?.imageMessage ||
            quoted?.videoMessage ||
            quoted?.audioMessage;
            
        if (!media)
            return sendButtons(sock, sender, {
                title: config.name,
                text: '❌ Pesan yang Anda balas tidak mengandung media.',
                footer: config.footer,
                buttons: [
                    {
                        id: 'a!help',
                        text: 'Explore Commands',
                    }
                ]
            });
            
        const type = (media.mimetype || "").split("/")[0];

        if (!["image", "video", "audio"].includes(type))
            return sendButtons(sock, sender, {
                title: config.name,
                text: '❌ Media tidak valid. Hanya mendukung image, video, dan audio.',
                footer: config.footer,
                buttons: [
                    {
                        id: 'a!help',
                        text: 'Explore Commands',
                    }
                ]
            });

        const stream = await downloadContentFromMessage(media, type);

        let buffer = Buffer.from([]);
        for await (const chunk of stream) {
            buffer = Buffer.concat([buffer, chunk]);
        }

        const message = {
            [type]: buffer
        };

        if (type !== "audio") {
            message.caption = media.caption || "";
        }

        await sock.sendMessage(sender, message);
    }
};
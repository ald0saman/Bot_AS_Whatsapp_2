const fs = require("fs");

const config = require('../../utils/config');

const { sendInteractiveMessage } = require('baileys_helper');

module.exports = {
    name: "help",
    aliases: ["h"],

    async execute({ sock, msg, sender, pushName, body, reply }, args, db) {
        const jsonCommand = JSON.parse(fs.readFileSync("./src/data/command.json","utf8"));

        await sendInteractiveMessage(sock, sender, {
            title: config.name,
            text: 'Halo! 👋 Saya Whatsapp Bot yang siap membantu Anda.\n\n👇 Berikut daftar command yang bisa kamu gunakan.',
            footer: config.footer,
            interactiveButtons: [
                {
                    name: 'single_select',
                    buttonParamsJson: JSON.stringify({
                        title: 'Pilih Command',
                        sections: jsonCommand
                    })
                },
                {
                    name: 'quick_reply',
                    buttonParamsJson: JSON.stringify({ display_text: 'Info MK Besok', id: 'a!mk view besok' })
                }
            ]
        });
    }
};
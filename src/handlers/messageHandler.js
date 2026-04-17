const handleLevel = require("../services/levelService.js");
const getBody = require("../utils/messageParser.js");

const { sendButtons } = require('baileys_helper');

module.exports = (sock, db, query, config, chalk) => {
    sock.ev.on("messages.upsert", async ({ messages }) => {
        const msg = messages[0];

        if (!msg.message || msg.key.fromMe) return;

        const sender = msg.key.remoteJid;
        const pushName = msg.pushName || config.name;
        const body = getBody(msg);

        // Level System
        handleLevel({ sock, db, msg, query }).catch(console.error);

        // Logging
        const colors = ["red", "green", "yellow", "magenta", "cyan", "white", "blue"];
        const randomColor = colors[Math.floor(Math.random() * colors.length)];

        console.log(
            chalk.green.bold("[WhatsApp]"),
            chalk[randomColor](pushName),
            chalk.gray("=>"),
            chalk.white(body)
        );

        // Command handler
        if (body.startsWith(config.prefix)) {
            await sock.sendMessage(sender, { react: { text: "⏱️", key: msg.key }});

            await new Promise(resolve => setTimeout(resolve, 1000));

            const args = body.slice(1).trim().split(" ");
            const command = args.shift().toLowerCase();

            try {
                const commandFile = require(`../commands/${command}.js`);
                await commandFile.execute(
                    {
                        sock,
                        msg,
                        sender,
                        pushName,
                        body,
                        reply: (text) => sock.sendMessage(sender, { text })
                    },
                    args,
                    db
                );
            } catch {
                await sendButtons(sock, sender, {
                    title: config.name,
                    text: `❌ Command not found.`,
                    footer: config.footer,
                    buttons: [
                        {
                            id: '!help',
                            text: 'Explore Commands',
                        }
                    ]
                });
            }
            
            await sock.sendMessage(sender, { react: { text: "", key: msg.key }});
            return;
        }

        // Shortcut command
        if (body.toLowerCase() === "info mk") {
            const cmd = require(`../commands/mk.js`);
            return cmd.execute({ sock, msg, sender, pushName, body, reply: (t) => sock.sendMessage(sender, { text: t }) }, ["view"], db);
        }

        if (body.toLowerCase() === "info mk besok") {
            const cmd = require(`../commands/mk.js`);
            return cmd.execute({ sock, msg, sender, pushName, body, reply: (t) => sock.sendMessage(sender, { text: t }) }, ["view", "besok"], db);
        }
    });
};
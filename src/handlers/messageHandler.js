const handleLevel = require("../services/levelService.js");
const getBody = require("../utils/messageParser.js");

const { sendButtons } = require('baileys_helper');

const fs = require("fs");
const path = require("path");

const loadCommands = () => {
    const commands = {};
    const basePath = path.join(__dirname, "../commands");

    fs.readdirSync(basePath).forEach(folder => {
        const folderPath = path.join(basePath, folder);

        if (fs.statSync(folderPath).isDirectory()) {
            fs.readdirSync(folderPath).forEach(file => {
                if (!file.endsWith(".js")) return;

                const filePath = path.join(folderPath, file);
                const command = require(filePath);

                if (command.name) {
                    commands[command.name.toLowerCase()] = command;

                    // optional alias
                    if (command.aliases) {
                        command.aliases.forEach(alias => {
                            commands[alias.toLowerCase()] = command;
                        });
                    }
                }
            });
        }
    });

    return commands;
};

const commands = loadCommands();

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

            const args = body.slice(config.prefix.length).trim().split(/\s+/);
            const commandName = (args.shift() || "").toLowerCase();

            try {
                const command = commands[commandName];
                if (!command) throw new Error("Command not found");

                await command.execute(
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
            } catch (err) {
                console.log("Error:", err.message);

                await sendButtons(sock, sender, {
                    title: config.name,
                    text: `❌ Command not found.`,
                    footer: config.footer,
                    buttons: [
                        {
                            id: 'a!help',
                            text: 'Explore Commands',
                        }
                    ]
                });
            }
            
            await sock.sendMessage(sender, { react: { text: "", key: msg.key }});
            return;
        }

        const shortcuts = {
            "info mk": ["mk", ["view"]],
            "info mk besok": ["mk", ["view", "besok"]],
        };

        const key = body.toLowerCase();
        if (shortcuts[key]) {
            const [cmdName, cmdArgs] = shortcuts[key];
            const command = commands[cmdName];

            if (command) {
                return command.execute(
                    {
                        sock,
                        msg,
                        sender,
                        pushName,
                        body,
                        reply: (t) => sock.sendMessage(sender, { text: t })
                    },
                    cmdArgs,
                    db
                );
            }
        }
    });
};
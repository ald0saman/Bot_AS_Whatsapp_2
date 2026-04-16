const { 
    default: makeWASocket, 
    useMultiFileAuthState, 
    fetchLatestBaileysVersion, 
    proto,
    DisconnectReason 
} = require("@whiskeysockets/baileys")

const pino = require("pino")
const chalk = require("chalk")
const readline = require("readline")
const { sendInteractiveMessage } = require('baileys_helper');
const config = require('./utils/config.js');

// MySQL
const db = require("./database/mysql");

async function question(prompt) {
    process.stdout.write(prompt)
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
    })

    return new Promise((resolve) => rl.question("", (ans) => {
        rl.close()
        resolve(ans)
    }))
}

async function connectToWhatsApp() {
    const { state, saveCreds } = await useMultiFileAuthState("session")
    const { version, isLatest } = await fetchLatestBaileysVersion()

    console.log(chalk.cyan(`WhatsApp Web Version: ${version.join(".")} | Latest version status: ${isLatest}`))

    const sock = makeWASocket({
        logger: pino({ level: "silent" }),
        printQRInTerminal: !config.usePairingCode,
        auth: state,
        browser: ["Ubuntu", "Chrome", "20.0.04"],
        version: version,
        syncFullHistory: false,
        generateHighQualityLinkPreview: true,
        getMessage: async () => proto.Message.fromObject({})
    })

    sock.ev.on("creds.update", saveCreds)

    sock.ev.on("connection.update", async (update) => {
        const { connection, lastDisconnect } = update

        if (connection === "connecting") {
            console.log(chalk.yellow("Connecting to WhatsApp..."))

            if (config.usePairingCode && !sock.authState.creds.registered) {
                try {
                    const phoneNumber = await question("Enter your phone number (starting with 62):\n")
                    const cleanNumber = phoneNumber.replace(/[^0-9]/g, "")

                    const pairingCode = await sock.requestPairingCode(cleanNumber)
                    console.log(chalk.green(`Your pairing code: ${pairingCode}`))
                } catch (err) {
                    console.error(chalk.red("Failed to get pairing code:"), err)
                }
            }
        }

        if (connection === "open") {
            console.log(chalk.green("Bot successfully connected to WhatsApp"))
        }

        if (connection === "close") {
            const statusCode = lastDisconnect?.error?.output?.statusCode
            const shouldReconnect = statusCode !== DisconnectReason.loggedOut

            console.log(chalk.red(`Connection closed (code: ${statusCode})`))

            if (shouldReconnect) {
                console.log(chalk.yellow("Reconnecting..."))
                connectToWhatsApp()
            } else {
                console.log(chalk.red("Session logged out. Delete session folder."))
            }
        }
    })

    sock.ev.on("messages.upsert", async (m) => {
        const msg = m.messages[0];

        if (!msg.message || msg.key.fromMe) return;

        const body =
            msg.message?.conversation ||
            msg.message?.extendedTextMessage?.text ||
            msg.message?.buttonsResponseMessage?.selectedButtonId ||
            msg.message?.listResponseMessage?.singleSelectReply?.selectedRowId ||
            msg.message?.interactiveResponseMessage?.body?.text ||
            msg.message?.templateButtonReplyMessage?.selectedDisplayText || 
            "";

        const sender = msg.key.remoteJid
        const pushName = msg.pushName || "AS Bot"

        const colors = ["red", "green", "yellow", "magenta", "cyan", "white", "blue"]
        const randomColor = colors[Math.floor(Math.random() * colors.length)]

        console.log(chalk.green.bold("[WhatsApp]"), chalk[randomColor](pushName), chalk.gray("=>"), chalk.white(body))

        if (body.startsWith(config.prefix)) {
            const args = body.slice(1).trim().split(" ");
            const command = args.shift().toLowerCase();

            try {
                const commandFile = require(`./commands/${command}.js`);
                await commandFile.execute({ sock, msg, sender, pushName, body, reply: (text) => sock.sendMessage(sender, { text }) }, args, db);
            } catch (err) {
                // console.error(err) // optional debug
                await sock.sendMessage(sender, { text: "❌ Command not found." });
            }
        } else if (body.toLowerCase() === "ping") {
            await sendInteractiveMessage(sock, sender, {
                title: 'AS WhatsApp Bot',
                text: 'Pong 🏓\n\n👇 Berikut daftar command yang bisa kamu gunakan.',
                footer: 'Made with ♡ by Aldo Saman',
                interactiveButtons: [
                    {
                        name: 'single_select',
                        buttonParamsJson: JSON.stringify({
                            title: 'Pilih Command',
                            sections: [{
                                title: 'Perkuliahan',
                                rows: [
                                    { title: '!jadwal', description: 'Menampilkan jadwal perkuliahan', id: 'jadwal' },
                                    { title: '!mk add', description: 'Menambahkan jadwal mata kuliah baru', id: 'mk_add' },
                                    { title: '!mk view', description: 'Melihat daftar jadwal mata kuliah', id: 'mk_view' },
                                    { title: '!mk edit', description: 'Mengubah jadwal mata kuliah yang ada', id: 'mk_edit' },
                                    { title: '!mk remove', description: 'Menghapus jadwal mata kuliah', id: 'mk_remove' },
                                ]
                            }]
                        })
                    },
                    {
                        name: 'quick_reply',
                        buttonParamsJson: JSON.stringify({ display_text: 'Info MK Besok', id: 'info_mk_besok' })
                    }
                ]
            });
        } else if (body.toLowerCase() === "info mk") {
            const commandFile = require(`./commands/mk.js`);
            await commandFile.execute({ sock, msg, sender, pushName, body, reply: (text) => sock.sendMessage(sender, { text }) }, ["view"], db);
        } else if (body.toLowerCase() === "info mk besok") {
            const commandFile = require(`./commands/mk.js`);
            await commandFile.execute({ sock, msg, sender, pushName, body, reply: (text) => sock.sendMessage(sender, { text }) }, ["view", "besok"], db);
        } 
    })
}

connectToWhatsApp()
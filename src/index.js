const { 
    default: makeWASocket, 
    useMultiFileAuthState, 
    fetchLatestBaileysVersion, 
    proto,
    DisconnectReason 
} = require("@whiskeysockets/baileys")

const pino = require("pino");
const chalk = require("chalk");
const readline = require("readline");

const config = require("./utils/config");
const db = require("./database/mysql");
const query = require("./database/query");

const messageHandler = require("./handlers/messageHandler");

async function question(prompt) {
    process.stdout.write(prompt);

    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    return new Promise((resolve) =>
        rl.question("", (ans) => {
            rl.close();
            resolve(ans);
        })
    );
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

    messageHandler(sock, db, query, config, chalk);
}

connectToWhatsApp()
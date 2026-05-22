const { Telegraf, Markup } = require('telegraf');
const imaps = require('imap-simple');
const { simpleParser } = require('mailparser');
const express = require('express');

// ⚙️ CONFIGURATION
const BOT_TOKEN = '8950081911:AAE4SRoZ9y8xvExrUF-9ZjrLhgFPoF7xBqs'; // 👈 BotFather wala token yahan dalo bhai
const ADMIN_ID = '8264130152';
const GMAIL_USER = 'arifshekh1226@gmail.com';
const GMAIL_PASS = 'qcybnohybpbrgfcq';

const bot = new Telegraf(BOT_TOKEN);

let userBalances = {}; 
let usedUTRs = new Set();
let userStates = {}; 

bot.start((ctx) => {
        const userId = ctx.from.id;
            const balance = userBalances[userId] || 0;
                ctx.replyWithMarkdown(
                            `👋 **Hello Bhai! Welcome to CY SHOP.**\n\n💰 Aapka Balance: \`₹${balance}\`\n🆔 Aapki ID: \`${userId}\`\n\n━━━━━━━━━━━━━━━━━━`,
                                    Markup.inlineKeyboard([
                                                    [Markup.button.callback('🛒 Buy Root + VPhone', 'buy_root')],
                                                                [Markup.button.callback('💵 Add Balance', 'add_balance')]
                                    ])
                );
});

bot.action('add_balance', (ctx) => {
        const userId = ctx.from.id;
            const balance = userBalances[userId] || 0;
                const upiId = "xejaj@fam";
                    const payLink = `upi://pay?pa=${upiId}&pn=CY_SHOP&cu=INR&tn=Deposit_${userId}`;

                        ctx.replyWithMarkdown(
                                    `💸 **CY SHOP - AUTOMATIC WALLET SYSTEM**\n\n` +
                                            `💰 Aapka Balance: \`₹${balance}\`\n\n` +
                                                    `1️⃣ Niche diye link par click karke payment karein:\n👉 [🔗 CLICK HERE TO PAY NOW](${payLink})\n\n` +
                                                            `2️⃣ Pay karne ke baad niche button par click karke 12-digit UTR enter karein.`,
                                                                    Markup.inlineKeyboard([
                                                                                    [Markup.button.callback('✅ Payment Kar Diya (Verify)', 'ask_utr')]
                                                                    ])
                        );
});

bot.action('ask_utr', (ctx) => {
        userStates[ctx.from.id] = 'WAITING_FOR_UTR';
            ctx.reply("🆔 **Kripya apna 12-Digit Ref No. / UTR No. niche chat mein type karke bhejiye:**");
});

bot.on('text', async (ctx) => {
        const userId = ctx.from.id;
            const state = userStates[userId];
                const text = ctx.message.text.trim();

                    if (state === 'WAITING_FOR_UTR') {
                                if (text.length !== 12 || isNaN(text)) {
                                                return ctx.reply("❌ **Invalid UTR!** UTR hamesha 12 digits ka number hota hai. Dubara enter karein:");
                                }
                                        if (usedUTRs.has(text)) {
                                                        return ctx.reply("❌ **Error:** Ye UTR number pehle hi use ho chuka hai!");
                                        }

                                                ctx.reply("🔍 **Gmail Server se connect ho raha hai...** Please 10-15 seconds wait karein bhai...");
                                                        const amount = await checkGmailForUTR(text);

                                                                if (amount > 0) {
                                                                                usedUTRs.add(text);
                                                                                            userBalances[userId] = (userBalances[userId] || 0) + amount;
                                                                                                        delete userStates[userId];
                                                                                                                    ctx.replyWithMarkdown(`🎉 **INSTANT DEPOSIT SUCCESSFUL!**\n\n💰 Added Balance: \`₹${amount}\``);
                                                                                                                                bot.telegram.sendMessage(ADMIN_ID, `🤖 **ALERT:** User \`${userId}\` ne UTR \`${text}\` se **₹${amount}** add kiye.`);
                                                                } else {
                                                                                ctx.reply("❌ **Payment Not Found!** Abhi tak is UTR ka email nahi mila. Thdoi der baad dubara try karein.");
                                                                                            delete userStates[userId];
                                                                }
                    }
});

async function checkGmailForUTR(utrNumber) {
        const config = {
                    imap: { user: GMAIL_USER, password: GMAIL_PASS, host: 'imap.gmail.com', port: 993, tls: true, authTimeout: 5000 }
        };
            try {
                        const connection = await imaps.connect(config);
                                await connection.openBox('INBOX');
                                        const delay = 24 * 3600 * 1000 * 2; 
                                                const yesterday = new Date(Date.now() - delay).toISOString();
                                                        const searchCriteria = [['SINCE', yesterday]];
                                                                const messages = await connection.search(searchCriteria, { bodies: ['TEXT'], markSeen: false });
                                                                        let detectedAmount = 0;

                                                                                for (let item of messages) {
                                                                                                const all = item.parts.find(part => part.which === 'TEXT');
                                                                                                            const mail = await simpleParser(all.body);
                                                                                                                        const mailBody = mail.text ? mail.text.toLowerCase() : "";

                                                                                                                                    if (mailBody.includes(utrNumber)) {
                                                                                                                                                        let match = mailBody.match(/(?:rs\.?|inr|₹|credited|received)\s*([\d,]+(?:\.\d{1,2})?)/);
                                                                                                                                                                        if (match && match[1]) { detectedAmount = parseFloat(match[1].replace(/,/g, '')); }
                                                                                                                                                                                        break;
                                                                                                                                    }
                                                                                }
                                                                                        connection.end();
                                                                                                return detectedAmount;
            } catch (err) {
                        console.log("IMAP Error: ", err);
                                return 0;
            }
}

const app = express();
app.get('/', (req, res) => res.send('Bot is Live!'));
app.listen(process.env.PORT || 3000);
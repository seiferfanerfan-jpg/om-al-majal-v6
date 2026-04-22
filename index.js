const Baileys = require('@whiskeysockets/baileys');
const { default: makeWASocket, useMultiFileAuthState, fetchLatestBaileysVersion, DisconnectReason, delay } = Baileys;
const pino = require('pino');
const { Boom } = require('@hapi/boom');
const qrcode = require('qrcode-terminal');
const { readFileSync } = require('fs');

const AUTH_DIR = 'auth_info';
const PASSWORD = '22Seif333';
const ADMIN_NUMBER = '201226599219';
const ADMIN_JID = ADMIN_NUMBER + '@s.whatsapp.net';

const registeredUsers = new Map();
let totalUsersCount = 0, dailyMessageCount = 0, lastResetDate = new Date().toDateString(), botActive = true;
const userState = new Map(), passwordAttempts = new Map(), authenticatedUsers = new Set();

const destroyMessages = [
    "خد", "خد يبن أل شرمؤطة", "ؤلأ يأ هلفؤت رد", "أنت يألأ أشتمني", "مش عندك أيد يألأ",
    "ؤلأ أيدك في طيزك", "أه صح نسيت أني قطعتلك ايدك", "اه يالا انا قطعت ايدك",
    "انا حاسس بيك انت مكسسور", "انا دوستك يالا", "مش كان قصدي ادوسك", "خلاص متعيطش يالا",
    "انشف يا خول فين ايه", "امك صعبانه عليا اوي", "عماله تعيط ياض", "يعيني 😍 مش كان قصدي اكسرك",
    "زوبري واقف عليك", "بوس زب بابا يخول", "ي الا ي كسمك", "انزل علي رجلك ي خول",
    "هههههههههههههههههههههههههههههه", "نفسي ترد شرفك يالا", "انا المجال دا =انا",
    "يا ديوث ي ابن المعرصة ي كلب البنات", "انا هنا آلفلســطــيني آلكآرف وبــس",
    "ي معرص ي عبيط", "ي شمام ي عبيط", "ي كس ي عبيط", "بوس رجلي. يخول",
    "رد عليا ي زاني", "ي ابن الزواني", "هفضل انيك فيك", "امك شغاله في شقه دعاره ي ابن الحمارة",
    "انا كلامي دا سيف", "انا ال بااااشاا با خروف", "وطي ياسطا مص في زبي", "هديك جنيه يلا",
    "عسسسل يكسسسمك 😁😁😁😁😁😁😁"
];

async function startBot() {
    console.log('💀 جاري تشغيل النسخة V6...');
    const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
    const { version } = await fetchLatestBaileysVersion();
    const sock = makeWASocket({ version, auth: state, logger: pino({ level: 'silent' }), printQRInTerminal: true, browser: ['Om Al Majal V6', 'Chrome', '1.0.0'] });
    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', (u) => { if (u.connection === 'open') console.log('✅ متصل!'); if (u.connection === 'close') if (new Boom(u.lastDisconnect?.error)?.output?.statusCode !== DisconnectReason.loggedOut) startBot(); });

    sock.ev.on('messages.upsert', async (m) => {
        try {
            const msg = m.messages[0];
            if (!msg.message || msg.key.fromMe) return;
            const jid = msg.key.remoteJid, text = (msg.message.conversation || msg.message.extendedTextMessage?.text || "").trim(), lowerText = text.toLowerCase();
            if (!botActive && jid !== ADMIN_JID) return;

            if (lowerText === 'start') {
                if (jid === ADMIN_JID) {
                    await sock.sendMessage(jid, { text: 'أهلاً بك يا مالكي! 😈 أدخل كلمة المرور:' });
                    userState.set(jid, { step: 'admin_pass' });
                } else {
                    let user = registeredUsers.get(jid);
                    if (!user) {
                        user = { id: ++totalUsersCount, joinOrder: totalUsersCount, freeRequests: 3 };
                        registeredUsers.set(jid, user);
                        let welcome = `سيف بيعمل عظمه دلوقت ، اكتب Start بأيدك اليمين ؟ 🥸\n\nأهلاً بك في جحيمي يا رقم ${user.joinOrder}! 😈\nلديك 3 طلبات مجانية. أدخل كلمة المرور لتثبت ولاءك!`;
                        await sock.sendMessage(jid, { text: welcome });
                        await delay(500);
                        await sock.sendMessage(jid, { text: 'تواصل مع المطور : seiferfanerfan@gmail.com' });
                    }
                    userState.set(jid, { step: 'pass' });
                }
                return;
            }

            const state = userState.get(jid);
            if (state?.step === 'admin_pass' && text === PASSWORD) { authenticatedUsers.add(jid); userState.set(jid, { step: 'admin_menu' }); await sock.sendMessage(jid, { text: '✅ دخول مدير!\n1. عدد المستخدمين\n2. قائمة الأرقام\n3. حظر\n4. حظر ساعات\n5. فك حظر\n6. هجوم لانهائي\n7. عدد الرسائل\n8. تعطيل/تفعيل' }); return; }
            if (state?.step === 'pass' && text === PASSWORD) { authenticatedUsers.add(jid); userState.set(jid, { step: 'menu' }); await sock.sendMessage(jid, { text: '✅ تم الدخول!\n1. إرسال رسائل\n2. المطور\n3. ميزة تدمير الاخصام 😈\n4. صور/ملصقات' }); return; }
            if (!authenticatedUsers.has(jid)) return;

            if (state?.step === 'admin_menu') {
                if (text === '1') await sock.sendMessage(jid, { text: `المستخدمين: ${totalUsersCount}` });
                else if (text === '2') { let l = "الأرقام:\n"; registeredUsers.forEach((u, k) => l += `- ${k}\n`); await sock.sendMessage(jid, { text: l }); }
                else if (text === '6') { userState.set(jid, { step: 'admin_atk_p' }); await sock.sendMessage(jid, { text: 'أدخل الرقم:' }); }
                else if (text === '7') await sock.sendMessage(jid, { text: `رسائل اليوم: ${dailyMessageCount}` });
                else if (text === '8') { botActive = !botActive; await sock.sendMessage(jid, { text: `البوت ${botActive ? 'يعمل' : 'متوقف'}` }); }
                return;
            }

            if (state?.step === 'admin_atk_p') { userState.set(jid, { step: 'admin_atk_m', target: text.replace(/[^\d]/g, '') }); await sock.sendMessage(jid, { text: 'الرسالة:' }); return; }
            if (state?.step === 'admin_atk_m') { const t = state.target + '@s.whatsapp.net'; while(true) { await sock.sendMessage(t, { text: text }); dailyMessageCount++; await delay(1500); } }

            if (state?.step === 'menu') {
                if (text === '3') { 
                    const u = registeredUsers.get(jid);
                    if (u.freeRequests > 0) { u.freeRequests--; userState.set(jid, { step: 'dest_p' }); await sock.sendMessage(jid, { text: '😈 رقم الضحية:' }); }
                    else await sock.sendMessage(jid, { text: 'خلصت طلباتك!' });
                }
                return;
            }

            if (state?.step === 'dest_p') {
                const t = text.replace(/[^\d]/g, '') + '@s.whatsapp.net';
                await sock.sendMessage(jid, { text: '💀 بدأ التدمير...' });
                for (const m of destroyMessages) { await sock.sendMessage(t, { text: m }); dailyMessageCount++; await delay(500); }
                await sock.sendMessage(jid, { text: '✅ تم التدمير!' });
                userState.set(jid, { step: 'menu' });
            }
        } catch (e) { console.error(e); }
    });
}
startBot();

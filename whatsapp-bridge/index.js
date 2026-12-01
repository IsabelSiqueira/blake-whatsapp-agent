const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const axios = require('axios');

// Use /webhook/blake com o fluxo PUBLICADO no n8n (ou /webhook-test/blake apenas durante testes manuais)
const N8N_WEBHOOK_URL = 'http://localhost:5678/webhook/blake';

const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
});

client.on('qr', (qr) => {
    console.log('\nEscaneie o QR Code abaixo:');
    qrcode.generate(qr, { small: true });
});

client.on('authenticated', () => {
    console.log('🔐 Sessão autenticada com sucesso.');
});

client.on('auth_failure', (msg) => {
    console.error('❌ Falha na autenticação:', msg);
});

client.on('disconnected', (reason) => {
    console.warn('⚠️ WhatsApp desconectado:', reason);
});

client.on('ready', () => {
    console.log('✅ Blake está conectado e ouvindo o WhatsApp!');
});

client.on('message_create', async (msg) => {
    // Log bruto para confirmar que o WhatsApp Web está entregando eventos ao Node
    //console.log(`[LOG BRUTO] De: ${msg.from} | Tipo: ${msg.type} | Texto: "${msg.body}"`);

    const texto = (msg.body || '').trim();

    if (!texto.toLowerCase().includes('blake') || texto.startsWith('🤖')) {
        return;
    }

    console.log(`📩 Comando validado para o n8n: "${texto}"`);

    try {
        const response = await axios.post(N8N_WEBHOOK_URL, {
            mensagem: texto,
            remetente: msg.from,
            timestamp: msg.timestamp
        });

        if (response.data && response.data.resposta) {
            await msg.reply(`🤖 ${response.data.resposta}`);
            console.log('📤 Resposta enviada no WhatsApp com sucesso.');
        }
    } catch (error) {
        console.error('❌ Erro ao chamar o n8n:', error.response?.status, error.message);
    }
});

client.initialize();
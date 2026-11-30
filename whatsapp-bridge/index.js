const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const axios = require('axios');

// URL do Webhook do n8n (criaremos esse fluxo na Etapa 3)
// Usamos 'webhook-test' enquanto estivermos construindo e testando no n8n
const N8N_WEBHOOK_URL = 'http://localhost:5678/webhook-test/blake';

// Inicializa o cliente do WhatsApp salvando a sessão localmente
// LocalAuth evita ter que ler o QR Code toda vez que reiniciar o script
const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    }
});

// 1. Gera o QR Code no terminal para você conectar seu WhatsApp
client.on('qr', (qr) => {
    console.log('\nEscaneie o QR Code abaixo com o WhatsApp que será o Blake (ou o seu próprio):');
    qrcode.generate(qr, { small: true });
});

// 2. Confirma quando a conexão estiver pronta
client.on('ready', () => {
    console.log('✅ Blake está conectado e ouvindo o WhatsApp!');
});

// 3. Escuta TODAS as mensagens (inclusive as que você mesma enviar, via 'message_create')
// Usamos 'message_create' porque se você usar seu próprio número na conversa compartilhada,
// o evento comum 'message' ignoraria o que você mesma digita!
client.on('message_create', async (msg) => {
    const texto = msg.body.trim();

    // Ignora mensagens que não mencionam "blake" (case-insensitive)
    // E evita loop infinito ignorando mensagens enviadas pelo próprio robô (que começarão com "🤖")
    if (!texto.toLowerCase().includes('blake') || texto.startsWith('🤖')) {
        return;
    }

    console.log(`\n📩 Comando detectado: "${texto}"`);

    try {
        // Envia os dados da mensagem para o n8n processar
        const response = await axios.post(N8N_WEBHOOK_URL, {
            mensagem: texto,
            remetente: msg.from,
            timestamp: msg.timestamp
        });

        // Se o n8n já devolver uma resposta pronta, o Blake responde na mesma conversa
        if (response.data && response.data.resposta) {
            await msg.reply(`🤖 ${response.data.resposta}`);
        }
    } catch (error) {
        console.error('❌ Erro ao falar com o n8n (verifique se o Webhook está ativo):', error.message);
    }
});

client.initialize();
# Blake - Agente de Agenda Compartilhada no WhatsApp

Agente assistente integrado ao WhatsApp capaz de registrar compromissos em uma agenda compartilhada (Google Calendar) e consultar eventos passados e futuros utilizando processamento de linguagem natural local.

## Arquitetura do Sistema

- **WhatsApp Bridge `whatsapp-bridge/`):** Serviço em Node.js `whatsapp-web.js`) que escuta mensagens e dispara um Webhook para o n8n sempre que a palavra-chave `"Blake"` é mencionada.

- **Orquestrador `n8n-workflows/`):** Fluxo no n8n (via Docker) que coordena o recebimento do Webhook, a extração de entidades via LLM, a normalização de datas e as operações no Google Calendar.

- **LLM Local (Ollama - `qwen2.5:3b`):** Interpreta a mensagem em linguagem natural e extrai intenção `criar` ou `consultar`), título do evento, data e hora em JSON estruturado.

- **Microserviço de Datas `python-helper/`):** API em Python `FastAPI` + `dateparser`) que resolve expressões de data em português, aplica o fuso horário `America/Sao_Paulo` e gera timestamps ISO-8601.

- **Agenda (Google Calendar):** Calendário compartilhado onde os eventos são gravados e consultados.

## Como Executar Localmente

### Pré-requisitos

- Docker (rodando n8n na porta `5678`)

- Ollama instalado localmente com o modelo `qwen2.5:3b`

- Node.js e Python 3.10+

- Credencial OAuth2 da Google Calendar API configurada no n8n

### Passo a passo

1. **Subir a API de Datas (Python):**

   ```powershell

   cd python-helper

   python -m venv venv

   .\venv\Scripts\Activate.ps1

   pip install -r requirements.txt

   uvicorn main:app --host 0.0.0.0 --port 8000
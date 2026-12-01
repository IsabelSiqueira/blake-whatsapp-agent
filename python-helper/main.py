from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
import dateparser
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="Blake Date Helper")

TIMEZONE = ZoneInfo("America/Sao_Paulo")


class InterpretacaoIA(BaseModel):
    acao: str  # "criar" ou "consultar"
    evento: str | None = ""
    data_texto: str  # Ex: "30 de outubro", "20 de junho", "amanhã"
    hora_texto: str | None = ""  # Ex: "19:00" ou vazio


@app.post("/normalizar-evento")
def normalizar_evento(dados: InterpretacaoIA):
    agora = datetime.now(TIMEZONE)

    # Configura o dateparser para português e fuso de São Paulo
    # PREFER_DATES_FROM: para 'criar', assume futuro se não especificado;
    # para 'consultar', 'current_period' evita pular para o ano seguinte quando perguntamos algo passado no mesmo ano
    preferencia = "future" if dados.acao == "criar" else "current_period"

    texto_completo = f"{dados.data_texto} {dados.hora_texto}".strip()

    data_parseada = dateparser.parse(
        texto_completo,
        languages=["pt"],
        settings={
            "TIMEZONE": "America/Sao_Paulo",
            "RETURN_AS_TIMEZONE_AWARE": True,
            "RELATIVE_BASE": agora.replace(tzinfo=None),
            "PREFER_DATES_FROM": preferencia,
        },
    )

    # Fallback caso o parser não entenda a data (usa hoje)
    if not data_parseada:
        data_parseada = agora

    # Se o usuário não informou hora específica:
    # - Para CRIAR: define às 09:00 com duração de 1 hora (ou dia inteiro)
    # - Para CONSULTAR: define o intervalo do dia inteiro (00:00:00 até 23:59:59)
    tem_hora = bool(dados.hora_texto and dados.hora_texto.strip())

    if dados.acao == "consultar":
        inicio = data_parseada.replace(hour=0, minute=0, second=0, microsecond=0)
        fim = data_parseada.replace(hour=23, minute=59, second=59, microsecond=0)
    else:
        if not tem_hora:
            inicio = data_parseada.replace(hour=9, minute=0, second=0, microsecond=0)
        else:
            inicio = data_parseada.replace(second=0, microsecond=0)
        fim = inicio + timedelta(hours=1)

    return {
        "acao": dados.acao.lower().strip(),
        "evento": dados.evento.strip() if dados.evento else "Compromisso",
        "data_formatada_br": inicio.strftime("%d/%m/%Y"),
        "hora_formatada_br": inicio.strftime("%H:%M") if tem_hora else "Dia todo",
        "start_iso": inicio.isoformat(),
        "end_iso": fim.isoformat(),
    }
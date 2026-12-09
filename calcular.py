"""Calcula o Termômetro Global do dia e grava dados.json (lido pelo app do iPhone).
Mesma lógica do app do PC (termometro_core.py, validada no backtest)."""
import datetime as dt, json, os, sys
from zoneinfo import ZoneInfo
import termometro_core as core

BR = ZoneInfo("America/Sao_Paulo")
agora = dt.datetime.now(BR)
hoje = agora.date()
saida = sys.argv[1] if len(sys.argv) > 1 else "dados.json"

if hoje.weekday() >= 5:
    r = dict(data=f"{hoje:%Y-%m-%d}", total=0, sinais=[], avisos=[], fimdesemana=True)
else:
    r = core.calcular(hoje)
r["calculado"] = agora.strftime("%H:%M")
r["calculadoEm"] = agora.isoformat(timespec="seconds")

# não troca um resultado completo de hoje por um com aviso
try:
    ant = json.load(open(saida, encoding="utf-8"))
    if ant.get("data") == r["data"] and not ant.get("avisos") and r.get("avisos"):
        print("já existe resultado completo de hoje; mantido"); sys.exit(0)
except Exception:
    pass
json.dump(r, open(saida, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(r["data"], "TERMÔMETRO", r["total"], "avisos:", r["avisos"])

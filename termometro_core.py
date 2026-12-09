"""Cálculo do Termômetro Global — mesma lógica de scripts/termometro_hoje.py (validada no backtest).

EUA (ES, S&P, VIX, EWZ, VALE): fechamento de ONTEM vs ANTEONTEM (só pregões anteriores a D).
Ásia (minério Dalian, Hang Seng): fechamento de HOJE vs último anterior. Sem dado de hoje: aviso e voto 0.
O minério vem do mesmo endereço da Sina que o akshare usa (futures_zh_daily_sina, contrato contínuo I0).
"""
import datetime as dt
import json
import warnings

import numpy as np
import pandas as pd
import requests

warnings.filterwarnings("ignore")

SINA_URL = ("https://stock2.finance.sina.com.cn/futures/api/jsonp.php/var%20_V21052021_4_12="
            "/InnerFuturesNewService.getDailyKLine")

FONTES = [
    ("ES=F", "S&P futuro (ES)", "fech. ontem", False),
    ("^GSPC", "S&P 500", "fech. ontem", False),
    ("^VIX", "VIX", "cair = +1", True),
    ("EWZ", "EWZ", "Brasil em NY", False),
    ("VALE", "VALE ADR", "Vale em NY", False),
]


def minerio_dalian(symbol="I0"):
    r = requests.get(SINA_URL, params={"symbol": symbol, "type": "2021_04_12"}, timeout=20)
    r.raise_for_status()
    dados = json.loads(r.text.split("=(")[1].split(");")[0])
    df = pd.DataFrame(dados)
    return pd.Series(pd.to_numeric(df["c"], errors="coerce").values, index=pd.to_datetime(df["d"]))


def _baixa(yf, tk, D):
    s = yf.download(tk, start=D - pd.Timedelta(days=15), end=D + pd.Timedelta(days=1),
                    progress=False, auto_adjust=False)["Close"]
    s = s.squeeze()
    s.index = pd.to_datetime(s.index).tz_localize(None).normalize()
    return s


def calcular(D=None, progresso=None):
    """Retorna dict com sinais, total, avisos. progresso(i, n, nome) é chamado antes de cada fonte."""
    import yfinance as yf

    D = pd.Timestamp(D) if D is not None else pd.Timestamp(dt.date.today())
    avisos, sinais = [], []
    n = len(FONTES) + 2

    def passo(i, nome):
        if progresso:
            progresso(i, n, nome)

    for i, (tk, nome, sub, inv) in enumerate(FONTES):
        passo(i, nome)
        try:
            s = _baixa(yf, tk, D).dropna()
            s = s[s.index < D]
            r = float(s.iloc[-1] / s.iloc[-2] - 1)
            voto = int(np.sign(r) * (-1 if inv else 1))
            sinais.append(dict(nome=nome, sub=sub, ref=f"{s.index[-1]:%d/%m} vs {s.index[-2]:%d/%m}", var=r, voto=voto, ok=True))
        except Exception as e:  # sem internet ou fonte fora do ar
            avisos.append(f"{nome}: não foi possível baixar ({type(e).__name__}).")
            sinais.append(dict(nome=nome, sub=sub, ref="—", var=None, voto=0, ok=False))

    def asia(nome, serie, extra=None):
        serie = serie.dropna()
        ant = serie[serie.index < D]
        v = serie.get(D, np.nan)
        fonte = "fech. hoje"
        if (v is None or np.isnan(v)) and extra is not None:
            v, fonte = extra, "último preço hoje"
        if v is None or np.isnan(v):
            avisos.append(f"{nome}: sem dado de hoje. Só vale 0 se a bolsa estiver em feriado.")
            return dict(nome=nome, sub="sem dado de hoje", ref="—", var=None, voto=0, ok=False)
        r = float(v / ant.iloc[-1] - 1)
        if nome.startswith("Minério") and abs(r) > 0.08:
            avisos.append(f"{nome}: variação de {r*100:.1f}% (troca de contrato?). Confira.")
        return dict(nome=nome, sub=fonte, ref=f"{D:%d/%m} vs {ant.index[-1]:%d/%m}", var=r, voto=int(np.sign(r)), ok=True)

    passo(len(FONTES), "Minério Dalian")
    try:
        sinais.append(asia("Minério Dalian", minerio_dalian()))
    except Exception as e:
        avisos.append(f"Minério Dalian: não foi possível baixar ({type(e).__name__}).")
        sinais.append(dict(nome="Minério Dalian", sub="fech. hoje", ref="—", var=None, voto=0, ok=False))

    passo(len(FONTES) + 1, "Hang Seng")
    try:
        hsi = _baixa(yf, "^HSI", D)
        extra = None
        try:
            h = yf.download("^HSI", period="5d", interval="1h", progress=False)["Close"].squeeze().dropna()
            h = h[h.index.tz_convert("Asia/Hong_Kong").normalize().tz_localize(None) == D]
            if len(h):
                extra = float(h.iloc[-1])
        except Exception:
            pass
        sinais.append(asia("Hang Seng", hsi, extra))
    except Exception as e:
        avisos.append(f"Hang Seng: não foi possível baixar ({type(e).__name__}).")
        sinais.append(dict(nome="Hang Seng", sub="fech. hoje", ref="—", var=None, voto=0, ok=False))

    total = int(sum(s["voto"] for s in sinais))
    return dict(data=f"{D:%Y-%m-%d}", total=total, sinais=sinais, avisos=avisos,
                calculado=dt.datetime.now().strftime("%H:%M:%S"))


if __name__ == "__main__":
    import sys
    res = calcular(sys.argv[1] if len(sys.argv) > 1 else None, lambda i, n, nm: None)
    print(res["data"], "TERMÔMETRO", res["total"])
    for s in res["sinais"]:
        v = "" if s["var"] is None else f"{s['var'] * 100:+.2f}%"
        print(f"  {s['nome']:16s} {s['ref']:14s} {v:>8s} {s['voto']:+d}")
    for a in res["avisos"]:
        print("  !", a)

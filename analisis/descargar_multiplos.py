"""Agrega a analisis/datos/multiplos.csv la lectura de miércoles y viernes (Yahoo Finance).
Se ejecuta en GitHub Actions (ver .github/workflows/descargar-multiplos.yml)."""
import os
from datetime import date
import pandas as pd
import yfinance as yf

GRUPOS = {
    "Bebidas": {"KO": "Coca-Cola", "PEP": "PepsiCo", "KDP": "Keurig Dr Pepper", "MNST": "Monster"},
    "Autoservicio": {"COST": "Costco", "WMT": "Walmart", "KR": "Kroger", "TGT": "Target"},
    "Alimentos": {"MDLZ": "Mondelez", "GIS": "General Mills", "HSY": "Hershey", "KHC": "Kraft Heinz"},
    "Hogar y cuidado personal": {"PG": "Procter & Gamble", "CL": "Colgate", "KMB": "Kimberly-Clark", "CHD": "Church & Dwight"},
}
ARCHIVO = "analisis/datos/multiplos.csv"


def positivo(x):
    return round(x, 2) if isinstance(x, (int, float)) and 0 < x < 1000 else None


def leer(ticker):
    t = yf.Ticker(ticker)
    i = t.info
    ebitda, deuda, caja = i.get("ebitda"), i.get("totalDebt"), i.get("totalCash")
    neta = round((deuda - caja) / ebitda, 2) if ebitda and ebitda > 0 and None not in (deuda, caja) else None
    try:
        crec = round(float(t.growth_estimates.loc["+1y", "stockTrend"]) * 100, 1)
    except Exception:
        crec = None
    return {"ev_ebitda": positivo(i.get("enterpriseToEbitda")), "pe": positivo(i.get("trailingPE")),
            "deuda_ebitda": neta, "crecimiento": crec,
            "precio": i.get("currentPrice"), "upa": i.get("trailingEps")}


hoy, filas = date.today().isoformat(), []
for grupo, empresas in GRUPOS.items():
    for ticker, empresa in empresas.items():
        try:
            filas.append({"fecha": hoy, "grupo": grupo, "empresa": empresa, "ticker": ticker, **leer(ticker)})
        except Exception as e:
            print(f"Sin datos de {ticker}: {e}")
df = pd.DataFrame(filas)
if df.empty or df["ev_ebitda"].notna().sum() < len(df) / 2:
    raise SystemExit("Yahoo devolvió muy pocos datos; no se guarda la lectura.")
if os.path.exists(ARCHIVO):
    previo = pd.read_csv(ARCHIVO)
    df = pd.concat([previo[previo["fecha"] != hoy], df])
df.to_csv(ARCHIVO, index=False)
print(df.tail(16).to_string())

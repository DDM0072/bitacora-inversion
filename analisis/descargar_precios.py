"""Descarga precios ajustados diarios de Yahoo Finance y los guarda en analisis/datos/precios.csv.
Se ejecuta en GitHub Actions (ver .github/workflows/descargar-precios.yml)."""
import os
import yfinance as yf

TICKERS = ["QQQ", "VIG", "VDE", "TLT", "VTIP", "SPY", "IWM", "VEA", "VWO", "SMH"]
INICIO = "2007-01-01"

datos = yf.download(TICKERS, start=INICIO, auto_adjust=True, progress=False)["Close"]
datos = datos[TICKERS].round(4)
os.makedirs("analisis/datos", exist_ok=True)
datos.to_csv("analisis/datos/precios.csv")
print(datos.tail())
print("Primera fecha con dato por ticker:")
print(datos.apply(lambda s: s.first_valid_index()))

# 01 · Análisis del video base y arquitectura propuesta

Video: "Ho trasformato Claude in un sistema di trading 24/7 e gli ho dato 10k€ veri"
Autor: Giuseppe Castagna (en italiano, 27:23 min, publicado el 4 dic 2026)
URL: https://www.youtube.com/watch?v=5zJIWf5EzPI

---

## 1. Qué construye el video ("Castagna Capital 2.0")

Un sistema de **day trading** sobre **16 acciones de EE. UU.** que corre las 24 h en un Mac Mini,
construido con Claude Code a partir de un "contrato" (un documento de especificaciones), sin
escribir código a mano.

### Estrategia
- Cuando una acción **abre con un gap > 4 %** (hueco entre el cierre de ayer y la apertura de hoy),
  en promedio **revierte ~0,4 %** durante el día (el mercado exagera por la mañana y se corrige).
- La IA **lee la noticia** para distinguir: ¿pánico exagerado (rebota) o noticia real (sigue cayendo)?
- Regla dura: **no se mantiene nada de noche**, todo se vende antes del cierre.
- Trucos que ya NO funcionan (según su análisis): "primera media hora = última media hora" (2018),
  breakout de apertura de 2 minutos (+657 % 2016-2023, negativo hoy).

### Los 4 roles del "desk"
| Rol | Quién | Qué hace |
|---|---|---|
| **Analista** | IA (Claude) | Por la mañana mira los gaps, busca el porqué, lee noticias y balances, cita fuentes. Envía un *briefing* (15:00 hora italiana). |
| **Técnico** | Código puro | Mira precios minuto a minuto y detecta señales (el "radar"). |
| **Gestor** | IA (Claude) | Cuando el radar encuentra algo, decide sí/no y lo explica en una frase. |
| **Risk manager** | Código puro | Límites, spread, cuándo comprar. Sin emoción, solo reglas ("la jaula"). |

### Herramientas
- Claude Code (construye todo a partir del contrato), corriendo con su suscripción.
- Mac Mini encendido 24/7 (se puede usar un VPS).
- Broker Scalable Capital (CLI + servidor MCP) → compra en euros en bolsas alemanas.
- Datos: primero Yahoo Finance gratis → **falló** (datos poco fiables) → cambió a Alpaca.
- Bot de **Telegram**: briefing, propuestas de orden, botones aprobar / rechazar / "reproponer", stop loss.

### Proceso de construcción
1. Contrato con las 4 funciones y las reglas.
2. Claude hace el plan, descarga perfiles de los 16 títulos y horarios de NY.
3. Escribe el código → 46 tests → *replay* del viernes anterior.
4. "Abogado del diablo": intenta romper el sistema → encontró 2 agujeros reales y los corrigió.
5. Mejora visual: gráfico 3D + velas.

### Dashboard (tema oscuro)
- 3 pestañas: **Dinero real** · **Simulación** · **Semana pasada** (replay a velocidad 60x/300x/900x).
- P&L grande arriba a la izquierda, "carrera" 3D de los títulos, gráfico de velas en el centro.
- Columna derecha: mensajes del bot de Telegram.
- Tarjetas de los 4 roles, "la jaula" (límites diarios/semanales), posiciones, semana, registro
  (decisiones, rechazos, órdenes, mensajes), dos precios (NY y bolsa europea).

### Resultado y lecciones (lo más útil para nosotros)
- 22 trades en una semana → **−89,36 €**.
- Problemas: datos gratis malos, reglas demasiado rígidas (pocas operaciones), **aprobación manual
  = señales perdidas**, caída de internet en casa = trade perdido, semana de mercado muy mala.
- Conclusión del autor: escéptico sobre el day trading; prefiere horizontes más largos.

---

## 2. Qué tomamos y qué cambiamos

| Del video | Lo mantenemos | Lo cambiamos |
|---|---|---|
| Contrato → Claude construye | ✅ Este documento + los siguientes son nuestro contrato | — |
| 4 roles | ✅ Misma estructura | Adaptados a divisas/futuros + COT |
| Dashboard oscuro con pestañas | ✅ | El panel central será **tu indicador** (según tu captura) |
| Bot de Telegram | ✅ Para alertas cuando no estás mirando | Sin órdenes: **solo alertas y análisis**, tú operas |
| Day trading de acciones con gaps | ❌ | Análisis de **fuerza de divisas** vía futuros, RSI, Momentum, MACD, COT |
| Ejecución en broker | ❌ | No ejecutamos nada; tú decides |
| Datos gratis de Yahoo | ⚠️ Solo como respaldo | Fuente fiable a definir contigo |
| Replay / simulación | ✅ | Backtest para medir la tasa de acierto real de cada señal |

---

## 3. Arquitectura propuesta (borrador, pendiente de tus modificaciones)

### Roles adaptados
| Rol | Quién | Qué hace en nuestra app |
|---|---|---|
| **Analista (macro + COT)** | IA | Cada viernes lee el COT y cada día el calendario económico y bancos centrales → sesgo por divisa. |
| **Técnico (radar)** | Código | Calcula RSI, Momentum, MACD y fuerza de cada divisa en varias temporalidades. |
| **Gestor (síntesis)** | IA | Une todo: ranking de divisas más fuertes y más débiles, pares a vigilar, nivel de confianza y una frase con el porqué. |
| **Risk filter** | Código | Bloquea alertas con temporalidades en conflicto, noticias de alto impacto inminentes o volatilidad anómala. |

### Fuerza de cada divisa frente al dólar (futuros CME)
Cada futuro cotiza en USD por unidad de divisa → si sube, la divisa se fortalece frente al USD:
- EUR: 6E · GBP: 6B · JPY: 6J · AUD: 6A · CAD: 6C · CHF: 6S · NZD: 6N · USD: índice DX
- Fuerza de un par = fuerza de la divisa base − fuerza de la divisa cotizada.

### COT Report (CFTC, semanal)
- Informe **TFF** (Traders in Financial Futures): Dealers, Asset Managers, Leveraged Funds.
- Informe **Legacy**: Non-commercial (especuladores) vs Commercial.
- Métricas: posición neta, cambio semanal, open interest, **COT Index** 0-100 (26/52/156 semanas),
  extremos históricos y divergencias entre precio y posicionamiento.
- Fuente oficial gratuita: API pública de la CFTC (publicreporting.cftc.gov).
- Retraso: datos del martes publicados el viernes (3 días) → sirve para sesgo de swing, no para timing.

### Puntuación final ("score de confluencia")
Cada divisa recibe una puntuación de −100 a +100 combinando técnico, fuerza y COT con pesos
configurables. El backtest dirá con qué frecuencia histórica esa puntuación acertó la dirección.

---

## 4. Pendiente del usuario
- [x] Captura del indicador de ejemplo → ver `02-indicador-fuerza-y-funcionamiento-24-7.md`
- [x] Guía del video (PDF) → resumida en el documento 02
- [ ] Modificaciones propias
- [ ] Dónde corre el motor y canal de alertas

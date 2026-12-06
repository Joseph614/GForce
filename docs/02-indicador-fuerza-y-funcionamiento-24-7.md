# 02 · Indicador de Fuerza y funcionamiento 24/7

Estado: **prototipo funcionando con datos reales** (cierre del 4 dic 2026).

---

## 1. Lo que muestra tu captura ("Ejemplo de indicador.jpg")

Dos paneles de MetaTrader en temporalidad **diaria** (16 sep – 3 dic 2026):

| | Panel 1 · "Force" | Panel 2 · "Force 2.0" |
|---|---|---|
| Mercados | EUR, GBP, AUD, NZD, CAD, CHF, JPY, USD | BTC, XAU, US100, SP500, JP225, BRENT, WHEAT, DAX, USD |
| Escala | ±1,8653 (osciladores acotados) | ±2,09 |
| Elementos | Botones verdes para encender/apagar cada línea, línea de cero, niveles punteados de extremo, nombre de cada mercado al final de su línea | Igual |

Colores leídos de la leyenda: AUD granate, NZD rojo claro, CAD azul, CHF violeta, JPY rosa claro, USD negro,
BTC naranja, XAU verde, US100 granate, SP500 rojo, JP225 azul.
**EUR y GBP quedan cortados en la captura**: se asumió EUR verde y GBP naranja (pendiente de confirmar).

## 2. Lo que tomamos de la guía de Castagna (PDF "desk-trading-claude")

| De la guía | En nuestra app |
|---|---|
| `REGOLE.md`: todas las decisiones en un archivo del usuario, el código no inventa valores | `config/reglas.json`: mercados, colores, pesos y parámetros |
| Lo que es un número lo decide el **código**, la IA solo opina | La Fuerza la calcula el código; la IA (fase siguiente) solo redacta el análisis |
| Pruebas antes de fiarse de cada pieza | `pruebas/` con `node --test` (6 pruebas, incluida "el COT no mira al futuro") |
| Datos sospechosos = ninguna decisión | Pendiente: filtro de velas anómalas en el motor |
| Bot de Telegram en *long polling*, solo tu chat, token en archivo de secretos | Fase de alertas |
| Replay de días pasados | Ya existe: el gráfico guarda 1 año de historia |
| Aprobación de órdenes, ejecutor, cartera simulada | **No aplica**: no ejecutamos órdenes, solo analizamos y avisamos |

## 3. Cómo se calcula la Fuerza (implementado en `motor/`)

1. **Precios diarios** de los futuros CME de cada divisa frente al USD (6E, 6B, 6A, 6N, 6C, 6S, 6J)
   y de cada activo (BTC-USD, GC, NQ, ES, NIY, BZ, ZW, DAX, índice del dólar).
2. **Divisas, modo "cesta"**: cada divisa contra el promedio de las 8. Como todos los futuros cotizan
   contra el dólar, el USD sale de los mismos datos y las 8 líneas son coherentes entre sí.
   **Activos, modo "individual"**: cada activo sobre su propio precio.
3. **Cinco componentes**, cada uno entre −1 y +1:
   | Componente | Cálculo | Peso por defecto |
   |---|---|---|
   | Posición | Dónde está el precio dentro de su rango de 20 días | 30 % |
   | RSI | RSI(14) de Wilder, (RSI − 50) / 25 | 20 % |
   | MACD | Línea MACD(12,26,9) dividida por su desviación de 120 días | 20 % |
   | Momentum | Variación de 10 días dividida por su desviación de 120 días | 15 % |
   | COT | Índice de 52 semanas de la posición neta de los especuladores | 15 % |
4. **COT sin mirar al futuro**: el informe es del martes, pero se usa desde el viernes (cuando se publica).
5. **Escala final**: Fuerza = 2 · tanh(1,6 · media ponderada) → entre −2 y +2, como tu captura.
   Por encima de +1,5 la fuerza es extrema; por debajo de −1,5, la debilidad es extrema.
6. **Pares destacados**: diferencia de fuerza entre dos divisas, ordenadas según la convención del
   mercado (EURUSD, no USDEUR).

Las cifras **no coinciden con tu indicador de MetaTrader**, porque no conocemos su fórmula. Si nos pasas
el archivo `.mq4`/`.mq5` o el nombre exacto del indicador, se puede replicar al decimal.

## 4. ¿Cómo funciona sin que estés en el PC?

Un teléfono no puede hacer de "cerebro" 24/7: iOS y Android cierran las apps en segundo plano para
ahorrar batería, y descargar datos y calcular en el móvil solo pasa cuando la abres. La solución
(la misma conclusión del video: pasar del Mac Mini a un servidor) separa **cerebro** y **pantalla**:

```
   NUBE (siempre encendida)                     TU TELÉFONO
 ┌─────────────────────────────┐
 │ MOTOR  (cada 15-60 min)     │   página web   ┌──────────────────┐
 │  1. descarga precios y COT  │ ─────────────► │ App (PWA): icono │
 │  2. calcula la Fuerza       │                │ en tu pantalla,  │
 │  3. guarda resultados       │                │ siempre al día   │
 │  4. detecta eventos         │   Telegram     ├──────────────────┤
 │     (cruces, extremos, COT) │ ─────────────► │ Notificación     │
 │  5. resumen IA (opcional)   │                │ aunque no mires  │
 └─────────────────────────────┘                └──────────────────┘
```

- La **app del teléfono** es una página web instalable ("Añadir a pantalla de inicio"): se abre como una
  app y siempre muestra el último cálculo del motor. No hay que descargarla de ninguna tienda.
- Las **alertas** llegan por Telegram aunque el teléfono esté bloqueado.
- **Tu PC puede estar apagado.**

### Opciones para el motor
| Opción | Coste | Ventajas | Inconvenientes |
|---|---|---|---|
| **VPS Linux pequeño** (recomendado) | ~4–6 €/mes | Siempre encendido, sin cortes de casa, sirve la app y el bot, puede usar tu suscripción de Claude (`claude -p`) para el resumen IA | Hay que contratarlo (5 min) |
| GitHub Actions + página | Gratis | Sin coste | Actualiza cada ~30–60 min, menos flexible, la página sería pública o requiere plan de pago |
| Tu PC con Windows | Gratis | Ya lo tienes | Solo funciona con el PC encendido y con internet (el problema del video) |
| VPS Windows + MetaTrader 5 | ~10–20 €/mes | Datos en tiempo real de tu bróker, idénticos a tu MT | Más caro y más complejo |

## 5. Estado y próximos pasos
- [x] Motor de cálculo con datos reales (precios y COT)
- [x] Pantalla con los dos paneles, tablas, COT completo y pares destacados (funciona en el móvil)
- [x] Pruebas automáticas del cálculo
- [ ] Confirmar colores de EUR y GBP / fórmula del indicador de MetaTrader
- [ ] Elegir dónde corre el motor (VPS recomendado)
- [ ] Bot de Telegram con alertas (cruces de fuerza, entradas en zona extrema, nuevo COT, resumen diario)
- [ ] Temporalidades H4/H1 si las quieres (necesitan una fuente de datos intradía fiable)
- [ ] Resumen IA diario y semanal (analista macro + COT)

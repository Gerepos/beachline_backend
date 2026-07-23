# Redesign-Richtung entschieden (v2)

Datum: 2026-07-24

## Drei gezeigte Richtungen (responsive, Desktop + Mobile)
- R1 — `R1-broadcast-dark.html` — Broadcast Dark (Roulette #8 Cinematic): dunkel, Livestream-Sport-Optik, pulsierendes LIVE-Badge, Scoreboard-Streifen, Orange + Score-Grün
- R2 — `R2-sunlit-ocean.html` — Sunlit Ocean (Referenz: moderne Sport-Live-Apps): hell, Strand, Türkis/Koralle/Sand, runde Karten
- R3 — `R3-sport-graphic.html` — Sport Graphic (Bureau-Borsche-Schule): Swiss-Grid, expandierte Versalien, Court-Linien, Elektroblau

## Nutzerentscheidung
> "Auf jedenfall nehmen wir Broadcast Dark, Aber baue das so ein, dass man auf einen Light Mode switchen kann"

→ **R1 Broadcast Dark** gewählt, plus **Light-Mode-Toggle** (Theme umschaltbar, in localStorage gespeichert).
Wird auf das komplette React-Frontend angewandt (Landing, Formular, Turnierbaum, Ergebnis-Modal, Endstand).

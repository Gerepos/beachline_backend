# Plan: Turnierbaum-Tool (Backend-Erweiterung + Frontend)

Stand: 2026-07-23. Basiert auf Anforderungsklärung (10 Fragen, siehe unten).

## Anforderungen (Zusammenfassung der Antworten)

1. Format wählbar vor Turnierstart: Single-Elimination, Double-Elimination, oder Gruppenphase + K.O.-Phase. Jedes Format braucht eigene Bracket-Generierungslogik.
2. Mindestens 8 Teams. Nicht-Zweierpotenzen erlaubt → Freilose (Byes). Seeding kann auf WVV/DVV-Punkten (Verbands-Ranglistenpunkte) der Teams basieren.
3. Tool weist Matches Feldern (Courts) zu, inkl. Reihenfolge (Spielplan/Schedule), nicht nur Team-Paarungen.
4. Teams können vor Turnierstart sortiert/gesetzt werden (Seeding), z.B. anhand eingetragener Punkte.
5. Ergebniseingabe pro Satz mit Punktestand (nicht nur Sieger/Verlierer), damit Sätze UND Gesamtpunkte auswertbar sind.
6. Ergebnisse offen editierbar von jedem am Rechner, aber Änderungen müssen rückgängig machbar sein (Historie/Undo).
7. Turnierbaum aktualisiert sich live bei allen Betrachtenden.
8. Gruppenphase-Ergebnisse bleiben im Turnierbaum sichtbar, z.B. seitlich neben dem K.O.-Baum.
9. Frontend-Tech: keine Vorgabe, Entscheidung siehe unten.
10. Zugriff über Website mit individuellem Code pro Turnier-Instanz.

## Bereits gefixt (dieser Commit)

- `src/db/queries.ts`: `formatToTimestamp` nutzte `getDay()` (Wochentag 0-6) statt `getDate()` (Tag im Monat) → jedes Insert-Datum war falsch. Gefixt.
- `tsconfig.json`: toten `paths`-Eintrag (`"c": ["/controllers"]`) entfernt, zeigte auf nicht existierenden Ordner.

Nicht angefasst: CI-Pipeline deployt aktuell auf jeden Push ohne Test-Gate (`.github/workflows/deploy.yml`, `on: [push]`). Das ist ein Prozess-/Risiko-Thema, kein Code-Bug — separat entscheiden, nicht nebenbei geändert.

## Datenmodell-Erweiterung (nötig, bevor Frontend sinnvoll ist)

Aktuelles Schema hat nur `Tournaments` und `Teams`. Fehlt komplett: Matches, Gruppen, Sätze/Scores, Format, Seeding-Punkte.

Neue/erweiterte Tabellen (grobe Skizze, Details in eigener Migration):

- `Tournaments`: + Spalte `format` (`single_elim` | `double_elim` | `groups_ko`), + `court_count`
- `Teams`: + `seed_points` (WVV/DVV-Punkte, nullable), + `seed_position` (nach Sortierung)
- `Groups`: `group_id`, `tournament_id`, `name` — löst aktuelles lose `group_id` in `Teams` sauber ab
- `Matches`: `match_id`, `tournament_id`, `bracket` (`winner`|`loser`|`group`), `round`, `court_id`, `court_order`, `team1_id`, `team2_id`, `winner_id` (nullable), `status` (`pending`|`live`|`done`)
- `Sets`: `set_id`, `match_id`, `set_number`, `points_team1`, `points_team2`
- `MatchHistory` oder Soft-Delete auf `Sets`/`Matches` für Undo (Audit-Trail statt Hard-Delete)

## Backend-Erweiterung (vor Frontend nötig)

Aktuell gibt's nur `GET /` und Insert-Funktionen ohne Routen. Braucht komplett neue API-Schicht:

1. `POST /tournaments` — anlegen mit Format, Court-Anzahl, Team-Namen (+ optional Punkte), generiert Code/Password
2. `GET /tournaments/:code` — Turnier + aktueller Baum-Stand laden (Code-Gate, kein Login nötig)
3. Bracket-Generator-Modul (reine Logik, kein DB-Zugriff): nimmt Teamliste + Format + Byes/Seeding → erzeugt Match-Baum. Getrennt testbar (single_elim, double_elim, groups_ko sind drei Strategien).
4. Scheduler-Modul: verteilt generierte Matches auf `court_count` Felder in Reihenfolge (Round-Robin über Felder, respektiert Abhängigkeiten — Match Runde 2 erst wenn Runde 1 fertig)
5. `POST /matches/:id/result` — Satz-Ergebnisse eintragen, triggert Winner-Ermittlung + Fortschritt im Baum
6. `POST /matches/:id/undo` — letzte Eintragung zurücknehmen (Soft-Delete/Versionierung, kein Hard-Delete)
7. WebSocket-Layer (z.B. `ws` oder `socket.io`): Broadcast bei jeder Match-Änderung an alle Clients im selben Tournament-Room (Code als Room-Key)

## Frontend

**Tech-Wahl:** React + TypeScript (Vite). Begründung: gleiche Sprache wie Backend (ein Type-File für `shared.ts` Interfaces wiederverwendbar zwischen Front/Backend über ein gemeinsames Package oder Copy), großes Ökosystem für Baum-Layout (z.B. `react-brackets` oder eigenes SVG/CSS-Grid), WebSocket-Client simpel einzubinden.

**Struktur:**
- Landing Page: Code-Eingabe → lädt Turnier
- Bracket-View: K.O.-Baum in der Mitte, Gruppen seitlich links/rechts als Tabellen, klickbare Matches öffnen Detail-Modal mit Sätzen/Punkten
- Admin-Ansicht (kein separater Login, nur wer den Code hat): Ergebnis-Eingabe-Formular pro Match, Undo-Button auf zuletzt eingetragenem Ergebnis
- Live-Update via WebSocket-Subscription auf Tournament-Code

**Hosting:** gleicher Droplet, gleiche PM2-Pipeline wie Backend — React-Build als statische Dateien von Express mitausliefern (`express.static`), ein Deploy-Prozess, kein zusätzlicher Hosting-Vertrag nötig.

## Reihenfolge der Umsetzung

1. Migrationen: Groups, Matches, Sets, Tournament-Format-Spalte
2. Bracket-Generator + Scheduler als reine Funktionen (Unit-testbar ohne DB, ohne Frontend)
3. REST-Routen für Tournament anlegen + Matches abrufen
4. Ergebnis-Eingabe + Undo-Logik
5. WebSocket-Layer
6. Frontend-Grundgerüst: Code-Eingabe + Bracket-Anzeige (read-only)
7. Frontend: Ergebnis-Eingabe + Undo
8. Frontend: Gruppen-Seitenansicht + Scheduling-Anzeige (welches Team wann auf welchem Feld)

Jeder Schritt einzeln abnehmbar, bevor der nächste startet.

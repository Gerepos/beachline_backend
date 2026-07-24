# tasks/todo.md

Arbeits- und Planungsdatei gemäß `~/.claude/CLAUDE.md`. Ablauf pro Aufgabe:
**Plan schreiben → mit Nutzer abstimmen → umsetzen → verifizieren → Review festhalten → Lessons ergänzen** (`tasks/lessons.md`).

Status-Marker: `[ ]` offen · `[~]` in Arbeit · `[x]` erledigt (verifiziert).

---

## Aktuelle Aufgabe

**Mehrstufige Gruppenphase mit Platzierungs-Kaskade (`groups_ko_tiered`)**. Plan: `C:\Users\M_Gerke\.claude\plans\misty-scribbling-flute.md`.

### Plan

- [x] Schritt 1: `placementBands.ts` (reine Logik) + Unit-Tests — **Checkpoint**
- [x] Schritt 2: Migration + `tournamentQueries.ts`/`matchQueries.ts`-Anbindung + Integrationstests — **Checkpoint**
- [x] Schritt 3: Frontend (Formular, Gruppen-Panel, Band-Kaskade-Ansicht)
- [x] Schritt 4: Browser-Smoke-Test komplettes Turnier
- [x] Danach: Commit (`8fa9b9c`) + Obsidian-Vault aktualisieren ([[v1.2]], Changelog, Projektübersicht, Datenmodell, 07 - Offene Fragen)

### Fortschritt

**Schritt 1 abgeschlossen (Checkpoint erreicht):**
- `src/tournament/placementBands.ts`: `assignPlacementPools` (Rang→Pool-Zuordnung, faltet Ränge ≥ poolDepth in letzten Pool), `buildPlacementPoolMatches` (Round-Robin je Pool, nutzt jetzt exportiertes `roundRobinMatches` aus `groupStage.ts`), `crossSeedBandParticipants` (Überkreuz-Setzung zweier Ranglisten), `buildBand` (Einzel-K.-o. je Band + neues Bronze-Match, verdrahtet über bestehendes `loserNextMatchId`/`loserNextSlot`).
- `src/tournament/types.ts`: `BracketMatch.tier?`, `MatchBracket` += `'bronze'`.
- **Bug beim Bauen gefunden und gefixt:** `buildBand` verließ sich zunächst auf das `seed`-Feld der übergebenen Teams — sobald Runde-1-Verlierer ohne frischen Pool weiterkaskadieren, tragen sie noch die (dann bedeutungslosen) Seed-Werte aus dem vorigen Band, `buildWinnerRounds` fand dafür keine Sitzplätze → komplette Freilos-Runde ohne echte Spiele. Fix: `buildBand` vergibt Seeds jetzt selbst aus der Array-Reihenfolge, verlässt sich nie auf das mitgebrachte `seed`-Feld. Gefunden über Debug-Skript, das die Kaskade Band für Band durchlief.
- 14 Unit-Tests grün (`placementBands.test.ts`), u.a. das 16-Team/4×4-Gruppen/poolDepth=3-Beispiel aus dem Plan komplett bis zum letzten Team durchsimuliert, plus ungleiche Gruppengrößen bei größerem Feld (18 Teams, 5/5/4/4). `tsc --noEmit` sauber.
**Schritt 2 abgeschlossen (Checkpoint erreicht):**
- Migration `1784900000005_tiered-placement`: `Tournaments.pool_depth`, `Groups.phase` (default 1), `Matches.tier`. Additiv.
- `src/shared.ts`: `TournamentFormat` += `'groups_ko_tiered'`.
- `src/db/tournamentQueries.ts`: Phase-1-Aufbau wiederverwendet (gleicher Zweig wie `groups_ko`); neue `generatePlacementPools()` (Phase1→Phase2-Übergang) und `advanceTieredBand()` (Band-für-Band-Kaskade, ein Band pro Aufruf) + `advanceTieredTournament()` als gemeinsamer Einstiegspunkt; `poolDepth`-Validierung `2..größte Erstrunden-Gruppe`.
- `src/db/matchQueries.ts`: `addSetResult` ruft `advanceTieredTournament` nach jedem Ergebnis (billiger No-op für andere Formate); `undoLastSet` hat jetzt `assertUndoAllowed()` — sperrt Undo, sobald ein nachgelagerter Schritt (Phase 2, nächstes Band) bereits erzeugt wurde. Bug dabei gefunden: die alte `groups_ko`-Undo-Prüfung erkannte nur "irgendein Nicht-Gruppen-Match existiert", nicht "Phase-2-Pools existieren bereits" — für `groups_ko_tiered` gefixt.
- **Größerer Bug gefunden beim Testen:** `Teams.group_id` wurde beim Übergang in Phase 2 nie umgestellt — `computeGroupStandings` fand dadurch keine Teams in den neuen Pools (leere Standings, Band 1 wurde nie erzeugt). Fix: `generatePlacementPools` setzt `Teams.group_id` jetzt auf den jeweiligen Phase-2-Pool. **Wichtig für Frontend/Step 3:** `Teams.group_id` zeigt danach nicht mehr auf die ursprüngliche Phase-1-Gruppe — Phase-1-Zugehörigkeit muss aus den Phase-1-Match-Daten abgeleitet werden, nicht aus `Teams.group_id`.
- 15 neue/erweiterte Integrationstests (`tournaments.test.ts`), volle Suite **95/95 grün**, Migration lief sauber auf Test-DB. `tsc --noEmit` sauber.

**Schritt 3 abgeschlossen:**
- `frontend/src/types.ts`: `groups_ko_tiered`, `Tournament.pool_depth`, `Group.phase`, `Match.tier`, `MatchBracket += 'bronze'`, `CreateTournamentInput.poolDepth`. Hinweis-Kommentar an `Team.group_id`, dass es nach Phase-2-Start den aktuellen Pool zeigt, nicht mehr die Phase-1-Gruppe.
- `labels.ts`: Format-Label für `groups_ko_tiered`.
- `CreateTournamentForm.tsx`: neue Format-Option, "Anzahl Gruppen" jetzt auch für tiered genutzt, neues Feld "Platzierungs-Pools" mit Default = größte Erstrunden-Gruppengröße (wächst automatisch mit `groupCount` mit, wie geplant).
- `GroupsPanel.tsx`: zeigt Phase-1- und Phase-2-Gruppen als getrennte Blöcke (nutzt neues `Group.phase`, Gruppenzuordnung kam schon immer aus `Match.group_id`, nicht `Team.group_id` — daher von der Backend-Umstellung unberührt).
- Neue `TieredPlacementBracket.tsx`: rendert die Band-Kaskade pro Band als eigene Rundenspalten-Reihe (wiederverwendet bestehende `.rounds`/`.round-column`-Optik + `MatchCard`), Bronze-Match als eigene Spalte "Spiel um Platz 3".
- `BracketView.tsx`: neuer Zweig für `isTiered`.
- `tsc --noEmit` (Backend + Frontend) sauber, volle Backend-Suite erneut **95/95 grün**.

**Schritt 4 abgeschlossen (Playwright, echter Browser gegen migrierte Dev-DB):**
- Turnier mit 8 Teams, 3 Erstrunden-Gruppen (3/3/2, ungleiche Größe), poolDepth=3 komplett über die echte UI durchgespielt: Phase 1 (7 Matches) → Platzierungsgruppen (7 Matches) → Band 1 (Finalrunde, mit Freilosen) → Band 2 (Platzierungsrunde 2, inkl. Bronze-Match) → Band 3 sichtbar. 25 Matches über echte Klicks/Formulare gespielt, keine Konsolen-/Seitenfehler.
- **Zwei weitere Bugs beim Smoke-Test gefunden und gefixt:**
  1. Backend: `Teams.group_id` wurde beim Übergang in Phase 2 nie umgestellt (siehe Schritt-2-Notiz oben) — ohne Fix blieb Band 1 für immer leer.
  2. Frontend: `BracketView.tsx`s WebSocket-Realtime-Handler aktualisierte nie `bracket.groups` — neue Phase-2-/Band-Matches kamen zwar per WS an, hatten aber keine passende Gruppe zum Anzeigen und blieben unsichtbar. Fix: bei einer Match-Aktualisierung mit unbekanntem `group_id` wird das ganze Turnier neu geladen (`getTournament`) statt nur inkrementell gepatcht.
- Screenshots bestätigen: Gruppen-Panel trennt "Gruppenphase"/"Platzierungsgruppen" sauber, Band-Kaskade zeigt "Finalrunde"/"Platzierungsrunde 2/3" mit Viertelfinale/Halbfinale/Finale/Spiel um Platz 3 korrekt beschriftet.
- Danach: `tsc --noEmit` (Backend+Frontend) sauber, volle Backend-Suite erneut **95/95 grün**.

### Nächster Schritt

Commit vorbereiten, danach Obsidian-Vault aktualisieren (v1.2: Sportart/Scoring-Feature + `groups_ko_tiered`).

### Review

_(nach Abschluss: was gemacht, wie verifiziert, Caveats)_

---

## Erledigt (2026-07-24) — Sportart-Auswahl + konfigurierbares Scoring

Plan: `C:\Users\M_Gerke\.claude\plans\misty-scribbling-flute.md`

**Umgesetzt:**
- Migration `1784900000004_sport-and-scoring-config`: `Tournaments` += `sport_type` (beach/hall/grass, default beach), `points_per_set` (default 21), `deciding_set_points` (default 15), `sets_to_win` (default 2). Additiv, Defaults = altes Verhalten unverändert.
- `src/tournament/scoring.ts`: `setWinner`/`matchWinner` nehmen optionale `SetRules` (pointsPerSet/decidingSetPoints/setsToWin); "Entscheidungssatz" jetzt generisch (`2*setsToWin-1`), unterstützt Best of 1/3/5. Bugfix: `validateSetPoints` weist negative/nicht-ganzzahlige Punkte zurück (zentrale Stelle, greift überall wo `setWinner` läuft).
- `src/db/matchQueries.ts`: lädt Turnier-Regeln (`getTournamentRules`) und reicht sie an `applyResult`/`matchWinner` durch; validiert Punkte vor dem Insert (fail-fast).
- `src/db/tournamentQueries.ts`: `sportType`/`pointsPerSet`/`decidingSetPoints`/`setsToWin` im `CreateTournamentInput`; Default `pointsPerSet` sportabhängig (Halle 25, sonst 21 — echte Regel); `participantType: 'players'` nur bei `sportType: 'beach'` erlaubt (sonst 400); DVV/WVV-Punkte werden bei Nicht-Beach vor dem Team-Insert entfernt.
- Frontend `CreateTournamentForm.tsx`: Sportart-Select, Gewinnsätze-Select (Best of 1/3/5), Punkte-pro-Satz + Punkte-im-Entscheidungssatz (letzteres nur bei setsToWin>1), DVV/WVV-Felder + "2 Spieler"-Option nur bei Beach sichtbar.
- `ResultPanel.tsx`: `min={0}` als Client-Guard auf beiden Punkte-Inputs.

**Verifiziert:**
- `tsc --noEmit` Backend + Frontend: keine Fehler.
- `npm run test-local`: 11 Suites, **78/78 Tests grün** (Migration lief sauber auf Test-DB durch), inkl. neuer Tests für Best-of-1/5, negative/nicht-ganzzahlige Punkte, `sportType: 'hall'` + `participantType: 'players'` → 400, DVV/WVV-Strip bei Nicht-Beach.
- Browser-Smoke-Test **noch offen** (siehe unten).

**Browser-Verifikation (Playwright, gegen echte lokale Dev-DB `beachline`, Migration dort ebenfalls angewendet):**
- Turnier Sportart Halle, Best of 5 angelegt → Punkte-pro-Satz-Default korrekt auf 25 gesprungen, "Eingabe pro Team" + DVV/WVV-Felder korrekt ausgeblendet.
- Volle Best-of-5-Sequenz über echte HTTP-Requests gespielt (2:2 nach 4 Sätzen, Entscheidungssatz 15:10) → Match korrekt `status: done`, richtiger `winner_id`. Bestätigt: konfigurierbarer Entscheidungssatz + Gewinnsätze funktionieren korrekt im echten Flow.
- Negative Punkte: HTML5 `min={0}`-Guard verhindert bereits das Absenden im Browser (native Validierung, kein Request raus) — serverseitige Ablehnung zusätzlich durch `matches.test.ts` bestätigt.
- Beach-Default (ohne Sportart-Wechsel) weiterhin unverändert: DVV/WVV-Spalten + "2 Spieler"-Option sichtbar.

**Caveats:**
- Migration lief auf Test-DB (`test-local`) und lokaler Dev-DB (`beachline`), noch nicht auf der eigentlichen Ziel-/Prod-DB (gilt zusätzlich zum bereits offenen Merge-Punkt „Migrationen auf Prod/Dev-DB ausführen" im Backlog).

---

## Backlog / offen

- [ ] Branch `stabilization-phase-a` → `main` mergen (auf **Halt** — Nutzer will erst weitere Features; vor Merge Migrationen auf Ziel-DB prüfen).
- [ ] CI-Test-Gate vor Deploy (DEVOPS-001).
- [ ] Weitere offene Punkte siehe Obsidian: `[[07 - Offene Fragen und technische Schulden]]`, `[[Umsetzung - Phase A]]` (Abschnitt „Weiterhin offen").

---

## Erledigt

- [x] **v1.1** — DVV/WVV-Punkte, Teilnehmer-Modus (Team/2 Spieler), Double-Out-Baum-Neubau, Zwei-Code-Rollen, groups_ko-K.o.-Phase, Live-Sätze, Phase-A-Sicherheit, UI-Rebrand. Committet auf `stabilization-phase-a`, 66 Tests grün. Details: Obsidian `[[Changelog]]` / `[[v1.1]]`.

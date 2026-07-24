# Lessons

Muster aus Korrekturen — mit Regel, die den Fehler künftig verhindert. (Gemäß `~/.claude/CLAUDE.md` §3.) Neueste zuerst.

## Prozess

- **Bei großen visuellen Änderungen erst ein Mockup zeigen, dann bauen.** Der Nutzer will die Richtung sehen, bevor viel Arbeit reinfließt (Double-Out-Baum). Regel: neue/größere Visuals → statisches Mockup (HTML, per SendUserFile rendern), Freigabe abwarten, dann echt umsetzen.
- **Mockups/Diagramme aus der echten Code-Logik generieren, nicht per Hand erfinden.** Das handgemalte Verliererbaum-Mockup war strukturell falsch (Drop-ins fehlten, eine LB-Runde fehlte). Regel: wenn bestehende Logik illustriert wird, die reale Funktion (z.B. `buildDoubleElimination`) laufen lassen und daraus rendern.
- **Vor Commit/„fertig" verifizieren:** `tsc --noEmit` (Backend+Frontend) und `npm run test-local`. Nie „grün" behaupten ohne Lauf.
- **Plan zuerst in `tasks/todo.md`, mit dem Nutzer abstimmen, dann implementieren** (CLAUDE.md §1/Task-Management).

## Fachlich / Produkt

- **Teilnehmer-Benennung ist nicht selbsterklärend.** Nutzer wollte „Ein Team" = **ein** Namensfeld, „2 Spieler" = **zwei** Felder (beide Pflicht) — umgekehrt zur ersten Umsetzung. Regel: bei Label↔Feldanzahl-Zuordnungen (Team/Spieler/Doppel/Einzel) die Semantik explizit bestätigen.
- **Runden-Namen: volle Namen** („Viertelfinale", „Verlierer-Viertelfinale"), nicht Abkürzungen. Verliererbaum-Runden **nach abgestiegener WB-Runde** benennen; Konsolidierungs-Runden „· Zwischenrunde"; letzte = „Verlierer-Finale".
- **Double-Out-Baum: gespiegelt** (Gewinner links, Verlierer rechts, Finale Mitte) — der klassische Bracket-Stil ist die Erwartung.

## Layout / UI

- **Bracket vertikal strecken, nicht horizontal.** Zielschirme sind eher schmal + lang. Regel: bei Baum-Layouts primär Zeilenabstand (vertikal) erhöhen, Spalten schmal halten.
- **Lange Spalten-Überschriften innerhalb der Spaltenbreite umbrechen** (feste `width` = Spaltenbreite, `white-space: normal`), nicht nur Spalten verbreitern — sonst überlappen sie.
- **Globaler `box-sizing: border-box`** als Reset — `width:100%` + Padding lief sonst über den Rahmen (Eingabefelder, X-Button).

## Tooling

- **Obsidian-MCP `str_replace` ist unzuverlässig** (wirft sporadisch `-32602` auf manchen Dateien, auch bei reinem ASCII). Regel: für Vault-Änderungen `insert`/`append` (bzw. `obsidian_api` `app.vault.append`) nutzen; `str_replace` nur, wenn es beim ersten Versuch klappt.

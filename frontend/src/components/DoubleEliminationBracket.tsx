import { useMemo, type ReactElement } from 'react'
import type { Match, SetResult, Team } from '../types'
import { computeBracketMeta, slotText, type BracketMeta } from '../bracketMeta'

interface Props {
  matches: Match[]
  teams: Team[]
  sets: SetResult[]
  onSelectMatch: (m: Match) => void
}

const COLW = 150, CARDW = 130, CARDH = 50, ROW = 96, PADX = 20, PADTOP = 76, GUTTER = 26

function setsWon(match: Match, sets: SetResult[]) {
  const ms = sets.filter((s) => s.match_id === match.match_id)
  if (ms.length === 0) return null
  const w1 = ms.filter((s) => s.points_team1 > s.points_team2).length
  const w2 = ms.filter((s) => s.points_team2 > s.points_team1).length
  return `${w1}:${w2}`
}

export default function DoubleEliminationBracket({ matches, teams, sets, onSelectMatch }: Props) {
  const meta: BracketMeta = useMemo(() => computeBracketMeta(matches, 'double_elim'), [matches])
  const showDrops = teams.length <= 16

  const L = useMemo(() => {
    const winner = matches.filter((m) => m.bracket === 'winner')
    const loser = matches.filter((m) => m.bracket === 'loser')
    const gf = matches.find((m) => m.bracket === 'grand_final')
    const wbRounds = [...new Set(winner.map((m) => m.round))].sort((a, b) => a - b)
    const lbRounds = [...new Set(loser.map((m) => m.round))].sort((a, b) => a - b)
    const maxLb = lbRounds[lbRounds.length - 1] ?? 0

    const colOf = (m: Match) =>
      m.bracket === 'winner' ? wbRounds.indexOf(m.round)
        : m.bracket === 'grand_final' ? wbRounds.length
          : wbRounds.length + 1 + (maxLb - m.round)

    const cx = new Map<number, number>()
    const cy = new Map<number, number>()
    matches.forEach((m) => cx.set(m.match_id, PADX + colOf(m) * COLW + CARDW / 2))

    const avg = (ids: number[]) => {
      const ys = ids.map((id) => cy.get(id)).filter((v): v is number => v != null)
      return ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : PADTOP + CARDH / 2
    }

    const wbR1 = winner.filter((m) => m.round === wbRounds[0]).sort((a, b) => a.position - b.position)
    const totalH = Math.max(1, wbR1.length - 1) * ROW
    wbR1.forEach((m, i) => cy.set(m.match_id, PADTOP + i * ROW + CARDH / 2))
    wbRounds.slice(1).forEach((r) =>
      winner.filter((m) => m.round === r).forEach((m) =>
        cy.set(m.match_id, avg(winner.filter((f) => f.next_match_id === m.match_id).map((f) => f.match_id)))
      )
    )

    const lbR1 = loser.filter((m) => m.round === lbRounds[0]).sort((a, b) => a.position - b.position)
    const lbRow = lbR1.length > 1 ? totalH / (lbR1.length - 1) : 0
    lbR1.forEach((m, i) => cy.set(m.match_id, PADTOP + i * lbRow + CARDH / 2))
    lbRounds.slice(1).forEach((r) =>
      loser.filter((m) => m.round === r).forEach((m) =>
        cy.set(m.match_id, avg(loser.filter((f) => f.next_match_id === m.match_id).map((f) => f.match_id)))
      )
    )

    if (gf) cy.set(gf.match_id, avg(matches.filter((m) => m.next_match_id === gf.match_id).map((m) => m.match_id)))

    const totalCols = wbRounds.length + 1 + lbRounds.length
    const width = PADX * 2 + (totalCols - 1) * COLW + CARDW
    const height = PADTOP + totalH + CARDH + GUTTER

    const headSeen = new Set<number>()
    const headers: { x: number; name: string; kind: string }[] = []
    matches.forEach((m) => {
      const c = colOf(m)
      if (!headSeen.has(c)) {
        headSeen.add(c)
        headers.push({ x: cx.get(m.match_id)!, name: meta.roundName.get(m.match_id) ?? '', kind: m.bracket })
      }
    })

    return { cx, cy, width, height, gf }
  }, [matches, meta])

  const { cx, cy, width, height, gf } = L

  // connectors
  const paths: ReactElement[] = []
  const elbow = (sx: number, sy: number, tx: number, ty: number) => {
    const mx = (sx + tx) / 2
    return `M${sx},${sy} H${mx} V${ty} H${tx}`
  }
  matches.forEach((m) => {
    const sxL = cx.get(m.match_id)! - CARDW / 2
    const sxR = cx.get(m.match_id)! + CARDW / 2
    const sy = cy.get(m.match_id)!
    if (m.next_match_id != null) {
      const tx = cx.get(m.next_match_id)!
      const ty = cy.get(m.next_match_id)!
      const toGf = gf && m.next_match_id === gf.match_id
      const cls = toGf ? 'de-wire-gf' : m.bracket === 'winner' ? 'de-wire-w' : 'de-wire-l'
      // draw toward the target (right if target is further right, else left)
      const d = tx > cx.get(m.match_id)!
        ? elbow(sxR, sy, tx - CARDW / 2, ty)
        : elbow(sxL, sy, tx + CARDW / 2, ty)
      paths.push(<path key={`n${m.match_id}`} className={cls} d={d} />)
    }
    if (showDrops && m.loser_next_match_id != null) {
      const tx = cx.get(m.loser_next_match_id)!
      const ty = cy.get(m.loser_next_match_id)!
      // winner-bracket loser drops into the loser bracket (crosses to the right)
      paths.push(
        <path key={`l${m.match_id}`} className="de-wire-drop" d={`M${sxR},${sy} L${tx - CARDW / 2},${ty}`} />
      )
    }
  })

  // headers (one per column)
  const headSeen = new Set<number>()
  const heads: ReactElement[] = []
  matches.forEach((m) => {
    const col = Math.round((cx.get(m.match_id)! - CARDW / 2 - PADX) / COLW)
    if (!headSeen.has(col)) {
      headSeen.add(col)
      heads.push(
        <div
          key={`h${col}`}
          className={`de-head ${m.bracket}`}
          style={{ left: cx.get(m.match_id)!, top: 8, width: COLW - 16 }}
        >
          {meta.roundName.get(m.match_id)}
        </div>
      )
    }
  })

  return (
    <div className="de-scroll">
      <div className="de-board" style={{ width, height }}>
        <svg className="de-wires" width={width} height={height}>{paths}</svg>
        {heads}
        {matches.map((m) => {
          const score = setsWon(m, sets)
          const isBye = m.status === 'bye'
          const w1 = m.winner_id != null && m.winner_id === m.team1_id
          const w2 = m.winner_id != null && m.winner_id === m.team2_id
          const s1 = slotText(teams, m, 1, meta)
          const s2 = slotText(teams, m, 2, meta)
          return (
            <button
              key={m.match_id}
              className={`de-card ${m.bracket === 'grand_final' ? 'gf' : ''} status-${m.status}`}
              style={{
                left: cx.get(m.match_id)! - CARDW / 2,
                top: cy.get(m.match_id)! - CARDH / 2,
                width: CARDW,
                height: CARDH
              }}
              onClick={() => onSelectMatch(m)}
              disabled={isBye}
            >
              <div className="de-row">
                <span className={w1 ? 'de-win' : ''} title={s1}>{s1}</span>
                {score && <span className="de-score">{score}</span>}
              </div>
              <div className="de-row">
                <span className={w2 ? 'de-win' : ''} title={s2}>{s2}</span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}

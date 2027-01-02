export const towns =
    "浜松市 磐田市 掛川市 袋井市 湖西市 御前崎市 菊川市 森町".split(" "),
  ids =
    "hamamatsu iwata kakegawa fukuroi kosai omaezaki kikugawa morimachi".split(
      " ",
    ),
  fields =
    "全体 土地と住宅の値段 税・公共料金・補助 災害 通勤と交通 子育て 教育 医療と介護 買い物と暮らし 仕事と経済 人口と将来 行政・財政・まちづくり 自然と余暇".split(
      " ",
    ),
  keys =
    "all housing costs disaster access children school medical life work population planning nature".split(
      " ",
    ),
  eight = towns.map((_, i) => i);
export const pair = (a, b) =>
    "/compare/" + ids[Math.min(a, b)] + "-vs-" + ids[Math.max(a, b)] + "/",
  path = (m) => "/ranking/" + keys[m.k] + "/" + m.i + "/",
  value = (m, i) =>
    m.v[i] === null ? (m.status?.[i] || "対象外") : m.i === 65 ? "太陽光 " + m.v[i] + "万円・蓄電池 " + m.battery[i] + "万円" : m.i === 517 ? (m.v[i]*0.3025).toFixed(1)+"坪（"+m.v[i]+"㎡）" : [140,274,276,325,363,378].includes(m.i)
      ? m.v[i]
        ? "あり"
        : "なし"
      : m.i === 88
        ? "震度" + m.v[i]
        : m.v[i].toLocaleString("ja-JP") + (m.u === "—" ? "" : m.u);
export function prepare(M) {
  for (let m of M) {
    const valid = m.v.filter(Number.isFinite), lo = Math.min(...valid),
      hi = Math.max(...valid);
    m.s = m.v.map((x) =>
      x === null ? null : hi === lo ? 50 : (100 * (m.d === "高" ? x - lo : hi - x)) / (hi - lo),
    );
  }
  return M;
}
export const prices = [9, 3, 0];
export function profile(M, a) {
  const [buy, p, c, r, k, h, l, y, b, t] = a;
  let weights = [
    0,
    p,
    [3, 1, 0][c],
    r === 4 || r === 2 ? 0 : 7,
    t < 6 ? 8 : 0,
    [0, 6, 7, 6, 0][k],
    [0, 1, 1, 3, 1][k],
    [9, 3, 0][h],
    l === 2 ? 1 : l === 3 ? 2 : 5,
    t === 6 ? 4 : 1,
    [2, 1, 3][y] + (buy === 2 ? 2 : 0),
    [1, 2, 1][y],
    l === 2 ? 6 : 0,
  ];
  let rows = [],
    dest = [550, 555, 551, 552, 553, 554][t];
  for (let m of M) {
    let i = m.i,
      w = 1;
    if (m.d === "並" && i !== dest && !(i === 73 && r === 0)) continue;
    if ([518, 520, 521].includes(i) && b === 1) continue;
    if (
      (i === 534 && buy !== 0) ||
      (i === 549 && buy !== 1) ||
      (i === 46 && buy !== 0)
    )
      continue;
    if (
      [1, 16][buy] === i ||
      [46, 534, 549].includes(i) ||
      i === dest ||
      [[73], [89, 90, 91, 93], [], [386, 387, 389], []][r].includes(i) ||
      ((k === 1 || k === 2) && [139, 559].includes(i)) ||
      (k === 3 && [149, 155].includes(i)) ||
      [[201, 202, 210], [131], [], []][l].includes(i)
    )
      w = 6;
    if (i === 518 && buy === 1) w = 3;
    if (i === 1 && buy === 2) w = 2;
    if (i === dest) w = 16;
    if (i === 73 && r === 0) w = 20;
    if (i === 308 && l === 2) w = 4;
    if (r === 1 && [89, 90].includes(i)) w = 12;
    rows.push({ m, w });
  }
  let sums = Array(13).fill(0),
    counts = sums.slice();
  for (const { m, w } of rows) {
    sums[m.k] += w;
    counts[m.k]++;
  }
  weights = weights.map((v, j) => (counts[j] < 3 ? Math.min(5, v) : v));
  let total = weights.reduce((x, y) => x + y, 0);
  const scores = eight.map(() => 0);
  for (let row of rows) {
    const { m, w } = row;
    row.factor = ((w / sums[m.k]) * weights[m.k]) / total;
    for (let j = 0; j < 8; j++) {
      if (m.s[j] === null) continue;
      // Inland towns have no coastline. Reweight only the other disaster measures.
      const norm = r === 0 && m.k === 3 && j >= 6 ? sums[3] / (sums[3] - 20) : 1;
      scores[j] += m.s[j] * row.factor * norm;
    }
  }
  return {
    scores,
    rows,
    order: eight.slice().sort((a, b) => scores[b] - scores[a]),
  };
}

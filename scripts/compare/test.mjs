import { prepare, profile, prices, towns } from "../../public/score.js";
import { readFileSync } from "node:fs";
const load = (f) =>
  JSON.parse(readFileSync(new URL(f + ".json", import.meta.url)));
const M = prepare(load("metrics")),
  Q = load("questions");
const hist = towns.map(() => 0),
  by = Q.map(([, opts]) => opts.split("／").map(() => hist.slice()));
function check(a) {
  if (a.length < 10) return by[a.length].forEach((_, j) => check([...a, j]));
  const { scores, order } = profile(
    M,
    a.map((v, i) => (i === 1 ? prices[v] : v)),
  );
  if (scores.some((x) => !Number.isFinite(x) || x < 0 || x > 100))
    throw Error(a);
  hist[order[0]]++;
  a.forEach((v, i) => by[i][v][order[0]]++);
}
check([]);
console.log(
  JSON.stringify({
    towns,
    hist,
    count: hist.reduce((a, b) => a + b),
    purchase: by[0],
    risk: by[3],
  }),
);
if (hist.includes(0)) process.exitCode = 1;

import {
  towns as T,
  ids,
  prepare,
  profile,
  prices,
  pair,
  path,
  value,
} from "./score.js";
const box = document.querySelector("#quiz");
const { M, Q, contact } = await fetch("/quiz.json").then((r) => r.json());
prepare(M);
const options = Q.map((q) => q[1].split("／"));
function count(key) {
  if (
    !["enshu-lifehack.com", "www.enshu-lifehack.com"].includes(
      location.hostname,
    ) ||
    location.search
  )
    return;
  fetch(
    "https://fujigaoka-analytics-worker.hiroyukio0122.workers.dev/api/click",
    {
      method: "POST",
      keepalive: true,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        site_id: "enshu-lifehack",
        path: "/shindan/",
        url: location.origin + "/shindan/",
        event_name: "enshu_quiz_" + key,
      }),
    },
  ).catch(() => {});
}
let a = [],
  started = false,
  finished = false;
function ask() {
  let i = a.length;
  if (i === 10) return result();
  box.innerHTML =
    "<small>QUESTION　" +
    (i + 1) +
    ' / 10</small><progress max="10" value="' +
    (i + 1) +
    '"></progress><h2>' +
    Q[i][0] +
    "</h2>" +
    (i === 3
      ? "<p>がけ崩れ・地すべりは区域数を参考表示し、点数には含めません。</p>"
      : i === 9
        ? "<p>選択肢にない場合は最寄りの目的地を選んでください。磐田は磐田駅を使います。</p>"
        : "") +
    options[i]
      .map((v, j) => '<button data-j="' + j + '">' + v + "</button>")
      .join("") +
    (i ? '<button class="back">← 前の質問へ</button>' : "");
  box.querySelectorAll("[data-j]").forEach(
    (b) =>
      (b.onclick = () => {
        let j = +b.dataset.j;
        if (!started) {
          count("start");
          started = true;
        }
        a.push(i === 1 ? prices[j] : j);
        if (a.length === 10 && !finished) {
          count("finish");
          finished = true;
        }
        ask();
        window.scrollTo(0, 0);
      }),
  );
  if (i)
    box.querySelector(".back").onclick = () => {
      a.pop();
      ask();
    };
}
function result() {
  const { scores, order, rows } = profile(M, a),
    i = order[0],
    j = order[1];
  let sorted = rows
    .filter((x) => x.factor > 0 && x.m.s[i] !== null)
    .sort((x, y) => y.factor * (y.m.s[i] - 50) - x.factor * (x.m.s[i] - 50));
  const items = (l) =>
    l
      .map(
        ({ m }) =>
          '<a href="' +
          path(m) +
          '">' +
          m.t +
          "<small>" +
          value(m, i) +
          "</small></a>",
      )
      .join("");
  box.innerHTML =
    "<small>あなたの条件での相性</small><h2>" +
    T[i] +
    "が相性1位です</h2>" +
    order
      .map(
        (n, k) =>
          '<a class="row" href="/city/' +
          ids[n] +
          '/"><b>' +
          (order.findIndex((t) => scores[t] === scores[n]) + 1) +
          "位</b>" +
          T[n] +
          '<div class="rail"><div style="width:' +
          scores[n] +
          '%"></div></div><strong>' +
          scores[n].toFixed(1) +
          "点</strong></a>",
      )
      .join("") +
    "<p>通勤は役所からの道のりで比べています。実際の時間は地図で確かめてください。</p>" +
    (a[3] === 2
      ? '<p>がけ崩れについては得点に含めず、<a href="/ranking/disaster/84/">土砂災害特別警戒区域の数</a>を参考表示します。候補地の指定を個別に確認してください。</p>'
      : "") +
    '<h2>相性のよい3項目</h2><div class="list">' +
    items(sorted.slice(0, 3)) +
    '</div><h2>注意したい2項目</h2><div class="list">' +
    items(sorted.slice(-2).reverse()) +
    '</div><p><a href="' +
    pair(i, j) +
    '">' +
    T[i] +
    "と" +
    T[j] +
    'を詳しく比べる →</a></p><a class="btn" href="' +
    contact +
    '">' +
    T[i] +
    'で土地や家を探す相談 →</a><p>共有リンクには診断条件が含まれます。購入価格の回答は重みに変換します。共有先にご注意ください。</p><button id="share">結果のリンクをコピー</button><button id="edit">最後の回答を変える</button><button id="reset">最初からやり直す</button>';
  box.querySelector(".btn").onclick = () => count("contact");
  box.querySelector("#share").onclick = async (e) => {
    const url = location.origin + "/shindan/#v1-" + a.join("");
    try {
      await navigator.clipboard.writeText(url);
      e.target.textContent = "コピーしました";
    } catch {
      prompt("共有リンク", url);
    }
  };
  const reset = (n) => {
    if (n === 0) {
      started = false;
      finished = false;
    }
    history.replaceState(null, "", location.pathname + location.search);
    a = a.slice(0, n);
    ask();
    window.scrollTo(0, 0);
  };
  box.querySelector("#edit").onclick = () => reset(9);
  box.querySelector("#reset").onclick = () => reset(0);
}
function init() {
  const m = location.hash.match(/^#v1-([0-9]{10})$/);
  a = m ? [...m[1]].map(Number) : [];
  if (
    !a.every((v, i) => (i === 1 ? prices.includes(v) : v < options[i].length))
  )
    a = [];
  if (a.length === 10) {
    started = true;
    finished = true;
  }
  ask();
}
init();
window.addEventListener("hashchange", init);

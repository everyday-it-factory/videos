// 動画の2Dの図（構成図）で使う共通の部品。両シリーズで共有する。
// scene.html から <script src="../../../tools/scene-parts/icons2d.js"></script> で読み込み、window.PARTS2D を使う。
//
// 見た目は「アイコンで描く構成図」（2026-12-11、ユーザーが比較ページで選んだ案C）
// - 部品の種類は形で見分けられるようにする。形は3Dの部品（tools/scene-parts/parts3d.js）と同じ「形の辞書」
//     サーバー = 前面に段が並ぶラック / データベース = 円柱 / キャッシュ = メモリのチップと稲妻
//     利用者の端末 = ノートPCとスマホ / ロードバランサー = 1本が2本に分かれる矢印 / キュー = 箱が並んだ受け皿
//     外のサービス（カード会社など、自分たちの外にあるシステム） = 雲
//     レートリミッター（数えて、超えた分を止める係） = 門（2本の柱・上の梁に回数のランプ・横に渡した縞の遮断棒）。動画016で追加
//     ブルームフィルタ（「ない」を安く確かめる、0と1の列） = 台の上に小さなマスが横一列（0は灰色、1は青く点る）。上に3本の短い矢印。動画020で追加
//     DNS（名前から住所を引く、インターネットの電話帳） = 閉じた本（背表紙と、ページの行）に、見出しの耳。動画023で追加
//     時計（サーバーの時刻） = 丸い文字盤に12の目盛りと2本の針、下に小さな台。動画024で追加
//     AIのモデル（LLM。文章を作るAI） = 角の丸い板に文字の行3本、右上に4つの角の光の印。動画b002で追加
//     道具（AIに渡すツール） = 取っ手つきの道具箱に、スパナ。動画b002で追加
// - 色で役割（種類ごとに固定）、文字で名前。名札には役割と製品名の両方を書いてよい（例: 「キャッシュ」＋「Redis」）
// 新しい種類が要るときは、ここと parts3d.js の両方に足してから使う
(function () {
  const INK = '#1F2937';
  // 種類ごとの色（parts3d.js の TYPE と同じ）と、淡い塗りの色
  const TYPE = {
    device: { name: '利用者の端末', c: '#6B7280', t: '#F3F4F6' },
    lb:     { name: 'ロードバランサー', c: '#7C5CBF', t: '#EFEAF8' },
    server: { name: 'サーバー', c: '#2F6FB0', t: '#E8F0FA' },
    cache:  { name: 'キャッシュ', c: '#D99A1E', t: '#FDF3DC' },
    db:     { name: 'データベース', c: '#2E8B57', t: '#E6F4EC' },
    queue:  { name: 'キュー', c: '#0E7C86', t: '#E1F3F4' },
    ext:    { name: '外のサービス', c: '#A0527A', t: '#F6E9F0' },
    limiter:{ name: 'レートリミッター', c: '#8B5E3C', t: '#F3EBE3' },
    bloom:  { name: 'ブルームフィルタ', c: '#4B4FA8', t: '#ECEDF8' },
    dns:    { name: 'DNS', c: '#475569', t: '#EEF1F5' },
    clock:  { name: '時計', c: '#B45309', t: '#FDF0E1' },
    model:  { name: 'AIのモデル', c: '#B5179E', t: '#FBE7F6' },
    tool:   { name: '道具', c: '#5B6B2F', t: '#EEF2E1' },
  };
  // アイコンの中身（64x64 の座標）
  const DRAW = {
    server: (c, t) => `<rect x="14" y="5" width="36" height="54" rx="4" fill="${t}" stroke="${INK}" stroke-width="2.5"/>
      ${[10, 26, 42].map(y => `<rect x="18" y="${y}" width="28" height="12" rx="2" fill="#fff" stroke="${INK}" stroke-width="1.8"/>
      <line x1="21" y1="${y + 4}" x2="30" y2="${y + 4}" stroke="#6B7280" stroke-width="1.6"/><line x1="21" y1="${y + 8}" x2="30" y2="${y + 8}" stroke="#6B7280" stroke-width="1.6"/>
      <circle cx="38" cy="${y + 6}" r="2" fill="#22c55e"/><circle cx="43" cy="${y + 6}" r="2" fill="${c}"/>`).join('')}`,
    db: (c, t) => `<path d="M12 14 v36 a20 7 0 0 0 40 0 v-36" fill="${t}" stroke="${INK}" stroke-width="2.5"/>
      <path d="M12 26 a20 7 0 0 0 40 0 M12 38 a20 7 0 0 0 40 0" fill="none" stroke="${c}" stroke-width="2.5"/>
      <ellipse cx="32" cy="14" rx="20" ry="7" fill="#fff" stroke="${INK}" stroke-width="2.5"/>`,
    cache: (c, t) => `<rect x="14" y="14" width="36" height="36" rx="4" fill="${t}" stroke="${INK}" stroke-width="2.5"/>
      ${[20, 28, 36, 44].map(y => `<line x1="6" y1="${y}" x2="14" y2="${y}" stroke="${INK}" stroke-width="2.2"/><line x1="50" y1="${y}" x2="58" y2="${y}" stroke="${INK}" stroke-width="2.2"/>`).join('')}
      <path d="M35 18 L24 34 H31 L28 46 L40 29 H33 Z" fill="${c}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
    device: (c, t) => `<rect x="6" y="14" width="40" height="26" rx="3" fill="#DBEAFE" stroke="${INK}" stroke-width="2.5"/>
      <path d="M2 44 H50 L46 50 H6 Z" fill="${t}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="44" y="22" width="16" height="30" rx="3" fill="#fff" stroke="${INK}" stroke-width="2.5"/><line x1="49" y1="47" x2="55" y2="47" stroke="${INK}" stroke-width="2"/>`,
    lb: (c, t) => `<rect x="6" y="10" width="52" height="44" rx="8" fill="${t}" stroke="${INK}" stroke-width="2.5"/>
      <path d="M14 32 H28 M28 32 L44 20 M28 32 L44 44" fill="none" stroke="${c}" stroke-width="4" stroke-linecap="round"/>
      <path d="M40 15 L50 18 L44 26 Z M40 49 L50 46 L44 38 Z" fill="${c}"/>`,
    queue: (c, t) => `<rect x="4" y="40" width="56" height="10" rx="3" fill="${t}" stroke="${INK}" stroke-width="2.5"/>
      ${[8, 21, 34].map(x => `<rect x="${x}" y="24" width="11" height="15" rx="2" fill="#fff" stroke="${INK}" stroke-width="2"/>`).join('')}
      <rect x="47" y="24" width="11" height="15" rx="2" fill="${c}" stroke="${INK}" stroke-width="2"/>`,
    ext: (c, t) => `<path d="M16 48 H50 a10 10 0 0 0 0 -20 a14 14 0 0 0 -26 -6 a11 11 0 0 0 -8 26 Z" fill="${t}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M22 40 H44" stroke="${c}" stroke-width="4" stroke-linecap="round"/><circle cx="44" cy="40" r="4" fill="${c}"/>`,
    // 門：2本の柱と上の梁。梁に回数のランプ（3つ点灯・1つ消灯）、柱の間に縞の遮断棒
    limiter: (c, t) => `<rect x="8" y="18" width="10" height="40" rx="2" fill="${t}" stroke="${INK}" stroke-width="2.5"/>
      <rect x="46" y="18" width="10" height="40" rx="2" fill="${t}" stroke="${INK}" stroke-width="2.5"/>
      <rect x="4" y="6" width="56" height="13" rx="3" fill="${c}" stroke="${INK}" stroke-width="2.5"/>
      ${[16, 26, 36, 46].map((x, i) => `<circle cx="${x + 1}" cy="12.5" r="3" fill="${i < 3 ? '#FDE68A' : '#fff'}" stroke="${INK}" stroke-width="1.2"/>`).join('')}
      <rect x="18" y="33" width="28" height="8" fill="#fff" stroke="${INK}" stroke-width="2"/>
      ${[21, 30, 39].map(x => `<rect x="${x}" y="34" width="5" height="6" fill="${c}"/>`).join('')}`,
    // マスの帯：台の上に小さなマスが6つ横一列。点いたマス（1）は青、消えたマス（0）は灰色。上から3本の短い矢印が刺さる
    bloom: (c, t) => `<rect x="3" y="30" width="58" height="22" rx="4" fill="${t}" stroke="${INK}" stroke-width="2.5"/>
      ${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${7 + i * 8.6}" y="34" width="7" height="14" rx="1.5" fill="${[1, 3, 4].includes(i) ? '#2F6FB0' : '#E5E7EB'}" stroke="${INK}" stroke-width="1.4"/>`).join('')}
      ${[19.6, 36.8, 45.4].map((x, i) => `<path d="M${32 + (i - 1) * 6} 8 L${x} 28" stroke="${c}" stroke-width="3" stroke-linecap="round"/><path d="M${x - 3.5} 24 L${x} 30 L${x + 3.5} 24" fill="none" stroke="${c}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}
      <circle cx="32" cy="8" r="4.5" fill="${c}" stroke="${INK}" stroke-width="1.6"/>`,
    // 電話帳：閉じた本。左に濃い背表紙、表紙に名前と住所の行（短い線と長い線の組）、右の小口に見出しの耳
    dns: (c, t) => `<rect x="12" y="6" width="40" height="52" rx="4" fill="${t}" stroke="${INK}" stroke-width="2.5"/>
      <rect x="12" y="6" width="9" height="52" rx="3" fill="${c}" stroke="${INK}" stroke-width="2.5"/>
      ${[18, 29, 40].map(y => `<line x1="26" y1="${y}" x2="32" y2="${y}" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><line x1="35" y1="${y}" x2="46" y2="${y}" stroke="${c}" stroke-width="2.4" stroke-linecap="round"/>`).join('')}
      <rect x="52" y="14" width="6" height="10" rx="2" fill="#F5B700" stroke="${INK}" stroke-width="1.6"/>
      <rect x="52" y="30" width="6" height="10" rx="2" fill="#93C5FD" stroke="${INK}" stroke-width="1.6"/>`,
    // 時計：丸い文字盤（種類の色の縁）、12の目盛りのうち4つを太く、長針と短針、下に小さな台
    clock: (c, t) => `<rect x="24" y="54" width="16" height="6" rx="2" fill="${t}" stroke="${INK}" stroke-width="2"/>
      <circle cx="32" cy="30" r="24" fill="${t}" stroke="${INK}" stroke-width="2.5"/><circle cx="32" cy="30" r="19" fill="#fff" stroke="${c}" stroke-width="3"/>
      ${[0, 90, 180, 270].map(a => `<line x1="32" y1="14" x2="32" y2="18" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" transform="rotate(${a} 32 30)"/>`).join('')}
      <line x1="32" y1="30" x2="32" y2="17" stroke="${c}" stroke-width="3" stroke-linecap="round"/><line x1="32" y1="30" x2="41" y2="34" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="32" cy="30" r="2.5" fill="${INK}"/>`,
    // AIのモデル：角の丸い板（文章を書く頭）に文字の行3本（長さ違い）。右上に4つの角の光の印
    model: (c, t) => `<rect x="6" y="14" width="44" height="42" rx="10" fill="${t}" stroke="${INK}" stroke-width="2.5"/>
      ${[[26, 30], [35, 24], [44, 16]].map(([y, w]) => `<line x1="14" y1="${y}" x2="${14 + w}" y2="${y}" stroke="${c}" stroke-width="3.4" stroke-linecap="round"/>`).join('')}
      <path d="M50 2 Q51.5 10.5 60 12 Q51.5 13.5 50 22 Q48.5 13.5 40 12 Q48.5 10.5 50 2 Z" fill="${c}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`,
    // 道具：取っ手つきの道具箱。前に留め金、上にスパナが斜めに顔を出す
    tool: (c, t) => `<path d="M40 28 L54 6 M50 4 a6 6 0 1 0 8 8" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
      <path d="M24 26 v-8 h16 v8" fill="none" stroke="${INK}" stroke-width="3"/>
      <rect x="6" y="26" width="52" height="30" rx="4" fill="${t}" stroke="${INK}" stroke-width="2.5"/>
      <rect x="6" y="26" width="52" height="9" rx="3" fill="${c}" stroke="${INK}" stroke-width="2.5"/>
      <rect x="28" y="32" width="8" height="8" rx="1.5" fill="#fff" stroke="${INK}" stroke-width="1.8"/>`,
  };

  // アイコンだけ（SVGの文字列）。size はピクセル
  function icon(type, size = 96, color) {
    const T = TYPE[type];
    if (!T) throw new Error('部品の種類がありません: ' + type + '（tools/scene-parts/icons2d.js の形の辞書に足してから使う）');
    return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" style="display:block;flex:none">${DRAW[type](color || T.c, T.t)}</svg>`;
  }

  // 部品のカード（アイコン＋名前＋小さな補足）。scene.html の .card と同じ白い箱で、data-k で取り出せる
  //   partCard('cache', 'c1', 1200, 300, { name: 'キャッシュ', sub: 'Redis', w: 300, h: 260 })
  //   name を省くと辞書の名前。強調したいときは、取り出した要素に .hl を付ける（scene.html の決まりと同じ）
  // 文字の大きさは fitView() で拡大される前で、名前36px・補足26px（雛形の「小さい文字を作らない」決まり）
  function partCard(type, k, x, y, o = {}) {
    const T = TYPE[type], w = o.w ?? 280, h = o.h ?? 250, name = o.name ?? T.name;
    return `<div class="card part" data-k="${k}" data-type="${type}" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;border-color:${o.border || 'var(--line)'}">
      ${icon(type, o.icon ?? 104, o.color)}
      <div style="font-size:${o.fs ?? 36}px;line-height:1.2">${name}</div>
      ${o.sub ? `<div style="font-size:26px;color:var(--gray);line-height:1.2">${o.sub}</div>` : ''}</div>`;
  }

  // 番号つきの丸（構成図の上を、操作の順番どおりに矢印をたどるときに使う）
  function stepBadge(n, k, x, y, color = 'var(--acc)') {
    return `<div class="abs center" data-k="${k}" style="left:${x - 30}px;top:${y - 30}px;width:60px;height:60px;border-radius:50%;background:${color};color:#fff;border:4px solid #fff;font-size:34px;font-weight:700;box-shadow:0 2px 8px rgba(0,0,0,.15)">${n}</div>`;
  }

  window.PARTS2D = { TYPE, icon, partCard, stepBadge };
})();

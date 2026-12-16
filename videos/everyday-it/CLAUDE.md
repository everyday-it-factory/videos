# 動画シリーズ「IT身近な疑問」の指示書

共通の作り方は `videos/CLAUDE.md`。ここには、このシリーズだけのテイストを書く。

## どんなシリーズか

- **題材**: 日常で目にするITの「これ、どうやってるの？」。例: AIがマリオをプレイする動画の裏側（001）、Suicaの改札（006）
- **見る人**: note記事と同じ。プログラミングを少し触ったことがある人で、専門家ではない。用語は初出で必ず説明する
- **記事との関係**: note記事「IT身近な疑問」（`articles/`）と同じテーマで、同じ番号で作る。台本の事実確認と出典の扱いは、記事と同じルールに従う（事実は同じ番号の記事とその出典の範囲）。記事のない回は、`outline.md` に出典を並べ、その範囲で書く

## このシリーズの設定

- **BGM**: 「昼下がり気分」（KK）。`series.json` の `bgm.file` に書いてある。曲を変えるときは `series.json` だけ直す
- **声**: 解説 = Sadaltager、聞き手 = Laomedeia（`_template/voices.json`）
- **見た目**: `_template/scene.html` の色・フォント。サーバーなどの部品の形は両シリーズで共通（`tools/scene-parts/`、決まりは `videos/CLAUDE.md`「部品の見た目」）
- 新しい動画は `videos/everyday-it/_template/` をコピーして `videos/everyday-it/NNN-slug/` に作る

## どちらのシリーズか迷ったら

仕組みの名前（API、Redis、MapReduce など）が主役の題材や、面接キット（interview-kit-factory）のお題を元にした題材は `videos/system-design/`。身近な体験（ゲーム、改札、スマホ）が入口なら、このシリーズ。迷ったら作り始める前にユーザーに確認する。

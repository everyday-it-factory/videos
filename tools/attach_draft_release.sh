#!/usr/bin/env bash
# 下書き（draft）のリリース「video-<動画名>」にファイルを添付する。同じ名前の添付があれば置き換える。
# GitHub Actions（render-video.yml・preview-video.yml）から使う。GH_TOKEN と REPO（owner/repo）が要る。
#
# なぜ下書きのリリースか: Claude の作業環境は Actions の Artifacts の保存先（Azure のストレージ）につながらないが、
# リリースの添付は GitHub の API で受け取れる。下書きは公開されず、タグも作られない（書き込める人にしか見えない）
#   受け取り方: gh api -H "Accept: application/octet-stream" repos/<owner>/<repo>/releases/assets/<添付のid> > ファイル
#
# 使い方: tools/attach_draft_release.sh <動画名> <添付するファイル> <添付の名前> <Content-Type>
set -euo pipefail
name=$1 file=$2 asset=$3 ctype=$4
tag="video-$name"
# 下書きのリリースはタグ名で引けないので、一覧から探す
rid=$(gh api "repos/$REPO/releases?per_page=100" --jq ".[] | select(.draft and .tag_name == \"$tag\") | .id" | head -1)
if [ -z "$rid" ]; then
  rid=$(gh api -X POST "repos/$REPO/releases" -f tag_name="$tag" -f target_commitish="$GITHUB_SHA" -F draft=true \
    -f name="動画 $name（確認用・下書き）" -f body="公開しない確認用の下書き。render-video / preview-video が最新のものに差し替える" --jq '.id')
fi
aid=$(gh api "repos/$REPO/releases/$rid/assets?per_page=100" --jq ".[] | select(.name == \"$asset\") | .id")
if [ -n "$aid" ]; then gh api -X DELETE "repos/$REPO/releases/assets/$aid"; fi
gh api -X POST -H "Content-Type: $ctype" --input "$file" \
  "https://uploads.github.com/repos/$REPO/releases/$rid/assets?name=$asset" --jq '"添付しました: \(.name)（id \(.id)）"'

# Saviynt Okta コネクタ 徹底調査レポート（saviynt-okta-connector）

Saviynt Identity Cloud の Okta コネクタ（OOTB）を調べた 大人向け 1 ページ。
しごとメニュー（`shigoto/index.html`）に カードを載せる。

公開URL: https://kisi1554.github.io/Pages/saviynt-okta-connector/

## 構成（15章・2026-12-16）

| 章 | 中身 |
| --- | --- |
| 1〜3 | 連携の3方式（OOTB／REST／SSO）、対応機能、データモデル（Okta の status 一覧つき） |
| 4〜6 | 前提条件、接続パラメータ全一覧（API 名・Terraform 名）、パラメータ別の設定例 |
| 7〜9 | ジョブと JML、レート制限（apiRateLimitConfig）、REST コネクタで代替する場合 |
| 10〜15 | よくある問題（フォーラム）、Terraform、OIG との比較、チェックリスト、未確認事項、出典 |

## 注意

- 公式コネクタガイド（docs.saviyntcloud.com）はログインが必要で直接読めなかった。
  主な根拠は Saviynt 公開の Terraform プロバイダ（パラメータ名・設定例）と Saviynt Exchange。
  各記述に出典の種類（公式ソース／公式紹介／コミュニティ／推定）を付けている。
- 外部ライブラリ・CDN は使っていない（`index.html` だけで完結）。

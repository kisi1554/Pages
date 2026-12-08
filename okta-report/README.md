# Okta 機能レポート（okta-report）

Okta の機能を詳しくまとめた、おとな向けの 1 ページ資料。しごとメニュー（`shigoto/index.html`）にカードを載せる。

公開URL: https://kisi1554.github.io/Pages/okta-report/

## 構成

| 章 | 中身 |
| --- | --- |
| 1〜3 | 会社と位置づけ、製品の全体像、用語 |
| 4〜8 | Universal Directory（ユーザー状態・マスター・式の例）、SSO（SAML 設定項目・OIDC フロー）、MFA / Okta Verify、Identity Engine（評価順・ポリシー例・Classic との違い）、デバイス連携 |
| 9〜15 | ライフサイクル管理（SCIM 例・JML 設計）、Workflows（構成要素・退職フロー例）、OIG（棚卸し・申請設計）、OPA、ITP / ISPM、API Access Management（トークン取得例）、オンプレ連携 |
| 16〜17 | Auth0（構成要素・Okta Customer Identity との使い分け）、AI エージェントの ID 管理（Oktane 2026 の発表を含む） |
| 18〜23 | ログ（System Log 検索例）・管理者保護、ツール、ライセンス（価格の目安）、Entra ID との比較、導入手順、よくある誤解 |
| 24〜31 | 移行パターン、運用設計、セキュリティ事例と教訓、コンプライアンス・データ所在地、やりたいこと×製品マップ、選定・PoC チェックリスト、用語集、まとめ |

## 注意

- 学習・比較用の概要。2026 年の新機能は Okta の発表ベースで、日付・名称は暫定。導入時は公式ドキュメントで確認する。
- 外部ライブラリ・CDN は使っていない（`index.html` だけで完結）。

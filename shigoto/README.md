# しごとメニュー

仕事用の資料・ツールの一覧ページ（あそびメニューとは別）。公開URL: https://kisi1554.github.io/Pages/shigoto/

- 資料は1つ＝1フォルダ（リポジトリ直下）。`shigoto/index.html` に `<a class="card" href="../<フォルダ名>/">` を1つ足す。
- `data-added="YYYY-MM-DDTHH:MM"` を書く（新しい順・7日以内は NEW）。
- 公開は `bash tools/pages-sync.sh shigoto <フォルダ名>`。

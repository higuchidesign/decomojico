デコモジコ Cloudflare 版（使用中の人数つき）

フォルダの中身
  public/index.html, public/decotext.js … アプリ本体（新しい版が出たらここを差し替え）
  src/worker.js                          … 人数を数える仕組み
  wrangler.jsonc                         … 設定（name が Worker の名前）

公開のしかた（初回）
  1. Node.js を入れておく
  2. ターミナルでこのフォルダに移動
  3. npx wrangler login      （ブラウザで Cloudflare にログイン）
  4. npx wrangler deploy
  → https://decomojico.<サブドメイン>.workers.dev で公開されます。
    いまの Worker 名が decomojico 以外なら、wrangler.jsonc の "name" を合わせてください。

更新のしかた
  public/ の index.html と decotext.js を差し替えて、npx wrangler deploy

メモ
  ・人数は「いまこのページを開いているブラウザのタブ数」です（自分も含む）。
  ・無料プランの Durable Objects（SQLite 版）で動きます。

■ シールブック（v8.34〜）
・https://<あなたのドメイン>/book がみんなのシール台紙です。
・管理者キーを設定： npx wrangler secret put ADMIN_KEY
・デプロイ： npx wrangler deploy
・制限：1IPあたり1時間30枚、1ページ400枚、画像1.5MBまで。

■ シェア用の画像（OGP）の切り替え
  https://deco.mojico.ai/            … og.png（かわいい盛りだくさん）
  https://deco.mojico.ai/?og=名前    … public/og/名前.png
  名前: kawaii cool business wa party retro luxury natural
        neon pastel wa-modern showa comic soda black-gold chalkboard rainbow space
  画像を足すときは public/og/ に置き、src/worker.js の OG_KEYS に名前を追加します。
  （wrangler.jsonc の run_worker_first で、トップページだけ Worker を先に通しています）

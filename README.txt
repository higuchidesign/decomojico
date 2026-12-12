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


■ 前のアドレス（workers.dev）からの引っ越し（v9.71）
  ・作品と設定はアドレスごとにブラウザへ保存されるため、単純に転送すると前のアドレスで作った作品が開けなくなります。
  ・そこで workers.dev のトップ（/）では public/move.html を出します。このアドレスに作品や設定が残っていれば、
    それを持って deco.mojico.ai/api/move へ送り（フォーム送信）、取り込みページ（import.html）が新しいアドレスに保存してからアプリを開きます。
    何も残っていなければ、そのまま deco.mojico.ai へ移ります。2回目からはすぐ移ります。
  ・取り込み方：新しいアドレスの作品は消さず、前の作品をタブとして後ろに追加。設定はまだないものだけ。データはサーバーに保存しません。
  ・/api/move は workers.dev のこのアプリ（decomojico.〜.workers.dev）からの送信だけ受け付けます。
  ・前のアドレスのまま使いたいときは …workers.dev/index.html を開きます（下のバーからいつでも引っ越せます）。
  ・Chrome で前のアドレスが直接 deco.mojico.ai に転送されてしまう人は、以前の 301 転送をブラウザが覚えているためです。
    アドレスの後ろに ?a=1 を付けて開いてもらうと、作品を持って移れます。

/* deco mojico ヘルプ：その場で試せる見本（<deco-text>／<deco-shape> を使う）
   ・.demo[data-demo] … 大きな見本と、スライダー・ボタン
   ・.mini[data-mini] … 表の文言の横に置く小さな見本
   ・「コピー」でクリップボードに入れ、deco mojico で ⌘V／Ctrl+V すると同じものが貼れる */
(function(){'use strict';
var D=window.DEMO;if(!D)return;
var clone=function(o){return JSON.parse(JSON.stringify(o))};
var STY=function(n){var s=D.styles.find(function(x){return x.n===n});return s?clone(s.st):clone(D.styles[0].st)};
var get=function(o,p){return p.split('.').reduce(function(a,k){return a==null?a:a[k]},o)};
var set=function(o,p,v){var ks=p.split('.'),a=o;for(var i=0;i<ks.length-1;i++){if(a[ks[i]]==null||typeof a[ks[i]]!=='object')a[ks[i]]={};a=a[ks[i]]}if(v===undefined)delete a[ks[ks.length-1]];else a[ks[ks.length-1]]=v};
var esc=function(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};

/* ---- 選択肢 ---- */
var WARP=[['none','なし'],['arc','円弧'],['arch','アーチ'],['bulge','膨張・収縮'],['wave','波形'],['flag','旗'],['rise','上昇'],['persp','遠近'],['twist','ねじれ'],['zigzag','ジグザグ']];
var FX=[['none','なし'],['grunge','グランジ'],['kasure','カスレ'],['sumi','墨だまり'],['nijimi','にじみ'],['rough','ラフ'],['stamp','スタンプ'],['grain','ざらざら'],['zure','版ズレ'],['halftone','網点'],['lines','線の網'],['emboss','エンボス'],['pixel','モザイク'],['wobble','ゆらゆら'],['glitter','ラメ'],['splash','水しぶき'],['crack','ひび割れ'],['chalk','チョーク'],['watercolor','水彩'],['glass','ガラス']];
var DASH=[['solid','実線'],['dash','破線'],['long','長い破線'],['longshort','長短の破線'],['round','丸い破線'],['dot','点線'],['dashdot','一点鎖線'],['dashdot2','二点鎖線']];
var CAPS=[['none','なし'],['arrow','矢印'],['open','線の矢印'],['dot','丸'],['ring','白丸'],['square','四角'],['diamond','ひし形'],['bar','縦線']];
var LCAP=[['round','丸形'],['square','四角'],['butt','平ら']];
var VW=[['none','均一'],['both','両端を細く'],['start','始点を細く'],['end','終点を細く'],['mid','中央を細く'],['wave','波打つ'],['pulse','ふくらみの連続'],['hand','手描き風']];
var LS=[['none','なし'],['stamp','切手'],['scallop','スカラップ'],['zigzag','ギザギザ'],['saw','のこぎり'],['wave','波'],['beads','玉縁'],['lace','レース'],['rope','縄目'],['brush','筆'],['film','フィルム'],['mat','台紙']];
var LSP={stamp:[['per','穴の間隔'],['a','穴の大きさ']],scallop:[['per','山の間隔'],['h','山の高さ']],zigzag:[['per','山の間隔'],['h','山の高さ']],saw:[['per','山の間隔'],['h','山の高さ']],wave:[['per','波の間隔'],['h','波の高さ']],beads:[['per','玉の間隔'],['a','玉の大きさ']],lace:[['per','山の間隔'],['h','山の高さ'],['a','穴の大きさ']],rope:[['per','目の間隔'],['a','傾き'],['g','すき間']],film:[['per','穴の間隔'],['a','穴の大きさ'],['h','上下の幅']],mat:[['h','下の余白']],brush:[['und','太さのうねり'],['fq','うねりの細かさ'],['kas','かすれ'],['rgh','ふちのざらつき'],['wob','線のぶれ'],['tin','入り'],['tout','抜き']]};
var CT=[['round','丸'],['smooth','なめらか'],['bevel','面取り'],['concave','内丸'],['notch','切り欠き']];
var LEAD=[['none','なし'],['line','直線'],['elbow','折れ線'],['curve','カーブ'],['bubble','吹き出し']];
var BXP=(function(){var B=function(fc,sc,sw,r,ct,tc,lead){return function(st){var b=st.box;b.fc=fc;b.sc=sc;b.sw=sw;b.so=sw>0;b.r=r;b.ct=ct;b.lead=Object.assign({},b.lead,lead||{t:'none'});b.lead.c=sc;(st.layers||[]).forEach(function(L){if(L.t==='fill')L.paint={kind:'solid',c:tc}})}};
 return[['tag','値札',B('#e2462c','#e2462c',0,.15,'notch','#ffffff')],['bub','吹き出し',B('#ffffff','#1d1d1f',3,.9,'round','#1d1d1f',{t:'bubble',dx:.5,dy:1.3})],['pill','ラベル',B('#ffd23f','#ffd23f',0,1,'round','#1d1d1f')],['sign','看板',B('#1d3557','#ffd23f',3,.15,'bevel','#ffffff')],['lead','引き出し線',B('#fff6e9','#e2462c',3,.3,'round','#e2462c',{t:'elbow',dx:1.8,dy:1.4})],['memo','付箋',B('#fff59d','#e0b400',1,0,'smooth','#5d4300')]]})();
var LYN={fill:'塗り',stroke:'線',shadow:'影',extrude:'押し出し'};
var RND=function(){var a=D.styles.filter(function(s){return!s.photo});return a[Math.floor(Math.random()*a.length)]};
var SB=function(names,keep){return{t:'stylebar',names:names,keep:keep}};
var lsDef=function(t){var L=window.DecoText&&DecoText.util&&DecoText.util.LSD;return Object.assign({t:t},(L&&L[t])||{})};

/* ---- 見本の定義 ----
   base()：{kind,text,size,st,shape,bg}
   ctl：grid（ボタン＋小さな見本）／range（スライダー）／layers（層のオン・オフ）／styles（スタイル一覧）／lsp（線の飾りの項目） */
var DEMOS={
 lib:{h:200,hint:'文字を書き換えたり、スタイルを選んだりしてみましょう。下のコードをコピーして、自分のサイトの「HTML埋め込み」に貼れます。',base:function(){return{kind:'text',text:'本日のおすすめ',size:64,st:STY('ポップ二重縁')}},ctl:[{t:'styles'},{t:'code'}]},
 style:{h:220,hint:'見本をクリックすると、上の文字にそのスタイルが付きます。文字は自由に書き換えられます。',base:function(){return{kind:'text',text:'デコ文字',size:82,st:STY('ポップ二重縁')}},ctl:[{t:'styles'}]},
 appearance:{h:230,hint:'チェックを外すと、その層が消えます。層を重ねて1つの文字ができていることが分かります（上の層ほど前面）。スタイルを切り替えると、層の組み立ても変わります。',base:function(){return{kind:'text',text:'デコ文字',size:96,st:STY('チョコ')}},ctl:[SB(['チョコ','ポップ二重縁','3D押し出し','ゴールド','ネオン','クリスマス','昭和ポスター','袋文字'],[]),{t:'layers'}]},
 color:{h:220,hint:'塗り（文字の内側）と線（縁取り）の色を選んでみましょう。グラデーションや柄も選べます。',base:function(){return{kind:'text',text:'カラフル',size:96,st:STY('ポップ二重縁')}},ctl:[
  SB(['ポップ二重縁','袋文字','アメコミ','ステッカー','ふち太','シンプル影','ネオン','ゴールド'],[]),
  {t:'paint',which:'fill',label:'塗りの色'},
  {t:'paint',which:'stroke',label:'線の色'},
  {t:'swap'}]},
 type:{h:280,hint:'字間・行送り・縦組みを変えてみましょう。改行すると2行になります。',base:function(){var s=STY('ソーダ');s.font=Object.assign({},s.font,{track:0,lh:1.25});return{kind:'text',text:'デコ文字\nツール',size:64,st:s}},ctl:[
  SB(['ソーダ','ポップ二重縁','袋文字','墨文字','ネオン','ゴールド','かすれ筆','アメコミ'],['font.track','font.lh','font.vert']),
  {t:'grid',p:'st.font.vert',label:'組み方',opts:[['h','横組み'],['v','縦組み']],cols:2,val:function(m){return m.st.font.vert?'v':'h'},apply:function(m,v){m.st.font.vert=v==='v'},mini:{size:18,text:'デコ文字'}},
  {t:'range',p:'st.font.track',label:'字間',min:-200,max:500,unit:'‰'},
  {t:'range',p:'st.font.lh',label:'行送り',min:60,max:250,k:.01,unit:'%'}]},
 warp:{h:230,hint:'曲げ方を選んで、「カーブ」と「波の数」を動かしてみましょう。',base:function(){var s=STY('ポップ二重縁');s.warp={type:'arc',bend:40,freq:1};return{kind:'text',text:'デコ文字ワープ',size:52,st:s}},ctl:[
  SB(['ポップ二重縁','ソーダ','アメコミ','ネオン','ゴールド','昭和ポスター','袋文字','墨文字'],['warp']),
  {t:'range',p:'st.warp.bend',label:'カーブ',min:-100,max:100,unit:'%'},
  {t:'range',p:'st.warp.freq',label:'波の数',min:5,max:40,k:.1,unit:'回',dec:1},
  {t:'grid',p:'st.warp.env',label:'ワープの仕方',opts:[['0','文字の形はそのまま'],['1','文字全体を曲げる']],cols:2,val:function(m){return m.st.warp&&m.st.warp.env?'1':'0'},apply:function(m,v){m.st.warp.env=v==='1';if(m.st.warp.type==='none'){m.st.warp.type='arc';m.st.warp.bend=40}},thumb:function(mm){mm.st.warp.type='arc';mm.st.warp.bend=70},mini:{size:20,text:'デコ文字ワープ'}},
  {t:'grid',p:'st.warp.type',label:'曲げ方',opts:WARP,cols:5,apply:function(m,v){if(v!=='none'&&!+m.st.warp.bend)m.st.warp.bend=40},thumb:function(mm){mm.st.warp.bend=60;mm.st.warp.freq=1.5},mini:{size:20,text:'デコ文字ワープ'}}]},
 fx:{h:220,hint:'フィルターを選んで、「強さ」と「粒の大きさ」を変えてみましょう。',base:function(){var s=STY('ポップ3D');s.fx={t:'grunge',a:.6,s:1};return{kind:'text',text:'質感',size:110,st:s}},ctl:[
  SB(['ポップ3D','ポップ二重縁','袋文字','墨文字','ゴールド','ネオン','チョコ','シンプル影'],['fx']),
  {t:'range',p:'st.fx.a',label:'強さ',min:0,max:100,k:.01,unit:'%'},
  {t:'range',p:'st.fx.s',label:'粒の大きさ',min:30,max:300,k:.01,unit:'%'},
  {t:'grid',p:'st.fx.t',label:'フィルター',opts:FX,cols:7,cmp:1,mini:{size:46,text:'あ'}}]},
 quick:{h:240,hint:'スタイルの色や太さを、層を開かずにまとめて変えられます。スタイルを切り替えて、効き方の違いも見てみましょう。',base:function(){return{kind:'text',text:'デコ文字',size:96,st:STY('ポップ3D')}},ctl:[
  SB(['ポップ3D','3D押し出し','ゴールド','ネオン','チョコ','ポップ二重縁','アメコミ','グレー立体'],['adj']),
  {t:'range',p:'st.adj.hue',label:'色相',min:-180,max:180,unit:'°'},
  {t:'range',p:'st.adj.line',label:'縁の太さ',min:0,max:300,k:.01,unit:'%',def:1},
  {t:'range',p:'st.adj.glow',label:'光彩',min:0,max:300,k:.01,unit:'%',def:1},
  {t:'range',p:'st.adj.depth',label:'立体・影',min:0,max:300,k:.01,unit:'%',def:1},
  {t:'range',p:'st.adj.rx',label:'縦の回転',min:-70,max:70,unit:'°'},
  {t:'range',p:'st.adj.ry',label:'横の回転',min:-70,max:70,unit:'°'},
  {t:'range',p:'st.adj.ex',label:'押し出し',min:0,max:200,unit:'%'}]},
 box:{h:230,drag:'lead',hint:'座布団（文字の後ろの箱）の形や余白、引き出し線を変えてみましょう。上の見本をドラッグすると、引き出し線（吹き出し）の先が動きます。',base:function(){var s=clone(D.box);s.box.lead=Object.assign({},s.box.lead,{t:'line',dx:1.6,dy:1.4});s.layers[0].paint={kind:'solid',c:'#e2462c'};s.box.sc='#e2462c';s.box.fc='#fff6e9';s.box.sw=3;s.box.lead.c='#e2462c';return{kind:'text',text:'本日のおすすめ',size:44,st:s}},ctl:[
  {t:'range',p:'st.box.r',label:'角の丸み',min:0,max:100,k:.01,unit:'%'},
  {t:'range',p:'st.box.px',label:'余白（横）',min:-20,max:200,k:.01,unit:'%'},
  {t:'range',p:'st.box.py',label:'余白（縦）',min:-20,max:200,k:.01,unit:'%'},
  {t:'range',p:'st.box.sw',label:'枠線の太さ',min:0,max:20,k:.5,unit:''},
  {t:'grid',label:'座布団の例',opts:BXP.map(function(x){return[x[0],x[1]]}),cols:6,follow:1,mini:{size:16,text:'おすすめ'},val:function(m){return m._bp||''},apply:function(m,v){m._bp=v;var P=BXP.filter(function(x){return x[0]===v})[0];if(P)P[2](m.st)}},
  {t:'grid',p:'st.box.lead.t',label:'引き出し線',opts:LEAD,cols:5,follow:1,mini:{size:16,text:'おすすめ'}},
  {t:'grid',p:'st.box.ct',label:'角の形',opts:CT,cols:5,follow:1,mini:{size:16,text:'おすすめ'}}]},
 line:{h:170,hint:'線のタイプ・始点と終点の形・線幅の変化を組み合わせてみましょう（線幅の変化は実線のときに使えます）。',base:function(){var m=clone(D.line);m.shape.cap={s:'dot',e:'arrow'};return Object.assign({kind:'shape'},m)},ctl:[
  {t:'range',p:'st.layers.0.w',label:'線の太さ',min:1,max:60,unit:'px'},
  {t:'range',p:'shape.cap.ss',label:'始点の大きさ',min:30,max:300,k:.01,unit:'%',def:1},
  {t:'range',p:'shape.cap.es',label:'終点の大きさ',min:30,max:300,k:.01,unit:'%',def:1},
  {t:'range',p:'shape.vwk',label:'線幅の変化の強さ',min:0,max:100,k:.01,unit:'%',def:.15},
  {t:'grid',p:'shape.dash.type',label:'線のタイプ',opts:DASH,cols:8,sm:1},
  {t:'grid',p:'shape.cap.s',label:'始点',opts:CAPS,cols:8,icon:1,sm:1},
  {t:'grid',p:'shape.cap.e',label:'終点',opts:CAPS,cols:8,icon:1,sm:1},
  {t:'grid',p:'shape.vw',label:'線幅の変化',opts:VW,cols:8,sm:1,apply:function(m,v){if(v!=='none'&&m.shape.dash)m.shape.dash.type='solid'}},
  {t:'grid',p:'shape.lcap',label:'先端の形',opts:LCAP,cols:8,icon:1,sm:1}]},
 ls:{h:240,hint:'飾りを選ぶと、その飾りの項目（間隔・高さなど）のスライダーが上に出ます。',base:function(){var m=clone(D.rect);m.shape.ls=lsDef('stamp');return Object.assign({kind:'shape'},m)},ctl:[
  {t:'lsp'},
  {t:'range',p:'st.layers.1.w',label:'線の太さ',min:1,max:40,unit:'px'},
  {t:'grid',p:'shape.ls',label:'線の飾り',opts:LS,cols:12,sm:1,val:function(m){return (m.shape.ls&&m.shape.ls.t)||'none'},apply:function(m,v){m.shape.ls=v==='none'?undefined:lsDef(v);if(v==='none')delete m.shape.ls}}]},
 corner:{h:230,adj:1,hint:'「4つの角をまとめて」では全部の角が同じ形に、「1つずつ」では角ごとに形と丸みを変えられます。',base:function(){var m=clone(D.rect);m.shape.rr=.3;m.shape.ct='round';return Object.assign({kind:'shape'},m)},ctl:[SB(['ポップ二重縁','ソーダ','ゴールド','ネオン','チョコ','スタンプ','袋文字','シンプル影'],[]),{t:'corners'}]},
 shape:{h:250,adj:1,hint:'図形を選ぶと、すぐ下にその図形の「形の設定」が出ます。見本の中の黄色い◆をドラッグしても形が変わります（吹き出しは しっぽの先）。',base:function(){return shapeModel('star')},ctl:[SB(['ポップ二重縁','ソーダ','ゴールド','ネオン','チョコ','スタンプ','袋文字','シンプル影'],[]),{t:'shapes'}]},
 photo:{h:290,hint:'左が元の写真、右が調整後です。スライダーを動かすと、右の写真だけが変わります。',before:1,base:function(){return Object.assign({kind:'shape'},clone(D.photo))},ctl:[
  {t:'photos',label:'写真のスタイル'},
  {t:'range',p:'st.ph.g',label:'白黒',min:0,max:100,k:.01,unit:'%',def:0},
  {t:'range',p:'st.ph.sp',label:'セピア',min:0,max:100,k:.01,unit:'%',def:0},
  {t:'range',p:'st.ph.b',label:'明るさ',min:50,max:160,k:.01,unit:'%',def:1},
  {t:'range',p:'st.ph.c',label:'コントラスト',min:50,max:180,k:.01,unit:'%',def:1},
  {t:'range',p:'st.ph.s',label:'彩度',min:0,max:200,k:.01,unit:'%',def:1},
  {t:'range',p:'st.ph.w',label:'暖かさ',min:-100,max:100,k:.01,unit:'',def:0},
  {t:'range',p:'st.ph.v',label:'周辺を暗く',min:0,max:100,k:.01,unit:'%',def:0}]}
};

var LIBURL='https://decomojico.higuchidesign.workers.dev/decotext.js';
var TRX=function(t){var E=window.DEMO_EN;return E&&t&&E[t]?E[t]:t};
if(window.DEMO_EN)Object.keys(DEMOS).forEach(function(k){var S=DEMOS[k],b=S.base;S.base=function(){var m=b.apply(this,arguments);if(m&&m.text)m.text=TRX(m.text);return m}});
var SHN={};(D.shapes||[]).forEach(function(x){SHN[x[0]]=x[1]});
function shapeModel(t){var L=(D.lock||{})[t],w=220,h=150;if(L){var a=Math.sqrt(w*h);w=Math.round(a*Math.sqrt(L));h=Math.round(w/L)}var sh={type:t,w:w,h:h};if(/bubble|speech/.test(t)){sh.tx=.25;sh.ty=1.35}
 return{kind:'shape',shape:sh,st:{layers:[{t:'fill',on:true,paint:{kind:'solid',c:'#ffd36b'}},{t:'stroke',c:'#e2462c',w:6,on:true,join:'round'}],touch:{}}}}
var dvx=function(sh,k){try{return DecoText.util.dv(sh,k)}catch(e){return sh[k]}};
/* ---- 描く ---- */
function mkEl(m,mini){var e;
 if(m.kind==='shape'){e=document.createElement('deco-shape');var sh=clone(m.shape),k=1;if(mini){k=Math.min(mini.w/sh.w,mini.h/sh.h);sh.w=Math.round(sh.w*k);sh.h=Math.round(sh.h*k)}
  var st=clone(m.st);if(mini){var u0=+m.shape.uk>0?+m.shape.uk:Math.max(.4,Math.min(3,Math.min(m.shape.w,m.shape.h)/160));sh.uk=Math.max(.2,u0*k*(mini.boost||1))}
  e.style.width=sh.w+'px';e.style.height=sh.h+'px';e.shape=sh;e.decoStyle=st}
 else{e=document.createElement('deco-text');e.setAttribute('size',((mini&&mini.size)||m.size)+'px');e.setAttribute('text',TRX((mini&&mini.text)||m.text));e.decoStyle=clone(m.st)}
 return e}
function upd(e,m){if(m.kind==='shape'){var sh=clone(m.shape);e.style.width=sh.w+'px';e.style.height=sh.h+'px';e.shape=sh;e.decoStyle=clone(m.st)}else{e.setAttribute('text',m.text);e.setAttribute('size',m.size+'px');e.decoStyle=clone(m.st)}}


/* ---- 見本を枠に収める（はみ出す線・影・引き出し線も含めて縮小し、真ん中に置く） ---- */
function bboxOf(el){var r=el.getBoundingClientRect(),L=r.left,T=r.top,R=r.right,B=r.bottom;var sr=el.shadowRoot;
 if(sr)sr.querySelectorAll('path,rect,circle,ellipse,polygon,polyline,line,image,text,span').forEach(function(n){if(n.closest&&n.closest('defs,clipPath,mask,pattern,linearGradient,radialGradient,filter'))return;var q=n.getBoundingClientRect();if(q.width>0||q.height>0){if(q.left<L)L=q.left;if(q.top<T)T=q.top;if(q.right>R)R=q.right;if(q.bottom>B)B=q.bottom}});
 return{L:L,T:T,R:R,B:B}}
function fitNow(box,wrap,o){o=o||{};wrap.style.transform='none';var C=box.getBoundingClientRect(),el=wrap.firstChild;if(!el||!C.width)return 1;var b=bboxOf(el),pd=o.pad!=null?o.pad:Math.min(10,C.height*.06),bw=b.R-b.L,bh=b.B-b.T;if(!(bw>0&&bh>0))return 1;
 var aw=C.width-2*pd,ah=C.height-2*pd-(o.bottom||0),k=Math.min(o.up||1,aw/bw,ah/bh);if(!(k>0))k=1;
 var bx=(b.L+b.R)/2-C.left,by=(b.T+b.B)/2-C.top,cx=C.width/2,cy=(C.height-(o.bottom||0))/2;
 wrap.style.transformOrigin='0 0';wrap.style.transform='translate('+(cx-k*bx)+'px,'+(cy-k*by)+'px) scale('+k+')';wrap.__k=k;return k}
var FITQ=new Set(),fitRaf=0;function fitSoon(box,wrap,o,cb){FITQ.add([box,wrap,o,cb]);if(fitRaf)return;fitRaf=requestAnimationFrame(function(){requestAnimationFrame(function(){fitRaf=0;var q=[...FITQ];FITQ.clear();q.forEach(function(a){var k=fitNow(a[0],a[1],a[2]);if(a[3])a[3](k)})})})}
function putIn(box,el,o){var w=document.createElement('div');w.className='dfit';w.appendChild(el);box.appendChild(w);var f=function(){fitSoon(box,w,o)};el.addEventListener('deco-render',f);f();(box.__fits=box.__fits||[]).push(f);ALLFITS.push(f);return w}
var ALLFITS=[];if(document.fonts)document.fonts.addEventListener('loadingdone',function(){ALLFITS.forEach(function(f){f()})});
/* ---- deco mojico に貼るためのコピー ---- */
var CLIPM='decomojico:clip:v1\n';
function toDataURL(src){return new Promise(function(res){try{var im=new Image();im.onload=function(){try{var c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);res(c.toDataURL('image/jpeg',.88))}catch(e){res(new URL(src,location.href).href)}};im.onerror=function(){res(src)};im.src=src}catch(e){res(src)}})}
function copyObj(m,btn){var o={id:'h'+Math.random().toString(36).slice(2,8),x:400,y:240,rot:0,sid:'plain',st:clone(m.st),text:m.kind==='shape'?'':m.text,size:m.kind==='shape'?0:m.size};
 var go=function(){if(m.kind==='shape'){o.kind='shape';o.shape=clone(m.shape)}var data={v:1,t:Date.now(),help:1,objs:[o]},txt=CLIPM+JSON.stringify(data);
  if(window.HELP_EMBED){try{parent.postMessage({dm:'paste',data:data},'*');toast('deco mojico に貼り付けました。「閉じる」で作品を確認できます');return}catch(e){}}
  try{localStorage.setItem('decomojico.clip',JSON.stringify(data))}catch(e){}
  var ok=function(){toast('コピーしました。deco mojico で ⌘V（Ctrl+V）を押すと貼り付けられます')};
  var fb=function(){var ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();var r=false;try{r=document.execCommand('copy')}catch(e){}ta.remove();r?ok():toast('コピーできませんでした')};
  if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(txt).then(ok,fb);else fb()};
 if(m.kind==='shape'&&m.shape.img&&!/^data:/.test(m.shape.img.src)){toDataURL(m.shape.img.src).then(function(u){m=clone(m);m.shape.img.src=u;go()})}else go()}
var tt;function toast(s){var t=document.querySelector('.dtoast');if(!t){t=document.createElement('div');t.className='dtoast';document.body.appendChild(t)}t.textContent=s;t.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){t.classList.remove('on')},2600)}

/* ---- 見本をつくる ---- */
function build(root){var id=root.dataset.demo,S=DEMOS[id];if(!S)return;var m0=S.base(),m=clone(m0);
 root.innerHTML='';root.classList.add('demo-'+id);
 var hd=document.createElement('div');hd.className='dhd';hd.innerHTML='<b>試してみよう</b><span>'+esc(S.hint||'')+'</span>';root.appendChild(hd);
 var stage=document.createElement('div');stage.className='dstage';stage.style.height=(S.h||240)+'px';root.appendChild(stage);
 var FO={bottom:S.before?30:0,pad:14};
 if(S.before){var bf=document.createElement('div');bf.className='dcell dbf';putIn(bf,mkEl(m0),FO);bf.insertAdjacentHTML('beforeend','<span class="dcap">元の写真</span>');stage.appendChild(bf)}
 var af=document.createElement('div');af.className='dcell daf';var live=mkEl(m),lw=putIn(af,live,FO);if(S.before)af.insertAdjacentHTML('beforeend','<span class="dcap on">調整後</span>');stage.appendChild(af);
 var hdl=null;if(S.drag){hdl=document.createElement('span');hdl.className='dhandle';hdl.title='ドラッグして動かせます';af.appendChild(hdl)}
 var placeH=function(k){if(!hdl)return;var p=null,C=af.getBoundingClientRect();
  if(S.drag==='lead'){var L=m.st.box&&m.st.box.lead;if(L&&L.t&&L.t!=='none'&&live.wrapEl){var r=live.wrapEl.getBoundingClientRect();p=[(r.left+r.right)/2+(+L.dx||0)*m.size*k,(r.top+r.bottom)/2+(+L.dy||0)*m.size*k]}}
  else if(S.drag==='tail'&&/bubble|speech/.test(m.shape.type)){var r2=live.getBoundingClientRect();p=[r2.left+dvx(m.shape,'tx')*r2.width,r2.top+dvx(m.shape,'ty')*r2.height]}
  hdl.hidden=!p;if(p){hdl.style.left=(p[0]-C.left)+'px';hdl.style.top=(p[1]-C.top)+'px'}};
 var ADJ=null,adjL=null;if(S.adj&&window.DEMO_ADJ){ADJ=DEMO_ADJ(function(v,a,b){return Math.min(b,Math.max(a,v))},function(sh,k){return dvx(sh,k)});adjL=document.createElement('div');adjL.className='dadjl';af.appendChild(adjL)}
 var adjDrag=null;
 var placeA=function(){if(!adjL)return;var A=ADJ[m.shape.type]||[];if(m.shape.c4&&m.shape.c4.rl===false)A=[];var r=live.getBoundingClientRect(),C=af.getBoundingClientRect(),w=m.shape.w,h=m.shape.h,kx=r.width/w,ky=r.height/h;
  while(adjL.children.length<A.length){var d=document.createElement('span');d.className='dadj';adjL.appendChild(d);d.addEventListener('pointerdown',function(e){e.stopPropagation();e.preventDefault();adjDrag={i:+this.dataset.i};this.setPointerCapture(e.pointerId);DRAG=true});
   d.addEventListener('pointermove',function(e){if(!adjDrag)return;var A2=ADJ[m.shape.type]||[],a=A2[adjDrag.i];if(!a)return;var r2=live.getBoundingClientRect(),x=(e.clientX-r2.left)*m.shape.w/r2.width,y=(e.clientY-r2.top)*m.shape.h/r2.height;a.s(m.shape,m.shape.w,m.shape.h,x,y);upd(live,m);refresh.forEach(function(f){f()});requestAnimationFrame(function(){requestAnimationFrame(placeA)})});
   var up=function(){if(adjDrag){adjDrag=null;DRAG=false;fitLive()}};d.addEventListener('pointerup',up);d.addEventListener('pointercancel',up)}
  [].forEach.call(adjL.children,function(d,i){var a=A[i];d.hidden=!a;if(!a)return;d.dataset.i=i;var q=a.g(m.shape,w,h);d.style.left=(r.left-C.left+q[0]*kx)+'px';d.style.top=(r.top-C.top+q[1]*ky)+'px'})};
 var fitLive=function(){fitSoon(af,lw,FO,function(k){placeH(k);placeA()})};live.addEventListener('deco-render',fitLive);
 var ctl=document.createElement('div');ctl.className='dctl';root.appendChild(ctl);
 if(S.drag){af.classList.add('drg');var dr=null;af.addEventListener('pointerdown',function(e){if(e.button)return;dr={x:e.clientX,y:e.clientY};af.setPointerCapture(e.pointerId);e.preventDefault()});
  af.addEventListener('pointermove',function(e){if(!dr)return;var kk=lw.__k||1,dx=(e.clientX-dr.x)/kk,dy=(e.clientY-dr.y)/kk;dr.x=e.clientX;dr.y=e.clientY;
   if(S.drag==='lead'){var L=m.st.box&&m.st.box.lead;if(!L||!L.t||L.t==='none'){L=m.st.box.lead=Object.assign(L||{},{t:'line',dx:1.6,dy:1.4})}var f=m.size||40;L.dx=(+L.dx||0)+dx/f;L.dy=(+L.dy||0)+dy/f}
   else if(S.drag==='tail'){if(!/bubble|speech/.test(m.shape.type))return;m.shape.tx=(m.shape.tx!=null?+m.shape.tx:dvx(m.shape,'tx'))+dx/m.shape.w;m.shape.ty=(m.shape.ty!=null?+m.shape.ty:dvx(m.shape,'ty'))+dy/m.shape.h}
   DRAG=true;U();refresh.forEach(function(f){f()})});
  var end=function(){if(dr){dr=null;DRAG=false;fitLive()}};af.addEventListener('pointerup',end);af.addEventListener('pointercancel',end)}
 var ft=document.createElement('div');ft.className='dft';root.appendChild(ft);
 var refresh=[],thumbFns=[],tft=0;var DRAG=false;var UF=[];var U=function(){upd(live,m);UF.forEach(function(f){f()});if(DRAG){requestAnimationFrame(function(){requestAnimationFrame(function(){placeH(lw.__k||1)})})}else fitLive()};var redraw=function(){U();refresh.forEach(function(f){f()})};
 S.ctl.forEach(function(c){
  if(c.t==='range'){var row=document.createElement('label');row.className='drow';var k=c.k||1,dv=c.def!=null?c.def:0;
   row.innerHTML='<span>'+esc(c.label)+'</span><input type="range" min="'+c.min+'" max="'+c.max+'" step="'+(c.step||1)+'"><output></output>';var inp=row.querySelector('input'),out=row.querySelector('output');
   var sync=function(){var v=get(m,c.p);if(v==null)v=dv;inp.value=Math.round(v/k);out.textContent=(c.dec?(+v/k*0.1).toFixed(1):Math.round(v/k))+(c.unit||'')};
   inp.addEventListener('input',function(){set(m,c.p,+inp.value*k);sync();U()});inp.addEventListener('dblclick',function(){set(m,c.p,get(m0,c.p));sync();U()});
   refresh.push(sync);sync();ctl.appendChild(row)}
  else if(c.t==='grid'){var w=document.createElement('div');w.className='dgrid-w';w.innerHTML='<span class="dgl">'+esc(c.label)+'</span>';var g=document.createElement('div');g.className='dgrid'+(c.icon?' ic':'')+(c.cmp?' cmp':'')+(c.sm?' sm':'');g.style.setProperty('--cols',c.cols||4);
   var cur=function(){return c.val?c.val(m):(get(m,c.p)||c.opts[0][0])};
   var mkTh=function(){g.innerHTML='';c.opts.forEach(function(o){var b=document.createElement('button');b.type='button';b.dataset.v=o[0];var th=document.createElement('span');th.className='dth';
    var mm=clone(m);if(c.apply)c.apply(mm,o[0]);if(!c.val)set(mm,c.p,o[0]);if(c.thumb)c.thumb(mm,o[0]);
    if(m.kind==='shape'){putIn(th,mkEl(mm,{w:c.icon?54:90,h:c.icon?30:56,boost:c.boost||1.5}),{pad:3})}else{var mi=Object.assign({},c.mini||{size:28});if(c.follow)mi.text=(m.text||'').split('\n')[0].slice(0,8)||mi.text;putIn(th,mkEl(mm,mi),{pad:3})}
    b.appendChild(th);b.insertAdjacentHTML('beforeend','<small>'+esc(o[1])+'</small>');b.title=o[1];
    b.addEventListener('click',function(){if(c.apply)c.apply(m,o[0]);if(!c.val)set(m,c.p,o[0]);redraw()});g.appendChild(b)});var v=cur();g.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.v===v)})};
   mkTh();if(c.follow)thumbFns.push(mkTh);
   refresh.push(function(){var v=cur();g.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.v===v)})});
   w.appendChild(g);ctl.appendChild(w)}
  else if(c.t==='stylebar'){var w3=document.createElement('div');w3.className='dgrid-w';w3.innerHTML='<span class="dgl">スタイル</span>';var g3=document.createElement('div');g3.className='dsbar';
   c.names.forEach(function(n){var b=document.createElement('button');b.type='button';var th=document.createElement('span');th.className='dth';putIn(th,mkEl({kind:'text',text:'あA',size:22,st:STY(n)}));b.appendChild(th);b.insertAdjacentHTML('beforeend','<small>'+esc(n)+'</small>');
    b.addEventListener('click',function(){var ns=STY(n);(c.keep||[]).forEach(function(k){var v=get(m.st,k);if(v!==undefined)set(ns,k,clone(v))});m.st=ns;g3.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===b)});redraw()});g3.appendChild(b)});
   {var rb2=document.createElement('button');rb2.type='button';rb2.className='drnd';rb2.innerHTML='<span class="dth"><svg viewBox="0 0 24 24" width="22" height="22"><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="8" r="1.6" fill="currentColor"/><circle cx="16" cy="16" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="16" cy="8" r="1.6" fill="currentColor"/><circle cx="8" cy="16" r="1.6" fill="currentColor"/></svg></span><small>ランダム</small>';rb2.title='96種類のスタイルからランダムに選びます';
    rb2.addEventListener('click',function(){var r=RND(),ns=clone(r.st);(c.keep||[]).forEach(function(k){var v=get(m.st,k);if(v!==undefined)set(ns,k,clone(v))});m.st=ns;g3.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===rb2)});rb2.querySelector('small').textContent=r.n;redraw()});g3.appendChild(rb2)}
   if(g3.firstChild)g3.firstChild.setAttribute('aria-pressed','true');w3.appendChild(g3);ctl.appendChild(w3)}
  else if(c.t==='corners'){var cw=document.createElement('div');cw.className='dc4w';ctl.appendChild(cw);
   var VB=['0 0 20 20','16 0 20 20','16 16 20 20','0 16 20 20'],CN=['左上','右上','右下','左下'];
   var icon=function(t,i){var d='';try{d=DecoText.util.cornerPath(4,4,28,28,9,t)}catch(e){}return '<svg viewBox="'+VB[i]+'" aria-hidden="true"><path d="'+d+'" fill="currentColor" fill-opacity=".18" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>'};
   var lk=function(){return!m.shape.c4||m.shape.c4.rl!==false};
   var c4=function(){return m.shape.c4?m.shape.c4:{r:[0,1,2,3].map(function(){return +m.shape.rr||0}),t:[0,1,2,3].map(function(){return m.shape.ct||'round'})}};
   var setC=function(i,t,r){if(lk()){if(t!=null)m.shape.ct=t;if(r!=null)m.shape.rr=r;delete m.shape.c4}else{var q=m.shape.c4;if(t!=null)q.t[i]=t;if(r!=null)q.r[i]=r}U();draw()};
   var draw=function(){var q=c4(),L=lk();cw.innerHTML='';
    var top=document.createElement('div');top.className='dc4top';top.innerHTML='<span class="dgl">角の丸み</span>';
    var rs=document.createElement('input');rs.type='range';rs.min=0;rs.max=100;rs.value=Math.round((L?+m.shape.rr||0:q.r[0])*100);rs.disabled=!L;rs.addEventListener('input',function(){m.shape.rr=+rs.value/100;U();cw.querySelectorAll('.dc4 input').forEach(function(x){x.value=rs.value});cw.querySelectorAll('.dc4 output').forEach(function(x){x.textContent=rs.value+'%'})});top.appendChild(rs);
    var lb=document.createElement('button');lb.type='button';lb.className='dlink'+(L?' on':'');lb.title=L?'リンク中：4つの角をまとめて変えます（押すと1つずつ）':'1つずつ：角ごとに変えます（押すとまとめる）';lb.innerHTML='<svg viewBox="0 0 24 24" width="18" height="18"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'+(L?'':'<path d="M4 4l16 16" stroke="currentColor" stroke-width="2"/>')+'</svg>';
    lb.addEventListener('click',function(){if(lk()){m.shape.c4={r:[0,1,2,3].map(function(){return +m.shape.rr||0}),t:[0,1,2,3].map(function(){return m.shape.ct||'round'}),rl:false}}else{var q2=m.shape.c4;m.shape.ct=q2.t[0];m.shape.rr=q2.r[0];delete m.shape.c4}U();draw()});top.appendChild(lb);cw.appendChild(top);
    var gl=document.createElement('div');gl.className='dgl';gl.textContent='角の形';cw.appendChild(gl);
    var g=document.createElement('div');g.className='dc4g';cw.appendChild(g);
    [0,1,3,2].forEach(function(i){var box=document.createElement('div');box.className='dc4';box.title=CN[i];var bs=document.createElement('div');bs.className='dc4b';
     CT.forEach(function(o){var b=document.createElement('button');b.type='button';b.title=CN[i]+'：'+o[1];b.innerHTML=icon(o[0],i);b.setAttribute('aria-pressed',String(q.t[i]===o[0]));b.addEventListener('click',function(){setC(i,o[0],(!L&&!(q.r[i]>0))?.4:null)});bs.appendChild(b)});box.appendChild(bs);
     var rr=document.createElement('label');rr.className='dc4r';rr.innerHTML='<input type="range" min="0" max="100"><output></output>';var inp=rr.querySelector('input'),out=rr.querySelector('output');inp.value=Math.round(q.r[i]*100);out.textContent=inp.value+'%';
     inp.addEventListener('input',function(){out.textContent=inp.value+'%';if(lk()){m.shape.rr=+inp.value/100;rs.value=inp.value;cw.querySelectorAll('.dc4 input').forEach(function(x){if(x!==inp)x.value=inp.value});cw.querySelectorAll('.dc4 output').forEach(function(x){x.textContent=inp.value+'%'})}else m.shape.c4.r[i]=+inp.value/100;U()});box.appendChild(rr);g.appendChild(box)})};
   draw();refresh.push(function(){if(!adjDrag)return;var v=Math.round((+m.shape.rr||0)*100);cw.querySelectorAll('input[type=range]').forEach(function(x){x.value=v});cw.querySelectorAll('.dc4 output').forEach(function(x){x.textContent=v+'%'})})}
  else if(c.t==='shapes'){var sw2=document.createElement('div');sw2.className='dgrid-w';sw2.innerHTML='<span class="dgl">図形</span>';var gs=document.createElement('div');gs.className='dgrid shp';gs.style.setProperty('--cols',9);
   var types=(D.shapes||[]).map(function(x){return x[0]}).filter(function(t){return (D.shp[t]&&t!=='qr'&&t!=='rect')||/bubble|speech/.test(t)});
   var ps=document.createElement('div');ps.className='dlsp';
   var psync=[];refresh.push(function(){psync.forEach(function(f){f()})});
   var params=function(){ps.innerHTML='';psync=[];var t=m.shape.type;(D.shp[t]||[]).forEach(function(P){var k=P[0],sc=P[4]||1;var row=document.createElement('label');row.className='drow';row.innerHTML='<span>'+esc(P[1])+'</span><input type="range" min="'+P[2]+'" max="'+P[3]+'"><output></output>';var inp=row.querySelector('input'),out=row.querySelector('output');var v=m.shape[k]!=null?m.shape[k]:dvx(m.shape,k);inp.value=Math.round(v/sc);out.textContent=inp.value+(sc!==1?'%':'');inp.addEventListener('input',function(){m.shape[k]=+inp.value*sc;out.textContent=inp.value+(sc!==1?'%':'');U()});psync.push(function(){var v=m.shape[k]!=null?m.shape[k]:dvx(m.shape,k);inp.value=Math.round(v/sc);out.textContent=inp.value+(sc!==1?'%':'')});ps.appendChild(row)});
     ps.insertAdjacentHTML('beforeend','<p class="dnote">見本の中の黄色い◆をドラッグしても、形を変えられます。</p>')};
   types.forEach(function(t){var b=document.createElement('button');b.type='button';var th=document.createElement('span');th.className='dth';putIn(th,mkEl(shapeModel(t),{w:44,h:34,boost:1.2}));b.appendChild(th);b.insertAdjacentHTML('beforeend','<small>'+esc(SHN[t]||t)+'</small>');
    b.addEventListener('click',function(){var st=m.st;m=shapeModel(t);m.st=st;m0=clone(m);gs.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===b)});params();U()});if(t===m.shape.type)b.setAttribute('aria-pressed','true');gs.appendChild(b)});
   sw2.appendChild(gs);ctl.appendChild(sw2);ctl.insertBefore(ps,ctl.firstChild);params()}
  else if(c.t==='paint'){var pw=document.createElement('div');pw.className='dgrid-w';pw.innerHTML='<span class="dgl">'+esc(c.label)+'</span>';var pg=document.createElement('div');pg.className='dpaint';
   var SOL=['#ffffff','#111111','#e2462c','#ff8a00','#ffd23f','#3ddc97','#1a7fff','#7a3fb0','#ff6fae','#8a4a24'];
   var GR=c.which==='fill'?[STY('レインボー'),STY('ポップ二重縁'),STY('ソーダ'),STY('キャンディ'),STY('水玉ポップ'),STY('ギンガム')].map(function(st){var f=(st.layers||[]).filter(function(L){return L.t==='fill'&&L.paint&&L.paint.kind!=='solid'})[0];return f&&f.paint}).filter(Boolean):[];
   var apply=function(pt){(m.st.layers||[]).forEach(function(L){if(L.t!==c.which)return;if(c.which==='fill'){L.paint=clone(pt)}else{if(pt.kind==='solid'){L.c=pt.c;delete L.paint}else{L.paint=clone(pt)}}});redraw()};
   SOL.forEach(function(col){var b=document.createElement('button');b.type='button';b.className='dsw';b.style.background=col;b.title=col;b.addEventListener('click',function(){apply({kind:'solid',c:col})});pg.appendChild(b)});
   GR.forEach(function(pt){var b=document.createElement('button');b.type='button';b.className='dsw';var cs=(pt.stops||[]).map(function(x){return x.c+' '+x.p+'%'}).join(',');b.style.background=pt.kind==='pattern'?'radial-gradient(circle,'+pt.c2+' 30%,'+pt.c1+' 32%) 0 0/8px 8px':'linear-gradient('+(pt.angle||180)+'deg,'+cs+')';b.title=pt.kind==='pattern'?'柄':'グラデーション';b.addEventListener('click',function(){apply(pt)});pg.appendChild(b)});
   pw.appendChild(pg);ctl.appendChild(pw)}
  else if(c.t==='swap'){var sw=document.createElement('div');sw.className='dgrid-w';sw.innerHTML='<span class="dgl"></span>';var bb=document.createElement('button');bb.type='button';bb.className='dbtn';bb.textContent='塗りと線の色を入れ替え（X キー）';
   bb.addEventListener('click',function(){var Ls=m.st.layers||[],f=Ls.filter(function(L){return L.t==='fill'})[0],st=Ls.filter(function(L){return L.t==='stroke'});if(!f||!st.length)return;var o=st[st.length-1];var fp=clone(f.paint||{kind:'solid',c:'#fff'}),oc=o.paint?clone(o.paint):{kind:'solid',c:o.c};f.paint=oc;if(fp.kind==='solid'){o.c=fp.c;delete o.paint}else o.paint=fp;redraw()});sw.appendChild(bb);ctl.appendChild(sw)}
  else if(c.t==='lsp'){var box=document.createElement('div');box.className='dlsp';ctl.appendChild(box);var last='';
   refresh.push(function(){var t=(m.shape.ls&&m.shape.ls.t)||'none';if(t===last)return;last=t;box.innerHTML='';(LSP[t]||[]).forEach(function(q){var row=document.createElement('label');row.className='drow';row.innerHTML='<span>'+esc(q[1])+'</span><input type="range" min="0" max="100"><output></output>';var inp=row.querySelector('input'),out=row.querySelector('output');inp.value=Math.round(m.shape.ls[q[0]]!=null?m.shape.ls[q[0]]:50);out.textContent=inp.value+'%';inp.addEventListener('input',function(){m.shape.ls[q[0]]=+inp.value;out.textContent=inp.value+'%';U()});box.appendChild(row)})})}
  else if(c.t==='layers'){var lw=document.createElement('div');lw.className='dlayers';ctl.appendChild(lw);var lst=null;
   refresh.push(function(){if(lst===m.st)return;lst=m.st;lw.innerHTML='';
   (m.st.layers||[]).map(function(L,i){return[L,i]}).reverse().forEach(function(p){var L=p[0],i=p[1];var col=L.paint?(L.paint.c||(L.paint.stops&&L.paint.stops[0].c)||'#999'):(L.c||'#999');var r=document.createElement('label');r.className='dly';
    r.innerHTML='<input type="checkbox" checked><i style="background:'+esc(col)+'"></i><span>'+esc(LYN[L.t]||L.t)+(L.w?' <small>太さ '+(+L.w).toFixed(1)+'</small>':'')+(L.t==='extrude'?' <small>奥行き '+(L.depth||0)+'</small>':'')+'</span>';
    r.querySelector('input').checked=L.on!==false;r.querySelector('input').addEventListener('change',function(e){m.st.layers[i].on=e.target.checked;U()});lw.appendChild(r)})});
   var note=document.createElement('p');note.className='dnote';note.textContent='上にある層ほど前面に描かれます。';ctl.appendChild(note)}
  else if(c.t==='styles'){var cats={};D.styles.forEach(function(s){if(!s.photo)(cats[s.c]=cats[s.c]||[]).push(s)});var tabs=document.createElement('div');tabs.className='dtabs';var sg=document.createElement('div');sg.className='dstyles';
   var show=function(cn){tabs.querySelectorAll('button').forEach(function(b){b.setAttribute('aria-pressed',b.textContent===cn)});sg.innerHTML='';cats[cn].forEach(function(s){var b=document.createElement('button');b.type='button';var mm={kind:'text',text:'あA',size:30,st:s.st};var th=document.createElement('span');th.className='dth';putIn(th,mkEl(mm));b.appendChild(th);b.insertAdjacentHTML('beforeend','<small>'+esc(s.n)+'</small>');b.addEventListener('click',function(){m.st=clone(s.st);U();sg.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===b)})});sg.appendChild(b)})};
   Object.keys(cats).forEach(function(cn){var b=document.createElement('button');b.type='button';b.textContent=cn;b.addEventListener('click',function(){show(cn)});tabs.appendChild(b)});
   {var rb3=document.createElement('button');rb3.type='button';rb3.className='rnd';rb3.textContent='🎲 ランダム';rb3.title='96種類のスタイルからランダムに選びます';rb3.addEventListener('click',function(){var r=RND();show(r.c);m.st=clone(r.st);U();sg.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x.querySelector('small').textContent===r.n)})});tabs.appendChild(rb3)}ctl.appendChild(tabs);ctl.appendChild(sg);show(Object.keys(cats)[0])}
  else if(c.t==='code'){var w3=document.createElement('div');w3.className='dcodew';var pre=document.createElement('pre');pre.className='dcode';pre.setAttribute('translate','no');var cbt=document.createElement('button');cbt.type='button';cbt.className='dbtn';cbt.textContent='コードをコピー';
   var eh=function(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')};
   var gen=function(){var st=clone(m.st);delete st.touch;var f=st.font||{},fam=f.family||'',wt=f.weight||400,href='';try{href=fam&&window.DecoText&&DecoText.fontHref?DecoText.fontHref(fam,wt):''}catch(_){}
    pre.textContent=(href?'<link rel="stylesheet" href="'+href+'">\n':'')+'<script src="'+LIBURL+'"><\/script>\n\n<deco-text font="'+fam+'" weight="'+wt+'" size="'+m.size+'px"\n  data-deco=\''+JSON.stringify(st).replace(/'/g,'&#39;')+'\'>'+eh(m.text)+'</deco-text>'};
   UF.push(gen);gen();
   cbt.addEventListener('click',function(){var t=pre.textContent;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){toast('コードをコピーしました')},function(){var r=document.createRange();r.selectNodeContents(pre);var sl=getSelection();sl.removeAllRanges();sl.addRange(r);toast('コードを選択しました。⌘C（Ctrl+C）でコピーしてください')})});
   w3.appendChild(pre);w3.appendChild(cbt);ctl.appendChild(w3)}
  else if(c.t==='photos'){var w2=document.createElement('div');w2.className='dgrid-w';w2.innerHTML='<span class="dgl">'+esc(c.label)+'</span>';var g2=document.createElement('div');g2.className='dgrid ph';g2.style.setProperty('--cols',5);
   var opts=[{n:'元のまま',st:clone(m0.st),sh:{}}].concat(D.styles.filter(function(s){return s.photo}).slice(0,10).map(function(s){return{n:s.n,st:s.st,sh:s.sh||{}}}));
   opts.forEach(function(o){var b=document.createElement('button');b.type='button';var mm=clone(m0);mm.st=clone(o.st);Object.assign(mm.shape,clone(o.sh));var th=document.createElement('span');th.className='dth';putIn(th,mkEl(mm,{w:60,h:40}),{pad:2});b.appendChild(th);b.insertAdjacentHTML('beforeend','<small>'+esc(o.n)+'</small>');
    b.addEventListener('click',function(){m=clone(m0);m.st=clone(o.st);Object.assign(m.shape,clone(o.sh));if(!m.st.ph)m.st.ph={};redraw();g2.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===b)})});g2.appendChild(b)});
   (function(){var b=document.createElement('button');b.type='button';b.title='色調をランダムに変えます';b.innerHTML='<span class="dth dice">🎲</span><small>ランダム</small>';b.addEventListener('click',function(){var R=function(a,c){return Math.round((a+Math.random()*(c-a))*100)/100};m=clone(m0);m.st.ph={b:R(.88,1.18),c:R(.85,1.35),s:R(.35,1.5),w:R(-.6,.6),v:R(0,.6)};if(Math.random()<.3)m.st.ph.sp=R(.3,.9);else if(Math.random()<.15)m.st.ph.g=1;redraw();g2.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===b)})});g2.appendChild(b)})();
   w2.appendChild(g2);ctl.appendChild(w2)}
 });
 if(m.kind==='text'){var ti=document.createElement(/\n/.test(m.text)?'textarea':'input');if(ti.tagName==='INPUT')ti.type='text';ti.rows=2;ti.value=m.text;ti.className='dtext';ti.setAttribute('aria-label','見本の文字');ti.placeholder='文字を入力';ti.addEventListener('input',function(){m.text=ti.value||' ';U();clearTimeout(tft);tft=setTimeout(function(){thumbFns.forEach(function(f){f()})},350)});ft.appendChild(ti)}else{var sp=document.createElement('span');sp.style.flex='1';ft.appendChild(sp)}
 var rb=document.createElement('button');rb.type='button';rb.className='dbtn';rb.textContent='元に戻す';rb.addEventListener('click',function(){var t=m.text;m=clone(m0);if(m.kind==='text'&&ti)m.text=ti.value||t;root.querySelectorAll('.dlayers input').forEach(function(x){x.checked=true});root.querySelectorAll('.dgrid.ph button,.dstyles button').forEach(function(x){x.removeAttribute('aria-pressed')});redraw()});ft.appendChild(rb);
 var cb=document.createElement('button');cb.type='button';cb.className='dbtn pri';cb.innerHTML=window.HELP_EMBED?'deco mojico に貼る':'コピーして deco mojico に貼る';cb.title='クリップボードにコピーします。deco mojico を開いて ⌘V（Ctrl+V）を押すと、この見本がそのまま貼り付けられます';cb.addEventListener('click',function(){copyObj(m,cb)});ft.appendChild(cb);
 redraw()}

/* 表の文言の横の小さな見本：data-mini="demo名|パス=値|パス=値" */
function mini(el){var a=el.dataset.mini.split('|'),S=DEMOS[a[0]];if(!S)return;var m=S.base();a.slice(1).forEach(function(kv){var i=kv.indexOf('='),p=kv.slice(0,i),v=kv.slice(i+1);if(p==='ls'){if(v==='none')delete m.shape.ls;else m.shape.ls=lsDef(v);return}if(p==='style'){m.st=STY(v);return}if(p==='text'){m.text=v;return}if(p==='size'){m.size=+v;return}var n=+v;set(m,p,isNaN(n)||v===''?v:n)});
 var w=+el.dataset.w||110,h=+el.dataset.h||46;el.style.width=(w+12)+'px';el.style.height=(h+10)+'px';putIn(el,mkEl(m,m.kind==='shape'?{w:w,h:h,boost:+el.dataset.boost||1.2}:{size:+el.dataset.size||28,text:el.dataset.text||m.text}),{pad:4})}

function init(){document.querySelectorAll('.demo[data-demo]').forEach(build);document.querySelectorAll('.mini[data-mini]').forEach(mini)}
if(window.DecoText)init();else window.addEventListener('load',init)})();

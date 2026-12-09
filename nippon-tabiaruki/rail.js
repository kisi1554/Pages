'use strict';
/* にっぽん たびあるき — てつどう（えき・せんろ・のりかえ・しゃそう）
   えき は TABI.station()、せんろ は TABI.line() で ふやせる。
   ・ちず: にほん の ちず に せんろ を かいて、いきさき を えらぶ
   ・のりかえ あんない: いちばん はやい／しんかんせん を つかわない／ふつう だけ
   ・しゃそう: まど の そと を けしき が ながれる（2D の え） */
(function () {
  const $ = TABI.$, S = TABI.save;
  TABI.station = function (id, o) { o.id = id; TABI.stations[id] = o; };
  TABI.line = function (o) { TABI.lines.push(o); };

  // ================= えき =================
  const st = TABI.station;
  st('kamakura', { name: '{鎌倉|かまくら}', kana: 'かまくら', lat: 35.3190, lon: 139.5504, pref: 14, region: 'kamakura', stamp: '⛩️', ekiben: { name: 'しらす どん', icon: '🐟', text: 'かまくら の うみ で とれる ちいさな さかな「しらす」を ごはん に のせた。' } });
  st('ofuna', { name: '{大船|おおふな}', kana: 'おおふな', lat: 35.3540, lon: 139.5310, pref: 14, stamp: '🗿', ekiben: { name: 'アジの おすし', icon: '🍣', text: 'さがみわん の アジ を つかった むかし から ある えきべん。' } });
  st('yokohama', { name: '{横浜|よこはま}', kana: 'よこはま', lat: 35.4658, lon: 139.6223, pref: 14, stamp: '⚓', ekiben: { name: 'シューマイ べんとう', icon: '🥟', text: 'よこはま は ちゅうかがい の まち。つめたく ても おいしい シューマイ が はいって いる。' } });
  st('shinyokohama', { name: '{新横浜|しんよこはま}', kana: 'しんよこはま', lat: 35.5075, lon: 139.6176, pref: 14, stamp: '🚄', ekiben: { name: 'ラーメン まん', icon: '🍜', text: 'しんよこはま には ラーメン の はくぶつかん が ある。' } });
  st('shinagawa', { name: '{品川|しながわ}', kana: 'しながわ', lat: 35.6285, lon: 139.7387, pref: 13, stamp: '🏙️', ekiben: { name: 'あさり めし', icon: '🐚', text: 'むかし の しながわ は うみ の そば で、あさり が たくさん とれた。' } });
  st('tokyo', { name: '{東京|とうきょう}', kana: 'とうきょう', lat: 35.6812, lon: 139.7671, pref: 13, stamp: '🗼', fact: 'とうきょうえき の あかレンガ の えきしゃ は 1914ねん に できた。', ekiben: { name: 'ふかがわ めし', icon: '🍱', text: 'あさり を みそ で にて ごはん に かけた、えど の ひと の たべもの。' } });
  st('shinjuku', { name: '{新宿|しんじゅく}', kana: 'しんじゅく', lat: 35.6896, lon: 139.7006, pref: 13, stamp: '🏢', fact: 'しんじゅくえき は せかい で いちばん のりおり する ひと が おおい えき。', ekiben: { name: 'まくのうち べんとう', icon: '🍱', text: 'いろいろ な おかず が すこしずつ はいった おべんとう。' } });
  st('otsuki', { name: '{大月|おおつき}', kana: 'おおつき', lat: 35.6100, lon: 138.9400, pref: 19, stamp: '🌉', fact: 'おおつき には「さるはし」という めずらしい かたち の はし が ある。', ekiben: { name: 'とりめし', icon: '🍗', text: 'やまなし の とりにく を あまからく にた。' } });
  st('kawaguchiko', { name: '{河口湖|かわぐちこ}', kana: 'かわぐちこ', lat: 35.4983, lon: 138.7690, pref: 19, region: 'fuji', stamp: '🗻', ekiben: { name: 'ほうとう', icon: '🍲', text: 'ひらたい めん を かぼちゃ や やさい と みそ で にこむ、やまなし の あったか りょうり。' } });
  st('odawara', { name: '{小田原|おだわら}', kana: 'おだわら', lat: 35.2564, lon: 139.1551, pref: 14, stamp: '🏯', fact: 'おだわらじょう の まち。かまぼこ が ゆうめい。', ekiben: { name: 'かまぼこ べんとう', icon: '🍥', text: 'さかな を すりつぶして むした かまぼこ は おだわら の めいぶつ。' } });
  st('atami', { name: '{熱海|あたみ}', kana: 'あたみ', lat: 35.1037, lon: 139.0778, pref: 22, stamp: '♨️', fact: 'あたみ は おんせん の まち。うみ の すぐ そば に ゆ が わく。', ekiben: { name: 'ひもの べんとう', icon: '🐟', text: 'さかな を ひらいて ほした「ひもの」は あたみ の めいぶつ。' } });
  st('mishima', { name: '{三島|みしま}', kana: 'みしま', lat: 35.1264, lon: 138.9110, pref: 22, stamp: '💧', fact: 'ふじさん に ふった あめ が なんじゅうねん も かけて わきだす「わきみず」の まち。' });
  st('shinfuji', { name: '{新富士|しんふじ}', kana: 'しんふじ', lat: 35.1424, lon: 138.6634, pref: 22, stamp: '🗻' });
  st('shizuoka', { name: '{静岡|しずおか}', kana: 'しずおか', lat: 34.9719, lon: 138.3891, pref: 22, stamp: '🍵', fact: 'しずおかけん は おちゃ の はっぱ を にっぽん で いちばん たくさん つくる。', ekiben: { name: 'わさび づけ と たいめし', icon: '🍙', text: 'しずおか は わさび の ふるさと。きれい な みず で そだつ。' } });
  st('hamamatsu', { name: '{浜松|はままつ}', kana: 'はままつ', lat: 34.7036, lon: 137.7350, pref: 22, stamp: '🎹', fact: 'はままつ は ピアノ や バイク を つくる まち。うなぎ も ゆうめい。', ekiben: { name: 'うなぎ べんとう', icon: '🐍', text: 'はまなこ の ちかく で そだてた うなぎ。' } });
  st('nagoya', { name: '{名古屋|なごや}', kana: 'なごや', lat: 35.1709, lon: 136.8815, pref: 23, stamp: '🏯', fact: 'なごやじょう の やね には きんいろ の「しゃちほこ」が のって いる。', ekiben: { name: 'みそかつ べんとう', icon: '🍖', text: 'あかみそ の たれ を かけた とんかつ。なごや の あじ。' } });
  st('maibara', { name: '{米原|まいばら}', kana: 'まいばら', lat: 35.3143, lon: 136.2905, pref: 25, stamp: '🌊', fact: 'ちかく に にっぽん で いちばん おおきい みずうみ「びわこ」が ある。' });
  st('kyoto', { name: '{京都|きょうと}', kana: 'きょうと', lat: 34.9858, lon: 135.7588, pref: 26, region: 'kyoto', stamp: '🏯', ekiben: { name: 'さば ずし', icon: '🐟', text: 'うみ から とおい きょうと では、しお を した さば を はこんで おすし に した。' } });
  st('shinosaka', { name: '{新大阪|しんおおさか}', kana: 'しんおおさか', lat: 34.7334, lon: 135.5002, pref: 27, stamp: '🐙', fact: 'おおさか は「てんか の だいどころ」と よばれた たべもの の まち。', ekiben: { name: 'たこやき', icon: '🐙', text: 'まるい かた で やく、たこ の はいった おおさか の あじ。' } });
  st('shinkobe', { name: '{新神戸|しんこうべ}', kana: 'しんこうべ', lat: 34.7066, lon: 135.1951, pref: 28, stamp: '⛵', fact: 'しんこうべえき は やま の トンネル と トンネル の あいだ に ある。' });
  st('okayama', { name: '{岡山|おかやま}', kana: 'おかやま', lat: 34.6664, lon: 133.9180, pref: 33, stamp: '🍑', fact: 'おかやま は ももたろう の おはなし の ふるさと と いわれる。', ekiben: { name: 'ももたろう の まつり ずし', icon: '🍑', text: 'さかな や やさい を いろどり よく のせた ちらし ずし。' } });
  st('hiroshima', { name: '{広島|ひろしま}', kana: 'ひろしま', lat: 34.3976, lon: 132.4753, pref: 34, stamp: '🕊️', fact: 'ひろしま には へいわ を ねがう「げんばくドーム」が ある。', ekiben: { name: 'おこのみやき', icon: '🥞', text: 'ひろしま の おこのみやき は キャベツ と そば を かさねて やく。' } });
  st('miyajimaguchi', { name: '{宮島口|みやじまぐち}', kana: 'みやじまぐち', lat: 34.3110, lon: 132.3030, pref: 34, stamp: '⛴️', ekiben: { name: 'あなご めし', icon: '🍱', text: 'みやじま の まわり の うみ で とれる あなご を あまからく やいた。' } });
  st('miyajima', { name: '{宮島|みやじま}', kana: 'みやじま', lat: 34.2995, lon: 132.3225, pref: 34, region: 'miyajima', stamp: '⛩️', ekiben: { name: 'もみじ まんじゅう', icon: '🍁', text: 'もみじ の はっぱ の かたち の おまんじゅう。みやじま の おみやげ。' } });
  st('kokura', { name: '{小倉|こくら}', kana: 'こくら', lat: 33.8868, lon: 130.8820, pref: 40, stamp: '🚝', fact: 'こくらえき には ビル の なか に モノレール が はいって いく。' });
  st('hakata', { name: '{博多|はかた}', kana: 'はかた', lat: 33.5897, lon: 130.4207, pref: 40, stamp: '🏮', fact: 'はかた は むかし から ちゅうごく や ちょうせん と ふね で こうりゅう した みなと まち。', ekiben: { name: 'かしわ めし', icon: '🍗', text: 'きゅうしゅう で は とりにく の こと を「かしわ」と いう。' } });
  st('kumamoto', { name: '{熊本|くまもと}', kana: 'くまもと', lat: 32.7898, lon: 130.6886, pref: 43, stamp: '🏯', fact: 'くまもとじょう の いしがき は「むしゃがえし」と いって、うえ ほど そりかえって のぼれない。', ekiben: { name: 'からし れんこん', icon: '🥢', text: 'れんこん の あな に からし みそ を つめて あげた。' } });
  st('kagoshimachuo', { name: '{鹿児島中央|かごしまちゅうおう}', kana: 'かごしまちゅうおう', lat: 31.5838, lon: 130.5413, pref: 46, stamp: '🌋', ekiben: { name: 'くろぶた べんとう', icon: '🐷', text: 'かごしま の くろい ぶた「くろぶた」は やわらかくて あまい。' } });
  st('suizokukanguchi', { name: '{水族館口|すいぞくかんぐち}', kana: 'すいぞくかんぐち', lat: 31.5960, lon: 130.5640, pref: 46, stamp: '🐬', fact: 'ろめんでんしゃ の ていりゅうじょ。すぐ そば から さくらじま へ いく フェリー が でる。' });
  st('sakurajima', { name: '{桜島|さくらじま}', kana: 'さくらじま', lat: 31.5915, lon: 130.5995, pref: 46, region: 'sakurajima', stamp: '🌋', ekiben: { name: 'さくらじま こみかん', icon: '🍊', text: 'さくらじま で そだつ せかい で いちばん ちいさい みかん。あまい！' } });
  st('omiya', { name: '{大宮|おおみや}', kana: 'おおみや', lat: 35.9063, lon: 139.6239, pref: 11, stamp: '🚂', fact: 'おおみや には てつどう はくぶつかん が ある。' });
  st('sendai', { name: '{仙台|せんだい}', kana: 'せんだい', lat: 38.2601, lon: 140.8822, pref: 4, stamp: '🌙', fact: 'せんだい は だてまさむね が つくった「もり の みやこ」。', ekiben: { name: 'ぎゅうたん べんとう', icon: '🐮', text: 'うし の した を あつく きって やいた、せんだい の めいぶつ。' } });
  st('morioka', { name: '{盛岡|もりおか}', kana: 'もりおか', lat: 39.7016, lon: 141.1365, pref: 3, stamp: '🍜', fact: 'もりおか で は つぎつぎ おかわり する「わんこそば」が ゆうめい。', ekiben: { name: 'わんこ そば', icon: '🥢', text: 'ちいさな おわん に はいった そば を どんどん おかわり する。' } });
  st('shinaomori', { name: '{新青森|しんあおもり}', kana: 'しんあおもり', lat: 40.8275, lon: 140.6936, pref: 2, stamp: '🍎', fact: 'あおもりけん は りんご を にっぽん で いちばん たくさん つくる。', ekiben: { name: 'ほたて べんとう', icon: '🐚', text: 'むつわん で そだてた ほたて がい。' } });
  st('shinhakodatehokuto', { name: '{新函館北斗|しんはこだてほくと}', kana: 'しんはこだてほくと', lat: 41.9046, lon: 140.6487, pref: 1, stamp: '🐻', fact: 'ほっかいどう しんかんせん の しゅうてん（いま）。いつか さっぽろ まで のびる。' });
  st('goryokaku', { name: '{五稜郭|ごりょうかく}', kana: 'ごりょうかく', lat: 41.8040, lon: 140.7340, pref: 1, stamp: '⭐' });
  st('hakodate', { name: '{函館|はこだて}', kana: 'はこだて', lat: 41.7737, lon: 140.7264, pref: 1, region: 'hakodate', stamp: '🦑', ekiben: { name: 'いか めし', icon: '🦑', text: 'いか の なか に おこめ を つめて にた。はこだて の ちかく の えき で うまれた えきべん。' } });

  // ================= せんろ =================
  // kind: local（ふつう）rapid（かいそく）limited（とっきゅう）shinkansen ferry tram
  // pass: えき と えき の あいだ に とおりすぎる えき（ちず と アナウンス よう）
  // sc: えき と えき の あいだ の けしき [{at:0〜1, tag, say}]
  const ln = TABI.line;
  ln({ id: 'yokosuka', name: '{横須賀線|よこすかせん}', train: 'e235', kind: 'local', color: '#1d4f9c', vmax: 120, label: 'ふつう',
    stops: ['kamakura', 'ofuna', 'yokohama', 'shinagawa', 'tokyo'], mins: [6, 16, 18, 8], km: [4.5, 22, 22, 6.8],
    sc: [[{ at: 0, tag: 'hills' }, { at: 0.4, tag: 'tunnel', say: 'トンネル！ かまくら は やま に かこまれた まち だよ。' }, { at: 0.6, tag: 'town' }],
      [{ at: 0, tag: 'town' }, { at: 0.5, tag: 'city' }], [{ at: 0, tag: 'city' }, { at: 0.5, tag: 'river', say: 'たまがわ を わたるよ。ここ から さき は とうきょう！' }, { at: 0.6, tag: 'city' }], [{ at: 0, tag: 'city' }]] });
  ln({ id: 'yokohamasen', name: '{横浜線|よこはません}', train: 'e233g', kind: 'local', color: '#7cc242', vmax: 95, label: 'ふつう',
    stops: ['yokohama', 'shinyokohama'], mins: [13], km: [8], sc: [[{ at: 0, tag: 'city' }]] });
  ln({ id: 'chuo', name: '{中央線|ちゅうおうせん} かいそく', train: 'e233c', kind: 'rapid', color: '#f15a22', vmax: 100, label: 'かいそく',
    stops: ['tokyo', 'shinjuku'], mins: [14], km: [10], sc: [[{ at: 0, tag: 'city', say: 'たかい ビル が いっぱい！' }]] });
  ln({ id: 'fujikaiyu', name: 'とっきゅう {富士回遊|ふじかいゆう}', train: 'e353', kind: 'limited', color: '#7a4ea8', vmax: 130, label: 'とっきゅう',
    stops: ['shinjuku', 'otsuki', 'kawaguchiko'], mins: [62, 48], km: [88, 27],
    sc: [[{ at: 0, tag: 'city' }, { at: 0.3, tag: 'town' }, { at: 0.5, tag: 'mountain', say: 'やま の あいだ を はしるよ。トンネル も おおい。' }, { at: 0.6, tag: 'tunnel' }, { at: 0.7, tag: 'mountain' }],
      [{ at: 0, tag: 'mountain' }, { at: 0.35, tag: 'fuji', say: 'まえ に ふじさん が みえてきた！ だんだん おおきく なるよ。' }, { at: 0.8, tag: 'town' }]] });
  ln({ id: 'tokaido', name: '{東海道新幹線|とうかいどうしんかんせん} のぞみ', train: 'n700s', kind: 'shinkansen', color: '#1f5fc0', vmax: 285, label: 'しんかんせん',
    stops: ['tokyo', 'shinagawa', 'shinyokohama', 'nagoya', 'kyoto', 'shinosaka'], mins: [7, 11, 78, 35, 14], km: [6.8, 22, 337, 148, 39],
    pass: [[], [], ['odawara', 'atami', 'mishima', 'shinfuji', 'shizuoka', 'hamamatsu'], ['maibara'], []],
    sc: [[{ at: 0, tag: 'city' }], [{ at: 0, tag: 'city' }, { at: 0.5, tag: 'river' }, { at: 0.6, tag: 'city' }],
      [{ at: 0, tag: 'town' }, { at: 0.12, tag: 'sea', side: 'left', say: 'ひだり に うみ。さがみわん だよ。' }, { at: 0.2, tag: 'tunnel', say: 'ながい トンネル。たんな トンネル は やま の した を とおる。' }, { at: 0.26, tag: 'fuji', say: 'みぎ に ふじさん！ にっぽん で いちばん たかい やま だよ。' },
        { at: 0.38, tag: 'river', say: 'ふじかわ の てっきょう。ここ から みる ふじさん は とくべつ。' }, { at: 0.42, tag: 'tea', say: 'ちゃばたけ が ならんで いる。しずおか は おちゃ の ふるさと。' }, { at: 0.62, tag: 'lake', say: 'はまなこ！ うみ と つながった みずうみ で、うなぎ が そだつ。' }, { at: 0.72, tag: 'field' }, { at: 0.9, tag: 'city' }],
      [{ at: 0, tag: 'field' }, { at: 0.3, tag: 'snowmt', say: 'せきがはら。ふゆ は ゆき が おおい ところ。むかし おおきな いくさ が あった。' }, { at: 0.55, tag: 'lake', say: 'びわこ の ちかく を とおるよ。' }, { at: 0.75, tag: 'tunnel' }, { at: 0.85, tag: 'city' }],
      [{ at: 0, tag: 'city' }, { at: 0.5, tag: 'river', say: 'よどがわ を わたると おおさか！' }, { at: 0.6, tag: 'city' }]] });
  ln({ id: 'sanyo', name: '{山陽新幹線|さんようしんかんせん} のぞみ', train: 'n700s', kind: 'shinkansen', color: '#1f5fc0', vmax: 300, label: 'しんかんせん',
    stops: ['shinosaka', 'shinkobe', 'okayama', 'hiroshima', 'kokura', 'hakata'], mins: [13, 33, 36, 45, 16], km: [37, 144, 161, 192, 67],
    sc: [[{ at: 0, tag: 'city' }, { at: 0.6, tag: 'tunnel' }], [{ at: 0, tag: 'tunnel', say: 'さんよう しんかんせん は トンネル が とても おおい。' }, { at: 0.3, tag: 'hills' }, { at: 0.5, tag: 'tunnel' }, { at: 0.65, tag: 'field' }],
      [{ at: 0, tag: 'hills' }, { at: 0.3, tag: 'tunnel' }, { at: 0.45, tag: 'field' }, { at: 0.7, tag: 'tunnel' }, { at: 0.85, tag: 'city' }],
      [{ at: 0, tag: 'hills' }, { at: 0.4, tag: 'tunnel' }, { at: 0.75, tag: 'tunnel', say: 'しんかんもん トンネル！ うみ の した を くぐって きゅうしゅう へ わたる。' }, { at: 0.95, tag: 'city' }],
      [{ at: 0, tag: 'tunnel' }, { at: 0.5, tag: 'town' }, { at: 0.8, tag: 'city' }]] });
  ln({ id: 'sanyohonsen', name: '{山陽本線|さんようほんせん}', train: 'j227', kind: 'local', color: '#e60012', vmax: 110, label: 'ふつう',
    stops: ['hiroshima', 'miyajimaguchi'], mins: [27], km: [22],
    sc: [[{ at: 0, tag: 'city' }, { at: 0.5, tag: 'town' }, { at: 0.7, tag: 'sea', side: 'left', say: 'ひだり に せとないかい。うみ に かき の いかだ が うかんで いる。' }]] });
  ln({ id: 'miyajimaferry', name: '{宮島|みやじま}フェリー', train: 'ferry', kind: 'ferry', color: '#d23b2c', vmax: 25, label: 'フェリー',
    stops: ['miyajimaguchi', 'miyajima'], mins: [10], km: [1.8],
    sc: [[{ at: 0, tag: 'ocean', say: 'みやじま が ちかづいて きた。あかい おおとりい が みえるかな？' }]] });
  ln({ id: 'kyushu', name: '{九州新幹線|きゅうしゅうしんかんせん} みずほ', train: 'n700k', kind: 'shinkansen', color: '#2d3b8c', vmax: 260, label: 'しんかんせん',
    stops: ['hakata', 'kumamoto', 'kagoshimachuo'], mins: [33, 44], km: [118, 170],
    sc: [[{ at: 0, tag: 'city' }, { at: 0.3, tag: 'field' }, { at: 0.5, tag: 'tunnel' }, { at: 0.7, tag: 'field' }],
      [{ at: 0, tag: 'field' }, { at: 0.25, tag: 'tunnel', say: 'きゅうしゅう しんかんせん も トンネル が おおいよ。' }, { at: 0.5, tag: 'sea', side: 'right', say: 'みぎ に やつしろかい。' }, { at: 0.6, tag: 'tunnel' }, { at: 0.85, tag: 'volcano', say: 'さくらじま が みえて きた！ けむり が でて いるかな？' }]] });
  ln({ id: 'kagoshimatram', name: '{鹿児島市電|かごしましでん}', train: 'tram', kind: 'tram', color: '#3a9a3a', vmax: 40, label: 'ろめんでんしゃ',
    stops: ['kagoshimachuo', 'suizokukanguchi'], mins: [15], km: [3],
    sc: [[{ at: 0, tag: 'street', say: 'ろめんでんしゃ は どうろ の うえ を はしる。せんろ の あいだ は しばふ に なって いる。' }, { at: 0.7, tag: 'volcano' }]] });
  ln({ id: 'sakurajimaferry', name: '{桜島|さくらじま}フェリー', train: 'ferry2', kind: 'ferry', color: '#e9b500', vmax: 25, label: 'フェリー',
    stops: ['suizokukanguchi', 'sakurajima'], mins: [15], km: [3.5],
    sc: [[{ at: 0, tag: 'ocean', say: 'さくらじま フェリー は 24じかん うごいて いる。ふね の なか で うどん も たべられる。' }, { at: 0.3, tag: 'volcano' }]] });
  ln({ id: 'tohoku', name: '{東北|とうほく}・{北海道新幹線|ほっかいどうしんかんせん} はやぶさ', train: 'e5', kind: 'shinkansen', color: '#00a36f', vmax: 320, label: 'しんかんせん',
    stops: ['tokyo', 'omiya', 'sendai', 'morioka', 'shinaomori', 'shinhakodatehokuto'], mins: [24, 66, 40, 58, 60], km: [30, 321, 183, 178, 149],
    sc: [[{ at: 0, tag: 'city' }], [{ at: 0, tag: 'town' }, { at: 0.2, tag: 'field', say: 'たんぼ が ひろがる。とうほく は おこめ の ふるさと。' }, { at: 0.6, tag: 'hills' }, { at: 0.85, tag: 'city' }],
      [{ at: 0, tag: 'field' }, { at: 0.5, tag: 'hills' }, { at: 0.8, tag: 'field' }], [{ at: 0, tag: 'snowmt', say: 'ゆき の やま。いわてさん が みえるよ。' }, { at: 0.4, tag: 'tunnel', say: 'はっこうだ トンネル。とても ながい トンネル だよ。' }, { at: 0.8, tag: 'field' }],
      [{ at: 0, tag: 'field' }, { at: 0.2, tag: 'tunnel', say: 'せいかん トンネル！ うみ の そこ の した、いちばん ふかい ところ は うみ の 240メートル した。' }, { at: 0.8, tag: 'snowmt', say: 'ほっかいどう に ついた！' }]] });
  ln({ id: 'hakodateliner', name: 'はこだてライナー', train: 'j733', kind: 'rapid', color: '#8a4fb0', vmax: 120, label: 'かいそく',
    stops: ['shinhakodatehokuto', 'goryokaku', 'hakodate'], mins: [15, 5], km: [15, 3.4],
    sc: [[{ at: 0, tag: 'field', say: 'ほっかいどう の ひろい はたけ。' }, { at: 0.7, tag: 'town' }], [{ at: 0, tag: 'town' }, { at: 0.5, tag: 'sea', side: 'right', say: 'はこだてやま が みえて きた！' }]] });
  ln({ id: 'tokaidohonsen', name: '{東海道線|とうかいどうせん}（ふつう）', train: 'e231', kind: 'local', color: '#f68b1f', vmax: 120, label: 'ふつう',
    stops: ['tokyo', 'shinagawa', 'yokohama', 'ofuna', 'odawara', 'atami', 'shizuoka', 'hamamatsu', 'nagoya', 'maibara', 'kyoto', 'shinosaka'],
    mins: [7, 17, 17, 40, 22, 80, 75, 100, 75, 55, 25], km: [6.8, 22, 15, 33, 21, 101, 76, 110, 80, 67, 39],
    pass: [[], [], [], [], [], ['mishima', 'shinfuji'], [], [], [], [], []],
    sc: [[{ at: 0, tag: 'city' }], [{ at: 0, tag: 'city' }], [{ at: 0, tag: 'town' }], [{ at: 0, tag: 'town' }, { at: 0.5, tag: 'sea', side: 'left', say: 'しょうなん の うみ！' }, { at: 0.8, tag: 'town' }],
      [{ at: 0, tag: 'sea', side: 'left', say: 'さがみわん の うみ の すぐ そば を はしる。' }, { at: 0.7, tag: 'tunnel' }],
      [{ at: 0, tag: 'town' }, { at: 0.3, tag: 'fuji', say: 'ふじさん が おおきい！' }, { at: 0.5, tag: 'river' }, { at: 0.6, tag: 'sea', side: 'left', say: 'ゆい の あたり は うみ と やま に はさまれて いる。' }, { at: 0.8, tag: 'tea' }],
      [{ at: 0, tag: 'tea' }, { at: 0.3, tag: 'river', say: 'おおいがわ。むかし は はし が なくて、ひと が せおって わたった。' }, { at: 0.5, tag: 'field' }],
      [{ at: 0, tag: 'lake', say: 'はまなこ の うえ を はしる。' }, { at: 0.3, tag: 'field' }, { at: 0.7, tag: 'town' }, { at: 0.9, tag: 'city' }],
      [{ at: 0, tag: 'field' }, { at: 0.5, tag: 'snowmt', say: 'せきがはら。' }, { at: 0.8, tag: 'field' }], [{ at: 0, tag: 'lake', say: 'びわこ！ にっぽん で いちばん おおきい みずうみ。' }, { at: 0.6, tag: 'tunnel' }, { at: 0.8, tag: 'city' }], [{ at: 0, tag: 'city' }]] });

  // ================= みちさがし =================
  TABI.findRoutes = function (from, to) {
    const out = [], seen = new Set();
    for (const mode of ['fast', 'noshin', 'local']) {
      const r = dijkstra(from, to, mode);
      if (!r) continue;
      const key = r.legs.map((l) => l.line.id + l.from + l.to).join('|');
      if (seen.has(key)) continue;
      seen.add(key); r.mode = mode; out.push(r);
    }
    return out;
  };
  function dijkstra(from, to, mode) {
    // じょうたい = えき＋いま のって いる せん
    const ok = (l) => mode === 'fast' || (mode === 'noshin' ? l.kind !== 'shinkansen' : (l.kind !== 'shinkansen' && l.kind !== 'limited'));
    const dist = new Map(), prev = new Map(), q = [[0, from, null]];
    dist.set(from + '|', 0);
    while (q.length) {
      q.sort((a, b) => a[0] - b[0]);
      const [d, s, line] = q.shift();
      const key = s + '|' + (line ? line.id : '');
      if (d > (dist.get(key) || Infinity)) continue;
      if (s === to) {
        // たどる
        const edges = []; let k = key;
        while (prev.has(k)) { const p = prev.get(k); edges.unshift(p.e); k = p.k; }
        const legs = [];
        for (const e of edges) {
          const last = legs[legs.length - 1];
          if (last && last.line === e.line && last.to === e.from && last.dir === e.dir) { last.to = e.to; last.segs.push(e.seg); last.mins += e.mins; last.km += e.km; }
          else legs.push({ line: e.line, from: e.from, to: e.to, dir: e.dir, segs: [e.seg], mins: e.mins, km: e.km });
        }
        const mins = legs.reduce((a, l) => a + l.mins, 0) + (legs.length - 1) * 8;
        return { legs, mins, km: legs.reduce((a, l) => a + l.km, 0) };
      }
      for (const l of TABI.lines) {
        if (!ok(l)) continue;
        const i = l.stops.indexOf(s); if (i < 0) continue;
        for (const dir of [1, -1]) {
          const j = i + dir; if (j < 0 || j >= l.stops.length) continue;
          const seg = dir > 0 ? i : j;
          const nd = d + l.mins[seg] + (line && line !== l ? 8 : 0) + (mode === 'local' && l.kind === 'local' ? 0 : 0);
          const nk = l.stops[j] + '|' + l.id;
          if (nd < (dist.get(nk) || Infinity)) {
            dist.set(nk, nd); prev.set(nk, { k: key, e: { line: l, from: s, to: l.stops[j], seg, dir, mins: l.mins[seg], km: l.km[seg] } });
            q.push([nd, l.stops[j], l]);
          }
        }
      }
    }
    return null;
  }

  // ================= ちず =================
  let mapCb = null;
  TABI.openMap = function (fromId, cb) {
    mapCb = cb;
    const box = $('mapPanel');
    box.hidden = false;
    const from = TABI.stations[fromId];
    $('mapFrom').innerHTML = 'いま: ' + TABI.ruby(from.name) + ' えき';
    drawMap(fromId);
    // いきさき の リスト
    const list = $('mapList'); list.innerHTML = '';
    const add = (sid, big) => {
      const s = TABI.stations[sid];
      const reg = s.region ? TABI.regions[s.region] : null;
      const b = document.createElement('button');
      b.className = 'dest' + (big ? ' big' : '') + (sid === fromId ? ' here' : '');
      const found = reg ? reg.spots.filter((p) => S.found[p.id]).length : 0;
      b.innerHTML = '<span class="de">' + (reg ? reg.emoji : s.stamp) + '</span><span class="dn">' + TABI.ruby(reg ? reg.title : s.name) +
        (reg ? '<small>' + TABI.ruby(reg.pref) + (S.visited[reg.id] ? ' ・ はっけん ' + found + '/' + reg.spots.length : ' ・ まだ いってない') + '</small>' : '<small>' + (S.stamps[sid] ? '✅ スタンプ' : 'えき') + '</small>') + '</span>';
      b.disabled = sid === fromId;
      b.onclick = () => { TABI.sfx.tap(); routeChoice(fromId, sid); };
      list.appendChild(b);
    };
    const h = document.createElement('div'); h.className = 'mh'; h.textContent = '🧭 たびの いきさき'; list.appendChild(h);
    TABI.regionOrder.forEach((rid) => add(TABI.regions[rid].station, true));
    const h2 = document.createElement('div'); h2.className = 'mh'; h2.textContent = '🚉 のりかえ の えき（スタンプ と えきべん）'; list.appendChild(h2);
    Object.keys(TABI.stations).forEach((sid) => { if (!TABI.stations[sid].region) add(sid, false); });
  };
  TABI.closeMap = function () { $('mapPanel').hidden = true; $('routePanel').hidden = true; };
  function drawMap(fromId, hl) {
    const svg = $('mapSvg');
    const P = (s) => project(s.lon, s.lat);
    let h = '';
    const visitedPref = {};
    for (const sid in S.stamps) { const s = TABI.stations[sid]; if (s) visitedPref[s.pref] = 1; }
    for (const p of PREFECTURES) h += '<path d="' + p.path + '" fill="' + (visitedPref[p.code] ? '#ffe39a' : '#e9f1dc') + '" stroke="#b9c6a8" stroke-width="0.8"/>';
    for (const l of TABI.lines) {
      const pts = [];
      l.stops.forEach((sid, i) => {
        pts.push(P(TABI.stations[sid]));
        if (l.pass && l.pass[i] && i < l.stops.length - 1) for (const p of l.pass[i]) pts.push(P(TABI.stations[p]));
      });
      const on = hl && hl.legs.some((g) => g.line === l);
      h += '<polyline points="' + pts.map((p) => p.join(',')).join(' ') + '" fill="none" stroke="' + l.color + '" stroke-width="' + (on ? 9 : l.kind === 'shinkansen' ? 5 : 3.5) + '" stroke-linecap="round" stroke-linejoin="round" opacity="' + (hl && !on ? 0.35 : 0.95) + '"' + (l.kind === 'ferry' ? ' stroke-dasharray="6 5"' : '') + '/>';
    }
    for (const sid in TABI.stations) {
      const s = TABI.stations[sid], [x, y] = P(s), reg = s.region;
      h += '<circle cx="' + x + '" cy="' + y + '" r="' + (reg ? 9 : 5) + '" fill="' + (sid === fromId ? '#ff4d4d' : reg ? '#fff' : '#fff') + '" stroke="#333" stroke-width="2"/>';
      if (reg) h += '<text x="' + (x + 12) + '" y="' + (y + 6) + '" font-size="26" class="mtx">' + TABI.regions[reg].emoji + '</text>';
    }
    const f = TABI.stations[fromId], [fx, fy] = P(f);
    h += '<circle cx="' + fx + '" cy="' + fy + '" r="16" fill="none" stroke="#ff4d4d" stroke-width="4"><animate attributeName="r" values="12;24;12" dur="1.6s" repeatCount="indefinite"/></circle>';
    svg.setAttribute('viewBox', '480 380 760 820');
    svg.innerHTML = h;
  }
  function routeChoice(fromId, toId) {
    const routes = TABI.findRoutes(fromId, toId);
    const box = $('routePanel'); box.hidden = false;
    const to = TABI.stations[toId];
    let h = '<div class="rtTitle">' + TABI.ruby(to.name) + ' まで の いきかた</div>';
    const modeName = { fast: '⚡ いちばん はやい', noshin: '🚃 しんかんせん を つかわない', local: '🐢 ふつう でんしゃ で のんびり' };
    routes.forEach((r, i) => {
      h += '<button class="route" data-i="' + i + '"><b>' + modeName[r.mode] + '</b><span class="rtTime">' + TABI.minText(r.mins) + '・' + Math.round(r.km) + 'キロ</span><div class="legs">';
      r.legs.forEach((g, k) => {
        h += (k ? '<span class="xfer">のりかえ</span>' : '') + '<span class="leg" style="--c:' + g.line.color + '"><i>' + trainIcon(g.line) + '</i>' + TABI.ruby(g.line.name) + '<small>' + TABI.ruby(TABI.stations[g.from].name) + '→' + TABI.ruby(TABI.stations[g.to].name) + '</small></span>';
      });
      h += '</div></button>';
    });
    h += '<button class="close2" id="rtBack">もどる</button>';
    box.innerHTML = h;
    drawMap(fromId, routes[0]);
    box.querySelectorAll('.route').forEach((b) => b.onclick = () => {
      TABI.sfx.ok();
      const r = routes[+b.dataset.i];
      TABI.closeMap();
      TABI.ride(r, toId, mapCb);
    });
    box.querySelectorAll('.route').forEach((b) => b.onmouseenter = () => drawMap(fromId, routes[+b.dataset.i]));
    $('rtBack').onclick = () => { box.hidden = true; drawMap(fromId); };
  }
  function trainIcon(l) { return { shinkansen: '🚄', limited: '🚅', rapid: '🚆', local: '🚃', ferry: '⛴️', tram: '🚋' }[l.kind] || '🚃'; }
  TABI.trainIcon = trainIcon;

  // ================= しゃそう（のって いる ところ） =================
  const RIDE = { on: false };
  let rc, rx, rw, rh, raf = 0;
  TABI.ride = function (route, destId, cb) {
    RIDE.on = true; RIDE.route = route; RIDE.legIdx = 0; RIDE.dest = destId; RIDE.cb = cb;
    $('ride').hidden = false;
    rc = $('rideCv'); rx = rc.getContext('2d');
    resize();
    startLeg();
    cancelAnimationFrame(raf);
    let last = performance.now();
    const loop = (now) => {
      if (!RIDE.on) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      step(dt); draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  };
  TABI.rideActive = () => RIDE.on;
  function resize() {
    const d = Math.min(2, window.devicePixelRatio || 1);
    rw = rc.clientWidth; rh = rc.clientHeight;
    rc.width = rw * d; rc.height = rh * d; rx.setTransform(d, 0, 0, d, 0, 0);
  }
  window.addEventListener('resize', () => { if (RIDE.on) resize(); });

  function startLeg() {
    const g = RIDE.route.legs[RIDE.legIdx];
    const l = g.line;
    RIDE.leg = g; RIDE.phase = 'platform'; RIDE.t = 0; RIDE.trainX = 1.4; RIDE.doors = 0; RIDE.want = false;
    RIDE.pos = 0; RIDE.v = 0; RIDE.scroll = 0; RIDE.events = []; RIDE.caption = null; RIDE.passed = {};
    // えき と えき の じゅんばん
    const idx = l.stops.indexOf(g.from), idx2 = l.stops.indexOf(g.to), dir = idx2 > idx ? 1 : -1;
    const seq = [];
    for (let i = idx; i !== idx2; i += dir) {
      const seg = dir > 0 ? i : i - 1;
      seq.push({ from: l.stops[i], to: l.stops[i + dir], km: l.km[seg], mins: l.mins[seg], sc: (l.sc && l.sc[seg]) || [{ at: 0, tag: 'town' }], pass: (l.pass && l.pass[seg]) || [], dir });
    }
    RIDE.seq = seq; RIDE.si = 0;
    RIDE.side = 'right';
    $('rideInfo').innerHTML = '<span class="rl" style="--c:' + l.color + '">' + trainIcon(l) + ' ' + TABI.ruby(l.name) + '</span> <span>' + TABI.ruby(TABI.stations[g.to].name) + ' ゆき</span>';
    $('rideBtn').hidden = false; $('rideBtn').textContent = l.kind === 'ferry' ? '⛴️ のる！' : '🚪 のる！';
    $('rideFast').hidden = true; $('rideSkip').hidden = true;
    TABI.say(TABI.stations[g.from].kana + ' えき。' + TABI.plain(l.name) + ' が きます。');
    if (!S.stamps[g.from]) { S.stamps[g.from] = Date.now(); TABI.store(); }
    caption('🚉 ' + TABI.ruby(TABI.stations[g.from].name) + ' えき の ホーム。' + (RIDE.legIdx ? 'のりかえ だよ！' : '') + ' ' + TABI.ruby(l.name) + ' が くるよ。', 4);
    RIDE.fast = 1;
  }
  $('rideBtn').onclick = () => {
    if (RIDE.phase === 'platform' && RIDE.doors < 1) { RIDE.want = true; TABI.sfx.tap(); return; }
    if (RIDE.phase === 'platform' && RIDE.doors >= 1) {
      RIDE.want = false;
      TABI.sfx.melody();
      RIDE.phase = 'board'; RIDE.t = 0;
      $('rideBtn').hidden = true;
    } else if (RIDE.phase === 'arrived') {
      nextLeg();
    }
  };
  $('rideFast').onclick = () => { RIDE.fast = RIDE.fast === 1 ? 4 : 1; $('rideFast').classList.toggle('on', RIDE.fast > 1); TABI.sfx.tap(); };
  $('rideSkip').onclick = () => { TABI.sfx.tap(); RIDE.pos = Math.max(RIDE.pos, 0.97); };
  $('rideEnd').onclick = () => { // ちず に もどる（とちゅう で おりる）
    TABI.sfx.tap();
    if (RIDE.phase === 'run' || RIDE.phase === 'board') return TABI.toast('はしって いる あいだ は おりられないよ。つぎ の えき まで まってね。');
    finish(RIDE.leg.from, true);
  };

  function nextLeg() {
    RIDE.legIdx++;
    if (RIDE.legIdx >= RIDE.route.legs.length) finish(RIDE.dest);
    else { TABI.sfx.chime(); startLeg(); }
  }
  function finish(sid, aborted) {
    RIDE.on = false; cancelAnimationFrame(raf);
    $('ride').hidden = true; TABI.hush();
    if (!aborted) { S.rides++; S.km += Math.round(RIDE.route.km); }
    S.station = sid; TABI.store();
    if (RIDE.cb) RIDE.cb(sid);
  }
  function caption(html, secs) { RIDE.caption = { html, t: secs || 5 }; $('rideCap').innerHTML = html; $('rideCap').classList.add('show'); }

  function step(dt) {
    RIDE.t += dt;
    const g = RIDE.leg, l = g.line;
    if (RIDE.caption) { RIDE.caption.t -= dt; if (RIDE.caption.t <= 0) { RIDE.caption = null; $('rideCap').classList.remove('show'); } }
    if (RIDE.phase === 'platform') {
      // でんしゃ が はいって くる
      RIDE.trainX = Math.max(0, RIDE.trainX - dt * Math.max(0.05, RIDE.trainX * 0.9));
      if (RIDE.trainX < 0.01) { RIDE.trainX = 0; RIDE.doors = Math.min(1, RIDE.doors + dt * 1.5); if (RIDE.doors >= 1 && RIDE.want) $('rideBtn').onclick(); }
      if (RIDE.trainX > 0.5 && Math.random() < dt * 3) clack(l, 0.6);
    } else if (RIDE.phase === 'board') {
      RIDE.doors = Math.max(0, RIDE.doors - dt * 1.2);
      if (RIDE.t > 2.2) {
        RIDE.phase = 'run'; RIDE.t = 0; RIDE.pos = 0;
        $('rideFast').hidden = false; $('rideSkip').hidden = false;
        segStart();
      }
    } else if (RIDE.phase === 'run') {
      const s = RIDE.seq[RIDE.si];
      const dur = TABI.clamp(s.mins * 0.32, 10, 34) / RIDE.fast;
      RIDE.pos += dt / dur;
      // はやさ（だいけい）
      const vmax = l.vmax, a = 0.12;
      RIDE.v = vmax * Math.min(1, RIDE.pos / a, (1 - RIDE.pos) / a);
      RIDE.scroll += RIDE.v * dt * (RIDE.fast > 1 ? 2.5 : 1) * 0.9;
      // けしき の きりかえ
      for (const e of s.sc) {
        if (e.at <= RIDE.pos && !RIDE.passed['sc' + e.at]) {
          RIDE.passed['sc' + e.at] = 1; RIDE.tag = e.tag; RIDE.tagT = 0;
          if (e.side) RIDE.side = e.side;
          if (e.say) { caption('💬 ' + TABI.ruby(e.say), 6); TABI.say(e.say); }
          if (e.tag === 'tunnel') tunnelWhoosh();
        }
      }
      RIDE.tagT = (RIDE.tagT || 0) + dt;
      // とおりすぎる えき
      s.pass.forEach((p, k) => {
        const at = (k + 1) / (s.pass.length + 1);
        if (RIDE.pos > at && !RIDE.passed[p]) { RIDE.passed[p] = 1; caption('💨 ' + TABI.ruby(TABI.stations[p].name) + ' を つうか！' + (TABI.stations[p].fact ? '<br><small>' + TABI.ruby(TABI.stations[p].fact) + '</small>' : ''), 5); }
      });
      if (RIDE.pos > 0.86 && !RIDE.passed.ann) {
        RIDE.passed.ann = 1;
        const nm = TABI.stations[s.to];
        TABI.sfx.chime();
        caption('📢 まもなく ' + TABI.ruby(nm.name) + ' です。' + (nm.fact && !TABI.stations[s.to].region ? '<br><small>' + TABI.ruby(nm.fact) + '</small>' : ''), 5);
        TABI.say('まもなく ' + nm.kana + ' です。');
      }
      // ガタンゴトン
      RIDE.clk = (RIDE.clk || 0) + dt * RIDE.v / 25;
      if (RIDE.clk > 1) { RIDE.clk = 0; if (l.kind !== 'ferry') clack(l, Math.min(1, RIDE.v / 120)); else TABI.noise(0, 0.5, 0.05, 300, 0.5); }
      if (RIDE.pos >= 1) {
        RIDE.si++;
        if (RIDE.si < RIDE.seq.length) {
          // とちゅう の えき に とまる
          RIDE.pos = 0; RIDE.passed = {}; segStart(true);
        } else {
          RIDE.phase = 'arrived'; RIDE.v = 0; RIDE.doors = 0;
          $('rideFast').hidden = true; $('rideSkip').hidden = true;
          const last = RIDE.legIdx >= RIDE.route.legs.length - 1;
          $('rideBtn').hidden = false; $('rideBtn').textContent = last ? '🚶 おりる！' : '🔁 のりかえ！';
          const nm = TABI.stations[g.to];
          caption('🛑 ' + TABI.ruby(nm.name) + ' に つきました！' + (last ? '' : ' ここで のりかえ。'), 6);
          TABI.say(nm.kana + ' に つきました。' + (last ? '' : 'のりかえ です。'));
          S.lineRide[l.id] = (S.lineRide[l.id] || 0) + 1; TABI.store();
        }
      }
    } else if (RIDE.phase === 'arrived') {
      RIDE.doors = Math.min(1, RIDE.doors + dt);
    }
  }
  function segStart(stopover) {
    const s = RIDE.seq[RIDE.si], l = RIDE.leg.line;
    RIDE.tag = s.sc[0].tag;
    if (stopover) { TABI.sfx.chime(); caption('🚉 ' + TABI.ruby(TABI.stations[s.from].name) + ' に とまって、また しゅっぱつ！', 4); if (!S.stamps[s.from]) { S.stamps[s.from] = Date.now(); TABI.store(); } }
    else {
      const msg = 'この ' + (l.kind === 'ferry' ? 'ふね' : 'でんしゃ') + ' は ' + TABI.plain(l.name) + '、' + TABI.stations[RIDE.leg.to].kana + ' ゆき です。つぎ は ' + TABI.stations[s.to].kana + ' です。';
      TABI.say(msg);
      caption('📢 ' + TABI.ruby(l.name) + '、' + TABI.ruby(TABI.stations[RIDE.leg.to].name) + ' ゆき。つぎ は ' + TABI.ruby(TABI.stations[s.to].name) + '。', 5);
      if (l.kind === 'ferry') TABI.sfx.horn(); else TABI.sfx.whistle();
    }
  }
  function clack(l, v) {
    const f = l.kind === 'shinkansen' ? 0.5 : 1;
    TABI.noise(0, 0.07, 0.12 * v * f, 180, 1.2); TABI.noise(0.11, 0.07, 0.1 * v * f, 160, 1.2);
  }
  function tunnelWhoosh() { TABI.noise(0, 1.2, 0.15, 300, 0.4); }

  // ---------- え を かく ----------
  function hsh(n) { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }
  function ridge(x, base, amp, f) { // とおく の やま の かたち
    return base - amp * (0.55 * Math.sin(x * f + 1.3) * 0.5 + 0.5 * Math.sin(x * f * 2.3 + 0.7) * 0.3 + Math.abs(Math.sin(x * f * 0.7)) * 0.6);
  }
  function skyCols() {
    const m = S.clock % 1440, h = m / 60;
    if (h < 5 || h > 19.5) return ['#0b1330', '#1d2a55', true];
    if (h < 6.5 || h > 17.5) return ['#3a4b8a', '#f3a26b', false];
    return ['#5aa7f0', '#cfe8ff', false];
  }
  function draw() {
    const W = rw, Hh = rh, c = rx, g = RIDE.leg, l = g.line;
    c.clearRect(0, 0, W, Hh);
    const [sTop, sBot, night] = skyCols();
    if (RIDE.phase === 'platform' || RIDE.phase === 'board' || RIDE.phase === 'arrived') return drawPlatform(c, W, Hh, l, night, sTop, sBot);
    const tag = RIDE.tag, sc = RIDE.scroll;
    const tunnel = tag === 'tunnel';
    // そと
    const gr = c.createLinearGradient(0, 0, 0, Hh * 0.6); gr.addColorStop(0, sTop); gr.addColorStop(1, sBot);
    c.fillStyle = gr; c.fillRect(0, 0, W, Hh);
    const hor = Hh * 0.58;
    if (!tunnel) {
      // くも
      c.fillStyle = night ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.8)';
      for (let k = 0; k < 5; k++) { const x = ((k * 330 - sc * 0.02) % (W + 300) + W + 300) % (W + 300) - 150; c.beginPath(); c.ellipse(x, Hh * 0.12 + k % 3 * 30, 70, 18, 0, 0, 7); c.ellipse(x + 40, Hh * 0.12 + k % 3 * 30 - 10, 45, 16, 0, 0, 7); c.fill(); }
      if (night) { c.fillStyle = '#fff8'; for (let k = 0; k < 40; k++) c.fillRect(hsh(k) * W, hsh(k + 9) * Hh * 0.4, 2, 2); }
      // ふじさん・かざん
      if (tag === 'fuji' || tag === 'volcano') {
        const fx = W * 0.65 - (RIDE.tagT || 0) * W * 0.025;
        const fh = tag === 'fuji' ? Hh * 0.42 : Hh * 0.3, fw = tag === 'fuji' ? W * 0.55 : W * 0.4;
        c.fillStyle = night ? '#1b2440' : tag === 'fuji' ? '#5d73a8' : '#6b6a72';
        c.beginPath(); c.moveTo(fx - fw / 2, hor); c.quadraticCurveTo(fx - fw * 0.12, hor - fh * 0.9, fx - fw * 0.06, hor - fh); c.lineTo(fx + fw * 0.06, hor - fh); c.quadraticCurveTo(fx + fw * 0.12, hor - fh * 0.9, fx + fw / 2, hor); c.fill();
        if (tag === 'fuji' && (TABI.season() !== 1)) { c.fillStyle = '#f4f7ff'; c.beginPath(); c.moveTo(fx - fw * 0.2, hor - fh * 0.62); c.quadraticCurveTo(fx - fw * 0.1, hor - fh * 0.92, fx - fw * 0.06, hor - fh); c.lineTo(fx + fw * 0.06, hor - fh); c.quadraticCurveTo(fx + fw * 0.1, hor - fh * 0.9, fx + fw * 0.2, hor - fh * 0.62); for (let k = 0; k < 6; k++) c.lineTo(fx + fw * 0.2 - k * fw * 0.08, hor - fh * (0.62 + (k % 2) * 0.06)); c.fill(); }
        if (tag === 'volcano') { c.fillStyle = 'rgba(120,115,110,0.7)'; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(fx + k * 18 + Math.sin(RIDE.tagT + k) * 6, hor - fh - 20 - k * 26, 22 + k * 8, 0, 7); c.fill(); } }
      }
      // とおく の やま
      const mt = tag === 'snowmt' || tag === 'mountain' || tag === 'hills';
      c.fillStyle = night ? '#141c34' : mt ? '#6f8bb5' : '#93aacb';
      c.beginPath(); c.moveTo(0, hor);
      for (let x = 0; x <= W; x += 8) c.lineTo(x, ridge(x + sc * 0.05, hor - (mt ? Hh * 0.12 : 0), mt ? Hh * 0.18 : Hh * 0.06, 0.008));
      c.lineTo(W, hor); c.fill();
      if (tag === 'snowmt') {
        c.fillStyle = '#eef3fb';
        for (let x = 0; x <= W; x += 8) { const y = ridge(x + sc * 0.05, hor - Hh * 0.12, Hh * 0.18, 0.008); if (y < hor - Hh * 0.22) c.fillRect(x, y, 8, 10); }
      }
      // なか の けしき
      const mid = hor;
      const gcol = TABI.season() === 3 && (tag === 'snowmt' || l.id === 'tohoku' || l.id === 'hakodateliner') ? '#e6ebf2' : ['#9ccf6d', '#6fae4a', '#c8b26a', '#b7b08c'][TABI.season()];
      if (tag === 'sea' || tag === 'ocean' || tag === 'lake') {
        c.fillStyle = night ? '#0d1f3a' : '#3d8fd1'; c.fillRect(0, mid - 4, W, Hh - mid);
        c.fillStyle = 'rgba(255,255,255,0.5)';
        for (let k = 0; k < 30; k++) { const x = ((hsh(k) * W * 2 - sc * (0.3 + hsh(k + 3) * 0.3)) % W + W) % W, y = mid + 6 + hsh(k + 7) * (Hh - mid) * 0.5; c.fillRect(x, y, 18, 2); }
        if (tag === 'ocean') { // ふね から みる しま
          c.fillStyle = night ? '#18263f' : '#4c7a52';
          c.beginPath(); c.ellipse(W * 0.7 - (RIDE.pos || 0) * W * 0.3, mid, W * 0.35, Hh * 0.12, 0, Math.PI, 0); c.fill();
        }
      } else {
        c.fillStyle = tag === 'field' || tag === 'tea' ? gcol : tag === 'city' ? '#a7a7a3' : gcol;
        c.fillRect(0, mid, W, Hh - mid);
        drawMid(c, W, Hh, mid, tag, sc, night);
      }
      if (tag === 'river' || tag === 'lake') {
        c.fillStyle = night ? '#0d1f3a' : '#4a9ad8';
        c.fillRect(0, Hh * 0.7, W, Hh * 0.3);
      }
      // ちかく（でんちゅう・へい）
      const nearY = Hh * 0.72;
      if (l.kind === 'shinkansen' && tag !== 'river' && tag !== 'lake' && tag !== 'sea') {
        c.fillStyle = '#c7c9cc'; c.fillRect(0, nearY + Hh * 0.04, W, Hh);
      }
      if (l.kind !== 'ferry') {
        c.fillStyle = '#3b3b3b';
        const gap = 260;
        for (let k = -1; k < W / gap + 2; k++) { const x = (k * gap - sc * 6) % (W + gap); const xx = ((x % (W + gap)) + W + gap) % (W + gap) - gap / 2; c.fillRect(xx, Hh * 0.25, 10, Hh); c.fillRect(xx - 30, Hh * 0.28, 70, 5); }
        c.strokeStyle = '#222'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, Hh * 0.29); c.lineTo(W, Hh * 0.29); c.stroke();
      } else {
        c.fillStyle = '#e8e8e8'; c.fillRect(0, Hh * 0.8, W, Hh * 0.2); c.fillStyle = '#c9cfd6'; for (let x = 0; x < W; x += 40) c.fillRect(x, Hh * 0.68, 4, Hh * 0.12); c.fillRect(0, Hh * 0.68, W, 5);
      }
      // はやい とき の ぶれ
      if (RIDE.v > 200) { c.fillStyle = 'rgba(255,255,255,0.08)'; for (let k = 0; k < 6; k++) c.fillRect(0, Hh * (0.62 + k * 0.05), W, 2); }
    } else {
      c.fillStyle = '#101010'; c.fillRect(0, 0, W, Hh);
      c.fillStyle = '#ffcf6a';
      const gap = 300;
      for (let k = -1; k < W / gap + 2; k++) { const x = (((k * gap - sc * 6) % (W + gap)) + W + gap) % (W + gap) - gap / 2; c.fillRect(x, Hh * 0.35, 40, 8); }
      c.fillStyle = '#2a2a2a'; for (let k = 0; k < W; k += 60) c.fillRect((k - sc * 6 % 60 + 60) % W, Hh * 0.6, 30, 3);
    }
    drawInterior(c, W, Hh, l, night);
  }
  function drawMid(c, W, Hh, mid, tag, sc, night) {
    const sp = 0.6;
    if (tag === 'city' || tag === 'town' || tag === 'street' || tag === 'hills') {
      const tall = tag === 'city' ? 1 : tag === 'town' ? 0.35 : 0.2;
      for (let k = 0; k < 40; k++) {
        const bw = 40 + hsh(k) * 60, bh = (30 + hsh(k + 1) * 140) * tall + 20;
        const x = ((k * 70 - sc * sp) % (40 * 70) + 40 * 70) % (40 * 70) - 80;
        if (x > W + 100) continue;
        const col = night ? '#1c2235' : ['#d9d4c9', '#c4c9cf', '#e8e2d2', '#b9b2a6', '#f0ede6'][k % 5];
        c.fillStyle = col; c.fillRect(x, mid - bh + 30, bw, bh);
        c.fillStyle = night ? '#ffd27a' : '#8aa0b8';
        for (let wy = mid - bh + 38; wy < mid + 20; wy += 14) for (let wx = x + 6; wx < x + bw - 8; wx += 12) if (!night || hsh(wx * wy) > 0.5) c.fillRect(wx, wy, 6, 6);
        if (tag !== 'city') { c.fillStyle = night ? '#111827' : ['#4a4d55', '#8a3a2a', '#3d5a7a'][k % 3]; c.beginPath(); c.moveTo(x - 6, mid - bh + 30); c.lineTo(x + bw / 2, mid - bh + 10); c.lineTo(x + bw + 6, mid - bh + 30); c.fill(); }
      }
    }
    if (tag === 'field' || tag === 'tea' || tag === 'hills' || tag === 'mountain' || tag === 'snowmt' || tag === 'fuji' || tag === 'volcano') {
      // き
      for (let k = 0; k < 30; k++) {
        const x = ((k * 120 + hsh(k) * 80 - sc * sp * 1.1) % (30 * 120) + 30 * 120) % (30 * 120) - 60;
        if (x > W + 60) continue;
        const s = 0.6 + hsh(k + 4);
        const snow = TABI.season() === 3 && tag === 'snowmt';
        c.fillStyle = night ? '#0e1a14' : snow ? '#dfe6ee' : ['#2f6b35', '#3f7f3a', '#28552e'][k % 3];
        if (tag === 'mountain' || tag === 'snowmt') { c.beginPath(); c.moveTo(x, mid + 10); c.lineTo(x + 18 * s, mid - 60 * s); c.lineTo(x + 36 * s, mid + 10); c.fill(); }
        else { c.beginPath(); c.arc(x, mid - 10 * s, 22 * s, 0, 7); c.fill(); }
      }
    }
    if (tag === 'tea') {
      c.fillStyle = night ? '#0e1a14' : '#2f6e2c';
      for (let r = 0; r < 6; r++) { const y = mid + 20 + r * 22; for (let x = -((sc * (0.8 + r * 0.15)) % 50); x < W; x += 50) { c.beginPath(); c.ellipse(x, y, 22, 9, 0, Math.PI, 0); c.fill(); } }
    }
    if (tag === 'field') {
      c.strokeStyle = 'rgba(0,0,0,0.12)'; c.lineWidth = 2;
      for (let r = 0; r < 8; r++) { const y = mid + 15 + r * r * 4; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    }
  }
  function drawInterior(c, W, Hh, l, night) {
    // かべ（まど の まわり）
    const wall = l.kind === 'shinkansen' ? '#e9e6df' : l.kind === 'ferry' ? '#f2efe8' : l.kind === 'tram' ? '#d8c9a8' : '#dcdfe2';
    c.fillStyle = wall;
    const m = Math.min(W, Hh) * 0.06, ww = (W - m * 3) / 2;
    c.beginPath(); c.rect(0, 0, W, Hh);
    const wy = Hh * 0.1, wh = Hh * 0.58;
    rr(c, m, wy, ww, wh, 26); rr(c, m * 2 + ww, wy, ww, wh, 26);
    c.fill('evenodd');
    c.strokeStyle = '#9aa0a6'; c.lineWidth = 6; c.beginPath(); rr(c, m, wy, ww, wh, 26); c.stroke(); c.beginPath(); rr(c, m * 2 + ww, wy, ww, wh, 26); c.stroke();
    // まど の したの テーブル
    c.fillStyle = '#8b6b4a'; c.fillRect(m * 0.6, wy + wh + 8, W - m * 1.2, 14);
    // いす
    const seat = l.kind === 'shinkansen' ? (l.train === 'e5' ? '#2f6a8a' : '#3a5c9c') : l.kind === 'limited' ? '#6a3f8a' : '#5d7a3e';
    c.fillStyle = seat;
    c.beginPath(); rr(c, W * 0.06, Hh * 0.82, W * 0.3, Hh * 0.3, 30); c.fill();
    c.beginPath(); rr(c, W * 0.64, Hh * 0.82, W * 0.3, Hh * 0.3, 30); c.fill();
    // えきべん
    const eb = S.rideBento;
    if (eb) { c.font = Math.round(Hh * 0.09) + 'px serif'; c.textAlign = 'center'; c.fillText(eb, W * 0.5, wy + wh + 6); }
    // はやさ
    c.fillStyle = 'rgba(0,0,0,0.55)'; c.beginPath(); rr(c, W - 170, 12, 156, 54, 14); c.fill();
    c.fillStyle = '#fff'; c.font = 'bold 26px sans-serif'; c.textAlign = 'right'; c.fillText(Math.round(RIDE.v) + ' km/h', W - 28, 48);
    // すすみぐあい
    const s = RIDE.seq[RIDE.si];
    if (s) {
      const x0 = 20, x1 = Math.min(W - 200, 520), y = 40;
      c.strokeStyle = '#fff'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
      c.strokeStyle = l.color; c.lineWidth = 8; c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + (x1 - x0) * RIDE.pos, y); c.stroke();
      c.font = '22px sans-serif'; c.textAlign = 'center'; c.fillText(TABI.trainIcon(l), x0 + (x1 - x0) * RIDE.pos, y - 10);
      c.fillStyle = '#fff'; c.strokeStyle = '#0008'; c.lineWidth = 4; c.font = 'bold 15px sans-serif';
      c.textAlign = 'left'; c.strokeText(TABI.stations[s.from].kana, x0, y + 26); c.fillText(TABI.stations[s.from].kana, x0, y + 26);
      c.textAlign = 'right'; c.strokeText(TABI.stations[s.to].kana, x1, y + 26); c.fillText(TABI.stations[s.to].kana, x1, y + 26);
    }
  }
  function rr(c, x, y, w, h, r) { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  // ---------- ホーム と でんしゃ（よこ から） ----------
  function drawPlatform(c, W, Hh, l, night, sTop, sBot) {
    const gr = c.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, sTop); gr.addColorStop(1, sBot);
    c.fillStyle = gr; c.fillRect(0, 0, W, Hh);
    const ferry = l.kind === 'ferry';
    const base = Hh * 0.66;
    if (ferry) {
      c.fillStyle = night ? '#0d1f3a' : '#3d8fd1'; c.fillRect(0, base - 10, W, Hh);
      c.fillStyle = '#9a958c'; c.fillRect(0, base + 30, W, Hh);
    } else {
      // せんろ
      c.fillStyle = '#6d6259'; c.fillRect(0, base + 8, W, 40);
      c.fillStyle = '#3b3532'; for (let x = 0; x < W; x += 26) c.fillRect(x, base + 20, 14, 26);
      c.fillStyle = '#9a9ea3'; c.fillRect(0, base + 14, W, 5); c.fillRect(0, base + 34, W, 5);
      // ホーム
      c.fillStyle = '#c9c2b4'; c.fillRect(0, base + 48, W, Hh); c.fillStyle = '#f2d33c'; c.fillRect(0, base + 56, W, 8);
      // やね
      c.fillStyle = '#5f6670'; c.fillRect(0, 0, W, Hh * 0.07);
      for (let x = 60; x < W; x += 260) { c.fillRect(x, 0, 10, base + 50); }
      // えきめい ひょう
      const st = TABI.stations[RIDE.phase === 'arrived' ? RIDE.leg.to : RIDE.leg.from];
      const sx = W * 0.5, sy = Hh * 0.12;
      c.fillStyle = '#fff'; c.beginPath(); rr(c, sx - 150, sy, 300, 70, 10); c.fill(); c.strokeStyle = l.color; c.lineWidth = 6; c.stroke();
      c.fillStyle = '#222'; c.textAlign = 'center'; c.font = 'bold 32px sans-serif'; c.fillText(st.kana, sx, sy + 44);
      c.font = '15px sans-serif'; c.fillText(TABI.kanji(st.name), sx, sy + 63);
    }
    // でんしゃ
    const tx = W * 0.05 + RIDE.trainX * W * 1.3;
    drawTrain(c, l, tx, base, Math.min(1.25, Hh / 520), RIDE.doors, night);
  }
  const LIV = {
    n700s: { body: '#f7f7f5', band: '#1f4fb4', band2: null, top: null, nose: 'long', win: '#22324a' },
    n700k: { body: '#f4f2ea', band: '#1d2a6b', band2: '#b8963a', nose: 'long', win: '#22324a' },
    e5: { body: '#f6f6f4', band: '#f19ab0', top: '#00905f', nose: 'long', win: '#22324a' },
    e353: { body: '#f5f5f5', band: '#6c3d91', band2: '#f1c232', nose: 'short', win: '#1f2a3a' },
    e235: { body: '#dfe3e6', band: '#1d4f9c', band2: '#f2e3b3', nose: 'flat', win: '#1f2a3a' },
    e233g: { body: '#dfe3e6', band: '#7cc242', band2: '#009a5a', nose: 'flat', win: '#1f2a3a' },
    e233c: { body: '#dfe3e6', band: '#f15a22', nose: 'flat', win: '#1f2a3a' },
    e231: { body: '#dfe3e6', band: '#f68b1f', band2: '#2c8c3c', nose: 'flat', win: '#1f2a3a' },
    j227: { body: '#e9eaeb', band: '#e60012', nose: 'flat', win: '#1f2a3a' },
    j733: { body: '#dfe3e6', band: '#8a4fb0', band2: '#7cc242', nose: 'flat', win: '#1f2a3a' },
    tram: { body: '#f2e9c9', band: '#3a8a3a', nose: 'tram', win: '#22324a' },
    ferry: { body: '#ffffff', band: '#d23b2c', nose: 'ship', win: '#22324a' },
    ferry2: { body: '#f6d34a', band: '#f39800', nose: 'ship', win: '#22324a' },
  };
  function drawTrain(c, l, x, base, s, doors, night) {
    const L = LIV[l.train] || LIV.e235;
    if (L.nose === 'ship') {
      const w = 520 * s, h = 120 * s, y = base - h + 30;
      c.fillStyle = L.body; c.beginPath(); c.moveTo(x, y + h * 0.4); c.lineTo(x + w, y + h * 0.4); c.lineTo(x + w - 40 * s, y + h); c.lineTo(x + 30 * s, y + h); c.closePath(); c.fill();
      c.fillStyle = L.band; c.fillRect(x + 20 * s, y + h * 0.78, w - 70 * s, 10 * s);
      c.fillStyle = '#f9f9f9'; c.fillRect(x + 60 * s, y, w * 0.6, h * 0.42);
      c.fillStyle = L.win; for (let k = 0; k < 8; k++) c.fillRect(x + 75 * s + k * 38 * s, y + 14 * s, 26 * s, 18 * s);
      c.fillStyle = L.band; c.fillRect(x + w * 0.45, y - 40 * s, 30 * s, 42 * s);
      return;
    }
    const cars = l.kind === 'tram' ? 1 : 3, cw = (l.kind === 'tram' ? 300 : 420) * s, ch = 108 * s, y = base - ch + 8;
    for (let k = 0; k < cars; k++) {
      const cx = x + k * (cw + 8 * s);
      if (cx > rw + 50) break;
      const first = k === 0;
      c.fillStyle = L.body;
      c.beginPath();
      if (first && L.nose === 'long') {
        c.moveTo(cx + cw, y); c.lineTo(cx + 160 * s, y); c.quadraticCurveTo(cx + 40 * s, y + 10 * s, cx, y + ch * 0.85); c.lineTo(cx, y + ch); c.lineTo(cx + cw, y + ch);
      } else if (first && L.nose === 'short') {
        c.moveTo(cx + cw, y); c.lineTo(cx + 60 * s, y); c.quadraticCurveTo(cx + 5 * s, y + 10 * s, cx, y + ch * 0.6); c.lineTo(cx, y + ch); c.lineTo(cx + cw, y + ch);
      } else { rr(c, cx, y, cw, ch, l.kind === 'tram' ? 20 * s : 10 * s); }
      c.closePath(); c.fill();
      if (L.top) { c.save(); c.clip(); c.fillStyle = L.top; c.fillRect(cx, y, cw, ch * 0.45); c.restore(); }
      c.fillStyle = L.band; c.fillRect(cx + (first && L.nose === 'long' ? 20 * s : 0), y + ch * 0.62, cw - (first && L.nose === 'long' ? 20 * s : 0), 9 * s);
      if (L.band2) { c.fillStyle = L.band2; c.fillRect(cx + (first ? 40 * s : 0), y + ch * 0.72, cw - (first ? 40 * s : 0), 6 * s); }
      // まど
      c.fillStyle = night ? '#ffe7a3' : L.win;
      const wx0 = first && L.nose === 'long' ? 180 * s : first && L.nose === 'short' ? 80 * s : 20 * s;
      if (l.kind === 'shinkansen' || l.kind === 'limited') for (let wx = cx + wx0; wx < cx + cw - 30 * s; wx += 34 * s) c.fillRect(wx, y + ch * 0.3, 24 * s, ch * 0.2);
      else for (let wx = cx + wx0; wx < cx + cw - 50 * s; wx += 90 * s) c.fillRect(wx + 30 * s, y + ch * 0.22, 46 * s, ch * 0.3);
      // ドア
      const dpos = l.kind === 'shinkansen' || l.kind === 'limited' ? [cw - 50 * s] : l.kind === 'tram' ? [40 * s, cw - 80 * s] : [40 * s, cw / 2 - 20 * s, cw - 90 * s];
      for (const dp of dpos) {
        const dw = 44 * s, open = doors * dw * 0.5;
        c.fillStyle = '#2a2a2a'; c.fillRect(cx + dp, y + ch * 0.18, dw, ch * 0.8);
        c.fillStyle = L.body; c.fillRect(cx + dp - open, y + ch * 0.18, dw / 2, ch * 0.8); c.fillRect(cx + dp + dw / 2 + open, y + ch * 0.18, dw / 2, ch * 0.8);
        c.fillStyle = night ? '#ffe7a3' : L.win; c.fillRect(cx + dp + 4 * s - open, y + ch * 0.24, dw / 2 - 8 * s, ch * 0.24); c.fillRect(cx + dp + dw / 2 + 4 * s + open, y + ch * 0.24, dw / 2 - 8 * s, ch * 0.24);
      }
      // しゃりん・パンタグラフ
      c.fillStyle = '#333';
      for (const wx of [40, 80, cw / s - 80, cw / s - 40]) { c.beginPath(); c.arc(cx + wx * s, y + ch + 2 * s, 11 * s, 0, 7); c.fill(); }
      if (k === 1 || l.kind === 'tram') { c.strokeStyle = '#444'; c.lineWidth = 3 * s; c.beginPath(); c.moveTo(cx + cw * 0.4, y); c.lineTo(cx + cw * 0.5, y - 28 * s); c.lineTo(cx + cw * 0.6, y); c.moveTo(cx + cw * 0.42, y - 28 * s); c.lineTo(cx + cw * 0.58, y - 28 * s); c.stroke(); }
      if (first) { c.fillStyle = '#ffe9a6'; c.beginPath(); c.arc(cx + (L.nose === 'long' ? 18 : 10) * s, y + ch * 0.8, 6 * s, 0, 7); c.fill(); }
    }
  }
})();

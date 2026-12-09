'use strict';
/* にっぽん たびあるき — てつどう（たび の しゅだん）
   えき は TABI.station()、せんろ は TABI.line() で ふやせる。
   せんろ の ほんとう の かたち と たかさ は lines-data.js（tools/nippon-tabiaruki/lines.py で つくる）。
   ・せかい の なか を でんしゃ が ほんもの の せんろ の うえ を はしる（3D）
   ・えき で のって、すきな えき で おりて、また あるく
   ・のりかえ あんない: いちばん はやい／しんかんせん を つかわない／ふつう だけ */
(function () {
  const $ = TABI.$, S = TABI.save;
  TABI.station = function (id, o) { o.id = id; TABI.stations[id] = o; };
  TABI.line = function (o) { TABI.lines.push(o); };

  // ================= えき =================
  const st = TABI.station;
  st('kamakura', { name: '{鎌倉|かまくら}', kana: 'かまくら', lat: 35.3190, lon: 139.5504, pref: 14, region: 'kamakura', stamp: '⛩️', ekiben: { name: 'しらす どん', icon: '🐟', text: 'かまくら の うみ で とれる ちいさな さかな「しらす」を ごはん に のせた。' } });
  st('ofuna', { name: '{大船|おおふな}', kana: 'おおふな', lat: 35.3540, lon: 139.5310, pref: 14, stamp: '🗿', ekiben: { name: 'アジの おすし', icon: '🍣', text: 'さがみわん の アジ を つかった むかし から ある えきべん。' } });
  st('yokohama', { name: '{横浜|よこはま}', kana: 'よこはま', lat: 35.4658, lon: 139.6223, pref: 14, region: 'yokohama', stamp: '⚓', ekiben: { name: 'シューマイ べんとう', icon: '🥟', text: 'よこはま は ちゅうかがい の まち。つめたく ても おいしい シューマイ が はいって いる。' } });
  st('shinyokohama', { name: '{新横浜|しんよこはま}', kana: 'しんよこはま', lat: 35.5075, lon: 139.6176, pref: 14, stamp: '🚄', ekiben: { name: 'ラーメン まん', icon: '🍜', text: 'しんよこはま には ラーメン の はくぶつかん が ある。' } });
  st('shinagawa', { name: '{品川|しながわ}', kana: 'しながわ', lat: 35.6285, lon: 139.7387, pref: 13, stamp: '🏙️', ekiben: { name: 'あさり めし', icon: '🐚', text: 'むかし の しながわ は うみ の そば で、あさり が たくさん とれた。' } });
  st('tokyo', { name: '{東京|とうきょう}', kana: 'とうきょう', lat: 35.6812, lon: 139.7671, pref: 13, region: 'tokyo', stamp: '🗼', fact: 'とうきょうえき の あかレンガ の えきしゃ は 1914ねん に できた。', ekiben: { name: 'ふかがわ めし', icon: '🍱', text: 'あさり を みそ で にて ごはん に かけた、えど の ひと の たべもの。' } });
  st('shinjuku', { name: '{新宿|しんじゅく}', kana: 'しんじゅく', lat: 35.6896, lon: 139.7006, pref: 13, stamp: '🏢', fact: 'しんじゅくえき は せかい で いちばん のりおり する ひと が おおい えき。', ekiben: { name: 'まくのうち べんとう', icon: '🍱', text: 'いろいろ な おかず が すこしずつ はいった おべんとう。' } });
  st('otsuki', { name: '{大月|おおつき}', kana: 'おおつき', lat: 35.6100, lon: 138.9400, pref: 19, stamp: '🌉', fact: 'おおつき には「さるはし」という めずらしい かたち の はし が ある。', ekiben: { name: 'とりめし', icon: '🍗', text: 'やまなし の とりにく を あまからく にた。' } });
  st('kawaguchiko', { name: '{河口湖|かわぐちこ}', kana: 'かわぐちこ', lat: 35.4983, lon: 138.7690, pref: 19, region: 'fuji', stamp: '🗻', ekiben: { name: 'ほうとう', icon: '🍲', text: 'ひらたい めん を かぼちゃ や やさい と みそ で にこむ、やまなし の あったか りょうり。' } });
  st('odawara', { name: '{小田原|おだわら}', kana: 'おだわら', lat: 35.2564, lon: 139.1551, pref: 14, region: 'odawara', stamp: '🏯', fact: 'おだわらじょう の まち。かまぼこ が ゆうめい。', ekiben: { name: 'かまぼこ べんとう', icon: '🍥', text: 'さかな を すりつぶして むした かまぼこ は おだわら の めいぶつ。' } });
  st('atami', { name: '{熱海|あたみ}', kana: 'あたみ', lat: 35.1037, lon: 139.0778, pref: 22, stamp: '♨️', fact: 'あたみ は おんせん の まち。うみ の すぐ そば に ゆ が わく。', ekiben: { name: 'ひもの べんとう', icon: '🐟', text: 'さかな を ひらいて ほした「ひもの」は あたみ の めいぶつ。' } });
  st('mishima', { name: '{三島|みしま}', kana: 'みしま', lat: 35.1264, lon: 138.9110, pref: 22, stamp: '💧', fact: 'ふじさん に ふった あめ が なんじゅうねん も かけて わきだす「わきみず」の まち。' });
  st('shinfuji', { name: '{新富士|しんふじ}', kana: 'しんふじ', lat: 35.1424, lon: 138.6634, pref: 22, stamp: '🗻' });
  st('shizuoka', { name: '{静岡|しずおか}', kana: 'しずおか', lat: 34.9719, lon: 138.3891, pref: 22, region: 'shizuoka', stamp: '🍵', fact: 'しずおかけん は おちゃ の はっぱ を にっぽん で いちばん たくさん つくる。', ekiben: { name: 'わさび づけ と たいめし', icon: '🍙', text: 'しずおか は わさび の ふるさと。きれい な みず で そだつ。' } });
  st('hamamatsu', { name: '{浜松|はままつ}', kana: 'はままつ', lat: 34.7036, lon: 137.7350, pref: 22, stamp: '🎹', fact: 'はままつ は ピアノ や バイク を つくる まち。うなぎ も ゆうめい。', ekiben: { name: 'うなぎ べんとう', icon: '🐍', text: 'はまなこ の ちかく で そだてた うなぎ。' } });
  st('nagoya', { name: '{名古屋|なごや}', kana: 'なごや', lat: 35.1709, lon: 136.8815, pref: 23, region: 'nagoya', stamp: '🏯', fact: 'なごやじょう の やね には きんいろ の「しゃちほこ」が のって いる。', ekiben: { name: 'みそかつ べんとう', icon: '🍖', text: 'あかみそ の たれ を かけた とんかつ。なごや の あじ。' } });
  st('maibara', { name: '{米原|まいばら}', kana: 'まいばら', lat: 35.3143, lon: 136.2905, pref: 25, stamp: '🌊', fact: 'ちかく に にっぽん で いちばん おおきい みずうみ「びわこ」が ある。' });
  st('kyoto', { name: '{京都|きょうと}', kana: 'きょうと', lat: 34.9858, lon: 135.7588, pref: 26, region: 'kyoto', stamp: '🏯', ekiben: { name: 'さば ずし', icon: '🐟', text: 'うみ から とおい きょうと では、しお を した さば を はこんで おすし に した。' } });
  st('nara', { name: '{奈良|なら}', kana: 'なら', lat: 34.6811, lon: 135.8196, pref: 29, region: 'nara', stamp: '🦌', ekiben: { name: 'かきのは ずし', icon: '🍃', text: 'さば や さけ の おすし を かき の はっぱ で つつんだ。はっぱ の おかげ で くさりにくい。' } });
  st('osaka', { name: '{大阪|おおさか}', kana: 'おおさか', lat: 34.7025, lon: 135.4959, pref: 27, region: 'osaka', stamp: '🏯', ekiben: { name: 'くしかつ', icon: '🍢', text: 'にく や やさい を くし に さして あげた。ソース の 2どづけ は きんし！' } });
  st('iseshi', { name: '{伊勢市|いせし}', kana: 'いせし', lat: 34.4920, lon: 136.7090, pref: 24, region: 'ise', stamp: '⛩️', ekiben: { name: 'てこねずし', icon: '🍣', text: 'カツオ を しょうゆ に つけて すしめし と まぜた、いせ の りょうし の りょうり。' } });
  st('shinosaka', { name: '{新大阪|しんおおさか}', kana: 'しんおおさか', lat: 34.7334, lon: 135.5002, pref: 27, stamp: '🐙', fact: 'おおさか は「てんか の だいどころ」と よばれた たべもの の まち。', ekiben: { name: 'たこやき', icon: '🐙', text: 'まるい かた で やく、たこ の はいった おおさか の あじ。' } });
  st('shinkobe', { name: '{新神戸|しんこうべ}', kana: 'しんこうべ', lat: 34.7066, lon: 135.1951, pref: 28, stamp: '⛵', fact: 'しんこうべえき は やま の トンネル と トンネル の あいだ に ある。' });
  st('himeji', { name: '{姫路|ひめじ}', kana: 'ひめじ', lat: 34.8266, lon: 134.6907, pref: 28, region: 'himeji', stamp: '🏯', ekiben: { name: 'あなご めし', icon: '🍱', text: 'せとないかい で とれる あなご を ごはん に のせた。ひめじ の えきべん は にっぽん で はじめて の まくのうち べんとう とも いわれる。' } });
  st('okayama', { name: '{岡山|おかやま}', kana: 'おかやま', lat: 34.6664, lon: 133.9180, pref: 33, region: 'okayama', stamp: '🍑', fact: 'おかやま は ももたろう の おはなし の ふるさと と いわれる。', ekiben: { name: 'ももたろう の まつり ずし', icon: '🍑', text: 'さかな や やさい を いろどり よく のせた ちらし ずし。' } });
  st('hiroshima', { name: '{広島|ひろしま}', kana: 'ひろしま', lat: 34.3976, lon: 132.4753, pref: 34, region: 'hiroshima', stamp: '🕊️', fact: 'ひろしま には へいわ を ねがう「げんばくドーム」が ある。', ekiben: { name: 'おこのみやき', icon: '🥞', text: 'ひろしま の おこのみやき は キャベツ と そば を かさねて やく。' } });
  st('miyajimaguchi', { name: '{宮島口|みやじまぐち}', kana: 'みやじまぐち', lat: 34.3110, lon: 132.3030, pref: 34, stamp: '⛴️', ekiben: { name: 'あなご めし', icon: '🍱', text: 'みやじま の まわり の うみ で とれる あなご を あまからく やいた。' } });
  st('miyajima', { name: '{宮島|みやじま}', kana: 'みやじま', lat: 34.2995, lon: 132.3225, pref: 34, region: 'miyajima', stamp: '⛩️', ekiben: { name: 'もみじ まんじゅう', icon: '🍁', text: 'もみじ の はっぱ の かたち の おまんじゅう。みやじま の おみやげ。' } });
  st('kokura', { name: '{小倉|こくら}', kana: 'こくら', lat: 33.8868, lon: 130.8820, pref: 40, stamp: '🚝', fact: 'こくらえき には ビル の なか に モノレール が はいって いく。' });
  st('hakata', { name: '{博多|はかた}', kana: 'はかた', lat: 33.5897, lon: 130.4207, pref: 40, region: 'fukuoka', stamp: '🏮', fact: 'はかた は むかし から ちゅうごく や ちょうせん と ふね で こうりゅう した みなと まち。', ekiben: { name: 'かしわ めし', icon: '🍗', text: 'きゅうしゅう で は とりにく の こと を「かしわ」と いう。' } });
  st('takeoonsen', { name: '{武雄温泉|たけおおんせん}', kana: 'たけおおんせん', lat: 33.1950, lon: 130.0200, pref: 41, stamp: '♨️', fact: 'ここ で とっきゅう から にしきゅうしゅう しんかんせん「かもめ」に のりかえる。' });
  st('nagasaki', { name: '{長崎|ながさき}', kana: 'ながさき', lat: 32.7520, lon: 129.8700, pref: 42, region: 'nagasaki', stamp: '⛪', ekiben: { name: 'かくに まんじゅう', icon: '🥟', text: 'ぶたにく を あまからく にこんだ「かくに」を ふかふか の きじ で はさんだ。' } });
  st('kumamoto', { name: '{熊本|くまもと}', kana: 'くまもと', lat: 32.7898, lon: 130.6886, pref: 43, region: 'kumamoto', stamp: '🏯', fact: 'くまもとじょう の いしがき は「むしゃがえし」と いって、うえ ほど そりかえって のぼれない。', ekiben: { name: 'からし れんこん', icon: '🥢', text: 'れんこん の あな に からし みそ を つめて あげた。' } });
  st('kagoshimachuo', { name: '{鹿児島中央|かごしまちゅうおう}', kana: 'かごしまちゅうおう', lat: 31.5838, lon: 130.5413, pref: 46, stamp: '🌋', ekiben: { name: 'くろぶた べんとう', icon: '🐷', text: 'かごしま の くろい ぶた「くろぶた」は やわらかくて あまい。' } });
  st('suizokukanguchi', { name: '{水族館口|すいぞくかんぐち}', kana: 'すいぞくかんぐち', lat: 31.5932, lon: 130.5606, pref: 46, stamp: '🐬', fact: 'ろめんでんしゃ の ていりゅうじょ。すぐ そば から さくらじま へ いく フェリー が でる。' });
  st('sakurajima', { name: '{桜島|さくらじま}', kana: 'さくらじま', lat: 31.5915, lon: 130.5995, pref: 46, region: 'sakurajima', stamp: '🌋', ekiben: { name: 'さくらじま こみかん', icon: '🍊', text: 'さくらじま で そだつ せかい で いちばん ちいさい みかん。あまい！' } });
  st('omiya', { name: '{大宮|おおみや}', kana: 'おおみや', lat: 35.9063, lon: 139.6239, pref: 11, stamp: '🚂', fact: 'おおみや には てつどう はくぶつかん が ある。' });
  st('nagano', { name: '{長野|ながの}', kana: 'ながの', lat: 36.6430, lon: 138.1890, pref: 20, region: 'nagano', stamp: '🍎', ekiben: { name: 'おやき', icon: '🥟', text: 'こむぎこ の かわ で のざわな や あんこ を つつんで やいた、しなの の おやつ。' } });
  st('kanazawa', { name: '{金沢|かなざわ}', kana: 'かなざわ', lat: 36.5781, lon: 136.6478, pref: 17, region: 'kanazawa', stamp: '✨', ekiben: { name: 'かぶらずし', icon: '🐟', text: 'かぶ に ぶり を はさんで こうじ で つけた、かなざわ の ふゆ の ごちそう。' } });
  st('utsunomiya', { name: '{宇都宮|うつのみや}', kana: 'うつのみや', lat: 36.5586, lon: 139.8984, pref: 9, stamp: '🥟', fact: 'うつのみや は ぎょうざ の まち。にっこう へ いく でんしゃ の のりかえ えき。', ekiben: { name: 'ぎょうざ', icon: '🥟', text: 'うつのみや の ひと は ぎょうざ を たくさん たべる。やき も すい も ある。' } });
  st('nikko', { name: '{日光|にっこう}', kana: 'にっこう', lat: 36.7480, lon: 139.6213, pref: 9, region: 'nikko', stamp: '🐒', ekiben: { name: 'ゆば べんとう', icon: '🍱', text: 'とうふ を つくる とき に できる まく「ゆば」。にっこう の おてら で しょうじんりょうり に つかわれて きた。' } });
  st('takamatsu', { name: '{高松|たかまつ}', kana: 'たかまつ', lat: 34.3506, lon: 134.0466, pref: 37, region: 'takamatsu', stamp: '🍜', fact: 'かがわけん は にっぽん で いちばん ちいさい けん。うどん けん とも よばれる。', ekiben: { name: 'あなご めし', icon: '🍱', text: 'せとないかい で とれた あなご を あまからく にて ごはん に のせた べんとう。' } });
  st('matsuyama', { name: '{松山|まつやま}', kana: 'まつやま', lat: 33.8436, lon: 132.7553, pref: 38, region: 'matsuyama', stamp: '♨️', fact: 'えひめけん は ミカン の しゅるい が とても おおい。', ekiben: { name: 'じゃこてん べんとう', icon: '🐟', text: 'ちいさな さかな を ほね ごと すりつぶして あげた「じゃこてん」いり。' } });
  st('kochi', { name: '{高知|こうち}', kana: 'こうち', lat: 33.5672, lon: 133.5435, pref: 39, region: 'kochi', stamp: '🐋', fact: 'こうちけん は カツオ を たべる りょう が にっぽん いち。', ekiben: { name: 'かつお の たたき べんとう', icon: '🐟', text: 'カツオ の そと がわ だけ を わら の ひ で いっき に やいた、こうち の めいぶつ。' } });
  st('yonago', { name: '{米子|よなご}', kana: 'よなご', lat: 35.4243, lon: 133.3375, pref: 31, stamp: '🦀', fact: 'とっとりけん は にっぽん で いちばん ひと が すくない けん。', ekiben: { name: 'かに めし', icon: '🦀', text: 'ベニズワイガニ の み を たっぷり のせた べんとう。' } });
  st('izumoshi', { name: '{出雲市|いずもし}', kana: 'いずもし', lat: 35.3605, lon: 132.7553, pref: 32, stamp: '⛩️', ekiben: { name: 'いずも そば べんとう', icon: '🍜', text: 'そば の み を かわ ごと ひく ので いろ が こい。まるい うつわ を かさねた「わりご そば」が ゆうめい。' } });
  st('izumotaishamae', { name: '{出雲大社前|いずもたいしゃまえ}', kana: 'いずもたいしゃまえ', lat: 35.3936, lon: 132.6873, pref: 32, region: 'izumo', stamp: '⛩️' });
  st('nahakuko', { name: '{那覇空港|なはくうこう}', kana: 'なはくうこう', lat: 26.2066, lon: 127.6520, pref: 47, stamp: '✈️', fact: 'ゆいレール は おきなわ で ただ ひとつ の てつどう。ひこうき で きて のりかえる。' });
  st('shuri', { name: '{首里|しゅり}', kana: 'しゅり', lat: 26.2192, lon: 127.7193, pref: 47, region: 'naha', stamp: '🏯', ekiben: { name: 'じゅーしー おにぎり', icon: '🍙', text: 'ぶたにく や ひじき を いれて たいた おきなわ の まぜごはん。' } });
  st('matsushimakaigan', { name: '{松島海岸|まつしまかいがん}', kana: 'まつしまかいがん', lat: 38.3726, lon: 141.0574, pref: 4, region: 'matsushima', stamp: '🏝️', ekiben: { name: 'かき めし', icon: '🦪', text: 'まつしまわん で そだった カキ を たきこんだ ごはん。' } });
  st('sendai', { name: '{仙台|せんだい}', kana: 'せんだい', lat: 38.2601, lon: 140.8822, pref: 4, region: 'sendai', stamp: '🌙', fact: 'せんだい は だてまさむね が つくった「もり の みやこ」。', ekiben: { name: 'ぎゅうたん べんとう', icon: '🐮', text: 'うし の した を あつく きって やいた、せんだい の めいぶつ。' } });
  st('morioka', { name: '{盛岡|もりおか}', kana: 'もりおか', lat: 39.7016, lon: 141.1365, pref: 3, region: 'morioka', stamp: '🍜', fact: 'もりおか で は つぎつぎ おかわり する「わんこそば」が ゆうめい。', ekiben: { name: 'わんこ そば', icon: '🥢', text: 'ちいさな おわん に はいった そば を どんどん おかわり する。' } });
  st('shinaomori', { name: '{新青森|しんあおもり}', kana: 'しんあおもり', lat: 40.8275, lon: 140.6936, pref: 2, region: 'aomori', stamp: '🍎', fact: 'あおもりけん は りんご を にっぽん で いちばん たくさん つくる。', ekiben: { name: 'ほたて べんとう', icon: '🐚', text: 'むつわん で そだてた ほたて がい。' } });
  st('shinhakodatehokuto', { name: '{新函館北斗|しんはこだてほくと}', kana: 'しんはこだてほくと', lat: 41.9046, lon: 140.6487, pref: 1, stamp: '🐻', fact: 'ほっかいどう しんかんせん の しゅうてん（いま）。いつか さっぽろ まで のびる。' });
  st('goryokaku', { name: '{五稜郭|ごりょうかく}', kana: 'ごりょうかく', lat: 41.8040, lon: 140.7340, pref: 1, stamp: '⭐' });
  st('hakodate', { name: '{函館|はこだて}', kana: 'はこだて', lat: 41.7737, lon: 140.7264, pref: 1, region: 'hakodate', stamp: '🦑', ekiben: { name: 'いか めし', icon: '🦑', text: 'いか の なか に おこめ を つめて にた。はこだて の ちかく の えき で うまれた えきべん。' } });
  st('toya', { name: '{洞爺|とうや}', kana: 'とうや', lat: 42.5536, lon: 140.7593, pref: 1, stamp: '🌋', fact: 'ちかく に まるい みずうみ「とうやこ」と、いま も けむり を だす「うすざん」が ある。' });
  st('sapporo', { name: '{札幌|さっぽろ}', kana: 'さっぽろ', lat: 43.0687, lon: 141.3508, pref: 1, region: 'sapporo', stamp: '⏰', ekiben: { name: 'かにめし', icon: '🦀', text: 'ほっかいどう の うみ で とれた カニ を ほぐして ごはん に のせた。' } });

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
    stops: ['shinosaka', 'shinkobe', 'himeji', 'okayama', 'hiroshima', 'kokura', 'hakata'], mins: [13, 15, 19, 36, 45, 16], km: [37, 55, 89, 161, 192, 67],
    sc: [[{ at: 0, tag: 'city' }, { at: 0.6, tag: 'tunnel' }], [{ at: 0, tag: 'tunnel', say: 'さんよう しんかんせん は トンネル が とても おおい。' }, { at: 0.5, tag: 'sea', side: 'left', say: 'ひだり に あかしかいきょう おおはし が みえる かな？' }, { at: 0.9, tag: 'castle', say: 'みぎ に しろい おしろ！ ひめじじょう だよ。' }],
      [{ at: 0, tag: 'hills' }, { at: 0.3, tag: 'tunnel' }, { at: 0.55, tag: 'field' }],
      [{ at: 0, tag: 'hills' }, { at: 0.3, tag: 'tunnel' }, { at: 0.45, tag: 'field' }, { at: 0.7, tag: 'tunnel' }, { at: 0.85, tag: 'city' }],
      [{ at: 0, tag: 'hills' }, { at: 0.4, tag: 'tunnel' }, { at: 0.75, tag: 'tunnel', say: 'しんかんもん トンネル！ うみ の した を くぐって きゅうしゅう へ わたる。' }, { at: 0.95, tag: 'city' }],
      [{ at: 0, tag: 'tunnel' }, { at: 0.5, tag: 'town' }, { at: 0.8, tag: 'city' }]] });
  ln({ id: 'narasen', name: '{奈良線|ならせん} かいそく', train: 'j221', kind: 'rapid', color: '#8b5a2b', vmax: 95, label: 'かいそく',
    stops: ['kyoto', 'nara'], mins: [45], km: [41],
    sc: [[{ at: 0, tag: 'city' }, { at: 0.15, tag: 'town', say: 'ふしみいなり の そば を とおるよ。' }, { at: 0.35, tag: 'tea', say: 'うじ は おちゃ の ふるさと。びょうどういん の 10えんだま の たてもの も ある。' }, { at: 0.6, tag: 'field' }, { at: 0.85, tag: 'town', say: 'なら に ちかづいて きた。むかし の みやこ だよ。' }]] });
  ln({ id: 'kyotosen', name: 'JR{京都線|きょうとせん}', train: 'j221', kind: 'local', color: '#0072bc', vmax: 120, label: 'ふつう',
    stops: ['shinosaka', 'osaka'], mins: [4], km: [3.8], sc: [[{ at: 0, tag: 'river', say: 'よどがわ を わたると おおさか えき！' }, { at: 0.5, tag: 'city' }]] });
  ln({ id: 'mie', name: 'かいそく みえ', train: 'kiha75', kind: 'rapid', diesel: true, color: '#e86a10', vmax: 120, label: 'かいそく',
    stops: ['nagoya', 'iseshi'], mins: [85], km: [108],
    sc: [[{ at: 0, tag: 'city' }, { at: 0.12, tag: 'river', say: 'きそがわ・ながらがわ・いびがわ。3ぼん の おおきな かわ を つぎつぎ わたるよ。' }, { at: 0.3, tag: 'town', say: 'よっかいち は こうじょう の まち。' }, { at: 0.55, tag: 'sea', side: 'left', say: 'ひだり に いせわん。' }, { at: 0.75, tag: 'field' }, { at: 0.95, tag: 'town', say: 'いせ に ついた！ おいせまいり に いこう。' }]] });
  ln({ id: 'hokuriku', name: '{北陸新幹線|ほくりくしんかんせん} かがやき', train: 'e7', kind: 'shinkansen', color: '#1e3c8c', vmax: 260, label: 'しんかんせん',
    stops: ['tokyo', 'omiya', 'nagano', 'kanazawa'], mins: [24, 58, 66], km: [30, 192, 228],
    sc: [[{ at: 0, tag: 'city' }], [{ at: 0, tag: 'town' }, { at: 0.3, tag: 'field' }, { at: 0.55, tag: 'mountain', say: 'うすいとうげ を トンネル で こえる。むかし は でんしゃ が のぼれない ほど の きゅう な さか だった。' }, { at: 0.65, tag: 'tunnel' }, { at: 0.75, tag: 'snowmt', say: 'かるいざわ。あさまやま が みえるよ。' }],
      [{ at: 0, tag: 'snowmt', say: 'ゆき の やま の あいだ を はしる。' }, { at: 0.2, tag: 'tunnel' }, { at: 0.45, tag: 'sea', side: 'right', say: 'みぎ に にほんかい！' }, { at: 0.65, tag: 'snowmt', say: 'ひだり に たてやま れんぽう。3000メートル の やま が ならぶ。' }, { at: 0.85, tag: 'field' }, { at: 0.95, tag: 'city' }]] });
  ln({ id: 'hokuto', name: 'とっきゅう {北斗|ほくと}', train: 'h261', kind: 'limited', diesel: true, color: '#3a6fb0', vmax: 120, label: 'とっきゅう',
    stops: ['hakodate', 'shinhakodatehokuto', 'toya', 'sapporo'], mins: [16, 100, 110], km: [18, 135, 165],
    sc: [[{ at: 0, tag: 'town' }, { at: 0.6, tag: 'field' }], [{ at: 0, tag: 'lake', say: 'おおぬま。こまがたけ の ふんか で できた みずうみ。' }, { at: 0.3, tag: 'sea', side: 'right', say: 'みぎ に うちうらわん。' }, { at: 0.7, tag: 'field' }, { at: 0.9, tag: 'volcano', say: 'うすざん と しょうわしんざん。はたけ が もりあがって できた やま だよ。' }],
      [{ at: 0, tag: 'sea', side: 'right' }, { at: 0.3, tag: 'town', say: 'むろらん は てつ を つくる まち。' }, { at: 0.55, tag: 'field', say: 'ひろい ぼくじょう。ほっかいどう は ぎゅうにゅう を にっぽん で いちばん つくる。' }, { at: 0.9, tag: 'city', say: 'さっぽろ に ついた！' }]] });
  ln({ id: 'kamome', name: 'とっきゅう リレーかもめ', train: 'k885', kind: 'limited', color: '#3a3a3a', vmax: 130, label: 'とっきゅう',
    stops: ['hakata', 'takeoonsen'], mins: [65], km: [84],
    sc: [[{ at: 0, tag: 'city' }, { at: 0.3, tag: 'field', say: 'さが の ひろい たんぼ。ふゆ は むぎ を そだてる。' }, { at: 0.8, tag: 'town' }]] });
  ln({ id: 'nishikyushu', name: '{西九州新幹線|にしきゅうしゅうしんかんせん} かもめ', train: 'n700w', kind: 'shinkansen', color: '#c8102e', vmax: 260, label: 'しんかんせん',
    stops: ['takeoonsen', 'nagasaki'], mins: [25], km: [66],
    sc: [[{ at: 0, tag: 'tunnel', say: 'にしきゅうしゅう しんかんせん は 2022ねん に できた あたらしい しんかんせん。' }, { at: 0.4, tag: 'sea', side: 'right', say: 'みぎ に おおむらわん。' }, { at: 0.7, tag: 'tunnel' }, { at: 0.9, tag: 'city', say: 'ながさき！ さか の おおい みなと まち。' }]] });
  ln({ id: 'utsunomiyasen', name: '{宇都宮線|うつのみやせん}', train: 'e231', kind: 'local', color: '#f68b1f', vmax: 120, label: 'ふつう',
    stops: ['omiya', 'utsunomiya'], mins: [75], km: [79],
    sc: [[{ at: 0, tag: 'town' }, { at: 0.3, tag: 'river', say: 'とねがわ を わたる。にっぽん で いちばん ひろい りゅういき の かわ。' }, { at: 0.5, tag: 'field', say: 'かんとう へいや の たんぼ と はたけ。' }, { at: 0.9, tag: 'city' }]] });
  ln({ id: 'nikkosen', name: '{日光線|にっこうせん}', train: 'e205n', kind: 'local', color: '#8a1c2b', vmax: 95, label: 'ふつう',
    stops: ['utsunomiya', 'nikko'], mins: [45], km: [40.5],
    sc: [[{ at: 0, tag: 'city' }, { at: 0.3, tag: 'field' }, { at: 0.6, tag: 'hills', say: 'だんだん のぼり ざか。にっこう は やく 540メートル の たかさ に ある。' }, { at: 0.85, tag: 'forest', say: 'すぎ の なみき が みえて きた！' }]] });
  ln({ id: 'senseki', name: '{仙石線|せんせきせん}', train: 'e205s', kind: 'local', color: '#0aa0d8', vmax: 100, label: 'ふつう',
    stops: ['sendai', 'matsushimakaigan'], mins: [40], km: [23],
    sc: [[{ at: 0, tag: 'city' }, { at: 0.4, tag: 'town', say: 'しおがま は すし や さかな の みなと まち。' }, { at: 0.8, tag: 'sea', side: 'right', say: 'みぎ に まつしまわん！ ちいさな しま が いっぱい。' }]] });
  ln({ id: 'marine', name: 'かいそく マリンライナー', train: 'j5000', kind: 'rapid', color: '#2e6fb8', vmax: 130, label: 'かいそく',
    stops: ['okayama', 'takamatsu'], mins: [55], km: [71.8],
    sc: [[{ at: 0, tag: 'city' }, { at: 0.25, tag: 'field' }, { at: 0.4, tag: 'tunnel' }, { at: 0.5, tag: 'sea', say: 'せとおおはし！ うみ の うえ を 10キロ ちかく わたる。うえ は くるま、した は でんしゃ が はしる 2かいだて の はし だよ。' }, { at: 0.7, tag: 'sea', side: 'right', say: 'しま が いっぱい。せとないかい には 700 いじょう の しま が ある。' }, { at: 0.85, tag: 'town', say: 'しこく に ついた！' }]] });
  ln({ id: 'ishizuchi', name: 'とっきゅう いしづち', train: 's8000', kind: 'limited', color: '#c8102e', vmax: 130, label: 'とっきゅう',
    stops: ['takamatsu', 'matsuyama'], mins: [150], km: [194.4],
    sc: [[{ at: 0, tag: 'city' }, { at: 0.2, tag: 'field', say: 'かがわ には あめ が すくない ので、みず を ためる「ためいけ」が たくさん ある。' }, { at: 0.4, tag: 'sea', side: 'right', say: 'みぎ に せとないかい。' }, { at: 0.6, tag: 'mountain', side: 'left', say: 'ひだり の おく に いしづちさん。にしにほん で いちばん たかい やま。' }, { at: 0.8, tag: 'sea', side: 'right' }, { at: 0.95, tag: 'city', say: 'まつやま に ついた！' }]] });
  ln({ id: 'nanpu', name: 'とっきゅう {南風|なんぷう}', train: 's2700', kind: 'limited', diesel: true, color: '#2f8a3a', vmax: 120, label: 'とっきゅう',
    stops: ['okayama', 'kochi'], mins: [150], km: [179.3],
    sc: [[{ at: 0, tag: 'city' }, { at: 0.15, tag: 'sea', say: 'せとおおはし を わたる よ。' }, { at: 0.3, tag: 'field' }, { at: 0.45, tag: 'mountain', say: 'しこく の やま の なか へ。' }, { at: 0.6, tag: 'river', side: 'left', say: 'おおぼけ・こぼけ。よしのがわ が いわ を けずった ふかい たに。' }, { at: 0.8, tag: 'tunnel' }, { at: 0.95, tag: 'city', say: 'こうち に ついた！' }]] });
  ln({ id: 'yakumo', name: 'とっきゅう やくも', train: 'j273', kind: 'limited', color: '#b5642f', vmax: 120, label: 'とっきゅう',
    stops: ['okayama', 'yonago', 'izumoshi'], mins: [125, 60], km: [159.1, 62.5],
    sc: [[{ at: 0, tag: 'city' }, { at: 0.15, tag: 'river', side: 'left', say: 'たかはしがわ に そって やま へ。' }, { at: 0.35, tag: 'mountain', say: 'ちゅうごく さんち を こえる。カーブ が おおい ので、からだ を かたむけて はしる でんしゃ だよ。' }, { at: 0.7, tag: 'snowmt', side: 'right', say: 'みぎ に だいせん。「ほうきふじ」とも よばれる。' }, { at: 0.85, tag: 'town', say: 'よなご に つくよ。' }],
      [{ at: 0, tag: 'town' }, { at: 0.2, tag: 'lake', side: 'right', say: 'なかうみ。' }, { at: 0.5, tag: 'lake', side: 'right', say: 'しんじこ。シジミ が たくさん とれる みずうみ。ゆうひ が きれい。' }, { at: 0.9, tag: 'town' }]] });
  ln({ id: 'ichibata', name: '{一畑電車|いちばたでんしゃ}', train: 'ichibata', kind: 'local', color: '#f0a020', vmax: 70, label: 'ふつう',
    cars: 2, stops: ['izumoshi', 'izumotaishamae'], mins: [25], km: [9.8],
    sc: [[{ at: 0, tag: 'town' }, { at: 0.3, tag: 'field', say: 'たんぼ の なか を ことこと はしる。' }, { at: 0.85, tag: 'town', say: 'いずもたいしゃ の まち に ついた。' }]] });
  ln({ id: 'yuirail', name: 'ゆいレール', train: 'yui', kind: 'local', color: '#1b8fd8', vmax: 65, label: 'モノレール',
    cars: 2, stops: ['nahakuko', 'shuri'], mins: [27], km: [12.9],
    sc: [[{ at: 0, tag: 'sea', side: 'left', say: 'ゆいレール は 1ぽん の レール に またがって はしる モノレール。' }, { at: 0.3, tag: 'city', say: 'なは の まち の うえ を とおる。' }, { at: 0.8, tag: 'hills', say: 'しゅり の おか を のぼって いく。' }]] });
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


  // ================= ちず（えき から いきさき を えらぶ） =================
  let mapCb = null;
  TABI.openMap = function (fromId, cb) {
    mapCb = cb;
    const box = $('mapPanel');
    box.hidden = false;
    const from = TABI.stations[fromId];
    $('mapFrom').innerHTML = 'いま: ' + TABI.ruby(from.name) + ' えき';
    drawMap(fromId);
    const list = $('mapList'); list.innerHTML = '';
    const add = (sid, big) => {
      const s = TABI.stations[sid];
      const reg = s.region ? TABI.regions[s.region] : null;
      const b = document.createElement('button');
      b.className = 'dest' + (big ? ' big' : '') + (sid === fromId ? ' here' : '');
      b.innerHTML = '<span class="de">' + (reg ? reg.emoji : s.stamp) + '</span><span class="dn">' + TABI.ruby(reg ? reg.title : s.name) +
        '<small>' + (reg ? TABI.ruby(s.name) + ' えき ・ ' : '') + (S.stamps[sid] ? '✅ いった' : 'まだ') + '</small></span>';
      b.disabled = sid === fromId;
      b.onclick = () => { TABI.sfx.tap(); routeChoice(fromId, sid); };
      list.appendChild(b);
    };
    const h = document.createElement('div'); h.className = 'mh'; h.textContent = '🧭 めいしょ の ちかく の えき'; list.appendChild(h);
    TABI.regionOrder.forEach((rid) => add(TABI.regions[rid].station, true));
    const h2 = document.createElement('div'); h2.className = 'mh'; h2.textContent = '🚉 ほか の えき（おりて あるいて みよう）'; list.appendChild(h2);
    Object.keys(TABI.stations).forEach((sid) => { if (!TABI.stations[sid].region) add(sid, false); });
  };
  TABI.closeMap = function () { $('mapPanel').hidden = true; $('routePanel').hidden = true; };
  // にっぽん の ちず（SVG）。trail: あるいた あと
  TABI.japanSvg = function (opt) {
    opt = opt || {};
    const P = (la, lo) => project(lo, la);
    let h = '';
    const vp = S.prefs || {};
    for (const p of PREFECTURES) h += '<path d="' + p.path + '" fill="' + (vp[p.code] ? '#ffe39a' : '#e9f1dc') + '" stroke="#b9c6a8" stroke-width="0.8"/>';
    for (const l of TABI.lines) {
      const on = opt.hl && opt.hl.legs.some((g) => g.line === l);
      let pts = [];
      if (l.segs) for (const sg of l.segs) for (let k = 0; k < sg.n; k += Math.max(1, sg.n >> 5)) pts.push(P(sg.lat[k], sg.lon[k]));
      else l.stops.forEach((sid) => pts.push(P(TABI.stations[sid].lat, TABI.stations[sid].lon)));
      if (l.segs) { const sg = l.segs[l.segs.length - 1]; pts.push(P(sg.lat[sg.n - 1], sg.lon[sg.n - 1])); }
      h += '<polyline points="' + pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') + '" fill="none" stroke="' + l.color + '" stroke-width="' + (on ? 8 : l.kind === 'shinkansen' ? 4 : 2.6) + '" stroke-linecap="round" stroke-linejoin="round" opacity="' + (opt.hl && !on ? 0.3 : 0.95) + '"' + (l.kind === 'ferry' ? ' stroke-dasharray="6 5"' : '') + '/>';
    }
    if (S.trail && S.trail.length > 1) {
      const pts = [];
      for (let k = 0; k < S.trail.length; k += 2) pts.push(P(S.trail[k] / 1e4, S.trail[k + 1] / 1e4));
      h += '<polyline points="' + pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ') + '" fill="none" stroke="#ff4d4d" stroke-width="3" stroke-dasharray="2 3" stroke-linecap="round"/>';
    }
    for (const sid in TABI.stations) {
      const s = TABI.stations[sid], [x, y] = P(s.lat, s.lon), reg = s.region;
      h += '<circle cx="' + x + '" cy="' + y + '" r="' + (reg ? 8 : 4.5) + '" fill="' + (S.stamps[sid] ? '#ffcf3a' : '#fff') + '" stroke="#333" stroke-width="2"/>';
      if (reg) h += '<text x="' + (x + 11) + '" y="' + (y + 6) + '" font-size="24" class="mtx">' + TABI.regions[reg].emoji + '</text>';
    }
    if (opt.me) {
      const [fx, fy] = P(opt.me[0], opt.me[1]);
      h += '<circle cx="' + fx + '" cy="' + fy + '" r="14" fill="none" stroke="#ff4d4d" stroke-width="4"><animate attributeName="r" values="10;22;10" dur="1.6s" repeatCount="indefinite"/></circle><text x="' + fx + '" y="' + (fy + 9) + '" font-size="24" text-anchor="middle">🧒</text>';
    }
    return h;
  };
  function drawMap(fromId, hl) {
    const svg = $('mapSvg'), f = TABI.stations[fromId];
    svg.setAttribute('viewBox', '480 380 760 820');
    svg.innerHTML = TABI.japanSvg({ hl, me: [f.lat, f.lon] });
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
      if (mapCb) mapCb(r, toId);
    });
    box.querySelectorAll('.route').forEach((b) => b.onmouseenter = () => drawMap(fromId, routes[+b.dataset.i]));
    $('rtBack').onclick = () => { box.hidden = true; drawMap(fromId); };
  }
  function trainIcon(l) { return { shinkansen: '🚄', limited: '🚅', rapid: '🚆', local: '🚃', ferry: '⛴️', tram: '🚋' }[l.kind] || '🚃'; }
  TABI.trainIcon = trainIcon;

  // ================= せんろ の データ =================
  const { MB, M4, rgb, shade } = ENG;
  const SEGS = [];
  const kAt = GEO.kAt;
  TABI.lineData = function (d) {
    for (const l of TABI.lines) {
      const raw = d[l.id]; if (!raw) continue;
      l.segs = raw.map((r, i) => decode(r, l, i));
      l.gS = [0];
      for (const sg of l.segs) { sg.g0 = l.gS[l.gS.length - 1]; l.gS.push(sg.g0 + sg.len); }
      l.glen = l.gS[l.gS.length - 1];
    }
    buildIndex();
    for (const l of TABI.lines) if (l.segs) buildPlatforms(l);
  };
  function decode(r, l, i) {
    const n = r.la.length, mx = new Float64Array(n), my = new Float64Array(n), h = new Float32Array(n), s = new Float64Array(n), lat = new Float32Array(n), lon = new Float32Array(n);
    let la = 0, lo = 0, hh = 0, x0 = 1e18, y0 = 1e18, x1 = -1e18, y1 = -1e18;
    for (let k = 0; k < n; k++) {
      la += r.la[k]; lo += r.lo[k]; hh += r.h[k];
      const [x, y] = GEO.merc(la / 1e5, lo / 1e5);
      mx[k] = x; my[k] = y; h[k] = hh / 10; lat[k] = la / 1e5; lon[k] = lo / 1e5;
      if (l.kind === 'tram') h[k] -= 0.55;
      if (k) s[k] = s[k - 1] + Math.hypot(x - mx[k - 1], y - my[k - 1]) * kAt(lat[k]);
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
    }
    const sg = { line: l, i, mx, my, h, f: r.f, s, n, len: s[n - 1], lat, lon, bb: [x0, y0, x1, y1], id: SEGS.length };
    SEGS.push(sg);
    return sg;
  }
  // seg の なか の きょり s → いち
  function at(sg, s) {
    const S2 = sg.s;
    let lo = 0, hi = sg.n - 1;
    if (s <= 0) lo = 0; else if (s >= sg.len) lo = sg.n - 2;
    else while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S2[m] <= s) lo = m; else hi = m; }
    const k = Math.max(0, Math.min(sg.n - 2, lo)), L = S2[k + 1] - S2[k] || 1;
    const u = (s - S2[k]) / L;
    const dx = sg.mx[k + 1] - sg.mx[k], dy = sg.my[k + 1] - sg.my[k], dl = Math.hypot(dx, dy) || 1;
    return { mx: sg.mx[k] + dx * u, my: sg.my[k] + dy * u, h: sg.h[k] + (sg.h[k + 1] - sg.h[k]) * Math.max(0, Math.min(1, u)), f: sg.f[u > 0.5 ? k + 1 : k], tx: dx / dl, tz: dy / dl, k };
  }
  // せん ぜんたい の きょり G → いち
  function atG(l, G) {
    let j = 0;
    while (j < l.segs.length - 1 && G > l.gS[j + 1]) j++;
    return at(l.segs[j], G - l.gS[j]);
  }
  TABI.lineAt = atG;
  // ---------- ちかく の せんろ を さがす（メルカトル の マス） ----------
  const GC = 1500, grid = new Map();
  function buildIndex() {
    grid.clear();
    for (const sg of SEGS) for (let k = 0; k < sg.n - 1; k++) {
      const ax = Math.floor(Math.min(sg.mx[k], sg.mx[k + 1]) / GC), bx = Math.floor(Math.max(sg.mx[k], sg.mx[k + 1]) / GC);
      const ay = Math.floor(Math.min(sg.my[k], sg.my[k + 1]) / GC), by = Math.floor(Math.max(sg.my[k], sg.my[k + 1]) / GC);
      for (let gy = ay; gy <= by; gy++) for (let gx = ax; gx <= bx; gx++) {
        const key = gx + ':' + gy; let a = grid.get(key); if (!a) grid.set(key, a = []);
        a.push(sg.id, k);
      }
    }
  }
  // r: メルカトル の たんい
  function nearest(mx, my, r) {
    let best = null;
    const ax = Math.floor((mx - r) / GC), bx = Math.floor((mx + r) / GC), ay = Math.floor((my - r) / GC), by = Math.floor((my + r) / GC);
    for (let gy = ay; gy <= by; gy++) for (let gx = ax; gx <= bx; gx++) {
      const a = grid.get(gx + ':' + gy); if (!a) continue;
      for (let q = 0; q < a.length; q += 2) {
        const sg = SEGS[a[q]], k = a[q + 1];
        const x0 = sg.mx[k], y0 = sg.my[k], ex = sg.mx[k + 1] - x0, ey = sg.my[k + 1] - y0, L2 = ex * ex + ey * ey || 1;
        const u = Math.max(0, Math.min(1, ((mx - x0) * ex + (my - y0) * ey) / L2));
        const d = Math.hypot(mx - x0 - ex * u, my - y0 - ey * u);
        if (d < r && (!best || d < best.d)) best = { sg, k, u, d };
      }
    }
    if (best) {
      const sg = best.sg, k = best.k;
      best.s = sg.s[k] + (sg.s[k + 1] - sg.s[k]) * best.u;
      best.h = sg.h[k] + (sg.h[k + 1] - sg.h[k]) * best.u;
      best.f = sg.f[best.u > 0.5 ? k + 1 : k];
    }
    return best;
  }
  TABI.nearestTrack = nearest;
  const halfW = (l) => (l.kind === 'shinkansen' ? 6.2 : l.kind === 'tram' ? 3.4 : 5.2);
  // せんろ の うえ か（き や スタート ばしょ を よける）
  TABI.onTrack = function (x, z, r) {
    if (!SEGS.length) return false;
    const [mx, my] = GEO.wToM(x, z), k = GEO.o.k;
    const n = nearest(mx, my, ((r || 0) + 8) / k);
    if (!n || n.f === 'T' || n.f === 'W') return false;
    return n.d * k < halfW(n.sg.line) + (r || 0);
  };
  // あるいて はいれない ところ（じめん の せんろ）
  TABI.trackBlock = function (x, z, y) {
    if (!SEGS.length) return false;
    const [mx, my] = GEO.wToM(x, z), k = GEO.o.k;
    const n = nearest(mx, my, 9 / k);
    if (!n || n.f === 'T' || n.f === 'W' || n.sg.line.kind === 'tram') return false;
    if (n.d * k > halfW(n.sg.line) - 0.6) return false;
    if (n.f === 'B' && n.h - y > 4.5) return false; // こうか の した
    if (y > n.h + 0.6) return false; // ホーム など の うえ
    if (WORLD.onRoad(x, z)) return false; // ふみきり
    return true;
  };
  // world.js: ちず の せんろ が じぶん の せんろ と かさなるか
  TABI.nearLine = function (t, pts) {
    if (!SEGS.length) return false;
    const a = t.a, n = pts.length / 2, step = Math.max(1, Math.floor(n / 6));
    let c = 0, m = 0;
    for (let q = 0; q < n; q += step) {
      m++;
      const mx = a.mx + pts[q * 2] / a.k, my = a.my + pts[q * 2 + 1] / a.k;
      if (nearest(mx, my, 16 / a.k)) c++;
    }
    return m > 0 && c / m >= 0.6;
  };
  // world.js: たてもの を おかない ところ
  TABI.lineClearLocal = function (a) {
    if (!SEGS.length) return null;
    const pl = PLAT.filter((p) => Math.abs(p.mx - a.mx - a.s / 2) < a.s && Math.abs(p.my - a.my - a.s / 2) < a.s);
    return (lx, lz) => {
      const mx = a.mx + lx / a.k, my = a.my + lz / a.k;
      const n = nearest(mx, my, 14 / a.k);
      if (n && n.f !== 'T' && n.f !== 'W' && n.d * a.k < halfW(n.sg.line) + 4) return true;
      for (const p of pl) {
        const dx = (mx - p.mx) * a.k, dz = (my - p.my) * a.k;
        const ll = dx * p.tx + dz * p.tz, lt = dx * p.tz - dz * p.tx;
        if (Math.abs(ll) < p.L / 2 + 12 && Math.abs(lt) < p.off + p.W + 6) return true;
      }
      return false;
    };
  };
  // world.js: じめん の せんろ の ところ を たいら に する（もりど・きりどおし）
  TABI.trackCut = function (a, N, cell, h) {
    if (!SEGS.length || cell > 60) return;
    const n1 = N + 1;
    // タイル に せんろ が ある？
    const ax = Math.floor((a.mx - 40) / GC), bx = Math.floor((a.mx + a.s + 40) / GC), ay = Math.floor((a.my - 40) / GC), by = Math.floor((a.my + a.s + 40) / GC);
    let any = false;
    for (let gy = ay; gy <= by && !any; gy++) for (let gx = ax; gx <= bx; gx++) if (grid.has(gx + ':' + gy)) { any = true; break; }
    if (!any) return;
    const R2 = Math.max(24, cell * 0.8) / a.k;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const mx = a.mx + i * cell / a.k, my = a.my + j * cell / a.k;
      const n = nearest(mx, my, R2);
      if (!n || n.f !== 'G' || n.sg.line.kind === 'ferry') continue;
      const d = n.d * a.k, hw = halfW(n.sg.line) + 1;
      const w = d < hw ? 1 : d < hw + 16 ? 1 - (d - hw) / 16 : 0;
      if (w <= 0) continue;
      const k = j * n1 + i, tgt = n.h - 0.9;
      h[k] = h[k] + (tgt - h[k]) * w * w * (3 - 2 * w);
    }
  };

  // ================= ホーム =================
  const PLAT = [];
  function platLen(l) { return { shinkansen: 260, limited: 200, rapid: 200, local: 180, tram: 22, ferry: 40 }[l.kind] || 180; }
  function trackOff(l) { return l.kind === 'shinkansen' ? 2.15 : l.kind === 'tram' ? 1.6 : 2.0; }
  function buildPlatforms(l) {
    l.plats = [];
    l.stops.forEach((sid, j) => {
      const G = l.gS[j], p = atG(l, G);
      const pa = atG(l, Math.max(0, G - 60)), pb = atG(l, Math.min(l.glen, G + 60));
      let tx = pb.mx - pa.mx, tz = pb.my - pa.my; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      const k = kAt(GEO.unmerc(p.mx, p.my)[0]);
      const pl = { line: l, sid, j, G, mx: p.mx, my: p.my, k, h: p.h, f: p.f, tx, tz, L: platLen(l), W: l.kind === 'shinkansen' ? 5 : l.kind === 'tram' ? 2.4 : 4, off: trackOff(l) + (l.kind === 'tram' ? 2.6 : 3.7) };
      pl.off += pl.W / 2 - 2;
      l.plats.push(pl); PLAT.push(pl);
    });
  }
  // ホーム の ばしょ（せかい）。side: +1 ひだり がわ（すすむ ほう から みて）
  TABI.platformOf = function (lineId, sid) {
    const l = TABI.lines.find((x) => x.id === lineId); if (!l || !l.plats) return null;
    return l.plats.find((p) => p.sid === sid) || null;
  };
  TABI.platforms = PLAT;

  // ================= 3D: せんろ の かたち =================
  const COL = {
    ballast: rgb('#8d857b'), ballastD: rgb('#6f675e'), slope: rgb('#7d8a5a'), sleeper: rgb('#5b4d43'), rail: rgb('#b9bcc2'), railS: rgb('#6b5a4c'),
    deck: rgb('#c9c7c0'), deckS: rgb('#aeaca5'), wall: rgb('#dad8d0'), pier: rgb('#bdbab2'), pole: rgb('#8f9499'), wire: rgb('#3b3b3b'),
    portal: rgb('#a7a59c'), dark: [0.04, 0.04, 0.05], plat: rgb('#d8d2c4'), platEdge: rgb('#f2d23a'), roof: rgb('#6f7b86'), roofU: rgb('#e9e6df'), fence: rgb('#9aa4aa'),
    pierWood: rgb('#8a6a48'),
  };
  // しかくい めん（out の ほう を おもて に する）
  function quad(mb, a, b, c, d, col, out, g) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * out[0] + ny * out[1] + nz * out[2] < 0) mb.poly([a, d, c, b], col, g); else mb.poly([a, b, c, d], col, g);
  }
  // そって のびる おび（o: よこ の ずれ、y: たかさ）。hint=[よこ, うえ]
  function band(mb, smp, o1, y1, o2, y2, col, hint) {
    for (let i = 0; i < smp.length - 1; i++) {
      const p = smp[i], q = smp[i + 1];
      const P = (s, o, y) => [s.x + s.lx * o, s.y + y, s.z + s.lz * o];
      const out = [p.lx * hint[0], hint[1], p.lz * hint[0]];
      quad(mb, P(p, o1, y1), P(p, o2, y2), P(q, o2, y2), P(q, o1, y1), col, out);
    }
  }
  const CH = 400;
  const chunks = new Map();
  function sampleRange(sg, s0, s1, a, step) {
    const out = [];
    const n = Math.max(1, Math.ceil((s1 - s0) / step));
    for (let q = 0; q <= n; q++) {
      const s = s0 + (s1 - s0) * q / n, p = at(sg, s);
      const x = (p.mx - a.mx) * a.k, z = (p.my - a.my) * a.k;
      out.push({ s, x, z, y: p.h, f: p.f, tx: p.tx, tz: p.tz, lx: p.tz, lz: -p.tx, mx: p.mx, my: p.my });
    }
    return out;
  }
  function groundAtM(mx, my) {
    const [x, z] = GEO.mToW(mx, my);
    return WORLD.loaded(x, z) ? WORLD.ground(x, z) : null;
  }
  function buildChunk(sg, c) {
    const l = sg.line;
    if (l.kind === 'ferry') return { empty: true };
    const s0 = c * CH, s1 = Math.min(sg.len, s0 + CH);
    const p0 = at(sg, s0);
    const a = { mx: p0.mx, my: p0.my, k: kAt(GEO.unmerc(p0.mx, p0.my)[0]) };
    const all = sampleRange(sg, s0, s1, a, l.kind === 'tram' ? 4 : 6);
    const mb = new MB(), TO = trackOff(l), shin = l.kind === 'shinkansen', tram = l.kind === 'tram';
    let haveGround = true;
    // flag ごと に わける
    const runs = [];
    let cur = null;
    for (const p of all) {
      const f = p.f === 'T' ? 'T' : p.f === 'B' ? 'B' : 'G';
      if (!cur || cur.f !== f) { if (cur) cur.pts.push(p); cur = { f, pts: [p] }; runs.push(cur); } else cur.pts.push(p);
    }
    for (const r of runs) {
      const smp = r.pts;
      if (smp.length < 2) continue;
      if (r.f === 'T') continue;
      if (r.f === 'G') {
        if (tram) {
          band(mb, smp, -TO - 1.3, 0.02, TO + 1.3, 0.02, rgb('#7d7a76'), [0, 1]);
        } else {
          const bw = TO + 2.0;
          band(mb, smp, -bw, -0.12, bw, -0.12, COL.ballast, [0, 1]);
          band(mb, smp, bw, -0.12, bw + 2.6, -1.4, COL.ballastD, [1, 1]);
          band(mb, smp, -bw - 2.6, -1.4, -bw, -0.12, COL.ballastD, [-1, 1]);
          band(mb, smp, bw + 2.6, -1.4, bw + 6.5, -4.2, COL.slope, [1, 1]);
          band(mb, smp, -bw - 6.5, -4.2, -bw - 2.6, -1.4, COL.slope, [-1, 1]);
        }
      } else {
        // こうか（ビアダクト）
        const dw = TO + (shin ? 3.6 : 2.8);
        band(mb, smp, -dw, -0.15, dw, -0.15, COL.deck, [0, 1]);
        band(mb, smp, dw, -1.9, dw, -0.15, COL.deckS, [1, 0]);
        band(mb, smp, -dw, -0.15, -dw, -1.9, COL.deckS, [-1, 0]);
        band(mb, smp, dw, -1.9, -dw, -1.9, COL.deckS, [0, -1]);
        const wh = shin ? 1.9 : 0.9;
        for (const sd of [1, -1]) {
          band(mb, smp, sd * dw, -0.15, sd * dw, wh, COL.wall, [sd, 0]);
          band(mb, smp, sd * (dw - 0.3), wh, sd * (dw - 0.3), -0.15, COL.wall, [-sd, 0]);
          band(mb, smp, sd * dw, wh, sd * (dw - 0.3), wh, COL.wall, [0, 1]);
        }
        // はしら
        const start = Math.ceil(smp[0].s / 30) * 30;
        for (let s = start; s <= smp[smp.length - 1].s; s += 30) {
          const p = at(sg, s), x = (p.mx - a.mx) * a.k, z = (p.my - a.my) * a.k;
          const g = groundAtM(p.mx, p.my);
          if (g === null) haveGround = false;
          const bot = g === null ? p.h - 45 : Math.min(g - 1, p.h - 3);
          mb.xf(M4.C(M4.T(x, 0, z), M4.RY(Math.atan2(p.tx, p.tz))));
          mb.box(0, bot, 0, shin ? 7 : 5.5, p.h - 1.9 - bot, 1.8, COL.pier);
          mb.box(0, p.h - 3.2, 0, dw * 2 - 0.5, 1.3, 2.2, COL.pier);
          mb.xf(null);
        }
      }
      // まくらぎ と レール
      for (const sd of tram ? [0] : [1, -1]) {
        const o = sd * TO;
        if (!tram) band(mb, smp, o - 1.25, -0.02, o + 1.25, -0.02, COL.sleeper, [0, 1]);
        for (const rs of [-0.72, 0.72]) {
          band(mb, smp, o + rs - 0.05, tram ? 0.06 : 0.16, o + rs + 0.05, tram ? 0.06 : 0.16, COL.rail, [0, 1]);
          if (!tram) { band(mb, smp, o + rs + 0.05, 0.16, o + rs + 0.05, -0.02, COL.railS, [1, 0]); band(mb, smp, o + rs - 0.05, -0.02, o + rs - 0.05, 0.16, COL.railS, [-1, 0]); }
        }
      }
      // でんちゅう と かせん（diesel の せん は なし）
      if (!l.diesel) {
      const poleStep = tram ? 40 : 50;
      const start = Math.ceil(smp[0].s / poleStep) * poleStep;
      for (let s = start; s <= smp[smp.length - 1].s; s += poleStep) {
        const p = at(sg, s), x = (p.mx - a.mx) * a.k, z = (p.my - a.my) * a.k;
        mb.xf(M4.C(M4.T(x, p.h, z), M4.RY(Math.atan2(p.tx, p.tz))));
        const sides = tram ? [1] : [1, -1];
        for (const sd of sides) {
          const px = -sd * (TO + (r.f === 'B' ? (shin ? 3.3 : 2.5) : 2.8));
          mb.cyl(px, -0.2, 0, 0.16, 0.13, 7.4, 5, COL.pole);
          mb.box(px / 2 + (tram ? 0 : 0), 6.6, 0, Math.abs(px) + 0.4, 0.18, 0.18, COL.pole);
        }
        mb.xf(null);
      }
      for (const sd of tram ? [0] : [1, -1]) band(mb, smp, sd * TO - 0.04, 5.6, sd * TO + 0.04, 5.6, COL.wire, [0, -1]);
      }
    }
    // トンネル の いりぐち
    for (let i = 1; i < all.length; i++) {
      const p = all[i - 1], q = all[i];
      if ((p.f === 'T') === (q.f === 'T')) continue;
      const o = p.f === 'T' ? q : p, dir = p.f === 'T' ? -1 : 1; // トンネル が ある ほう
      mb.xf(M4.C(M4.T(o.x, o.y, o.z), M4.RY(Math.atan2(o.tx * dir, o.tz * dir))));
      const w = TO * 2 + 7;
      mb.box(0, -2, 1.2, w + 6, 12, 2.4, COL.portal);
      mb.box(0, -0.3, 0.02, w - 1.5, 7.2, 0.1, COL.dark);
      mb.box(0, -2, 8, w + 6, 12, 14, shade(COL.portal, 0.8));
      mb.xf(null);
    }
    // ホーム
    for (const pl of l.plats || []) {
      const G0 = sg.g0 + s0, G1 = sg.g0 + s1;
      const last = sg.i === l.segs.length - 1 && s1 >= sg.len - 0.01;
      if (pl.G >= G0 - 0.01 && (pl.G < G1 - 0.01 || (last && pl.G <= G1 + 1))) platformMesh(mb, pl, a);
    }
    return { mesh: ENG.upload(mb), a, haveGround, cx: (all[all.length >> 1].mx), cy: all[all.length >> 1].my };
  }
  function platformMesh(mb, pl, a) {
    const l = pl.line, x = (pl.mx - a.mx) * a.k, z = (pl.my - a.my) * a.k;
    const yaw = Math.atan2(pl.tx, pl.tz), y = pl.h, L = pl.L, Wd = pl.W;
    mb.xf(M4.C(M4.T(x, y, z), M4.RY(yaw)));
    if (l.kind === 'ferry') {
      mb.box(0, -3, 0, 16, 3.6, L, COL.pierWood);
      mb.xf(null); return;
    }
    const top = l.kind === 'tram' ? 0.3 : 1.05;
    for (const sd of [1, -1]) {
      const px = sd * pl.off;
      mb.box(px, -4, 0, Wd, 4 + top, L, COL.plat);
      mb.box(px - sd * (Wd / 2 - 0.3), top, 0, 0.5, 0.02, L, COL.platEdge);
      // やね
      const RL = Math.min(L * 0.5, 90);
      for (let zz = -RL / 2; zz <= RL / 2; zz += 15) mb.cyl(px, top, zz, 0.12, 0.12, 3.2, 5, COL.fence);
      mb.box(px, top + 3.2, 0, Wd + 0.6, 0.25, RL, COL.roof, 0, COL.roof);
      // さく と ベンチ
      mb.box(px + sd * (Wd / 2 - 0.05), top, 0, 0.08, 1.1, L, COL.fence);
      mb.box(px, top, 8, 0.6, 0.45, 2.2, rgb('#3f7fc0'));
      mb.box(px, top, -16, 0.6, 0.45, 2.2, rgb('#3f7fc0'));
      // えきめい の かんばん
      mb.box(px, top + 1.4, -2, 0.12, 0.9, 2.6, [0.97, 0.97, 0.97], 0.6);
      mb.box(px, top + 0.2, -0.9, 0.1, 1.2, 0.1, COL.fence);
      mb.box(px, top + 0.2, -3.1, 0.1, 1.2, 0.1, COL.fence);
    }
    mb.xf(null);
    // かいだん（ゆるい さか。こうか の えき は エレベーター）
    for (const sd of [1, -1]) {
      const px = sd * pl.off;
      if (pl.f === 'B' || l.kind === 'tram') {
        mb.xf(M4.C(M4.T(x, y, z), M4.RY(yaw)));
        mb.box(px, -30, L / 2 - 4, 3, 33.5, 3, COL.wall); mb.box(px, top, L / 2 - 4, 2.6, 2.4, 2.6, [0.25, 0.3, 0.36], 0.5);
        mb.xf(null);
        continue;
      }
      const rise = top + 0.9;
      mb.xf(M4.C(M4.T(x, y, z), M4.RY(yaw), M4.T(px, top - rise / 2 - 0.3, L / 2 + 6), M4.RX(Math.atan2(rise, 12))));
      mb.box(0, 0, 0, Wd - 0.6, 0.3, 12.4, COL.plat);
      mb.xf(null);
    }
  }
  // ホーム の ゆか（せかい の ざひょう。げんてん が うごいたら つくりなおす）
  function platFloors() {
    WORLD.dropOwner('plat');
    WORLD.setOwner('plat');
    for (const pl of PLAT) {
      const [x, z] = GEO.mToW(pl.mx, pl.my);
      if (Math.abs(x) > 6000 || Math.abs(z) > 6000) continue;
      const yaw = Math.atan2(pl.tx, pl.tz), top = pl.line.kind === 'tram' ? 0.3 : pl.line.kind === 'ferry' ? 0.6 : 1.05;
      for (const sd of [1, -1]) {
        const lx = pl.tz * sd * pl.off, lz = -pl.tx * sd * pl.off;
        if (pl.line.kind === 'ferry') { if (sd < 0) continue; WORLD.addFloor({ x, z, w: 16, d: pl.L, r: yaw, y: pl.h + top }); continue; }
        WORLD.addFloor({ x: x + lx, z: z + lz, w: pl.W, d: pl.L, r: yaw, y: pl.h + top });
        // かいだん（ゆるい さか）
        if (pl.f === 'B' || pl.line.kind === 'tram') continue;
        const ex = x + lx + pl.tx * (pl.L / 2 + 6), ez = z + lz + pl.tz * (pl.L / 2 + 6), rise = top + 0.9;
        WORLD.addFloor({ x: ex, z: ez, w: 12, d: pl.W - 0.6, r: yaw + Math.PI / 2, y: pl.h + top - rise / 2, slope: rise });
      }
    }
    WORLD.setOwner(null);
  }
  GEO.onShift(() => { if (SEGS.length) platFloors(); });

  // ---------- まわり の せんろ を つくる・すてる ----------
  function updateChunks(x, z, budget) {
    if (!SEGS.length) return;
    const [mx, my] = GEO.wToM(x, z), k = GEO.o.k;
    const R = 3000 / k, need = new Set(), cand = new Set();
    // ちかく の マス に ある せんろ の くぎり
    const ax = Math.floor((mx - R) / GC), bx = Math.floor((mx + R) / GC), ay = Math.floor((my - R) / GC), by = Math.floor((my + R) / GC);
    for (let gy = ay; gy <= by; gy++) for (let gx = ax; gx <= bx; gx++) {
      const a = grid.get(gx + ':' + gy); if (!a) continue;
      for (let q = 0; q < a.length; q += 2) {
        const sg = SEGS[a[q]], kk = a[q + 1];
        const c0 = Math.floor(sg.s[kk] / CH), c1 = Math.floor(Math.min(sg.len - 0.01, sg.s[kk + 1]) / CH);
        for (let c = c0; c <= c1; c++) cand.add(sg.id * 100000 + c);
      }
    }
    let made = 0;
    const todo = [];
    for (const ck of cand) {
      const sg = SEGS[Math.floor(ck / 100000)], c = ck % 100000;
      const mid = at(sg, Math.min(sg.len, c * CH + CH / 2));
      const d = Math.hypot(mid.mx - mx, mid.my - my) * k;
      if (d > 3000) continue;
      const key = sg.id + ':' + c;
      need.add(key);
      const e = chunks.get(key);
      if (!e) todo.push({ d, sg, c, key });
      else if (!e.empty && !e.haveGround && d < 1500) {
        const mid2 = GEO.mToW(e.cx, e.cy);
        if (WORLD.loaded(mid2[0], mid2[1])) todo.push({ d, sg, c, key, re: e });
      }
    }
    todo.sort((p, q) => p.d - q.d);
    for (const t of todo) {
      if (made >= budget) break;
      if (t.re && t.re.mesh) ENG.free(t.re.mesh);
      chunks.set(t.key, buildChunk(t.sg, t.c)); made++;
    }
    for (const [key, e] of chunks) if (!need.has(key)) { if (e.mesh) ENG.free(e.mesh); chunks.delete(key); }
    return todo.length - made;
  }
  TABI.RAILpending = 0;

  // ================= 3D: でんしゃ の かたち =================
  const LIV = {
    n700s: { body: '#f7f7f5', band: '#1f4fb4', nose: 'long', win: '#1f2a3a', len: 25 },
    n700k: { body: '#f4f2ea', band: '#1d2a6b', band2: '#b8963a', nose: 'long', win: '#1f2a3a', len: 25 },
    e5: { body: '#f6f6f4', band: '#f19ab0', top: '#00905f', nose: 'long', win: '#1f2a3a', len: 25 },
    e353: { body: '#f5f5f5', band: '#6c3d91', band2: '#f1c232', nose: 'short', win: '#1f2a3a', len: 20 },
    e235: { body: '#dfe3e6', band: '#1d4f9c', band2: '#f2e3b3', nose: 'flat', win: '#1f2a3a', len: 20 },
    e233g: { body: '#dfe3e6', band: '#7cc242', band2: '#009a5a', nose: 'flat', win: '#1f2a3a', len: 20 },
    e233c: { body: '#dfe3e6', band: '#f15a22', nose: 'flat', win: '#1f2a3a', len: 20 },
    e231: { body: '#dfe3e6', band: '#f68b1f', band2: '#2c8c3c', nose: 'flat', win: '#1f2a3a', len: 20 },
    j221: { body: '#f2efe6', band: '#8b5a2b', band2: '#e8a33a', nose: 'flat', win: '#1f2a3a', len: 20 },
    e7: { body: '#f4f4f2', band: '#1e5fb4', band2: '#b87333', top: '#5ab4e5', nose: 'long', win: '#1f2a3a', len: 25 },
    h261: { body: '#d6dade', band: '#3a6fb0', band2: '#8a5fb0', nose: 'short', win: '#1f2a3a', len: 21 },
    k885: { body: '#f2f2f2', band: '#2a2a2a', band2: '#f5c400', nose: 'short', win: '#1f2a3a', len: 20 },
    n700w: { body: '#f6f6f4', band: '#c8102e', nose: 'long', win: '#1f2a3a', len: 25 },
    kiha75: { body: '#dcdcdc', band: '#e86a10', nose: 'flat', win: '#1f2a3a', len: 21 },
    e205n: { body: '#efe8d8', band: '#8a1c2b', band2: '#d4a04a', nose: 'flat', win: '#1f2a3a', len: 20 },
    e205s: { body: '#dfe3e6', band: '#0aa0d8', nose: 'flat', win: '#1f2a3a', len: 20 },
    j227: { body: '#e9eaeb', band: '#e60012', nose: 'flat', win: '#1f2a3a', len: 20 },
    j733: { body: '#dfe3e6', band: '#8a4fb0', band2: '#7cc242', nose: 'flat', win: '#1f2a3a', len: 20 },
    tram: { body: '#f2e9c9', band: '#3a8a3a', nose: 'tram', win: '#22324a', len: 14 },
    j5000: { body: '#e9eaeb', band: '#2e6fb8', band2: '#a0c8f0', nose: 'flat', win: '#1f2a3a', len: 20 },
    s8000: { body: '#e8e8e8', band: '#c8102e', band2: '#f39800', nose: 'short', win: '#1f2a3a', len: 21 },
    s2700: { body: '#d9dadb', band: '#2f8a3a', band2: '#e2a12a', nose: 'short', win: '#1f2a3a', len: 21 },
    j273: { body: '#b5642f', band: '#7a3d1e', nose: 'short', win: '#1f2a3a', len: 21 },
    ichibata: { body: '#f4f2ea', band: '#f0a020', nose: 'flat', win: '#22324a', len: 18 },
    yui: { body: '#f2f4f6', band: '#1b8fd8', band2: '#e8423b', nose: 'flat', win: '#22324a', len: 15 },
    ferry: { body: '#ffffff', band: '#d23b2c', nose: 'ship', win: '#22324a', len: 46 },
    ferry2: { body: '#f6d34a', band: '#f39800', nose: 'ship', win: '#22324a', len: 46 },
  };
  TABI.LIV = LIV;
  const carCache = {};
  function carCount(l) { return l.cars || { shinkansen: 8, limited: 6, rapid: 6, local: 5, tram: 1, ferry: 1 }[l.kind] || 4; }
  // cross section（みぎ がわ の はんぶん、した → うえ）
  function section(kind) {
    const W = kind === 'shin' ? 1.68 : 1.47;
    if (kind === 'shin') return [[W - 0.25, 0.75], [W, 1.1], [W, 1.6], [W, 1.9], [W, 2.15], [W, 2.75], [W - 0.05, 3.0], [W - 0.35, 3.45], [W - 0.9, 3.62], [0, 3.66]];
    return [[W - 0.2, 0.85], [W, 1.05], [W, 1.55], [W, 1.85], [W, 2.0], [W, 2.85], [W - 0.05, 3.2], [W - 0.4, 3.55], [W - 0.95, 3.72], [0, 3.75]];
  }
  function buildCar(liv, kind, head) {
    const key = liv + ':' + head;
    if (carCache[key]) return carCache[key];
    const L = LIV[liv] || LIV.e235, mb = new MB();
    const body = rgb(L.body), band = rgb(L.band), band2 = L.band2 ? rgb(L.band2) : null, top = L.top ? rgb(L.top) : null, win = rgb(L.win);
    const len = L.len, shin = L.nose === 'long';
    if (L.nose === 'ship') { buildShip(mb, L); return (carCache[key] = ENG.upload(mb)); }
    const sec = section(shin ? 'shin' : 'conv');
    const noseL = head ? (L.nose === 'long' ? 9 : L.nose === 'short' ? 3.2 : L.nose === 'tram' ? 0.9 : 0.6) : 0;
    const z0 = -len / 2, z1 = len / 2;
    // ドア と まど の もよう
    const doorsAt = [];
    if (L.nose === 'tram') doorsAt.push(-len / 2 + 2, len / 2 - 3.5);
    else if (shin || L.nose === 'short') doorsAt.push(-len / 2 + 1.2);
    else for (let q = 0; q < 4; q++) doorsAt.push(-len / 2 + 2.6 + q * (len - 5.2) / 3 - 0.65);
    const isDoor = (z) => doorsAt.some((d) => z >= d && z < d + 1.3);
    const winAt = (z) => {
      if (isDoor(z)) return 'door';
      if (shin) { const m = ((z + 100) % 1.05); return m < 0.62; }
      if (L.nose === 'short') { const m = ((z + 100) % 1.8); return m < 1.4; }
      const m = ((z + 100) % 2.25); return m < 1.55;
    };
    // せつめん の いろ
    function colAt(y0, y1, z) {
      const ym = (y0 + y1) / 2;
      const w = winAt(z);
      if (ym < 1.05) return shade(body, 0.55);
      if (w === 'door') { if (ym > 2.05 && ym < 2.85 && !shin) return win; return shade(body, 0.92); }
      if (shin) {
        if (ym > 2.15 && ym < 2.75 && w) return win;
        if (ym > 1.6 && ym < 1.9) return band;
        if (band2 && ym > 1.9 && ym < 2.15) return band2;
        if (top && ym > 2.75) return top;
        return body;
      }
      if (L.nose === 'tram') { if (ym < 2.0) return band; if (ym > 2.0 && ym < 2.85 && w) return win; return body; }
      if (ym > 2.0 && ym < 2.85 && w) return win;
      if (ym > 1.55 && ym < 1.85) return band;
      if (band2 && ym > 1.85 && ym < 2.0) return band2;
      if (ym > 3.2 && !L.top) return shade(body, 0.8);
      return body;
    }
    // ながさ ほうこう の くぎり
    const zs = [];
    const zb = z1 - noseL;
    for (let z = z0; z < zb - 0.01; z += 0.35) zs.push(z);
    zs.push(zb);
    // 1つ の だん（z0→z1）を つくる
    function ring(za, zb2, sa, sb) {
      const n = sa.length;
      for (let i = 0; i < n - 1; i++) {
        for (const sd of [1, -1]) {
          const a = [sd * sa[i][0], sa[i][1], za], b = [sd * sa[i + 1][0], sa[i + 1][1], za], c = [sd * sb[i + 1][0], sb[i + 1][1], zb2], d = [sd * sb[i][0], sb[i][1], zb2];
          const col = colAt(sa[i][1], sa[i + 1][1], (za + zb2) / 2);
          const out = [sd * (sa[i][0] + sa[i + 1][0]), (sa[i + 1][1] + sa[i][1]) / 2 - 1.8, 0];
          quad(mb, a, b, c, d, col, out, col === win ? 0.9 : 0);
        }
      }
    }
    for (let q = 0; q < zs.length - 1; q++) ring(zs[q], zs[q + 1], sec, sec);
    // うしろ の ふた
    const capPts = (z, s, dir) => {
      const pts = [];
      for (const p of s) pts.push([p[0], p[1], z]);
      for (let i = s.length - 2; i >= 0; i--) pts.push([-s[i][0], s[i][1], z]);
      for (let i = 0; i < pts.length - 2; i++) quad(mb, pts[0], pts[i + 1], pts[i + 2], pts[i + 2], shade(body, 0.85), [0, 0, dir]);
    };
    capPts(z0, sec, -1);
    if (!head) capPts(z1, sec, 1);
    else {
      // はな
      const steps = L.nose === 'long' ? 14 : 5;
      let prev = sec, pz = zb;
      for (let q = 1; q <= steps; q++) {
        const u = q / steps, z = zb + noseL * u;
        let s;
        if (L.nose === 'long') s = sec.map(([x, y]) => [x * (1 - 0.55 * u * u), Math.min(y, 0.75 + (y - 0.75) * (1 - Math.pow(u, 1.4) * 0.82))]);
        else if (L.nose === 'short') s = sec.map(([x, y]) => [x * (1 - 0.18 * u * u), Math.min(y, 0.85 + (y - 0.85) * (1 - u * u * 0.4))]);
        else s = sec.map(([x, y]) => [x * (1 - 0.06 * u), y - (y > 3 ? u * 0.15 : 0)]);
        const n = s.length;
        for (let i = 0; i < n - 1; i++) for (const sd of [1, -1]) {
          const a = [sd * prev[i][0], prev[i][1], pz], b = [sd * prev[i + 1][0], prev[i + 1][1], pz], c = [sd * s[i + 1][0], s[i + 1][1], z], d = [sd * s[i][0], s[i][1], z];
          const ym = (prev[i][1] + prev[i + 1][1]) / 2;
          let col = ym < 1.05 ? shade(body, 0.55) : body;
          if (L.nose === 'long') { if (u > 0.2 && u < 0.5 && ym > 1.9 && i >= n - 4) col = win; else if (ym > 1.55 && ym < 1.85 && u < 0.7) col = band; else if (top && ym > 2.4 && u < 0.6) col = top; }
          else { if (ym > 2.0 && ym < 2.9) col = win; else if (ym > 1.5 && ym < 1.9) col = band; }
          const out = [sd * (prev[i][0] + prev[i + 1][0]) * 0.5, ym - 1.8, 2.5];
          quad(mb, a, b, c, d, col, out, col === win ? 0.4 : 0);
        }
        prev = s; pz = z;
      }
      capPts(pz, prev, 1);
      // ライト
      mb.box(-0.8, 1.2, pz - 0.1, 0.4, 0.22, 0.2, [1, 0.97, 0.85], 1);
      mb.box(0.8, 1.2, pz - 0.1, 0.4, 0.22, 0.2, [1, 0.97, 0.85], 1);
    }
    // だいしゃ
    const dk = rgb('#2b2b2e');
    for (const zz of [-len / 2 + 2.6, len / 2 - 2.6 - noseL * 0.3]) {
      mb.box(0, 0.05, zz, 2.2, 0.75, 2.8, dk);
      for (const w of [-0.9, 0.9]) for (const sd of [1, -1]) mb.cyl(sd * 0.75, 0.42 + 0 * w, zz + w, 0.43, 0.43, 0.01, 8, dk);
    }
    // パンタグラフ（2りょうめ だけ に つけたい けど、かんたん の ため ぜんぶ の まんなか の くるま）
    carCache[key] = ENG.upload(mb);
    return carCache[key];
  }
  let pantoMesh = null;
  function panto() {
    if (pantoMesh) return pantoMesh;
    const mb = new MB(), c = rgb('#555a60');
    mb.box(0, 3.75, 0, 1.2, 0.25, 1.6, c);
    mb.xf(M4.C(M4.T(0, 3.95, 0.5), M4.RX(0.9))); mb.box(0, 0, 0, 0.08, 1.4, 0.08, c); mb.xf(null);
    mb.xf(M4.C(M4.T(0, 3.95, -0.5), M4.RX(-0.9))); mb.box(0, 0, 0, 0.08, 1.4, 0.08, c); mb.xf(null);
    mb.box(0, 5.0, 0, 1.8, 0.08, 0.25, c);
    return (pantoMesh = ENG.upload(mb));
  }
  function buildShip(mb, L) {
    const body = rgb(L.body), band = rgb(L.band), win = rgb(L.win), hull = rgb('#2f4f7f');
    const len = L.len, W = 5.5;
    const secs = [];
    for (let q = 0; q <= 12; q++) {
      const z = -len / 2 + len * q / 12, u = q / 12;
      const nar = u > 0.75 ? 1 - Math.pow((u - 0.75) / 0.25, 1.6) * 0.92 : u < 0.06 ? 0.85 + u * 2.5 : 1;
      secs.push({ z, s: [[W * nar * 0.55, -2.2], [W * nar * 0.95, -0.6], [W * nar, 1.8], [0, 1.8]] });
    }
    for (let q = 0; q < secs.length - 1; q++) {
      const A = secs[q], B = secs[q + 1];
      for (let i = 0; i < A.s.length - 1; i++) for (const sd of [1, -1]) {
        const a = [sd * A.s[i][0], A.s[i][1], A.z], b = [sd * A.s[i + 1][0], A.s[i + 1][1], A.z], c = [sd * B.s[i + 1][0], B.s[i + 1][1], B.z], d = [sd * B.s[i][0], B.s[i][1], B.z];
        const ym = (A.s[i][1] + A.s[i + 1][1]) / 2;
        const col = i === 2 ? body : ym < 0 ? hull : band;
        quad(mb, a, b, c, d, col, [sd * (i < 2 ? 1 : 0), i === 2 ? 1 : 0, 0]);
      }
    }
    quad(mb, [-W * 0.85, 1.8, -len / 2], [W * 0.85, 1.8, -len / 2], [W * 0.5, -2.2, -len / 2], [-W * 0.5, -2.2, -len / 2], body, [0, 0, -1]);
    // ふね の うえ
    mb.box(0, 1.8, -3, W * 1.6, 3, len * 0.55, body);
    mb.box(0, 2.9, -3, W * 1.62, 0.9, len * 0.52, win, 0.8);
    mb.box(0, 4.8, 0, W * 1.2, 2.4, len * 0.3, body);
    mb.box(0, 5.6, 0, W * 1.22, 0.8, len * 0.28, win, 0.8);
    mb.box(0, 7.2, -4, 1.8, 3.4, 2.4, band);
    mb.box(0, 1.8, -len / 2 + 2, W * 1.4, 0.9, 1.2, band);
  }

  // ================= でんしゃ の うごき（ダイヤ） =================
  // せん の なか を「G（きょり）」で かんがえる。えき j の G = l.gS[j]
  const ACC = { shinkansen: 0.75, limited: 0.7, rapid: 0.75, local: 0.8, tram: 0.9, ferry: 0.25 };
  const HEAD = { shinkansen: 260, limited: 480, rapid: 300, local: 240, tram: 200, ferry: 600 };
  const DWELL = { shinkansen: 40, limited: 40, rapid: 30, local: 30, tram: 25, ferry: 60 };
  function brakeOf(l) { return l.kind === 'ferry' ? 0.3 : l.kind === 'shinkansen' ? 1.0 : 1.2; }
  function vmaxOf(l) { return (l.vmax || 100) / 3.6 * (l.kind === 'tram' ? 0.9 : 1); }
  // L メートル を はしる とき（とまって → とまる）
  function runTime(L, vm, a) {
    const ta = vm / a, da = vm * ta / 2;
    if (2 * da >= L) return 2 * Math.sqrt(L / a);
    return 2 * ta + (L - 2 * da) / vm;
  }
  function runPos(L, vm, a, t) {
    const ta = vm / a, da = vm * ta / 2;
    if (2 * da >= L) {
      const th = Math.sqrt(L / a);
      if (t < th) return { s: a * t * t / 2, v: a * t };
      const r = Math.max(0, 2 * th - t); return { s: L - a * r * r / 2, v: a * r };
    }
    const tc = (L - 2 * da) / vm;
    if (t < ta) return { s: a * t * t / 2, v: a * t };
    if (t < ta + tc) return { s: da + vm * (t - ta), v: vm };
    const r = Math.max(0, 2 * ta + tc - t); return { s: L - a * r * r / 2, v: a * r };
  }
  function schedule(l) {
    if (l._sch) return l._sch;
    const a = ACC[l.kind] || 0.8, vm = vmaxOf(l), dw = DWELL[l.kind] || 30;
    const runs = [];
    for (let j = 0; j < l.stops.length - 1; j++) runs.push(runTime(l.gS[j + 1] - l.gS[j], vm, a));
    const stF = [], stR = [];
    let tot = 0;
    for (let q = 0; q < runs.length; q++) { stF.push(tot); tot += runs[q] + dw; }
    tot = 0;
    for (let q = 0; q < runs.length; q++) { stR.push(tot); tot += runs[runs.length - 1 - q] + dw; }
    l._sch = { a, vm, dw, runs, stF, stR, tot, hw: HEAD[l.kind] || 300 };
    return l._sch;
  }
  // じこく T の とき の でんしゃ の いち（dir=+1: stops[0]→、-1: ぎゃく）
  function trainsAt(l, T, dir, out) {
    const sc = schedule(l), n = l.stops.length - 1;
    const phase = dir > 0 ? 0 : sc.hw * 0.47 + (l.id.length * 37) % sc.hw;
    const kmin = Math.floor((T - phase - sc.tot) / sc.hw), kmax = Math.floor((T - phase) / sc.hw);
    for (let k = kmin; k <= kmax; k++) {
      let t = T - phase - k * sc.hw; // しゅっぱつ して から
      if (t < 0 || t > sc.tot) continue;
      // どの くかん？
      for (let q = 0; q < n; q++) {
        const j = dir > 0 ? q : n - 1 - q; // くかん j（stops[j]〜stops[j+1]）
        const t0 = (dir > 0 ? sc.stF : sc.stR)[q];
        if (t < t0) break;
        if (t < t0 + sc.runs[j]) {
          const L = l.gS[j + 1] - l.gS[j], p = runPos(L, sc.vm, sc.a, t - t0);
          out.push({ l, dir, G: dir > 0 ? l.gS[j] + p.s : l.gS[j + 1] - p.s, v: p.v, id: l.id + dir + k });
          break;
        }
        if (t < t0 + sc.runs[j] + sc.dw) {
          out.push({ l, dir, G: dir > 0 ? l.gS[j + 1] : l.gS[j], v: 0, stop: dir > 0 ? j + 1 : j, id: l.id + dir + k });
          break;
        }
      }
    }
  }
  // ---------- でんしゃ を えがく ----------
  function lateral(l, dir) { return l.kind === 'tram' ? 0 : trackOff(l) * dir; }
  // くるま 1りょう の ぎょうれつ
  function carMatrix(l, Gc, half, side, flip) {
    const pa = atG(l, Gc - half), pb = atG(l, Gc + half);
    const [ax, az] = GEO.mToW(pa.mx, pa.my), [bx, bz] = GEO.mToW(pb.mx, pb.my);
    let tx = bx - ax, tz = bz - az; const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
    const lx = tz, lz = -tx;
    const ya = l.kind === 'ferry' ? WORLD.R.seaLevel - 0.3 : pa.h, yb = l.kind === 'ferry' ? WORLD.R.seaLevel - 0.3 : pb.h;
    const x = (ax + bx) / 2 + lx * side, z = (az + bz) / 2 + lz * side, y = (ya + yb) / 2;
    const yaw = Math.atan2(tx, tz) + (flip ? Math.PI : 0), pitch = Math.atan2(yb - ya, tl) * (flip ? -1 : 1);
    return { m: M4.C(M4.T(x, y, z), M4.RY(yaw), M4.RX(-pitch)), x, y, z, tx: flip ? -tx : tx, tz: flip ? -tz : tz, ya, yb, f: pa.f };
  }
  // G: あたま の まんなか じゃなくて れっしゃ の まんなか
  function trainCars(l, G, dir) {
    const Lv = LIV[l.train] || LIV.e235, n = carCount(l), len = Lv.len, gap = 0.6, out = [];
    const side = lateral(l, dir);
    for (let c = 0; c < n; c++) {
      const off = ((n - 1) / 2 - c) * (len + gap) * dir; // c=0 が せんとう
      const Gc = G + off;
      const half = Math.min(len / 2 - 2.5, 9);
      const m = carMatrix(l, Gc, half, side, dir < 0);
      const head = c === 0 || c === n - 1;
      m.mesh = buildCar(l.train, l.kind, head && n > 1 || Lv.nose === 'ship' || Lv.nose === 'tram');
      if (c === n - 1 && n > 1) m.m = M4.C(m.m, M4.RY(Math.PI));
      m.panto = n > 2 && c === 1 && l.kind !== 'ferry' && !l.diesel;
      out.push(m);
    }
    return out;
  }
  function drawTrain(l, G, dir, cam) {
    const cars = trainCars(l, G, dir);
    for (const c of cars) {
      if (cam && Math.hypot(c.x - cam[0], c.z - cam[2]) > 3500) continue;
      ENG.draw(c.mesh, c.m);
      if (c.panto) ENG.draw(panto(), c.m);
    }
    return cars;
  }

  // ================= のる =================
  const RIDE = { on: false };
  TABI.RIDE = RIDE;
  // route: findRoutes の けっか
  TABI.board = function (route, cb) {
    RIDE.on = true; RIDE.route = route; RIDE.leg = 0; RIDE.cb = cb; RIDE.ff = 1; RIDE.cam = RIDE.cam || 'out';
    RIDE.leaving = null;
    startLeg();
  };
  function startLeg() {
    const g = RIDE.route.legs[RIDE.leg], l = g.line;
    const i0 = l.stops.indexOf(g.from), i1 = l.stops.indexOf(g.to);
    RIDE.l = l; RIDE.dir = i1 > i0 ? 1 : -1; RIDE.i = i0; RIDE.end = i1;
    const far = l.kind === 'ferry' ? 160 : 260;
    RIDE.G = l.gS[i0] - RIDE.dir * far; RIDE.v = 0; RIDE.state = 'arrive'; RIDE.t = 0; RIDE.seen = {};
    RIDE.v = Math.min(vmaxOf(l), Math.sqrt(2 * brakeOf(l) * far));
    RIDE.inside = false;
    TABI.sfx.chime();
    if (RIDE.onEvent) RIDE.onEvent('arrive', l.stops[i0]);
  }
  // ホーム で まつ ばしょ（せかい）
  TABI.waitSpot = function () {
    const l = RIDE.l, pl = l.plats[RIDE.i];
    const [x, z] = GEO.mToW(pl.mx, pl.my), sd = l.kind === 'tram' ? 1 : RIDE.dir;
    const lx = pl.tz, lz = -pl.tx, o = l.kind === 'ferry' ? 0 : pl.off - pl.W / 2 + 1.2;
    const top = l.kind === 'tram' ? 0.3 : l.kind === 'ferry' ? 0.6 : 1.05;
    return { x: x + lx * sd * o, z: z + lz * sd * o, y: pl.h + top, yaw: Math.atan2(-lx * sd, -lz * sd) };
  };
  function stopG() { return RIDE.l.gS[RIDE.i + (RIDE.state === 'run' ? RIDE.dir : 0)]; }
  RIDE.update = function (dt) {
    if (!RIDE.on) return;
    const l = RIDE.l, a = ACC[l.kind] || 0.8, vm = vmaxOf(l);
    dt *= RIDE.state === 'run' ? RIDE.ff : 1;
    RIDE.t += dt;
    if (RIDE.state === 'arrive' || RIDE.state === 'run') {
      const tgt = RIDE.state === 'arrive' ? l.gS[RIDE.i] : l.gS[RIDE.i + RIDE.dir];
      const rem = (tgt - RIDE.G) * RIDE.dir;
      const vStop = Math.sqrt(Math.max(0, 2 * brakeOf(l) * rem));
      if (RIDE.v < Math.min(vm, vStop)) RIDE.v = Math.min(vm, vStop, RIDE.v + a * dt);
      else RIDE.v = Math.min(RIDE.v, vStop);
      RIDE.G += RIDE.v * dt * RIDE.dir;
      if (rem <= 0.3 || (RIDE.v < 0.05 && rem < 3)) {
        RIDE.G = tgt; RIDE.v = 0;
        if (RIDE.state === 'run') RIDE.i += RIDE.dir;
        RIDE.state = 'doors'; RIDE.t = 0;
        TABI.sfx.chime();
        if (RIDE.onEvent) RIDE.onEvent(RIDE.inside ? 'stop' : 'here', l.stops[RIDE.i]);
      }
      // しょうかい
      if (RIDE.state === 'run' && l.sc) {
        const j = RIDE.dir > 0 ? RIDE.i : RIDE.i - 1, sc = l.sc[j];
        if (sc) {
          const fr = (RIDE.G - l.gS[j]) / (l.gS[j + 1] - l.gS[j]), u = RIDE.dir > 0 ? fr : 1 - fr;
          for (const e of sc) {
            const eu = RIDE.dir > 0 ? e.at : 1 - e.at;
            if (e.say && u >= eu && !RIDE.seen[j + ':' + e.at]) { RIDE.seen[j + ':' + e.at] = 1; if (RIDE.onEvent) RIDE.onEvent('say', e.say); }
          }
        }
      }
    } else if (RIDE.state === 'doors') {
      const dw = RIDE.inside ? (RIDE.ff > 1 ? 4 : 10) : 3.5;
      if (RIDE.t > dw) {
        if (!RIDE.inside) { RIDE.inside = true; if (RIDE.onEvent) RIDE.onEvent('board', l.stops[RIDE.i]); }
        if (RIDE.i === RIDE.end) {
          // おりる
          if (RIDE.leg < RIDE.route.legs.length - 1) { RIDE.leg++; if (RIDE.onEvent) RIDE.onEvent('transfer', l.stops[RIDE.i]); leave(); startLeg(); }
          else { if (RIDE.onEvent) RIDE.onEvent('alight', l.stops[RIDE.i]); leave(); RIDE.on = false; }
          return;
        }
        RIDE.state = 'run'; RIDE.t = 0;
        TABI.sfx.whistle();
        if (RIDE.onEvent) RIDE.onEvent('depart', l.stops[RIDE.i + RIDE.dir]);
      }
    }
  };
  // とちゅう で おりる（いま とまって いる えき）
  RIDE.getOff = function () {
    if (!RIDE.on || RIDE.state !== 'doors') return false;
    if (RIDE.onEvent) RIDE.onEvent('alight', RIDE.l.stops[RIDE.i]);
    leave(); RIDE.on = false; return true;
  };
  // つぎ の えき の ちかく まで とぶ
  RIDE.skip = function () {
    if (!RIDE.on || RIDE.state !== 'run') return;
    const l = RIDE.l, tgt = l.gS[RIDE.i + RIDE.dir], a = ACC[l.kind] || 0.8;
    const rem = (tgt - RIDE.G) * RIDE.dir;
    if (rem < 900) return;
    RIDE.G = tgt - RIDE.dir * 800; RIDE.v = Math.min(vmaxOf(l), Math.sqrt(2 * brakeOf(l) * 800));
    void a;
  };
  function leave() { RIDE.leaving = { l: RIDE.l, G: RIDE.G, dir: RIDE.dir, v: 0, t: 0, i: RIDE.i }; }
  RIDE.pos = function () { // れっしゃ の まんなか（せかい）
    const p = atG(RIDE.l, RIDE.G), [x, z] = GEO.mToW(p.mx, p.my);
    return { x, z, y: RIDE.l.kind === 'ferry' ? WORLD.R.seaLevel : p.h, f: p.f, tx: p.tx * RIDE.dir, tz: p.tz * RIDE.dir };
  };
  RIDE.cars = null;
  RIDE.speed = () => RIDE.v * 3.6;
  RIDE.nextStop = function () { return RIDE.l.stops[RIDE.state === 'run' ? RIDE.i + RIDE.dir : RIDE.i]; };

  // ================= まいフレーム =================
  let clock = 0;
  TABI.RAIL = {
    update(dt, x, z) {
      clock += dt;
      TABI.RAILpending = updateChunks(x, z, 2) || 0;
      RIDE.update(dt);
      if (RIDE.leaving) {
        const lv = RIDE.leaving; lv.t += dt;
        lv.v = Math.min(vmaxOf(lv.l), lv.v + (ACC[lv.l.kind] || 0.8) * dt);
        if (lv.t > 4) lv.G += lv.v * dt * lv.dir;
        if (lv.t > 40) RIDE.leaving = null;
      }
    },
    // W.draw の extra から
    draw(cam, vis, hideRide) {
      // てつどう の ない じだい（じょうもん など）の ちいき では せんろ と でんしゃ を ださない
      const noRail = (mx, my) => { const d = WORLD.areaAtM(mx, my), e = d && WORLD.eraOf(d); return !!(e && e.noRails); };
      for (const e of chunks.values()) {
        if (!e.mesh) continue;
        if (noRail(e.cx, e.cy)) continue;
        const [x, z] = GEO.mToW(e.cx, e.cy);
        if (vis(x, z, 260, 4200) < 0) continue;
        ENG.draw(e.mesh, GEO.anchor(e.a));
      }
      // まわり を はしる でんしゃ
      const [mx, my] = GEO.wToM(cam[0], cam[2]), k = GEO.o.k, R = 3500 / k;
      const list = [];
      for (const l of TABI.lines) {
        if (!l.segs) continue;
        let near = false;
        for (const sg of l.segs) { const b = sg.bb; if (mx > b[0] - R && mx < b[2] + R && my > b[1] - R && my < b[3] + R) { near = true; break; } }
        if (!near) continue;
        trainsAt(l, clock, 1, list); trainsAt(l, clock, -1, list);
      }
      for (const tr of list) {
        if (RIDE.on && tr.l === RIDE.l && tr.dir === RIDE.dir) continue;
        if (RIDE.leaving && tr.l === RIDE.leaving.l && tr.dir === RIDE.leaving.dir && Math.abs(tr.G - RIDE.leaving.G) < 3000) continue;
        const p = atG(tr.l, tr.G), [x, z] = GEO.mToW(p.mx, p.my);
        if (vis(x, z, 200, 3500) < 0) continue;
        if (noRail(p.mx, p.my)) continue;
        drawTrain(tr.l, tr.G, tr.dir, cam);
      }
      if (RIDE.on) { RIDE.cars = trainCars(RIDE.l, RIDE.G, RIDE.dir); if (!hideRide) for (const c of RIDE.cars) { ENG.draw(c.mesh, c.m); if (c.panto) ENG.draw(panto(), c.m); } }
      if (RIDE.leaving) drawTrain(RIDE.leaving.l, RIDE.leaving.G, RIDE.leaving.dir, cam);
    },
    ready() { return SEGS.length > 0; },
    floors: platFloors,
    clearChunks() { for (const e of chunks.values()) if (e.mesh) ENG.free(e.mesh); chunks.clear(); },
    // ちかく の でんしゃ（おと よう）
    nearTrains(x, z, r) {
      const [mx, my] = GEO.wToM(x, z), out = [];
      const list = [];
      for (const l of TABI.lines) { if (!l.segs) continue; trainsAt(l, clock, 1, list); trainsAt(l, clock, -1, list); }
      for (const tr of list) { const p = atG(tr.l, tr.G); const d = Math.hypot(p.mx - mx, p.my - my) * GEO.o.k; if (d < r) out.push({ tr, d }); }
      return out;
    },
    // えき の ばしょ（いちばん ちかい ホーム）
    stationXZ(sid) {
      const st = TABI.stations[sid];
      return GEO.toW(st.lat, st.lon);
    },
    chunks,
  };
})();

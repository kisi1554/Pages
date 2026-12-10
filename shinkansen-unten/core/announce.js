// 車内アナウンスの文。画面に出す文（text）と、読み上げ用の かなの文（speech）。
// 新幹線ふう: 始発で 列車名・行き先・停車駅、駅を出ると「次は」、手前で「まもなく」（乗りかえ・出口・その次の駅）。

const join = (a, sep = "、") => a.filter(Boolean).join(sep);

function transfers(st) {
  if (!st.transfers || !st.transfers.length) return { text: "", speech: "" };
  return {
    text: join(st.transfers.map(t => t.name)) + "は、お乗り換えです。",
    speech: join(st.transfers.map(t => t.kana)) + "は、おのりかえです。",
  };
}

export function announcement(route, kind, i) {
  const sts = route.stations;
  const st = sts[i];
  const last = sts[sts.length - 1];
  const isLast = i === sts.length - 1;
  const m = route.meta;
  const side = { text: "お出口は、左側です。", speech: "おでぐちは、ひだりがわです。" };
  switch (kind) {
    case "start": {
      const mid = sts.slice(1, -1);
      const stops = mid.length
        ? (mid.length > 8
          ? { text: `途中の停車駅は、${join(mid.slice(0, 4).map(s => s.name))}、ほか${mid.length - 4}駅です。`, speech: `とちゅうの ていしゃえきは、${join(mid.slice(0, 4).map(s => s.kana))}、ほか ${mid.length - 4}えきです。` }
          : { text: `途中の停車駅は、${join(mid.map(s => s.name))}です。`, speech: `とちゅうの ていしゃえきは、${join(mid.map(s => s.kana))}です。` })
        : { text: "途中、止まりません。", speech: "とちゅう、とまりません。" };
      return {
        text: `今日も、新幹線をご利用くださいまして、ありがとうございます。この電車は、${m.name}号、${last.name}行きです。${stops.text}`,
        speech: `きょうも、しんかんせんを ごりよう くださいまして、ありがとうございます。このでんしゃは、${m.kana}ごう、${last.kana}ゆきです。${stops.speech}`,
        chime: true,
      };
    }
    case "next":
      if (isLast) return { text: `次は、終点、${st.name}です。`, speech: `つぎは、しゅうてん、${st.kana}です。`, chime: true };
      return { text: `次は、${st.name}に止まります。`, speech: `つぎは、${st.kana}に とまります。`, chime: true };
    case "soon": {
      const tr = transfers(st);
      if (isLast) {
        return {
          text: `まもなく、終点、${st.name}です。${tr.text}${side.text}お忘れ物のないよう、ご注意ください。`,
          speech: `まもなく、しゅうてん、${st.kana}です。${tr.speech}${side.speech}おわすれものの ないよう、ごちゅうい ください。`,
          chime: true,
        };
      }
      const nx = sts[i + 1];
      return {
        text: `まもなく、${st.name}です。${tr.text}${side.text}${st.name}を出ますと、次は${nx.name}に止まります。`,
        speech: `まもなく、${st.kana}です。${tr.speech}${side.speech}${st.kana}を でますと、つぎは ${nx.kana}に とまります。`,
        chime: true,
      };
    }
    case "arrive":
      return {
        text: `${st.name}、${st.name}です。ご乗車、ありがとうございました。`,
        speech: `${st.kana}、${st.kana}です。ごじょうしゃ、ありがとうございました。`,
      };
    case "overtake":
      return {
        text: "この駅で、後から来る列車の、通過を待ちます。発車まで、しばらくお待ちください。",
        speech: "このえきで、あとから くる れっしゃの、つうかを まちます。はっしゃまで、しばらく おまちください。",
      };
    default:
      return null;
  }
}

/** 「まもなく」を流す 停止位置までの距離 (m)。新幹線は 3〜4分前（速さで かわる） */
export function soonDistance(route, i) {
  const gap = i > 0 ? route.stations[i].stop - route.stations[i - 1].stop : 10000;
  return Math.min(9000, gap * 0.45);
}

export const NEXT_AFTER = 600;

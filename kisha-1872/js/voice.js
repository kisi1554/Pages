'use strict';
// こえ（ブラウザの よみあげ。おんせい ファイルは つかわない）
// who: narrator / conductor / staff / kid / woman / man / foreigner

const VOICE_ROLE = {
  narrator: { pitch: 1.05, rate: 0.95 },
  conductor: { pitch: 0.8, rate: 0.9 },
  staff: { pitch: 0.75, rate: 0.85 },
  kid: { pitch: 1.6, rate: 1.05 },
  woman: { pitch: 1.35, rate: 1.0 },
  man: { pitch: 0.85, rate: 0.95 },
  foreigner: { pitch: 0.95, rate: 0.85 },
};

const Voice = {
  on: true,
  ok: typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined',
  voice: null,
  busyUntil: 0,
  pick() {
    if (!this.ok) return null;
    const vs = speechSynthesis.getVoices() || [];
    this.voice = vs.find((v) => /^ja/i.test(v.lang) && /kyoko|otoya|google|haruka|nanami/i.test(v.name)) || vs.find((v) => /^ja/i.test(v.lang)) || null;
    return this.voice;
  },
  // さいしょの タップの なかで よぶ（iPhone は これが ないと しゃべらない）
  unlock() {
    if (!this.ok) return;
    try { const u = new SpeechSynthesisUtterance(''); u.volume = 0; speechSynthesis.speak(u); } catch (e) { /* なにも しない */ }
    this.pick();
  },
  // ふりがなの html → よみ（かな）だけの ぶん
  plain(html) {
    return String(html)
      .replace(/<rt>(.*?)<\/rt>/g, '\u0001$1\u0002')
      .replace(/<ruby>[^\u0001]*\u0001([^\u0002]*)\u0002<\/ruby>/g, '$1')
      .replace(/\{([^|}]+)\|([^}]+)\}/g, '$2')
      .replace(/<br\s*\/?>/g, '。')
      .replace(/<[^>]+>/g, '')
      .replace(/[\u0001\u0002]/g, '')
      .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
      .replace(/。+/g, '。')
      .replace(/\s+/g, ' ')
      .trim();
  },
  // prio: 1 = いまの こえを とめて しゃべる、0 = しゃべって いなければ しゃべる
  say(text, who = 'narrator', prio = 1) {
    if (!this.on || !this.ok || !text) return false;
    if (!this.voice) this.pick();
    if (!this.voice) return false; // にほんごの こえが ない きかいでは しゃべらない
    const busy = speechSynthesis.speaking || performance.now() < this.busyUntil;
    if (!prio && busy) return false;
    try {
      if (prio) speechSynthesis.cancel();
      const t = this.plain(text);
      const u = new SpeechSynthesisUtterance(t);
      const r = VOICE_ROLE[who] || VOICE_ROLE.narrator;
      u.lang = 'ja-JP'; u.voice = this.voice; u.pitch = r.pitch; u.rate = r.rate; u.volume = 1;
      speechSynthesis.speak(u);
      this.busyUntil = performance.now() + Math.min(12000, 400 + t.length * 160);
      return true;
    } catch (e) { return false; }
  },
  stop() { if (this.ok) try { speechSynthesis.cancel(); } catch (e) { /* なにも しない */ } this.busyUntil = 0; },
};
if (Voice.ok) { try { speechSynthesis.onvoiceschanged = () => Voice.pick(); } catch (e) { /* なにも しない */ } }

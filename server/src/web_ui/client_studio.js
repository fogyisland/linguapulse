/* ==========================================================================
   LinguaPulse Cloud Portal — studio scripts
   Waveform canvas, dictation alignment, keyboard shortcuts, Web Speech mic,
   score ring & radar rendering. Requires client_core.js to be loaded first.
   ========================================================================== */

/* ---------- Waveform canvas (idle / playback / microphone) ---------- */
class Wave {
  constructor(canvas, bars) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
    this.bars = bars;
    this.mode = 'idle';
    this.t = 0;
    this.freq = null;
    this.raf = 0;
    this.resize();
  }
  resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = this.c.clientWidth || 320;
    const h = this.c.clientHeight || 56;
    this.c.width = Math.round(w * dpr);
    this.c.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = w;
    this.h = h;
    this.draw();
  }
  setMode(mode) {
    if (this.mode === mode) return;
    this.mode = mode;
    cancelAnimationFrame(this.raf);
    if (mode === 'idle') { this.draw(); return; }
    const tick = () => {
      this.t += 0.09;
      this.draw();
      if (this.mode !== 'idle') this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
  barHeight(i) {
    const n = this.bars;
    const bell = 0.35 + 0.65 * Math.sin((Math.PI * (i + 0.5)) / n);
    if (this.mode === 'play') {
      const wob = 0.5 + 0.5 * Math.sin(this.t * 2.1 + i * 0.55) * Math.cos(this.t * 1.3 + i * 0.21);
      return 4 + 40 * bell * (0.25 + 0.75 * wob);
    }
    if (this.mode === 'mic' && this.freq) {
      const bin = Math.min(this.freq.length - 1, Math.floor((i / n) * this.freq.length * 0.7));
      return 3 + (this.freq[bin] / 255) * 46 * (0.5 + 0.5 * bell);
    }
    return 5 + (i % 5) * 2.2;
  }
  draw() {
    const { ctx, w, h, bars } = this;
    ctx.clearRect(0, 0, w, h);
    const gap = w / bars;
    const bw = Math.max(2, gap * 0.55);
    for (let i = 0; i < bars; i++) {
      const bh = Math.min(h, this.barHeight(i));
      const x = i * gap + (gap - bw) / 2;
      const y = (h - bh) / 2;
      if (this.mode === 'idle') ctx.fillStyle = 'rgba(255,255,255,0.22)';
      else {
        const g = ctx.createLinearGradient(0, y, 0, y + bh);
        g.addColorStop(0, '#7dd3fc');
        g.addColorStop(1, this.mode === 'mic' ? '#34d399' : '#38bdf8');
        ctx.fillStyle = g;
      }
      ctx.beginPath();
      ctx.roundRect(x, y, bw, bh, bw / 2);
      ctx.fill();
    }
  }
}
let dicWave = null;
let spkWave = null;

/* ---------- Lesson rendering ---------- */
function currentLesson() {
  return state.lessons[state.currentIdx] || null;
}

function renderActiveLesson() {
  const l = currentLesson();
  if (!l) return;
  $id('dicMeta').textContent = l.difficulty + ' · ' + l.category + ' · 第 ' + (state.currentIdx + 1) + ' 句';
  $id('dicTrans').textContent = l.translation;
  $id('dicOrig').textContent = l.text;
  const scrambleBox = $id('dicScrambleBox');
  if (scrambleBox) {
    scrambleBox.hidden = true;
    scrambleBox.innerHTML = '';
  }
  if (typeof renderWordbook === 'function') renderWordbook();
  $id('dicIpa').textContent = l.ipa || '';
  $id('dicOrig').style.display = state.showOrig ? 'block' : 'none';
  $id('dicIpa').style.display = state.showOrig && l.ipa ? 'block' : 'none';
  $id('origBtn').textContent = state.showOrig ? '隐藏原文' : '原文';

  $id('dicCues').innerHTML = (!l.cues || l.cues.length === 0)
    ? '<div class="empty-state">该句暂无预设连读解析。</div>'
    : l.cues.map((c) =>
        '<div class="cue-item"><div><strong>' + esc(c.phrase) + '</strong> <span class="ipa">' + esc(c.ipa) + '</span> · <span class="muted">' + esc(c.type) + '</span></div>' +
        '<div class="muted" style="margin-top:4px;">' + esc(c.explanation) + '</div></div>').join('');

  $id('spkMeta').textContent = l.difficulty + ' · ' + l.category;
  $id('spkText').textContent = l.text;
  $id('spkIpa').textContent = l.ipa || '';
  $id('spkTrans').textContent = l.translation;
  renderContinueCard();
}

/* ---------- Speech synthesis ---------- */
let cachedEnglishVoice = null;
let cachedEnglishVoiceKey = '';
function resolveEnglishVoice(configuredName) {
  if (!('speechSynthesis' in window)) return null;
  const voiceName =
    configuredName !== undefined && configuredName !== null
      ? String(configuredName).trim()
      : (typeof voiceNameForScene === 'function' ? voiceNameForScene('reading') : '');
  const cacheKey = voiceName || '__auto__';
  if (cachedEnglishVoice && cachedEnglishVoiceKey === cacheKey) return cachedEnglishVoice;
  const voices = window.speechSynthesis.getVoices();
  let picked =
    typeof findBrowserVoiceByName === 'function'
      ? findBrowserVoiceByName(voiceName)
      : null;
  if (!picked) {
    picked =
      voices.find((v) => /^en-(US|GB)/i.test(v.lang) && /natural|neural|online|google/i.test(v.name)) ||
      voices.find((v) => /^en-(US|GB)/i.test(v.lang)) ||
      null;
  }
  cachedEnglishVoice = picked;
  cachedEnglishVoiceKey = cacheKey;
  return picked;
}
if ('speechSynthesis' in window && typeof window.speechSynthesis.addEventListener === 'function') {
  window.speechSynthesis.addEventListener('voiceschanged', () => {
    cachedEnglishVoice = null;
    cachedEnglishVoiceKey = '';
    resolveEnglishVoice();
  });
}

function setSpeed(rate) {
  state.speed = rate;
  document.querySelectorAll('#dicSpeedSeg button').forEach((b) => {
    const active = Number(b.dataset.rate) === rate;
    b.classList.toggle('active', active);
    b.setAttribute('aria-pressed', String(active));
  });
  if (state.isSpeaking) speakCurrent(rate);
}

function toggleSpeak() {
  if (state.isSpeaking) { stopSpeak(); return; }
  speakCurrent(state.speed);
}

function toggleSlowSpeak() {
  if (state.isSpeaking && state.speed === 0.75) { stopSpeak(); return; }
  setSpeed(0.75);
  speakCurrent(0.75);
}

function speakCurrent(rate) {
  const l = currentLesson();
  if (!l) return;
  if (!('speechSynthesis' in window)) { toast('当前浏览器不支持语音合成，请使用 Edge TTS 或手机端', 'warn'); return; }
  if (typeof rate !== 'number') rate = state.speed;
  state.speed = rate;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(l.text);
  utter.lang = 'en-US';
  utter.rate = rate;
  utter.pitch = 1;
  const scene = typeof voiceSceneForLesson === 'function' ? voiceSceneForLesson(l) : 'reading';
  const voice = resolveEnglishVoice(
    typeof voiceNameForScene === 'function' ? voiceNameForScene(scene) : '',
  );
  if (voice) {
    utter.voice = voice;
    // Keep the lang tag in sync with the assigned voice (a zh voice reading
    // English content must not advertise en-US to the engine).
    if (voice.lang) utter.lang = voice.lang;
  }
  utter.onstart = () => {
    state.isSpeaking = true;
    $id('playBtn').innerHTML = lpIcon('stop', 12) + ' 停止';
    dicWave.setMode('play');
    if (activeTab() === 'speaking') spkWave.setMode('play');
  };
  const finish = () => {
    state.isSpeaking = false;
    $id('playBtn').innerHTML = lpIcon('play', 13) + ' 朗读';
    dicWave.setMode('idle');
    spkWave.setMode('idle');
    if ($id('dicLoop').checked && activeTab() === 'dictation' && utter.okToLoop) {
      setTimeout(() => { if (activeTab() === 'dictation') speakCurrent(rate); }, 550);
    }
  };
  utter.okToLoop = true;
  utter.onend = finish;
  utter.onerror = finish;
  window.speechSynthesis.speak(utter);
}

function stopSpeak() {
  state.isSpeaking = false;
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  // The studios share the same speech engine as the story reader, so a
  // global stop also resets the reader's playback UI.
  if (typeof stopStorySpeech === 'function') stopStorySpeech();
  $id('playBtn').innerHTML = lpIcon('play', 13) + ' 朗读';
  if (dicWave) dicWave.setMode('idle');
  if (spkWave) spkWave.setMode('idle');
}

function toggleOrig() {
  state.showOrig = !state.showOrig;
  renderActiveLesson();
}

/* ---------- Word alignment (LCS) ---------- */
function normWords(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9'\s]/g, ' ').trim().split(/\s+/).filter(Boolean);
}

function alignWords(expected, actual) {
  const n = expected.length, m = actual.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = expected[i] === actual[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const raw = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (expected[i] === actual[j]) { raw.push({ t: 'match', w: expected[i] }); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { raw.push({ t: 'miss', w: expected[i] }); i++; }
    else { raw.push({ t: 'extra', w: actual[j] }); j++; }
  }
  while (i < n) raw.push({ t: 'miss', w: expected[i++] });
  while (j < m) raw.push({ t: 'extra', w: actual[j++] });
  const ops = [];
  for (let k = 0; k < raw.length; k++) {
    const cur = raw[k], next = raw[k + 1];
    if (cur.t === 'miss' && next && next.t === 'extra') { ops.push({ t: 'sub', exp: cur.w, got: next.w }); k++; }
    else if (cur.t === 'extra' && next && next.t === 'miss') { ops.push({ t: 'sub', exp: next.w, got: cur.w }); k++; }
    else ops.push(cur);
  }
  return ops;
}

function accuracyOf(ops, expectedCount) {
  const matched = ops.filter((o) => o.t === 'match').length;
  const extras = ops.filter((o) => o.t === 'extra').length;
  return expectedCount === 0 ? 0 : Math.round((matched / (expectedCount + extras)) * 100);
}

function opsToChips(ops) {
  const audioAttr = (word) => ' data-lp-click="speakWord" data-lp-args="' + lpJsonArgs([word]) + '" title="点击听发音"';
  return ops.map((o) => {
    if (o.t === 'match') return '<span class="chip chip-ok chip-audio"' + audioAttr(o.w) + '>' + esc(o.w) + '</span>';
    if (o.t === 'miss') return '<span class="chip chip-bad chip-audio"' + audioAttr(o.w) + ' title="漏听 · 点击听发音">' + esc(o.w) + '</span>';
    if (o.t === 'extra') return '<span class="chip chip-extra" title="多余">' + esc(o.w) + '</span>';
    return '<span class="chip chip-warn chip-audio"' + audioAttr(o.exp) + ' title="听错 · 点击听正确发音"><s>' + esc(o.got) + '</s><span class="arrow">→</span>' + esc(o.exp) + '</span>';
  }).join('');
}

/* ---------- Dictation ---------- */
function onDicInput() {
  if (!state.typingStart) state.typingStart = Date.now();
  updateDicStats();
  renderLiveChips();
}

function updateDicStats() {
  const words = normWords($id('dicInput').value).length;
  const mins = state.typingStart ? (Date.now() - state.typingStart) / 60000 : 0;
  const wpm = mins > 0.02 ? Math.round(words / mins) : 0;
  $id('dicStats').innerHTML = '<b>' + words + '</b> 词 · <b>' + wpm + '</b> WPM';
}

function renderLiveChips() {
  const l = currentLesson();
  if (!l) { $id('dicLive').innerHTML = ''; return; }
  const typed = normWords($id('dicInput').value);
  if (typed.length === 0) { $id('dicLive').innerHTML = ''; return; }
  const expected = normWords(l.text);
  const ops = alignWords(expected, typed);
  const shown = ops.filter((o) => o.t !== 'miss');
  const typedCount = shown.reduce((s, o) => s + (o.t === 'sub' ? 1 : 1), 0);
  const remaining = Math.max(0, expected.length - typedCount);
  $id('dicLive').innerHTML = shown.map((o) =>
    o.t === 'match' ? '<span class="chip chip-ok">' + esc(o.w) + '</span>'
      : '<span class="chip chip-warn">' + esc(o.got || o.w) + '</span>').join('') +
    (remaining > 0 ? '<span class="chip chip-idle">+' + remaining + '</span>' : '');
}

function showDicHint() {
  const l = currentLesson();
  if (!l) return;
  const expected = normWords(l.text);
  const typed = normWords($id('dicInput').value);
  const idx = typed.length < expected.length ? typed.length : 0;
  const w = expected[idx] || '';
  if (!w) return;
  $id('dicHint').textContent = '第 ' + (idx + 1) + ' 个词提示：' + w[0] + '＿'.repeat(Math.max(1, w.length - 1)) + '（' + w.length + ' 个字母）';
}

async function submitDictation() {
  const l = currentLesson();
  if (!l) return;
  const input = $id('dicInput').value.trim();
  if (!input) { toast('请先输入你听到的内容', 'warn'); $id('dicInput').focus(); return; }
  const expected = normWords(l.text);
  const ops = alignWords(expected, normWords(input));
  const acc = accuracyOf(ops, expected.length);
  stopSpeak();
  state.showOrig = true;
  renderActiveLesson();
  const matched = ops.filter((o) => o.t === 'match').length;
  const missed = ops.filter((o) => o.t === 'miss').length;
  const wrong = ops.filter((o) => o.t === 'sub').length;
  const verdict = acc >= 90 ? '精听大师：几乎完美复现。' : acc >= 80 ? '达标：可进入口音评测巩固输出。' : acc >= 60 ? '接近了，重点回听标红的词。' : '建议用 0.75x 慢速再听一遍，注意连读弱读。';
  $id('dicResult').innerHTML =
    '<div class="result-summary">' +
      '<div class="result-score" style="color:' + scoreColor(acc) + '">' + acc + '</div>' +
      '<div><div class="result-label">听写准确率</div><div class="small muted">正确 ' + matched + ' · 听错 ' + wrong + ' · 漏听 ' + missed + '</div></div>' +
      '<span class="pill" style="margin-left:auto;">' + verdict + '</span>' +
    '</div>' +
    '<div class="diff-wrap">' + opsToChips(ops) + '</div>';
  recordWordbookMistakes(ops);
  if (state.token) {
    const btn = $id('submitDicBtn');
    setLoading(btn, true);
    try {
      await uploadAttempt({
        clientAttemptId: 'web_dic_' + Date.now(),
        sentenceId: l.id,
        mode: 'dictation',
        difficulty: l.difficulty,
        overallScore: acc,
        accuracyScore: acc,
        referenceText: l.text,
        recognizedText: input,
        localDate: todayKey(),
      });
    } finally {
      setLoading(btn, false);
    }
  } else {
    toast('登录后可将训练记录同步到云端档案', 'info');
  }
}

/* ---------- Speaking: Web Speech + microphone level ---------- */
let recognition = null;
let isListeningMic = false;
let micAudio = null;
let micStream = null;
let micTimer = 0;
let micStartedAt = 0;

async function startMicMeter() {
  try {
    micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    const source = ctx.createMediaStreamSource(micStream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    analyser.smoothingTimeConstant = 0.75;
    source.connect(analyser);
    micAudio = { ctx, analyser, data: new Uint8Array(analyser.frequencyBinCount) };
    spkWave.freq = micAudio.data;
    spkWave.setMode('mic');
    const loop = () => {
      if (!micAudio) return;
      micAudio.analyser.getByteFrequencyData(micAudio.data);
      let sum = 0;
      for (let i = 0; i < micAudio.data.length; i++) sum += micAudio.data[i];
      $id('spkLevel').style.width = Math.min(100, (sum / micAudio.data.length) * 1.8) + '%';
      requestAnimationFrame(loop);
    };
    loop();
  } catch (err) {
    toast('无法访问麦克风电平：' + (err.message || err), 'warn');
  }
}

function stopMicMeter() {
  if (micAudio) { micAudio.ctx.close().catch(() => undefined); micAudio = null; }
  if (micStream) { micStream.getTracks().forEach((t) => t.stop()); micStream = null; }
  $id('spkLevel').style.width = '0%';
  spkWave.setMode('idle');
}

function startMicTimer() {
  micStartedAt = Date.now();
  $id('spkTimer').textContent = '00:00';
  micTimer = setInterval(() => {
    const s = Math.floor((Date.now() - micStartedAt) / 1000);
    $id('spkTimer').textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }, 500);
}

function setMicUi(listening) {
  isListeningMic = listening;
  const btn = $id('micBtn');
  btn.innerHTML = listening ? lpIcon('stop', 13) + ' 停止并填入' : lpIcon('mic', 14) + ' 开始跟读';
  btn.classList.toggle('recording', listening);
}

async function toggleWebSpeech() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (isListeningMic && recognition) { recognition.stop(); return; }
  if (!SR) {
    toast('当前浏览器不支持 Web Speech 识别，可直接输入文本或点击「模拟高分跟读」', 'warn', 5000);
    $id('spkInput').focus();
    return;
  }
  await startMicMeter();
  recognition = new SR();
  recognition.lang = 'en-US';
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;
  setMicUi(true);
  startMicTimer();
  recognition.onresult = (e) => {
    let transcript = '';
    for (let i = 0; i < e.results.length; i++) transcript += e.results[i][0].transcript + ' ';
    $id('spkInput').value = transcript.trim();
  };
  recognition.onerror = (e) => {
    if (e.error === 'not-allowed') toast('麦克风权限被拒绝，请在浏览器地址栏允许访问', 'err', 5000);
    else if (e.error !== 'aborted' && e.error !== 'no-speech') toast('识别中断：' + e.error, 'warn');
  };
  recognition.onend = () => {
    clearInterval(micTimer);
    stopMicMeter();
    setMicUi(false);
    const durationMs = Math.max(1000, Date.now() - micStartedAt);
    $id('spkTimer').textContent = '时长 ' + (durationMs / 1000).toFixed(1) + 's';
    if ($id('spkInput').value.trim()) submitSpeaking();
  };
  try {
    recognition.start();
  } catch (err) {
    clearInterval(micTimer);
    stopMicMeter();
    setMicUi(false);
    toast('无法启动识别：' + err.message, 'err');
  }
}

function simulateSpeaking() {
  const l = currentLesson();
  if (!l) return;
  $id('spkInput').value = l.text;
  submitSpeaking();
}

async function submitSpeaking() {
  const l = currentLesson();
  if (!l) return;
  const spoken = $id('spkInput').value.trim();
  if (!spoken) { setStatus('请先跟读或输入朗读文本', true, 'spkStatus'); return; }
  const btn = $id('submitSpkBtn');
  setLoading(btn, true);
  setStatus('正在提交云端音素级评测…', false, 'spkStatus');
  try {
    const data = await api('/api/assess/speaking', {
      method: 'POST',
      body: {
        sentenceId: l.id,
        referenceText: l.text,
        spokenText: spoken,
        difficulty: l.difficulty,
        durationMs: micStartedAt ? Math.max(1000, Date.now() - micStartedAt) : 2400,
        localDate: todayKey(),
      },
    });
    renderSpeakingReport(data.assessment);
    setStatus('', false, 'spkStatus');
    if (data.level) {
      applyLevelView(data.level);
      fetchLevelAndHistory();
    }
  } catch (err) {
    setStatus(err.message, true, 'spkStatus');
  } finally {
    setLoading(btn, false);
  }
}

/* ---------- Score visuals ---------- */
function ringHtml(score, label) {
  const r = 56, c = 2 * Math.PI * r, pct = clamp(score, 0, 100);
  const color = scoreColor(score);
  return '<div class="ring-wrap"><svg width="132" height="132" viewBox="0 0 132 132">' +
    '<circle class="ring-track" cx="66" cy="66" r="' + r + '" fill="none" stroke-width="10"/>' +
    '<circle class="ring-val" cx="66" cy="66" r="' + r + '" fill="none" stroke-width="10" stroke="' + color + '" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + c.toFixed(1) + '" data-off="' + (c * (1 - pct / 100)).toFixed(1) + '"/></svg>' +
    '<div class="ring-center"><div><div class="n" style="color:' + color + '">' + Math.round(score) + '</div><div class="t">' + esc(label) + '</div></div></div></div>';
}

function radarHtml(a) {
  const axes = [['准确', a.accuracyScore], ['流利', a.fluencyScore], ['完整', a.completenessScore], ['韵律', a.prosodyScore]];
  const cx = 90, cy = 92, R = 64;
  const pt = (i, ratio) => {
    const ang = -Math.PI / 2 + (i * 2 * Math.PI) / axes.length;
    return [cx + Math.cos(ang) * R * ratio, cy + Math.sin(ang) * R * ratio];
  };
  const poly = (ratio) => axes.map((_, i) => pt(i, ratio).map((v) => v.toFixed(1)).join(',')).join(' ');
  const dataPts = axes.map(([, v], i) => pt(i, clamp(Number(v) || 0, 0, 100) / 100));
  return '<div class="radar-wrap"><svg viewBox="0 0 180 184">' +
    [0.25, 0.5, 0.75, 1].map((r) => '<polygon class="grid" points="' + poly(r) + '"/>').join('') +
    axes.map((_, i) => { const [x, y] = pt(i, 1); return '<line x1="' + cx + '" y1="' + cy + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '"/>'; }).join('') +
    '<polygon class="data" points="' + dataPts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ') + '"/>' +
    dataPts.map((p) => '<circle class="dot" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3"/>').join('') +
    axes.map(([name], i) => { const [x, y] = pt(i, 1.22); return '<text x="' + x.toFixed(1) + '" y="' + (y + 3).toFixed(1) + '" text-anchor="middle">' + name + '</text>'; }).join('') +
    '</svg></div>';
}

let selectedWordIdx = -1;
function showPhonemes(idx) {
  selectedWordIdx = selectedWordIdx === idx ? -1 : idx;
  const a = window.__lastAssessment;
  const panel = $id('phonemePanel');
  if (!a || !panel) return;
  document.querySelectorAll('#spkReport .word-chip').forEach((el, i) => el.style.outline = i === selectedWordIdx ? '2px solid var(--indigo)' : 'none');
  const w = (a.words || [])[selectedWordIdx];
  if (!w) { panel.innerHTML = ''; return; }
  const phonemes = w.phonemes || [];
  panel.innerHTML = '<div class="row between"><div><strong>' + esc(w.word) + '</strong> <span class="muted small">' + Math.round(w.accuracyScore) + ' 分</span></div>' +
    '<button type="button" class="btn-outline btn-sm" data-lp-click="speakWord" data-lp-args="' + lpJsonArgs([w.word]) + '">' + lpIcon('speaker', 14) + ' 听标准发音</button></div>' +
    '<div class="diff-wrap" style="margin-top:8px;">' +
    (phonemes.length
      ? phonemes.map((p) => '<span class="chip ' + scoreChip(p.accuracyScore) + '" style="font-family:ui-monospace,monospace;">' + esc(p.symbol) + ' ' + Math.round(p.accuracyScore) + '</span>').join('')
      : '<span class="muted small">该词暂无音素级数据：本地/服务端评分不做音素拆解，配置云端评测（Azure 等）后可获得完整音素诊断。</span>') +
    '</div>' +
    '<div class="small muted" style="margin-top:6px;">' + (w.errorType ? '问题类型：' + esc(w.errorType) : '发音基本到位，可对比示范朗读微调。') + '</div>';
}

function renderSpeakingReport(a) {
  window.__lastAssessment = a;
  selectedWordIdx = -1;
  const words = a.words || [];
  const bars = [['准确度', a.accuracyScore], ['流利度', a.fluencyScore], ['完整度', a.completenessScore], ['韵律语调', a.prosodyScore]]
    .map(([lbl, v]) => barRow(lbl, v, 64)).join('');
  const chips = words.map((w, i) =>
    '<span class="chip chip-click ' + scoreChip(w.accuracyScore) + ' word-chip" data-lp-click="showPhonemes" data-lp-args="' + lpJsonArgs([i]) + '" title="点击查看音素">' +
    esc(w.word) + ' <span class="muted" style="font-weight:600;">' + Math.round(w.accuracyScore) + '</span></span>').join('');
  $id('spkReport').innerHTML =
    '<div class="row" style="gap:16px; align-items:center; margin-bottom:14px;">' +
      ringHtml(a.overallScore, '总分') +
      '<div style="flex:1; min-width:200px;">' + bars + '</div>' +
      radarHtml(a) +
    '</div>' +
    '<div class="row between" style="margin-bottom:4px;"><span style="font-weight:800; font-size:13px;">逐词评分（点击单词展开音素）</span>' +
      '<span class="pill">匹配 ' + a.matchedWords + '/' + a.totalWords + ' 词</span></div>' +
    '<div class="diff-wrap">' + (chips || '<span class="muted small">未识别到单词。</span>') + '</div>' +
    '<div class="phoneme-panel" id="phonemePanel"></div>' +
    (a.coachingTip ? '<div class="callout tip" style="margin-top:12px;">' + lpIcon('bulb', 14) + ' ' + esc(a.coachingTip) + '</div>' : '');
  animateBars($id('spkReport'));
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const ring = $id('spkReport').querySelector('.ring-val');
    if (ring) ring.style.strokeDashoffset = ring.dataset.off;
  }));
}

/* ---------- Keyboard shortcuts ---------- */
function onKeydown(e) {
  // Modal dialogs own the keyboard while open: Tab cycles inside, Esc closes.
  if (e.key === 'Tab' && typeof lpTrapDialogTab === 'function' && lpTrapDialogTab(e)) return;
  if (e.key === 'Escape' && typeof settleLpConfirm === 'function') {
    const confirmOverlay = $id('lpConfirmOverlay');
    if (confirmOverlay && !confirmOverlay.hidden) { settleLpConfirm(false); return; }
  }
  
  if (e.key === 'Escape' && typeof closeUserMenu === 'function') {
    const userMenuPop = $id('userMenuPop');
    if (userMenuPop && !userMenuPop.hidden) { closeUserMenu(true); return; }
  }
  if (e.key === 'Escape' && typeof closeAdminModal === 'function') {
    const adminOverlay = $id('adminModal');
    if (adminOverlay && !adminOverlay.hidden) { closeAdminModal(); return; }
  }
  if (e.key === 'Escape' && typeof closeStoryEditor === 'function') {
    const overlay = $id('storyEditOverlay');
    if (overlay && !overlay.hidden) { closeStoryEditor(); return; }
  }
  if (typeof lpOpenDialog === 'function' && lpOpenDialog()) return;
  const tag = (e.target && e.target.tagName) || '';
  const inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    if (document.activeElement === $id('dicInput')) { e.preventDefault(); submitDictation(); }
    else if (document.activeElement === $id('spkInput')) { e.preventDefault(); submitSpeaking(); }
    return;
  }
  if (inField || e.ctrlKey || e.metaKey || e.altKey) return;
  const tab = activeTab();
  if (tab === 'stories' && typeof resourceState !== 'undefined' && resourceState.stories.current) {
    if (e.key === 'ArrowRight') { e.preventDefault(); storyNextPage(); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); storyPrevPage(); return; }
    if (e.code === 'Space') { e.preventDefault(); playStorySentence(resourceState.stories.sentenceIdx); return; }
    if (e.key.toLowerCase() === 't') { e.preventDefault(); toggleStoryTranslation(); return; }
  }
  const studio = tab === 'dictation' || tab === 'speaking';
  if (e.code === 'Space' && studio) { e.preventDefault(); toggleSpeak(); }
  else if (e.key === 'ArrowRight' && studio) { e.preventDefault(); nextLesson(); }
  else if (e.key === 'ArrowLeft' && studio) { e.preventDefault(); prevLesson(); }
  else if (e.key.toLowerCase() === 'h' && tab === 'dictation') showDicHint();
  else if (e.key.toLowerCase() === 'o' && tab === 'dictation') toggleOrig();
  else if (/^[0-9]$/.test(e.key)) {
    // 1-9 selects the first nine tabs, 0 selects the tenth.
    const index = e.key === '0' ? 9 : Number(e.key) - 1;
    if (index < TAB_ORDER.length) switchTabByName(TAB_ORDER[index]);
  }
}

/* Bootstrap lives in client_boot.js, evaluated after every script module so
   top-level constants (resourceCache, resourceState…) are initialized before
   any loader runs. */

/* ---------- Sentence-building scramble chips (Earthworm-inspired) ---------- */
function toggleDicScramble() {
  const box = $id('dicScrambleBox');
  const l = currentLesson();
  if (!box || !l) return;
  if (!box.hidden) {
    box.hidden = true;
    return;
  }
  const tokens = String(l.text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const shuffled = tokens.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  box.innerHTML =
    '<div class="small muted" style="width:100%;margin-bottom:4px;">点击词块按语序拼句（可随时切回盲听输入）：</div>' +
    shuffled
      .map(
        (w, idx) =>
          '<button type="button" class="scramble-chip" data-idx="' +
          idx +
          '" data-lp-click="appendScrambleWord" data-lp-this data-lp-args="' + lpJsonArgs([w]) + '">' +
          esc(w) +
          '</button>',
      )
      .join('');
  box.hidden = false;
}

function appendScrambleWord(btn, word) {
  const input = $id('dicInput');
  if (!input) return;
  const cur = input.value.trim();
  input.value = cur ? cur + ' ' + word : word;
  if (btn) btn.disabled = true;
  if (typeof onDicInput === 'function') onDicInput();
}

/* ---------- Dictation mistake wordbook (Qwerty-Learner-inspired) ---------- */
const WORDBOOK_STORAGE_KEY = 'lp_wordbook_v1';
/* Local cache ceiling (the cloud copy holds up to 500). */
const WORDBOOK_LOCAL_MAX = 80;
/* Coalesces rapid dictation submissions into one wordbook PUT. */
const WORDBOOK_SYNC_DEBOUNCE_MS = 2000;
let wordbookSyncTimer = 0;

function loadWordbook() {
  try {
    const raw = JSON.parse(localStorage.getItem(WORDBOOK_STORAGE_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function saveWordbook(items) {
  try {
    localStorage.setItem(WORDBOOK_STORAGE_KEY, JSON.stringify(items.slice(0, WORDBOOK_LOCAL_MAX)));
  } catch {}
}

/** Best-effort cloud push: signed-in users only, failures never disturb UI. */
function queueWordbookSync() {
  if (!state.token) return;
  clearTimeout(wordbookSyncTimer);
  wordbookSyncTimer = setTimeout(() => {
    syncWordbookWithCloud().catch((err) => {
      console.warn('wordbook sync skipped:', err && err.message ? err.message : err);
    });
  }, WORDBOOK_SYNC_DEBOUNCE_MS);
}

/**
 * Pushes the local wordbook and adopts the server-merged copy. The server
 * merges per word (mistakes max / lastAt newer / mastered either), so this
 * is safe to call on every sign-in and from every device.
 */
async function syncWordbookWithCloud() {
  if (!state.token) return;
  const data = await api('/api/users/me/wordbook', {
    method: 'PUT',
    body: { words: loadWordbook() },
  });
  const view = data && data.wordbook;
  if (view && Array.isArray(view.words)) {
    saveWordbook(view.words.slice(0, WORDBOOK_LOCAL_MAX));
    renderWordbook();
  }
}

function recordWordbookMistakes(ops) {
  if (!Array.isArray(ops)) return;
  const missed = ops
    .filter((o) => (o.t === 'sub' || o.t === 'miss') && o.exp)
    .map((o) => String(o.exp).trim().toLowerCase())
    .filter((w) => w.length >= 2);
  if (!missed.length) return;
  const list = loadWordbook();
  const byWord = new Map(list.map((item) => [item.word, item]));
  const now = new Date().toISOString();
  for (const word of missed) {
    const existing = byWord.get(word);
    if (existing) {
      // Mastery is absorbing locally too: a re-missed mastered word just
      // bumps the counters, the cloud merge keeps it mastered either way.
      existing.mistakes = (existing.mistakes || 1) + 1;
      existing.lastAt = now;
    } else {
      byWord.set(word, { word, mistakes: 1, lastAt: now, mastered: false, masteredAt: '', dueDate: '' });
    }
    if (typeof fsrsScheduleLocalCard === 'function') {
      const card = fsrsScheduleLocalCard('wordbook:' + word, 0, {
        itemType: 'wordbook',
        label: word,
      });
      byWord.get(word).dueDate = card.dueDate;
    }
  }
  const next = [...byWord.values()].sort(
    (a, b) => (b.lastAt || '').localeCompare(a.lastAt || ''),
  );
  saveWordbook(next);
  renderWordbook();
  queueWordbookSync();
}

/** Marks one entry mastered instead of deleting it, so the state syncs. */
function markWordbookMastered(word) {
  const list = loadWordbook();
  const item = list.find((entry) => entry.word === word);
  if (!item) return;
  item.mastered = true;
  if (!item.masteredAt) item.masteredAt = new Date().toISOString();
  saveWordbook(list);
  renderWordbook();
  queueWordbookSync();
}

function removeWordbookItem(word) {
  const next = loadWordbook().filter((item) => item.word !== word);
  saveWordbook(next);
  renderWordbook();
  queueWordbookSync();
}

function speakWordbookEntry(word) {
  if (typeof speakWord === 'function') {
    speakWord(word);
    return;
  }
  if (window.speechSynthesis) {
    const u = new SpeechSynthesisUtterance(word);
    u.lang = 'en-US';
    window.speechSynthesis.speak(u);
  }
}

function renderWordbook() {
  const box = $id('dicWordbookBox');
  const countEl = $id('dicWordbookCount');
  if (!box) return;
  const list = loadWordbook();
  if (countEl) {
    const masteredCount = list.filter((item) => item.mastered).length;
    const summary = list.length ? list.length + ' 词' : '暂无';
    countEl.textContent = masteredCount
      ? summary + '（已掌握 ' + masteredCount + '）'
      : summary;
  }
  if (!list.length) {
    box.innerHTML =
      '<div class="empty-state" style="padding:12px;">当前暂无错词，提交听写后拼错的词会自动收录于此。</div>';
    return;
  }
  box.innerHTML = list
    .slice(0, 12)
    .map((item) => {
      const mastered = item.mastered === true;
      const actions = mastered
        ? '<button type="button" class="btn-ghost btn-sm" data-lp-click="speakWordbookEntry" data-lp-args="' + lpJsonArgs([item.word]) + '">朗读</button>'
        : '<button type="button" class="btn-ghost btn-sm" data-lp-click="speakWordbookEntry" data-lp-args="' + lpJsonArgs([item.word]) + '">朗读</button>' +
          '<button type="button" class="btn-outline btn-sm" data-lp-click="markWordbookMastered" data-lp-args="' + lpJsonArgs([item.word]) + '">已掌握</button>';
      return (
        '<div class="wordbook-item' + (mastered ? ' is-mastered' : '') + '">' +
          '<div><strong>' + esc(item.word) + '</strong>' +
            '<span class="small muted"> · 错 ' + (item.mistakes || 1) + ' 次' +
            (mastered ? ' · <span class="wordbook-mastered-pill">已掌握</span>' : '') +
            '</span></div>' +
          '<div class="row au-gap-8">' + actions + '</div>' +
        '</div>'
      );
    })
    .join('');
}

/* ==========================================================================
   LinguaPulse Cloud Portal — 生词本 workspace (/wordbook)

   Every word the learner missed in dictation or bookmarked in the word sprint
   lands in the shared wordbook (`lp_wordbook_v1`, synced per user through
   /api/users/me/wordbook). This workspace lists them with their dictionary
   entries, supports search / mastery / delete, a flash-card review pass and
   CSV / Anki export.
   Requires client_core.js + client_studio.js (wordbook storage helpers).
   ========================================================================== */

const wordbookViewState = {
  q: '',
  filter: 'all',
  items: [],
  entries: new Map(),
  loading: false,
  requestId: 0,
  reviewOpen: false,
  reviewQueue: [],
  reviewIndex: 0,
  reviewRevealed: false,
};

/** Adds one word to the wordbook (used by the word-list cards). */
function addWordToWordbook(word) {
  const target = String(word || '').trim();
  if (!target) return;
  if (typeof recordWordbookMistakes === 'function') {
    recordWordbookMistakes([{ t: 'sub', exp: target }]);
  }
  if (typeof toast === 'function') toast('已加入生词本：' + target, 'ok');
  if (typeof activeTab === 'function' && activeTab() === 'wordbook') {
    loadWordbookWorkspace();
  }
}

function wordbookFilteredItems() {
  const needle = wordbookViewState.q.trim().toLowerCase();
  return wordbookViewState.items.filter(function (item) {
    if (wordbookViewState.filter === 'learning' && item.mastered) return false;
    if (wordbookViewState.filter === 'mastered' && !item.mastered) return false;
    if (!needle) return true;
    const entry = wordbookViewState.entries.get(item.word);
    const meanings = entry
      ? (entry.translations || []).map(function (t) { return t.mean; }).join(' ')
      : '';
    return item.word.includes(needle) || meanings.includes(needle);
  });
}

function wordbookMeaningText(entry) {
  if (!entry || !Array.isArray(entry.translations) || !entry.translations.length) {
    return '暂无释义';
  }
  return entry.translations
    .slice(0, 2)
    .map(function (item) { return (item.pos ? item.pos + ' ' : '') + item.mean; })
    .join('；');
}

async function loadWordbookWorkspace() {
  const list = typeof loadWordbook === 'function' ? loadWordbook() : [];
  wordbookViewState.items = list;
  renderWordbookWorkspace();
  if (!list.length) return;
  const requestId = ++wordbookViewState.requestId;
  try {
    const data = await api('/api/wordlists/lookup', {
      method: 'POST',
      body: { words: list.map(function (item) { return item.word; }) },
    });
    if (requestId !== wordbookViewState.requestId) return;
    const entries = new Map();
    for (const entry of Array.isArray(data && data.items) ? data.items : []) {
      entries.set(String(entry.word || '').toLowerCase(), entry);
    }
    wordbookViewState.entries = entries;
    renderWordbookWorkspace();
  } catch (err) {
    console.warn('wordbook lookup failed:', err && err.message ? err.message : err);
  }
}

function wordbookRowHtml(item) {
  const entry = wordbookViewState.entries.get(item.word) || null;
  const due = item.dueDate ? '下次复习 ' + item.dueDate : '';
  return (
    '<article class="wordlist-entry" data-word="' + esc(item.word) + '">' +
      '<div class="wordlist-entry-head">' +
        '<div class="wordlist-entry-title">' +
          '<h4>' + esc(item.word) + '</h4>' +
          (entry && entry.phonetic
            ? '<span class="wordlist-phonetic">/' + esc(entry.phonetic) + '/</span>'
            : '<span class="small muted">无音标</span>') +
          (item.mastered ? '<span class="admin-status is-active">已掌握</span>' : '') +
        '</div>' +
        '<div class="admin-actions">' +
          '<button type="button" class="btn-ghost btn-sm" data-lp-click="speakWord" data-lp-args="' + lpJsonArgs([item.word]) + '">发音</button>' +
          '<button type="button" class="btn-outline btn-sm" data-lp-click="toggleWordbookMastered" data-lp-args="' + lpJsonArgs([item.word]) + '">' +
            (item.mastered ? '标为未掌握' : '标为已掌握') + '</button>' +
          '<button type="button" class="danger-btn btn-sm" data-lp-click="deleteWordbookWord" data-lp-args="' + lpJsonArgs([item.word]) + '">移除</button>' +
        '</div>' +
      '</div>' +
      '<ul class="wordlist-senses"><li><span>' + esc(wordbookMeaningText(entry)) + '</span></li></ul>' +
      '<div class="small muted">错误 ' + esc(String(item.mistakes || 0)) + ' 次' +
        (due ? ' · ' + esc(due) : '') +
        (item.lastAt ? ' · 最近 ' + esc(String(item.lastAt).slice(0, 10)) : '') + '</div>' +
    '</article>'
  );
}

function renderWordbookReview() {
  const box = $id('wordbookReviewBox');
  if (!box) return;
  if (!wordbookViewState.reviewOpen) {
    box.hidden = true;
    box.innerHTML = '';
    return;
  }
  box.hidden = false;
  const queue = wordbookViewState.reviewQueue;
  if (!queue.length) {
    box.innerHTML =
      '<div class="section-head"><h3>逐个复习</h3>' +
      '<button type="button" class="btn-ghost btn-sm" data-lp-click="closeWordbookReview">关闭</button></div>' +
      '<div class="empty-state">没有需要复习的生词（未掌握的词才会进入复习队列）。</div>';
    return;
  }
  const item = queue[wordbookViewState.reviewIndex];
  const entry = wordbookViewState.entries.get(item.word) || null;
  box.innerHTML =
    '<div class="section-head"><h3>逐个复习</h3>' +
      '<span class="small muted">' + esc(String(wordbookViewState.reviewIndex + 1)) + ' / ' + esc(String(queue.length)) + '</span>' +
      '<button type="button" class="btn-ghost btn-sm" data-lp-click="closeWordbookReview">关闭</button></div>' +
    '<div class="ws-word-main">' +
      '<h1 class="ws-word-title">' + esc(item.word) + '</h1>' +
      '<div class="ws-phonetics">' +
        (entry && entry.phonetic ? '<span>/' + esc(entry.phonetic) + '/</span>' : '<span class="muted">暂无音标</span>') +
      '</div>' +
    '</div>' +
    (wordbookViewState.reviewRevealed
      ? '<div class="ws-meaning-box"><div class="ws-meaning-row"><span>' + esc(wordbookMeaningText(entry)) + '</span></div>' +
        (entry && entry.phrases && entry.phrases.length
          ? '<div class="small muted au-mt-6">' +
            entry.phrases.slice(0, 4).map(function (p) { return esc(p.phrase + ' — ' + p.mean); }).join(' · ') +
            '</div>'
          : '') +
        '</div>'
      : '<button type="button" class="btn-primary btn-sm" data-lp-click="revealWordbookReview">显示释义</button>') +
    '<div class="row au-gap-8 au-mt-10">' +
      '<button type="button" class="ws-rate ws-rate-again" data-lp-click="rateWordbookReview" data-lp-args="[1]">忘记</button>' +
      '<button type="button" class="ws-rate ws-rate-hard" data-lp-click="rateWordbookReview" data-lp-args="[2]">模糊</button>' +
      '<button type="button" class="ws-rate ws-rate-good" data-lp-click="rateWordbookReview" data-lp-args="[3]">记住</button>' +
      '<button type="button" class="ws-rate ws-rate-easy" data-lp-click="rateWordbookReview" data-lp-args="[4]">已掌握</button>' +
    '</div>';
}

function renderWordbookWorkspace() {
  const box = $id('wordbookList');
  const stats = $id('wordbookStats');
  if (!box) return;
  const all = wordbookViewState.items;
  const mastered = all.filter(function (item) { return item.mastered; }).length;
  if (stats) {
    stats.innerHTML =
      '<div class="biz-kpi-grid">' +
        '<div class="biz-kpi"><span class="biz-kpi-label">生词总数</span><strong class="biz-kpi-value">' + esc(String(all.length)) + '</strong><span class="biz-kpi-note">上限 80（云端 500）</span></div>' +
        '<div class="biz-kpi"><span class="biz-kpi-label">待巩固</span><strong class="biz-kpi-value">' + esc(String(all.length - mastered)) + '</strong><span class="biz-kpi-note">未掌握</span></div>' +
        '<div class="biz-kpi"><span class="biz-kpi-label">已掌握</span><strong class="biz-kpi-value">' + esc(String(mastered)) + '</strong><span class="biz-kpi-note">不再进入复习队列</span></div>' +
      '</div>';
  }
  const items = wordbookFilteredItems();
  box.innerHTML = items.length
    ? items.map(wordbookRowHtml).join('')
    : '<div class="empty-state">' +
      (all.length
        ? '没有匹配的生词，换个关键词或筛选条件试试。'
        : '生词本还是空的。在「精听」听写答错、或在「速记 / 词表」点击收藏的单词会自动出现在这里。') +
      '</div>';
  const countEl = $id('wordbookCount');
  if (countEl) countEl.textContent = '共 ' + items.length + ' / ' + all.length + ' 词';
  renderWordbookReview();
}

function applyWordbookSearch() {
  const input = $id('wordbookSearch');
  wordbookViewState.q = input ? String(input.value || '').trim() : '';
  renderWordbookWorkspace();
}

function setWordbookFilter(filter) {
  wordbookViewState.filter = ['all', 'learning', 'mastered'].includes(filter) ? filter : 'all';
  for (const btn of document.querySelectorAll('#wordbookFilterSeg button')) {
    btn.classList.toggle('active', btn.dataset.filter === wordbookViewState.filter);
  }
  renderWordbookWorkspace();
}

function toggleWordbookMastered(word) {
  if (typeof markWordbookMastered !== 'function') return;
  const item = wordbookViewState.items.find(function (entry) { return entry.word === word; });
  if (!item) return;
  if (item.mastered) {
    // Re-open a mastered word: the storage helper only marks, so flip it here.
    const list = loadWordbook();
    const target = list.find(function (entry) { return entry.word === word; });
    if (target) {
      target.mastered = false;
      target.masteredAt = '';
      saveWordbook(list);
      if (typeof queueWordbookSync === 'function') queueWordbookSync();
    }
  } else {
    markWordbookMastered(word);
  }
  loadWordbookWorkspace();
}

function deleteWordbookWord(word) {
  if (typeof removeWordbookItem !== 'function') return;
  removeWordbookItem(word);
  loadWordbookWorkspace();
}

async function clearWordbookAll() {
  if (!wordbookViewState.items.length) return;
  const ok = await lpConfirm('清空生词本？该操作会同步到所有已登录设备。');
  if (!ok) return;
  saveWordbook([]);
  if (typeof queueWordbookSync === 'function') queueWordbookSync();
  if (typeof renderWordbook === 'function') renderWordbook();
  loadWordbookWorkspace();
}

function startWordbookReview() {
  const queue = wordbookViewState.items.filter(function (item) { return !item.mastered; });
  wordbookViewState.reviewQueue = queue;
  wordbookViewState.reviewIndex = 0;
  wordbookViewState.reviewRevealed = false;
  wordbookViewState.reviewOpen = true;
  renderWordbookReview();
  const box = $id('wordbookReviewBox');
  if (box && box.scrollIntoView) box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function closeWordbookReview() {
  wordbookViewState.reviewOpen = false;
  renderWordbookReview();
}

function revealWordbookReview() {
  wordbookViewState.reviewRevealed = true;
  renderWordbookReview();
}

function rateWordbookReview(rating) {
  const queue = wordbookViewState.reviewQueue;
  const item = queue[wordbookViewState.reviewIndex];
  if (!item) return;
  const scoreMap = { 1: 0, 2: 40, 3: 85, 4: 98 };
  if (typeof fsrsScheduleLocalCard === 'function') {
    fsrsScheduleLocalCard('wordbook:' + item.word, scoreMap[rating] ?? 85, {
      itemType: 'wordbook',
      label: item.word,
    });
  }
  if (rating === 4 && typeof markWordbookMastered === 'function') {
    markWordbookMastered(item.word);
  }
  const next = wordbookViewState.reviewIndex + 1;
  if (next >= queue.length) {
    wordbookViewState.reviewOpen = false;
    if (typeof toast === 'function') toast('本轮复习完成', 'ok');
    loadWordbookWorkspace();
    return;
  }
  wordbookViewState.reviewIndex = next;
  wordbookViewState.reviewRevealed = false;
  loadWordbookWorkspace();
}

/** Builds a download for the currently filtered words. */
function exportWordbook(format) {
  const items = wordbookFilteredItems();
  if (!items.length) {
    toast('没有可导出的生词', 'warn');
    return;
  }
  const rows = items.map(function (item) {
    const entry = wordbookViewState.entries.get(item.word) || null;
    return {
      word: item.word,
      phonetic: entry && entry.phonetic ? entry.phonetic : '',
      meaning: wordbookMeaningText(entry),
      phrases: entry && entry.phrases
        ? entry.phrases.map(function (p) { return p.phrase + ' = ' + p.mean; }).join('；')
        : '',
      mistakes: item.mistakes || 0,
    };
  });
  let text;
  let filename;
  let mime;
  if (format === 'anki') {
    text = rows
      .map(function (row) {
        return [
          row.word + (row.phonetic ? ' /' + row.phonetic + '/' : ''),
          row.meaning + (row.phrases ? '\n' + row.phrases : ''),
        ].join('\t');
      })
      .join('\r\n');
    filename = 'linguapulse-wordbook-anki.tsv';
    mime = 'text/tab-separated-values;charset=utf-8';
  } else {
    const cell = function (value) {
      const raw = String(value === undefined || value === null ? '' : value);
      return /[",\r\n]/.test(raw) ? '"' + raw.replace(/"/g, '""') + '"' : raw;
    };
    text =
      '\uFEFF' +
      [['单词', '音标', '释义', '词组', '错误次数'].join(',')]
        .concat(rows.map(function (row) {
          return [row.word, row.phonetic, row.meaning, row.phrases, row.mistakes].map(cell).join(',');
        }))
        .join('\r\n');
    filename = 'linguapulse-wordbook.csv';
    mime = 'text/csv;charset=utf-8';
  }
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  toast('已导出 ' + rows.length + ' 词', 'ok');
}

function exportWordbookCsv() {
  exportWordbook('csv');
}

function exportWordbookAnki() {
  exportWordbook('anki');
}

/* ==========================================================================
   LinguaPulse Cloud Portal — 考纲与考试词表 (junior / senior / CET-4 / CET-6 /
   GRE / TOEFL word lists)

   The catalogue is served by `/api/wordlists`; entries of a single list are
   served by `/api/wordlists/<id>/entries?q=&letter=&page=&pageSize=`. The
   browser never receives the whole list at once: the page keeps one list
   selected, renders a page of entries and re-queries the server whenever the
   search text, the first-letter filter or the page changes.
   ========================================================================== */

const wordListState = {
  catalog: [],
  available: true,
  listId: '',
  query: '',
  letter: '',
  page: 1,
  pageSize: 40,
  total: 0,
  loading: false,
  requestId: 0,
  searchTimer: 0,
};

/** Formats a word count with thousands separators. */
function formatWordCount(value) {
  const count = Number(value) || 0;
  return count.toLocaleString('en-US');
}

/** Escapes a value for use as an inline handler argument. */
function wordListAttr(value) {
  return attrJsArg(value);
}

/** Renders one catalogue card (one word list). */
function renderWordListCard(list) {
  const total = formatWordCount(list.total);
  const letters = (list.letters || []).length;
  const source = list.source || {};
  const license = source.license ? String(source.license) : '';
  const repo = source.repo ? String(source.repo) : '';
  return '<article class="card wordlist-card" data-list-id="' + esc(list.id) + '">' +
    '<div class="wordlist-card-head">' +
      '<span class="wordlist-card-stage">' + esc(list.stageLabel || list.stage || '词表') + '</span>' +
      '<h3>' + esc(list.title || list.id) + '</h3>' +
    '</div>' +
    '<p class="wordlist-card-sub">' + esc(list.subtitle || '') + '</p>' +
    '<div class="wordlist-card-stats">' +
      '<span><strong>' + total + '</strong> 词条</span>' +
      '<span><strong>' + letters + '</strong> 个首字母</span>' +
      (list.targetWords ? '<span>课标口径 <strong>' + formatWordCount(list.targetWords) + '</strong></span>' : '') +
    '</div>' +
    '<div class="wordlist-card-actions">' +
      '<button type="button" class="btn-primary btn-sm" data-lp-click="openWordList" data-lp-args="' + lpJsonArgs([list.id]) + '">浏览词表</button>' +
      '<button type="button" class="btn-outline btn-sm" data-lp-click="sprintWordList" data-lp-args="' + lpJsonArgs([list.stage || list.id]) + '">速记这册</button>' +
      '<span class="small muted">' + esc(repo) + (license ? ' · ' + esc(license) : '') + '</span>' +
    '</div>' +
  '</article>';
}

/** Paints the catalogue grid (or a helpful empty / error state). */
function renderWordListCatalog() {
  const container = $id('wordListCatalog');
  if (!container) return;
  const lists = Array.isArray(wordListState.catalog) ? wordListState.catalog : [];
  if (lists.length === 0) {
    container.innerHTML = '<div class="card wordlist-empty"><div class="empty-state">' +
      '<div class="wordlist-empty-title">词表暂不可用</div>' +
      '<div class="small muted">服务端词表数据未安装或已损坏，请联系管理员重新导入词表数据。</div>' +
    '</div></div>';
    return;
  }
  container.innerHTML = lists.map(renderWordListCard).join('');
}

/** Loads `/api/wordlists` and paints the catalogue. */
async function loadWordListCatalog(force) {
  const container = $id('wordListCatalog');
  if (!container) return;
  if (wordListState.loading && !force) return;
  const notice = $id('wordListNotice');
  const button = $id('wordListRefreshBtn');
  const requestId = ++wordListState.requestId;
  wordListState.loading = true;
  setLoading(button, true);
  if (notice) {
    notice.hidden = true;
    notice.textContent = '';
  }
  container.innerHTML = '<div class="skeleton wordlist-skeleton"></div><div class="skeleton wordlist-skeleton"></div>';
  try {
    const data = await api('/api/wordlists');
    if (requestId !== wordListState.requestId) return;
    wordListState.catalog = Array.isArray(data && data.items) ? data.items : [];
    wordListState.available = Boolean(data && data.available);
    renderWordListCatalog();
    const warnings = Array.isArray(data && data.warnings) ? data.warnings : [];
    if (warnings.length > 0) {
      console.warn('Word list catalogue warnings:', warnings);
    }
  } catch (err) {
    if (requestId !== wordListState.requestId) return;
    console.error('Failed to load word list catalogue:', err);
    wordListState.catalog = [];
    renderWordListCatalog();
    if (notice) {
      notice.hidden = false;
      notice.textContent = '词表加载失败，请稍后重试。';
    }
  } finally {
    if (requestId === wordListState.requestId) {
      wordListState.loading = false;
      setLoading(button, false);
    }
  }
}

/** Renders the first-letter filter chips of the selected list. */
function renderWordListLetters(list) {
  const container = $id('wordListLetters');
  if (!container) return;
  const letters = Array.isArray(list && list.letters) ? list.letters : [];
  if (letters.length === 0) {
    container.innerHTML = '';
    return;
  }
  const chips = ['<button type="button" class="wordlist-letter' +
    (wordListState.letter ? '' : ' is-active') + '" data-letter="" data-lp-click="filterWordListLetter" data-lp-args="[&quot;&quot;]">全部</button>'];
  for (const item of letters) {
    const letter = String(item && item.letter ? item.letter : '');
    if (!letter) continue;
    chips.push('<button type="button" class="wordlist-letter' +
      (wordListState.letter === letter ? ' is-active' : '') +
      '" data-letter="' + esc(letter) + '" data-lp-click="filterWordListLetter" data-lp-args="' + lpJsonArgs([letter]) + '">' +
      esc(letter.toUpperCase()) + '<span>' + formatWordCount(item.count) + '</span></button>');
  }
  container.innerHTML = chips.join('');
}

/** Renders the phonetic label of an entry (prefers US, falls back to UK). */
function wordListPhoneticHtml(entry) {
  const phonetic = String(entry.phonetic || '').trim();
  if (!phonetic) return '<span class="small muted">无音标</span>';
  return '<span class="wordlist-phonetic">/' + esc(phonetic) + '/</span>';
}

/** Renders one word entry card (word, phonetic, senses, phrases, examples). */
function renderWordListEntry(entry) {
  const translations = Array.isArray(entry.translations) ? entry.translations : [];
  const senses = translations.length
    ? translations.map(function (item) {
      return '<li>' + (item.pos ? '<span class="wordlist-pos">' + esc(item.pos) + '</span>' : '') +
        '<span>' + esc(item.mean) + '</span></li>';
    }).join('')
    : '<li><span class="muted">暂无释义</span></li>';
  const phrases = Array.isArray(entry.phrases) ? entry.phrases : [];
  const phraseHtml = phrases.length
    ? '<div class="wordlist-block"><h4>常用搭配</h4><ul class="wordlist-phrases">' +
      phrases.map(function (item) {
        return '<li><strong>' + esc(item.phrase) + '</strong><span>' + esc(item.mean) + '</span></li>';
      }).join('') + '</ul></div>'
    : '';
  const examples = Array.isArray(entry.examples) ? entry.examples : [];
  const exampleHtml = examples.length
    ? '<div class="wordlist-block"><h4>例句</h4><ul class="wordlist-examples">' +
      examples.map(function (item) {
        return '<li><p class="wordlist-example-en">' + esc(item.en) + '</p>' +
          (item.zh ? '<p class="wordlist-example-zh">' + esc(item.zh) + '</p>' : '') + '</li>';
      }).join('') + '</ul></div>'
    : '';
  return '<article class="wordlist-entry" data-word="' + esc(entry.word) + '">' +
    '<div class="wordlist-entry-head">' +
      '<div class="wordlist-entry-title">' +
        '<h4>' + esc(entry.word) + '</h4>' +
        wordListPhoneticHtml(entry) +
      '</div>' +
      '<button type="button" class="btn-ghost btn-sm" title="朗读单词" data-lp-click="speakWord" data-lp-args="' + lpJsonArgs([entry.word]) + '">' +
        lpIcon('speaker', 14) + ' 发音</button>' +
      '<button type="button" class="btn-ghost btn-sm" title="加入生词本" data-lp-click="addWordToWordbook" data-lp-args="' + lpJsonArgs([entry.word]) + '">＋ 生词本</button>' +
    '</div>' +
    '<ul class="wordlist-senses">' + senses + '</ul>' +
    (phraseHtml || exampleHtml
      ? '<details class="wordlist-detail"><summary>展开词条详情</summary>' + phraseHtml + exampleHtml + '</details>'
      : '') +
  '</article>';
}

/** Paints the entries of the selected list. */
function renderWordListEntries(data) {
  const container = $id('wordListResults');
  if (!container) return;
  const items = Array.isArray(data && data.items) ? data.items : [];
  if (items.length === 0) {
    const keyword = wordListState.query ? '「' + wordListState.query + '」' : '';
    container.innerHTML = '<div class="card wordlist-empty"><div class="empty-state">' +
      '<div class="wordlist-empty-title">没有匹配的词条</div>' +
      '<div class="small muted">' + (keyword ? '未找到与 ' + esc(keyword) + ' 匹配的单词，' : '') +
        '试试更换关键词或选择其他首字母。</div>' +
    '</div></div>';
    return;
  }
  container.innerHTML = items.map(renderWordListEntry).join('');
}

/** Updates the pagination controls of the browser panel. */
function renderWordListPagination(data) {
  const total = Number(data && data.total) || 0;
  const page = Number(data && data.page) || 1;
  const pageSize = Number(data && data.pageSize) || wordListState.pageSize;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  wordListState.total = total;
  wordListState.page = page;
  const label = $id('wordListPageLabel');
  if (label) label.textContent = '第 ' + page + ' / ' + pages + ' 页 · 共 ' + formatWordCount(total) + ' 词';
  const prev = $id('wordListPrev');
  const next = $id('wordListNext');
  if (prev) prev.disabled = page <= 1;
  if (next) next.disabled = page >= pages;
}

/** Fetches the current page of the selected list and paints it. */
async function loadWordListEntries() {
  const browser = $id('wordListBrowser');
  if (!browser || !wordListState.listId) return;
  const container = $id('wordListResults');
  const requestId = ++wordListState.requestId;
  wordListState.loading = true;
  if (container) {
    container.innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
  }
  const params = new URLSearchParams();
  if (wordListState.query) params.set('q', wordListState.query);
  if (wordListState.letter) params.set('letter', wordListState.letter);
  params.set('page', String(wordListState.page));
  params.set('pageSize', String(wordListState.pageSize));
  try {
    const data = await api('/api/wordlists/' + encodeURIComponent(wordListState.listId) + '/entries?' + params.toString());
    if (requestId !== wordListState.requestId) return;
    const list = data && data.list ? data.list : null;
    const title = $id('wordListTitle');
    if (title && list) title.textContent = list.title || wordListState.listId;
    const meta = $id('wordListMeta');
    if (meta && list) {
      meta.textContent = '共 ' + formatWordCount(list.total) + ' 词条 · 词表来源 ' +
        ((list.source && list.source.repo) || '内置词表') +
        ((list.source && list.source.license) ? ' · ' + list.source.license : '');
    }
    renderWordListLetters(list);
    renderWordListEntries(data);
    renderWordListPagination(data);
  } catch (err) {
    if (requestId !== wordListState.requestId) return;
    console.error('Failed to load word list entries:', err);
    if (container) {
      container.innerHTML = '<div class="card wordlist-empty"><div class="empty-state" role="alert">' +
        '<div class="wordlist-empty-title">词条加载失败</div>' +
        '<div class="small muted">' + esc(err && err.message ? err.message : '请稍后重试') + '</div>' +
        '<button type="button" class="btn-outline btn-sm" data-lp-click="loadWordListEntries">重试</button>' +
      '</div></div>';
    }
  } finally {
    if (requestId === wordListState.requestId) wordListState.loading = false;
  }
}

/** Opens one word list and shows the browser panel. */
function openWordList(listId) {
  const id = String(listId || '').trim();
  if (!id) return;
  wordListState.listId = id;
  wordListState.query = '';
  wordListState.letter = '';
  wordListState.page = 1;
  const search = $id('wordListSearch');
  if (search) search.value = '';
  const browser = $id('wordListBrowser');
  if (browser) browser.hidden = false;
  const catalog = $id('wordListCatalog');
  if (catalog) catalog.hidden = true;
  loadWordListEntries();
  if (typeof window !== 'undefined' && window.scrollTo) {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
}

/** Closes the browser panel and shows the catalogue again. */
function closeWordListBrowser() {
  wordListState.listId = '';
  wordListState.query = '';
  wordListState.letter = '';
  wordListState.page = 1;
  const browser = $id('wordListBrowser');
  if (browser) browser.hidden = true;
  const catalog = $id('wordListCatalog');
  if (catalog) catalog.hidden = false;
}

/** Applies the current search text and resets to the first page. */
function applyWordListSearch() {
  const search = $id('wordListSearch');
  wordListState.query = search ? String(search.value || '').trim() : '';
  wordListState.page = 1;
  loadWordListEntries();
}

/** Handles typing in the search box (debounced). */
function onWordListSearchInput() {
  if (wordListState.searchTimer) clearTimeout(wordListState.searchTimer);
  wordListState.searchTimer = setTimeout(applyWordListSearch, 260);
}

/** Filters the current list by first letter (`''` clears the filter). */
function filterWordListLetter(letter) {
  const next = String(letter || '').trim().toLowerCase();
  wordListState.letter = /^[a-z]$/.test(next) ? next : '';
  wordListState.page = 1;
  loadWordListEntries();
}

/** Moves one page forward or backward. */
function gotoWordListPage(delta) {
  const next = wordListState.page + (Number(delta) || 0);
  if (next < 1) return;
  wordListState.page = next;
  loadWordListEntries();
}

/** Opens the word sprint on the stage of one list (catalogue card / browser). */
function sprintWordList(stage) {
  if (typeof openWordSprintStage !== 'function') return;
  openWordSprintStage(String(stage || 'all'));
}

/** Opens the word sprint on the list currently open in the browser. */
function sprintCurrentWordList() {
  const id = wordListState.listId;
  const list = wordListState.catalog.find(function (item) { return item.id === id; });
  sprintWordList(list ? list.stage || list.id : 'all');
}

/** Downloads the open list (honouring the current search / letter filters). */
function exportWordList(format) {
  const id = wordListState.listId;
  if (!id) {
    if (typeof toast === 'function') toast('请先打开一册词表', 'warn');
    return;
  }
  const params = new URLSearchParams();
  params.set('format', format === 'anki' ? 'anki' : 'csv');
  if (wordListState.query) params.set('q', wordListState.query);
  if (wordListState.letter) params.set('letter', wordListState.letter);
  const link = document.createElement('a');
  link.href = '/api/wordlists/' + encodeURIComponent(id) + '/export?' + params.toString();
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

/* ==========================================================================
   LinguaPulse Cloud Portal — global search overlay

   One search box for the whole site: words (every word list), picture books
   and course sentences. Opened from the top bar button or the `/` key.
   Endpoint: GET /api/search?q=…
   ========================================================================== */

const globalSearchState = {
  open: false,
  q: '',
  timer: 0,
  requestId: 0,
  data: null,
  loading: false,
};

function openGlobalSearch() {
  const overlay = $id('globalSearchOverlay');
  if (!overlay) return;
  globalSearchState.open = true;
  overlay.hidden = false;
  const input = $id('globalSearchInput');
  if (input) {
    input.focus();
    input.select();
  }
  renderGlobalSearch();
}

function closeGlobalSearch() {
  const overlay = $id('globalSearchOverlay');
  if (!overlay) return;
  globalSearchState.open = false;
  overlay.hidden = true;
}

function onGlobalSearchInput() {
  const input = $id('globalSearchInput');
  globalSearchState.q = input ? String(input.value || '').trim() : '';
  clearTimeout(globalSearchState.timer);
  if (!globalSearchState.q) {
    globalSearchState.data = null;
    renderGlobalSearch();
    return;
  }
  globalSearchState.timer = setTimeout(runGlobalSearch, 220);
}

async function runGlobalSearch() {
  const requestId = ++globalSearchState.requestId;
  globalSearchState.loading = true;
  renderGlobalSearch();
  try {
    const data = await api('/api/search?q=' + encodeURIComponent(globalSearchState.q));
    if (requestId !== globalSearchState.requestId) return;
    globalSearchState.data = data;
  } catch (err) {
    if (requestId !== globalSearchState.requestId) return;
    globalSearchState.data = null;
    console.warn('global search failed:', err && err.message ? err.message : err);
  } finally {
    if (requestId === globalSearchState.requestId) {
      globalSearchState.loading = false;
      renderGlobalSearch();
    }
  }
}

function globalSearchWordHtml(entry) {
  const meaning = (entry.translations || [])
    .slice(0, 2)
    .map(function (item) { return (item.pos ? item.pos + ' ' : '') + item.mean; })
    .join('；');
  return (
    '<button type="button" class="gs-item" data-lp-click="openGlobalSearchWord" data-lp-args="' + lpJsonArgs([entry.word]) + '">' +
      '<strong>' + esc(entry.word) + '</strong>' +
      (entry.phonetic ? '<span class="muted"> /' + esc(entry.phonetic) + '/</span>' : '') +
      '<span class="gs-item-sub">' + esc(meaning || '暂无释义') + '</span>' +
    '</button>'
  );
}

function renderGlobalSearch() {
  const box = $id('globalSearchResults');
  if (!box) return;
  const st = globalSearchState;
  if (st.loading && !st.data) {
    box.innerHTML = '<div class="small muted">搜索中…</div>';
    return;
  }
  if (!st.q) {
    box.innerHTML = '<div class="small muted">输入英文单词、中文释义、绘本标题或课程句子开始搜索；按 Esc 关闭。</div>';
    return;
  }
  if (!st.data) {
    box.innerHTML = '<div class="small muted">搜索失败，请稍后重试。</div>';
    return;
  }
  const words = Array.isArray(st.data.words) ? st.data.words : [];
  const stories = Array.isArray(st.data.stories) ? st.data.stories : [];
  const lessons = Array.isArray(st.data.lessons) ? st.data.lessons : [];
  if (!words.length && !stories.length && !lessons.length) {
    box.innerHTML = '<div class="small muted">没有找到「' + esc(st.q) + '」相关内容。</div>';
    return;
  }
  const section = function (title, hint, html) {
    return (
      '<div class="gs-section">' +
        '<div class="gs-section-head"><strong>' + esc(title) + '</strong><span class="small muted">' + esc(hint) + '</span></div>' +
        html +
      '</div>'
    );
  };
  box.innerHTML =
    (words.length
      ? section('单词', '共 ' + st.data.wordTotal + ' 条', words.map(globalSearchWordHtml).join(''))
      : '') +
    (stories.length
      ? section(
          '绘本',
          '共 ' + st.data.storyTotal + ' 本',
          stories
            .map(function (item) {
              return (
                '<button type="button" class="gs-item" data-lp-click="openGlobalSearchStory" data-lp-args="' + lpJsonArgs([item.id]) + '">' +
                  '<strong>' + esc(item.title || item.id) + '</strong>' +
                  '<span class="gs-item-sub">' + esc((item.level || '') + ' · ' + (item.topic || '')) + '</span>' +
                '</button>'
              );
            })
            .join(''),
        )
      : '') +
    (lessons.length
      ? section(
          '课程句子',
          lessons.length + ' 条',
          lessons
            .map(function (item) {
              return (
                '<button type="button" class="gs-item" data-lp-click="openGlobalSearchLesson" data-lp-args="' + lpJsonArgs([item.id]) + '">' +
                  '<strong>' + esc(item.text) + '</strong>' +
                  '<span class="gs-item-sub">' + esc(item.translation || '') + '</span>' +
                '</button>'
              );
            })
            .join(''),
        )
      : '');
}

function openGlobalSearchWord(word) {
  closeGlobalSearch();
  if (typeof openWordSprintStage === 'function') openWordSprintStage('all');
  if (typeof jumpWordSprintTo === 'function') jumpWordSprintTo(word);
}

function openGlobalSearchStory(id) {
  closeGlobalSearch();
  if (typeof switchTabByName === 'function') switchTabByName('stories');
  if (typeof openStory === 'function') openStory(id);
}

function openGlobalSearchLesson(id) {
  closeGlobalSearch();
  if (typeof openWordSprintLessonInDictation === 'function') {
    openWordSprintLessonInDictation(id);
  } else if (typeof switchTabByName === 'function') {
    switchTabByName('dictation');
  }
}

/** `/` opens the search box unless the learner is typing in a field. */
function onGlobalSearchKeydown(event) {
  if (event.key === 'Escape' && globalSearchState.open) {
    closeGlobalSearch();
    return;
  }
  if (event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey) return;
  const tag = event.target && event.target.tagName ? event.target.tagName.toUpperCase() : '';
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
  event.preventDefault();
  openGlobalSearch();
}

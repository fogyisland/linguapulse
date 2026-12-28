/* ==========================================================================
   LinguaPulse Cloud Portal — admin console: learning data tracking
   Cross-user training/reading/vocabulary analytics with day-range switching,
   user search/pagination, distribution charts and CSV export.
   ========================================================================== */

/* ---------- Admin: learning data tracking ---------- */
async function loadAdminTrackingSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.tracking;
  const requestId = ++st.requestId;
  const controller = adminBeginRequest();
  st.loading = true;
  adminSetContentBusy(true);
  box.innerHTML = adminStatusHtml('加载数据追踪分析…');
  try {
    const params = new URLSearchParams({
      days: String(st.days),
      q: st.q,
      userPage: String(st.userPage),
      userPageSize: String(st.pageSize),
    });
    const data = await api('/api/admin/tracking?' + params.toString(), { signal: controller ? controller.signal : undefined });
    if (requestId !== st.requestId) return;
    st.data = data;
    if (data.userTable && data.userTable.page) st.userPage = data.userTable.page;
    renderAdminTrackingSection();
  } catch (err) {
    if (err && err.isAborted) return;
    if (requestId !== st.requestId) return;
    box.innerHTML = adminErrorHtml('加载数据追踪失败', err);
  } finally {
    if (requestId === st.requestId) {
      st.loading = false;
      adminEndRequest(controller);
    }
  }
}

function setAdminTrackingDays(days) {
  const value = [7, 30, 90].includes(Number(days)) ? Number(days) : 30;
  adminState.tracking.days = value;
  adminState.tracking.userPage = 1;
  syncAdminUrl();
  loadAdminTrackingSection();
}

function applyAdminTrackingFilters() {
  const st = adminState.tracking;
  st.q = ($id('adminTrackingSearch')?.value || '').trim();
  st.userPage = 1;
  syncAdminUrl();
  loadAdminTrackingSection();
}

function resetAdminTrackingFilters() {
  const st = adminState.tracking;
  st.q = '';
  st.userPage = 1;
  const input = $id('adminTrackingSearch');
  if (input) input.value = '';
  syncAdminUrl();
  loadAdminTrackingSection();
}

function adminTrackingUserPage(dir) {
  const st = adminState.tracking;
  const table = st.data?.userTable;
  if (!table) return;
  const next = Number(table.page || 1) + Number(dir || 0);
  if (next < 1 || next > Number(table.totalPages || 1)) return;
  st.userPage = next;
  syncAdminUrl();
  loadAdminTrackingSection();
}

function exportAdminTrackingCsv(button) {
  if (!state.token) { toast('请先登录管理员账号', 'warn'); return; }
  const st = adminState.tracking;
  const params = new URLSearchParams({ days: String(st.days), q: st.q });
  downloadAdminFile('/api/admin/tracking/export?' + params.toString(), 'linguapulse-tracking.csv', button);
}

function adminTrackingDayTotal(day) {
  return (Number(day.attempts) || 0) + (Number(day.storyReads) || 0) + (Number(day.vocabPractices) || 0);
}

function adminTrackingColumnHtml(day, index, rows, maxValue, labelEvery) {
  const total = adminTrackingDayTotal(day);
  const height = total > 0 ? Math.max(6, Math.round((total / maxValue) * 100)) : 0;
  const attempts = Number(day.attempts) || 0;
  const attemptPct = total > 0 ? Math.round((attempts / total) * 100) : 0;
  const showLabel = index === 0 || index === rows.length - 1 || index % labelEvery === 0;
  const tip = day.date + ' · 训练 ' + attempts + ' 次（均分 ' + (day.avgScore ?? 0) + '）· 活跃用户 ' + (day.activeUsers ?? 0) +
    ' · 新增 ' + (day.newUsers ?? 0) + ' · 绘本 ' + (day.storyReads ?? 0) + '/' + (day.storyFinishes ?? 0) +
    ' · 词汇 ' + (day.vocabPractices ?? 0);
  return '<div class="admin-track-col" title="' + esc(tip) + '">' +
    '<div class="admin-track-bar">' +
      (total > 0
        ? '<span class="admin-track-fill au-bar" style="--h:' + height + '%">' +
            '<span class="admin-track-seg is-attempt au-bar" style="--h:' + attemptPct + '%"></span>' +
            '<span class="admin-track-seg is-event au-bar" style="--h:' + (100 - attemptPct) + '%"></span>' +
          '</span>'
        : '') +
    '</div>' +
    '<span class="admin-track-label">' + esc(showLabel ? String(day.date).slice(5) : '') + '</span>' +
  '</div>';
}

function adminTrackingTrendTotals(rows) {
  return rows.reduce(function (acc, day) {
    acc.attempts += Number(day.attempts) || 0;
    acc.activeUsers += Number(day.activeUsers) || 0;
    acc.storyReads += Number(day.storyReads) || 0;
    acc.vocabPractices += Number(day.vocabPractices) || 0;
    acc.newUsers += Number(day.newUsers) || 0;
    return acc;
  }, { attempts: 0, activeUsers: 0, storyReads: 0, vocabPractices: 0, newUsers: 0 });
}

function adminTrackingTrendHtml(daily) {
  const rows = Array.isArray(daily) ? daily : [];
  if (!rows.length) return '<div class="empty-state">暂无趋势数据。</div>';
  const maxValue = Math.max(1, ...rows.map(adminTrackingDayTotal));
  const labelEvery = Math.max(1, Math.ceil(rows.length / 10));
  const columns = rows.map(function (day, index) {
    return adminTrackingColumnHtml(day, index, rows, maxValue, labelEvery);
  }).join('');
  const totals = adminTrackingTrendTotals(rows);
  return '<div class="admin-track-trend" role="img" aria-label="' +
    esc('近 ' + rows.length + ' 天平台学习趋势（' + rows[0].date + ' ~ ' + rows[rows.length - 1].date + '）：训练 ' +
      totals.attempts + ' 次，每日活跃用户累计 ' + totals.activeUsers + ' 人次，新增注册 ' + totals.newUsers +
      ' 人，绘本阅读 ' + totals.storyReads + ' 次，词汇练习 ' + totals.vocabPractices + ' 次') + '">' +
    '<div class="admin-trend-legend-row">' +
      '<span class="admin-trend-legend"><span class="admin-trend-dot is-attempt"></span>训练（听写 / 口语）</span>' +
      '<span class="admin-trend-legend"><span class="admin-trend-dot is-event"></span>绘本与词汇练习</span>' +
    '</div>' +
    '<div class="admin-track-chart">' + columns + '</div>' +
    '<div class="small muted au-mt-8">期间合计：训练 ' + totals.attempts + ' 次 · 每日活跃用户累计 ' +
      totals.activeUsers + ' 人次 · 新增注册 ' + totals.newUsers + ' 人 · 绘本阅读 ' + totals.storyReads +
      ' 次 · 词汇练习 ' + totals.vocabPractices + ' 次</div>' +
  '</div>';
}

function adminTrackingDistHtml(title, items) {
  const rows = Array.isArray(items) ? items : [];
  const labelOf = function (item) {
    return item.label || item.difficulty || item.key || '未分类';
  };
  const subOf = function (item) {
    const parts = [(Number(item.count) || 0) + ' 次', (Number(item.percent) || 0) + '%'];
    if (item.avgScore !== undefined && item.avgScore !== null) parts.push('均分 ' + item.avgScore);
    if (item.mastered !== undefined) parts.push('达标 ' + item.mastered);
    return parts.join(' · ');
  };
  return '<div class="admin-dist-block">' +
    '<div class="acct-dist-title">' + esc(title) + '</div>' +
    (rows.length
      ? rows.map(function (item) {
          const pct = Math.max(0, Math.min(100, Number(item.percent) || 0));
          return '<div class="acct-dist-row">' +
            '<div class="row between"><span class="acct-dist-label">' + esc(labelOf(item)) + '</span>' +
            '<span class="small muted">' + esc(subOf(item)) + '</span></div>' +
            '<div class="acct-dist-track"><span class="au-w" style="--w:' + pct + '%"></span></div>' +
          '</div>';
        }).join('')
      : '<div class="empty-state au-pad-12">暂无数据。</div>') +
  '</div>';
}

function adminTrackingToolbarHtml(st, range, generatedAt) {
  const dayButtons = [7, 30, 90].map(function (value) {
    return '<button type="button" class="' + (Number(st.days) === value ? 'active' : '') +
      '" data-admin-action="setAdminTrackingDays" data-admin-arg="' + value + '">' + value + ' 天</button>';
  }).join('');
  return '<div class="card admin-panel">' +
    '<div class="row between au-align-start">' +
      '<div><h3 class="admin-panel-title au-mb-4">数据追踪</h3>' +
        '<div class="small muted">统计区间 ' + esc(range.from || '—') + ' ~ ' + esc(range.to || '—') +
        ' · 生成于 ' + esc(adminFormatDateTime(generatedAt)) + '</div></div>' +
      '<div class="row admin-toolbar-row au-gap-8">' +
        '<div class="seg-filter" role="group" aria-label="追踪统计区间">' + dayButtons + '</div>' +
        '<input id="adminTrackingSearch" class="admin-search-input" type="search" placeholder="搜索用户名 / 昵称 / 邮箱" value="' +
          esc(st.q) + '" data-admin-input="applyAdminTrackingFilters" data-admin-enter="applyAdminTrackingFilters" aria-label="搜索用户" />' +
        '<button type="button" class="btn-primary btn-sm" data-admin-action="applyAdminTrackingFilters">筛选</button>' +
        '<button type="button" class="btn-ghost btn-sm" data-admin-action="resetAdminTrackingFilters">重置</button>' +
        '<button type="button" class="btn-outline btn-sm" data-admin-action="exportAdminTrackingCsv">' + lpIcon('download', 14) + ' 导出 CSV</button>' +
      '</div>' +
    '</div>' +
  '</div>';
}

function adminTrackingStatGridHtml(summary, range, insights, inactiveUsers, st) {
  return '<div class="admin-stat-grid">' +
    adminStatCard('活跃用户', (summary.activeUsers ?? 0) + ' / ' + (summary.totalUsers ?? 0),
      '活跃率 ' + (summary.activeRate ?? 0) + '% · 新增 ' + (summary.newUsers ?? 0) + ' 人') +
    adminStatCard('训练总次数', summary.trainingTotal ?? 0,
      '听写 ' + (summary.dictationCount ?? 0) + ' · 口语 ' + (summary.pronunciationCount ?? 0)) +
    adminStatCard('平均分', Number(summary.avgScore ?? 0).toFixed(1),
      '最高 ' + (summary.bestScore ?? 0) + ' · 达标率 ' + (summary.passRate ?? 0) + '%') +
    adminStatCard('绘本阅读', summary.storyReads ?? 0,
      '读完 ' + (summary.storyFinishes ?? 0) + ' 次 · ' + (summary.storyLearners ?? 0) + ' 人参与') +
    adminStatCard('词汇练习', summary.vocabPractices ?? 0,
      (summary.vocabLearners ?? 0) + ' 人参与 · 行为事件 ' + (summary.eventCount ?? 0) + ' 条') +
    adminStatCard('参与训练用户', summary.trainedUsers ?? 0,
      '占活跃用户 ' + (summary.activeUsers ? Math.round(((summary.trainedUsers || 0) / summary.activeUsers) * 100) : 0) + '%') +
    adminStatCard('待关注用户', insights.inactiveCount ?? inactiveUsers.length,
      '7 天以上未活跃或从未训练') +
    adminStatCard('统计天数', '近 ' + (summary.days ?? st.days) + ' 天',
      '区间 ' + (range.from || '—') + ' 起') +
  '</div>';
}

function adminTrackingContentHtml(items) {
  if (!items.length) return '<div class="empty-state">所选区间内暂无训练内容。</div>';
  const rows = items.map(function (item) {
    return '<tr>' +
      '<td><div class="acct-content-text" title="' + esc(item.text) + '">' + esc(item.text || item.sentenceId) + '</div>' +
        '<div class="small muted">' + esc(item.sentenceId) + '</div></td>' +
      '<td><span class="badge diff-' + esc(item.difficulty) + '">' + esc(item.difficulty) + '</span></td>' +
      '<td>' + (item.attempts ?? 0) + '</td>' +
      '<td>' + (item.learners ?? 0) + '</td>' +
      '<td>' + esc(item.avgScore ?? 0) + '</td>' +
      '<td>' + esc(item.bestScore ?? 0) + '</td>' +
    '</tr>';
  }).join('');
  return '<div class="admin-table-wrap"><table class="admin-table admin-table-compact">' +
    '<thead><tr><th>句子</th><th>等级</th><th>训练</th><th>人数</th><th>均分</th><th>最佳</th></tr></thead><tbody>' +
    rows +
  '</tbody></table></div>';
}

function adminTrackingHardestHtml(items) {
  if (!items.length) return '<div class="empty-state">暂无多次训练且均分低于 80 分的难句。</div>';
  const rows = items.map(function (item) {
    return '<tr>' +
      '<td><div class="acct-content-text" title="' + esc(item.text) + '">' + esc(item.text || item.sentenceId) + '</div>' +
        '<div class="small muted">' + esc(item.sentenceId) + '</div></td>' +
      '<td><span class="badge diff-' + esc(item.difficulty) + '">' + esc(item.difficulty) + '</span></td>' +
      '<td>' + (item.attempts ?? 0) + '</td>' +
      '<td>' + esc(item.avgScore ?? 0) + '</td>' +
      '<td>' + esc(item.failRate ?? 0) + '%</td>' +
    '</tr>';
  }).join('');
  return '<div class="admin-table-wrap"><table class="admin-table admin-table-compact">' +
    '<thead><tr><th>句子</th><th>等级</th><th>训练</th><th>均分</th><th>未达标率</th></tr></thead><tbody>' +
    rows +
  '</tbody></table></div>';
}

function adminTrackingInactiveHtml(inactiveUsers) {
  if (!inactiveUsers.length) return '<div class="empty-state">所有注册超过 3 天的正常用户都在近 7 天内活跃过。</div>';
  const rows = inactiveUsers.map(function (user) {
    return '<tr>' +
      '<td><div class="au-bold">' + esc(user.displayName || user.username) + '</div>' +
        '<div class="small muted">@' + esc(user.username) + '</div></td>' +
      '<td>' + (user.inactiveDays === null
        ? '<span class="admin-status is-warn">从未训练</span>'
        : '<span class="admin-status is-disabled">' + esc(user.inactiveDays) + ' 天未活跃</span>') + '</td>' +
      '<td class="small muted">' + (user.lastActiveAt ? esc(adminFormatDateTime(user.lastActiveAt)) : '—') + '</td>' +
      '<td>' + (user.attempts ?? 0) + '</td>' +
      '<td><button type="button" class="btn-outline btn-sm" data-admin-action="openAdminUserDetail" data-admin-arg="' +
        esc(user.id) + '">查看详情</button></td>' +
    '</tr>';
  }).join('');
  return '<div class="admin-table-wrap"><table class="admin-table admin-table-compact">' +
    '<thead><tr><th>用户</th><th>状态</th><th>最近活跃</th><th>累计训练</th><th>操作</th></tr></thead><tbody>' +
    rows +
  '</tbody></table></div>';
}

function adminTrackingStoriesHtml(stories) {
  if (!stories.length) return '<div class="empty-state">所选区间内暂无绘本阅读记录。</div>';
  const rows = stories.map(function (item) {
    return '<tr>' +
      '<td><div class="au-bold">' + esc(item.title || item.storyId) + '</div>' +
        '<div class="small muted">' + esc(item.storyId) + '</div></td>' +
      '<td>' + (item.reads ?? 0) + '</td>' +
      '<td>' + (item.finishes ?? 0) + '</td>' +
      '<td>' + (item.learners ?? 0) + '</td>' +
      '<td class="small muted">' + esc(item.lastAt ? adminFormatDateTime(item.lastAt) : '—') + '</td>' +
    '</tr>';
  }).join('');
  return '<div class="admin-table-wrap"><table class="admin-table admin-table-compact">' +
    '<thead><tr><th>绘本</th><th>阅读</th><th>读完</th><th>人数</th><th>最近阅读</th></tr></thead><tbody>' +
    rows +
  '</tbody></table></div>';
}

function adminTrackingVocabHtml(vocabulary) {
  if (!vocabulary.length) return '<div class="empty-state">所选区间内暂无词汇拼写记录。</div>';
  const rows = vocabulary.map(function (item) {
    return '<tr>' +
      '<td class="au-bold">' + esc(item.word || item.contentId) + '</td>' +
      '<td>' + (item.practices ?? 0) + '</td>' +
      '<td>' + (item.correct ?? 0) + '</td>' +
      '<td>' + (item.wrong ?? 0) + '</td>' +
      '<td>' + esc(item.accuracy ?? 0) + '%</td>' +
      '<td class="small muted">' + esc(item.lastAt ? adminFormatDateTime(item.lastAt) : '—') + '</td>' +
    '</tr>';
  }).join('');
  return '<div class="admin-table-wrap"><table class="admin-table admin-table-compact">' +
    '<thead><tr><th>词汇</th><th>练习</th><th>正确</th><th>错误</th><th>正确率</th><th>最近练习</th></tr></thead><tbody>' +
    rows +
  '</tbody></table></div>';
}

function adminTrackingUserRowHtml(row) {
  return '<tr>' +
    '<td><div class="au-bold">' + esc(row.displayName || row.username) + '</div>' +
      '<div class="row au-gap-4 au-mt-2">' + adminRoleBadge(row.role) + adminStatusBadge(row.status) +
      '<span class="small muted">@' + esc(row.username) + '</span></div></td>' +
    '<td>' + (row.attempts ?? 0) + ' 次<br>' +
      '<span class="small muted">听写 ' + (row.dictation ?? 0) + ' · 口语 ' + (row.pronunciation ?? 0) + '</span></td>' +
    '<td>' + esc(row.avgScore ?? 0) + ' / ' + esc(row.bestScore ?? 0) + '</td>' +
    '<td>' + (row.activeDays ?? 0) + ' 天<br>' +
      '<span class="small muted">当前连续 ' + (row.currentStreak ?? 0) + ' 天</span></td>' +
    '<td>' + (row.storyReads ?? 0) + ' / ' + (row.storyFinishes ?? 0) + '</td>' +
    '<td>' + (row.vocabPractices ?? 0) + '</td>' +
    '<td class="small muted">' + esc(row.createdAt ? adminFormatDateTime(row.createdAt) : '—') + '</td>' +
    '<td class="small muted">' + esc(row.lastActiveAt ? adminFormatDateTime(row.lastActiveAt) : '—') + '</td>' +
    '<td><button type="button" class="btn-outline btn-sm" data-admin-action="openAdminUserDetail" data-admin-arg="' +
      esc(row.id) + '">详情</button></td>' +
  '</tr>';
}

function adminTrackingUserPagerHtml(userTable) {
  const from = (userTable.page - 1) * userTable.pageSize + 1;
  const to = Math.min(userTable.total, userTable.page * userTable.pageSize);
  return '<div class="admin-pager">' +
    '<span class="small muted">第 ' + from + '–' + to + ' 人，共 ' + userTable.total + ' 人 · 第 ' +
      userTable.page + ' / ' + Math.max(1, userTable.totalPages) + ' 页</span>' +
    '<div class="row au-gap-6">' +
      '<button type="button" class="btn-outline btn-sm"' + (userTable.page <= 1 ? ' disabled' : '') +
        ' data-admin-action="adminTrackingUserPage" data-admin-arg="-1">← 上一页</button>' +
      '<button type="button" class="btn-outline btn-sm"' + (userTable.page >= userTable.totalPages ? ' disabled' : '') +
        ' data-admin-action="adminTrackingUserPage" data-admin-arg="1">下一页 →</button>' +
    '</div>' +
  '</div>';
}

function adminTrackingUserTableHtml(userTable, userRows, st) {
  if (!userRows.length) {
    return '<div class="empty-state">' + (st.q ? '没有匹配「' + esc(st.q) + '」的用户。' : '暂无用户追踪数据。') + '</div>';
  }
  const rows = userRows.map(adminTrackingUserRowHtml).join('');
  return '<div class="admin-table-wrap"><table class="admin-table admin-table-compact">' +
    '<thead><tr>' +
      '<th>用户</th><th>训练（听写 / 口语）</th><th>平均 / 最高</th><th>活跃（天数 / 连续）</th>' +
      '<th>绘本（读 / 读完）</th><th>词汇</th><th>注册</th><th>最近活跃</th><th>操作</th>' +
    '</tr></thead><tbody>' +
    rows +
  '</tbody></table></div>' + adminTrackingUserPagerHtml(userTable);
}

function adminTrackingRecentHtml(recent) {
  if (!recent.length) return '<div class="empty-state">所选区间内暂无学习活动。</div>';
  const rows = recent.map(function (item) {
    const hasScore = item.score !== null && item.score !== undefined;
    return '<tr>' +
      '<td class="small muted au-nowrap">' + esc(adminFormatDateTime(item.createdAt)) + '</td>' +
      '<td><div>' + esc(item.displayName || item.username || '—') + '</div>' +
        '<div class="small muted">@' + esc(item.username || '') + '</div></td>' +
      '<td><span class="tag">' + esc(ADMIN_TRACKING_KIND_LABELS[item.kind] || item.kind) + '</span></td>' +
      '<td class="small"><div class="acct-content-text" title="' + esc(item.title || '') + '">' +
        esc(item.title || '') + '</div><div class="small muted">' + esc(item.detail || '') + '</div></td>' +
      '<td>' + (hasScore ? esc(item.score) : '—') + '</td>' +
    '</tr>';
  }).join('');
  return '<div class="admin-table-wrap"><table class="admin-table admin-table-compact">' +
    '<thead><tr><th>时间</th><th>用户</th><th>类型</th><th>内容</th><th>得分</th></tr></thead><tbody>' +
    rows +
  '</tbody></table></div>';
}

function adminTrackingDistributionsHtml(data, summary) {
  const total = Number(summary.totalUsers) || 0;
  const percentOf = function (count) {
    return total ? Math.round(((count || 0) / total) * 100) : 0;
  };
  return '<div class="admin-overview-grid">' +
    '<div class="card admin-panel"><h3 class="admin-panel-title">训练模式与难度分布</h3>' +
      '<div class="admin-dist-grid">' +
        adminTrackingDistHtml('训练模式', data.modes) +
        adminTrackingDistHtml('难度分布', data.difficulties) +
        adminTrackingDistHtml('得分区间', data.scoreBuckets) +
      '</div>' +
    '</div>' +
    '<div class="card admin-panel"><h3 class="admin-panel-title">用户参与结构</h3>' +
      '<div class="admin-dist-grid is-single">' +
        adminTrackingDistHtml('参与深度', [
          { label: '参与训练', count: summary.trainedUsers ?? 0, percent: percentOf(summary.trainedUsers) },
          { label: '绘本阅读', count: summary.storyLearners ?? 0, percent: percentOf(summary.storyLearners) },
          { label: '词汇练习', count: summary.vocabLearners ?? 0, percent: percentOf(summary.vocabLearners) },
        ]) +
        adminTrackingDistHtml('成就覆盖', [
          { label: '平均分达标线 80', count: summary.passCount ?? 0, percent: summary.passRate ?? 0 },
        ]) +
      '</div>' +
    '</div>' +
  '</div>';
}

function renderAdminTrackingSection() {
  const box = $id('adminContent');
  if (!box) return;
  const st = adminState.tracking;
  const data = st.data || {};
  const summary = data.summary || {};
  const range = data.range || {};
  const insights = data.insights || {};
  const daily = Array.isArray(data.daily) ? data.daily : [];
  const topContent = Array.isArray(data.topContent) ? data.topContent : [];
  const hardestContent = Array.isArray(insights.hardestContent) ? insights.hardestContent : [];
  const inactiveUsers = Array.isArray(insights.inactiveUsers) ? insights.inactiveUsers : [];
  const stories = Array.isArray(data.stories) ? data.stories : [];
  const vocabulary = Array.isArray(data.vocabulary) ? data.vocabulary : [];
  const userTable = data.userTable || { total: 0, page: 1, pageSize: 10, totalPages: 1, items: [] };
  const userRows = Array.isArray(userTable.items) ? userTable.items : [];
  const recent = Array.isArray(data.recent) ? data.recent : [];
  box.innerHTML = adminTrackingToolbarHtml(st, range, data.generatedAt) +
    '<div class="card admin-panel">' +
      adminTrackingStatGridHtml(summary, range, insights, inactiveUsers, st) +
      '<h4 class="admin-sub-title au-mt-4">每日学习活动</h4>' +
      adminTrackingTrendHtml(daily) +
    '</div>' +
    adminTrackingDistributionsHtml(data, summary) +
    '<div class="card admin-panel"><h3 class="admin-panel-title">用户学习追踪（' + userTable.total + ' 人）</h3>' +
      adminTrackingUserTableHtml(userTable, userRows, st) +
    '</div>' +
    '<div class="admin-overview-grid">' +
      '<div class="card admin-panel"><h3 class="admin-panel-title">高频训练内容 Top 10</h3>' +
        adminTrackingContentHtml(topContent) + '</div>' +
      '<div class="card admin-panel"><h3 class="admin-panel-title">难句排行（均分低于 80）</h3>' +
        adminTrackingHardestHtml(hardestContent) + '</div>' +
    '</div>' +
    '<div class="admin-overview-grid">' +
      '<div class="card admin-panel"><h3 class="admin-panel-title">绘本阅读统计</h3>' +
        adminTrackingStoriesHtml(stories) + '</div>' +
      '<div class="card admin-panel"><h3 class="admin-panel-title">词汇练习统计</h3>' +
        adminTrackingVocabHtml(vocabulary) + '</div>' +
    '</div>' +
    '<div class="card admin-panel"><h3 class="admin-panel-title">待关注用户（7 天未活跃）</h3>' +
      adminTrackingInactiveHtml(inactiveUsers) + '</div>' +
    '<div class="card admin-panel"><h3 class="admin-panel-title">最近学习活动</h3>' +
      adminTrackingRecentHtml(recent) + '</div>';
}
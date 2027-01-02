/* ==========================================================================
   LinguaPulse Cloud Portal — 捐赠支持 (donate workspace)

   The donate workspace turns the about-page donation block into a full
   workflow: the visitor enters an amount (server cost goal progress is shown
   above), transfers via the administrator's WeChat QR code, and the pledge
   stays "pending" until an administrator confirms it — confirmed records
   appear on the leaderboard and add up to the goal progress.

   Endpoints: GET /api/donations/summary, GET /api/donations,
   POST /api/donations, GET /api/donations/mine?ids=…
   ========================================================================== */

const DONATION_IDS_STORAGE_KEY = 'lp_donation_ids';
const DONATION_MAX_TRACKED = 20;

const donateState = {
  loading: false,
  loaded: false,
  requestId: 0,
  summary: null,
  listItems: [],
  listTotal: 0,
  submitting: false,
  mineIds: donateReadStoredIds(),
  mineItems: [],
};

/** Escapes a value for safe HTML output. */
function donateEsc(value) {
  return esc(String(value === undefined || value === null ? '' : value));
}

/** Reads the tracked record ids from localStorage (newest first). */
function donateReadStoredIds() {
  try {
    const raw = localStorage.getItem(DONATION_IDS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string').slice(0, DONATION_MAX_TRACKED) : [];
  } catch (err) {
    console.warn('Failed to read donation ids:', err);
    return [];
  }
}

/** Persists the tracked record ids (newest first, bounded). */
function donateWriteStoredIds(ids) {
  try {
    localStorage.setItem(
      DONATION_IDS_STORAGE_KEY,
      JSON.stringify(ids.slice(0, DONATION_MAX_TRACKED)),
    );
  } catch (err) {
    console.warn('Failed to persist donation ids:', err);
  }
}

/** Formats cents as `¥1,234.5` (trailing zeros trimmed). */
function donateFormatYuan(cents) {
  const yuan = Math.round(Number(cents) || 0) / 100;
  return '¥' + yuan.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
}

/** Formats an ISO timestamp as `2026-01-31`. */
function donateFormatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') +
    '-' + String(d.getDate()).padStart(2, '0');
}

const DONATION_STATUS_BADGES = {
  pending: '<span class="tag donate-tag-pending">待确认</span>',
  confirmed: '<span class="tag donate-tag-confirmed">已确认</span>',
  rejected: '<span class="tag donate-tag-rejected">已谢绝</span>',
};

/** Progress percent (0–100); no goal configured → 0. */
function donateProgressPercent(summary) {
  const goal = Number(summary && summary.goalCents) || 0;
  const raised = Number(summary && summary.raisedCents) || 0;
  if (goal <= 0) return 0;
  return Math.min(100, Math.round((raised / goal) * 100));
}

/** Renders the goal progress card. */
function donateProgressCardHtml(summary) {
  const goal = Number(summary.goalCents) || 0;
  const raised = Number(summary.raisedCents) || 0;
  const supporters = Number(summary.supporters) || 0;
  const goalNote = summary.goalNote || '服务器与维护费用';
  const overGoal = goal > 0 && raised > goal;
  const percent = donateProgressPercent(summary);
  const overNote = overGoal
    ? '<div class="donate-over-note">已超出目标 ' + donateFormatYuan(raised - goal) +
      '，超出部分将全部用于后续版本维护与新功能开发，感谢每一位支持者！</div>'
    : '';
  const bar = goal > 0
    ? '<div class="donate-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + percent + '">' +
        '<div class="donate-bar-fill' + (overGoal ? ' is-over' : '') + '" style="width:' + percent + '%"></div>' +
      '</div>' +
      '<div class="donate-bar-meta"><span>' + percent + '%</span><span>目标 ' + donateFormatYuan(goal) + '</span></div>'
    : '';
  return '<div class="card about-card donate-progress-card">' +
    '<h3 class="about-card-title">服务器费用 · 捐赠进度</h3>' +
    '<p class="small muted">灵光英语 是免费开源项目，服务器、域名与带宽开销全部由作者自费承担；你的每一笔捐赠都会公开记录在本页榜单中。</p>' +
    '<div class="donate-progress-numbers">' +
      '<div class="donate-progress-figure"><span class="donate-figure-label">已筹</span>' +
        '<strong>' + donateFormatYuan(raised) + '</strong></div>' +
      '<div class="donate-progress-figure"><span class="donate-figure-label">支持者</span>' +
        '<strong>' + supporters + '</strong><span class="donate-figure-unit">位</span></div>' +
      '<div class="donate-progress-figure"><span class="donate-figure-label">目标</span>' +
        '<strong>' + (goal > 0 ? donateFormatYuan(goal) : '不限') + '</strong></div>' +
    '</div>' +
    bar + overNote +
    '<p class="small muted donate-goal-note">目标用途：' + donateEsc(goalNote) + '</p>' +
  '</div>';
}

/** Renders the pledge form card (amount + nickname + message + QR). */
function donateFormCardHtml(summary) {
  const donation = summary.donation || {};
  const qr = donation.qrUrl
    ? '<img class="about-donate-qr" src="' + donateEsc(donation.qrUrl) + '" alt="微信收款二维码" loading="lazy" />'
    : '<div class="about-donate-qr is-empty" aria-hidden="true"><span>收款码未配置</span></div>';
  const chips = [5, 10, 20, 50, 100].map(function (yuan) {
    return '<button type="button" class="donate-chip" data-lp-click="donateAmountChip" data-lp-args="[' + yuan + ']">¥' + yuan + '</button>';
  }).join('');
  return '<div class="card about-card donate-form-card">' +
    '<h3 class="about-card-title">我要捐赠</h3>' +
    '<p class="small muted">1. 填写金额与署名 → 2. 微信扫码转账 → 3. 管理员确认后自动上榜。金额完全自愿，未确认前不会公开展示。</p>' +
    '<form class="donate-form" data-lp-submit="donateSubmitForm" data-lp-event>' +
      '<div class="donate-form-row">' +
        '<label class="form-row" for="donateAmount"><span>捐赠金额（元，最低 1 元）</span>' +
          '<input id="donateAmount" type="number" min="1" max="100000" step="0.01" placeholder="例如 20" inputmode="decimal" ' +
          'data-lp-keydown="donateSubmitOnEnter" data-lp-event /></label>' +
        '<div class="donate-chips" aria-label="快捷金额">' + chips + '</div>' +
      '</div>' +
      '<div class="donate-form-grid">' +
        '<label class="form-row" for="donateNickname"><span>署名（选填，最长 24 字）</span>' +
          '<input id="donateNickname" type="text" maxlength="24" placeholder="未填显示「爱心人士」" /></label>' +
        '<label class="form-row" for="donateMessage"><span>留言（选填，最长 60 字）</span>' +
          '<input id="donateMessage" type="text" maxlength="60" placeholder="说一句鼓励的话吧" /></label>' +
      '</div>' +
      '<div class="row au-end au-mt-10">' +
        '<button type="button" class="btn-primary" id="donateSubmitBtn" data-lp-click="submitDonation"' +
          (donateState.submitting ? ' disabled' : '') + '>' +
          (donateState.submitting ? '提交中…' : '提交捐赠意向') +
        '</button>' +
      '</div>' +
    '</form>' +
    '<div class="about-donate donate-qr-box">' +
      '<div class="about-donate-copy">' +
        '<h3>微信扫码转账</h3>' +
        '<p class="small muted">' + donateEsc(donation.note || '扫码支持小额捐助，用于服务器、离线语音模型与带宽成本；金额随意。') + '</p>' +
        (donation.wechatId ? '<p class="small muted">微信号：<code>' + donateEsc(donation.wechatId) + '</code></p>' : '') +
        '<p class="small muted">转账时请在留言里附上你提交后生成的记录编号，方便管理员核对。</p>' +
      '</div>' +
      '<div class="about-donate-side">' + qr + '<span class="small muted">微信扫码</span></div>' +
    '</div>' +
    '<div id="donateSubmitResult"></div>' +
  '</div>';
}

/** Renders one leaderboard row. */
function donateRankRowHtml(item) {
  const nickname = String(item.nickname || '').trim() || '爱心人士';
  const message = String(item.message || '').trim();
  return '<li class="donate-rank-row">' +
    '<span class="donate-rank-name">' + donateEsc(nickname) + '</span>' +
    '<strong class="donate-rank-amount">' + donateFormatYuan(item.amountCents) + '</strong>' +
    (message ? '<span class="donate-rank-message">“' + donateEsc(message) + '”</span>' : '') +
    '<span class="donate-rank-date">' + donateEsc(donateFormatDate(item.confirmedAt || item.createdAt)) + '</span>' +
  '</li>';
}

/** Renders the leaderboard card (confirmed records only). */
function donateLeaderboardCardHtml(items, total) {
  if (!items.length) {
    return '<div class="card about-card">' +
      '<h3 class="about-card-title">爱心榜单</h3>' +
      '<p class="small muted">还没有确认的捐赠记录——第一笔善意就从这里开始。</p>' +
    '</div>';
  }
  return '<div class="card about-card">' +
    '<h3 class="about-card-title">爱心榜单</h3>' +
    '<p class="small muted">以下捐赠已由管理员确认，按确认时间倒序展示，共 ' + total + ' 笔。</p>' +
    '<ul class="donate-rank-list">' + items.map(donateRankRowHtml).join('') + '</ul>' +
    (items.length < total
      ? '<button type="button" class="btn-outline btn-sm" data-lp-click="loadFullDonationList">加载全部记录</button>'
      : '') +
  '</div>';
}

/** Renders "my pledges" tracked on this device. */
function donateMineCardHtml(mineItems) {
  if (!donateState.mineIds.length) {
    return '<div class="card about-card donate-mine-card">' +
      '<h3 class="about-card-title">我的捐赠记录（本机）</h3>' +
      '<p class="small muted">提交捐赠意向后，记录会保存在本设备，可随时回来查看确认状态。</p>' +
    '</div>';
  }
  const rows = donateState.mineIds.map(function (id) {
    const item = mineItems.find(function (entry) { return entry && entry.id === id; });
    if (!item) {
      return '<li class="donate-rank-row"><span class="donate-rank-name muted">' + donateEsc(id.slice(0, 20)) + '…</span>' +
        '<span class="donate-rank-date">已过期或已删除</span></li>';
    }
    return '<li class="donate-rank-row">' +
      '<span class="donate-rank-name">' + donateFormatYuan(item.amountCents) + '</span>' +
      (DONATION_STATUS_BADGES[item.status] || '') +
      '<span class="donate-rank-date">' + donateEsc(donateFormatDate(item.createdAt)) + '</span>' +
    '</li>';
  }).join('');
  return '<div class="card about-card donate-mine-card">' +
    '<h3 class="about-card-title">我的捐赠记录（本机）</h3>' +
    '<ul class="donate-rank-list">' + rows + '</ul>' +
    '<button type="button" class="btn-ghost btn-sm" data-lp-click="refreshDonationMine">刷新状态</button>' +
  '</div>';
}

/** Paints the whole donate workspace from the fetched payloads. */
function renderDonatePage() {
  const root = $id('donateBody');
  const summary = donateState.summary;
  if (!root) return;
  if (!summary) return;
  if (!summary.enabled) {
    root.innerHTML = '<div class="card about-card">' +
      '<h3 class="about-card-title">捐赠支持</h3>' +
      '<p class="small muted">当前未开放捐助通道，感谢关注与反馈。</p>' +
    '</div>';
    return;
  }
  root.innerHTML = donateProgressCardHtml(summary) +
    donateFormCardHtml(summary) +
    donateMineCardHtml(donateState.mineItems) +
    donateLeaderboardCardHtml(donateState.listItems, donateState.listTotal);
}

/** Loads summary + leaderboard and paints the donate workspace. */
async function loadDonatePage(force) {
  const root = $id('donateBody');
  if (!root) return;
  if (donateState.loading && !force) return;
  if (donateState.loaded && !force) {
    renderDonatePage();
    return;
  }
  const requestId = ++donateState.requestId;
  donateState.loading = true;
  root.innerHTML = '<div class="skeleton about-skeleton"></div><div class="skeleton about-skeleton"></div>';
  try {
    const results = await Promise.all([
      api('/api/donations/summary'),
      api('/api/donations?limit=10&offset=0').catch(function (err) {
        console.warn('Failed to load donation list:', err);
        return { items: [], total: 0 };
      }),
    ]);
    if (requestId !== donateState.requestId) return;
    donateState.summary = results[0];
    donateState.listItems = Array.isArray(results[1].items) ? results[1].items : [];
    donateState.listTotal = Number(results[1].total) || 0;
    donateState.loaded = true;
    renderDonatePage();
    refreshDonationMine();
  } catch (err) {
    if (requestId !== donateState.requestId) return;
    console.error('Failed to load donate page:', err);
    donateState.loaded = false;
    root.innerHTML = '<div class="card about-empty"><div class="empty-state" role="alert">' +
      '<div class="about-empty-title">捐赠信息加载失败</div>' +
      '<div class="small muted">' + donateEsc(err && err.message ? err.message : '请稍后重试') + '</div>' +
      '<button type="button" class="btn-outline btn-sm" data-lp-click="loadDonatePage" data-lp-args="[true]">重试</button>' +
    '</div></div>';
  } finally {
    if (requestId === donateState.requestId) donateState.loading = false;
  }
}

/** Quick amount chip: fills the amount input. */
function donateAmountChip(yuan) {
  const input = $id('donateAmount');
  if (input) {
    input.value = String(yuan);
    input.focus();
  }
}

/** Enter inside the amount input submits the pledge (no native form submit). */
function donateSubmitOnEnter(event) {
  if (event && event.key === 'Enter') {
    event.preventDefault();
    submitDonation();
  }
}

/**
 * Form submit handler: the page must not navigate on Enter, and the pledge is
 * submitted through the same validation path as the button.
 */
function donateSubmitForm(event) {
  if (event && typeof event.preventDefault === 'function') event.preventDefault();
  submitDonation();
}

/** Validates the form client-side and submits the pledge. */
async function submitDonation() {
  if (donateState.submitting) return;
  const amountInput = $id('donateAmount');
  const nicknameInput = $id('donateNickname');
  const messageInput = $id('donateMessage');
  const btn = $id('donateSubmitBtn');
  const yuan = Number(amountInput ? amountInput.value : 0);
  if (!Number.isFinite(yuan) || yuan < 1) {
    toast('请填写不低于 1 元的捐赠金额', 'warn');
    return;
  }
  if (yuan > 100000) {
    toast('单笔捐赠不能超过 100000 元', 'warn');
    return;
  }
  donateState.submitting = true;
  if (btn) {
    btn.disabled = true;
    btn.textContent = '提交中…';
  }
  try {
    const data = await api('/api/donations', {
      method: 'POST',
      body: {
        amount: yuan,
        nickname: nicknameInput ? nicknameInput.value.trim() : '',
        message: messageInput ? messageInput.value.trim() : '',
      },
    });
    const record = data && data.donation;
    if (record && record.id) {
      donateState.mineIds = [record.id].concat(
        donateState.mineIds.filter(function (id) { return id !== record.id; }),
      ).slice(0, DONATION_MAX_TRACKED);
      donateWriteStoredIds(donateState.mineIds);
      const box = $id('donateSubmitResult');
      if (box) {
        box.innerHTML = '<div class="callout tip donate-submit-result">' +
          '<strong>捐赠意向已提交（' + donateEsc(record.id.slice(0, 16)) + '…）</strong>' +
          '<p class="small">请微信扫码转账 ' + donateFormatYuan(record.amountCents) +
          '，管理员核对到账后会确认你的捐赠并展示在爱心榜单。此记录已保存在本机「我的捐赠记录」中。</p>' +
        '</div>';
      }
      toast('捐赠意向已提交，等待管理员确认', 'ok');
      refreshDonationMine();
    }
  } catch (err) {
    toast('提交失败：' + (err && err.message ? err.message : '请稍后重试'), 'err');
  } finally {
    donateState.submitting = false;
    if (btn) {
      btn.disabled = false;
      btn.textContent = '提交捐赠意向';
    }
  }
}

/** Re-polls the tracked record statuses for this device. */
async function refreshDonationMine() {
  if (!donateState.mineIds.length) return;
  try {
    const data = await api('/api/donations/mine?ids=' + encodeURIComponent(donateState.mineIds.join(',')));
    donateState.mineItems = Array.isArray(data.items) ? data.items : [];
    // Drop records the server no longer knows about so the local list stays honest.
    const knownIds = donateState.mineItems.map(function (item) { return item.id; });
    donateState.mineIds = donateState.mineIds.filter(function (id) {
      return knownIds.includes(id);
    });
    donateWriteStoredIds(donateState.mineIds);
    if (donateState.loaded) renderDonatePage();
  } catch (err) {
    console.warn('Failed to refresh donation statuses:', err);
  }
}

/** Loads the full confirmed list for the leaderboard. */
async function loadFullDonationList() {
  try {
    const data = await api('/api/donations?limit=100&offset=0');
    donateState.listItems = Array.isArray(data.items) ? data.items : [];
    donateState.listTotal = Number(data.total) || 0;
    renderDonatePage();
  } catch (err) {
    toast('加载捐赠列表失败：' + (err && err.message ? err.message : '请稍后重试'), 'err');
  }
}

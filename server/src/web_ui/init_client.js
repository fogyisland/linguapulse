(function () {
  'use strict';

  var STEP_META = {
    1: { title: '数据库', subtitle: '配置站点使用的数据存储，并确认连接可用。' },
    2: { title: '环境准备', subtitle: '验证内置 Edge TTS，并部署与验证 Piper 本地降级环境。' },
    3: { title: '管理员创建', subtitle: '设置站点的第一个管理员账号。' },
    4: { title: '站点设置', subtitle: '配置站点名称、公开地址、默认朗读音色与代理密钥。' },
    5: { title: '初始化环境', subtitle: '确认配置后真实执行初始化，并实时查看进度日志。' },
  };

  var state = {
    step: 1,
    maxStep: 1,
    dbTestPassed: false,
    envReady: false,
    jobRunning: false,
    initCompleted: false,
    defaults: null,
    pollTimer: null,
  };

  function $(id) {
    return document.getElementById(id);
  }

  function showAlert(message) {
    var el = $('initAlert');
    if (!message) {
      el.hidden = true;
      el.textContent = '';
      return;
    }
    el.textContent = message;
    el.hidden = false;
  }

  function redirectToHome() {
    state.jobRunning = false;
    window.location.replace('/');
  }

  function isLockedResponse(response, data) {
    return response.status === 403 && data && data.completed === true;
  }

  async function apiJson(path, method, body) {
    var init = { method: method || 'GET', headers: {} };
    if (body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    var response;
    try {
      response = await fetch(path, init);
    } catch (error) {
      throw new Error('网络请求失败：' + (error && error.message ? error.message : error));
    }
    var data = null;
    try {
      data = await response.json();
    } catch (error) {
      console.error('[init] Failed to parse JSON response:', error);
    }
    if (isLockedResponse(response, data)) {
      state.initCompleted = true;
      redirectToHome();
      var lockedError = new Error(data.error || '站点已完成初始化');
      lockedError.locked = true;
      throw lockedError;
    }
    if (!response.ok) {
      var requestError = new Error((data && data.error) || '请求失败（HTTP ' + response.status + '）');
      requestError.status = response.status;
      requestError.data = data;
      throw requestError;
    }
    return data || {};
  }

  function check(id) {
    var el = $(id);
    return el && el.checked;
  }

  function value(id) {
    var el = $(id);
    return el ? el.value.trim() : '';
  }

  function collectStorage() {
    var type = document.querySelector('input[name="storageType"]:checked');
    var storageType = type ? type.value : 'mysql';
    if (storageType === 'json') {
      return { type: 'json', dbPath: value('jsonDbPath') || 'data/db.json' };
    }
    return {
      type: 'mysql',
      host: value('mysqlHost') || '127.0.0.1',
      port: Number(value('mysqlPort')) || 3306,
      user: value('mysqlUser') || 'root',
      password: $('mysqlPassword') ? $('mysqlPassword').value : '',
      database: value('mysqlDatabase') || 'linguapulse',
      createDatabase: check('mysqlCreateDatabase'),
    };
  }

  function collectEnvironment() {
    return {
      installPiper: check('envInstallPiper'),
      pythonBin: value('envPythonBin'),
      venvDir: value('envVenvDir'),
      voicesDir: value('envVoicesDir'),
      voiceModel: value('envVoiceModel'),
      voiceMap: value('envVoiceMap'),
    };
  }

  function collectAdmin() {
    return {
      username: value('adminUsername'),
      displayName: value('adminDisplayName'),
      email: value('adminEmail'),
      password: $('adminPassword') ? $('adminPassword').value : '',
      confirmPassword: $('adminConfirmPassword') ? $('adminConfirmPassword').value : '',
    };
  }

  function collectSite() {
    return {
      name: value('siteName'),
      publicUrl: value('sitePublicUrl'),
      description: value('siteDescription'),
      defaultVoice: value('siteDefaultVoice'),
      proxyApiKey: value('siteProxyApiKey'),
    };
  }

  function fillDefaults(status) {
    var defaults = status.defaults || {};
    state.defaults = defaults;
    var storage = defaults.storage || {};
    var mysql = storage.mysql || {};
    var json = storage.json || {};
    var env = defaults.environment || {};
    var admin = defaults.admin || {};
    var site = defaults.site || {};

    var storageType = storage.type === 'json' ? 'json' : 'mysql';
    document.querySelectorAll('input[name="storageType"]').forEach(function (radio) {
      radio.checked = radio.value === storageType;
    });
    $('mysqlHost').value = mysql.host || '127.0.0.1';
    $('mysqlPort').value = mysql.port || 3306;
    $('mysqlUser').value = mysql.user || 'root';
    $('mysqlPassword').value = '';
    $('mysqlDatabase').value = mysql.database || 'linguapulse';
    $('mysqlCreateDatabase').checked = mysql.createDatabase !== false;
    $('jsonDbPath').value = json.dbPath || 'data/db.json';

    $('envInstallPiper').checked = env.installPiper !== false;
    $('envPythonBin').value = env.pythonBin || '';
    $('envVenvDir').value = env.venvDir || '';
    $('envVoicesDir').value = env.voicesDir || '';
    $('envVoiceModel').value = env.voiceModel || '';
    $('envVoiceMap').value = env.voiceMap || '';

    $('adminUsername').value = admin.username || 'admin';
    $('adminDisplayName').value = admin.displayName || '';
    $('adminEmail').value = admin.email || '';

    $('siteName').value = site.name || '';
    $('sitePublicUrl').value = site.publicUrl || '';
    $('siteDescription').value = site.description || '';
    ensureVoiceOption(site.defaultVoice);
    $('siteDefaultVoice').value = site.defaultVoice || 'en-US-AriaNeural';
    $('siteProxyApiKey').value = site.proxyApiKey || '';

    $('initPlatformHint').textContent =
      (status.platform || '') + (status.nodeVersion ? ' · Node ' + status.nodeVersion : '');
    syncStorageType();
    syncEnvFields();
  }

  function ensureVoiceOption(voice) {
    if (!voice) return;
    var select = $('siteDefaultVoice');
    var exists = Array.prototype.some.call(select.options, function (option) {
      return option.value === voice;
    });
    if (!exists) {
      var option = document.createElement('option');
      option.value = voice;
      option.textContent = voice;
      select.appendChild(option);
    }
  }

  function syncStorageType() {
    var type = document.querySelector('input[name="storageType"]:checked');
    var isMysql = !type || type.value === 'mysql';
    $('mysqlFields').hidden = !isMysql;
    $('jsonFields').hidden = isMysql;
    resetDbTest();
  }

  function syncEnvFields() {
    var enabled = check('envInstallPiper');
    $('envFields').hidden = !enabled;
    state.envReady = false;
    resetEnvStatus();
    updateNavigation();
  }

  function resetDbTest() {
    state.dbTestPassed = false;
    var result = $('dbTestResult');
    if (result) {
      result.hidden = true;
      result.textContent = '';
      result.className = 'init-result';
    }
    updateNavigation();
  }

  function resetEnvStatus() {
    document.querySelectorAll('#envDetectResult .init-check-card').forEach(function (card) {
      card.classList.remove('is-ok', 'is-bad');
      var span = card.querySelector('span');
      if (span) span.textContent = '尚未检测';
    });
    var result = $('envPrepareResult');
    if (result) {
      result.hidden = true;
      result.textContent = '';
      result.className = 'init-result';
    }
  }

  function setStep(step) {
    state.step = step;
    if (step > state.maxStep) state.maxStep = step;
    document.querySelectorAll('.init-panel').forEach(function (panel) {
      panel.hidden = Number(panel.dataset.panel) !== step;
    });
    document.querySelectorAll('#initSteps li').forEach(function (item) {
      var index = Number(item.dataset.step);
      item.classList.toggle('is-active', index === step);
      item.classList.toggle('is-done', index < step || (state.initCompleted && index === 5));
      item.classList.toggle('is-clickable', index <= state.maxStep && index !== step && !state.jobRunning);
    });
    $('initKicker').textContent = '步骤 ' + step + ' / 5';
    $('initTitle').textContent = STEP_META[step].title;
    $('initSubtitle').textContent = STEP_META[step].subtitle;
    showAlert('');
    if (step === 5) renderSummary();
    updateNavigation();
  }

  function updateNavigation() {
    var step = state.step;
    var busy = state.jobRunning;
    $('btnPrev').hidden = step === 1;
    $('btnPrev').disabled = busy;
    $('btnTestDb').hidden = step !== 1;
    $('btnTestDb').disabled = busy;
    $('btnDetectEnv').hidden = step !== 2;
    $('btnDetectEnv').disabled = busy;
    $('btnPrepareEnv').hidden = step !== 2;
    $('btnPrepareEnv').disabled = busy;
    $('btnPrepareEnv').textContent = busy
      ? '验证与部署中…'
      : check('envInstallPiper')
        ? '验证 Edge TTS 并准备环境'
        : '验证 Edge TTS';
    $('btnNext').hidden = step === 5;
    $('btnNext').disabled = busy || !canLeaveStep(step);
    $('btnStartInit').hidden = step !== 5 || state.initCompleted;
    $('btnStartInit').disabled = busy || state.initCompleted;
    $('btnStartInit').textContent = busy ? '初始化执行中…' : '开始初始化';
    $('btnEnterSite').hidden = !(step === 5 && state.initCompleted);

    document.querySelectorAll('#initSteps li').forEach(function (item) {
      var index = Number(item.dataset.step);
      item.classList.toggle('is-clickable', index <= state.maxStep && index !== step && !busy);
    });
  }

  function canLeaveStep(step) {
    if (step === 1) return state.dbTestPassed;
    if (step === 2) return state.envReady;
    return true;
  }

  function renderSummary() {
    var storage = collectStorage();
    var env = collectEnvironment();
    var admin = collectAdmin();
    var site = collectSite();
    var items = [
      ['数据存储', storage.type === 'json' ? 'JSON · ' + storage.dbPath : 'MySQL · ' + storage.host + ':' + storage.port + '/' + storage.database],
      ['数据库连接', state.dbTestPassed ? '已通过连接测试' : '尚未测试通过'],
      ['Edge TTS', state.envReady ? '已验证可用' : '尚未验证'],
      ['Python 环境', env.installPiper ? (state.envReady ? '已部署并验证' : '尚未验证完成') : '不启用 Piper'],
      ['Piper 音色', env.installPiper ? env.voiceModel : '—'],
      ['管理员', admin.username + (admin.email ? ' · ' + admin.email : '')],
      ['站点名称', site.name],
      ['公开地址', site.publicUrl || '（未设置）'],
      ['默认音色', site.defaultVoice],
      ['代理密钥', site.proxyApiKey ? '已设置' : '未设置'],
    ];
    var container = $('initSummary');
    container.textContent = '';
    items.forEach(function (pair) {
      var box = document.createElement('div');
      box.className = 'init-summary-item';
      var label = document.createElement('span');
      label.textContent = pair[0];
      var val = document.createElement('strong');
      val.textContent = pair[1];
      box.appendChild(label);
      box.appendChild(val);
      container.appendChild(box);
    });
  }

  function setResult(id, kind, message) {
    var el = $(id);
    el.hidden = false;
    el.className = 'init-result' + (kind ? ' is-' + kind : '');
    el.textContent = message;
  }

  async function handleTestDatabase() {
    showAlert('');
    var btn = $('btnTestDb');
    btn.disabled = true;
    btn.textContent = '测试中…';
    try {
      var result = await apiJson('/api/init/test-database', 'POST', { storage: collectStorage() });
      if (result.ok) {
        state.dbTestPassed = true;
        setResult(
          'dbTestResult',
          result.type === 'mysql' && result.databaseExists === false ? 'warn' : 'ok',
          result.message || '连接成功',
        );
      } else {
        state.dbTestPassed = false;
        setResult('dbTestResult', 'bad', '连接失败：' + (result.error || '未知错误'));
      }
    } catch (error) {
      if (!error.locked) {
        state.dbTestPassed = false;
        setResult('dbTestResult', 'bad', error.message);
      }
    } finally {
      btn.textContent = '测试连接';
      updateNavigation();
    }
  }

  function renderDetectResult(data) {
    var map = {
      edge: data.edgeTts,
      python: data.python,
      venv: data.venv,
      piper: data.piper,
      voice: data.voice,
    };
    var piperEnabled = check('envInstallPiper');
    document.querySelectorAll('#envDetectResult .init-check-card').forEach(function (card) {
      var key = card.dataset.env;
      var info = map[key] || {};
      var span = card.querySelector('span');
      if (!piperEnabled && key !== 'edge') {
        card.classList.remove('is-ok', 'is-bad');
        if (span) span.textContent = '未启用 Piper，跳过';
        return;
      }
      var ok = Boolean(
        key === 'edge'
          ? info.ok
          : key === 'python'
            ? info.ok
            : key === 'venv'
              ? info.ok
              : key === 'piper'
                ? info.installed
                : info.ready,
      );
      card.classList.toggle('is-ok', ok);
      card.classList.toggle('is-bad', !ok);
      if (span) span.textContent = info.message || (ok ? '已就绪' : '不可用');
    });
  }

  function isEnvironmentReady(data) {
    if (!data || !data.edgeTts || !data.edgeTts.ok) return false;
    if (!check('envInstallPiper')) return true;
    return Boolean(data.python && data.python.ok && data.venv && data.venv.ok && data.piper && data.piper.installed && data.voice && data.voice.ready);
  }

  async function handleDetectEnvironment() {
    showAlert('');
    var btn = $('btnDetectEnv');
    btn.disabled = true;
    btn.textContent = '检测中…';
    try {
      var data = await apiJson('/api/init/detect-environment', 'POST', {
        storage: collectStorage(),
        environment: collectEnvironment(),
      });
      renderDetectResult(data);
      state.envReady = isEnvironmentReady(data);
    } catch (error) {
      if (!error.locked) showAlert(error.message);
    } finally {
      btn.textContent = '检测环境';
      updateNavigation();
    }
  }

  function badgeLabel(status) {
    if (status === 'done') return '完成';
    if (status === 'skipped') return '跳过';
    if (status === 'failed') return '失败';
    if (status === 'running') return '执行中';
    return '等待中';
  }

  function renderJob(container, statusEl, job, emptyText) {
    container.textContent = '';
    if (!job || !Array.isArray(job.steps) || job.steps.length === 0) {
      var empty = document.createElement('div');
      empty.className = 'init-log-empty';
      empty.textContent = emptyText || '等待开始…';
      container.appendChild(empty);
      if (statusEl) statusEl.textContent = '';
      return;
    }
    if (statusEl) {
      statusEl.textContent =
        job.status === 'running'
          ? '执行中…'
          : job.status === 'succeeded'
            ? '全部完成'
            : job.status === 'failed'
              ? '执行失败'
              : job.status;
    }
    job.steps.forEach(function (step) {
      var block = document.createElement('div');
      block.className = 'init-log-step';
      var title = document.createElement('div');
      title.className = 'init-log-title';
      var badge = document.createElement('span');
      badge.className = 'init-log-badge is-' + step.status;
      badge.textContent = badgeLabel(step.status);
      var text = document.createElement('span');
      text.textContent = step.title;
      title.appendChild(badge);
      title.appendChild(text);
      block.appendChild(title);
      if (Array.isArray(step.logs) && step.logs.length > 0) {
        var lines = document.createElement('pre');
        lines.className = 'init-log-lines';
        lines.textContent = step.logs.join('\n');
        block.appendChild(lines);
      }
      container.appendChild(block);
    });
    container.scrollTop = container.scrollHeight;
  }

  function stopPolling() {
    if (state.pollTimer) {
      clearTimeout(state.pollTimer);
      state.pollTimer = null;
    }
  }

  function pollJob(options) {
    stopPolling();
    var maxAttempts = 1800;
    var attempts = 0;
    function tick() {
      apiJson('/api/init/job', 'GET')
        .then(function (job) {
          renderJob(options.container, options.statusEl, job, options.emptyText);
          if (!job || job.status !== 'running') {
            state.jobRunning = false;
            updateNavigation();
            if (typeof options.onDone === 'function') options.onDone(job);
            return;
          }
          attempts += 1;
          if (attempts > maxAttempts) {
            state.jobRunning = false;
            updateNavigation();
            if (typeof options.onDone === 'function') {
              options.onDone({ status: 'failed', error: '等待任务超时，请刷新页面查看进度' });
            }
            return;
          }
          state.pollTimer = setTimeout(tick, 600);
        })
        .catch(function (error) {
          if (error.locked) return;
          state.jobRunning = false;
          updateNavigation();
          if (typeof options.onDone === 'function') {
            options.onDone({ status: 'failed', error: error.message });
          }
        });
    }
    tick();
  }

  function startEnvPolling() {
    state.jobRunning = true;
    updateNavigation();
    pollJob({
      container: $('envPrepareLogBody'),
      statusEl: $('envPrepareStatus'),
      emptyText: '正在启动环境准备…',
      onDone: function (job) {
        if (job && job.status === 'succeeded') {
          state.envReady = true;
          var piperEnabled = check('envInstallPiper');
          setResult(
            'envPrepareResult',
            'ok',
            piperEnabled
              ? '环境准备完成：Edge TTS 已验证，Python 虚拟环境、piper-tts、音色模型与本地语音合成均已验证通过，配置已写入 .env 与数据库。'
              : 'Edge TTS 验证通过，配置已写入 .env 与数据库。',
          );
          refreshEnvironmentAfterPrepare();
        } else {
          state.envReady = false;
          setResult('envPrepareResult', 'bad', '环境准备失败：' + ((job && job.error) || '请查看上方日志'));
        }
        updateNavigation();
      },
    });
  }

  async function refreshEnvironmentAfterPrepare() {
    try {
      var data = await apiJson('/api/init/detect-environment', 'POST', {
        storage: collectStorage(),
        environment: collectEnvironment(),
      });
      renderDetectResult(data);
      if (isEnvironmentReady(data)) state.envReady = true;
    } catch (error) {
      if (!error.locked) console.error('[init] Post-prepare detection failed:', error);
    }
    updateNavigation();
  }

  async function handlePrepareEnvironment() {
    showAlert('');
    try {
      $('envPrepareLogs').hidden = false;
      $('envPrepareResult').hidden = true;
      await apiJson('/api/init/prepare-environment', 'POST', {
        storage: collectStorage(),
        environment: collectEnvironment(),
      });
      startEnvPolling();
    } catch (error) {
      if (!error.locked) {
        if (error.status === 409 && error.data && error.data.job) {
          startEnvPolling();
        } else {
          showAlert(error.message);
        }
      }
    }
  }

  function validateAdmin() {
    var admin = collectAdmin();
    if (admin.username.length < 2) return '管理员用户名至少 2 位';
    if (admin.password.length < 8) return '管理员密码至少 8 位';
    if (admin.password !== admin.confirmPassword) return '两次输入的管理员密码不一致';
    if (admin.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(admin.email)) return '管理员邮箱格式不正确';
    return '';
  }

  function validateSite() {
    var site = collectSite();
    if (!site.name) return '站点名称不能为空';
    if (site.publicUrl) {
      try {
        var parsed = new URL(site.publicUrl);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return '站点公开地址仅支持 http 或 https';
      } catch (error) {
        return '站点公开地址不是有效的 URL';
      }
    }
    return '';
  }

  function handleNext() {
    showAlert('');
    var step = state.step;
    if (step === 1 && !state.dbTestPassed) {
      showAlert('请先点击“测试连接”并确认数据库连接成功');
      return;
    }
    if (step === 2 && !state.envReady) {
      showAlert('请先完成本页的 Edge TTS 验证与环境准备（或点击“检测环境”确认全部通过）');
      return;
    }
    if (step === 3) {
      var adminError = validateAdmin();
      if (adminError) {
        showAlert(adminError);
        return;
      }
    }
    if (step === 4) {
      var siteError = validateSite();
      if (siteError) {
        showAlert(siteError);
        return;
      }
    }
    setStep(Math.min(5, step + 1));
  }

  function handleStartInitialize() {
    showAlert('');
    if (!state.dbTestPassed) {
      setStep(1);
      showAlert('数据库连接尚未测试通过，请重新测试');
      return;
    }
    if (!state.envReady) {
      setStep(2);
      showAlert('Edge TTS 与环境尚未验证通过，请先完成环境准备');
      return;
    }
    var adminError = validateAdmin();
    if (adminError) {
      setStep(3);
      showAlert(adminError);
      return;
    }
    var siteError = validateSite();
    if (siteError) {
      setStep(4);
      showAlert(siteError);
      return;
    }
    var payload = {
      storage: collectStorage(),
      environment: collectEnvironment(),
      admin: collectAdmin(),
      site: collectSite(),
    };
    $('initLogs').hidden = false;
    $('initResult').hidden = true;
    $('initSuccess').hidden = true;
    $('initSummary').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    apiJson('/api/init/initialize', 'POST', payload)
      .then(function () {
        startInitPolling();
      })
      .catch(function (error) {
        if (error.locked) return;
        if (error.status === 409 && error.data && error.data.job) {
          startInitPolling();
          return;
        }
        setResult('initResult', 'bad', '启动初始化失败：' + error.message);
      });
  }

  function startInitPolling() {
    state.jobRunning = true;
    updateNavigation();
    pollJob({
      container: $('initLogBody'),
      statusEl: $('initJobStatus'),
      emptyText: '正在启动初始化…',
      onDone: function (job) {
        if (job && job.status === 'succeeded') {
          state.initCompleted = true;
          state.jobRunning = false;
          $('initLogs').hidden = false;
          $('initSuccess').hidden = false;
          $('btnStartInit').hidden = true;
          $('btnEnterSite').hidden = false;
          $('btnPrev').disabled = true;
          renderStepDone();
          var target = (job && job.redirect) || '/';
          setTimeout(function () {
            window.location.replace(target);
          }, 1800);
        } else {
          setResult('initResult', 'bad', '初始化失败：' + ((job && job.error) || '请查看日志后重试'));
          updateNavigation();
        }
      },
    });
  }

  function renderStepDone() {
    document.querySelectorAll('#initSteps li').forEach(function (item) {
      item.classList.add('is-done');
      item.classList.remove('is-clickable');
    });
    $('initKicker').textContent = '初始化完成';
    $('initTitle').textContent = '初始化完成';
    $('initSubtitle').textContent = '安装向导已锁定，站点即将进入正常服务。';
  }

  function generateProxyKey() {
    var bytes = new Uint8Array(24);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    }
    var hex = Array.prototype.map
      .call(bytes, function (b) {
        return b.toString(16).padStart(2, '0');
      })
      .join('');
    $('siteProxyApiKey').value = 'lp_' + hex;
  }

  function resumeFromStatus(status) {
    if (status.completed) {
      state.initCompleted = true;
      return;
    }
    var job = status.job;
    if (job && job.status === 'running') {
      if (job.type === 'initialize') {
        setStep(5);
        state.maxStep = 5;
        $('initLogs').hidden = false;
        renderJob($('initLogBody'), $('initJobStatus'), job, '正在初始化…');
        startInitPolling();
      } else if (job.type === 'prepare-env') {
        setStep(2);
        $('envPrepareLogs').hidden = false;
        renderJob($('envPrepareLogBody'), $('envPrepareStatus'), job, '正在准备环境…');
        startEnvPolling();
      }
    }
  }

  function bindEvents() {
    document.querySelectorAll('input[name="storageType"]').forEach(function (radio) {
      radio.addEventListener('change', syncStorageType);
    });
    [
      'mysqlHost', 'mysqlPort', 'mysqlUser', 'mysqlPassword', 'mysqlDatabase',
      'mysqlCreateDatabase', 'jsonDbPath',
    ].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', resetDbTest);
      if (el) el.addEventListener('change', resetDbTest);
    });
    $('envInstallPiper').addEventListener('change', syncEnvFields);
    [
      'envPythonBin', 'envVenvDir', 'envVoicesDir', 'envVoiceModel', 'envVoiceMap',
    ].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', function () {
        state.envReady = false;
        resetEnvStatus();
        updateNavigation();
      });
    });

    $('btnTestDb').addEventListener('click', handleTestDatabase);
    $('btnDetectEnv').addEventListener('click', handleDetectEnvironment);
    $('btnPrepareEnv').addEventListener('click', handlePrepareEnvironment);
    $('btnNext').addEventListener('click', handleNext);
    $('btnPrev').addEventListener('click', function () {
      if (!state.jobRunning && state.step > 1) setStep(state.step - 1);
    });
    $('btnStartInit').addEventListener('click', handleStartInitialize);
    $('generateProxyKey').addEventListener('click', generateProxyKey);

    document.querySelectorAll('#initSteps li').forEach(function (item) {
      item.addEventListener('click', function () {
        var index = Number(item.dataset.step);
        if (!state.jobRunning && index <= state.maxStep && index !== state.step) {
          setStep(index);
        }
      });
    });

    window.addEventListener('beforeunload', function (event) {
      if (state.jobRunning) {
        event.preventDefault();
        event.returnValue = '';
      }
    });
  }

  async function boot() {
    try {
      var stored = null;
      try {
        stored = localStorage.getItem('lp_theme');
      } catch (error) {
        console.warn('[init] Cannot read theme preference:', error);
      }
      var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.setAttribute('data-theme', stored || (prefersDark ? 'dark' : 'light'));

      bindEvents();
      var status = await apiJson('/api/init/status', 'GET');
      fillDefaults(status);
      setStep(1);
      resumeFromStatus(status);
    } catch (error) {
      if (error.locked) return;
      console.error('[init] Boot failed:', error);
      showAlert('加载初始化向导失败：' + error.message);
    }
  }

  boot();
})();

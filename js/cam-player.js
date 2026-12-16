/* =========================================================
   CamPlayer —— “明厨亮灶”实时监控播放组件（原生 JS，无框架）
   ---------------------------------------------------------
   设计要点：渲染层与传输层分离
   - 传输层 StreamTransport：默认 MockStreamTransport，模拟
     “信令握手 → 首帧缓冲 → 直播 → 链路抖动重连”全流程；
     生产环境替换为 WebRTC / HLS 适配器即可，接口保持一致：
       adapter.open() / adapter.close() / adapter.on(name, fn)
       adapter 事件：state({state, info}) / stats({fps, bitrate, latency, loss})
   - 渲染层：canvas 逐帧绘制画面 + DOM OSD（状态/编号/时码/码率），
     不依赖 <video>，可直接嵌入任意容器
   - 对外 API：CamPlayer.create(container, options)
   ========================================================= */
(function (global) {
  'use strict';

  const STATE_TEXT = {
    idle: '待接入',
    connecting: '连接中',
    buffering: '首帧缓冲',
    live: 'LIVE',
    reconnecting: '重连中',
    offline: '离线',
    error: '异常'
  };

  const COVER_MSG = {
    idle: '等待视频流接入…',
    connecting: '正在建立安全连接…',
    buffering: '首帧解码中…',
    reconnecting: '网络抖动，正在重连…',
    offline: '摄像头离线，等待恢复…',
    error: '视频流异常，请重试'
  };

  const pad2 = n => String(n).padStart(2, '0');

  /* =========================================================
     传输层：模拟视频流（生产替换为 WebRTC / HLS 适配器）
     ========================================================= */
  function MockStreamTransport(camera, options) {
    this.camera = camera || {};
    this.options = options || {};
    this.state = 'idle';
    this.handlers = {};
    this.timers = [];
    this.statsTimer = null;
    this.stats = null;
  }

  MockStreamTransport.prototype.on = function (name, fn) {
    (this.handlers[name] || (this.handlers[name] = [])).push(fn);
    return this;
  };

  MockStreamTransport.prototype._emit = function (name, payload) {
    (this.handlers[name] || []).forEach(function (fn) { fn(payload); });
  };

  MockStreamTransport.prototype._setState = function (state, info) {
    if (this.state === state) return;
    this.state = state;
    this._emit('state', { state: state, info: info || {} });
  };

  MockStreamTransport.prototype._later = function (fn, ms) {
    this.timers.push(setTimeout(fn, ms));
  };

  MockStreamTransport.prototype.open = function () {
    const self = this;
    this.close(true);
    this._setState('connecting');

    /* 模拟信令握手 RTT */
    const handshake = 480 + Math.random() * 520;
    this._later(function () {
      self._setState('buffering');
      /* 模拟首帧缓冲 */
      self._later(function () {
        self._setState('live');
        self._startStats();
        self._startJitter();
      }, 460 + Math.random() * 620);
    }, handshake);
  };

  MockStreamTransport.prototype._startStats = function () {
    const self = this;
    this._emitStats(true);
    this.statsTimer = setInterval(function () { self._emitStats(); }, 1000);
  };

  MockStreamTransport.prototype._emitStats = function (first) {
    this.stats = {
      fps: 24 + Math.round(Math.random() * 4),
      bitrate: +(1.6 + Math.random() * 1.3).toFixed(2),
      latency: 120 + Math.round(Math.random() * 110),
      loss: +(Math.random() * 0.6).toFixed(2),
      buffered: +(2.2 + Math.random() * 1.6).toFixed(1),
      keyframe: !!first
    };
    this._emit('stats', this.stats);
  };

  /* 模拟链路抖动：约 26~52 秒后短暂重连，可选项开启 */
  MockStreamTransport.prototype._startJitter = function () {
    if (!this.options.flaky) return;
    const self = this;
    this._later(function () {
      self._setState('reconnecting');
      self._later(function () {
        self._setState('live');
        self._startJitter();
      }, 1600 + Math.random() * 900);
    }, 26000 + Math.random() * 26000);
  };

  MockStreamTransport.prototype.close = function (silent) {
    this.timers.forEach(clearTimeout);
    this.timers = [];
    clearInterval(this.statsTimer);
    this.statsTimer = null;
    if (!silent) this._setState('idle');
  };

  /* =========================================================
     渲染层：canvas 模拟画面 + OSD
     ========================================================= */
  function drawCover(ctx, img, W, H, zoom, ox, oy) {
    const scale = Math.max(W / img.width, H / img.height) * zoom;
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, (W - dw) / 2 + ox, (H - dh) / 2 + oy, dw, dh);
  }

  function CamPlayer(container, options) {
    this.options = options || {};
    this.container = container;
    this.state = 'idle';
    this.stats = null;
    this.camera = null;
    this._img = null;
    this._imgReady = false;
    this._raf = null;
    this._lastDraw = 0;
    this._frame = 0;
    this._loopBound = this._loop.bind(this);
    this._buildDom();
    this._bindResize();
    this._startClock();
    this._raf = requestAnimationFrame(this._loopBound);
    if (this.options.camera) {
      this.setCamera(this.options.camera, { connect: this.options.autoConnect !== false });
    }
  }

  CamPlayer.prototype._buildDom = function () {
    const self = this;
    const root = this.root = document.createElement('div');
    root.className = 'cam-player';
    root.dataset.state = 'idle';

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'cam-canvas';
    root.appendChild(this.canvas);

    if (this.options.showOsd !== false) {
      const osd = document.createElement('div');
      osd.className = 'cam-osd';
      osd.innerHTML =
        '<span class="cam-osd-state"><i></i><b>待接入</b></span>' +
        '<span class="cam-osd-code">—</span>' +
        '<span class="cam-osd-time">--:--:--</span>';
      root.appendChild(osd);
      this.stateEl = osd.querySelector('b');
      this.codeEl = osd.querySelector('.cam-osd-code');
      this.timeEl = osd.querySelector('.cam-osd-time');
    }

    if (this.options.showStats !== false) {
      this.statsEl = document.createElement('span');
      this.statsEl.className = 'cam-stats';
      this.statsEl.textContent = '';
      root.appendChild(this.statsEl);
      root.dataset.stats = 'on';
    }

    const cover = document.createElement('div');
    cover.className = 'cam-cover';
    cover.innerHTML =
      '<span class="cam-spinner"></span>' +
      '<em>等待视频流接入…</em>' +
      '<i class="cam-cover-bar"><b></b></i>';
    root.appendChild(cover);
    this.coverMsg = cover.querySelector('em');

    this.container.innerHTML = '';
    this.container.appendChild(root);
    this._resize();
    self._paint(performance.now(), true);
  };

  CamPlayer.prototype._bindResize = function () {
    const self = this;
    if (typeof ResizeObserver === 'function') {
      this.ro = new ResizeObserver(function () { self._resize(); });
      this.ro.observe(this.root);
    }
  };

  CamPlayer.prototype._resize = function () {
    const w = this.root.clientWidth || 1;
    const h = this.root.clientHeight || 1;
    const dpr = Math.min(2, global.devicePixelRatio || 1);
    this.dpr = dpr;
    this.cssW = w;
    this.cssH = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx = this.canvas.getContext('2d');
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this._paint(performance.now(), true);
  };

  CamPlayer.prototype._startClock = function () {
    const self = this;
    function tick() {
      if (!self.timeEl) return;
      const d = new Date();
      self.timeEl.textContent = pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
    }
    tick();
    this._clockTimer = setInterval(tick, 1000);
  };

  CamPlayer.prototype._loop = function (ts) {
    this._raf = requestAnimationFrame(this._loopBound);
    if (this.state !== 'live' || document.hidden) return;
    if (ts - this._lastDraw < 90) return; // 约 11fps，降低大屏渲染压力
    this._lastDraw = ts;
    this._paint(ts);
  };

  CamPlayer.prototype._paint = function (ts, force) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const W = this.cssW;
    const H = this.cssH;
    if (!W || !H) return;
    if (this.state === 'reconnecting' && !force) return; // 重连时冻结最后一帧

    ctx.fillStyle = '#0a0604';
    ctx.fillRect(0, 0, W, H);
    if (!this._imgReady) return;

    const t = (ts || performance.now()) / 1000;
    /* 缓慢推拉 + 轻微机位抖动，模拟真实监控画面 */
    const zoom = 1.04 + Math.sin(t * 0.11) * 0.028;
    const ox = Math.sin(t * 2.1) * 1.2;
    const oy = Math.cos(t * 1.7) * 0.8;
    drawCover(ctx, this._img, W, H, zoom, ox, oy);

    /* 轻量噪点 */
    ctx.fillStyle = 'rgba(235, 205, 170, .07)';
    for (let i = 0; i < 26; i++) {
      ctx.fillRect(Math.random() * W, Math.random() * H, 1.6, 1.6);
    }
    this._frame++;
  };

  CamPlayer.prototype._loadPoster = function (src) {
    const self = this;
    if (!src) {
      this._img = null;
      this._imgReady = false;
      this._paint(performance.now(), true);
      return;
    }
    const img = new Image();
    img.decoding = 'async';
    img.onload = function () {
      self._img = img;
      self._imgReady = true;
      self._paint(performance.now(), true);
    };
    img.onerror = function () {
      self._imgReady = false;
    };
    img.src = src;
  };

  CamPlayer.prototype._setState = function (state) {
    if (this.state === state) return;
    this.state = state;
    this.root.dataset.state = state;
    if (this.stateEl) this.stateEl.textContent = STATE_TEXT[state] || state;
    if (this.coverMsg) this.coverMsg.textContent = COVER_MSG[state] || '';
    if (this.options.onState) this.options.onState(state, this);
  };

  CamPlayer.prototype._applyStats = function (s) {
    this.stats = s;
    if (this.statsEl) {
      this.statsEl.textContent = s.fps + 'fps · ' + s.bitrate + 'Mbps · ' + s.latency + 'ms';
    }
    if (this.options.onStats) this.options.onStats(s, this);
  };

  /* ---------------- 对外 API ---------------- */
  CamPlayer.prototype.setCamera = function (camera, opts) {
    opts = opts || {};
    const prev = this.camera;
    this.camera = camera || null;
    if (this.codeEl) this.codeEl.textContent = camera && camera.code ? camera.code : '—';

    if (!camera) {
      if (this.adapter) this.adapter.close(true);
      this._img = null;
      this._imgReady = false;
      this._setState('offline');
      this._paint(performance.now(), true);
      return;
    }

    if (!prev || prev.image !== camera.image) this._loadPoster(camera.image);

    /* 轮巡切换不重建链路；首帧/换源重连才走完整握手 */
    if (opts.connect === true) {
      this.connect(opts);
    } else if (!this.adapter && this.options.autoConnect !== false) {
      this.connect(opts);
    }
  };

  CamPlayer.prototype.connect = function (opts) {
    if (!this.camera) return;
    opts = opts || {};
    const self = this;
    if (this.adapter) this.adapter.close(true);

    this.adapter = new MockStreamTransport(this.camera, {
      flaky: opts.flaky != null ? opts.flaky : (this.options.flaky || this.camera.flaky)
    });
    this.adapter.on('state', function (p) { self._setState(p.state); });
    this.adapter.on('stats', function (s) { self._applyStats(s); });

    this.adapter.open();
  };

  CamPlayer.prototype.retry = function () {
    this.connect({ flaky: this.options.flaky });
  };

  CamPlayer.prototype.disconnect = function () {
    if (this.adapter) this.adapter.close();
    this._setState('idle');
  };

  CamPlayer.prototype.destroy = function () {
    if (this.adapter) this.adapter.close(true);
    cancelAnimationFrame(this._raf);
    clearInterval(this._clockTimer);
    if (this.ro) this.ro.disconnect();
    if (this.root.parentNode) this.root.parentNode.removeChild(this.root);
  };

  /* ---------------- 导出 ---------------- */
  global.CamPlayer = {
    create: function (container, options) {
      return new CamPlayer(container, options);
    },
    stateText: function (state) {
      return STATE_TEXT[state] || state;
    },
    STATE_TEXT: STATE_TEXT,
    MockStreamTransport: MockStreamTransport
  };
})(window);

/* =========================================================
   市级高校后勤数据大屏 - 交互与图表
   原生 JS + ECharts 5（本地 vendor）
   ---------------------------------------------------------
   路由说明（与现有单校系统拼接）：
   1) 本页 = 总门户：dashboard.html
   2) 单校系统保持原 hash 路由：index.html#/canteen/:id
   3) 地图点位 -> 抽屉 -> “进入食堂系统”深链到单校平台：
      index.html?school=:uniId&name=:校名#/canteen/:id
      （同一套模板按校名/主题色生成独立品牌，本地数据按学校隔离）
   4) 生产环境改造时，仅需把本文件的 Mock 数据替换为
      /api/bigscreen/* 接口，路由结构无需变化
   ========================================================= */
(function () {
  'use strict';

  const $ = (s, p) => (p || document).querySelector(s);
  const $$ = (s, p) => Array.from((p || document).querySelectorAll(s));
  const num = n => Number(n).toLocaleString('en-US');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const STATUS = {
    normal: { color: '#4fbf8a', text: '运行正常' },
    warn: { color: '#ffb32e', text: '预警' },
    error: { color: '#ff4d6d', text: '异常' },
    offline: { color: '#9a8774', text: '待接入' }
  };
  const statusOf = u => (u.integrated === false ? 'offline' : (u.status || 'normal'));
  const statusColor = u => STATUS[statusOf(u)].color;

  /* 按校名模糊匹配（榜单/告警里是简称或全称） */
  function findUni(name) {
    if (!name) return null;
    const list = BS_UNIVERSITIES;
    return list.filter(u => u.name === name || u.short === name)[0] ||
      list.filter(u => u.name.indexOf(name) === 0)[0] ||
      list.filter(u => name.indexOf(u.short) >= 0)[0] || null;
  }

  let toastTimer = null;
  function toast(msg) {
    const t = $('#dashToast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    t.style.animation = 'none';
    void t.offsetWidth;
    t.style.animation = '';
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2400);
  }

  function clockText() {
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }
  function setLastUpdate() {
    const el = $('#lastUpdate');
    if (el) el.textContent = '最后更新 ' + clockText();
  }

  /* 节假日提示：按当前日期给出假期/倒计时（演示用固定日期表） */
  const HOLIDAYS = [
    { name: '元旦', md: [1, 1], days: 3 },
    { name: '春节', md: [2, 17], days: 7 },
    { name: '清明节', md: [4, 5], days: 3 },
    { name: '劳动节', md: [5, 1], days: 5 },
    { name: '端午节', md: [6, 19], days: 3 },
    { name: '中秋节', md: [9, 25], days: 3 },
    { name: '国庆节', md: [10, 1], days: 7 }
  ];
  /* 计算节假日提示（头部与全市协同告警共用） */
  function holidayInfo() {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const y = now.getFullYear();
    const list = HOLIDAYS.map(function (h) {
      return { name: h.name, days: h.days, date: new Date(y, h.md[0] - 1, h.md[1]) };
    });
    const inHoliday = list.filter(function (h) {
      const end = new Date(h.date.getTime());
      end.setDate(end.getDate() + h.days - 1);
      return now >= h.date && now <= end;
    })[0];
    if (inHoliday) {
      const day = Math.round((now - inHoliday.date) / 86400000) + 1;
      return { active: true, name: inHoliday.name, day: day, diff: 0, text: inHoliday.name + '假期 · 第 ' + day + ' 天' };
    }
    const upcoming = list.filter(function (h) { return h.date > now; })
      .sort(function (a, b) { return a.date - b.date; })[0] ||
      { name: '元旦', date: new Date(y + 1, 0, 1) };
    const diff = Math.round((upcoming.date - now) / 86400000);
    return { active: false, name: upcoming.name, day: 0, diff: diff, text: '距离' + upcoming.name + '还有 ' + diff + ' 天' };
  }

  function initHolidayTip() {
    const el = $('#holidayTip');
    if (!el) return;
    const h = holidayInfo();
    el.textContent = h.text;
    el.classList.toggle('on', h.active);
  }

  const state = { view: 'city', active: null, activeKey: null, drawerTimer: null, camOffset: 0, camPlayers: [], camModalPlayer: null, dispatch: new Set(), mapPopUni: null, camModalCam: null, camReplay: false, focusUni: null, mapActive: false, amapReady: false };

  /* ================= 时钟 ================= */
  function initClock() {
    const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    const pad = n => String(n).padStart(2, '0');
    function tick() {
      const d = new Date();
      $('#dashTime').textContent = pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
      $('#dashDate').textContent = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + WEEK[d.getDay()];
    }
    tick();
    setInterval(tick, 1000);
  }

  /* ================= KPI ================= */
  function countUp(el, target, decimals) {
    decimals = decimals || 0;
    const start = performance.now();
    const dur = 900;
    function step(now) {
      const t = Math.min(1, (now - start) / dur);
      const v = target * (1 - Math.pow(1 - t, 3));
      el.textContent = decimals ? v.toFixed(decimals) : num(Math.round(v));
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function initKpis() {
    const online = BS_UNIVERSITIES.filter(u => u.integrated);
    const offline = BS_UNIVERSITIES.length - online.length;
    const canteenTotal = online.reduce((s, u) => s + u.canteenCount, 0);
    const orderTotal = BS_UNIVERSITIES.reduce((s, u) => s + (u.todayOrders || 0), 0);

    countUp($('#kpiSchools'), online.length);
    $('.kpi:nth-child(1) .kpi-label em').textContent = '全市 ' + BS_UNIVERSITIES.length + ' 所 · 待接入 ' + offline;
    countUp($('#kpiCanteens'), canteenTotal);
    countUp($('#kpiOrders'), orderTotal);
    countUp($('#kpiCross'), BS_CROSS.total / 10000, 1);
    countUp($('#kpiSafety'), 99.2, 1);
    countUp($('#kpiCold'), BS_COLDCHAIN.total);

    renderCrossPanel();
    $('#mapAlerts').textContent = String(BS_ALERTS.filter(a => a.level !== 'info').length);
  }

  /* ================= ECharts 公共 ================= */
  const AXIS_LABEL = { color: '#6d442c', fontSize: 10.5, fontFamily: 'Bahnschrift' };
  const SPLIT_LINE = { lineStyle: { color: 'rgba(141, 91, 63, .10)' } };
  const TOOLTIP = {
    trigger: 'item',
    backgroundColor: 'rgba(255, 250, 242, .94)',
    borderColor: 'rgba(141, 91, 63, .42)',
    borderWidth: 1,
    padding: [8, 10],
    textStyle: { color: '#33261a', fontSize: 11, lineHeight: 18 },
    extraCssText: 'box-shadow:0 0 20px rgba(141, 91, 63,.22);border-radius:2px;'
  };

  /* 联动学校下的跨校消费视图数据：金额/笔数/关联高校/趋势/路线 */
  function crossViewData(uni) {
    if (!uni) {
      return {
        amount: BS_CROSS.total,
        orders: BS_CROSS.orders,
        schools: BS_UNIVERSITIES.filter(u => u.integrated).length,
        rate: BS_CROSS.rate,
        routes: BS_CROSS.routes,
        trend: BS_CROSS.trend
      };
    }
    const routes = BS_CROSS.routes.filter(r => r.from === uni.id || r.to === uni.id);
    const amount = routes.reduce((s, r) => s + r.amount, 0);
    const orders = routes.reduce((s, r) => s + r.times, 0);
    const peers = {};
    routes.forEach(r => { peers[r.from === uni.id ? r.to : r.from] = 1; });
    const ratio = BS_CROSS.total ? amount / BS_CROSS.total : 0;
    return {
      amount: amount,
      orders: orders,
      schools: Object.keys(peers).length,
      rate: uni.crossRate || 0,
      routes: routes,
      trend: BS_CROSS.trend.map(v => +(v * ratio).toFixed(2))
    };
  }

  function crossTrendOption(trend) {
    const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0') + ':00');
    return {
      animationDuration: 900,
      grid: { left: 44, right: 8, top: 10, bottom: 18 },
      tooltip: Object.assign({}, TOOLTIP, {
        trigger: 'axis',
        formatter: p => '<b>' + p[0].axisValue + '</b><br/>跨校消费 ' + p[0].value + ' 万元'
      }),
      xAxis: {
        type: 'category',
        data: hours,
        boundaryGap: false,
        axisLine: { lineStyle: { color: 'rgba(141, 91, 63, .25)' } },
        axisTick: { show: false },
        axisLabel: Object.assign({}, AXIS_LABEL, { interval: 3, formatter: v => v.slice(0, 2) })
      },
      yAxis: {
        type: 'value',
        splitNumber: 2,
        axisLabel: Object.assign({}, AXIS_LABEL, { formatter: v => v + '万' }),
        splitLine: SPLIT_LINE,
        axisLine: { show: false }
      },
      series: [{
        type: 'line',
        data: trend,
        smooth: true,
        symbol: 'circle',
        symbolSize: 3,
        showSymbol: false,
        lineStyle: { width: 1.6, color: '#8d5b3f', shadowColor: 'rgba(141, 91, 63,.5)', shadowBlur: 10 },
        itemStyle: { color: '#8d5b3f' },
        emphasis: { focus: 'series' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(141, 91, 63, .34)' },
            { offset: .7, color: 'rgba(141, 91, 63, .08)' },
            { offset: 1, color: 'rgba(141, 91, 63, 0)' }
          ])
        }
      }]
    };
  }

  function initCrossTrend() {
    const chart = echarts.init($('#crossTrend'));
    chart.setOption(crossTrendOption(crossViewData(state.focusUni).trend));
    return chart;
  }

  function routeRankOption(routes) {
    const rows = (routes || []).slice().reverse();
    const empty = !rows.length;
    return {
      animationDuration: 900,
      grid: { left: 104, right: 42, top: 4, bottom: 2 },
      tooltip: Object.assign({}, TOOLTIP, {
        trigger: 'item',
        formatter: p => '<b>' + p.data.from + ' → ' + p.data.to + '</b><br/>消费金额 ' + num(p.value) + ' 元<br/>交易笔数 ' + num(p.data.times) + ' 笔'
      }),
      xAxis: { type: 'value', show: false, max: v => v.max * 1.05 },
      yAxis: {
        type: 'category',
        data: empty ? ['暂无跨校消费路线'] : rows.map(r => BS_UNI_MAP[r.from].short + ' → ' + BS_UNI_MAP[r.to].short),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: empty ? '#9a8774' : '#6d442c', fontSize: 10.5, fontFamily: 'Bahnschrift' }
      },
      series: [{
        type: 'bar',
        barWidth: 7,
        showBackground: true,
        backgroundStyle: { color: 'rgba(141, 91, 63, .16)', borderRadius: 4 },
        itemStyle: {
          borderRadius: [0, 4, 4, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: 'rgba(141, 91, 63, .45)' },
            { offset: 1, color: '#8d5b3f' }
          ]),
          shadowColor: 'rgba(141, 91, 63, .4)',
          shadowBlur: 6
        },
        label: {
          show: !empty,
          position: 'right',
          color: '#8d5b3f',
          fontSize: 9.5,
          fontFamily: 'Bahnschrift',
          formatter: p => (p.value / 10000).toFixed(1) + '万'
        },
        data: empty ? [0] : rows.map(r => ({ value: r.amount, from: BS_UNI_MAP[r.from].short, to: BS_UNI_MAP[r.to].short, times: r.times }))
      }]
    };
  }

  function initRouteRank() {
    const chart = echarts.init($('#routeRank'));
    chart.setOption(routeRankOption(crossViewData(state.focusUni).routes));
    return chart;
  }

  /* 联动筛选：同步左侧跨校面板的数量文案与两张图 */
  function renderCrossPanel() {
    const uni = state.focusUni;
    const d = crossViewData(uni);
    const totalEl = $('#crossTotal');
    if (totalEl) totalEl.textContent = '¥' + num(d.amount);
    const ordersEl = $('#crossOrders');
    if (ordersEl) ordersEl.textContent = num(d.orders);
    const schoolsEl = $('#crossSchools');
    if (schoolsEl) schoolsEl.textContent = d.schools;
    const rateEl = $('#crossRate');
    if (rateEl) rateEl.textContent = d.rate + '%';

    const trendTitle = $('#crossTrendTitle');
    if (trendTitle) trendTitle.textContent = uni ? '该校 24 小时跨校消费走势' : '24 小时跨校消费走势';
    const routeTitle = $('#routeTitle');
    if (routeTitle) routeTitle.textContent = uni ? '该校跨校消费路线' : '今日跨校消费 TOP 路线';
    const schoolsLabel = $('#crossSchoolsLabel');
    if (schoolsLabel) schoolsLabel.textContent = uni ? '关联高校' : '覆盖高校';
    const rateLabel = $('#crossRateLabel');
    if (rateLabel) rateLabel.textContent = uni ? '该校跨校占比' : '一卡通互通率';
    const tag = $('#crossTag');
    if (tag) {
      tag.textContent = uni ? uni.short : '全市一卡通';
      tag.classList.toggle('focus', !!uni);
    }

    if (!window.echarts) return;
    const trendChart = echarts.getInstanceByDom($('#crossTrend'));
    if (trendChart) trendChart.setOption(crossTrendOption(d.trend), true);
    const routeChart = echarts.getInstanceByDom($('#routeRank'));
    if (routeChart) routeChart.setOption(routeRankOption(d.routes), true);
  }

  /* 应用/取消学校联动筛选 */
  function focusSchool(uni) {
    state.focusUni = uni || null;
    const chip = $('#focusChip');
    if (chip) {
      chip.hidden = !uni;
      if (uni) $('#focusName').textContent = uni.short;
    }
    renderCrossPanel();
    initAlerts();
    initPlateList();
    if (uni) {
      if (state.amapReady && window.AMapRenderer) AMapRenderer.highlightSchool(uni);
      toast('已联动筛选 · ' + uni.short);
    } else {
      if (state.amapReady && window.AMapRenderer) AMapRenderer.resetHighlight();
    }
  }

  function initDishRank() {
    const el = $('#dishRank');
    const chart = echarts.init(el);
    const rows = BS_DISH_RANK.slice().reverse();
    const max = Math.max.apply(null, BS_DISH_RANK.map(d => d.value));
    const colorAt = i => {
      const idx = rows.length - 1 - i; // 原始排名
      if (idx === 0) return ['rgba(190, 130, 20, .45)', '#ffcf5a'];
      if (idx === 1) return ['rgba(141, 91, 63, .45)', '#8d5b3f'];
      if (idx === 2) return ['rgba(20, 120, 90, .42)', '#4fbf8a'];
      return ['rgba(141, 91, 63, .35)', '#a8652f'];
    };
    chart.setOption({
      animationDuration: 900,
      grid: { left: 112, right: 46, top: 4, bottom: 2 },
      tooltip: Object.assign({}, TOOLTIP, {
        trigger: 'item',
        formatter: p => '<b>' + p.data.dish + '</b><br/>' + p.data.school + '<br/>今日销量 ' + num(p.value) + ' 份'
      }),
      xAxis: { type: 'value', show: false, max: max * 1.04 },
      yAxis: {
        type: 'category',
        data: rows.map(d => d.dish.length > 9 ? d.dish.slice(0, 9) + '…' : d.dish),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#6d442c', fontSize: 10.5, formatter: (v, i) => (i + 1) + '  ' + v }
      },
      series: [{
        type: 'bar',
        barWidth: 6,
        showBackground: true,
        backgroundStyle: { color: 'rgba(141, 91, 63, .14)', borderRadius: 3 },
        label: {
          show: true,
          position: 'right',
          color: '#7a6a5a',
          fontSize: 9,
          fontFamily: 'Bahnschrift',
          formatter: p => num(p.value)
        },
        data: rows.map((d, i) => {
          const c = colorAt(i);
          return {
            value: d.value,
            dish: d.dish,
            school: d.school,
            itemStyle: {
              borderRadius: [0, 3, 3, 0],
              color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                { offset: 0, color: c[0] },
                { offset: 1, color: c[1] }
              ])
            }
          };
        })
      }]
    });
    return chart;
  }

  function initPlateList() {
    const focus = state.focusUni;
    const all = (BS_PLATE_RANK || []).map(function (r, i) {
      return { school: r.school, rate: r.rate, rank: i + 1, uni: findUni(r.school) };
    });
    const list = focus ? all.filter(function (r) { return r.uni && r.uni.id === focus.id; }) : all;
    if (!list.length) {
      $('#plateList').innerHTML = '<div class="empty-tip">' +
        (focus ? '暂无该校光盘行动数据' : '暂无光盘行动数据') + '</div>';
      return;
    }
    $('#plateList').innerHTML = list.map(function (r) {
      const cls = r.rank <= 3 ? ' top' + r.rank : '';
      /* 以 94% 为基准做视觉压缩，让 95%~99% 之间的差距更明显 */
      const w = Math.max(6, Math.min(100, (r.rate - 94) / 6 * 100));
      return '<div class="plate-row' + (r.uni ? ' clickable' : '') + '"' + (r.uni ? ' data-uni="' + r.uni.id + '"' : '') + '>' +
        '<span class="plate-rank' + cls + '">' + r.rank + '</span>' +
        '<span class="plate-name">' + esc(r.school) + '</span>' +
        '<span class="plate-bar"><i style="width:' + w.toFixed(1) + '%"></i></span>' +
        '<span class="plate-val">' + r.rate.toFixed(1) + '%</span>' +
        '</div>';
    }).join('');
    $$('#plateList .plate-row[data-uni]').forEach(function (row) {
      row.onclick = function () {
        const u = BS_UNIVERSITIES.filter(x => x.id === row.dataset.uni)[0];
        if (u) openDrawer({ kind: 'school', uni: u });
      };
    });
  }

  /* ================= 物资 / 告警 / 通报 ================= */
  function initInventory() {
    const list = BS_INVENTORY || [];
    if (!list.length) {
      $('#invList').innerHTML = '<div class="empty-tip">暂无库存数据，请稍后重试</div>';
      return;
    }
    $('#invList').innerHTML = list.map(function (it) {
      const pct = Math.min(100, it.days / it.total * 100);
      const level = it.days <= 1.7 ? 'error' : (it.days <= 2.4 ? 'warn' : '');
      const needs = !!level;
      const done = state.dispatch.has(it.name);
      return '<div class="inv-row' + (needs ? ' has-action' : '') + '" title="' + esc(it.name + ' 库存 ' + it.stock) + '">' +
        '<span class="inv-name">' + esc(it.name) + '</span>' +
        '<span class="inv-bar"><i class="' + level + '" style="width:' + pct.toFixed(1) + '%"></i></span>' +
        '<span class="inv-val"><b>' + it.days.toFixed(1) + '</b><em> 天</em></span>' +
        (needs ? '<button class="inv-dispatch" type="button" data-name="' + esc(it.name) + '"' + (done ? ' disabled' : '') + '>' + (done ? '已派单' : '派单') + '</button>' : '') +
        '</div>';
    }).join('');
    $$('#invList .inv-dispatch').forEach(function (b) {
      b.onclick = function () {
        state.dispatch.add(b.dataset.name);
        b.textContent = '已派单';
        b.disabled = true;
        toast('已生成补货工单 · ' + b.dataset.name + ' · 已通知中心库调度');
      };
    });
  }

  function initAlerts() {
    const focus = state.focusUni;
    const all = BS_ALERTS || [];
    const list = focus ? all.filter(function (a) {
      const u = findUni(a.school);
      return u && u.id === focus.id;
    }) : all;

    /* 面板角标同步联动状态，点击可取消 */
    const tag = $('#alertTag');
    if (tag) {
      tag.textContent = focus ? '联动 · ' + focus.short : '实时处置';
      tag.classList.toggle('focus', !!focus);
      tag.title = focus ? '点击取消联动筛选' : '';
    }

    /* 节假日提醒置顶：与头部提示共用同一套日期计算 */
    const h = holidayInfo();
    const hText = h.active
      ? h.name + '假期第 ' + h.day + ' 天，在校就餐人数预计上升，请各校提前排班备货'
      : '距离' + h.name + '还有 ' + h.diff + ' 天，节前聚餐需求预计上升，建议各校提前排班备货';
    const items = ['<div class="alert holiday">' +
      '<span class="alert-time">提示</span>' +
      '<div class="alert-main"><b>节假日提醒 · ' + esc(h.name) + '</b><p>' + esc(hText) + '</p></div>' +
      '</div>'];

    if (list.length) {
      list.forEach(function (a) {
        const uni = findUni(a.school);
        items.push('<div class="alert ' + a.level + (uni ? ' clickable' : '') + '"' + (uni ? ' data-uni="' + uni.id + '"' : '') + '>' +
          '<span class="alert-time">' + a.time + '</span>' +
          '<div class="alert-main"><b>' + esc(a.school) + '</b><p>' + esc(a.text) + '</p></div>' +
          '</div>');
      });
    } else {
      items.push('<div class="alert-empty">' +
        (focus ? '该校暂无协同告警，运行平稳' : '暂无告警，系统运行平稳') + '</div>');
    }

    const html = items.join('');
    const listEl = $('#alertList');
    listEl.innerHTML = '<div class="alert-track">' + html + '</div>';
    /* 内容超出容器才复制一份做无缝滚动，条目较少时保持静态避免重复展示 */
    const track = listEl.firstChild;
    if (track.scrollHeight > listEl.clientHeight) {
      track.innerHTML = html + html;
      track.classList.add('roll');
    }
    $$('#alertList .alert[data-uni]').forEach(function (el) {
      el.onclick = function () {
        const u = BS_UNIVERSITIES.filter(x => x.id === el.dataset.uni)[0];
        if (u) openDrawer({ kind: 'school', uni: u });
      };
    });
  }

  function initTicker() {
    const text = BS_TICKER.join('　　◆　　');
    $('#tickerText').parentNode.innerHTML = '<span>' + esc(text) + '</span><span>' + esc(text) + '</span>';
  }

  /* ================= 明厨亮灶（CamPlayer 流媒体组件） ================= */
  function camMarkup(m, idx) {
    return '<div class="cam" data-idx="' + idx + '" title="点击放大">' +
      '<div class="cam-slot"></div>' +
      '<span class="cam-ai ' + (m.ai === 'warn' ? 'warn' : '') + '">' + (m.ai === 'warn' ? '⚠ ' : '✓ ') + esc(m.tag) + '</span>' +
      '<div class="cam-bottom"><b>' + esc(m.school) + '</b><i>' + esc(m.canteen) + ' · 冷库 ' + m.temp + '</i></div>' +
      '</div>';
  }

  function renderCams() {
    const grid = $('#camGrid');
    if (!state.camPlayers.length) {
      grid.innerHTML = [0, 1, 2, 3].map(function (i) {
        return camMarkup(BS_MONITORS[i % BS_MONITORS.length], i);
      }).join('');
      $$('#camGrid .cam', grid).forEach(function (el, i) {
        const player = CamPlayer.create($('.cam-slot', el), {
          showStats: false,
          autoConnect: false
        });
        state.camPlayers.push(player);
        el.addEventListener('click', function () {
          if (player.camera) openCam(player.camera);
        });
      });
    }

    $$('#camGrid .cam', grid).forEach(function (el, i) {
      const idx = (state.camOffset + i) % BS_MONITORS.length;
      const m = BS_MONITORS[idx];
      el.dataset.idx = idx;
      const title = $('.cam-bottom b', el);
      const sub = $('.cam-bottom i', el);
      const ai = $('.cam-ai', el);
      if (title) title.textContent = m.school;
      if (sub) sub.textContent = m.canteen + ' · 冷库 ' + m.temp;
      if (ai) {
        ai.className = 'cam-ai' + (m.ai === 'warn' ? ' warn' : '');
        ai.textContent = (m.ai === 'warn' ? '⚠ ' : '✓ ') + m.tag;
      }
      const player = state.camPlayers[i];
      if (player) {
        /* 首帧走完整握手；后续轮巡只切换画面，不重建链路 */
        player.setCamera(m, { connect: !player.camera });
      }
    });
  }

  function ensureModalPlayer() {
    if (!state.camModalPlayer) {
      state.camModalPlayer = CamPlayer.create($('#camModalPlayer'), {
        showOsd: false,
        showStats: false,
        autoConnect: false,
        onState: function (s) {
          const live = $('#camModalLive');
          live.textContent = '● ' + CamPlayer.stateText(s);
          live.classList.toggle('wait', s !== 'live');
          if (s !== 'live') $('#camModalStats').textContent = '';
        },
        onStats: function (s) {
          $('#camModalStats').textContent = s.fps + 'fps · ' + s.bitrate + 'Mbps · ' +
            s.latency + 'ms · 丢包 ' + s.loss + '%';
        }
      });
    }
    return state.camModalPlayer;
  }

  function openCam(m) {
    if (!m) return;
    state.camModalCam = m;
    state.camReplay = false;
    const replayBtn = $('#camReplay');
    if (replayBtn) replayBtn.classList.remove('active');
    $('#camModalTitle').textContent = m.school + ' · ' + m.canteen;
    $('#camModalMeta').textContent = m.area + ' · 冷库 ' + m.temp + ' · AI：' + m.tag;
    $('#camModal').hidden = false;
    ensureModalPlayer().setCamera(m, { connect: true });
  }

  function closeCam() {
    $('#camModal').hidden = true;
    if (state.camModalPlayer) state.camModalPlayer.disconnect();
  }

  /* ================= 地图（高德 3D 卫星建筑） ================= */

  function initMap() {
    if (!window.AMapRenderer) {
      $('#mapError').hidden = false;
      return;
    }
    var ok = AMapRenderer.init({
      container: 'mapChart',
      schools: BS_UNIVERSITIES,
      uniMap: BS_UNI_MAP,
      routes: BS_CROSS.routes,
      getColor: statusColor,
      onSchoolClick: handleSchoolClick,
      onRouteClick: handleRouteClick,
      onMapClick: function () { hideMapPop(); }
    });
    if (ok) {
      state.amapReady = true;
      updateMapHud('city');
      updateEngineBadge();
    } else {
      $('#mapError').hidden = false;
    }
  }

  /* 高校棱柱点击 → 弹窗 + 联动筛选 */
  function handleSchoolClick(u, x, y) {
    var meta = { kind: 'school', uni: u };
    showMapPop(meta, x, y);
    focusSchool(u);
  }

  function hideMapPop() {
    var pop = $('#mapPop');
    if (pop) pop.hidden = true;
    state.mapPopUni = null;
  }

  function showMapPop(meta, x, y) {
    var u = meta.uni;
    if (!u) return;
    state.mapPopUni = u;
    var st = statusOf(u);
    $('#mpName').textContent = u.short;
    var tag = $('#mpStatus');
    tag.textContent = STATUS[st].text;
    tag.className = st;
    $('#mpMeta').textContent = u.district + ' · ' + u.zone + ' · ' + u.canteenCount + ' 个食堂 · ' + num(u.students) + ' 人';

    var anomaly = $('#mpAnomaly');
    var list = $('#mpAnomalyList');
    var anomalies = [];
    if (u.foodSafety && u.foodSafety < 98) anomalies.push('食安在线率 ' + u.foodSafety + '%');
    if (u.status === 'warn') anomalies.push('库存 / AI 预警');
    if (u.status === 'error') anomalies.push('冷链 / 食安异常');
    if (anomalies.length) {
      anomaly.hidden = false;
      list.innerHTML = anomalies.map(function (t) { return '<li>' + t + '</li>'; }).join('');
    } else {
      anomaly.hidden = true;
    }

    $('#mpStats').innerHTML =
      '<div><b>' + num(u.todayOrders) + '</b><span>今日订单</span></div>' +
      '<div><b>' + num(u.people) + '</b><span>就餐人数</span></div>' +
      '<div><b>' + (u.crossRate || 0) + '%</b><span>跨校消费率</span></div>';

    var pop = $('#mapPop');
    pop.hidden = false;
    /* 弹窗定位：高德 marker click 的 pixel 是相对地图容器的坐标 */
    var stage = $('.map-stage');
    var maxX = stage ? stage.clientWidth - 260 : 400;
    var maxY = stage ? stage.clientHeight - 220 : 300;
    pop.style.left = Math.max(8, Math.min(x || 0, maxX)) + 'px';
    pop.style.top = Math.max(8, Math.min(y || 0, maxY)) + 'px';
  }

  /* 航线点击 → 抽屉（路线详情） */
  function handleRouteClick(r, a, b) {
    toast(a.short + ' → ' + b.short + ' · 跨校消费 ' + num(r.amount) + ' 元');
  }

  function updateMapHud(view) {
    if (view === 'utown') {
      var townUnis = BS_UNIVERSITIES.filter(u => u.zone === '大学城');
      $('#mapPoints').textContent = townUnis.length;
      $('#mapOnline').textContent = townUnis.filter(u => u.integrated).reduce((s, u) => s + u.canteenCount, 0);
    } else {
      $('#mapPoints').textContent = BS_UNIVERSITIES.length;
      $('#mapOnline').textContent = BS_UNIVERSITIES.filter(u => u.integrated).reduce((s, u) => s + u.canteenCount, 0);
    }
  }


  function switchView(view, fromRoute) {
    if (view === state.view) {
      closeDrawer(true);
      if (!fromRoute) navigate(viewHash(), false);
      return;
    }
    closeDrawer(true);
    if (state.focusUni) focusSchool(null);
    state.view = view;
    if (state.amapReady && window.AMapRenderer) AMapRenderer.setView(view);
    updateMapHud(view);

    $$('.view-switch button').forEach(b => b.classList.toggle('on', b.dataset.view === view));
    const zone = $('#crumbZone');
    const sep = $('.crumb-sep');
    if (view === 'utown') {
      zone.hidden = false;
      sep.hidden = false;
    } else {
      zone.hidden = true;
      sep.hidden = true;
    }
    const flash = $('#mapFlash');
    flash.classList.remove('on');
    void flash.offsetWidth;
    flash.classList.add('on');

    if (!fromRoute) navigate(view === 'utown' ? '#/zone/utown' : '#/city', false);
  }

  /* ================= 地图 Roam 与状态徽章 ================= */
  function setMapRoam(on) {
    if (state.mapActive === on) { syncRoamTip(); return; }
    state.mapActive = on;
    if (state.amapReady && window.AMapRenderer) AMapRenderer.setRoam(on);
    syncRoamTip();
  }

  function updateEngineBadge() {
    const b = $('#engineBadge');
    if (!b) return;
    b.textContent = state.amapReady ? 'AMAP 3D' : '2D ENGINE';
    b.classList.toggle('on', state.amapReady);
  }

  function syncRoamTip() {
    const tip = $('#mapRoamTip');
    if (!tip) return;
    tip.hidden = false;
    tip.classList.toggle('on', !!state.mapActive);
    tip.textContent = state.mapActive ? '已激活 · 滚轮缩放 / 拖拽旋转' : '点击地图后启用缩放 / 旋转';
  }

  /* ================= Hash 路由 =================
     #/city              全市视图
     #/zone/utown        大学城区域视图
     #/school/:uniId     高校抽屉
     #/canteen/:key      食堂抽屉（key 如 cqust-1，兼容单校真实食堂 id 1~4） */
  function viewHash() {
    return state.view === 'utown' ? '#/zone/utown' : '#/city';
  }

  function navigate(hash, replace) {
    if (!hash || location.hash === hash) return;
    if (replace) history.replaceState(null, '', hash);
    else location.hash = hash;
  }

  function metaHash(meta) {
    return meta.kind === 'canteen'
      ? '#/canteen/' + meta.canteen.id
      : '#/school/' + meta.uni.id;
  }

  function metaKey(meta) {
    return meta.kind === 'canteen' ? 'canteen:' + meta.canteen.id : 'school:' + meta.uni.id;
  }

  function findCanteen(key) {
    const raw = String(key || '');
    let hit = null;
    BS_UNIVERSITIES.some(function (u) {
      return u.canteenList.some(function (c) {
        if (c.id === raw || (c.canteenId != null && String(c.canteenId) === raw)) {
          hit = { kind: 'canteen', uni: u, canteen: c };
          return true;
        }
        return false;
      });
    });
    return hit;
  }

  function applyRoute(hash) {
    const seg = String(hash || '').replace(/^#/, '').split('/').filter(Boolean);

    if (seg[0] === 'zone' && seg[1] === 'utown') {
      switchView('utown', true);
      return;
    }
    if (seg[0] === 'school' && seg[1]) {
      const uni = BS_UNI_MAP[seg[1]];
      if (uni) {
        if (state.view !== 'city') switchView('city', true);
        openDrawer({ kind: 'school', uni: uni }, true);
        return;
      }
    }
    if (seg[0] === 'canteen' && seg[1]) {
      const meta = findCanteen(seg[1]);
      if (meta) {
        openDrawer(meta, true);
        return;
      }
    }
    if (seg[0] === 'city' || !seg.length) {
      switchView('city', true);
      return;
    }
    navigate('#/city', true);
  }

  /* ================= 抽屉 ================= */
  function canteenAvgQueue(u) {
    if (!u.canteenList.length) return 0;
    return Math.round(u.canteenList.reduce((s, c) => s + c.queue, 0) / u.canteenList.length);
  }

  function openDrawer(meta, fromRoute) {
    const isCanteen = meta.kind === 'canteen';
    const uni = meta.uni;
    const canteen = meta.canteen || null;
    const key = metaKey(meta);
    const drawer = $('#drawer');
    state.active = meta;
    if (state.activeKey === key && drawer.classList.contains('open')) return;
    state.activeKey = key;

    const st = isCanteen ? canteen.status : statusOf(uni);
    const statusText = STATUS[st].text;
    const people = isCanteen ? canteen.people : uni.people;
    const queue = isCanteen ? canteen.queue : canteenAvgQueue(uni);
    const orders = isCanteen ? canteen.orders : uni.todayOrders;
    const safety = isCanteen ? canteen.safety : uni.foodSafety;
    const temp = isCanteen ? canteen.temp : -18.8;
    const crossRate = uni.integrated === false ? 0 : uni.crossRate;

    const body = [
      '<span class="dw-status ' + st + '">● ' + (uni.integrated === false ? '待接入' : '已接入 · 实时在线') + ' · ' + statusText + '</span>',
      '<h2 class="dw-title">' + esc(isCanteen ? canteen.name : uni.name) + '</h2>',
      '<p class="dw-sub">' + esc(uni.name) + ' · ' + esc(uni.district) + ' · ' + esc(uni.zone) +
        (isCanteen ? ' · ' + esc(canteen.id) : '') + '</p>',

      '<div class="dw-hero">' +
        '<div class="dw-cell"><small>实时就餐人数</small><b>' + num(people) + '<i>人</i></b></div>' +
        '<div class="dw-cell' + (queue > 20 ? ' warn' : '') + '"><small>当前排队</small><b>' + queue + '<i>人</i></b></div>' +
        '<div class="dw-cell"><small>今日订单</small><b>' + num(orders) + '<i>单</i></b></div>' +
        '<div class="dw-cell"><small>跨校消费占比</small><b>' + crossRate + '<i>%</i></b></div>' +
        '<div class="dw-cell"><small>食安评分</small><b>' + (safety || 0) + '<i>分</i></b></div>' +
        '<div class="dw-cell' + (temp > -18 ? ' error' : '') + '"><small>冷库温度</small><b>' + temp.toFixed(1) + '<i>℃</i></b></div>' +
      '</div>',

      '<div class="dw-section"><h4>所属食堂实时状态<em>共 ' + uni.canteenCount + ' 个</em></h4>' +
        uni.canteenList.map(function (c) {
          const link = c.canteenId
            ? '<button data-canteen="' + c.canteenId + '">进入 ›</button>'
            : '<span></span>';
          return '<div class="dw-canteen">' +
            '<span class="cn">' + esc(c.name) + '<small>' + num(c.people) + ' 人就餐 · 排队 ' + c.queue + ' 人</small></span>' +
            '<i class="dot ' + c.status + '"></i>' +
            '<span class="cq"><b>' + num(c.orders) + '</b> 单</span>' +
            link +
            '</div>';
        }).join('') +
      '</div>',

      '<div class="dw-note">数据经全市高校后勤数据中台汇聚，30 秒同步一次。' +
        (uni.integrated === false ? '<br/>该校尚未接入，当前展示为接入规划视图。' : '<br/>跨校消费已纳入全市一卡通统一清算。') +
      '</div>'
    ].join('');

    $('#dwBody').innerHTML = body;

    /* 底部操作：进入单校点餐 / 管理系统 */
    const brandName = uni.name.replace(/（.*?）/g, '');
    const schoolQuery = '?school=' + encodeURIComponent(uni.id) + '&name=' + encodeURIComponent(brandName);
    let href = 'index.html' + schoolQuery + '#/canteen/1';
    let label = '进入该校食堂点餐系统 →';
    let sub = '独立品牌 · ' + brandName + '食堂服务平台';
    if (uni.id === 'cqust') {
      href = isCanteen && canteen.canteenId ? 'index.html#/canteen/' + canteen.canteenId : 'index.html#/';
      sub = '直达重庆科技大学食堂服务平台';
    } else if (uni.integrated === false) {
      label = '查看该校规划样板平台 →';
      sub = '该校仍在接入中，可先体验同款单校模板';
    }
    $('#dwActions').innerHTML =
      '<button class="dw-trace" id="dwTraceBtn" type="button">食材溯源 · 扫码看产地</button>' +
      '<a class="dw-enter" href="' + href + '">' + label + '</a>' +
      '<span class="dw-enter-sub">' + sub + '</span>';

    const traceBtn = $('#dwTraceBtn');
    if (traceBtn) traceBtn.onclick = function () { openTrace(uni); };

    /* 抽屉里的食堂快捷深链 */
    $$('#dwBody .dw-canteen button').forEach(function (b) {
      b.onclick = function () { location.href = 'index.html#/canteen/' + b.dataset.canteen; };
    });

    drawer.hidden = false;
    requestAnimationFrame(function () { drawer.classList.add('open'); });

    if (!fromRoute) navigate(metaHash(meta), false);
  }

  function closeDrawer(silentHash) {
    const drawer = $('#drawer');
    state.active = null;
    state.activeKey = null;
    drawer.classList.remove('open');
    clearTimeout(state.drawerTimer);
    state.drawerTimer = setTimeout(function () {
      if (!drawer.classList.contains('open')) drawer.hidden = true;
    }, 340);
    if (!silentHash && /^#\/(canteen|school)\//.test(location.hash)) {
      history.replaceState(null, '', viewHash());
    }
  }

  /* ================= 刷新 / 溯源 / 兜底 ================= */
  function refreshDashboard(manual) {
    const btn = $('#refreshBtn');
    if (btn) {
      btn.classList.add('spin');
      setTimeout(function () { btn.classList.remove('spin'); }, 700);
    }
    initKpis();
    initInventory();
    initAlerts();
    initPlateList();
    setLastUpdate();
    if (manual) toast('数据已刷新 · 全市 ' + BS_UNIVERSITIES.length + ' 所高校已同步');
  }

  function openTrace(uni) {
    var foods = ['鲜猪肉', '大米', '青椒', '鸡蛋'];
    var origins = ['江津区 · 双福农产品中心', '长寿区 · 市级储备粮库', '潼南区 · 蔬菜基地', '合川区 · 蛋品基地'];
    var batches = ['CQ-20261109-0831', 'CQ-20261108-1205', 'CQ-20261107-2142', 'CQ-20261106-0918'];
    var tests = ['农残 / 兽残 合格', '重金属 合格', '农残 合格', '兽残 / 沙门氏菌 合格'];
    var i = uni ? (uni.todayOrders % foods.length) : 0;

    var food = foods[i];
    var origin = origins[i];
    var batch = batches[i];
    var test = tests[i];

    $('#traceSub').textContent = uni ? uni.name : '重庆高校食堂';
    $('#traceFood').textContent = food;
    $('#traceBatch').textContent = batch;
    $('#traceOrigin').textContent = origin;
    var testEl = $('#traceModal').querySelector('.trace-info b.ok');
    if (testEl) testEl.textContent = test;

    /* 生成真实二维码：编码溯源信息，扫码可查看食材产地与批次 */
    var qrEl = $('#traceQr');
    if (qrEl) {
      qrEl.innerHTML = '';
      var rawContent = '食材溯源 | ' + food + ' | 批次:' + batch + ' | 产地:' + origin + ' | 检测:' + test + ' | ' + (uni ? uni.short : '重庆高校');
      try {
        var qr = qrcode(0, 'M');
        qr.addData(rawContent);
        qr.make();
        var img = document.createElement('img');
        img.src = qr.createDataURL(4, 2);
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.display = 'block';
        qrEl.appendChild(img);
      } catch (e) {
        console.warn('[trace] 二维码生成失败：', e);
        qrEl.innerHTML = '<div style="text-align:center;color:#8d5b3f;font-size:11px;padding-top:28px;">二维码<br>加载失败</div>';
      }
    }

    $('#traceModal').hidden = false;
  }
  function closeTrace() {
    $('#traceModal').hidden = true;
    var qrEl = $('#traceQr');
    if (qrEl) qrEl.innerHTML = '';
  }

  function safeInit(el, fn, label) {
    try {
      fn();
    } catch (e) {
      console.warn('[bigscreen] ' + label + ' 渲染失败：', e);
      const dom = $(el);
      if (dom) dom.innerHTML = '<div class="empty-tip">' + label + '加载失败，请重试</div>';
    }
  }

  /* ================= 交互绑定 ================= */
  function bind() {
    /* 3D 地图默认锁定：点击地图后激活缩放/旋转，点击地图外部自动退出 */
    const mapEl = $('#mapChart');
    if (mapEl) {
      mapEl.addEventListener('click', function () { setMapRoam(true); });
    }
    const roamTip = $('#mapRoamTip');
    if (roamTip) {
      roamTip.addEventListener('click', function () { setMapRoam(true); });
    }
    document.addEventListener('mousedown', function (e) {
      if (!state.mapActive) return;
      const stage = $('.map-stage');
      if (stage && !stage.contains(e.target)) setMapRoam(false);
    });

    $$('.view-switch button').forEach(function (b) {
      b.onclick = function () {
        hideMapPop();
        if (b.dataset.view === 'reset' && state.focusUni) {
          focusSchool(null);
          toast('已取消联动筛选');
        }
        switchView(b.dataset.view === 'utown' ? 'utown' : 'city');
      };
    });
    $$('.crumb-item').forEach(function (b) {
      b.onclick = function () { if (b.dataset.view) switchView('city'); };
    });
    $('#drawerMask').onclick = function () { closeDrawer(); };
    $('#drawerClose').onclick = function () { closeDrawer(); };
    $('#camModalMask').onclick = closeCam;
    $('#camModalClose').onclick = closeCam;
    $('#camRetry').onclick = function () {
      if (state.camModalPlayer) state.camModalPlayer.retry();
    };
    $('#refreshBtn').onclick = function () { refreshDashboard(true); };

    $('#focusClear').onclick = function () {
      focusSchool(null);
      hideMapPop();
      toast('已取消联动筛选');
    };

    $('#alertTag').onclick = function () {
      if (!state.focusUni) return;
      focusSchool(null);
      hideMapPop();
      toast('已取消联动筛选');
    };

    $('#mapPopClose').onclick = hideMapPop;
    $('#mapPopDetail').onclick = function () {
      const u = state.mapPopUni;
      if (!u) return;
      hideMapPop();
      openDrawer({ kind: 'school', uni: u });
    };

    $('#traceClose').onclick = closeTrace;
    $('#traceMask').onclick = closeTrace;

    $('#camReplay').onclick = function () {
      state.camReplay = !state.camReplay;
      this.classList.toggle('active', state.camReplay);
      const live = $('#camModalLive');
      if (state.camReplay) {
        live.textContent = '● 回放 · 10:42:18';
        live.classList.remove('wait');
      } else if (state.camModalPlayer) {
        live.textContent = '● 实时画面';
      }
      toast(state.camReplay ? '已切换至历史回放（演示）' : '已恢复实时画面');
    };
    $('#camSwitch').onclick = function () {
      const cur = state.camModalCam;
      const idx = BS_MONITORS.indexOf(cur);
      const next = BS_MONITORS[(idx + 1) % BS_MONITORS.length];
      openCam(next);
      toast('已切换机位 · ' + next.school + ' · ' + next.canteen);
    };
    $('#camFull').onclick = function () {
      const box = $('.cam-modal-box');
      if (!document.fullscreenElement) {
        const req = box && (box.requestFullscreen || box.webkitRequestFullscreen);
        if (req) req.call(box);
      } else {
        document.exitFullscreen();
      }
    };
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeDrawer(); closeCam(); }
    });
    window.addEventListener('hashchange', function () { applyRoute(location.hash); });
  }

  /* ================= 实时模拟 ================= */
  function initLive() {
    let total = BS_CROSS.total;
    let orders = BS_CROSS.orders;
    setInterval(function () {
      total += 1200 + Math.round(Math.random() * 2600);
      orders += 60 + Math.round(Math.random() * 120);
      if (!state.focusUni) {
        const crossEl = $('#crossTotal');
        if (crossEl) crossEl.textContent = '¥' + num(total);
        const crossOrdersEl = $('#crossOrders');
        if (crossOrdersEl) crossOrdersEl.textContent = num(orders);
      }
      $('#kpiCross').textContent = (total / 10000).toFixed(1);
    }, 6000);

    let car = 0;
    const plates = ['渝A·C7216', '渝B·K9032', '渝C·A1187', '渝D·H6620'];
    setInterval(function () {
      car = (car + 1) % plates.length;
      $('#invCar').textContent = plates[car];
    }, 5000);
  }

  /* ================= 启动 ================= */
  function start() {
    initClock();
    initHolidayTip();
    initKpis();
    initInventory();
    initAlerts();
    initTicker();
    initPlateList();
    renderCams();
    setInterval(function () {
      state.camOffset = (state.camOffset + 1) % BS_MONITORS.length;
      renderCams();
    }, 5200);

    bind();
    setLastUpdate();
    setInterval(function () { refreshDashboard(false); }, 30000);

    if (window.echarts) {
      safeInit('#crossTrend', initCrossTrend, '跨校消费趋势');
      safeInit('#routeRank', initRouteRank, '跨校互通排行');
      safeInit('#dishRank', initDishRank, '热门菜品');
      window.addEventListener('resize', function () {
        $$('#crossTrend, #routeRank, #dishRank').forEach(function (el) {
          const c = echarts.getInstanceByDom(el);
          if (c) c.resize();
        });
      });
    }
    requestAnimationFrame(function () {
      initMap();
      if (!location.hash) history.replaceState(null, '', '#/city');
      applyRoute(location.hash);
    });
    initLive();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();

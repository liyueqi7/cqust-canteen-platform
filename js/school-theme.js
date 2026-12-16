/* =========================================================
   单校食堂服务平台 - 多校主题层
   ---------------------------------------------------------
   同一套前端模板服务全市高校：通过 URL 参数切换学校名称与主题色。
     index.html?school=cqu&name=重庆大学（虎溪校区）#/canteen/1
   - 不传参数 = 重庆科技大学（保持原有默认样式与本地数据）
   - 每所学校使用独立的 localStorage 命名空间，互不串数据
   - 大学城 8 校内置品牌配置，其余高校按传入名称 + 配色自动生成
   ========================================================= */
(function (global) {
  'use strict';

  const params = new URLSearchParams(location.search);
  const id = (params.get('school') || 'cqust').toLowerCase();
  const nameParam = params.get('name') || '';

  /* 内置品牌：primary/primaryDark/red/gold/bg/line/ink */
  const CAMPUS = {
    cqust: {
      name: '重庆科技大学',
      eng: 'CQUST CANTEEN PLATFORM',
      palette: null // 沿用 common.css 默认焦糖棕
    },
    cqu: {
      name: '重庆大学',
      eng: 'CQU CANTEEN PLATFORM',
      palette: { primary: '#1d5aa6', primaryDark: '#123e73', red: '#b8433f', gold: '#d8a63c', bg: '#eff4fb', line: '#d8e4f3', ink: '#1f2c3a' }
    },
    cqnu: {
      name: '重庆师范大学',
      eng: 'CQNU CANTEEN PLATFORM',
      palette: { primary: '#6a4fa3', primaryDark: '#493476', red: '#b0455a', gold: '#d8a63c', bg: '#f4f0fb', line: '#e2d9f3', ink: '#2c2438' }
    },
    cqmu: {
      name: '重庆医科大学',
      eng: 'CQMU CANTEEN PLATFORM',
      palette: { primary: '#9b2335', primaryDark: '#6d1623', red: '#b02a37', gold: '#c99a3c', bg: '#fbf0f2', line: '#eed7db', ink: '#3a1f24' }
    },
    cqdz: {
      name: '重庆电子科技职业大学',
      eng: 'CQET CANTEEN PLATFORM',
      palette: { primary: '#0f7a7a', primaryDark: '#0a5454', red: '#b0432f', gold: '#c9a03c', bg: '#eef8f7', line: '#d4ebe9', ink: '#1c3333' }
    },
    scfa: {
      name: '四川美术学院',
      eng: 'SCFA CANTEEN PLATFORM',
      palette: { primary: '#c65126', primaryDark: '#8c3718', red: '#b03c2c', gold: '#d9a441', bg: '#fdf3ec', line: '#f0ddcf', ink: '#3a271c' }
    },
    cqcm: {
      name: '重庆城市管理职业学院',
      eng: 'CQCM CANTEEN PLATFORM',
      palette: { primary: '#2f7d5f', primaryDark: '#1f5842', red: '#b04a3a', gold: '#cfa23c', bg: '#eff8f2', line: '#d7ecdf', ink: '#1e332a' }
    },
    cqyz: {
      name: '重庆医药高等专科学校',
      eng: 'CQYZ CANTEEN PLATFORM',
      palette: { primary: '#1f6f8b', primaryDark: '#14526a', red: '#b0432f', gold: '#c9a03c', bg: '#edf6f9', line: '#d3e8ef', ink: '#1c2f38' }
    }
  };

  /* 未内置高校：按 id 取一套预置配色，名称由大屏传入 */
  const EXTRA = [
    { primary: '#1d5aa6', primaryDark: '#123e73', red: '#b8433f', gold: '#d8a63c', bg: '#eff4fb', line: '#d8e4f3', ink: '#1f2c3a' },
    { primary: '#0f7a7a', primaryDark: '#0a5454', red: '#b0432f', gold: '#c9a03c', bg: '#eef8f7', line: '#d4ebe9', ink: '#1c3333' },
    { primary: '#6a4fa3', primaryDark: '#493476', red: '#b0455a', gold: '#d8a63c', bg: '#f4f0fb', line: '#e2d9f3', ink: '#2c2438' },
    { primary: '#c65126', primaryDark: '#8c3718', red: '#b03c2c', gold: '#d9a441', bg: '#fdf3ec', line: '#f0ddcf', ink: '#3a271c' }
  ];

  let cfg = CAMPUS[id];
  if (!cfg) {
    const hash = Array.from(id).reduce(function (s, ch) { return s + ch.charCodeAt(0); }, 0);
    cfg = {
      name: nameParam || '重庆高校',
      eng: 'CAMPUS CANTEEN PLATFORM',
      palette: EXTRA[hash % EXTRA.length]
    };
  }

  const ctx = {
    id: id,
    name: id === 'cqust' ? '重庆科技大学' : (nameParam || cfg.name),
    short: cfg.name,
    eng: cfg.eng,
    storePrefix: id === 'cqust' ? 'cqust_' : id + '_'
  };
  global.SCHOOL_CTX = ctx;

  /* 按学校替换食堂 / 档口 / 菜品 / 评价 / 联系方式（无数据集的高校保持默认示例） */
  if (typeof global.applySchoolMenu === 'function' && global.SCHOOL_MENUS && global.SCHOOL_MENUS[id]) {
    global.applySchoolMenu(id, ctx.name);
  }

  /* 主题色：覆盖 common.css 的全局变量 */
  if (cfg.palette) {
    const root = document.documentElement;
    Object.keys(cfg.palette).forEach(function (k) {
      root.style.setProperty('--' + k, cfg.palette[k]);
    });
  }

  /* 文案替换：标题 / 品牌栏 / 页脚 / 支付商户 */
  function setText(sel, text) {
    const el = document.querySelector(sel);
    if (el) el.textContent = text;
  }

  document.title = ctx.name + '食堂服务平台';
  document.body.dataset.school = id;
  setText('#brandTitle', ctx.name + '食堂服务平台');
  setText('#brandSub', ctx.eng);
  setText('#footerLine', '🍚 ' + ctx.name + '食堂服务平台 · 服务全校师生「干饭」事业');
  setText('#payBrand', ctx.name + '食堂服务平台');

  /* 轮播文案中的默认校名同步替换 */
  if (typeof BANNERS !== 'undefined' && ctx.name !== '重庆科技大学') {
    BANNERS.forEach(function (b) {
      b.title = String(b.title).replace(/重庆科技大学/g, ctx.name);
      b.lines = (b.lines || []).map(function (l) {
        return String(l).replace(/重庆科技大学/g, ctx.name);
      });
    });
  }
})(window);

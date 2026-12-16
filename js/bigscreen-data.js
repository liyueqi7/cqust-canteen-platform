/* =========================================================
   市级高校后勤数据大屏 - Mock 数据层
   ---------------------------------------------------------
   真实项目接入时，本文件整体由后端接口替换：
     GET /api/bigscreen/overview      -> kpi / cross / inventory
     GET /api/bigscreen/universities  -> universities（含坐标）
     GET /api/bigscreen/canteen/:id   -> 单店实时状态
     GET /api/bigscreen/monitors      -> 明厨亮灶流地址
   前端只依赖字段结构，不依赖数据来源。
   ========================================================= */

/* 在线生成监控画面（仅演示用） */
function bsImg(prompt, size) {
  return 'https://trae-api-cn.mchost.guru/api/ide/v1/text_to_image?prompt=' +
    encodeURIComponent(prompt) + '&image_size=' + (size || 'landscape_16_9');
}

/* ---------------- 高校（雷达点位） ----------------
   integrated: 是否已接入本系统
   zone: 用于区域下钻，目前重点做「大学城高教园区」
   canteenCount: 食堂数量
   ------------------------------------------------ */
const BS_UNIVERSITIES = [
  /* ===== 大学城高教园区（沙坪坝） ===== */
  { id: 'cqust', name: '重庆科技大学', short: '重科大', district: '沙坪坝区', zone: '大学城', lng: 106.2996, lat: 29.5993, students: 21000, canteenCount: 4, integrated: true, status: 'normal', crossRate: 18.6, todayOrders: 12860, people: 18320, foodSafety: 99.2, kitchen: 4 },
  { id: 'cqu', name: '重庆大学（虎溪校区）', short: '重庆大学', district: '沙坪坝区', zone: '大学城', lng: 106.3094, lat: 29.6060, students: 46000, canteenCount: 5, integrated: true, status: 'normal', crossRate: 21.4, todayOrders: 22430, people: 27600, foodSafety: 98.8, kitchen: 5 },
  { id: 'cqnu', name: '重庆师范大学（大学城）', short: '重庆师大', district: '沙坪坝区', zone: '大学城', lng: 106.2976, lat: 29.5928, students: 32000, canteenCount: 4, integrated: true, status: 'normal', crossRate: 16.2, todayOrders: 16820, people: 21200, foodSafety: 98.5, kitchen: 4 },
  { id: 'cqmu', name: '重庆医科大学（大学城）', short: '重庆医大', district: '沙坪坝区', zone: '大学城', lng: 106.3059, lat: 29.5860, students: 26000, canteenCount: 3, integrated: true, status: 'normal', crossRate: 14.8, todayOrders: 11960, people: 15200, foodSafety: 99.4, kitchen: 3 },
  { id: 'cqdz', name: '重庆电子科技职业大学', short: '电子科技职大', district: '沙坪坝区', zone: '大学城', lng: 106.3180, lat: 29.6034, students: 18000, canteenCount: 3, integrated: true, status: 'normal', crossRate: 12.6, todayOrders: 8640, people: 11800, foodSafety: 98.2, kitchen: 3 },
  { id: 'scfa', name: '四川美术学院（大学城）', short: '川美', district: '沙坪坝区', zone: '大学城', lng: 106.2925, lat: 29.6045, students: 9000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 9.8, todayOrders: 4120, people: 5600, foodSafety: 98.6, kitchen: 2 },
  { id: 'cqcm', name: '重庆城市管理职业学院', short: '城管职院', district: '沙坪坝区', zone: '大学城', lng: 106.3218, lat: 29.5970, students: 14000, canteenCount: 3, integrated: true, status: 'normal', crossRate: 11.2, todayOrders: 6280, people: 8400, foodSafety: 97.9, kitchen: 3 },
  { id: 'cqyz', name: '重庆医药高等专科学校', short: '医药高专', district: '沙坪坝区', zone: '大学城', lng: 106.3150, lat: 29.5920, students: 12000, canteenCount: 2, integrated: true, status: 'warn', crossRate: 10.4, todayOrders: 5480, people: 7600, foodSafety: 96.8, kitchen: 2 },

  /* ===== 沙坪坝老城 / 渝中 / 南岸 ===== */
  { id: 'cqu_s', name: '重庆大学（沙坪坝校区）', short: '重大老校区', district: '沙坪坝区', zone: '沙坪坝老城', lng: 106.4610, lat: 29.5700, students: 18000, canteenCount: 3, integrated: true, status: 'normal', crossRate: 19.2, todayOrders: 10260, people: 13600, foodSafety: 98.9, kitchen: 3 },
  { id: 'cqnu_s', name: '重庆师范大学（沙坪坝校区）', short: '师大老校区', district: '沙坪坝区', zone: '沙坪坝老城', lng: 106.4580, lat: 29.5630, students: 12000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 13.6, todayOrders: 5840, people: 7800, foodSafety: 98.1, kitchen: 2 },
  { id: 'swupl_s', name: '西南政法大学（沙坪坝校区）', short: '西政老校区', district: '沙坪坝区', zone: '沙坪坝老城', lng: 106.4560, lat: 29.5590, students: 8000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 15.8, todayOrders: 3920, people: 5200, foodSafety: 98.7, kitchen: 2 },
  { id: 'cqmu_y', name: '重庆医科大学（袁家岗）', short: '重医袁家岗', district: '渝中区', zone: '中心城区', lng: 106.5350, lat: 29.5360, students: 10000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 12.4, todayOrders: 4680, people: 6200, foodSafety: 99.3, kitchen: 2 },
  { id: 'cqupt', name: '重庆邮电大学', short: '重邮', district: '南岸区', zone: '中心城区', lng: 106.5830, lat: 29.5310, students: 24000, canteenCount: 4, integrated: true, status: 'warn', crossRate: 17.8, todayOrders: 13640, people: 17400, foodSafety: 97.5, kitchen: 4 },
  { id: 'cqjtu', name: '重庆交通大学（南岸）', short: '交大', district: '南岸区', zone: '中心城区', lng: 106.5800, lat: 29.5220, students: 20000, canteenCount: 3, integrated: true, status: 'normal', crossRate: 15.4, todayOrders: 10820, people: 13800, foodSafety: 98.4, kitchen: 3 },
  { id: 'ctbu', name: '重庆工商大学', short: '工商大学', district: '南岸区', zone: '中心城区', lng: 106.5730, lat: 29.5360, students: 28000, canteenCount: 4, integrated: true, status: 'normal', crossRate: 16.9, todayOrders: 15260, people: 19600, foodSafety: 98.6, kitchen: 4 },
  { id: 'cque', name: '重庆第二师范学院', short: '二师', district: '南岸区', zone: '中心城区', lng: 106.5970, lat: 29.5230, students: 11000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 10.8, todayOrders: 5240, people: 6900, foodSafety: 98.3, kitchen: 2 },
  { id: 'cqcy', name: '重庆财经学院', short: '财经学院', district: '巴南区', zone: '南部', lng: 106.5350, lat: 29.4260, students: 13000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 9.6, todayOrders: 5760, people: 7300, foodSafety: 97.8, kitchen: 2 },
  { id: 'cqgc_b', name: '重庆工程学院', short: '工程学院', district: '巴南区', zone: '南部', lng: 106.5600, lat: 29.4200, students: 15000, canteenCount: 3, integrated: true, status: 'normal', crossRate: 10.2, todayOrders: 6420, people: 8100, foodSafety: 98.0, kitchen: 3 },
  { id: 'cqwh', name: '重庆文化艺术职业学院', short: '文化艺术职院', district: '巴南区', zone: '南部', lng: 106.5500, lat: 29.4500, students: 6000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 8.4, todayOrders: 2860, people: 3700, foodSafety: 98.5, kitchen: 2 },
  { id: 'cqlg', name: '重庆理工大学（花溪）', short: '重理工', district: '巴南区', zone: '南部', lng: 106.5120, lat: 29.4580, students: 22000, canteenCount: 3, integrated: true, status: 'normal', crossRate: 14.2, todayOrders: 11480, people: 14900, foodSafety: 98.2, kitchen: 3 },

  /* ===== 渝北 / 北碚 ===== */
  { id: 'swupl', name: '西南政法大学（渝北）', short: '西政', district: '渝北区', zone: '北部', lng: 106.6470, lat: 29.7170, students: 19000, canteenCount: 4, integrated: true, status: 'normal', crossRate: 17.2, todayOrders: 9860, people: 12600, foodSafety: 99.0, kitchen: 4 },
  { id: 'cqwl', name: '重庆外语外事学院', short: '外语外事', district: '渝北区', zone: '北部', lng: 106.6400, lat: 29.7000, students: 12000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 9.2, todayOrders: 4980, people: 6400, foodSafety: 97.6, kitchen: 2 },
  { id: 'cqht', name: '重庆航天职业技术学院', short: '航天职院', district: '渝北区', zone: '北部', lng: 106.6300, lat: 29.6800, students: 10000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 8.8, todayOrders: 4260, people: 5500, foodSafety: 98.1, kitchen: 2 },
  { id: 'swu', name: '西南大学', short: '西南大学', district: '北碚区', zone: '北部', lng: 106.4280, lat: 29.8280, students: 45000, canteenCount: 6, integrated: true, status: 'normal', crossRate: 22.6, todayOrders: 21680, people: 28300, foodSafety: 99.1, kitchen: 6 },
  { id: 'cqyq', name: '重庆青年职业技术学院', short: '青年职院', district: '北碚区', zone: '北部', lng: 106.4500, lat: 29.8200, students: 8000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 7.6, todayOrders: 3460, people: 4500, foodSafety: 98.0, kitchen: 2 },

  /* ===== 西部（江津 / 永川 / 合川 / 璧山 / 铜梁 / 大足） ===== */
  { id: 'cqjt_s', name: '重庆交通大学（双福）', short: '交大双福', district: '江津区', zone: '西部', lng: 106.2870, lat: 29.4660, students: 16000, canteenCount: 3, integrated: true, status: 'normal', crossRate: 11.4, todayOrders: 7640, people: 9800, foodSafety: 98.4, kitchen: 3 },
  { id: 'cqgc', name: '重庆工程职业技术学院', short: '工程职院', district: '江津区', zone: '西部', lng: 106.2900, lat: 29.4700, students: 13000, canteenCount: 3, integrated: true, status: 'normal', crossRate: 9.4, todayOrders: 5820, people: 7450, foodSafety: 97.7, kitchen: 3 },
  { id: 'cqny', name: '重庆能源职业学院', short: '能源职院', district: '江津区', zone: '西部', lng: 106.2700, lat: 29.4600, students: 9000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 7.8, todayOrders: 3820, people: 4900, foodSafety: 97.4, kitchen: 2 },
  { id: 'cqut', name: '重庆文理学院', short: '文理学院', district: '永川区', zone: '西部', lng: 105.9340, lat: 29.3610, students: 20000, canteenCount: 4, integrated: true, status: 'normal', crossRate: 15.1, todayOrders: 10260, people: 13100, foodSafety: 98.8, kitchen: 4 },
  { id: 'cqcity', name: '重庆城市科技学院', short: '城科学院', district: '永川区', zone: '西部', lng: 105.9480, lat: 29.3750, students: 15000, canteenCount: 3, integrated: true, status: 'normal', crossRate: 10.6, todayOrders: 6680, people: 8500, foodSafety: 97.9, kitchen: 3 },
  { id: 'cqsl', name: '重庆水利电力职业技术学院', short: '水电职院', district: '永川区', zone: '西部', lng: 105.9400, lat: 29.3800, students: 11000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 8.6, todayOrders: 4680, people: 5900, foodSafety: 98.2, kitchen: 2 },
  { id: 'cqzn', name: '重庆智能工程职业学院', short: '智能工程', district: '永川区', zone: '西部', lng: 105.9700, lat: 29.3900, students: 6000, canteenCount: 2, integrated: false, status: 'normal', crossRate: 0, todayOrders: 0, people: 0, foodSafety: 0, kitchen: 0 },
  { id: 'cqhc', name: '重庆人文科技学院', short: '人文科技', district: '合川区', zone: '西部', lng: 106.2650, lat: 30.0000, students: 18000, canteenCount: 3, integrated: true, status: 'warn', crossRate: 12.8, todayOrders: 8240, people: 10700, foodSafety: 96.4, kitchen: 3 },
  { id: 'cqdw', name: '重庆对外经贸学院', short: '对外经贸', district: '合川区', zone: '西部', lng: 106.2700, lat: 30.0100, students: 14000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 9.8, todayOrders: 5960, people: 7700, foodSafety: 97.8, kitchen: 2 },
  { id: 'cqyt', name: '重庆移通学院', short: '移通学院', district: '合川区', zone: '西部', lng: 106.2900, lat: 30.0200, students: 17000, canteenCount: 3, integrated: true, status: 'normal', crossRate: 11.6, todayOrders: 7920, people: 10100, foodSafety: 98.3, kitchen: 3 },
  { id: 'cqyy', name: '重庆应用技术职业学院', short: '应用技术', district: '合川区', zone: '西部', lng: 106.2680, lat: 29.9980, students: 5000, canteenCount: 2, integrated: false, status: 'normal', crossRate: 0, todayOrders: 0, people: 0, foodSafety: 0, kitchen: 0 },
  { id: 'cqys', name: '重庆艺术工程职业学院', short: '艺术工程', district: '璧山区', zone: '西部', lng: 106.2300, lat: 29.5900, students: 7000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 7.4, todayOrders: 3080, people: 4000, foodSafety: 97.5, kitchen: 2 },
  { id: 'cqhl', name: '重庆护理职业学院', short: '护理职院', district: '璧山区', zone: '西部', lng: 106.2450, lat: 29.5850, students: 6000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 6.8, todayOrders: 2640, people: 3400, foodSafety: 98.4, kitchen: 2 },
  { id: 'cqjd', name: '重庆机电职业技术大学', short: '机电职大', district: '璧山区', zone: '西部', lng: 106.2280, lat: 29.5920, students: 16000, canteenCount: 3, integrated: true, status: 'normal', crossRate: 10.2, todayOrders: 7240, people: 9300, foodSafety: 98.0, kitchen: 3 },
  { id: 'cqcm_tl', name: '重庆传媒职业学院', short: '传媒职院', district: '铜梁区', zone: '西部', lng: 106.0580, lat: 29.8450, students: 8000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 7.2, todayOrders: 3460, people: 4500, foodSafety: 97.6, kitchen: 2 },
  { id: 'cqzy', name: '重庆资源与环境保护职业学院', short: '资环职院', district: '大足区', zone: '西部', lng: 105.7200, lat: 29.7050, students: 5000, canteenCount: 2, integrated: false, status: 'normal', crossRate: 0, todayOrders: 0, people: 0, foodSafety: 0, kitchen: 0 },

  /* ===== 东部 / 东北（涪陵 / 长寿 / 万州） ===== */
  { id: 'cqcu', name: '长江师范学院', short: '长师', district: '涪陵区', zone: '东部', lng: 107.3920, lat: 29.7200, students: 18000, canteenCount: 3, integrated: true, status: 'normal', crossRate: 12.4, todayOrders: 8420, people: 10900, foodSafety: 98.7, kitchen: 3 },
  { id: 'cqgm', name: '重庆工贸职业技术学院', short: '工贸职院', district: '涪陵区', zone: '东部', lng: 107.3950, lat: 29.7100, students: 10000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 8.2, todayOrders: 4260, people: 5500, foodSafety: 97.8, kitchen: 2 },
  { id: 'cqhg', name: '重庆化工职业学院', short: '化工职院', district: '长寿区', zone: '东部', lng: 107.0800, lat: 29.8400, students: 9000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 7.6, todayOrders: 3820, people: 4900, foodSafety: 98.2, kitchen: 2 },
  { id: 'cqgx', name: '重庆工信职业学院', short: '工信职院', district: '长寿区', zone: '东部', lng: 107.0900, lat: 29.8500, students: 6000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 6.4, todayOrders: 2580, people: 3300, foodSafety: 97.4, kitchen: 2 },
  { id: 'cqsf', name: '重庆三峡学院', short: '三峡学院', district: '万州区', zone: '东北', lng: 108.4080, lat: 30.8080, students: 19000, canteenCount: 3, integrated: true, status: 'error', crossRate: 13.6, todayOrders: 8860, people: 11400, foodSafety: 92.6, kitchen: 3 },
  { id: 'cqaq', name: '重庆安全技术职业学院', short: '安全职院', district: '万州区', zone: '东北', lng: 108.4040, lat: 30.8150, students: 8000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 7.4, todayOrders: 3480, people: 4500, foodSafety: 97.9, kitchen: 2 },
  { id: 'cqsm', name: '重庆三峡医药高等专科学校', short: '三峡医专', district: '万州区', zone: '东北', lng: 108.4000, lat: 30.8200, students: 12000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 9.2, todayOrders: 5240, people: 6800, foodSafety: 98.5, kitchen: 2 },
  { id: 'cqys_m', name: '重庆幼儿师范高等专科学校', short: '幼儿师专', district: '万州区', zone: '东北', lng: 108.4150, lat: 30.8020, students: 7000, canteenCount: 2, integrated: true, status: 'normal', crossRate: 6.8, todayOrders: 2960, people: 3800, foodSafety: 98.1, kitchen: 2 },
  { id: 'cqly', name: '重庆旅游职业学院', short: '旅游职院', district: '黔江区', zone: '东南', lng: 108.7700, lat: 29.5330, students: 5000, canteenCount: 2, integrated: false, status: 'normal', crossRate: 0, todayOrders: 0, people: 0, foodSafety: 0, kitchen: 0 }
];

/* ---------------- 食堂列表 / 实时状态（按高校生成，确定性模拟） ---------------- */
const BS_CANTEEN_NAMES = ['第一食堂', '第二食堂', '第三食堂', '第四食堂', '第五食堂', '民族餐厅'];
BS_UNIVERSITIES.forEach(function (u, ui) {
  u.canteenList = [];
  for (let i = 0; i < u.canteenCount; i++) {
    const ang = (i / u.canteenCount) * Math.PI * 2 + (ui % 3) * 0.4;
    const rad = 0.0017 + (i % 2) * 0.0008;
    const warn = u.status === 'error' || (u.status === 'warn' && i === 0);
    const canteenId = u.id === 'cqust' ? i + 1 : null; // 只有重科大能直达现有单校系统
    u.canteenList.push({
      id: u.id + '-' + (i + 1),
      canteenId: canteenId,
      name: BS_CANTEEN_NAMES[i] || ('第' + (i + 1) + '食堂'),
      dx: Math.cos(ang) * rad,
      dy: Math.sin(ang) * rad * 0.78,
      people: 600 + ((ui * 53 + i * 137) % 1200),
      queue: (ui * 7 + i * 11) % 32,
      orders: 1200 + ((ui * 31 + i * 97) % 2400),
      temp: -19 + ((ui + i) % 4) * 0.6,
      status: warn ? (u.status === 'error' ? 'error' : 'warn') : 'normal',
      safety: warn ? 94.2 : 98.4 + ((ui + i) % 10) / 10
    });
  }
});

/* 索引 */
const BS_UNI_MAP = {};
BS_UNIVERSITIES.forEach(u => { BS_UNI_MAP[u.id] = u; });

/* ---------------- 全市 KPI / 跨校消费 ---------------- */
const BS_CROSS = {
  total: 1286430,          // 今日跨校消费总额（元）
  orders: 86214,           // 跨校交易笔数
  rate: 92.6,              // 一卡通互通率
  trend: [0.6, 0.3, 0.2, 0.2, 0.2, 0.3, 0.9, 2.4, 4.5, 6.2, 7.5, 10.0,
          12.0, 6.7, 4.8, 3.4, 3.0, 4.5, 8.7, 12.8, 14.5, 11.9, 8.1, 4.1], // 万元
  /* 跨校消费 TOP 路线：from 学生所在高校 -> to 就餐高校 */
  routes: [
    { from: 'cqu', to: 'cqnu', amount: 86420, times: 5842 },
    { from: 'cqust', to: 'cqu', amount: 72180, times: 4936 },
    { from: 'swu', to: 'cqust', amount: 61350, times: 4210 },
    { from: 'cqnu', to: 'cqupt', amount: 54260, times: 3890 },
    { from: 'cqmu', to: 'ctbu', amount: 47880, times: 3420 }
  ]
};

/* ---------------- 食材物资调度 ----------------
   days: 可支撑天数（<=2.0 预警，<=1.5 告急）
   ------------------------------------------------ */
const BS_INVENTORY = [
  { name: '大米', stock: '42.6 吨', days: 6.8, total: 6.8, unit: '吨' },
  { name: '面粉', stock: '28.4 吨', days: 5.2, total: 6.8, unit: '吨' },
  { name: '食用油', stock: '9.8 吨', days: 2.4, total: 6.8, unit: '吨' },
  { name: '鲜猪肉', stock: '6.2 吨', days: 1.6, total: 6.8, unit: '吨' },
  { name: '时令蔬菜', stock: '24.8 吨', days: 1.9, total: 6.8, unit: '吨' },
  { name: '鸡蛋', stock: '11.5 吨', days: 4.1, total: 6.8, unit: '吨' }
];

const BS_COLDCHAIN = {
  total: 37, online: 36, inTransit: 12, alert: 3, tempPass: 98.2
};

/* ---------------- 明厨亮灶监控（轮播素材） ---------------- */
const BS_MONITORS = [
  {
    school: '重庆科技大学', canteen: '第一食堂 · 后厨热灶区', area: 'CAM-01',
    ai: 'ok', tag: '规范着装', temp: '-18.6℃',
    image: bsImg('CCTV security camera view of clean commercial kitchen in Chinese university canteen, stainless steel counters, chefs in white uniforms and hairnets cooking at wok station, realistic, wide angle')
  },
  {
    school: '西南大学', canteen: '第三食堂 · 粗加工间', area: 'CAM-07',
    ai: 'ok', tag: '未见异物', temp: '-19.2℃',
    image: bsImg('CCTV view of Chinese university canteen vegetable washing area, stainless steel sinks, fresh vegetables, staff in white uniforms, realistic')
  },
  {
    school: '重庆大学', canteen: '第二食堂 · 洗消间', area: 'CAM-12',
    ai: 'ok', tag: '留样达标', temp: '-18.9℃',
    image: bsImg('CCTV view of university canteen dishwashing and sterilization room, industrial dishwasher, clean trays stacked, realistic')
  },
  {
    school: '重庆邮电大学', canteen: '第四食堂 · 售卖区', area: 'CAM-18',
    ai: 'warn', tag: 'AI 复核中', temp: '-17.8℃',
    image: bsImg('CCTV view of Chinese university canteen serving counter, staff serving dishes to students, bright lights, realistic')
  },
  {
    school: '重庆师范大学', canteen: '第一食堂 · 留样柜', area: 'CAM-21',
    ai: 'ok', tag: '温控正常', temp: '-19.4℃',
    image: bsImg('CCTV view of university canteen food sample retention cabinet, labeled food containers, stainless steel, realistic')
  },
  {
    school: '重庆三峡学院', canteen: '第三食堂 · 冷库', area: 'CAM-33',
    ai: 'warn', tag: '温度异常', temp: '-14.6℃', flaky: true,
    image: bsImg('CCTV view of university canteen cold storage room, stainless steel shelves, meat boxes, frost, realistic')
  }
];

/* ---------------- 人气 / 反浪费榜单 ---------------- */
const BS_DISH_RANK = [
  { dish: '麻辣香锅（荤素自选）', school: '重庆科技大学', value: 12846 },
  { dish: '兰州牛肉拉面', school: '重庆大学', value: 11203 },
  { dish: '重庆小面', school: '西南大学', value: 10884 },
  { dish: '宫保鸡丁', school: '重庆师范大学', value: 9762 },
  { dish: '蜜汁叉烧饭', school: '重庆邮电大学', value: 9120 },
  { dish: '铁板牛柳', school: '重庆工商大学', value: 8657 },
  { dish: '砂锅鲜虾粥', school: '重庆交通大学', value: 8092 },
  { dish: '两荤一素套餐', school: '重庆医科大学', value: 7845 },
  { dish: '手抓羊肉抓饭', school: '西南政法大学', value: 7361 },
  { dish: '藤椒鸡', school: '重庆文理学院', value: 6980 }
];

const BS_PLATE_RANK = [
  { school: '西南大学', rate: 98.6 },
  { school: '重庆科技大学', rate: 98.2 },
  { school: '重庆师范大学', rate: 97.8 },
  { school: '重庆大学', rate: 97.5 },
  { school: '重庆医科大学', rate: 96.9 },
  { school: '重庆邮电大学', rate: 96.4 },
  { school: '长江师范学院', rate: 95.8 },
  { school: '重庆文理学院', rate: 95.2 }
];

/* ---------------- 协同告警 / 通报 ---------------- */
const BS_ALERTS = [
  { level: 'critical', time: '10:42', school: '重庆三峡学院', text: '第三食堂冷库温度 -14.6℃，高于阈值 4.4℃，已联动制冷机组' },
  { level: 'warn', time: '10:36', school: '重庆邮电大学', text: '大米库存仅可支撑 1.2 天，建议由江津中心库调拨 8 吨' },
  { level: 'warn', time: '10:28', school: '重庆人文科技学院', text: '明厨亮灶 AI 识别：1 名后厨人员未按规范佩戴工作帽' },
  { level: 'info', time: '10:21', school: '全市冷链', text: '37 辆冷链车在线，3 辆偏离预定路线，已自动重新规划' },
  { level: 'info', time: '10:12', school: '重庆大学', text: '午餐高峰预测：11:50 达到峰值，建议提前开放 2 个应急窗口' },
  { level: 'warn', time: '10:05', school: '重庆医药高等专科学校', text: '食安评分连续 2 小时低于 97，已生成现场复核任务' }
];

const BS_TICKER = [
  '全市高校食堂今日供应 386 道菜品，跨校消费同比增长 12.6%',
  '光盘行动全市平均达标率 96.8%，较上月提升 1.4 个百分点',
  '大学城高教园区 8 所高校已完成午餐高峰联合调度',
  '今日拦截未规范操作 2 起，均已现场整改闭环',
  '冷链中心库向渝东北片区调拨米面粮油 26.4 吨'
];

/* ---------------- 地铁线路（示意坐标） ----------------
   仅用于大屏展示校园与轨道线网的空间关系，
   生产环境可替换为真实线路/站点经纬度。
   major: 是否显示站点名标注
   ------------------------------------------------------ */
const BS_METRO = [
  {
    name: '1号线', color: '#cf5b4e',
    stations: [
      { name: '小什字', lng: 106.5830, lat: 29.5565 },
      { name: '较场口', lng: 106.5761, lat: 29.5538 },
      { name: '两路口', lng: 106.5505, lat: 29.5532, major: true },
      { name: '大坪', lng: 106.5203, lat: 29.5418 },
      { name: '石桥铺', lng: 106.4838, lat: 29.5352 },
      { name: '沙坪坝', lng: 106.4575, lat: 29.5560, major: true },
      { name: '杨公桥', lng: 106.4450, lat: 29.5610 },
      { name: '微电园', lng: 106.3720, lat: 29.5920 },
      { name: '大学城', lng: 106.3050, lat: 29.6008, major: true },
      { name: '尖顶坡', lng: 106.2920, lat: 29.6060 }
    ]
  },
  {
    name: '3号线', color: '#4a7fb5',
    stations: [
      { name: '鱼洞', lng: 106.5100, lat: 29.3780 },
      { name: '九公里', lng: 106.5380, lat: 29.4680 },
      { name: '南坪', lng: 106.5675, lat: 29.5255, major: true },
      { name: '工贸', lng: 106.5680, lat: 29.5340 },
      { name: '两路口', lng: 106.5505, lat: 29.5535 },
      { name: '牛角沱', lng: 106.5510, lat: 29.5620 },
      { name: '观音桥', lng: 106.5330, lat: 29.5760, major: true },
      { name: '红旗河沟', lng: 106.5305, lat: 29.5865, major: true },
      { name: '重庆北站', lng: 106.5490, lat: 29.6080 },
      { name: '江北机场', lng: 106.6390, lat: 29.7210, major: true }
    ]
  },
  {
    name: '6号线', color: '#5a9e7a',
    stations: [
      { name: '茶园', lng: 106.6050, lat: 29.4600 },
      { name: '上新街', lng: 106.5880, lat: 29.5280 },
      { name: '小什字', lng: 106.5830, lat: 29.5568 },
      { name: '大剧院', lng: 106.5770, lat: 29.5700 },
      { name: '红旗河沟', lng: 106.5305, lat: 29.5868 },
      { name: '光电园', lng: 106.5000, lat: 29.6150 },
      { name: '蔡家', lng: 106.4700, lat: 29.7100 },
      { name: '北碚', lng: 106.4370, lat: 29.8050, major: true }
    ]
  }
];

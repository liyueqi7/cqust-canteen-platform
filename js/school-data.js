/* =========================================================
   各高校食堂菜单与档口数据（差异化配置）
   ---------------------------------------------------------
   - 食堂数量与市级大屏中的 canteenCount 保持一致
   - 菜品按各校食堂常见的档口形态与口味配置（示例数据，
     可直接替换为校方真实菜单而不改动前端逻辑）
   - 由 school-theme.js 在启动时按 ?school= 参数替换
     CANTEENS / SHOPS / DISHES / REVIEWS / CANTEEN_CONTACTS
   ========================================================= */
(function (global) {
  'use strict';

  const canteenImg = en => img('Chinese university canteen dining hall, ' + en + ', realistic photo, bright', 'landscape_4_3');

  function canteen(id, name, alias, location, desc, en) {
    return {
      id: id, name: name, alias: alias, location: location, desc: desc, image: canteenImg(en),
      hours: { 早: '6:30 - 9:30', 午: '11:00 - 13:30', 晚: '17:00 - 19:30' }
    };
  }

  function shop(canteenId, code, name, desc, en) {
    return { id: code, canteen: canteenId, name: name, code: code, desc: desc, image: shopImg(en) };
  }

  /* 少数菜名未被通用分类规则命中，显式归类 */
  const CAT_OVERRIDE = {
    cqmu11: '甜品', cqmu12: '轻食',
    cqyz07: '轻食',
    scfa06: '饮品', cqdz12: '饮品'
  };

  function dish(shopId, id, name, price, tag, meals, kcal, en, sig, weekSpecial) {
    const d = {
      id: id, shop: shopId, name: name, price: price, tag: tag, meals: meals,
      kcal: kcal, en: en, image: dishImg(en)
    };
    d.kcalS = Math.round(kcal * 0.6 / 5) * 5;
    d.kcalL = Math.round(kcal * 1.4 / 5) * 5;
    d.cat = CAT_OVERRIDE[id] || dishCat(name);
    if (sig) d.sig = sig;
    if (weekSpecial) d.weekSpecial = weekSpecial;
    return d;
  }

  function contactsFor(canteens, tel) {
    const names = ['张建国', '李红梅', '王海峰', '陈晓梅', '刘志强', '赵敏', '周文斌', '孙丽'];
    return canteens.map(function (c, i) {
      return {
        canteen: c.id,
        manager: names[i % names.length] + ' 主任',
        phone: tel + ' ' + (2101 + i),
        duty: i === 0 ? '工作日 8:00 - 17:30' : '每日 8:00 - 18:00'
      };
    });
  }

  const SCHOOL_MENUS = {

    /* ---------------- 重庆大学（虎溪校区）5 个食堂 ---------------- */
    cqu: {
      tel: '023-6510',
      canteens: [
        canteen(1, '第一食堂', '学苑餐厅', '虎溪校区东区 · 学生宿舍旁', '紧邻宿舍区，出餐快、分量足，川味小炒和小面最受欢迎。', 'with wok flames and noodle stall'),
        canteen(2, '第二食堂', '风华餐厅', '虎溪校区中心广场', '校区人气最旺的食堂，卤味烧腊、砂锅米线品类齐全。', 'large food court with multiple stalls, lively'),
        canteen(3, '第三食堂', '南苑餐厅', '虎溪校区南区', '紧邻教学区，自选快餐与铁板烧是赶课学生的首选。', 'modern bright dining hall with self service counters'),
        canteen(4, '第四食堂', '虎溪食府', '虎溪校区西区', '江湖菜与兰州拉面并存的综合食堂，聚餐首选。', 'spacious dining hall with private table area'),
        canteen(5, '第五食堂', '研究生餐厅', '虎溪校区北区', '研究生与教职工常来，清真窗口和煲仔饭人气高。', 'quiet cozy dining hall near residential area')
      ],
      shops: [
        shop(1, 'A', '川味小炒', '猛火快炒，辣度可调，歌乐山辣子鸡是看家菜。', 'Sichuan stir fry kitchen with wok fire'),
        shop(1, 'B', '面食工坊', '现擀现煮，重庆小面与牛肉面每日现熬汤底。', 'noodle shop with chef pulling fresh noodles'),
        shop(2, 'C', '卤味烧腊', '荣昌卤鹅、蜜汁叉烧每日现卤现切。', 'Cantonese roast meat stall with hanging roast ducks'),
        shop(2, 'D', '砂锅米线', '砂锅现煮，酸辣与三鲜两种汤底任选。', 'clay pot rice noodle stall with bubbling soup'),
        shop(3, 'E', '自选快餐', '荤素自选称重，赶课十分钟吃完一顿饭。', 'canteen self service counter with trays of dishes'),
        shop(3, 'F', '铁板烧', '现煎现浇汁，上桌还在滋滋响。', 'sizzling iron plate stall'),
        shop(4, 'G', '渝味江湖菜', '来凤鱼、毛血旺，适合三五同学聚餐。', 'Chongqing style casserole dishes on table'),
        shop(4, 'H', '兰州拉面', '拉面师傅现场甩面，一清二白三红四绿。', 'Lanzhou noodle stall with chef stretching dough'),
        shop(5, 'I', '清真窗口', '独立灶具与后厨，手抓羊肉饭广受好评。', 'halal food counter with lamb rice'),
        shop(5, 'J', '煲仔饭', '砂锅现煲，腊味与排骨双拼。', 'clay pot rice with preserved meat')
      ],
      dishes: [
        dish('A', 'cqu01', '歌乐山辣子鸡', 14.8, '辣', ['午', '晚'], 640, 'Chongqing spicy chicken with dried chili and peanuts', { manager: '干辣椒与花椒比例是老店传下来的，鸡丁外酥里嫩。' }),
        dish('A', 'cqu02', '水煮肉片', 15.8, '辣', ['午', '晚'], 660, 'Sichuan boiled pork slices in spicy red oil with vegetables'),
        dish('A', 'cqu03', '蒜蓉时蔬', 6.5, '清淡', ['午', '晚'], 120, 'stir fried seasonal vegetables with garlic'),
        dish('B', 'cqu04', '重庆小面', 8, '微辣', ['早', '午', '晚'], 480, 'Chongqing spicy noodles with chili oil and peanuts', { student: '二两小面加煎蛋不到 10 元，早八人的续命早餐。' }),
        dish('B', 'cqu05', '红烧牛肉面', 13, '微辣', ['午', '晚'], 560, 'braised beef noodle soup with chili oil'),
        dish('C', 'cqu06', '荣昌卤鹅饭', 16, '清淡', ['午', '晚'], 620, 'braised goose over rice with soy sauce', { value: '16 元能吃到整只卤鹅腿，肉厚不柴。' }, [3]),
        dish('C', 'cqu07', '蜜汁叉烧饭', 14, '甜', ['午', '晚'], 610, 'honey glazed char siu pork over rice'),
        dish('D', 'cqu08', '砂锅米线', 12, '微辣', ['午', '晚'], 520, 'clay pot rice noodles in spicy broth with pork slices'),
        dish('D', 'cqu09', '酸辣粉', 8, '辣', ['午', '晚'], 430, 'hot and sour sweet potato noodles in red broth'),
        dish('E', 'cqu10', '两荤一素套餐', 12.8, '清淡', ['午', '晚'], 680, 'canteen combo tray with two meat dishes one vegetable and rice', { value: '12.8 元两荤一素，米饭无限续。' }),
        dish('E', 'cqu11', '番茄炒蛋', 7.8, '清淡', ['午', '晚'], 260, 'scrambled eggs with tomato'),
        dish('F', 'cqu12', '铁板牛柳', 17.8, '微辣', ['午', '晚'], 590, 'sizzling iron plate beef strips with black pepper sauce'),
        dish('F', 'cqu13', '铁板豆腐', 8.8, '清淡', ['午', '晚'], 310, 'sizzling tofu steak on iron plate'),
        dish('G', 'cqu14', '来凤鱼', 22, '辣', ['午', '晚'], 820, 'Chongqing Laifeng fish in spicy oil', { manager: '整条草鱼现杀现烧，麻辣鲜香，聚餐必点。' }),
        dish('G', 'cqu15', '毛血旺', 18, '辣', ['午', '晚'], 720, 'maoxuewang spicy duck blood and tripe stew'),
        dish('H', 'cqu16', '兰州牛肉拉面', 11, '微辣', ['早', '午', '晚'], 530, 'Lanzhou hand pulled beef noodles with clear broth'),
        dish('H', 'cqu17', '炒拉条', 12, '微辣', ['午', '晚'], 610, 'stir fried hand pulled noodles with beef and vegetables'),
        dish('I', 'cqu18', '手抓羊肉饭', 18, '清淡', ['午', '晚'], 700, 'halal hand grabbed lamb rice', { student: '羊肉给得实在，配胡萝卜饭一点都不膻。' }),
        dish('I', 'cqu19', '大盘鸡拌面', 16, '辣', ['午', '晚'], 760, 'Xinjiang big plate chicken with belt noodles'),
        dish('J', 'cqu20', '腊味煲仔饭', 15, '清淡', ['午', '晚'], 690, 'clay pot rice with preserved pork and sausage', { weekSpecial: [5] }),
        dish('J', 'cqu21', '排骨煲仔饭', 16, '清淡', ['午', '晚'], 700, 'clay pot rice with pork ribs')
      ],
      reviews: {
        cqu01: [{ user: '虎溪干饭人', stars: 5, text: '辣子鸡真的够辣够香，花生米给得也多！', time: '昨天 晚餐' }],
        cqu04: [{ user: '早八人小陈', stars: 4, text: '小面味道正，建议加个煎蛋，早八续命。', time: '今天 早餐' }],
        cqu06: [{ user: '鹅厂实习生', stars: 5, text: '卤鹅腿超大一只，16 块钱太值了。', time: '昨天 午餐' }],
        cqu18: [{ user: '北方同学', stars: 5, text: '终于在学校吃到手抓饭，羊肉香而不膻。', time: '09-30 午餐' }]
      }
    },

    /* ---------------- 重庆师范大学（大学城）4 个食堂 ---------------- */
    cqnu: {
      tel: '023-6536',
      canteens: [
        canteen(1, '第一食堂', '桃园餐厅', '大学城中路 · 桃园宿舍区', '紧邻桃园宿舍，川菜与面食为主，早餐最热闹。', 'with breakfast steamers and Sichuan dishes'),
        canteen(2, '第二食堂', '李园餐厅', '大学城 · 图书馆旁', '图书馆旁的快捷食堂，自选快餐与卤味档口出餐快。', 'bright canteen near library with fast food counters'),
        canteen(3, '第三食堂', '杏园餐厅', '大学城 · 教学区', '云南米线与轻食并存，自习后的健康选择。', 'modern light food and rice noodle stalls'),
        canteen(4, '第四食堂', '桂园餐厅', '大学城 · 运动场旁', '运动场旁的清真窗口与烘焙坊，晚训后补给首选。', 'halal counter and bakery inside canteen')
      ],
      shops: [
        shop(1, 'A', '师大川菜馆', '璧山兔、太安鱼，正宗渝西口味。', 'Sichuan cuisine stall with spicy rabbit dish'),
        shop(1, 'B', '手工面档', '面条现擀，担担面与番茄鸡蛋面最畅销。', 'handmade noodle stall'),
        shop(2, 'C', '自选快餐', '一荤两素自由搭配，称重计价。', 'self service fast food counter'),
        shop(2, 'D', '卤味小站', '卤鸡腿、卤豆干，课间加餐方便。', 'braised snack stall'),
        shop(3, 'E', '云南米线', '过桥米线汤底每日现熬。', 'Yunnan rice noodle stall with hot soup'),
        shop(3, 'F', '轻食沙拉', '低卡沙拉与酸奶碗，健身同学常来。', 'fresh salad and yogurt bar'),
        shop(4, 'G', '清真窗口', '独立后厨，兰州拉面与羊肉泡馍。', 'halal window with Lanzhou noodles'),
        shop(4, 'H', '烘焙坊', '每日现烤蛋挞与软欧包。', 'bakery counter with egg tarts')
      ],
      dishes: [
        dish('A', 'cqnu01', '璧山兔', 16.8, '辣', ['午', '晚'], 680, 'Chongqing Bishan spicy rabbit dish', { manager: '璧山兔是渝西招牌，兔肉细嫩、麻辣入味。' }),
        dish('A', 'cqnu02', '太安鱼', 18, '辣', ['午', '晚'], 760, 'Chongqing Tai\'an fish in spicy sauce'),
        dish('A', 'cqnu03', '麻婆豆腐', 8, '辣', ['午', '晚'], 320, 'mapo tofu in spicy red sauce'),
        dish('B', 'cqnu04', '担担面', 8.5, '微辣', ['早', '午', '晚'], 490, 'Sichuan dandan noodles with minced pork and peanuts', { student: '拌开之后芝麻酱香得很，二两刚刚好。' }),
        dish('B', 'cqnu05', '番茄鸡蛋面', 9, '清淡', ['早', '午', '晚'], 450, 'tomato and egg noodle soup'),
        dish('C', 'cqnu06', '一荤两素套餐', 10.8, '清淡', ['午', '晚'], 620, 'canteen combo tray with one meat two vegetables', { value: '10.8 元一荤两素，师大学生食堂良心价。' }),
        dish('C', 'cqnu07', '红烧肉', 10, '甜', ['午', '晚'], 580, 'braised pork belly in glossy brown sauce'),
        dish('D', 'cqnu08', '卤鸡腿饭', 12, '清淡', ['午', '晚'], 600, 'braised chicken drumstick over rice'),
        dish('D', 'cqnu09', '卤豆干', 3, '微辣', ['午', '晚'], 120, 'braised dried tofu snack'),
        dish('E', 'cqnu10', '过桥米线', 14, '清淡', ['午', '晚'], 560, 'Yunnan crossing bridge rice noodles with rich broth'),
        dish('E', 'cqnu11', '酸辣米线', 11, '辣', ['午', '晚'], 480, 'hot and sour rice noodles'),
        dish('F', 'cqnu12', '鸡胸沙拉', 12.8, '清淡', ['午', '晚'], 280, 'grilled chicken breast salad with avocado'),
        dish('F', 'cqnu13', '水果酸奶碗', 9.8, '甜', ['早', '午'], 240, 'fruit yogurt bowl with granola'),
        dish('G', 'cqnu14', '兰州拉面', 11, '微辣', ['早', '午', '晚'], 520, 'Lanzhou beef noodles with clear broth'),
        dish('G', 'cqnu15', '羊肉泡馍', 15, '清淡', ['午', '晚'], 680, 'lamb paomo with steamed bun pieces'),
        dish('H', 'cqnu16', '葡式蛋挞（2只）', 5, '甜', ['早', '午', '晚'], 310, 'Portuguese egg tarts two pieces'),
        dish('H', 'cqnu17', '红豆软欧包', 4.5, '甜', ['早', '午', '晚'], 290, 'red bean soft European bread')
      ],
      reviews: {
        cqnu01: [{ user: '渝西吃货', stars: 5, text: '璧山兔麻辣过瘾，兔肉一点都不柴！', time: '昨天 晚餐' }],
        cqnu06: [{ user: '师大小李', stars: 4, text: '一荤两素 10.8，价格是真的友好。', time: '今天 午餐' }],
        cqnu10: [{ user: '米线控', stars: 4, text: '汤底很鲜，配菜可以自己加，冬天吃很暖。', time: '09-29 晚餐' }]
      }
    },

    /* ---------------- 重庆医科大学（大学城）3 个食堂 ---------------- */
    cqmu: {
      tel: '023-6848',
      canteens: [
        canteen(1, '第一食堂', '杏林餐厅', '大学城 · 教学区南侧', '医学生常来的养生食堂，炖汤窗口每天限量供应。', 'with nourishing soup pots and light dishes'),
        canteen(2, '第二食堂', '仁心餐厅', '大学城 · 学生生活区', '生活区中心，自选快餐与北方面食兼顾南北口味。', 'bright canteen with self service and noodle stalls'),
        canteen(3, '第三食堂', '医馨餐厅', '大学城 · 图书馆旁', '轻食轻卡与烘焙甜点，晚自习后的能量补给站。', 'modern light food and bakery cafe style canteen')
      ],
      shops: [
        shop(1, 'A', '养生炖汤', '山药排骨、天麻鸡汤每日现炖。', 'Chinese herbal soup pots in canteen'),
        shop(1, 'B', '川味小炒', '回锅肉、清炒时蔬，家常味十足。', 'Sichuan home style stir fry stall'),
        shop(2, 'C', '自选快餐', '两荤一素与清蒸鱼，营养搭配均衡。', 'self service counter with fish and vegetables'),
        shop(2, 'D', '北方面食', '手工水饺与牛肉面，分量扎实。', 'northern noodle and dumpling stall'),
        shop(3, 'E', '轻食轻卡', '低脂鸡胸与藜麦沙拉，标注热量。', 'low calorie salad bar'),
        shop(3, 'F', '烘焙甜点', '全麦吐司、无糖酸奶，健康系甜点。', 'bakery with whole wheat bread and yogurt')
      ],
      dishes: [
        dish('A', 'cqmu01', '山药排骨汤', 10, '清淡', ['午', '晚'], 320, 'Chinese yam and pork rib soup in clay pot', { manager: '每天清晨现炖三小时，汤清不油，考试季最受欢迎。' }),
        dish('A', 'cqmu02', '天麻鸡汤', 12, '清淡', ['午', '晚'], 380, 'tianma chicken herbal soup'),
        dish('B', 'cqmu03', '回锅肉', 13, '微辣', ['午', '晚'], 590, 'twice cooked pork with leek and chili'),
        dish('B', 'cqmu04', '清炒时蔬', 6, '清淡', ['午', '晚'], 110, 'stir fried seasonal greens'),
        dish('C', 'cqmu05', '两荤一素套餐', 12.8, '清淡', ['午', '晚'], 650, 'canteen combo tray with two meats one vegetable', { value: '12.8 元营养均衡，米饭管饱。' }),
        dish('C', 'cqmu06', '清蒸鱼', 12, '清淡', ['午', '晚'], 420, 'steamed fish with scallion and ginger'),
        dish('D', 'cqmu07', '牛肉面', 12, '微辣', ['早', '午', '晚'], 540, 'beef noodle soup'),
        dish('D', 'cqmu08', '手工水饺（12只）', 10, '清淡', ['午', '晚'], 520, 'twelve handmade pork dumplings on plate', { student: '皮薄馅大，12 个才 10 块，北方同学狂喜。' }),
        dish('E', 'cqmu09', '低脂鸡胸餐', 13.8, '清淡', ['午', '晚'], 300, 'grilled chicken breast meal with quinoa and broccoli'),
        dish('E', 'cqmu10', '藜麦沙拉', 12, '清淡', ['午', '晚'], 260, 'quinoa salad bowl with vegetables'),
        dish('F', 'cqmu11', '全麦吐司', 5, '清淡', ['早', '午', '晚'], 210, 'whole wheat toast slices'),
        dish('F', 'cqmu12', '无糖酸奶', 6, '清淡', ['早', '午', '晚'], 150, 'sugar free yogurt in glass jar')
      ],
      reviews: {
        cqmu01: [{ user: '临床小张', stars: 5, text: '值完夜班来一碗山药排骨汤，整个人都活了。', time: '昨天 午餐' }],
        cqmu08: [{ user: '北方妹子', stars: 5, text: '水饺是现包的，蘸醋吃太香了。', time: '今天 晚餐' }],
        cqmu09: [{ user: '健身打卡中', stars: 4, text: '热量标得很清楚，减脂期友好。', time: '09-30 午餐' }]
      }
    },

    /* ---------------- 重庆电子科技职业大学 3 个食堂 ---------------- */
    cqdz: {
      tel: '023-6592',
      canteens: [
        canteen(1, '第一食堂', '智谷餐厅', '大学城 · 实训楼旁', '离实训楼最近，自选快餐与川味小炒出餐快。', 'modern canteen near laboratory building'),
        canteen(2, '第二食堂', '云谷餐厅', '大学城 · 学生公寓区', '公寓区中心，面食与卤味档口人气最高。', 'lively canteen with noodle and braised food stalls'),
        canteen(3, '第三食堂', '创谷餐厅', '大学城 · 创业中心旁', '炸鸡汉堡与轻食茶饮，年轻人的口味。', 'trendy fast food and tea drink counter')
      ],
      shops: [
        shop(1, 'A', '自选快餐', '三荤一素自由选，扫码即走。', 'self service fast food counter'),
        shop(1, 'B', '川味小炒', '尖椒鸡、鱼香肉丝，锅气十足。', 'Sichuan stir fry kitchen'),
        shop(2, 'C', '面食工坊', '重庆小面与酸菜肉丝面现煮。', 'noodle stall with boiling pots'),
        shop(2, 'D', '卤味档', '卤鸭腿、卤蛋，加餐首选。', 'braised duck leg stall'),
        shop(3, 'E', '炸鸡汉堡', '现炸鸡腿堡与薯条。', 'fried chicken burger stall'),
        shop(3, 'F', '轻食茶饮', '柠檬茶与鸡胸沙拉。', 'tea drink and salad bar')
      ],
      dishes: [
        dish('A', 'cqdz01', '三荤一素套餐', 13.8, '清淡', ['午', '晚'], 720, 'canteen combo tray with three meats one vegetable', { value: '13.8 元三荤一素，男生也吃得饱。' }),
        dish('A', 'cqdz02', '梅菜扣肉', 10, '清淡', ['午', '晚'], 640, 'steamed pork with preserved mustard greens'),
        dish('B', 'cqdz03', '尖椒鸡', 14, '辣', ['午', '晚'], 600, 'spicy chicken with green chili'),
        dish('B', 'cqdz04', '鱼香肉丝', 8, '微辣', ['午', '晚'], 360, 'yu xiang shredded pork'),
        dish('C', 'cqdz05', '重庆小面', 8, '微辣', ['早', '午', '晚'], 470, 'Chongqing noodles with chili oil', { student: '早上来二两小面，实训一整天都有劲。' }),
        dish('C', 'cqdz06', '酸菜肉丝面', 10, '微辣', ['午', '晚'], 520, 'pickled cabbage and pork noodle soup'),
        dish('D', 'cqdz07', '卤鸭腿饭', 13, '清淡', ['午', '晚'], 620, 'braised duck leg over rice'),
        dish('D', 'cqdz08', '卤蛋', 2, '清淡', ['早', '午', '晚'], 80, 'braised egg'),
        dish('E', 'cqdz09', '香辣鸡腿堡', 10.8, '微辣', ['午', '晚'], 560, 'spicy chicken burger', { manager: '鸡腿现炸，面包胚每天现烤，学生党最爱。' }),
        dish('E', 'cqdz10', '薯条', 6, '清淡', ['午', '晚'], 320, 'crispy french fries'),
        dish('F', 'cqdz11', '鸡胸沙拉', 12, '清淡', ['午', '晚'], 270, 'grilled chicken salad'),
        dish('F', 'cqdz12', '手打柠檬茶', 6, '甜', ['午', '晚'], 160, 'hand shaken lemon tea with ice')
      ],
      reviews: {
        cqdz01: [{ user: '实训人', stars: 4, text: '三荤一素 13.8，吃完直接去实训楼。', time: '今天 午餐' }],
        cqdz09: [{ user: '汉堡星人', stars: 5, text: '现炸的鸡腿堡比外面连锁店还香！', time: '昨天 晚餐' }]
      }
    },

    /* ---------------- 四川美术学院（大学城）2 个食堂 ---------------- */
    scfa: {
      tel: '023-6595',
      canteens: [
        canteen(1, '第一食堂', '画意餐厅', '大学城 · 美术馆旁', '美术馆旁的日常食堂，川味小炒与面食为主。', 'artistic canteen near art museum'),
        canteen(2, '第二食堂', '艺境餐厅', '大学城 · 雕塑系旁', '轻食咖啡与烘焙工坊，环境安静适合久坐。', 'cafe style canteen with bakery and coffee')
      ],
      shops: [
        shop(1, 'A', '川味小炒', '小炒肉与干煸四季豆，下饭神器。', 'Sichuan stir fry stall'),
        shop(1, 'B', '面食档', '豌杂面与牛肉面现煮。', 'noodle stall with pea sauce'),
        shop(2, 'C', '轻食咖啡', '艺术家沙拉与冷萃咖啡。', 'salad bar and coffee machine'),
        shop(2, 'D', '烘焙工坊', '可颂与提拉米苏每日现烤。', 'bakery counter with croissants')
      ],
      dishes: [
        dish('A', 'scfa01', '川美小炒肉', 15, '辣', ['午', '晚'], 620, 'spicy pork stir fry with green pepper', { manager: '青椒与五花肉的火候刚好，很多老师也点这道。' }),
        dish('A', 'scfa02', '干煸四季豆', 9, '微辣', ['午', '晚'], 280, 'dry fried green beans with minced pork'),
        dish('B', 'scfa03', '豌杂面', 9, '微辣', ['早', '午', '晚'], 510, 'Chongqing pea and minced pork noodles', { student: '豌杂面是川美早餐顶流，豌豆耙得很。' }),
        dish('B', 'scfa04', '红烧牛肉面', 12, '微辣', ['午', '晚'], 550, 'braised beef noodle soup'),
        dish('C', 'scfa05', '艺术家沙拉', 15.8, '清淡', ['午', '晚'], 290, 'colorful art style salad bowl with avocado'),
        dish('C', 'scfa06', '冷萃咖啡', 12, '清淡', ['早', '午', '晚'], 20, 'cold brew coffee in glass cup'),
        dish('D', 'scfa07', '可颂', 8, '甜', ['早', '午'], 320, 'butter croissant golden crust'),
        dish('D', 'scfa08', '提拉米苏', 15, '甜', ['午', '晚'], 380, 'tiramisu dessert in glass')
      ],
      reviews: {
        scfa01: [{ user: '油画系小周', stars: 5, text: '小炒肉锅气很足，配米饭能吃两碗。', time: '昨天 午餐' }],
        scfa05: [{ user: '设计系阿蓝', stars: 4, text: '沙拉配色很好看，拍照发朋友圈很出片。', time: '今天 午餐' }],
        scfa08: [{ user: '甜点控', stars: 5, text: '提拉米苏不甜腻，下午画稿来一份刚好。', time: '09-29 下午' }]
      }
    },

    /* ---------------- 重庆城市管理职业学院 3 个食堂 ---------------- */
    cqcm: {
      tel: '023-6521',
      canteens: [
        canteen(1, '第一食堂', '城心餐厅', '大学城 · 行政楼旁', '校园中心位置，快餐与小炒兼顾，午餐高峰最热闹。', 'central canteen with busy lunch crowd'),
        canteen(2, '第二食堂', '管味餐厅', '大学城 · 学生宿舍区', '宿舍区旁的面食与卤味档，加餐方便。', 'canteen near dormitory with noodle stalls'),
        canteen(3, '第三食堂', '青禾餐厅', '大学城 · 操场旁', '轻食甜品为主，运动后补给方便。', 'light food and dessert canteen near playground')
      ],
      shops: [
        shop(1, 'A', '自选快餐', '一荤两素，米饭管饱。', 'self service fast food counter'),
        shop(1, 'B', '家常小炒', '辣子鸡丁与手撕包菜。', 'home style stir fry stall'),
        shop(2, 'C', '面食档', '杂酱面与番茄鸡蛋面。', 'noodle stall'),
        shop(2, 'D', '卤味档', '卤肉饭与卤藕片。', 'braised pork rice stall'),
        shop(3, 'E', '轻食站', '鸡胸藜麦饭与时蔬沙拉。', 'salad and quinoa bar'),
        shop(3, 'F', '甜品站', '杨枝甘露与蛋挞。', 'dessert counter with mango sago')
      ],
      dishes: [
        dish('A', 'cqcm01', '一荤两素套餐', 10.8, '清淡', ['午', '晚'], 600, 'canteen combo tray with one meat two vegetables', { value: '10.8 元一荤两素，性价比很高。' }),
        dish('A', 'cqcm02', '土豆烧牛肉', 10, '微辣', ['午', '晚'], 560, 'braised beef with potatoes'),
        dish('B', 'cqcm03', '辣子鸡丁', 13, '辣', ['午', '晚'], 590, 'spicy diced chicken with dried chili'),
        dish('B', 'cqcm04', '手撕包菜', 7, '微辣', ['午', '晚'], 180, 'hand torn cabbage stir fry'),
        dish('C', 'cqcm05', '杂酱面', 9, '微辣', ['早', '午', '晚'], 500, 'Chongqing noodles with minced pork sauce', { student: '杂酱给得足，拌开之后每根面都裹上酱。' }),
        dish('C', 'cqcm06', '番茄鸡蛋面', 8, '清淡', ['早', '午', '晚'], 440, 'tomato and egg noodle soup'),
        dish('D', 'cqcm07', '卤肉饭', 12, '清淡', ['午', '晚'], 610, 'braised pork rice with egg'),
        dish('D', 'cqcm08', '卤藕片', 4, '微辣', ['午', '晚'], 130, 'braised lotus root slices'),
        dish('E', 'cqcm09', '鸡胸藜麦饭', 12.8, '清淡', ['午', '晚'], 320, 'chicken breast quinoa bowl'),
        dish('E', 'cqcm10', '时蔬沙拉', 10, '清淡', ['午', '晚'], 210, 'seasonal vegetable salad'),
        dish('F', 'cqcm11', '杨枝甘露', 9, '甜', ['午', '晚'], 260, 'mango sago dessert in cup'),
        dish('F', 'cqcm12', '蛋挞', 5, '甜', ['早', '午', '晚'], 300, 'Portuguese egg tart')
      ],
      reviews: {
        cqcm01: [{ user: '城管院小王', stars: 4, text: '一荤两素 10.8，阿姨打菜手不抖。', time: '今天 午餐' }],
        cqcm05: [{ user: '面食爱好者', stars: 5, text: '杂酱面很香，早上来一碗很满足。', time: '昨天 早餐' }]
      }
    },

    /* ---------------- 重庆医药高等专科学校 2 个食堂 ---------------- */
    cqyz: {
      tel: '023-6573',
      canteens: [
        canteen(1, '第一食堂', '杏林苑', '大学城 · 教学楼旁', '药膳炖汤与自选快餐，考试季最受欢迎。', 'canteen with herbal soup pots'),
        canteen(2, '第二食堂', '药香阁', '大学城 · 学生公寓区', '公寓旁的面食与轻食果饮，晚间加餐方便。', 'canteen with noodles and fruit drinks')
      ],
      shops: [
        shop(1, 'A', '药膳炖汤', '黄芪炖鸡、莲子百合汤每日现炖。', 'Chinese herbal soup counter'),
        shop(1, 'B', '自选快餐', '两荤一素与清蒸鸡。', 'self service fast food counter'),
        shop(2, 'C', '面食档', '重庆小面与香菇鸡面。', 'noodle stall'),
        shop(2, 'D', '轻食果饮', '鲜果酸奶与鸡胸沙拉。', 'fruit yogurt and salad bar')
      ],
      dishes: [
        dish('A', 'cqyz01', '黄芪炖鸡汤', 12, '清淡', ['午', '晚'], 350, 'astragalus chicken soup in clay pot', { manager: '药材配比是食堂老师傅定的，温补不燥。' }),
        dish('A', 'cqyz02', '莲子百合汤', 8, '甜', ['午', '晚'], 240, 'lotus seed and lily bulb sweet soup'),
        dish('B', 'cqyz03', '两荤一素套餐', 11.8, '清淡', ['午', '晚'], 640, 'canteen combo tray with two meats one vegetable', { value: '11.8 元两荤一素，医专学生日常。' }),
        dish('B', 'cqyz04', '清蒸鸡', 12, '清淡', ['午', '晚'], 480, 'steamed chicken with ginger scallion sauce'),
        dish('C', 'cqyz05', '重庆小面', 8, '微辣', ['早', '午', '晚'], 460, 'Chongqing noodles with chili oil'),
        dish('C', 'cqyz06', '香菇鸡面', 10, '清淡', ['午', '晚'], 520, 'mushroom chicken noodle soup'),
        dish('D', 'cqyz07', '鲜果酸奶', 9, '甜', ['早', '午'], 220, 'fresh fruit yogurt cup'),
        dish('D', 'cqyz08', '鸡胸沙拉', 12, '清淡', ['午', '晚'], 270, 'grilled chicken breast salad')
      ],
      reviews: {
        cqyz01: [{ user: '药学小刘', stars: 5, text: '黄芪鸡汤是真的香，喝完整个人暖暖的。', time: '昨天 晚餐' }],
        cqyz05: [{ user: '早课人', stars: 4, text: '小面 8 块，加个蛋 10 块，早餐刚好。', time: '今天 早餐' }]
      }
    }
  };

  function applySchoolMenu(id, name) {
    const d = SCHOOL_MENUS[id];
    if (!d) return;
    CANTEENS.splice(0, CANTEENS.length, ...d.canteens);
    SHOPS.splice(0, SHOPS.length, ...d.shops);
    DISHES.splice(0, DISHES.length, ...d.dishes);
    Object.keys(REVIEWS).forEach(function (k) { delete REVIEWS[k]; });
    Object.keys(d.reviews || {}).forEach(function (k) { REVIEWS[k] = d.reviews[k]; });
    CANTEEN_CONTACTS.splice(0, CANTEEN_CONTACTS.length, ...contactsFor(d.canteens, d.tel));

    BANNERS[0].title = '欢迎来到' + name + '食堂服务平台';
    BANNERS[0].lines = [
      '全校 ' + d.canteens.length + ' 大食堂、' + d.shops.length + ' 家档口，菜品价格透明可查',
      '营业时间：早餐 6:30 起 · 午餐 11:00 起 · 晚餐 17:00 起',
      '支持在线提前点单领号，错峰就餐更轻松'
    ];
  }

  global.SCHOOL_MENUS = SCHOOL_MENUS;
  global.applySchoolMenu = applySchoolMenu;
})(window);

/* =========================================================
   高德地图 JS API 2.0 + Loca 2.0 渲染层 —— 3D 卫星建筑底图
   ---------------------------------------------------------
   职责：仅负责地图底图 + 高校 3D 棱柱 + 跨校航线 + 飞线动画
   业务层（弹窗、联动筛选、抽屉）由 dashboard.js 通过回调接入
   ========================================================= */
(function () {
  'use strict';

  var amap = null;          // AMap.Map 实例
  var loca = null;          // Loca.Container
  var prismLayer = null;    // Loca.PrismLayer（棱柱）
  var routeLines = [];      // 航线 Polyline
  var routeDots = [];       // 飞线动画点
  var routeTimers = [];     // 飞线定时器
  var utownLabel = null;    // 大学城园区标签
  var satellite = null;     // 卫星图层
  var buildings = null;     // 3D 楼块图层
  var currentView = 'city';
  var roamEnabled = false;

  /* 重庆市行政范围（经纬度边界） */
  var CQ_BOUNDS = new AMap.Bounds([105.29, 28.16], [110.20, 32.20]);

  // 回调
  var onSchoolClick = null;
  var onRouteClick = null;
  var onMapClick = null;

  var SCHOOLS = [];   // BS_UNIVERSITIES
  var UNI_MAP = {};   // BS_UNI_MAP
  var ROUTES = [];    // BS_CROSS.routes
  var getColor = null;  // 高校状态色回调

  /* hex 颜色转 rgba */
  function hexToRgba(hex, alpha) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = parseInt(h.substr(0, 2), 16);
    var g = parseInt(h.substr(2, 2), 16);
    var b = parseInt(h.substr(4, 2), 16);
    return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
  }

  /* 颜色加深（用于棱柱侧面） */
  function darken(hex, factor) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var r = Math.round(parseInt(h.substr(0, 2), 16) * factor);
    var g = Math.round(parseInt(h.substr(2, 2), 16) * factor);
    var b = Math.round(parseInt(h.substr(4, 2), 16) * factor);
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  /* ---- 棱柱尺寸（单位：米）按视图动态调整 ---- */
  var CITY_RADIUS = 6000;      // 全市视图：棱柱要大才看得见
  var UTOWN_RADIUS = 80;       // 大学城视图

  /* ---- 飞线弧线高度 ---- */
  var CITY_ARC_HEIGHT = 12000;
  var UTOWN_ARC_HEIGHT = 600;

  /* ===================== 初始化 ===================== */
  function init(opts) {
    SCHOOLS = opts.schools || [];
    UNI_MAP = opts.uniMap || {};
    ROUTES = opts.routes || [];
    getColor = opts.getColor || function () { return '#4fbf8a'; };
    onSchoolClick = opts.onSchoolClick || null;
    onRouteClick = opts.onRouteClick || null;
    onMapClick = opts.onMapClick || null;

    if (!window.AMap) {
      console.error('[amap] AMap SDK 未加载，请检查 dashboard.html 中的 key 配置');
      return false;
    }
    if (!window.Loca) {
      console.error('[amap] Loca SDK 未加载，请检查 dashboard.html 中的 Loca 引入');
      return false;
    }

    var container = opts.container || 'mapChart';
    amap = new AMap.Map(container, {
      viewMode: '3D',
      zoom: 8,
      center: [106.55, 29.56],
      pitch: 50,
      rotation: 0,
      mapStyle: 'amap://styles/dark',
      features: ['bg', 'road'],
      showBuildingBlock: false,
      expandZoomRange: true,
      zooms: [3, 20],
      limitBounds: CQ_BOUNDS
    });

    /* 限制地图可视范围为重庆市 */
    amap.setLimitBounds(CQ_BOUNDS);

    /* 卫星底图 */
    satellite = new AMap.TileLayer.Satellite({ zIndex: 1 });
    amap.add(satellite);

    /* 3D 楼块（zoom>=16 时显示，与 Apple 地图行为一致） */
    buildings = new AMap.Buildings({
      zooms: [15, 20],
      zIndex: 10,
      heightFactor: 1.2,
      style: { hideWithoutStyle: false, areas: [] }
    });
    amap.add(buildings);

    /* 棱柱图层（Loca.PrismLayer） */
    loca = new Loca.Container({ map: amap });
    loca.ambLight = { intensity: 0.6, color: '#ffffff' };
    loca.dirLight = { intensity: 0.9, color: '#ffffff', target: [0, 0, 0], position: [0, -1, 1] };

    prismLayer = new Loca.PrismLayer({
      zIndex: 100,
      opacity: 1,
      visible: true,
      hasSide: true
    });

    /* 添加到 Loca 容器 */
    loca.add(prismLayer);

    /* 棱柱点击：用 map click + queryFeature */
    amap.on('click', function (e) {
      if (!prismLayer) { if (onMapClick) onMapClick(e); return; }
      var feat = prismLayer.queryFeature(e.pixel.toArray ? e.pixel.toArray() : [e.pixel.x, e.pixel.y]);
      if (feat && feat.properties && onSchoolClick) {
        onSchoolClick(feat.properties, e.pixel.x, e.pixel.y);
      } else if (onMapClick) {
        onMapClick(e);
      }
    });

    /* 添加业务图层 */
    addSchools();
    if (ROUTES.length) addRoutes();
    addUtownLabel();
    setView('city');

    loca.animate.start();
    return true;
  }

  /* ===================== 高校 3D 棱柱 ===================== */
  function addSchools() {
    if (!prismLayer || !loca) return;
    var radius = currentView === 'utown' ? UTOWN_RADIUS : CITY_RADIUS;

    /* 把高校数组转成 GeoJSON FeatureCollection */
    var features = SCHOOLS.map(function (u) {
      return {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [u.lng, u.lat] },
        properties: u
      };
    });
    var geo = new Loca.GeoJSONSource({
      data: { type: 'FeatureCollection', features: features }
    });
    prismLayer.setSource(geo);

    prismLayer.setStyle({
      unit: 'meter',
      sideNumber: 4,
      radius: radius,
      topColor: function (index, f) {
        return getColor(f.properties) || '#4fbf8a';
      },
      sideTopColor: function (index, f) {
        var base = getColor(f.properties) || '#4fbf8a';
        return darken(base, 0.75);
      },
      sideBottomColor: function (index, f) {
        var base = getColor(f.properties) || '#4fbf8a';
        return darken(base, 0.5);
      },
      height: function (index, f) {
        var u = f.properties;
        var h = u.canteenCount * (currentView === 'utown' ? 30 : 8000);
        return Math.max(h, currentView === 'utown' ? 20 : 5000);
      },
      altitude: 0,
      opacity: function (index, f) {
        return f.properties.integrated === false ? 0.5 : 0.92;
      }
    });

    loca.animate.start();
  }

  /* ===================== 跨校航线 + 飞线动画 ===================== */
  function addRoutes() {
    var arcHeight = currentView === 'utown' ? UTOWN_ARC_HEIGHT : CITY_ARC_HEIGHT;

    ROUTES.forEach(function (r) {
      var a = UNI_MAP[r.from], b = UNI_MAP[r.to];
      if (!a || !b) return;

      try {
        var path = buildArc(a, b, arcHeight);
        /* 高德 2.0 要求 path 为 LngLat 对象数组 */
        var lngLatPath = path.map(function (p) { return new AMap.LngLat(p[0], p[1]); });

        var line = new AMap.Polyline({
          path: lngLatPath,
          strokeColor: '#ffb32e',
          strokeWeight: 2,
          strokeOpacity: 0.7,
          showDir: true,
          zIndex: 50
        });
        line.route = r;
        line.fromUni = a;
        line.toUni = b;
        line.on('click', function () {
          if (onRouteClick) onRouteClick(r, a, b);
        });
        amap.add(line);
        routeLines.push(line);

        /* 飞线动画点 */
        var dot = new AMap.CircleMarker({
          center: new AMap.LngLat(a.lng, a.lat),
          radius: 5,
          strokeColor: '#fff',
          strokeWeight: 1,
          fillColor: '#ffb32e',
          fillOpacity: 1,
          zIndex: 60
        });
        amap.add(dot);
        routeDots.push(dot);

        var step = 0;
        var totalSteps = 100;
        var timer = setInterval(function () {
          step = (step + 1) % (totalSteps + 1);
          var t = step / totalSteps;
          var idx = Math.floor(t * (path.length - 1));
          var frac = t * (path.length - 1) - idx;
          var p0 = path[idx];
          var p1 = path[Math.min(idx + 1, path.length - 1)];
          var lng = p0[0] + (p1[0] - p0[0]) * frac;
          var lat = p0[1] + (p1[1] - p0[1]) * frac;
          dot.setCenter(new AMap.LngLat(lng, lat));
        }, 40);
        routeTimers.push(timer);
      } catch (e) {
        console.warn('[amap] 航线渲染失败：', e.message);
      }
    });
  }

  function buildArc(a, b, height) {
    var steps = 40;
    var path = [];
    var mx = (a.lng + b.lng) / 2;
    var my = (a.lat + b.lat) / 2;
    var dist = Math.sqrt(Math.pow(b.lng - a.lng, 2) + Math.pow(b.lat - a.lat, 2));
    var offset = dist * 0.3;
    var cx = mx - (b.lat - a.lat) / dist * offset;
    var cy = my + (b.lng - a.lng) / dist * offset;

    for (var i = 0; i <= steps; i++) {
      var t = i / steps;
      var lng = (1 - t) * (1 - t) * a.lng + 2 * (1 - t) * t * cx + t * t * b.lng;
      var lat = (1 - t) * (1 - t) * a.lat + 2 * (1 - t) * t * cy + t * t * b.lat;
      path.push([lng, lat]);
    }
    return path;
  }

  /* ===================== 大学城园区标签 ===================== */
  function addUtownLabel() {
    utownLabel = new AMap.Marker({
      position: [106.3134, 29.5986],
      offset: new AMap.Pixel(0, 0),
      anchor: 'bottom-center',
      content: '<div style="background:rgba(255,179,46,.92);color:#3f2c1d;font-size:11px;font-weight:bold;padding:2px 8px;border-radius:3px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.3);">大学城高教园区</div>',
      zIndex: 300
    });
    amap.add(utownLabel);
  }

  /* ===================== 视图切换 ===================== */
  function setView(view) {
    currentView = view;
    if (view === 'utown') {
      amap.setZoomAndCenter(16, [106.3052, 29.5975], false, 600);
      amap.setPitch(55);
    } else {
      amap.setZoomAndCenter(8, [106.55, 29.56], false, 600);
      amap.setPitch(50);
    }
    rebuildSchools();
  }

  /* 切换视图时重建棱柱（尺寸不同） */
  function rebuildSchools() {
    addSchools();
  }

  /* ===================== Roam 控制 ===================== */
  function setRoam(on) {
    roamEnabled = on;
    if (!amap) return;
    amap.setStatus({
      dragEnable: on,
      zoomEnable: on,
      rotateEnable: on,
      pitchEnable: on
    });
  }

  /* ===================== 高亮某高校（联动筛选） ===================== */
  function highlightSchool(uni) {
    if (!amap || !uni) return;
    amap.setZoomAndCenter(currentView === 'utown' ? 17 : 12, [uni.lng, uni.lat], false, 500);
  }

  function resetHighlight() {
    setView(currentView);
  }

  /* ===================== 销毁 ===================== */
  function destroy() {
    routeTimers.forEach(clearInterval);
    routeTimers = [];
    if (loca) { try { loca.destroy(); } catch (e) {} loca = null; }
    prismLayer = null;
    if (amap) { amap.destroy(); amap = null; }
    routeLines = [];
    routeDots = [];
    satellite = null;
    buildings = null;
    utownLabel = null;
  }

  /* ===================== 导出 ===================== */
  window.AMapRenderer = {
    init: init,
    setView: setView,
    setRoam: setRoam,
    highlightSchool: highlightSchool,
    resetHighlight: resetHighlight,
    destroy: destroy
  };
})();

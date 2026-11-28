// Indonesia in Numbers — charts (inline SVG from data attributes), tabs, table filter.
// No network, no libraries. All figures are hard-coded data from the dossier.
(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  function el(name, attrs, text) {
    var n = document.createElementNS(NS, name);
    if (attrs) for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }
  function fmt(v) {
    return (Math.round(v * 100) / 100).toString();
  }

  // Vertical bar chart. data-bars='[{"label":"2016","value":5.0}, ...]'
  // data-negative-color, data-highlight-last="1" optional.
  function renderBars(host) {
    var data;
    try { data = JSON.parse(host.getAttribute('data-bars') || '[]'); } catch (e) { return; }
    if (!data.length) return;
    var W = 640, H = 300, padL = 44, padR = 10, padT = 26, padB = 30;
    var values = data.map(function (d) { return d.value; });
    var min = Math.min.apply(null, values.concat([0]));
    var max = Math.max.apply(null, values.concat([0]));
    if (max === min) max = min + 1;
    var range = max - min;
    var zeroY = padT + (max / range) * (H - padT - padB);
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img' });
    var step = (W - padL - padR) / data.length;
    var bw = Math.min(44, step * 0.62);
    // gridlines
    [0, 0.5, 1].forEach(function (f) {
      var v = min + range * f;
      var y = padT + (1 - f) * (H - padT - padB);
      svg.appendChild(el('line', { x1: padL, y1: y, x2: W - padR, y2: y, stroke: '#e2ddd2', 'stroke-width': 1 }));
      svg.appendChild(el('text', { x: padL - 6, y: y + 4, 'text-anchor': 'end', 'class': 'axis' }, fmt(v)));
    });
    // zero line
    svg.appendChild(el('line', { x1: padL, y1: zeroY, x2: W - padR, y2: zeroY, stroke: '#9aa79e', 'stroke-width': 1 }));
    data.forEach(function (d, i) {
      var cx = padL + step * i + step / 2;
      var yVal = padT + ((max - d.value) / range) * (H - padT - padB);
      var top = Math.min(yVal, zeroY), h = Math.abs(zeroY - yVal);
      var fill = '#0d5c46';
      if (d.value < 0) fill = host.getAttribute('data-negative-color') || '#b3261e';
      if (host.getAttribute('data-highlight-last') === '1' && i === data.length - 1) fill = '#c77414';
      if (d.color) fill = d.color;
      svg.appendChild(el('rect', { x: cx - bw / 2, y: top, width: bw, height: Math.max(h, 1.5), rx: 3, fill: fill }));
      var ly = d.value >= 0 ? top - 6 : top + h + 15;
      svg.appendChild(el('text', { x: cx, y: ly, 'text-anchor': 'middle', 'class': 'vlab' }, d.label2 || fmt(d.value)));
      svg.appendChild(el('text', { x: cx, y: H - 8, 'text-anchor': 'middle', 'class': 'blab' }, d.label));
    });
    host.appendChild(svg);
  }

  // Grouped vertical bars: data-groups='{"labels":["2021",...],"series":[{"name":"Exports","values":[...]},...]}'
  function renderGrouped(host) {
    var spec;
    try { spec = JSON.parse(host.getAttribute('data-groups') || '{}'); } catch (e) { return; }
    if (!spec.labels || !spec.series) return;
    var W = 640, H = 300, padL = 48, padR = 10, padT = 26, padB = 30;
    var all = [];
    spec.series.forEach(function (s) { all = all.concat(s.values); });
    var max = Math.max.apply(null, all.concat([0])) * 1.08;
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img' });
    var step = (W - padL - padR) / spec.labels.length;
    var colors = ['#0d5c46', '#c77414', '#5b7d6e', '#8a6d3b'];
    [0, 0.5, 1].forEach(function (f) {
      var y = padT + (1 - f) * (H - padT - padB);
      svg.appendChild(el('line', { x1: padL, y1: y, x2: W - padR, y2: y, stroke: '#e2ddd2', 'stroke-width': 1 }));
      svg.appendChild(el('text', { x: padL - 6, y: y + 4, 'text-anchor': 'end', 'class': 'axis' }, fmt(max * f)));
    });
    spec.labels.forEach(function (lab, i) {
      var cx = padL + step * i + step / 2;
      var gw = Math.min(72, step * 0.72);
      var bw = gw / spec.series.length;
      spec.series.forEach(function (s, j) {
        var v = s.values[i];
        var h = (v / max) * (H - padT - padB);
        svg.appendChild(el('rect', {
          x: cx - gw / 2 + j * bw + 1, y: padT + (H - padT - padB) - h,
          width: bw - 2, height: Math.max(h, 1), rx: 2, fill: colors[j % colors.length]
        }));
      });
      svg.appendChild(el('text', { x: cx, y: H - 8, 'text-anchor': 'middle', 'class': 'blab' }, lab));
    });
    host.appendChild(svg);
  }

  // Horizontal bars: data-hbars='[{"label":"West Java","value":50.3,"unit":"m"}, ...]'
  function renderHbars(host) {
    var data;
    try { data = JSON.parse(host.getAttribute('data-hbars') || '[]'); } catch (e) { return; }
    if (!data.length) return;
    var W = 640, rowH = 34, padT = 8, labelW = 130;
    var H = padT + data.length * rowH + 8;
    var max = Math.max.apply(null, data.map(function (d) { return d.value; }));
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img' });
    data.forEach(function (d, i) {
      var y = padT + i * rowH;
      var bw = (d.value / max) * (W - labelW - 70);
      svg.appendChild(el('text', { x: labelW - 8, y: y + 19, 'text-anchor': 'end', 'class': 'blab' }, d.label));
      svg.appendChild(el('rect', { x: labelW, y: y + 6, width: Math.max(bw, 2), height: 18, rx: 3, fill: d.color || '#0d5c46' }));
      svg.appendChild(el('text', { x: labelW + bw + 8, y: y + 19, 'class': 'vlab' }, d.show || fmt(d.value) + (d.unit || '')));
    });
    host.appendChild(svg);
  }

  // Donut: data-donut='[{"label":"Java","value":55.7,"color":"#0d5c46"}, ...]'
  function renderDonut(host) {
    var data;
    try { data = JSON.parse(host.getAttribute('data-donut') || '[]'); } catch (e) { return; }
    if (!data.length) return;
    var total = data.reduce(function (a, d) { return a + d.value; }, 0);
    var R = 80, C = 2 * Math.PI * R, cx = 110, cy = 110;
    var svg = el('svg', { viewBox: '0 0 220 220', role: 'img', style: 'max-width:220px;margin:0 auto' });
    var off = 0;
    data.forEach(function (d) {
      var frac = d.value / total;
      var dash = frac * C;
      var circle = el('circle', {
        cx: cx, cy: cy, r: R, fill: 'none', 'stroke-width': 34,
        stroke: d.color || '#0d5c46',
        'stroke-dasharray': dash + ' ' + (C - dash),
        'stroke-dashoffset': -off, transform: 'rotate(-90 ' + cx + ' ' + cy + ')'
      });
      svg.appendChild(circle);
      off += dash;
    });
    var big = data[0];
    svg.appendChild(el('text', { x: cx, y: cy - 4, 'text-anchor': 'middle', 'class': 'vlab', 'font-size': '26' }, fmt(big.value) + '%'));
    svg.appendChild(el('text', { x: cx, y: cy + 18, 'text-anchor': 'middle', 'class': 'blab' }, big.label));
    host.appendChild(svg);
  }

  // Stacked age bar: data-stack='[{"label":"0–14","value":24.3,"color":"#0d5c46"},...]'
  function renderStack(host) {
    var data;
    try { data = JSON.parse(host.getAttribute('data-stack') || '[]'); } catch (e) { return; }
    if (!data.length) return;
    var W = 640, H = 74;
    var total = data.reduce(function (a, d) { return a + d.value; }, 0);
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img' });
    var x = 0;
    data.forEach(function (d) {
      var w = (d.value / total) * W;
      svg.appendChild(el('rect', { x: x, y: 8, width: w, height: 30, fill: d.color || '#0d5c46' }));
      svg.appendChild(el('text', { x: x + w / 2, y: 58, 'text-anchor': 'middle', 'class': 'vlab' }, d.label + ' · ' + fmt(d.value) + '%'));
      x += w;
    });
    host.appendChild(svg);
  }

  document.querySelectorAll('.chart[data-bars]').forEach(renderBars);
  document.querySelectorAll('.chart[data-groups]').forEach(renderGrouped);
  document.querySelectorAll('.chart[data-hbars]').forEach(renderHbars);
  document.querySelectorAll('.chart[data-donut]').forEach(renderDonut);
  document.querySelectorAll('.chart[data-stack]').forEach(renderStack);

  // Tabs
  document.querySelectorAll('.tabs').forEach(function (tabs) {
    var buttons = tabs.querySelectorAll('button[data-tab]');
    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        buttons.forEach(function (b) { b.setAttribute('aria-selected', b === btn ? 'true' : 'false'); });
        document.querySelectorAll('.tabpanel').forEach(function (p) {
          p.hidden = p.id !== btn.getAttribute('data-tab');
        });
      });
    });
  });

  // Live table filter
  document.querySelectorAll('[data-filter-table]').forEach(function (input) {
    var table = document.querySelector(input.getAttribute('data-filter-table'));
    if (!table) return;
    input.addEventListener('input', function () {
      var q = input.value.trim().toLowerCase();
      table.querySelectorAll('tbody tr').forEach(function (tr) {
        tr.style.display = !q || tr.textContent.toLowerCase().indexOf(q) !== -1 ? '' : 'none';
      });
    });
  });
})();

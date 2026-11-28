// Tiny component runtime for markcleblanc.com. Each page lives in src/<Name>.html as a
// template with {{holes}} plus a Component class whose renderVals() fills them.
(function () {
  var DEFS = window.__DEFS;
  var live = [];
  function DCLogic() { this.props = {}; }
  DCLogic.prototype.setState = function (p) {
    this.state = Object.assign({}, this.state || {}, p);
    if (this.__render) this.__render();
  };
  function prep(t) {
    t = t.replace(/\son-([a-z]+)="\{\{\s*(\w+)\s*\}\}"/g, function (_, n, f) { return ' data-prop-on' + n + '="' + f + '"'; });
    t = t.replace(/\son([A-Z]\w*)="\{\{\s*(\w+)\s*\}\}"/g, function (_, n, f) { return ' data-ev-' + n.toLowerCase() + '="' + f + '"'; });
    t = t.replace(/\sstyle="([^"]*\{\{[^"]*)"/g, function (_, s) { return ' data-st="' + s + '"'; });
    return t;
  }
  function mount(name, props) {
    var def = DEFS[name];
    var Cls = (new Function('DCLogic', def.js + '\nreturn Component;'))(DCLogic);
    var inst = new Cls(); inst.props = props || {};
    var holder = document.createElement('div'); holder.innerHTML = prep(def.tpl);
    var root = holder.firstElementChild;
    var vals = {}, styled = [], imports = [];
    [root].concat([].slice.call(root.querySelectorAll('*'))).forEach(function (el) {
      if (el.tagName === 'DC-IMPORT') { imports.push(el); return; }
      if (el.hasAttribute('data-st')) { styled.push({ el: el, t: el.getAttribute('data-st'), last: null }); el.removeAttribute('data-st'); }
      [].slice.call(el.attributes).forEach(function (a) {
        if (a.name.indexOf('data-ev-') === 0) {
          var fn = a.value;
          el.addEventListener(a.name.slice(8), function (e) { if (typeof vals[fn] === 'function') vals[fn](e); });
          el.removeAttribute(a.name);
        }
      });
      if (el.tagName === 'IMG') {
        el.decoding = 'async'; el.draggable = false;
        if (el.hasAttribute('width') && el.hasAttribute('height')) el.loading = 'lazy';
      }
    });
    var busy = false, again = false;
    inst.__render = function () {
      if (busy) { again = true; return; }
      busy = true;
      do {
        again = false; vals = inst.renderVals() || {};
        styled.forEach(function (s) {
          var v = s.t.replace(/\{\{\s*(\w+)\s*\}\}/g, function (_, k) { return vals[k] == null ? '' : vals[k]; });
          if (v !== s.last) { s.el.setAttribute('style', v); s.last = v; }
        });
      } while (again);
      busy = false;
    };
    inst.__render();
    imports.forEach(function (el) {
      var p = {};
      [].slice.call(el.attributes).forEach(function (a) {
        if (a.name.indexOf('data-prop-on') === 0) {
          var fn = a.value, n = a.name.slice(12);
          p['on' + n.charAt(0).toUpperCase() + n.slice(1)] = function (e) { if (typeof vals[fn] === 'function') vals[fn](e); };
        }
      });
      el.parentNode.replaceChild(mount(el.getAttribute('name'), p), el);
    });
    if (inst.componentDidMount) inst.componentDidMount();
    live.push(inst); root.__inst = inst;
    return root;
  }

  var stage = document.getElementById('stage'), mode = null, rootInst = null;
  var web = /^https?:$/.test(location.protocol);
  var TITLES = { '/writing': 'Writing', '/photos': 'Photos', '/about': 'About' };
  function setTitle(p) {
    var t = TITLES['/' + (p.split('/')[1] || '')];
    document.title = (t ? t + ' | ' : '') + 'Mark LeBlanc | Writer & Photographer';
  }
  window.__route = function (p) {
    setTitle(p);
    if (!web) return;
    try { if (location.pathname !== p) history.pushState({}, '', p); } catch (e) {}
  };
  function boot(fn) {            // run fn with transitions switched off, so there is no animation on load
    stage.classList.add('boot'); fn();
    requestAnimationFrame(function () { requestAnimationFrame(function () { stage.classList.remove('boot'); }); });
  }
  function fit() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var want = vw < 700 ? 'Phone' : 'Main';
    var W = want === 'Main' ? 1440 : 390;
    var s = Math.min(vw / W, want === 'Main' ? 1.35 : 1.3);
    window.__vp = { W: W, H: vh / s, s: s };
    stage.style.width = W + 'px'; stage.style.height = (vh / s) + 'px';
    stage.style.transform = 'translate(' + ((vw - W * s) / 2) + 'px,0px) scale(' + s + ')';
    if (want !== mode) {
      mode = want; live = []; stage.innerHTML = '';
      boot(function () {
        var el = mount(mode, {}); stage.appendChild(el); rootInst = el.__inst;
        var p = web ? location.pathname : '/';
        setTitle(p);
        if (rootInst.applyRoute && p !== '/') rootInst.applyRoute(p);
      });
    } else {
      live.forEach(function (i) { i.__render(); });
    }
  }
  window.addEventListener('resize', fit);
  window.addEventListener('popstate', function () {
    setTitle(location.pathname);
    if (rootInst && rootInst.applyRoute) rootInst.applyRoute(location.pathname);
  });
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href="#"]'); if (a) e.preventDefault();
    var l = e.target.closest && e.target.closest('a');
    if (l) { l.classList.remove('tapflash'); void l.offsetWidth; l.classList.add('tapflash'); setTimeout(function () { l.classList.remove('tapflash'); }, 700); }
  });
  fit();
  function rule() {
    var s = (window.__vp && window.__vp.s) || 1, vh = window.innerHeight, H = vh / s;
    [].forEach.call(document.querySelectorAll('[data-rule]'), function (el) {
      var r = el.getBoundingClientRect(); if (r.bottom < -80 || r.top > vh + 80 || !r.width) return;
      var o = -r.top / s, f = function (k) { return (o + k * H).toFixed(1) + 'px'; };
      var g = 'linear-gradient(to bottom, rgba(0,0,0,0) ' + f(0.08) + ', rgba(0,0,0,1) ' + f(0.32) + ', rgba(0,0,0,1) ' + f(0.64) + ', rgba(0,0,0,0) ' + f(0.9) + ')';
      if (el.__g !== g) { el.__g = g; el.style.webkitMaskImage = g; el.style.maskImage = g; }
    });
  }
  var rq = 0; function ruleSoon() { if (rq) return; rq = requestAnimationFrame(function () { rq = 0; rule(); }); }
  document.addEventListener('scroll', ruleSoon, true); window.addEventListener('resize', ruleSoon); setInterval(rule, 350); rule();
})();

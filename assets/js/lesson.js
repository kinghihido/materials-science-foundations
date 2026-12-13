/* 材料科学基础 · 系统精学渲染器：逐页图文 + 分部自测解锁 */
(function () {
  'use strict';
  var STORE_KEY = 'msf.learn.v1';
  var id = new URLSearchParams(location.search).get('id') || 'xt1';
  var data = null;
  var state = load();

  function load() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { return {}; }
  }
  function save() { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
  function lec() { return state[id] || (state[id] = { done: [], open: [], scores: [], answers: {} }); }
  function unlocked(i) { var L = lec(); return i === 0 || L.open[i - 1] === true || L.done[i - 1] === true; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function img(p) { return 'slides/' + id + '/' + String(p).padStart(4, '0') + '.webp'; }
  function typeset(el) {
    if (window.MathJax && MathJax.typesetPromise) { MathJax.typesetPromise(el ? [el] : undefined).catch(function () {}); }
  }

  fetch('data/learn/' + id + '.json')
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) { data = d; render(); })
    .catch(function (e) {
      document.getElementById('lessonRoot').innerHTML =
        '<div class="wrap" style="padding:60px 28px"><p>课程数据加载失败（' + esc(e.message) + '）。<a href="learn.html" style="color:var(--brass-2)">返回总览</a></p></div>';
    });

  function render() {
    document.title = data.title + ' · 系统精学 · 材料科学基础';
    var root = document.getElementById('lessonRoot');
    var L = lec();
    var totalQ = data.parts.reduce(function (s, p) { return s + p.quiz.length; }, 0);
    var doneN = L.done.filter(Boolean).length;
    var openN = (L.open || []).filter(Boolean).length;

    var html = '';
    html += '<section class="lesson-hero"><div class="wrap">';
    html += '<p class="kicker">' + esc(data.kicker) + '</p>';
    html += '<h1>' + esc(data.title) + '</h1>';
    html += '<p class="lede">' + data.intro + '</p>';
    html += '<div class="lesson-meta"><span>原课件 <b>' + esc(data.source) + '</b></span><span><b>' + data.pages + '</b> 页逐页精讲</span><span><b>' + data.parts.length + '</b> 个部分</span><span><b>' + totalQ + '</b> 道自测</span><span>已完成 <b>' + Math.max(doneN, openN) + '/' + data.parts.length + '</b> 部分</span></div>';
    html += '<nav class="part-chips" aria-label="部分导航">';
    data.parts.forEach(function (p, i) {
      var cls = L.done[i] ? 'done' : (unlocked(i) ? '' : 'locked');
      var icon = L.done[i]
        ? '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 8.5 3.5 3.5L13 5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
        : (unlocked(i) ? '' : '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="3.5" y="7" width="9" height="6.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>');
      if (unlocked(i)) html += '<a class="' + cls + '" href="#part-' + i + '">' + icon + '部分 ' + (i + 1) + ' · ' + esc(p.short) + '</a>';
      else html += '<span class="' + cls + '">' + icon + '部分 ' + (i + 1) + ' · ' + esc(p.short) + '</span>';
    });
    html += '</nav></div></section>';

    html += '<main class="lesson-main"><div class="wrap">';
    data.parts.forEach(function (p, i) {
      if (!unlocked(i)) {
        html += '<div class="part-locked" id="part-' + i + '"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="15.5" r="1.6" fill="currentColor"/></svg>';
        html += '<div><b>部分 ' + (i + 1) + ' · ' + esc(p.title) + '</b><span>完成部分 ' + i + ' 的自测题（全部作答并提交）后解锁。学习按顺序推进，先把上一部分吃透。</span></div></div>';
        return;
      }
      html += renderPart(p, i);
    });
    html += '<div class="lesson-foot-nav"><a class="btn" href="learn.html">返回课程总览</a><a class="btn" href="notes.html">八讲要点速记</a><a class="btn" href="quiz.html">第 00–03 章自测</a></div>';
    html += '</div></main>';
    root.innerHTML = html;
    bind();
    typeset(root);
  }

  function renderPart(p, i) {
    var L = lec();
    var h = '<section class="part-section" id="part-' + i + '">';
    h += '<div class="part-head"><span class="p-num">PART ' + (i + 1) + '</span><h2>' + esc(p.title) + '</h2><span class="p-range">课件第 ' + p.range[0] + '–' + p.range[1] + ' 页</span></div>';
    h += '<p class="part-lead">' + p.lead + '</p>';
    p.blocks.forEach(function (b) {
      var figureOnly = !b.html;
      h += '<article class="page-block' + (figureOnly ? ' figure-only' : '') + '">';
      h += '<figure class="pb-figure"><span class="pb-tag">P' + b.page + '</span><img loading="lazy" src="' + img(b.page) + '" alt="课件第 ' + b.page + ' 页"></figure>';
      if (!figureOnly) {
        h += '<div class="pb-body">';
        if (b.title) h += '<h3>' + esc(b.title) + '</h3>';
        h += '<div class="pb-text">' + b.html + '</div>';
        if (b.key) h += '<div class="pb-key">' + b.key + '</div>';
        if (b.note) h += '<p class="pb-note">' + b.note + '</p>';
        h += '</div>';
      }
      h += '</article>';
    });
    if (p.summary) h += '<div class="part-summary"><b>本部分小结 · </b>' + p.summary + '</div>';
    h += renderQuiz(p, i);
    h += '</section>';
    return h;
  }

  function renderQuiz(p, i) {
    var L = lec();
    var submitted = L.done[i] === true;
    var answers = L.answers['p' + i] || {};
    var h = '<div class="quiz-card" id="quiz-' + i + '">';
    h += '<div class="quiz-card-head"><h3>部分 ' + (i + 1) + ' 自测</h3><span class="q-sub">' + p.quiz.length + ' 道单选 · 全部作答后提交，提交即解锁下一部分</span>';
    if (submitted) h += '<span class="q-score">得分 ' + (L.scores[i] || 0) + '/' + p.quiz.length + '</span>';
    h += '</div>';
    p.quiz.forEach(function (q, qi) {
      h += '<div class="q-item" data-q="' + qi + '"><p class="q-stem"><i>' + (qi + 1) + '.</i>' + q.q + '</p><div class="q-opts">';
      q.opts.forEach(function (o, oi) {
        var cls = '';
        if (submitted) {
          if (oi === q.a) cls = ' ok';
          else if (answers[qi] === oi) cls = ' no';
        } else if (answers[qi] === oi) cls = ' sel';
        h += '<label class="' + cls.trim() + '"><input type="radio" name="q-' + i + '-' + qi + '" value="' + oi + '"' + (answers[qi] === oi ? ' checked' : '') + (submitted ? ' disabled' : '') + '><span class="opt-i">' + 'ABCD'[oi] + '</span><span>' + o + '</span></label>';
      });
      h += '</div>';
      if (submitted) {
        var right = answers[qi] === q.a;
        h += '<div class="q-ex"><b>' + (right ? '答对 · ' : '正确答案 ' + 'ABCD'[q.a] + ' · ') + '</b>' + q.ex + '<span class="q-page">课件 P' + q.page + '</span></div>';
      }
      h += '</div>';
    });
    h += '<div class="quiz-actions">';
    if (!submitted) {
      h += '<button type="button" class="btn btn-primary" data-submit="' + i + '">提交本部分自测</button><span class="q-hint">提交后逐题给出解析，并解锁下一部分；答错可重做。</span>';
    } else {
      h += '<button type="button" class="btn" data-retry="' + i + '">重做本部分</button>';
      if (i + 1 < data.parts.length) h += '<a class="btn btn-primary" href="#part-' + (i + 1) + '">进入部分 ' + (i + 2) + '</a>';
      else h += '<a class="btn btn-primary" href="learn.html">本讲完成 · 返回总览</a>';
    }
    h += '</div>';
    if (submitted) {
      var s = L.scores[i] || 0, n = p.quiz.length;
      h += '<div class="quiz-result' + (s === n ? '' : ' warn') + '"><b>' + s + '/' + n + '</b> · ' + (s === n ? '全对，本部分吃透了。' : '错题解析已展开在每题下方，建议重做一遍再前进。') + (i + 1 < data.parts.length ? ' 下一部分已解锁。' : ' 本讲全部完成！') + '</div>';
    }
    h += '</div>';
    return h;
  }

  function bind() {
    var root = document.getElementById('lessonRoot');
    root.addEventListener('change', function (e) {
      var t = e.target;
      if (t.type !== 'radio') return;
      var m = t.name.match(/^q-(\d+)-(\d+)$/);
      if (!m) return;
      var L = lec();
      var key = 'p' + m[1];
      L.answers[key] = L.answers[key] || {};
      L.answers[key][m[2]] = parseInt(t.value, 10);
      save();
      var item = t.closest('.q-item');
      item.querySelectorAll('label').forEach(function (lb) { lb.classList.remove('sel'); });
      t.closest('label').classList.add('sel');
    });
    root.addEventListener('click', function (e) {
      var sub = e.target.closest('[data-submit]');
      var retry = e.target.closest('[data-retry]');
      if (sub) {
        var i = parseInt(sub.getAttribute('data-submit'), 10);
        var p = data.parts[i], L = lec();
        var answers = L.answers['p' + i] || {};
        var missing = p.quiz.some(function (_, qi) { return answers[qi] === undefined; });
        if (missing) {
          var hint = sub.parentElement.querySelector('.q-hint');
          hint.textContent = '还有题未作答——全部选完才能提交。';
          hint.style.color = 'var(--brass-2)';
          return;
        }
        var score = p.quiz.reduce(function (s, q, qi) { return s + (answers[qi] === q.a ? 1 : 0); }, 0);
        L.done[i] = true;
        L.open = L.open || [];
        L.open[i] = true;
        L.scores[i] = score;
        save();
        render();
        var next = document.getElementById('part-' + (i + 1)) || document.getElementById('quiz-' + i);
        if (next) next.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      if (retry) {
        var j = parseInt(retry.getAttribute('data-retry'), 10);
        var L2 = lec();
        L2.done[j] = false;
        L2.scores[j] = 0;
        delete L2.answers['p' + j];
        save();
        render();
        document.getElementById('quiz-' + j).scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  window.addEventListener('mathjax-ready', function () { typeset(); });
})();
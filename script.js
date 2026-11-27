/* Lagos, Between Two Waters — page turning, image swap, comparison slider */
(function () {
  'use strict';

  var book  = document.getElementById('book');
  var pages = Array.prototype.slice.call(book.querySelectorAll('.page'));
  var prevBtn = document.getElementById('turnPrev');
  var nextBtn = document.getElementById('turnNext');
  var spread = window.matchMedia('(min-width: 1024px)');

  var views = [];   // each view is an array of page indices
  var view  = 0;

  /* --- views: one page per screen on mobile, cover + pairs on desktop ---- */

  function buildViews(keepPage) {
    views = [];
    if (spread.matches) {
      views.push([0]);
      for (var i = 1; i < pages.length; i += 2) {
        views.push(i + 1 < pages.length ? [i, i + 1] : [i]);
      }
    } else {
      for (var j = 0; j < pages.length; j++) views.push([j]);
    }
    view = 0;
    if (typeof keepPage === 'number') {
      for (var k = 0; k < views.length; k++) {
        if (views[k].indexOf(keepPage) > -1) { view = k; break; }
      }
    }
  }

  function isBleed(i) {
    return pages[i].classList.contains('page--bleed');
  }

  function render() {
    var current = views[view];
    document.querySelectorAll('details[open]').forEach(function (d) { d.open = false; });
    pages.forEach(function (page, i) {
      var on = current.indexOf(i) > -1;
      page.classList.toggle('is-active', on);
      page.setAttribute('aria-hidden', on ? 'false' : 'true');
    });
    prevBtn.disabled = view === 0;
    nextBtn.disabled = view === views.length - 1;

    // each arrow takes its colour from the page it is standing on
    prevBtn.classList.toggle('turn--on-bleed', isBleed(current[0]));
    nextBtn.classList.toggle('turn--on-bleed', isBleed(current[current.length - 1]));
    var id = pages[current[0]].id;
    if (window.history.replaceState) {
      window.history.replaceState(null, '', '#' + id);
    }
  }

  function go(delta) {
    var next = Math.min(Math.max(view + delta, 0), views.length - 1);
    if (next === view) return;
    view = next;
    render();
  }

  /* --- keyboard ---------------------------------------------------------- */

  document.addEventListener('keydown', function (e) {
    if (e.target && e.target.closest && e.target.closest('.compare__range, summary')) return;
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': case ' ': go(1);  e.preventDefault(); break;
      case 'ArrowLeft':  case 'PageUp':            go(-1); e.preventDefault(); break;
      case 'Home': view = 0; render(); break;
      case 'End':  view = views.length - 1; render(); break;
    }
  });

  /* --- click: buttons and page edges ------------------------------------ */

  prevBtn.addEventListener('click', function () { go(-1); });
  nextBtn.addEventListener('click', function () { go(1); });

  document.querySelector('.edge--prev').addEventListener('click', function () { go(-1); });
  document.querySelector('.edge--next').addEventListener('click', function () { go(1); });

  /* --- swipe ------------------------------------------------------------- */

  var x0 = null, y0 = null;

  book.addEventListener('touchstart', function (e) {
    if (e.target.classList.contains('compare__range')) { x0 = null; return; }
    x0 = e.touches[0].clientX;
    y0 = e.touches[0].clientY;
  }, { passive: true });

  book.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0;
    var dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    x0 = null;
  }, { passive: true });

  /* --- comparison slider ------------------------------------------------- */

  var range = document.querySelector('.compare__range');
  if (range) {
    var compare = range.closest('.compare');
    range.addEventListener('input', function () {
      compare.style.setProperty('--split', range.value + '%');
    });
  }

  /* --- image swap: drop a file into ./images/ and it replaces the block --- */

  pages.forEach(function (page) {
    page.querySelectorAll('img[data-src]').forEach(function (img) {
      img.addEventListener('load', function () {
        var fig = img.closest('.figure');
        if (fig) fig.classList.add('has-image');
      });
      img.addEventListener('error', function () { img.removeAttribute('src'); });
      img.src = img.getAttribute('data-src');
    });
  });

  /* --- boot -------------------------------------------------------------- */

  var start = 0;
  var hash = window.location.hash.replace('#', '');
  if (hash) {
    pages.forEach(function (p, i) { if (p.id === hash) start = i; });
  }

  buildViews(start);
  render();

  window.addEventListener('hashchange', function () {
    var id = window.location.hash.replace('#', '');
    pages.forEach(function (p, i) {
      if (p.id !== id) return;
      for (var k = 0; k < views.length; k++) {
        if (views[k].indexOf(i) > -1 && k !== view) { view = k; render(); return; }
      }
    });
  });

  var onBreakpoint = function () {
    buildViews(views[view][0]);
    render();
  };
  if (spread.addEventListener) spread.addEventListener('change', onBreakpoint);
  else spread.addListener(onBreakpoint);
})();

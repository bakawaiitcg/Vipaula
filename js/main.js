/* ==========================================================================
   Vipaula Estética — comportamento do site
   1) Funcionalidades (funcionam mesmo sem animação)
   2) Movimento (GSAP + ScrollTrigger + Lenis), só quando disponível e permitido
   ========================================================================== */
(function () {
  'use strict';

  var D = document, root = D.documentElement;
  var $ = function (s, c) { return (c || D).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || D).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  var hasG = !!(window.gsap && window.ScrollTrigger);
  var lenis = null;
  var easeOutExpo = function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); };

  var PLAY_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';

  /* ------------------------------------------------------------------
     1. FUNCIONALIDADES
     ------------------------------------------------------------------ */

  /* --- navegação por âncoras (usa Lenis quando existe) --- */
  function go(target) {
    var el = typeof target === 'string' ? $(target) : target;
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: 0, duration: 1.6, easing: easeOutExpo });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }

  /* --- cabeçalho: fica sólido ao rolar e esconde ao descer --- */
  var hd = $('#hd'), lastY = 0;
  function onScroll() {
    var y = window.pageYOffset || 0;
    hd.classList.toggle('solid', y > 40);
    if (!root.classList.contains('menu-open')) {
      if (y > lastY + 4 && y > 280) hd.classList.add('hide');
      else if (y < lastY - 4 || y < 280) hd.classList.remove('hide');
    }
    lastY = y;
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* --- menu em tela cheia (celular e tablet) --- */
  var menu = $('#menu'), burger = $('#burger'), menuOpen = false;
  function openMenu() {
    if (menuOpen) return;
    menuOpen = true;
    root.classList.add('menu-open');
    hd.classList.remove('hide');
    burger.setAttribute('aria-expanded', 'true');
    burger.setAttribute('aria-label', 'Fechar menu');
    menu.setAttribute('aria-hidden', 'false');
    menu.classList.add('on');
    if (lenis) lenis.stop();
    if (hasG && !reduce) {
      gsap.killTweensOf(menu);
      gsap.fromTo(menu, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'expo.inOut' });
      gsap.fromTo($$('.menu ol a, .menu .btn, .menu .mf a'), { y: 46, opacity: 0 },
        { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.06, delay: 0.35 });
    }
  }
  function closeMenu(cb) {
    if (!menuOpen) { if (cb) cb(); return; }
    menuOpen = false;
    root.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Abrir menu');
    menu.setAttribute('aria-hidden', 'true');
    var end = function () {
      menu.classList.remove('on');
      menu.style.clipPath = '';
      if (lenis) lenis.start();
      if (cb) cb();
    };
    if (hasG && !reduce) {
      gsap.killTweensOf(menu);
      gsap.to(menu, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.8, ease: 'expo.inOut', onComplete: end });
    } else end();
  }
  burger.addEventListener('click', function () { menuOpen ? closeMenu() : openMenu(); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && menuOpen) closeMenu(); });
  addEventListener('resize', function () { if (menuOpen && innerWidth > 1060) closeMenu(); });

  /* --- cliques em âncoras (#...) --- */
  D.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var h = a.getAttribute('href');
    if (!h || h.length < 2) return;
    var t = $(h);
    if (!t) return;
    e.preventDefault();
    var fl = a.getAttribute('data-filter-link');
    if (fl) setFilter(fl, false);
    var run = function () { go(t); try { history.replaceState(null, '', h); } catch (_) {} };
    if (menuOpen) closeMenu(run); else run();
  });

  /* --- item ativo no menu conforme a seção na tela --- */
  if ('IntersectionObserver' in window) {
    var links = $$('.nav a:not(.btn)');
    var map = {};
    links.forEach(function (a) { map[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && map[en.target.id]) {
          links.forEach(function (l) { l.classList.remove('on'); });
          map[en.target.id].classList.add('on');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(function (id) { var s = D.getElementById(id); if (s) io.observe(s); });
  }

  /* --- filtros do catálogo --- */
  var cards = $$('.card'), fbtn = $$('.filters button');
  var refreshT = 0;
  function refreshST() {
    if (!window.ScrollTrigger) return;
    cancelAnimationFrame(refreshT);
    refreshT = requestAnimationFrame(function () { ScrollTrigger.refresh(); });
  }
  function setFilter(f, animate) {
    fbtn.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-f') === f)); });
    var show = [];
    cards.forEach(function (c) {
      var on = f === 'all' || c.getAttribute('data-cat') === f;
      c.hidden = !on;
      if (on) show.push(c);
    });
    if (hasG && !reduce && animate !== false) {
      gsap.fromTo(show, { y: 34, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.05, overwrite: true, clearProps: 'transform,opacity' });
    } else if (hasG) {
      gsap.set(show, { clearProps: 'transform,opacity' });
    }
    refreshST();
  }
  fbtn.forEach(function (b) { b.addEventListener('click', function () { setFilter(b.getAttribute('data-f')); }); });

  /* --- lightbox do ambiente --- */
  (function () {
    var imgs = $$('.mas figure img'), lb = $('#lb');
    if (!lb || !imgs.length) return;
    var im = $('img', lb), ct = $('.ct', lb), i = 0, lastFocus = null;
    function show(n) {
      i = (n + imgs.length) % imgs.length;
      im.src = imgs[i].src; im.alt = imgs[i].alt;
      ct.textContent = (i + 1) + ' / ' + imgs.length;
    }
    function open(n) {
      lastFocus = D.activeElement;
      show(n);
      lb.classList.add('on'); lb.setAttribute('aria-hidden', 'false');
      if (lenis) lenis.stop(); else root.style.overflow = 'hidden';
      $('.x', lb).focus({ preventScroll: true });
    }
    function close() {
      lb.classList.remove('on'); lb.setAttribute('aria-hidden', 'true');
      if (lenis) lenis.start(); else root.style.overflow = '';
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }
    imgs.forEach(function (img, n) {
      var fig = img.parentNode;
      fig.setAttribute('tabindex', '0'); fig.setAttribute('role', 'button');
      fig.setAttribute('aria-label', 'Ampliar foto: ' + img.alt);
      fig.addEventListener('click', function () { open(n); });
      fig.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(n); } });
    });
    $('.x', lb).onclick = close;
    $('.p', lb).onclick = function (e) { e.stopPropagation(); show(i - 1); };
    $('.n', lb).onclick = function (e) { e.stopPropagation(); show(i + 1); };
    lb.onclick = function (e) { if (e.target === lb) close(); };
    D.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('on')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') show(i - 1);
      if (e.key === 'ArrowRight') show(i + 1);
    });
    lb.setAttribute('data-lenis-prevent', '');
  })();

  /* --- formulário de orçamento -> WhatsApp --- */
  $$('.orc').forEach(function (f) {
    f.onsubmit = function (e) {
      e.preventDefault();
      var d = new FormData(f);
      var t = 'Olá, Vipaula! Meu nome é ' + d.get('nome') + ' e gostaria de um orçamento.\nTratamento: ' + d.get('trat');
      if (d.get('msg')) t += '\nMensagem: ' + d.get('msg');
      location.href = 'https://wa.me/556292433061?text=' + encodeURIComponent(t);
    };
  });

  /* --- vídeos: botão de play próprio; só um toca por vez --- */
  var vids = $$('[data-vf] video');
  $$('[data-vf]').forEach(function (f) {
    var v = $('video', f);
    v.controls = false;
    var b = D.createElement('button');
    b.type = 'button'; b.className = 'vplay';
    b.setAttribute('aria-label', 'Reproduzir: ' + (v.getAttribute('aria-label') || 'vídeo'));
    b.setAttribute('data-cursor', 'Play');
    b.innerHTML = '<span>' + PLAY_SVG + '</span>';
    f.appendChild(b);
    b.addEventListener('click', function () { v.controls = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); });
    v.addEventListener('play', function () {
      f.classList.add('playing'); v.controls = true;
      vids.forEach(function (o) { if (o !== v) o.pause(); });
    });
    v.addEventListener('ended', function () { f.classList.remove('playing'); v.controls = false; v.load(); });
  });

  /* --- cursor personalizado (só mouse) --- */
  if (fine && !reduce) {
    root.classList.add('has-cur');
    var cur = $('.cur'), lbl = $('.lbl', cur);
    var mx = innerWidth / 2, my = innerHeight / 2, cx = mx, cy = my;
    cur.classList.add('out');
    addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; cur.classList.remove('out'); }, { passive: true });
    D.addEventListener('mouseleave', function () { cur.classList.add('out'); });
    (function loop() {
      cx += (mx - cx) * 0.2; cy += (my - cy) * 0.2;
      cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)';
      requestAnimationFrame(loop);
    })();
    D.addEventListener('mouseover', function (e) {
      var t = e.target.closest && e.target.closest('[data-cursor]');
      if (t) { lbl.textContent = t.getAttribute('data-cursor'); cur.classList.add('big'); cur.classList.remove('sm'); }
      else if (e.target.closest && e.target.closest('a,button,input,select,textarea,label')) { cur.classList.add('sm'); cur.classList.remove('big'); }
      else cur.classList.remove('big', 'sm');
    });
  }

  /* --- rodapé revelado por baixo da página (desktop) --- */
  function footerReveal() {
    var ft = $('#ft');
    if (!ft || reduce) return;
    root.classList.remove('ft-fixed');
    var h = ft.offsetHeight;
    var ok = innerWidth >= 900 && h <= innerHeight * 0.92;
    root.style.setProperty('--fth', h + 'px');
    root.classList.toggle('ft-fixed', ok);
  }

  /* ------------------------------------------------------------------
     2. MOVIMENTO
     ------------------------------------------------------------------ */

  /* divide um título em palavras mascaradas (mantém <em>) */
  function split(el) {
    if (el.__words) return el.__words;
    var words = [];
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    (function walk(node) {
      [].slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = D.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(D.createTextNode(' ')); return; }
            var w = D.createElement('span'), wi = D.createElement('span');
            w.className = 'w'; w.setAttribute('aria-hidden', 'true');
            wi.className = 'wi'; wi.textContent = p;
            w.appendChild(wi); frag.appendChild(w); words.push(wi);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    })(el);
    el.__words = words;
    return words;
  }

  function ready() { root.classList.add('vp-ready'); }

  function motion() {
    gsap.registerPlugin(ScrollTrigger);
    gsap.config({ nullTargetWarn: false });
    root.classList.add('vp-gsap');

    /* rolagem suave */
    if (window.Lenis) {
      lenis = new Lenis({ duration: 1.15, easing: easeOutExpo, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
      gsap.ticker.lagSmoothing(0);
    }

    /* ---------- abertura + hero ---------- */
    var h1 = $('[data-hero]'), words = split(h1);
    var eyebrow = $('[data-h=eyebrow]'), lead = $('[data-h=lead]'), acts = $('[data-h=acts]');
    var media = $('[data-h=media]'), cue = $('[data-h=cue]');
    var petalIn = $('[data-petal]'), petalImg = $('img', petalIn), sm = $('.hm .sm');
    var line = $('.petal-line path');
    var lineLen = line.getTotalLength();

    gsap.set(words, { yPercent: 118 });
    gsap.set([eyebrow, lead, acts], { opacity: 0, y: 26 });
    gsap.set(h1, { opacity: 1 });
    gsap.set(media, { opacity: 1 });
    gsap.set(petalIn, { clipPath: 'inset(100% 0% 0% 0%)' });
    gsap.set(petalImg, { scale: 1.32 });
    gsap.set(sm, { scale: 0.3, opacity: 0 });
    gsap.set(line, { strokeDasharray: lineLen, strokeDashoffset: lineLen });
    gsap.set(cue, { opacity: 0 });
    gsap.set(hd, { opacity: 0, y: -24 });
    $$('.float a').forEach(function (a) { gsap.set(a, { scale: 0 }); });
    ready();

    function heroIn() {
      var tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.to(hd, { opacity: 1, y: 0, duration: 1.1, clearProps: 'transform,opacity' }, 0)
        .to(eyebrow, { opacity: 1, y: 0, duration: 1 }, 0.05)
        .to(words, { yPercent: 0, duration: 1.5, stagger: 0.09 }, 0.1)
        .to(lead, { opacity: 1, y: 0, duration: 1.1 }, 0.6)
        .to(acts, { opacity: 1, y: 0, duration: 1.1 }, 0.75)
        .to(petalIn, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.9, ease: 'expo.inOut' }, 0.1)
        .to(petalImg, { scale: 1, duration: 2.4 }, 0.1)
        .to(line, { strokeDashoffset: 0, duration: 2.2, ease: 'power2.inOut' }, 0.7)
        .to(sm, { scale: 1, opacity: 1, duration: 1.3, ease: 'back.out(1.7)' }, 1.15)
        .to(cue, { opacity: 1, duration: 1 }, 1.5)
        .to($$('.float a'), { scale: 1, duration: 0.9, ease: 'back.out(2)', stagger: 0.1, clearProps: 'transform' }, 1.6);
      return tl;
    }

    var hasPre = root.classList.contains('pre-on');
    if (hasPre) {
      var pre = $('.pre'), lt = $('.pre .lt'), txt = $('.pre span'), inner = $('.pre-in');
      gsap.set(lt, { clipPath: 'inset(100% 0% 0% 0%)' });
      gsap.set(txt, { opacity: 0, y: 12 });
      var prevOverflow = root.style.overflow;
      root.style.overflow = 'hidden';
      if (lenis) lenis.stop();
      var unlock = function () { root.style.overflow = prevOverflow; if (lenis) lenis.start(); };
      var itl = gsap.timeline({ delay: 0.15 });
      itl.to(lt, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'power3.out' })
         .to(txt, { opacity: 1, y: 0, duration: 0.7, ease: 'expo.out' }, 0.45)
         .to(inner, { opacity: 0, y: -14, duration: 0.5, ease: 'power2.in' }, '+=0.35')
         .to(pre, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.1, ease: 'expo.inOut' }, '<0.1')
         .add(function () { heroIn(); }, '<0.45')
         .add(function () {
           pre.style.display = 'none'; root.classList.remove('pre-on'); unlock();
           try { sessionStorage.setItem('vp-intro', '1'); } catch (_) {}
         });
      setTimeout(unlock, 7000);
    } else {
      gsap.delayedCall(0.1, heroIn);
    }

    /* parallax suave do hero ao rolar */
    gsap.to(media, { yPercent: -7, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to(sm, { yPercent: -45, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to($('.hero-tx'), { yPercent: -9, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

    /* ---------- marquee ---------- */
    var track = $('[data-marq]');
    if (track) {
      var tw = gsap.to(track, { xPercent: -50, ease: 'none', duration: 60, repeat: -1 });
      ScrollTrigger.create({
        start: 0, end: 'max',
        onUpdate: function (self) {
          var dir = self.direction;
          var boost = Math.min(7, Math.abs(self.getVelocity()) / 380);
          gsap.to(tw, { timeScale: dir * (1 + boost), duration: 0.25, overwrite: true,
            onComplete: function () { gsap.to(tw, { timeScale: dir, duration: 1.6, ease: 'power2.out' }); } });
        }
      });
    }

    /* ---------- títulos: palavras sobem de uma máscara ---------- */
    $$('[data-split]').forEach(function (el) {
      if (el.hasAttribute('data-hero')) return;
      var w = split(el);
      gsap.set(w, { yPercent: 118 });
      ScrollTrigger.create({
        trigger: el, start: 'top 90%', once: true,
        onEnter: function () { gsap.to(w, { yPercent: 0, duration: 1.25, ease: 'expo.out', stagger: 0.05 }); }
      });
    });

    /* ---------- frase da missão acende conforme rola ---------- */
    $$('[data-scrub]').forEach(function (el) {
      var w = split(el);
      gsap.set(w, { opacity: 0.14 });
      gsap.to(w, { opacity: 1, ease: 'none', stagger: 0.08,
        scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 50%', scrub: 0.5 } });
    });

    /* ---------- fotos: cortina sobe + leve zoom ---------- */
    $$('[data-reveal-pic]').forEach(function (el) {
      var isPh = el.classList.contains('ph');
      var box = isPh ? $('.pic', el) : el;
      var img = $('img', box);
      var tl = gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
      gsap.set(box, { clipPath: 'inset(100% 0% 0% 0%)' });
      if (!img.hasAttribute('data-parallax')) gsap.set(img, { scale: 1.25 });
      tl.to(box, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut', clearProps: 'clipPath' }, 0);
      if (!img.hasAttribute('data-parallax')) tl.to(img, { scale: 1, duration: 2, ease: 'expo.out' }, 0);
      if (isPh) {
        gsap.set($('.fr', el), { opacity: 0, scale: 0.92 });
        gsap.set($('.badge', el), { opacity: 0, y: 30 });
        tl.to($('.fr', el), { opacity: 1, scale: 1, duration: 1.6, ease: 'expo.out' }, 0.3)
          .to($('.badge', el), { opacity: 1, y: 0, duration: 1.2, ease: 'expo.out' }, 0.9);
      }
    });

    /* ---------- parallax interno das imagens ---------- */
    $$('[data-parallax]').forEach(function (img) {
      gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: 'none',
        scrollTrigger: { trigger: img.parentNode, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    /* ---------- contador "8 anos" ---------- */
    $$('[data-count]').forEach(function (el) {
      var end = parseInt(el.getAttribute('data-count'), 10), o = { v: 0 };
      el.textContent = '0';
      ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true,
        onEnter: function () { gsap.to(o, { v: end, duration: 1.3, ease: 'power2.out', delay: 0.5,
          onUpdate: function () { el.textContent = Math.round(o.v); },
          onComplete: function () { el.textContent = end; } }); } });
    });

    /* ---------- queixas: ícones se desenham ---------- */
    $$('[data-queixas] li').forEach(function (li) {
      var shapes = $$('svg path, svg circle', li);
      shapes.forEach(function (s) {
        var L = Math.ceil(s.getTotalLength() || 0) + 1;
        gsap.set(s, { strokeDasharray: L, strokeDashoffset: L });
      });
      gsap.set(li, { opacity: 0, y: 36 });
      ScrollTrigger.create({
        trigger: li, start: 'top 90%', once: true,
        onEnter: function () {
          gsap.to(li, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out' });
          gsap.to(shapes, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut', delay: 0.15,
            clearProps: 'strokeDasharray,strokeDashoffset' });
        }
      });
    });

    /* ---------- catálogo: cartões entram em sequência ---------- */
    gsap.set(cards, { opacity: 0, y: 50 });
    ScrollTrigger.batch(cards, {
      start: 'top 92%', once: true,
      onEnter: function (batch) {
        gsap.to(batch, { opacity: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.09, overwrite: true, clearProps: 'transform,opacity' });
      }
    });

    /* ---------- tabela de preços ---------- */
    var rows = $$('tbody tr');
    gsap.set(rows, { opacity: 0, y: 24 });
    ScrollTrigger.batch(rows, {
      start: 'top 94%', once: true,
      onEnter: function (batch) { gsap.to(batch, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.05, clearProps: 'transform,opacity' }); }
    });

    /* ---------- profundidade em telas grandes ---------- */
    var mm = gsap.matchMedia();
    mm.add('(min-width: 901px)', function () {
      // colunas do ambiente andam em velocidades diferentes
      var speeds = [70, -50, 40, -70];
      $$('.mas .col').forEach(function (col, i) {
        gsap.fromTo(col, { y: speeds[i] }, { y: -speeds[i], ease: 'none',
          scrollTrigger: { trigger: '.mas', start: 'top bottom', end: 'bottom top', scrub: true } });
      });
      // os três vídeos também
      var vs = [[60, -25], [10, -60], [90, -10]];
      $$('.vrow .vcard').forEach(function (c, i) {
        gsap.fromTo(c, { y: vs[i][0] }, { y: vs[i][1], ease: 'none',
          scrollTrigger: { trigger: '.vrow', start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    });

    /* figuras do ambiente e quadros de vídeo: cortina ao entrar */
    $$('.mas figure, .vcard .vf, .dv .vf').forEach(function (f) {
      var img = $('img, video', f);
      gsap.set(f, { clipPath: 'inset(100% 0% 0% 0%)' });
      ScrollTrigger.create({
        trigger: f, start: 'top 94%', once: true,
        onEnter: function () { gsap.to(f, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut', clearProps: 'clipPath' }); }
      });
      if (img && img.tagName === 'IMG') {
        gsap.set(img, { scale: 1.2 });
        ScrollTrigger.create({ trigger: f, start: 'top 94%', once: true,
          onEnter: function () { gsap.to(img, { scale: 1, duration: 2, ease: 'expo.out', clearProps: 'transform' }); } });
      }
    });

    /* ---------- botões magnéticos (só mouse) ---------- */
    if (fine) {
      $$('.btn').forEach(function (b) {
        var xTo = gsap.quickTo(b, 'x', { duration: 0.6, ease: 'power3.out' });
        var yTo = gsap.quickTo(b, 'y', { duration: 0.6, ease: 'power3.out' });
        b.addEventListener('mousemove', function (e) {
          var r = b.getBoundingClientRect();
          xTo((e.clientX - (r.left + r.width / 2)) * 0.22);
          yTo((e.clientY - (r.top + r.height / 2)) * 0.32);
        });
        b.addEventListener('mouseleave', function () { xTo(0); yTo(0); });
      });
    }

    /* ---------- recalcular posições quando tudo carregar ---------- */
    var rf = function () { footerReveal(); ScrollTrigger.refresh(); };
    addEventListener('load', rf);
    if (D.fonts && D.fonts.ready) D.fonts.ready.then(rf);
    addEventListener('resize', footerReveal);
  }

  /* ---------- partida ---------- */
  function boot() {
    footerReveal();
    if (hasG && !reduce) {
      try { motion(); } catch (err) { if (window.console) console.error(err); ready(); }
    } else {
      ready();
    }
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', boot); else boot();
})();

/* Touch overlay for the phone clips: a white finger dot that presses and ripples at each tap, and slides along each scroll.
   Cues are in seconds on the clip's own timeline; x/y are percent of the phone screen. Taps are placed a little BEFORE the
   visible change (the app responds after the finger lands). Nothing is shown under prefers-reduced-motion. */
(function () {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var CUES = {
        '01-ask-plan': [
            { t: 1.9, kind: 'scroll', x: 50, y: 64, x2: 50, y2: 43, d: 1.0 },
            { t: 4.4, kind: 'scroll', x: 50, y: 43, x2: 50, y2: 64, d: 1.0 },
            { t: 7.5, kind: 'tap', x: 79, y: 62 }
        ],
        '02-day': [
            { t: 1.9, kind: 'scroll', x: 50, y: 71, x2: 50, y2: 43, d: 0.8 },
            { t: 3.9, kind: 'tap', x: 50, y: 84 }
        ],
        '04-bedtime': [
            { t: 4.15, kind: 'tap', x: 61, y: 71 }
        ],
        '05-family': [
            { t: 1.9, kind: 'scroll', x: 50, y: 71, x2: 50, y2: 46, d: 1.2 },
            { t: 4.5, kind: 'scroll', x: 50, y: 46, x2: 50, y2: 71, d: 1.2 },
            { t: 6.9, kind: 'tap', x: 42, y: 36 }
        ]
    };
    var css = '.touch-layer{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:5}' +
        '.touch-dot,.touch-ring{position:absolute;left:0;top:0;width:14%;aspect-ratio:1;border-radius:50%;opacity:0;will-change:transform,opacity}' +
        '.touch-dot{background:rgba(255,255,255,.95);box-shadow:0 2px 10px rgba(0,0,0,.35),0 0 0 1px rgba(0,0,0,.08)}' +
        '.touch-ring{border:2px solid rgba(255,255,255,.9);box-shadow:0 0 8px rgba(0,0,0,.25)}';
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    function layerFor(phone) {
        if (phone._touch) return phone._touch;
        var l = document.createElement('div'); l.className = 'touch-layer'; l.setAttribute('aria-hidden', 'true');
        var dot = document.createElement('div'); dot.className = 'touch-dot';
        var ring = document.createElement('div'); ring.className = 'touch-ring';
        l.appendChild(ring); l.appendChild(dot); phone.appendChild(l);
        return (phone._touch = { el: l, dot: dot, ring: ring });
    }
    function pos(L, x, y) {                       // translate (px) that centres the dot on x%,y% of the layer
        var r = L.el.getBoundingClientRect(), s = L.dot.getBoundingClientRect().width || r.width * 0.14;
        return [x / 100 * r.width - s / 2, y / 100 * r.height - s / 2];
    }
    function tap(L, c) {
        var p = pos(L, c.x, c.y), t = 'translate(' + p[0] + 'px,' + p[1] + 'px)';
        L.dot.animate([
            { transform: t + ' scale(1.25)', opacity: 0 },
            { transform: t + ' scale(0.8)', opacity: 1, offset: 0.3 },
            { transform: t + ' scale(1)', opacity: 0.9, offset: 0.65 },
            { transform: t + ' scale(1)', opacity: 0 }
        ], { duration: 450, easing: 'ease-out' });
        L.ring.animate([
            { transform: t + ' scale(0.6)', opacity: 0.0 },
            { transform: t + ' scale(0.8)', opacity: 0.7, offset: 0.25 },
            { transform: t + ' scale(2.2)', opacity: 0 }
        ], { duration: 450, delay: 120, easing: 'ease-out', fill: 'none' });
    }
    function scroll(L, c) {
        var a = pos(L, c.x, c.y), b = pos(L, c.x2, c.y2), ms = (c.d || 0.9) * 1000;
        L.dot.animate([
            { transform: 'translate(' + a[0] + 'px,' + a[1] + 'px) scale(0.85)', opacity: 0 },
            { transform: 'translate(' + a[0] + 'px,' + a[1] + 'px) scale(0.85)', opacity: 0.9, offset: 0.08 },
            { transform: 'translate(' + b[0] + 'px,' + b[1] + 'px) scale(0.85)', opacity: 0.9, offset: 0.92 },
            { transform: 'translate(' + b[0] + 'px,' + b[1] + 'px) scale(0.85)', opacity: 0 }
        ], { duration: ms, easing: 'cubic-bezier(.3,.1,.3,1)' });
    }

    document.querySelectorAll('video.clip[data-clip]').forEach(function (v) {
        var name = v.getAttribute('data-clip').split('/').pop(), cues = CUES[name], phone = v.parentNode;
        if (!cues || !phone) return;
        var raf = 0, last = 0;
        function frame() {
            var now = v.currentTime;
            if (now < last - 0.3) last = 0;                                   // looped or restarted: re-arm every cue
            var L = layerFor(phone);
            cues.forEach(function (c) { if (c.t > last && c.t <= now) (c.kind === 'scroll' ? scroll : tap)(L, c); });
            last = now;
            raf = v.paused || v.ended ? 0 : requestAnimationFrame(frame);
        }
        v.addEventListener('playing', function () { if (!raf) { last = v.currentTime; raf = requestAnimationFrame(frame); } });
        v.addEventListener('pause', function () { cancelAnimationFrame(raf); raf = 0; });
        v.addEventListener('seeked', function () { last = v.currentTime; });
    });
})();

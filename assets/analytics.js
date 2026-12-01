/* Quimby website analytics (Mixpanel). Loaded on every page.
   Privacy posture: localStorage only (no cookies), IP geolocation off, no autocapture, no text capture,
   Do Not Track respected (Mixpanel default). Events carry only: site, page path, hero variant, section / cta / clip names. */
(function (f, b) { if (!b.__SV) { var e, g, i, h; window.mixpanel = b; b._i = []; b.init = function (e, f, c) { function g(a, d) { var b = d.split("."); 2 == b.length && (a = a[b[0]], d = b[1]); a[d] = function () { a.push([d].concat(Array.prototype.slice.call(arguments, 0))) } } var a = b; "undefined" !== typeof c ? a = b[c] = [] : c = "mixpanel"; a.people = a.people || []; a.toString = function (a) { var d = "mixpanel"; "mixpanel" !== c && (d += "." + c); a || (d += " (stub)"); return d }; a.people.toString = function () { return a.toString(1) + ".people (stub)" }; i = "disable time_event track track_pageview track_links track_forms track_with_groups add_group set_group remove_group register register_once alias unregister identify name_tag set_config reset opt_in_tracking opt_out_tracking has_opted_in_tracking has_opted_out_tracking clear_opt_in_out_tracking start_batch_senders start_session_recording stop_session_recording people.set people.set_once people.unset people.increment people.append people.union people.track_charge people.clear_charges people.delete_user people.remove".split(" "); for (h = 0; h < i.length; h++)g(a, i[h]); var j = "set set_once union unset remove delete".split(" "); a.get_group = function () { function b(c) { d[c] = function () { call2_args = arguments; call2 = [c].concat(Array.prototype.slice.call(call2_args, 0)); a.push([e, call2]) } } for (var d = {}, e = ["get_group"].concat(Array.prototype.slice.call(arguments, 0)), c = 0; c < j.length; c++)b(j[c]); return d }; b._i.push([e, f, c]) }; b.__SV = 1.2; e = f.createElement("script"); e.type = "text/javascript"; e.async = !0; e.src = "undefined" !== typeof MIXPANEL_CUSTOM_LIB_URL ? MIXPANEL_CUSTOM_LIB_URL : "file:" === f.location.protocol && "//cdn.mxpnl.com/libs/mixpanel-2-latest.min.js".match(/^\/\//) ? "https://cdn.mxpnl.com/libs/mixpanel-2-latest.min.js" : "//cdn.mxpnl.com/libs/mixpanel-2-latest.min.js"; g = f.getElementsByTagName("script")[0]; g.parentNode.insertBefore(e, g) } })(document, window.mixpanel || []);

(function () {
    var TOKEN = 'e7285448b7b4f908727c148d7dd67c4c';          // public client token (same project as the app), US servers
    var FLAG = 'web_hero_variant';                             // Mixpanel feature flag / experiment: variants "A" and "B"
    var CACHE = 'quimby_hero_variant';                         // cache only: a returning visitor sees the same variant instantly
    var isHome = typeof window.__setHero === 'function';       // the hero variant exists on index.html only
    var override = !!window.__heroOverride;                    // ?hero=A|B, for review only: no flag request, no exposure
    var variant = window.__heroVariant || 'none';
    if (!isHome) { try { var sv = localStorage.getItem(CACHE); if (sv === 'A' || sv === 'B') variant = sv; } catch (e) {} }
    var decided = !!window.__heroDecided || !isHome;           // true when cache/override already chose, or no hero on this page
    var viewed = false;

    function track(name, p) { try { mixpanel.track(name, p || {}); } catch (e) {} }
    function sendView() {
        if (viewed) return; viewed = true;
        track('web.page_viewed', { device: window.innerWidth < 900 ? 'mobile' : 'desktop' });
    }
    function show(v, store) {                                  // v is "A" or "B"
        variant = v; window.__heroDecided = true; decided = true;
        if (isHome) window.__setHero(v, false);
        if (store && !override) { try { localStorage.setItem(CACHE, v); } catch (e) {} }
        try { mixpanel.register({ hero_variant: v }); } catch (e) {}
        sendView();
    }

    var props = { site: 'marketing', page: location.pathname || '/', hero_variant: variant };
    if (override) props.review_override = true;

    /* Fallback: if the flag is slow or unavailable, show B after 300 ms. */
    var timer = (!decided) ? setTimeout(function () { if (!decided) show('B', false); }, 300) : null;

    /* Options used: persistence, ip, autocapture, track_pageview, ignore_dnt, api_host, flags (needs mixpanel-browser >= 2.71.0).
       `flags: true` enables Mixpanel feature flags; the default lookup policy is network-only (no SDK persistence). */
    mixpanel.init(TOKEN, {
        api_host: 'https://api.mixpanel.com',
        persistence: 'localStorage',
        ip: false,
        autocapture: false,
        track_pageview: false,
        ignore_dnt: false,
        flags: isHome && !override,
        loaded: function (mp) {
            if (!isHome || override) return;
            /* Single-flag getters send the $experiment_started exposure event automatically on first evaluation. */
            try {
                mp.flags.get_variant_value(FLAG, 'B').then(function (val) {
                    val = (val === 'A' || val === 'B') ? val : 'B';
                    if (timer) clearTimeout(timer);
                    show(val, true);                           // a late answer also swaps the headline, so what is shown matches the exposure
                }, function () { if (!decided) show('B', false); });
            } catch (e) { if (!decided) show('B', false); }
        }
    });

    mixpanel.register(props);
    if (decided) sendView();

    /* CTA clicks: any element with data-cta="<name>" */
    document.addEventListener('click', function (ev) {
        var el = ev.target && ev.target.closest ? ev.target.closest('[data-cta]') : null;
        if (el) track('web.cta_clicked', { cta: el.getAttribute('data-cta') });
    }, true);

    /* Sections: once per section per visit */
    if ('IntersectionObserver' in window) {
        var seen = {};
        var io = new IntersectionObserver(function (es) {
            es.forEach(function (e) {
                if (e.isIntersecting && !seen[e.target.id]) { seen[e.target.id] = 1; track('web.section_viewed', { section: e.target.id }); io.unobserve(e.target); }
            });
        }, { threshold: 0.4 });
        document.querySelectorAll('section[id]').forEach(function (s) { io.observe(s); });
    }

    /* Clips: once per clip per visit, when it actually starts playing */
    var played = {};
    document.querySelectorAll('video[data-clip]').forEach(function (v) {
        v.addEventListener('playing', function () {
            var name = (v.getAttribute('data-clip') || '').split('/').pop();
            if (name && !played[name]) { played[name] = 1; track('web.clip_played', { clip: name }); }
        });
    });
})();

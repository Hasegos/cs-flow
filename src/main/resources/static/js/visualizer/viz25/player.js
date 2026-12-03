/**
 * 2.5D 시각화 공통 — 단계 이동과 재생.
 *
 * 단계 전환 애니메이션, 해설 패널 갱신, 키보드와 단추 입력.
 * camera.js 다음에 읽는다.
 */
(function () {
    'use strict';

    var parts = window.CsFlow.viz25Parts;

    /**
     * 단계 이동과 재생을 맡는 플레이어를 만든다. 단추 · 키보드 입력도 여기서 건다.
     *
     * @param env 무대 환경. cfg · steps · st · ui · cam 을 쓴다
     * @returns { goto, play, stop }
     */
    parts.createPlayer = function (env) {
        var cfg = env.cfg;
        var steps = env.steps;
        var st = env.st;
        var lerp = parts.core.lerp, ez = parts.core.ez, ICON = parts.core.ICON;
        var h = parts.core.h, rich = parts.core.rich, svgIcon = parts.core.svgIcon;
        var barN = env.ui.barN, hud = env.ui.hud, padBack = env.ui.padBack;
        var padNext = env.ui.padNext, padPlay = env.ui.padPlay, padReset = env.ui.padReset;
        var panel = env.ui.panel, q = env.ui.q, stageEl = env.ui.stageEl, stepsEl = env.ui.stepsEl;
        var draw = env.cam.draw;

        /**
         * from 단계에서 to 단계로 카메라와 장면을 움직인다.
         *
         * @param from 직전 단계 번호
         * @param to 이번 단계 번호
         */
        function animate(from, to) {
            if (st.raf) cancelAnimationFrame(st.raf);
            if (cfg.duration === 0) {
                st.raf = null;
                draw(to, from, 1);
                return;
            }
            var dur = cfg.duration || 760;
            var t0 = null, last = -99;
            var gap = st.drawMs > 10 ? Math.min(33, st.drawMs) : 0;

            /**
             * 한 프레임을 그린다. 그리는 데 오래 걸리면 프레임을 건너뛴다.
             *
             * @param ts 프레임 시각
             */
            function frame(ts) {
                if (t0 === null) t0 = ts;
                var p = Math.min(1, (ts - t0) / dur);
                if (p >= 1 || ts - last >= gap) {
                    last = ts;
                    draw(to, from, p);
                }
                if (p < 1) {
                    st.raf = requestAnimationFrame(frame);
                } else {
                    st.raf = null;
                }
            }
            st.raf = requestAnimationFrame(frame);
        }

        /**
         * 숫자를 세며 올린다. 단위가 바뀌는 큰 값은 그냥 바꾼다.
         *
         * @param node 숫자를 쓸 요소
         * @param from 시작 값
         * @param to 끝 값
         * @param label 다 센 뒤 보여 줄 글
         * @param unit 세는 동안 숫자 뒤에 붙일 단위
         */
        function countUp(node, from, to, label, unit) {
            if (from === to || !isFinite(to) || to > 1e6) {
                node.textContent = '';
                rich(node, label);
                return;
            }
            var t0 = performance.now();

            /**
             * 숫자를 한 걸음 올린다.
             *
             * @param ts 프레임 시각
             */
            function tick(ts) {
                var p = Math.min(1, (ts - t0) / 560);
                node.textContent = Math.round(lerp(from, to, ez(p))) + ' ' + unit;
                if (p < 1) {
                    requestAnimationFrame(tick);
                } else {
                    node.textContent = '';
                    rich(node, label);
                }
            }
            requestAnimationFrame(tick);
        }

        /**
         * i 단계로 간다. 해설 패널, HUD, 단계 레일을 같이 갱신한다.
         *
         * @param i 갈 단계 번호
         * @param fromIdx 직전 단계. 없으면 지금 단계
         */
        function goto(i, fromIdx) {
            var prev = fromIdx === undefined ? st.now : fromIdx;
            var pv = steps[prev].value;
            st.now = i;
            var s = steps[i];

            var before = [];
            for (var hi = 0; hi < hud.children.length; hi++) {
                before.push(hud.children[hi].lastElementChild.dataset.raw);
            }
            hud.textContent = '';
            (s.hud || []).forEach(function (c) {
                var chip = h('div', 'viz__chip'), value = h('b');
                if (c[2]) chip.setAttribute('data-level', c[2]);
                rich(chip, c[0]);
                rich(value, c[1]);
                value.dataset.raw = String(c[1]);
                chip.appendChild(value);
                hud.appendChild(chip);
            });
            for (var hj = 0; hj < hud.children.length; hj++) {
                if (before[hj] !== undefined && before[hj] !== String(s.hud[hj][1])) {
                    hud.children[hj].classList.add('is-fresh');
                }
            }
            if (cfg.countIndex !== undefined && hud.children[cfg.countIndex]) {
                countUp(hud.children[cfg.countIndex].lastElementChild,
                    pv, s.value, s.hud[cfg.countIndex][1], cfg.countUnit || '');
            }

            panel.style.setProperty('--viz-slide', (i >= prev ? 12 : -12) + 'px');
            panel.classList.remove('is-fresh');
            void panel.offsetWidth;
            panel.classList.add('is-fresh');

            q('[data-n]').textContent = (i + 1) + ' / ' + steps.length + ' 단계';
            var kindEl = q('[data-kind]');
            kindEl.textContent = s.kind || '';
            kindEl.dataset.kind = s.kind || '';
            kindEl.hidden = !s.kind;
            q('[data-title]').textContent = s.title || s.name;
            barN.textContent = (i + 1) + ' / ' + steps.length;
            var last = i >= steps.length - 1;
            padPlay.disabled = last;
            padNext.disabled = last;
            padBack.disabled = i <= 0;
            q('[data-play]').disabled = last;
            var bodyEl = q('[data-body]');
            bodyEl.textContent = '';
            rich(bodyEl, s.body);

            var calloutEl = q('[data-callout]');
            calloutEl.textContent = '';
            if (s.callout) {
                var ico = h('span', 'viz-callout__ico');
                var title = h('div', 'viz-callout__t'), text = h('p');
                if (ICON[s.callout.kind]) ico.appendChild(svgIcon(ICON[s.callout.kind]));
                rich(title, s.callout.title);
                rich(text, s.callout.body);
                calloutEl.appendChild(h('div', 'viz-callout viz-callout--' + s.callout.kind,
                    [ico, h('div', null, [title, text])]));
            }

            var dw = q('[data-deltas-wrap]');
            var deltasEl = q('[data-deltas]');
            var shown = (s.deltas || []).filter(function (d) {
                return !(i > 0 && d[1] === steps[i - 1].name + ' → ' + s.name);
            });
            deltasEl.textContent = '';
            shown.forEach(function (d, di) {
                var li = h('li', null, [h('em', null, d[0])]), text = h('span');
                li.setAttribute('data-d', d[0]);
                li.style.setProperty('--i', di);
                rich(text, d[1]);
                li.appendChild(text);
                deltasEl.appendChild(li);
            });
            dw.hidden = !shown.length;

            if (cfg.goals) {
                var gs = q('[data-goals]').children;
                for (var j = 0; j < gs.length; j++) {
                    gs[j].classList.toggle('is-on', s.goal !== undefined && j <= s.goal && i > 0);
                }
            }

            for (var k = 0; k < stepsEl.children.length; k++) {
                stepsEl.children[k].className = k < i ? 'is-done' : (k === i ? 'is-now' : '');
            }
            q('[data-fill]').style.width = (i / (steps.length - 1) * 94) + '%';
            q('[data-count]').textContent = steps.length + '단계 중 ' + (i + 1) + '단계';
            q('[data-next]').textContent = i >= steps.length - 1
                ? '처음으로 ↺' : '다음: ' + steps[i + 1].name + ' →';

            animate(prev, i);
        }

        /**
         * 재생을 멈추고 재생 단추를 되돌린다.
         */
        function stop() {
            st.playing = false;
            clearTimeout(st.timer);
            var b = q('[data-play]');
            b.classList.remove('is-on');
            b.textContent = '▶ 재생';
            padPlay.textContent = '▶';
            padPlay.setAttribute('aria-label', '재생');
            padPlay.classList.remove('is-on');
        }

        /**
         * 재생을 켜거나 끈다. 켜 두면 단계를 일정 간격으로 넘기고 끝 단계에서 멈춘다.
         */
        function play() {
            if (st.playing) {
                stop();
                return;
            }
            st.playing = true;
            var b = q('[data-play]');
            b.classList.add('is-on');
            b.textContent = '❚❚ 멈춤';
            padPlay.textContent = '❚❚';
            padPlay.setAttribute('aria-label', '멈춤');
            padPlay.classList.add('is-on');

            /**
             * 다음 단계로 한 걸음 가고 다음 걸음을 예약한다. 끝 단계에서 재생을 멈춘다.
             */
            function tick() {
                if (!st.playing) return;
                if (st.now >= steps.length - 1) {
                    stop();
                    return;
                }
                goto(st.now + 1);
                st.timer = setTimeout(tick, cfg.pace || 2100);
            }
            st.timer = setTimeout(tick, 400);
        }

        q('[data-play]').addEventListener('click', play);
        padPlay.addEventListener('click', play);
        padReset.addEventListener('click', function () {
            stop();
            goto(0);
        });
        padBack.addEventListener('click', function () {
            stop();
            if (st.now > 0) goto(st.now - 1);
        });
        padNext.addEventListener('click', function () {
            stop();
            if (st.now < steps.length - 1) goto(st.now + 1);
        });
        q('[data-reset]').addEventListener('click', function () {
            stop();
            goto(0);
        });
        q('[data-prev]').addEventListener('click', function () {
            stop();
            if (st.now > 0) goto(st.now - 1);
        });
        q('[data-next]').addEventListener('click', function () {
            stop();
            goto(st.now >= steps.length - 1 ? 0 : st.now + 1);
        });

        /**
         * 키보드 입력을 받는다. 무대가 화면에 보일 때만 듣는다. ← → 단계, Space 재생, R 처음.
         *
         * @param e keydown 이벤트
         */
        function onKey(e) {
            if (!stageEl.offsetParent) return;
            if (e.target.matches('input, textarea, select')) return;
            if (e.key === 'ArrowRight') {
                stop();
                if (st.now < steps.length - 1) goto(st.now + 1);
            } else if (e.key === 'ArrowLeft') {
                stop();
                if (st.now > 0) goto(st.now - 1);
            } else if (e.key === 'r' || e.key === 'R') {
                stop();
                goto(0);
            } else if (e.key === ' ') {
                e.preventDefault();
                play();
            }
        }
        document.addEventListener('keydown', onKey);

        document.addEventListener('visibilitychange', function () {
            if (document.hidden) stop();
        });
        window.addEventListener('csflow-viz-pause', stop);

        return { goto: goto, play: play, stop: stop };
    };
})();
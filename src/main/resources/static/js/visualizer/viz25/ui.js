/**
 * 2.5D 시각화 공통 — 무대 화면 구성.
 *
 * 무대 · 조작 줄 · 해설 패널을 만들어 붙이고, 배치를 맞추는 함수를 돌려준다.
 * draw.js 다음에 읽는다.
 */
(function () {
    'use strict';

    var parts = window.CsFlow.viz25Parts;

    /**
     * 무대 DOM 을 만들어 mount 에 붙인다.
     *
     * @param env 무대 환경. onStep(i) 은 단계 단추를 눌렀을 때 부른다
     * @returns 다른 모듈이 쓰는 요소와 함수 묶음
     */
    parts.buildUi = function (env) {
        var cfg = env.cfg;
        var uid = env.uid;
        var steps = env.steps;
        var mount = env.mount;
        var st = env.st;
        var TONES = parts.core.TONES, el = parts.core.el, h = parts.core.h;
        var CHECK = parts.core.CHECK;
        var rich = parts.core.rich, svgIcon = parts.core.svgIcon;
        var makeDefs = parts.draw.makeDefs;
        var PIC_MAX_H = 480, PAGE_CHROME_H = 180, PIC_MIN_W = 500, READABLE_MAX_W = 560;

        var root = h('div', 'viz');
        if (cfg.readable) root.classList.add('viz--readable');
        var cols = h('div', 'viz__cols');

        var leftCol = h('div', 'viz__main');
        var stageEl = h('div', 'viz__stage');
        var svg = el('svg', { viewBox: cfg.view, role: 'img', 'aria-labelledby': uid + '-title' });
        stageEl.appendChild(svg);

        makeDefs(svg, TONES, uid);
        var paper = null;
        if (cfg.paper !== false) {
            paper = el('rect', {
                x: -600, y: -600, width: 1200, height: 1200, fill: 'url(#' + uid + '-paper)'
            });
            svg.appendChild(paper);
        }

        /**
         * 배경 격자를 그림 테두리에 맞춘다.
         */
        function fitPaper() {
            if (!paper || !st.baseBox) return;
            var m = Math.max(st.baseBox[2], st.baseBox[3]) * 0.3;
            paper.setAttribute('x', st.baseBox[0] - m);
            paper.setAttribute('y', st.baseBox[1] - m);
            paper.setAttribute('width', st.baseBox[2] + m * 2);
            paper.setAttribute('height', st.baseBox[3] + m * 2);
        }
        var titleEl = el('title', { id: uid + '-title' });
        svg.appendChild(titleEl);
        var camG = el('g');
        svg.appendChild(camG);
        var sceneG = el('g');
        camG.appendChild(sceneG);

        var bar = h('div', 'viz__bar');
        var barN = h('span', 'viz__bar-n');
        var padBack = h('button', 'viz__bar-btn', '←');
        var padPlay = h('button', 'viz__bar-btn viz__bar-btn--play', '▶');
        var padNext = h('button', 'viz__bar-btn', '→');
        var padReset = h('button', 'viz__bar-btn', '↺');
        [
            [padBack, '이전 단계'], [padPlay, '재생'], [padNext, '다음 단계'], [padReset, '처음으로']
        ].forEach(function (one) {
            one[0].type = 'button';
            one[0].setAttribute('aria-label', one[1]);
        });
        bar.appendChild(barN);
        bar.appendChild(padBack);
        bar.appendChild(padPlay);
        bar.appendChild(padNext);
        bar.appendChild(padReset);
        stageEl.appendChild(bar);

        var hud = h('div', 'viz__hud');
        leftCol.appendChild(hud);
        var legendEl = null;
        if (cfg.legend) {
            legendEl = h('div', 'viz__legend');
            cfg.legend.forEach(function (x) {
                var dot = h('i'), item = h('span', null, [dot]);
                dot.dataset.tone = x.tone;
                rich(item, x.text);
                legendEl.appendChild(item);
            });
        }
        leftCol.appendChild(stageEl);

        /**
         * 이름표를 단 요소를 만든다. 속성은 이름만 있는 표지(data-*)로 건다.
         *
         * @param tag 요소 이름
         * @param cls 클래스 이름
         * @param mark 달아 둘 data 속성 이름. 없으면 달지 않는다
         * @param content 글 또는 붙일 노드 배열
         * @returns 만든 요소
         */
        function marked(tag, cls, mark, content) {
            var e = h(tag, cls, content);
            if (mark) e.setAttribute(mark, '');
            if (tag === 'button') e.type = 'button';
            return e;
        }

        var rail = h('div', 'viz__rail', [
            h('div', 'viz__rail-head', [
                h('span', null, '이 토픽의 단계'), marked('span', null, 'data-count')
            ]),
            h('div', 'viz__track', [
                h('div', 'viz__track-line'), marked('div', 'viz__track-fill', 'data-fill'),
                marked('ol', 'viz__steps', 'data-steps')
            ])
        ]);
        leftCol.appendChild(rail);

        var keys = h('div', 'viz__keys', [
            h('kbd', null, '←'), h('kbd', null, '→'), document.createTextNode(' 단계 · '),
            h('kbd', null, 'Space'), document.createTextNode(' 재생 · '), h('kbd', null, 'R'),
            document.createTextNode(' 처음')
        ]);
        var panel = h('aside', 'viz__panel', [
            h('div', 'viz__panel-top', [
                marked('span', 'viz__n', 'data-n'), marked('span', 'viz__kind', 'data-kind')
            ]),
            marked('h3', null, 'data-title'), marked('p', null, 'data-body'),
            marked('div', null, 'data-callout'),
            marked('div', 'viz__deltas', 'data-deltas-wrap', [
                h('h4', null, '달라진 점'), marked('ul', null, 'data-deltas')
            ]),
            keys
        ]);
        panel.querySelector('[data-deltas-wrap]').hidden = true;
        if (cfg.goals) {
            panel.appendChild(h('div', 'viz__goals', [
                h('h4', null, '배울 내용'), marked('ul', null, 'data-goals')
            ]));
        }
        panel.setAttribute('aria-live', 'polite');

        var host = mount.closest ? mount.closest('.topic-panel') : null;
        var tags = host && host.querySelector('.viz__tags');
        if (tags) panel.insertBefore(tags, panel.firstChild);

        cols.appendChild(leftCol);
        cols.appendChild(panel);

        var narrow = window.matchMedia('(max-width: 1300px)');
        var tail = h('div', 'viz__tail');
        var goalsBox = panel.querySelector('.viz__goals');
        var keysBox = panel.querySelector('.viz__keys');

        /**
         * 화면 폭에 따라 해설 패널을 옆 칸 또는 그림 아래로 옮긴다.
         */
        function placePanel() {
            if (narrow.matches) {
                if (panel.parentNode !== leftCol) leftCol.insertBefore(panel, rail);
                if (keysBox && keysBox.parentNode !== tail) tail.appendChild(keysBox);
                if (goalsBox && goalsBox.parentNode !== tail) tail.appendChild(goalsBox);
                if (tail.parentNode !== leftCol) leftCol.appendChild(tail);
            } else {
                if (panel.parentNode !== cols) cols.appendChild(panel);
                if (keysBox && keysBox.parentNode !== panel) panel.appendChild(keysBox);
                if (goalsBox && goalsBox.parentNode !== panel) panel.appendChild(goalsBox);
                if (tail.parentNode) tail.parentNode.removeChild(tail);
            }
        }
        if (narrow.addEventListener) {
            narrow.addEventListener('change', placePanel);
        } else {
            narrow.addListener(placePanel);
        }
        root.appendChild(cols);
        mount.appendChild(root);

        var topicArea = mount.closest ? mount.closest('.topic-visualizer') : null;
        var scriptList = null;
        if (topicArea) {
            scriptList = h('ol', 'viz-script__list');
            var heading = h('h2', 'viz-script__heading', '단계별 해설');
            var toggle = h('span', 'viz-script__toggle', steps.length + '단계 ');
            topicArea.appendChild(h('section', 'viz-script', [
                h('details', null, [h('summary', 'viz-script__summary', [heading, toggle]), scriptList])
            ]));
        }

        /**
         * 단계별 해설 목록을 지금 단계 데이터로 쓴다. 제목을 누르면 그림이 그 단계로 간다.
         */
        function fillScript() {
            if (!scriptList) return;
            scriptList.textContent = '';
            steps.forEach(function (s, i) {
                var go = h('button', 'viz-script__go'), body = h('p', 'viz-script__text');
                go.type = 'button';
                rich(go, s.title || s.name);
                go.addEventListener('click', function () {
                    env.onStep(i);
                    stageEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                });
                rich(body, s.body);
                var item = h('li', null, [h('h3', 'viz-script__title', [go]), body]);
                if (s.callout) {
                    var note = h('p', 'viz-script__text');
                    rich(note, s.callout.title + ': ' + s.callout.body);
                    item.appendChild(note);
                }
                scriptList.appendChild(item);
            });
        }
        fillScript();

        /**
         * 무대 안에서 선택자에 맞는 첫 요소를 찾는다.
         *
         * @param sel CSS 선택자
         * @returns 찾은 요소. 없으면 null
         */
        var q = function (sel) {
            return root.querySelector(sel);
        };

        var stepsEl = q('[data-steps]');
        steps.forEach(function (s, i) {
            var li = document.createElement('li');
            var b = document.createElement('button');
            b.type = 'button';
            b.title = s.title || s.name;
            var label = h('span', 'viz__lbl');
            rich(label, s.name);
            b.appendChild(h('span', 'viz__dot', String(i + 1)));
            b.appendChild(label);
            b.addEventListener('click', function () {
                env.onStep(i);
            });
            li.appendChild(b);
            stepsEl.appendChild(li);
        });

        /**
         * 단계 막대의 이름과 툴팁을 지금 단계 데이터로 다시 쓴다.
         */
        function fillSteps() {
            var buttons = stepsEl.querySelectorAll('button');
            steps.forEach(function (s, i) {
                var label = buttons[i].querySelector('.viz__lbl');
                buttons[i].title = s.title || s.name;
                label.textContent = '';
                rich(label, s.name);
            });
        }
        if (cfg.goals) {
            cfg.goals.forEach(function (g) {
                var text = h('span');
                rich(text, g);
                var check = h('span', 'viz__check', [svgIcon(CHECK)]);
                q('[data-goals]').appendChild(h('li', null, [check, text]));
            });
        }

        /**
         * 조작 줄이 차지하는 높이.
         *
         * @returns 높이(px)
         */
        function barH() {
            return bar ? bar.offsetHeight : 0;
        }

        /**
         * 그림이 창 높이에 들어가는 무대 폭. 높이를 눌러 담으면 글자까지 줄어서 폭을 줄인다.
         * 칸보다 넓어지지 않고, 칸이 넉넉하면 PIC_MIN_W 아래로도 줄이지 않는다.
         *
         * @returns 폭(px). 아직 잴 수 없으면 0
         */
        function fitWidth() {
            var vb = st.baseBox;
            var room = stageEl.parentNode ? stageEl.parentNode.clientWidth : 0;
            if (!vb || !vb[2] || !vb[3] || !room) return 0;
            var maxH = Math.min(PIC_MAX_H, window.innerHeight - PAGE_CHROME_H);
            var natural = cfg.readable ? Math.min(room, READABLE_MAX_W) : room;
            return Math.round(Math.min(natural, Math.max(PIC_MIN_W, maxH * vb[2] / vb[3])));
        }

        /**
         * 무대 폭을 창에 맞추고 높이를 그림 비율에 맞춘다.
         * 비율이 안 맞으면 위아래에 빈 띠가 생기고 그만큼 그림이 작아진다.
         *
         * @returns 폭이 바뀌었으면 true. 그때는 글자를 다시 재야 한다
         */
        function fitStage() {
            var vb = st.baseBox;
            var fit = fitWidth();
            if (!fit) return false;
            var changed = Math.abs(fit - stageEl.offsetWidth) > 1;
            stageEl.style.width = fit + 'px';
            var w = svg.getBoundingClientRect().width || stageEl.clientWidth;
            if (!w) return false;
            stageEl.style.height = Math.round(w * vb[3] / vb[2] + barH()) + 'px';
            st.stageW = stageEl.clientWidth || st.stageW;
            st.svgPx = null;
            return changed;
        }

        return {
            barN: barN, camG: camG, fillScript: fillScript, fillSteps: fillSteps, fitPaper: fitPaper, fitStage: fitStage,
            fitWidth: fitWidth, scriptList: scriptList,
            hud: hud, leftCol: leftCol, legendEl: legendEl,
            padBack: padBack, padNext: padNext, padPlay: padPlay, padReset: padReset,
            panel: panel, placePanel: placePanel, q: q, root: root, sceneG: sceneG,
            stageEl: stageEl, stepsEl: stepsEl, svg: svg, titleEl: titleEl
        };
    };
})();
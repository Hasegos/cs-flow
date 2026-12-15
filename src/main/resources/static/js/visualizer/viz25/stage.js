/**
 * 2.5D 시각화 공통 — 무대 조립.
 *
 * 평면이 기본이고 등각은 투영을 바꾸는 선택이다. 토픽은 단계 데이터와 장면 그리기만 넘긴다.
 * base · draw · ui · text · camera · player 다음에 읽는다.
 */
(function () {
    'use strict';

    var parts = window.CsFlow.viz25Parts;
    var core = parts.core;
    var PROJECT = core.PROJECT;

    var uidSeq = 0;

    /**
     * 무대 하나를 만든다. 토픽은 단계 데이터와 scene 만 넘긴다.
     * scene(svg, step, prev, t, kit) 은 단계마다 그림을 그린다.
     *
     * @param cfg 무대 설정 { mount, title, steps, scene, goals, legend, aspect, pad, countIndex,
     *   countUnit } 와 선택 키 barPad · hudPad · minW · pace · paper · view · duration · readable
     * @returns { goto, play, stop, refresh, el, svg, kit }. mount 가 없으면 null
     */
    function stage(cfg) {
        var mount = cfg.mount;
        if (!mount) return null;

        var uid = 'v' + (++uidSeq);
        var steps = cfg.steps;
        var st = {
            now: 0, raf: null, timer: null, playing: false,
            measuredOk: false, uBoxW: 700, stageW: 900, measured: {}, wrapped: {},
            baseBox: null, svgPx: null, drawMs: 4
        };
        var env = { cfg: cfg, uid: uid, steps: steps, mount: mount, st: st };
        var player;

        /**
         * 단계 단추를 눌렀을 때 재생을 멈추고 그 단계로 간다.
         *
         * @param i 단계 번호
         */
        env.onStep = function (i) {
            player.stop();
            player.goto(i);
        };
        env.ui = parts.buildUi(env);
        env.tx = parts.createText(env);
        env.cam = parts.createCamera(env);
        env.player = player = parts.createPlayer(env);

        var ui = env.ui, tx = env.tx, cam = env.cam;
        var fitPaper = ui.fitPaper, fitStage = ui.fitStage, hud = ui.hud;
        var leftCol = ui.leftCol, legendEl = ui.legendEl, placePanel = ui.placePanel;
        var root = ui.root, stageEl = ui.stageEl, svg = ui.svg;
        var kit = tx.kit;
        var draw = cam.draw, measure = cam.measure;
        var goto = player.goto, play = player.play, stop = player.stop;

        leftCol.insertBefore(stageEl, leftCol.firstChild);
        leftCol.insertBefore(hud, stageEl);
        if (legendEl) leftCol.insertBefore(legendEl, stageEl.nextSibling);

        /**
         * 장면을 재고 무대를 창에 맞춘다. 폭이 바뀌면 글자 크기가 달라지므로 한 번 더 잰다.
         */
        function layout() {
            measure();
            fitPaper();
            if (fitStage()) {
                measure();
                fitPaper();
                fitStage();
            }
        }

        /**
         * 다시 맞추고 지금 단계를 그린다.
         */
        function relayout() {
            layout();
            draw(st.now, st.now, 1);
        }

        placePanel();
        layout();
        goto(0, 0);

        /**
         * 글꼴이 도착하면 글자 폭이 달라진다. 잰 값을 버리고 다시 재서 그린다.
         */
        function remeasure() {
            st.measured = {};
            st.wrapped = {};
            relayout();
        }

        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(remeasure);
            if (document.fonts.addEventListener) {
                document.fonts.addEventListener('loadingdone', remeasure);
            }
        }

        if (window.ResizeObserver) {
            var column = stageEl.parentNode;
            var lastW = column.clientWidth;
            new ResizeObserver(function () {
                var w = column.clientWidth;
                if (!w) return;
                if (!st.measuredOk) {
                    lastW = w;
                    remeasure();
                    return;
                }
                if (w === lastW) return;
                lastW = w;
                relayout();
            }).observe(column);
        }

        window.addEventListener('resize', function () {
            var fit = ui.fitWidth();
            if (st.measuredOk && fit && Math.abs(fit - stageEl.offsetWidth) > 1) relayout();
        });

        /**
         * 토픽이 단계 데이터를 바꾼 뒤 부른다. 해설을 다시 쓰고 첫 단계부터 다시 그린다.
         */
        function refresh() {
            stop();
            ui.fillScript();
            ui.fillSteps();
            goto(0, 0);
            remeasure();
        }

        return { goto: goto, play: play, stop: stop, refresh: refresh, el: root, svg: svg, kit: kit };
    }

    window.CsFlow.viz25 = {
        stage: stage,
        project: PROJECT
    };
})();
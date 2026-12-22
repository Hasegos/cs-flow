/**
 * ROS2 launch와 파라미터 — 2.5D 시각화
 *
 * ros2 launch 한 번으로 노드 셋이 켜지고, driver 노드의 speed 파라미터가 코드 기본값 · YAML 파일 · launch 인자 ·
 * 실행 중 변경을 거치며 바뀌는 과정을 따라간다. 값은 원 안의 숫자이고, 날아와 들어가는 작은 원이 값을 준 쪽이다.
 * 아래 그래프는 speed가 단계마다 어떻게 바뀌었는지 보여 준다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var SOURCES = [
        { name: '코드 선언', y: -118 },
        { name: 'YAML 파일', y: -82 },
        { name: 'launch 인자', y: -46 },
        { name: 'ros2 param', y: -10 }
    ];

    var NODES = [
        { name: 'driver', x: 30, y: -64, r: 30 },
        { name: 'lidar', x: 175, y: -108, r: 18 },
        { name: 'planner', x: 175, y: -20, r: 18 }
    ];

    var HISTORY = [1, 1.5, 2, 3, 3, 2];
    var LABELS = ['선언', 'YAML', '인자', 'set', '거부', '재시작'];

    var SOURCE_X = -150,
        SOURCE_R = 13,
        TOKEN_R = 11,
        HUB = { x: -150, y: -64, r: 31 },
        LIMIT = 5,
        NOTE_Y = 36,
        TITLE_Y = 78,
        GRAPH_X = -150,
        GRAPH_W = 320,
        BASE = 214,
        YS = 18;

    var GOALS = [
        'launch 한 번으로 노드와 설정을 함께 켠다',
        '파라미터는 선언하고 여러 경로로 값을 준다',
        '실행 중 바꿀 수 있고 노드와 수명이 같다'
    ];

    var STEPS = [
        {
            key: 'launch', name: 'launch 한 번', kind: '원리', goal: 0,
            title: 'launch 한 번',
            body: '<code>ros2 launch</code> 한 줄이 launch 파일에 적힌 대로 노드 셋(driver, lidar, '
                + 'planner)을 켭니다. 어떤 노드를 어떤 설정으로 켤지를 한 파일에 적어 두는 것입니다.',
            src: -1, value: null, ok: true, upto: -1, note: '노드 셋을 한 번에 켠다',
            hud: [
                ['명령', 'ros2 launch', ''],
                ['켜진 노드', '3개', 'good'],
                ['설정 위치', 'launch 파일', '']
            ]
        },
        {
            key: 'declare', name: '선언과 기본값', kind: '원리', goal: 1,
            title: '선언과 기본값',
            body: '노드는 쓸 파라미터를 코드에서 <code>declare_parameter(\'speed\', 1.0)</code>처럼 '
                + '먼저 선언합니다. 이름과 타입이 정해지고 기본값 1.0이 들어갑니다.',
            src: 0, value: 1, ok: true, upto: 0, note: 'speed = 1.0 (코드의 기본값)',
            hud: [
                ['파라미터', 'speed', ''],
                ['타입', 'float', ''],
                ['값', '1.0', 'good']
            ]
        },
        {
            key: 'yaml', name: 'YAML 파일', kind: '원리', goal: 1,
            title: 'YAML 파일',
            body: '노드를 켤 때 YAML 파일을 주면 그 값이 기본값을 덮어씁니다. 코드는 그대로 두고 '
                + '<code>speed: 1.5</code>만 파일에서 바꾼 것입니다.',
            src: 1, value: 1.5, ok: true, upto: 1, note: 'speed = 1.5 (YAML 파일)',
            hud: [
                ['출처', 'YAML 파일', ''],
                ['값', '1.5', 'good'],
                ['코드 수정', '없음', '']
            ]
        },
        {
            key: 'arg', name: 'launch 인자', kind: '원리', goal: 1,
            title: 'launch 인자',
            body: '<code>DeclareLaunchArgument</code>로 선언한 인자는 실행할 때 <code>speed:=2.0</code>으로 '
                + '줄 수 있고, <code>LaunchConfiguration</code>이 그 값을 노드 파라미터에 넣습니다. '
                + '파일을 고치지 않고 켤 때마다 값을 바꿉니다.',
            src: 2, value: 2, ok: true, upto: 2, note: 'speed = 2.0 (launch 인자)',
            hud: [
                ['출처', 'launch 인자', ''],
                ['명령', 'speed:=2.0', ''],
                ['값', '2.0', 'good']
            ]
        },
        {
            key: 'set', name: '실행 중 변경', kind: '원리', goal: 2,
            title: '실행 중 변경',
            body: '노드가 돌아가는 중에도 <code>ros2 param set /driver speed 3.0</code>으로 값을 바꿀 수 '
                + '있습니다. 노드는 기본으로 파라미터 서비스(get, set, list 등)를 열어 두기 때문입니다.',
            src: 3, value: 3, ok: true, upto: 3, note: 'speed = 3.0 (실행 중 변경)',
            hud: [
                ['명령', 'ros2 param set', ''],
                ['값', '3.0', 'good'],
                ['노드', '그대로 실행 중', '']
            ]
        },
        {
            key: 'reject', name: '콜백이 거부', kind: '함정', goal: 2,
            title: '콜백이 거부',
            body: '노드는 "set parameter" 콜백으로 바뀔 값을 검사하고 거절할 수 있습니다. 상한을 5.0으로 '
                + '정해 두었다면 6.0은 거부되어 값은 3.0 그대로입니다.',
            src: 3, value: 3, ok: false, tried: 6, upto: 4, note: '6.0은 거부, speed는 3.0 그대로',
            hud: [
                ['요청', '6.0', 'warn'],
                ['결과', '거부', 'bad'],
                ['현재 값', '3.0', '']
            ]
        },
        {
            key: 'restart', name: '재시작', kind: '트레이드오프', goal: 2,
            title: '재시작',
            body: '파라미터의 수명은 노드와 같습니다. 노드를 껐다 켜면 실행 중에 바꾼 3.0은 사라지고, '
                + '다시 선언 → YAML → launch 인자를 거쳐 2.0이 됩니다. 계속 쓸 값은 YAML이나 launch에 '
                + '적습니다.',
            src: 2, value: 2, ok: true, upto: 5, note: '재시작하면 2.0으로 돌아간다',
            hud: [
                ['실행 중 값', '3.0', 'warn'],
                ['재시작 후', '2.0', 'good'],
                ['남기려면', 'YAML · launch', '']
            ]
        }
    ];

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'ROS2 launch와 파라미터',
        aspect: 1.3,
        minW: 500,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '지금 들어오는 값' },
            { tone: 'ok', text: '적용된 값' },
            { tone: 'bad', text: '거부된 값' }
        ],

        /**
         * 위에는 launch가 켠 노드를 원으로 그리고, 값을 주는 쪽에서 driver 원으로 작은 원이 날아가 speed가
         * 바뀌는 모습을 보인다. 아래에는 speed가 단계마다 바뀐 계단 그래프를 그린다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, j, n, s, on, hubOn, wasHub, hubA, srcA, e, drv, from, fly, pos, shown, was;
            var h, h0, prevUpto;

            /**
             * 그래프 칸 번호를 가로 좌표로 바꾼다.
             *
             * @param c 칸 번호 (0~5)
             * @returns 가로 좌표
             */
            function gx(c) {
                return GRAPH_X + (GRAPH_W * c) / (HISTORY.length - 1);
            }

            /**
             * 속도 값을 세로 좌표로 바꾼다.
             *
             * @param v 속도 값
             * @returns 세로 좌표
             */
            function gy(v) {
                return BASE - v * YS;
            }

            drv = NODES[0];
            hubOn = step.key === 'launch';
            wasHub = !!prev && prev.key === 'launch';
            hubA = hubOn ? (prev && !wasHub ? k.ez(t) : 1) : (wasHub ? 1 - k.ez(t) : 0);
            srcA = hubOn ? (prev && !wasHub ? 1 - k.ez(t) : 0) : (wasHub ? k.ez(t) : 1);

            if (hubA > 0) {
                k.circle(svg, { cx: HUB.x, cy: HUB.y, r: HUB.r, tone: 'accent', w: 2, op: hubA });
                k.text(svg, {
                    x: HUB.x, y: HUB.y + 3, text: 'launch', size: 9, bold: true, op: hubA
                });
                for (i = 0; i < NODES.length; i++) {
                    n = NODES[i];
                    k.link(svg, {
                        x1: HUB.x + HUB.r, y1: HUB.y, x2: n.x - n.r, y2: n.y, tone: 'accent',
                        t: k.ez(k.seg(t, 0.05 + i * 0.12, 0.7 + i * 0.12)), op: 0.7 * hubA,
                        arrow: 'end'
                    });
                }
            }

            for (i = 0; i < SOURCES.length && srcA > 0; i++) {
                s = SOURCES[i];
                on = i === step.src;
                k.link(svg, {
                    x1: SOURCE_X + SOURCE_R, y1: s.y, x2: drv.x - drv.r, y2: drv.y,
                    tone: on ? 'accent' : 'calm', op: (on ? 0.6 : 0.2) * srcA,
                    dash: on ? null : '4 4', arrow: 'none'
                });
                k.circle(svg, {
                    cx: SOURCE_X, cy: s.y, r: SOURCE_R, tone: on ? 'accent' : 'calm', w: 1.6,
                    op: (on ? 1 : 0.5) * srcA
                });
                k.text(svg, {
                    x: SOURCE_X - 20, y: s.y + 3, text: s.name, size: 9, anchor: 'end', bold: on,
                    dim: !on, op: srcA
                });
            }

            for (i = 0; i < NODES.length; i++) {
                n = NODES[i];
                e = hubOn ? (prev ? k.ez(k.seg(t, 0.4 + i * 0.12, 0.9)) : 1) : 1;
                on = i === 0 && !hubOn;
                k.circle(svg, {
                    cx: n.x, cy: n.y, r: n.r, tone: on ? 'ok' : 'calm', w: on ? 2.4 : 1.6,
                    op: (i === 0 || hubOn ? 1 : 0.45) * e
                });
                k.text(svg, {
                    x: n.x, y: n.y + n.r + 14, text: n.name, size: 10, bold: i === 0,
                    dim: i > 0 && !hubOn, op: e
                });
                if (hubOn && prev) {
                    k.fx(svg, { kind: 'pop', cx: n.x, cy: n.y, r: n.r + 6, tone: 'accent' });
                }
            }

            was = prev ? prev.value : null;
            if (step.value === null) {
                shown = null;
            } else if (was === null || was === undefined) {
                shown = step.value;
            } else {
                shown = k.lerp(was, step.value, k.ez(k.seg(t, 0.6, 0.95)));
            }
            k.text(svg, { x: drv.x, y: drv.y - drv.r - 8, text: 'speed', size: 9, dim: true });
            k.text(svg, {
                x: drv.x, y: drv.y + 5, text: shown === null ? '?' : shown.toFixed(1), size: 14,
                bold: true
            });

            if (step.src >= 0 && !hubOn) {
                from = SOURCES[step.src];
                if (step.ok) {
                    fly = k.ez(k.seg(t, 0.05, 0.65));
                    e = 1 - k.seg(t, 0.6, 0.72);
                } else {
                    fly = t < 0.5 ? k.ez(k.seg(t, 0.05, 0.5)) : 1 - k.ez(k.seg(t, 0.5, 0.95));
                    e = 1 - k.seg(t, 0.93, 1);
                }
                pos = {
                    x: k.lerp(SOURCE_X + SOURCE_R, drv.x - drv.r - TOKEN_R, fly),
                    y: k.lerp(from.y, drv.y, fly)
                };
                if (e > 0) {
                    k.circle(svg, {
                        cx: pos.x, cy: pos.y, r: TOKEN_R, tone: step.ok ? 'accent' : 'bad', w: 1.8,
                        op: e
                    });
                    k.text(svg, {
                        x: pos.x, y: pos.y + 3, size: 9, bold: true, op: e,
                        text: (step.ok ? step.value : step.tried).toFixed(1)
                    });
                }
                if (step.ok) {
                    k.fx(svg, { kind: 'pop', cx: drv.x, cy: drv.y, r: drv.r + 6, tone: 'ok' });
                } else {
                    k.fxCross(svg, { cx: drv.x - drv.r - 2, cy: drv.y, r: 7 });
                }
            }

            k.text(svg, {
                x: 0, y: NOTE_Y, text: step.note, size: 10, bold: true,
                tone: step.ok ? 'accent' : 'bad',
                op: prev && prev.note === step.note ? 1 : k.ez(k.seg(t, 0.4, 0.9))
            });

            k.text(svg, { x: 0, y: TITLE_Y, text: 'speed 값 · 가로는 단계', size: 10, bold: true });
            k.line(svg, {
                x1: GRAPH_X, y1: BASE + 2, x2: GRAPH_X + GRAPH_W, y2: BASE + 2, w: 1.5, op: 0.6
            });
            k.text(svg, {
                x: GRAPH_X - 20, y: gy(0) + 3, text: '0', size: 9, anchor: 'end', dim: true
            });
            k.text(svg, {
                x: GRAPH_X - 20, y: gy(6) + 3, text: '6', size: 9, anchor: 'end', dim: true
            });
            for (j = 0; j < HISTORY.length; j++) {
                k.text(svg, {
                    x: gx(j), y: BASE + 15, text: LABELS[j], size: 8, dim: j > step.upto
                });
            }
            if (step.upto >= 4) {
                k.line(svg, {
                    x1: GRAPH_X, y1: gy(LIMIT), x2: GRAPH_X + GRAPH_W, y2: gy(LIMIT), tone: 'bad',
                    w: 1.2, dash: '5 4', op: 0.5
                });
                k.text(svg, {
                    x: GRAPH_X + 4, y: gy(LIMIT) - 6, text: '상한 5.0', size: 8, anchor: 'start',
                    tone: 'bad'
                });
            }

            prevUpto = prev ? prev.upto : -1;
            for (j = 0; j <= step.upto; j++) {
                e = j > prevUpto ? k.ez(t) : 1;
                h = HISTORY[j];
                if (j > 0) {
                    h0 = HISTORY[j - 1];
                    k.line(svg, {
                        x1: gx(j - 1), y1: gy(h0), x2: gx(j), y2: gy(h0), tone: 'ok', w: 2, op: e
                    });
                    k.line(svg, {
                        x1: gx(j), y1: gy(h0), x2: gx(j), y2: gy(h), tone: 'ok', w: 2, op: e
                    });
                }
                k.circle(svg, { cx: gx(j), cy: gy(h), r: 3.4, tone: 'ok', w: 1.5, op: e });
            }
            if (step.upto >= 0) {
                k.text(svg, {
                    x: gx(step.upto) + (step.upto === 5 ? 18 : 0),
                    y: gy(HISTORY[step.upto]) + (step.upto === 5 ? 3 : -10), size: 9, bold: true,
                    text: HISTORY[step.upto].toFixed(1), tone: 'ok'
                });
            }
            if (step.upto === 4) {
                k.circle(svg, {
                    cx: gx(4), cy: gy(6), r: 3.6, tone: 'bad', fill: 'none', w: 1.8,
                    op: k.ez(k.seg(t, 0.3, 0.9))
                });
                k.text(svg, {
                    x: gx(4) + 12, y: gy(6) + 3, text: '6.0 거부', size: 8, anchor: 'start',
                    tone: 'bad'
                });
            }
        }
    });
})();
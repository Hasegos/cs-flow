/**
 * ROS 2 tf2 좌표 변환 — 2.5D 시각화
 *
 * map → odom → base_link → laser 프레임 트리 위에서, 레이저가 본 장애물 한 점이 프레임을 거슬러 올라가며 좌표가 어떻게 바뀌는지 따라간다.
 * 점은 월드에 고정돼 있고 바뀌는 것은 기준 프레임뿐이다. 아래 그림은 위에서 내려다본 지도에 각 프레임의 축을 그린다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var FRAMES = [
        { name: 'map', x: 0, y: 0, yaw: 0, at: -210 },
        { name: 'odom', x: 3, y: 1, yaw: 0, at: -70 },
        { name: 'base_link', x: 4, y: 3, yaw: 90, at: 70 },
        { name: 'laser', x: 4, y: 3.3, yaw: 90, at: 210 }
    ];

    var POINT = [4, 5.3];

    var EDGES = [
        { from: 0, to: 1 },
        { from: 1, to: 2 },
        { from: 2, to: 3 }
    ];

    var NODE_Y = -118,
        VALUE_DY = 70,
        WX = -105,
        WY = 214,
        SCALE = 34,
        AXIS = 1.0,
        LABEL_DX = [26, 26, -34, 36],
        LABEL_DY = [-10, 10, 4, -8];

    var GOALS = [
        '좌표계는 부모가 하나인 트리',
        '점은 그대로, 기준 프레임에 따라 좌표가 바뀜',
        '변환 체인과 정적 · 동적 변환'
    ];

    var STEPS = [
        {
            key: 'tree', name: '프레임 트리', kind: '원리', goal: 0,
            title: '프레임 트리',
            body: '로봇에는 좌표계(프레임)가 여럿입니다. <code>map</code> 아래 <code>odom</code>, 그 아래 '
                + '<code>base_link</code>(로봇 몸통), 그 아래 <code>laser</code>(센서)가 이어지고 프레임마다 '
                + '부모는 하나입니다. 각 줄에는 부모 기준으로 잰 위치가 붙어 있습니다.',
            hot: [0, 1, 2, 3], edges: [], frame: -1, label: '', pulse: false, tags: false,
            hud: [
                ['프레임', '4개', ''],
                ['루트', 'map', ''],
                ['부모 수', '프레임마다 1개', '']
            ]
        },
        {
            key: 'sensor', name: '센서가 본 점', kind: '원리', goal: 1,
            title: '센서가 본 점',
            body: '레이저가 정면 2.0 m에서 장애물을 찾았습니다. 이 값은 <code>laser</code> 프레임 기준이라 '
                + '<code>(2.0, 0.0)</code>입니다. 같은 장애물이 로봇 몸통이나 지도에서는 다른 숫자로 보입니다.',
            hot: [3], edges: [], frame: 3, label: 'laser 기준 (2.0, 0.0)', pulse: true, tags: false,
            hud: [
                ['기준 프레임', 'laser', ''],
                ['점의 좌표', '(2.0, 0.0)', ''],
                ['센서 위치', '몸통에서 0.3 m 앞', '']
            ]
        },
        {
            key: 'base', name: 'laser → base_link', kind: '원리', goal: 1,
            title: 'laser → base_link',
            body: '센서는 몸통 앞 0.3 m에 달려 있고 같은 방향을 봅니다. 점을 <code>base_link</code> 기준으로 바꾸면 '
                + '<code>(0.3 + 2.0, 0.0) = (2.3, 0.0)</code>입니다. 점은 제자리에 있고 기준 프레임만 바뀌었습니다.',
            hot: [3, 2], edges: [2], frame: 2, label: 'base_link 기준 (2.3, 0.0)', pulse: true,
            tags: false,
            hud: [
                ['기준 프레임', 'base_link', ''],
                ['점의 좌표', '(2.3, 0.0)', 'good'],
                ['이동', '+0.3 m', '']
            ]
        },
        {
            key: 'odom', name: 'base_link → odom', kind: '원리', goal: 1,
            title: 'base_link → odom',
            body: '로봇은 odom에서 <code>(1.0, 2.0)</code>에 있고 90° 돌아 있습니다. 회전하면 앞(x)이 odom의 위(y)가 되어 '
                + '<code>(1.0 + 0, 2.0 + 2.3) = (1.0, 4.3)</code>이 됩니다.',
            hot: [2, 1], edges: [1], frame: 1, label: 'odom 기준 (1.0, 4.3)', pulse: true,
            tags: false,
            hud: [
                ['기준 프레임', 'odom', ''],
                ['점의 좌표', '(1.0, 4.3)', 'good'],
                ['로봇 자세', '(1.0, 2.0) · 90°', '']
            ]
        },
        {
            key: 'map', name: 'odom → map', kind: '원리', goal: 1,
            title: 'odom → map',
            body: 'odom은 map 안에서 <code>(3.0, 1.0)</code>만큼 옮겨져 있고 돌지 않았습니다. 더하면 '
                + '<code>(1.0 + 3.0, 4.3 + 1.0) = (4.0, 5.3)</code>, 지도에서 장애물의 위치입니다.',
            hot: [1, 0], edges: [0], frame: 0, label: 'map 기준 (4.0, 5.3)', pulse: true,
            tags: false,
            hud: [
                ['기준 프레임', 'map', ''],
                ['점의 좌표', '(4.0, 5.3)', 'good'],
                ['odom 위치', '(3.0, 1.0)', '']
            ]
        },
        {
            key: 'lookup', name: '한 번에 조회', kind: '원리', goal: 2,
            title: '한 번에 조회',
            body: '<code>lookup_transform(\'map\', \'laser\', Time())</code>은 트리를 따라 세 변환을 알아서 곱해 '
                + '줍니다. 반대 방향이면 역변환을 씁니다. 점 하나만 바꾸든 센서 원점을 구하든(map 기준 4.0, 3.3) 같은 체인입니다.',
            hot: [0, 1, 2, 3], edges: [0, 1, 2], frame: 0, label: 'map 기준 (4.0, 5.3)',
            pulse: false, tags: false,
            hud: [
                ['조회', 'map ← laser', ''],
                ['곱하는 변환', '3개', ''],
                ['결과', '(4.0, 5.3)', 'good']
            ]
        },
        {
            key: 'static', name: '정적과 동적', kind: '트레이드오프', goal: 2,
            title: '정적과 동적',
            body: '센서는 몸통에 고정이라 <code>base_link → laser</code>는 한 번만 <code>/tf_static</code>으로 '
                + '보냅니다. 로봇이 움직이는 동안 변하는 변환은 <code>/tf</code>로 계속 보내며, 리스너는 최근 10초 분을 쌓아 둡니다.',
            hot: [2, 3], edges: [], frame: -1, label: '', pulse: false, tags: true,
            hud: [
                ['정적', '/tf_static', ''],
                ['동적', '/tf', ''],
                ['버퍼', '10초', '']
            ]
        }
    ];

    var POSE_PARENT = ['루트 프레임', '부모 map', '부모 odom', '부모 base_link'];
    var POSE_VALUE = ['', '(3.0, 1.0)', '(1.0, 2.0)', '(0.3, 0.0)'];
    var POSE_EXTRA = ['', '', '회전 90°', ''];

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'ROS 2 tf2 좌표 변환',
        aspect: 1.3,
        minW: 500,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '지금 기준 프레임' },
            { tone: 'warn', text: '장애물 한 점' },
            { tone: 'calm', text: '다른 프레임' }
        ],

        /**
         * 위에는 map · odom · base_link · laser 프레임을 한 줄로 잇고 부모 기준 위치를 적는다. 아래에는 위에서 내려다본 지도에 각 프레임의
         * 축을 그리고, 월드에 고정된 장애물 점에 지금 기준 프레임에서 잰 좌표를 붙인다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, e, a, b, hot, rise, f, on, ox, oy, rad, px, py;

            /**
             * 지도 좌표(m)를 가로 좌표로 바꾼다.
             *
             * @param m 지도 x
             * @returns 가로 좌표
             */
            function gx(m) {
                return WX + m * SCALE;
            }

            /**
             * 지도 좌표(m)를 세로 좌표로 바꾼다.
             *
             * @param m 지도 y
             * @returns 세로 좌표
             */
            function gy(m) {
                return WY - m * SCALE;
            }

            /**
             * 프레임 이름 글자 폭에 맞춘 칸 반폭.
             *
             * @param n 프레임 이름
             * @returns 반폭
             */
            function halfW(n) {
                return Math.max(30, k.textW(n, 11) / 2 + 8);
            }

            for (i = 0; i < EDGES.length; i++) {
                e = EDGES[i];
                a = FRAMES[e.from];
                b = FRAMES[e.to];
                on = step.edges.indexOf(i) >= 0;
                k.link(svg, {
                    x1: a.at + halfW(a.name) + 6, y1: NODE_Y,
                    x2: b.at - halfW(b.name) - 6, y2: NODE_Y,
                    tone: on ? 'accent' : (step.tags && i === 2 ? 'ok' : 'calm'),
                    t: on ? k.ez(k.seg(t, 0.08, 0.92)) : null, op: on ? 0.8 : 0.3,
                    dash: on || step.tags ? null : '5 5', arrow: 'none'
                });
                if (step.tags) {
                    k.text(svg, {
                        x: (a.at + b.at) / 2, y: NODE_Y - 38, text: i === 2 ? '/tf_static' : '/tf',
                        size: 9, bold: true, tone: i === 2 ? 'ok' : 'accent', plate: true
                    });
                }
            }
            for (i = 0; i < FRAMES.length; i++) {
                f = FRAMES[i];
                hot = step.hot.indexOf(i) >= 0;
                rise = hot ? 7 * k.back(k.seg(t, 0.15, 0.85)) : 0;
                k.box(svg, {
                    cx: f.at, cy: NODE_Y, hw: halfW(f.name), hh: 20, body: 28,
                    tone: hot ? 'accent' : 'calm', state: hot ? 'now' : 'idle', rise: rise
                });
                k.text(svg, { x: f.at, y: NODE_Y + 3 - rise, text: f.name, size: 11, bold: true });
                k.text(svg, {
                    x: f.at, y: NODE_Y + VALUE_DY - 2, text: POSE_PARENT[i], size: 9, dim: true
                });
                k.text(svg, {
                    x: f.at, y: NODE_Y + VALUE_DY + 12, text: POSE_VALUE[i], size: 9, bold: hot,
                    dim: !hot
                });
                k.text(svg, {
                    x: f.at, y: NODE_Y + VALUE_DY + 34, text: POSE_EXTRA[i], size: 9, dim: !hot
                });
            }

            k.line(svg, { x1: gx(0), y1: gy(0), x2: gx(7), y2: gy(0), w: 1.2, op: 0.4 });
            k.line(svg, { x1: gx(0), y1: gy(0), x2: gx(0), y2: gy(6.4), w: 1.2, op: 0.4 });
            for (i = 2; i <= 6; i += 2) {
                k.text(svg, { x: gx(i), y: gy(0) + 12, text: i + ' m', size: 9, dim: true });
            }
            for (i = 2; i <= 6; i += 2) {
                k.text(svg, {
                    x: gx(0) - 8, y: gy(i), text: String(i), size: 9, anchor: 'end', dim: true
                });
            }

            for (i = 0; i < FRAMES.length; i++) {
                f = FRAMES[i];
                on = i === step.frame
                    || (step.key === 'lookup' && step.edges.length > 0 && i === 3);
                rad = (f.yaw * Math.PI) / 180;
                ox = gx(f.x);
                oy = gy(f.y);
                k.link(svg, {
                    x1: ox, y1: oy, x2: ox + Math.cos(rad) * AXIS * SCALE,
                    y2: oy - Math.sin(rad) * AXIS * SCALE, tone: on ? 'accent' : 'calm',
                    op: on ? 0.95 : 0.3, arrow: 'end', w: on ? 2.2 : 1.4
                });
                k.link(svg, {
                    x1: ox, y1: oy, x2: ox - Math.sin(rad) * AXIS * SCALE,
                    y2: oy - Math.cos(rad) * AXIS * SCALE, tone: on ? 'accent' : 'calm',
                    op: on ? 0.95 : 0.3, arrow: 'end', dash: '4 3', w: on ? 2.2 : 1.4
                });
            }
            for (i = 0; i < FRAMES.length; i++) {
                f = FRAMES[i];
                on = i === step.frame;
                k.text(svg, {
                    x: gx(f.x) + LABEL_DX[i], y: gy(f.y) + LABEL_DY[i], text: f.name, size: 9,
                    bold: on,
                    tone: on ? 'accent' : null, plate: true, dim: !on
                });
            }

            if (step.label) {
                px = gx(POINT[0]);
                py = gy(POINT[1]);
                k.circle(svg, { cx: px, cy: py, r: 4.5, tone: 'warn', w: 1.5 });
                if (step.pulse) k.fx(svg, { kind: 'pop', cx: px, cy: py, r: 14, tone: 'warn' });
                k.text(svg, {
                    x: px + 14, y: py - 2, text: step.label, size: 10, bold: true, anchor: 'start',
                    plate: true,
                    op: prev && prev.label === step.label ? 1 : k.ez(k.seg(t, 0.3, 0.9))
                });
                f = FRAMES[step.frame];
                k.line(svg, {
                    x1: gx(f.x), y1: gy(f.y), x2: px, y2: py, tone: 'warn', w: 1.2,
                    dash: '4 3', op: 0.7
                });
            }
        }
    });
})();
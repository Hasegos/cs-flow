/**
 * PID 제어 — 2.5D 시각화
 *
 * 목표 각도 90°를 향해 중력 부하가 걸린 로봇 관절을 움직이는 피드백 루프를 놓고, P · I · D 항을 하나씩 더할 때 각도 응답이 어떻게 달라지는지 따라간다.
 * 곡선은 파이썬 예제와 같은 식으로 계산한다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var TARGET = 90;
    var DT = 0.05;
    var FRICTION = 1;
    var GRAVITY = 20;
    var SECONDS = 10;
    var SAMPLE = 5;
    var POINTS = SECONDS / (DT * SAMPLE);

    var CASES = {
        p: [6, 0, 0],
        pi: [6, 3, 0],
        pid: [6, 3, 3],
        pid8: [6, 3, 8]
    };

    var NODES = [
        ['목표', -208],
        ['오차', -104],
        ['PID', 0],
        ['관절', 104],
        ['센서', 208]
    ];

    var ROUTES = [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4]
    ];

    var NODE_Y = -96,
        VALUE_DY = 66,
        FEED_Y = -150,
        LEFT = -170,
        WIDTH = 340,
        BASE = 190,
        YS = 0.62,
        TITLE_Y = 18;

    var GOALS = [
        '오차로 출력을 정하는 피드백 루프',
        'P · I · D 항이 하는 일',
        '게인을 맞추는 균형'
    ];

    var STEPS = [
        {
            key: 'error', name: '목표와 오차', kind: '원리', goal: 0,
            title: '목표와 오차',
            body: '목표 각도는 90°이고 지금은 0°입니다. <code>오차 = 목표 − 측정 = 90°</code>. 제어기는 이 오차 하나를 '
                + '보고 관절에 줄 힘을 정합니다.',
            hot: 1, edges: [[0, 1]], curve: null, ghost: null, peak: false, gap: false,
            values: ['90°', 'e = 90°', 'P · I · D', '각도 0°', '각도 0°'],
            note: '목표와 현재 각도의 차이가 오차',
            hud: [
                ['목표', '90°', ''],
                ['현재', '0°', ''],
                ['오차', '90°', '']
            ]
        },
        {
            key: 'p', name: '비례 P', kind: '원리', goal: 1,
            title: '비례 P',
            body: '<code>출력 = Kp × 오차</code>. 오차가 클수록 세게 밀지만 목표를 지나쳐 최대 131.3°까지 갔다가 돌아옵니다.',
            hot: 2, edges: [[1, 2], [2, 3]], curve: 'p', ghost: null, peak: true, gap: false,
            values: ['90°', 'e = 목표 − 각도', 'P6', '부하 20', '최대 131.3°'],
            note: 'P만: 출렁이다 86.7°에 멈춤',
            hud: [
                ['항', 'P', ''],
                ['최대 각도', '131.3°', 'warn'],
                ['멈춘 각도', '86.7°', '']
            ]
        },
        {
            key: 'steady', name: '남는 오차', kind: '함정', goal: 1,
            title: '남는 오차',
            body: '관절은 86.7°에서 멈춥니다. 멈춘 관절은 중력 부하 20을 이겨야 해서 <code>6 × 오차 = 20</code>, 오차 '
                + '3.3°가 남습니다.',
            hot: 1, edges: [[3, 4], [4, 1]], curve: 'p', ghost: null, peak: false, gap: true,
            values: ['90°', '3.3° 남음', 'P6', '부하 20', '86.7°'],
            note: 'P만으로는 3.3° 모자람',
            hud: [
                ['항', 'P', ''],
                ['남은 오차', '3.3°', 'bad'],
                ['원인', '중력 부하 20', '']
            ]
        },
        {
            key: 'i', name: '적분 I', kind: '원리', goal: 1,
            title: '적분 I',
            body: '<code>+ Ki × 오차의 누적합</code>. 오차가 남는 동안 적분이 계속 커져 출력을 올리므로 결국 90°에 '
                + '닿습니다. 대신 쌓인 값 때문에 최대 155.4°까지 더 크게 지나칩니다.',
            hot: 2, edges: [[1, 2], [2, 3]], curve: 'pi', ghost: 'p', peak: true, gap: false,
            values: ['90°', '쌓이는 e', 'P6 · I3', '부하 20', '최대 155.4°'],
            note: 'P + I: 오차는 0으로 가지만 정착 14.5초',
            hud: [
                ['항', 'P + I', ''],
                ['최대 각도', '155.4°', 'bad'],
                ['정착', '14.5초', 'warn']
            ]
        },
        {
            key: 'd', name: '미분 D', kind: '원리', goal: 1,
            title: '미분 D',
            body: '<code>+ Kd × 오차의 변화율</code>. 목표에 빠르게 다가갈수록 출력을 깎는 브레이크입니다. 최대 각도가 '
                + '110.1°로 줄고 5.2초에 90°의 ±2% 안에 듭니다.',
            hot: 2, edges: [[1, 2], [2, 3]], curve: 'pid', ghost: 'pi', peak: true, gap: false,
            values: ['90°', 'e 변화율', 'P6 · I3 · D3', '부하 20', '최대 110.1°'],
            note: 'P + I + D: 정착 5.2초',
            hud: [
                ['항', 'P + I + D', ''],
                ['최대 각도', '110.1°', 'good'],
                ['정착', '5.2초', 'good']
            ]
        },
        {
            key: 'tune', name: '게인 균형', kind: '트레이드오프', goal: 2,
            title: '게인 균형',
            body: 'Kd를 3에서 8로 올리면 브레이크가 과해서 1초 때 각도가 84.6°에서 51.8°로 느려집니다. 최대 각도는 113.6°로 '
                + '줄지 않고 정착은 12.05초로 늦어집니다.',
            hot: 2, edges: [[1, 2], [2, 3]], curve: 'pid8', ghost: 'pid', peak: true, gap: false,
            values: ['90°', 'e 변화율', 'D3 → D8', '부하 20', '최대 113.6°'],
            note: 'Kd가 너무 크면 반응이 느려짐',
            hud: [
                ['Kd', '3 → 8', ''],
                ['1초 때 각도', '51.8°', 'warn'],
                ['정착', '12.05초', 'warn']
            ]
        },
        {
            key: 'summary', name: '정리', kind: '정리', goal: 2,
            title: '정리',
            body: '<code>P</code>는 지금의 오차, <code>I</code>는 쌓인 오차, <code>D</code>는 오차가 변하는 '
                + '속도를 봅니다. 세 값을 더해 출력을 정하고 센서로 다시 오차를 구하는 반복이 PID 제어입니다.',
            hot: 2, edges: [[1, 2], [2, 3], [3, 4], [4, 1]], curve: 'pid', ghost: null, peak: false,
            gap: false,
            values: ['90°', 'e = 목표 − 각도', 'P + I + D', '부하 20', '90.0°'],
            note: '60초 뒤 90.0°',
            hud: [
                ['P', '지금 오차', ''],
                ['I', '쌓인 오차', ''],
                ['D', '변화 속도', '']
            ]
        }
    ];

    var TRACES = {};

    Object.keys(CASES).forEach(function (key) {
        TRACES[key] = simulate(CASES[key]);
    });

    /**
     * 파이썬 예제와 같은 식으로 관절 각도를 DT 간격으로 SECONDS초까지 계산한다.
     *
     * @param gains [Kp, Ki, Kd]
     * @returns 각도 배열
     */
    function simulate(gains) {
        var angle = 0, speed = 0, integral = 0, prev = TARGET, trace = [], i, error, torque;
        for (i = 0; i < SECONDS / DT; i++) {
            error = TARGET - angle;
            integral += error * DT;
            torque = gains[0] * error + gains[1] * integral + gains[2] * ((error - prev) / DT);
            prev = error;
            speed += (torque - FRICTION * speed - GRAVITY) * DT;
            angle += speed * DT;
            trace.push(angle);
        }
        return trace;
    }

    /**
     * 곡선의 n번째 점. 0번은 출발점(0초 0°)이고 n번은 n × 0.25초 때 각도다.
     *
     * @param key 곡선 이름
     * @param n 점 번호 (0~POINTS)
     * @returns [x, y] 좌표
     */
    function point(key, n) {
        var angle = n === 0 ? 0 : TRACES[key][n * SAMPLE - 1];
        return [LEFT + (n / POINTS) * WIDTH, BASE - angle * YS];
    }

    /**
     * 곡선에서 가장 높이 올라간 지점의 좌표와 각도.
     *
     * @param key 곡선 이름
     * @returns { x, y, angle }
     */
    function peakOf(key) {
        var trace = TRACES[key], best = 0, i;
        for (i = 1; i < trace.length; i++) {
            if (trace[i] > trace[best]) best = i;
        }
        return {
            x: LEFT + ((best + 1) * DT / SECONDS) * WIDTH,
            y: BASE - trace[best] * YS,
            angle: trace[best]
        };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'PID 제어',
        aspect: 1.3,
        minW: 500,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '지금 단계의 응답' },
            { tone: 'calm', text: '이전 단계의 응답' },
            { tone: 'warn', text: '목표 90°' }
        ],

        /**
         * 위에는 목표 · 오차 · PID · 관절 · 센서를 한 줄로 잇고 센서 값이 오차로 되돌아가는 길을 얹는다. 아래에는 관절 각도 응답 곡선을 그려
         * 이전 단계의 곡선과 겹쳐 보이고, 가장 높이 올라간 점과 3.3° 남는 오차를 표시한다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, e, a, b, active, hot, rise, ly, shown, peak, ty;

            /**
             * 칸 이름에 맞춘 칸 반폭.
             *
             * @param n 칸 정의
             * @returns 반폭
             */
            function halfW(n) {
                return Math.max(36, k.textW(n[0], 11) / 2 + 12);
            }

            /**
             * 곡선을 처음부터 count번째 점까지 선으로 잇는다.
             *
             * @param key 곡선 이름
             * @param count 그릴 점 개수 (0~POINTS)
             * @param tone 선 색
             * @param op 선 투명도
             */
            function curve(key, count, tone, op) {
                var n, p, q;
                for (n = 1; n <= count; n++) {
                    p = point(key, n - 1);
                    q = point(key, n);
                    k.line(svg, {
                        x1: p[0], y1: p[1], x2: q[0], y2: q[1], tone: tone, w: 2, op: op
                    });
                }
            }

            ty = BASE - TARGET * YS;
            k.text(svg, {
                x: 0, y: TITLE_Y, text: '관절 각도 응답 (가로는 시간, 0~10초)', size: 10, bold: true
            });
            k.line(svg, {
                x1: LEFT, y1: BASE + 2, x2: LEFT + WIDTH, y2: BASE + 2, w: 1.5, op: 0.6
            });
            k.text(svg, {
                x: LEFT, y: BASE + 14, text: '0초', size: 9, anchor: 'middle', dim: true
            });
            k.text(svg, { x: LEFT + WIDTH, y: BASE + 14, text: '10초', size: 9, dim: true });
            k.line(svg, {
                x1: LEFT, y1: ty, x2: LEFT + WIDTH, y2: ty, tone: 'warn', w: 1.4, dash: '5 4'
            });
            k.text(svg, {
                x: LEFT - 8, y: ty, text: '90°', size: 9, anchor: 'end', tone: 'warn', bold: true
            });

            if (step.ghost) curve(step.ghost, POINTS, 'calm', 0.4);
            if (step.curve) {
                shown = prev && prev.curve === step.curve ? POINTS : Math.floor(k.ez(t) * POINTS);
                curve(step.curve, shown, 'accent', 1);
                if (step.peak && shown === POINTS) {
                    peak = peakOf(step.curve);
                    k.circle(svg, { cx: peak.x, cy: peak.y, r: 3, tone: 'warn', w: 1.5 });
                    k.text(svg, {
                        x: peak.x, y: peak.y - 12, text: '최대 ' + peak.angle.toFixed(1) + '°',
                        size: 9, bold: true, plate: true
                    });
                }
            }
            if (step.gap && shown === POINTS) {
                k.line(svg, { x1: 56, y1: 84, x2: 140, y2: 84, tone: 'warn', w: 1.4, dash: '5 4' });
                k.line(svg, { x1: 56, y1: 100, x2: 140, y2: 100, tone: 'accent', w: 2 });
                k.line(svg, { x1: 146, y1: 84, x2: 146, y2: 100, tone: 'bad', w: 2 });
                k.text(svg, {
                    x: 98, y: 73, text: '목표 90°', size: 9, tone: 'warn', bold: true, plate: true
                });
                k.text(svg, {
                    x: 98, y: 111, text: '멈춘 각도 86.7°', size: 9, bold: true, plate: true
                });
                k.text(svg, {
                    x: 152, y: 92, text: '3.3°', size: 9, anchor: 'start', tone: 'bad', bold: true
                });
            }
            if (step.note) {
                k.text(svg, {
                    x: 0, y: BASE + 34, text: step.note, size: 10, bold: true, tone: 'accent',
                    op: prev && prev.note === step.note ? 1 : k.ez(k.seg(t, 0.4, 0.9))
                });
            }

            ly = FEED_Y;
            active = JSON.stringify(step.edges).indexOf('[4,1]') >= 0;
            k.line(svg, {
                x1: NODES[4][1], y1: NODE_Y - 30, x2: NODES[4][1], y2: ly,
                tone: active ? 'accent' : 'calm',
                w: 1.5, dash: active ? null : '5 5', op: active ? 0.8 : 0.3
            });
            k.line(svg, {
                x1: NODES[4][1], y1: ly, x2: NODES[1][1], y2: ly, tone: active ? 'accent' : 'calm',
                w: 1.5, dash: active ? null : '5 5', op: active ? 0.8 : 0.3
            });
            k.link(svg, {
                x1: NODES[1][1], y1: ly, x2: NODES[1][1], y2: NODE_Y - 30,
                tone: active ? 'accent' : 'calm',
                op: active ? 0.8 : 0.3, dash: active ? null : '5 5', arrow: 'end'
            });
            k.text(svg, { x: 52, y: ly - 11, text: '측정값 되먹임', size: 9, dim: true });

            for (i = 0; i < ROUTES.length; i++) {
                e = ROUTES[i];
                active = JSON.stringify(step.edges).indexOf(JSON.stringify(e)) >= 0;
                a = NODES[e[0]];
                b = NODES[e[1]];
                k.link(svg, {
                    x1: a[1] + halfW(a) + 6, y1: NODE_Y, x2: b[1] - halfW(b) - 6, y2: NODE_Y,
                    tone: active ? 'accent' : 'calm', t: active ? k.ez(k.seg(t, 0.08, 0.92)) : null,
                    op: active ? 0.8 : 0.22, dash: active ? null : '5 5',
                    arrow: active ? 'end' : 'none'
                });
            }
            for (i = 0; i < NODES.length; i++) {
                hot = step.hot === i;
                rise = hot ? 8 * k.back(k.seg(t, 0.15, 0.85)) : 0;
                k.box(svg, {
                    cx: NODES[i][1], cy: NODE_Y, hw: halfW(NODES[i]), hh: 20, body: 28,
                    tone: hot ? 'accent' : 'calm', state: hot ? 'now' : 'done', rise: rise
                });
                k.text(svg, {
                    x: NODES[i][1], y: NODE_Y + 3 - rise, text: NODES[i][0], size: 11, bold: true
                });
                k.text(svg, {
                    x: NODES[i][1], y: NODE_Y + VALUE_DY, text: step.values[i], size: 9, wrap: 130,
                    plate: true, tone: hot ? 'accent' : null
                });
            }
        }
    });
})();
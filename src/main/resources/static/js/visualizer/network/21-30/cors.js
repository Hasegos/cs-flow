/**
 * CORS — 2.5D 시각화
 *
 * 페이지, 브라우저, API 서버를 세로 줄(생명선)로 세우고 오가는 요청과 응답을 위에서 아래로 쌓는다.
 * 출처 비교, 사전 요청, 응답 헤더 검사를 거쳐 브라우저가 응답 읽기를 허용하거나 막는 과정을 보여준다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NODES = [
        { name: 'PAGE', sub: 'app.example', x: -240 },
        { name: 'BROWSER', sub: '', x: 0 },
        { name: 'API', sub: 'api.example', x: 240 }
    ];

    var BOX_Y = -110, ROW0 = -30, ROW_H = 52, ROWS = 6;

    var EVENTS = [
        [1, 0, 1, 'fetch PUT', 'accent'],
        [1, 1, 2, 'OPTIONS 사전 요청', 'accent'],
        [1, 2, 1, '204 + Allow-*', 'ok'],
        [1, 1, 2, 'PUT /data', 'accent'],
        [1, 2, 1, '200 + Allow-Origin', 'ok'],
        [1, 1, 0, '본문 공개', 'ok'],
        [2, 0, 1, 'fetch + 쿠키', 'accent'],
        [2, 2, 1, 'Allow-Origin: *', 'bad'],
        [2, 1, 0, '읽기 차단', 'bad']
    ];

    var GOALS = [
        '다른 출처로 보내는 요청은 브라우저가 먼저 검사한다는 것',
        '서버가 허용 헤더를 보내야 브라우저가 응답을 읽게 해 준다는 것',
        '쿠키를 실은 요청에는 Origin * 를 쓸 수 없다는 것'
    ];

    var STEPS = [
        {
            key: 'step-0', name: '출처 비교', kind: '원리', goal: 0,
            title: '출처가 다르면 브라우저가 나섭니다',
            body: 'app.example 와 api.example 은 다른 출처입니다. 출처는 <code>scheme · host · port</code> 의 '
                + '조합이고, 하나라도 다르면 교차 출처 요청이라 브라우저가 CORS 규칙으로 검사합니다.',
            last: 0,
            note: 'app.example 와 api.example 는 다른 출처',
            hud: [
                ['출처', '서로 다름', 'warn'],
                ['사전 요청', '필요 여부 확인', ''],
                ['응답 읽기', '아직', '']
            ],
            deltas: [
                ['~', '교차 출처 요청 발생']
            ]
        },
        {
            key: 'step-1', name: '사전 요청', kind: '원리', goal: 0,
            title: '본 요청 전에 OPTIONS 로 묻습니다',
            body: 'JSON <code>PUT</code> 전에 브라우저가 <code>OPTIONS</code> 로 Origin · 요청 메서드 · 헤더를 '
                + '서버에 알리고 허락 여부를 묻습니다. 이를 사전 요청(preflight)이라 합니다.',
            last: 1, note: 'JSON PUT 은 먼저 OPTIONS 로 허락을 묻는다',
            hud: [
                ['사전 요청', '전송', 'warn'],
                ['묻는 것', 'Origin · PUT · 헤더', ''],
                ['응답 읽기', '아직', '']
            ],
            deltas: [
                ['+', 'OPTIONS 전송']
            ]
        },
        {
            key: 'step-2', name: '허용 응답', kind: '원리', goal: 0,
            title: '서버가 허용 목록을 답합니다',
            body: 'API 는 정확한 <code>Allow-Origin</code>, <code>Allow-Methods: PUT</code>, '
                + '<code>Allow-Headers: content-type</code> 을 담아 답합니다. 브라우저는 이 목록과 자기 요청을 비교합니다.',
            last: 2, note: '서버가 허용 목록을 돌려준다',
            hud: [
                ['사전 응답', '204 + 허용 목록', 'good'],
                ['비교', '일치', 'good'],
                ['응답 읽기', '아직', '']
            ],
            deltas: [
                ['+', '허용 목록 도착'],
                ['~', '브라우저가 목록과 비교']
            ]
        },
        {
            key: 'step-3', name: '실제 요청', kind: '원리', goal: 1,
            title: '정책이 맞으면 실제 요청을 보냅니다',
            body: '정책이 맞으면 브라우저가 실제 <code>PUT</code> 을 전송합니다. 허용되지 않은 메서드라면 전송하기 전에 멈춥니다.',
            last: 3, note: '허용되면 실제 PUT 을 보낸다',
            hud: [
                ['실제 요청', 'PUT /data', 'good'],
                ['사전 요청', '통과', 'good'],
                ['응답 읽기', '아직', '']
            ],
            deltas: [
                ['+', '실제 PUT 전송']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '단순 요청(GET 등)은 사전 요청 없이 곧바로 서버에 도착하고, 읽기만 막힐 수 있습니다.'
            }
        },
        {
            key: 'step-4', name: '응답 검사', kind: '원리', goal: 1,
            title: '응답에도 Allow-Origin 이 있어야 합니다',
            body: '실제 응답에도 <code>Allow-Origin</code> 이 있어야 브라우저가 스크립트에 본문을 공개합니다. '
                + '없으면 서버는 응답을 보냈어도 페이지는 읽지 못합니다.',
            last: 5, note: '응답에도 Allow-Origin 이 있어야 읽힌다',
            hud: [
                ['실제 응답', '200 + Allow-Origin', 'good'],
                ['응답 읽기', '허용', 'good'],
                ['검사하는 곳', '브라우저', '']
            ],
            deltas: [
                ['+', '본문이 스크립트에 공개됨']
            ]
        },
        {
            key: 'step-5', name: '자격 증명', kind: '함정', goal: 2,
            title: '쿠키를 실으면 Origin * 가 막힙니다',
            body: '<code>credentials: include</code> 요청은 정확한 Origin 과 <code>Allow-Credentials: '
                + 'true</code> 가 필요합니다. Origin 이 <code>*</code> 이면 브라우저가 읽기를 차단합니다.',
            last: 8, note: '쿠키 요청에 Origin * 는 차단된다',
            hud: [
                ['요청', 'credentials: include', ''],
                ['Allow-Origin', '*', 'bad'],
                ['응답 읽기', '차단', 'bad']
            ],
            deltas: [
                ['-', '* 는 쿠키 요청에 쓸 수 없다'],
                ['+', '정확한 Origin 으로 고친다']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: '개발 중 편하다고 * 를 쓰면 쿠키 요청에서 막힙니다. 정확한 Origin 을 적어야 합니다.'
            }
        },
        {
            key: 'summary', name: '정리', kind: '트레이드오프', goal: 2,
            title: 'CORS 는 브라우저의 읽기 정책입니다',
            body: 'CORS 는 브라우저의 응답 접근 정책입니다. 인증이나 방화벽이 아니며, 단순 요청은 서버에 도착한 뒤 읽기가 차단될 수도 있습니다.',
            last: 5, note: '읽기를 허용할지는 브라우저가 정한다',
            hud: [
                ['검사하는 곳', '브라우저', 'good'],
                ['서버의 역할', '허용 헤더 보내기', ''],
                ['보안 대체', '아님', 'warn']
            ],
            deltas: [
                ['~', '서버 접근 통제는 따로 필요']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '서버는 허용 목록을 알려 줄 뿐이고, 실제로 막고 푸는 것은 브라우저입니다.'
            },
            wide: true
        }
    ];

    /**
     * 메시지 i 가 놓이는 가로줄의 y 좌표.
     *
     * @param i 메시지 번호
     * @returns y 좌표
     */
    function rowY(i) {
        return ROW0 + (i - (EVENTS[i][0] === 1 ? 0 : 6)) * ROW_H;
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'CORS',
        pad: 16,
        aspect: 1.5,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '요청' },
            { tone: 'ok', text: '허용 응답' },
            { tone: 'bad', text: '차단' }
        ],

        /**
         * PAGE · BROWSER · API 의 생명선을 세우고, 이번 단계까지 오간 메시지를 위에서 아래로 쌓는다.
         * 가장 최근 메시지는 선이 그어지며 밝게, 앞선 메시지는 옅게 남는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i;
            var group = EVENTS[step.last][0];
            var latest = EVENTS[step.last];
            var endY = ROW0 + (ROWS - 1) * ROW_H + 24;

            NODES.forEach(function (n, c) {
                k.line(svg, {
                    x1: n.x, y1: BOX_Y + 58, x2: n.x, y2: endY, w: 1.2, dash: '4 5', op: 0.35
                });
                var on = c === latest[1] || c === latest[2];
                var rise = on ? 6 * k.ez(t) : 0;
                k.box(svg, {
                    cx: n.x, cy: BOX_Y, hw: Math.max(52, k.textW(n.name, 10) / 2 + 14), hh: 22,
                    body: 30,
                    tone: on ? 'accent' : 'calm', state: on ? 'now' : 'idle', rise: rise
                });
                k.text(svg, { x: n.x, y: BOX_Y - rise, text: n.name, size: 10, bold: true });
                if (n.sub) k.text(svg, { x: n.x, y: BOX_Y - 62, text: n.sub, size: 9, dim: true });
            });

            for (i = 0; i <= step.last; i++) {
                var e = EVENTS[i];
                if (e[0] !== group) continue;
                var y = rowY(i);
                var cur = i === step.last;
                var x1 = NODES[e[1]].x, x2 = NODES[e[2]].x;
                var dir = x2 > x1 ? 1 : -1;
                k.link(svg, {
                    x1: x1 + dir * 6, y1: y, x2: x2 - dir * 6, y2: y, arrow: 'end', head: 8,
                    tone: e[4],
                    w: cur ? 2.4 : 1.8, op: cur ? 1 : 0.55, dash: e[4] === 'ok' ? '6 5' : null,
                    t: cur ? k.ez(t) : undefined, ring: cur ? e[4] : undefined, ringR: 6
                });
                var label = k.text(svg, {
                    x: (x1 + x2) / 2, y: y - 18, text: e[3], size: 9.5, bold: cur,
                    tone: cur ? e[4] : undefined,
                    dim: !cur, plate: true, wrap: 220
                });
                if (cur) k.mark(label, 'label');
            }

            k.text(svg, {
                x: 0, y: endY + 34, text: step.note, size: 10.5, bold: true, tone: latest[4],
                plate: true, wrap: 620
            });
        }
    });
})();
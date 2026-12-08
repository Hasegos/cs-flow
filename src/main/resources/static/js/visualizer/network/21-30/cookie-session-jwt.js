/**
 * 쿠키·세션·JWT — 2.5D 시각화
 *
 * 브라우저, 앱 서버, 저장소를 가로로 놓는다. 로그인 뒤 세션 ID 쿠키로 서버 상태를 찾는 길과
 * 서명된 JWT 를 검증하는 길을 단계별 상태 값으로 비교한다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NODES = [
        { name: 'BROWSER', x: -175, y: 0 },
        { name: 'APP', x: 0, y: 0 },
        { name: 'STORE', x: 175, y: 0 }
    ];

    var LINKS = [
        [0, 1],
        [1, 2]
    ];

    var GOALS = [
        '서버가 세션을 저장하고 번호표를 쿠키로 보내는 과정',
        '세션 조회 방식과 서명된 토큰(JWT) 발급의 차이',
        'JWT 를 검증하는 항목과 쿠키 · 세션 · JWT 의 구분'
    ];

    var STEPS = [
        {
            key: 'step-0', name: '로그인', kind: '원리', goal: 0,
            title: '로그인',
            body: 'HTTPS 로그인 요청을 인증합니다. HTTP 자체는 요청 간 사용자를 기억하지 않습니다.',
            from: 0, to: 1, values: ['POST /login', '인증', '빈 저장소'], flow: 'HTTPS POST /login',
            hud: [
                ['현재', 'APP', ''],
                ['상태 저장', '없음', ''],
                ['요청에 실림', 'POST /login', '']
            ],
            wide: false
        },
        {
            key: 'step-1', name: '세션 저장', kind: '원리', goal: 0,
            title: '세션 저장',
            body: '서버는 난수 sid와 사용자kim의 대응을 서버 저장소에 기록합니다.',
            from: 1, to: 2, values: ['응답 대기', 'sid 발급', 'sid → kim'], flow: 'sid → kim 저장',
            hud: [
                ['현재', 'STORE', ''],
                ['상태 저장', '서버: sid → kim', ''],
                ['요청에 실림', '—', '']
            ],
            wide: false
        },
        {
            key: 'step-2', name: '쿠키 저장', kind: '원리', goal: 0,
            title: '쿠키 저장',
            body: 'Set-Cookie: sid=…; HttpOnly; Secure; SameSite=Lax로 번호표를 보냅니다.',
            from: 1, to: 0,
            values: ['쿠키 sid', 'Set-Cookie', '사용자 데이터'],
            flow: 'Set-Cookie: sid=…',
            hud: [
                ['현재', 'BROWSER', ''],
                ['상태 저장', '서버: sid → kim', ''],
                ['요청에 실림', 'Set-Cookie: sid', '']
            ],
            wide: false
        },
        {
            key: 'step-3', name: '세션 조회', kind: '원리', goal: 1,
            title: '세션 조회',
            body: '다음 요청의 Cookie에서 sid를 읽고 저장소를 조회합니다. 로그아웃은 서버의 대응을 무효화합니다.',
            from: 1, to: 2,
            values: ['Cookie: sid', 'GET /me', 'sid → kim'],
            flow: 'Cookie sid → 저장소 조회',
            hud: [
                ['현재', 'STORE', ''],
                ['상태 저장', '서버 저장소 조회', 'good'],
                ['요청에 실림', 'Cookie: sid', '']
            ],
            wide: false
        },
        {
            key: 'step-4', name: 'JWT 발급', kind: '원리', goal: 1,
            title: 'JWT 발급',
            body: '별도 방식은 header.payload.signature를 서명해 토큰으로 보냅니다. payload는 암호문이 아닙니다.',
            from: 1, to: 0, values: ['JWT 수신', '서명 생성', '필수 조회 없음'],
            flow: 'header.payload.signature',
            hud: [
                ['현재', 'BROWSER', ''],
                ['상태 저장', '서버 저장 없음 (서명 토큰)', ''],
                ['요청에 실림', '—', '']
            ],
            wide: false
        },
        {
            key: 'step-5', name: 'JWT 검증', kind: '원리', goal: 2,
            title: 'JWT 검증',
            body: 'Authorization: Bearer 토큰의 서명·허용 알고리즘·만료·발급자·대상을 검증합니다. 변조되면 거부합니다.',
            from: 0, to: 1,
            values: ['Bearer JWT', '서명·exp 검증', '즉시 폐기는 별도'],
            flow: 'Bearer JWT → 서명·만료 검증',
            hud: [
                ['현재', 'APP', ''],
                ['상태 저장', '서버 저장 없음', ''],
                ['요청에 실림', 'Authorization: Bearer', 'good']
            ],
            wide: false
        },
        {
            key: 'summary', name: '정리', kind: '원리', goal: 2,
            title: '정리',
            body: '쿠키는 전달·저장 수단, 세션은 서버 상태, JWT는 서명된 토큰 형식입니다. JWT도 쿠키로 보낼 수 있습니다.',
            from: 1, to: -1,
            values: ['쿠키 / Bearer', '검증 책임', '세션 상태'],
            flow: '',
            hud: [
                ['현재', 'APP', ''],
                ['상태 저장', '쿠키 · 세션 · JWT', ''],
                ['요청에 실림', '전달 · 상태 · 형식', '']
            ],
            wide: true
        }
    ];

    /**
     * 박스 반폭. 박스 안에는 이름만 들어가므로 이름 폭으로 정한다.
     *
     * @param k 그리기 도구
     * @param n 노드
     * @returns 박스 반폭
     */
    function nodeHw(k, n) {
        return Math.max(48, k.textW(n.name, 10) / 2 + 12);
    }

    /**
     * 두 노드를 옆면끼리 잇는 선의 끝점. 박스 이름을 가로지르지 않게 박스 몸통 높이로 잇는다.
     *
     * @param k 그리기 도구
     * @param a 출발 노드
     * @param b 도착 노드
     * @returns 점 두 개 { x1, y1, x2, y2 }
     */
    function sideEnds(k, a, b) {
        var dir = b.x >= a.x ? 1 : -1;
        return {
            x1: a.x + dir * nodeHw(k, a), y1: a.y + 14, x2: b.x - dir * nodeHw(k, b), y2: b.y + 14
        };
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '쿠키·세션·JWT',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '현재 처리' },
            { tone: 'calm', text: '참여자 · 저장 상태' }
        ],

        /**
         * BROWSER · APP · STORE 를 박스로 늘어놓고 인접한 것끼리 선으로 잇는다.
         * 단계의 from → to 구간에 전달 선과 흐름 라벨을 그리고, 박스 아래에 각자의 상태 값을 적는다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, n, a, b, o;
            for (i = 0; i < LINKS.length; i++) {
                o = sideEnds(k, NODES[LINKS[i][0]], NODES[LINKS[i][1]]);
                k.link(svg, {
                    x1: o.x1, y1: o.y1, x2: o.x2, y2: o.y2, tone: 'calm', op: 0.22, arrow: 'none'
                });
            }
            if (step.to >= 0) {
                o = sideEnds(k, NODES[step.from], NODES[step.to]);
                k.link(svg, {
                    x1: o.x1, y1: o.y1, x2: o.x2, y2: o.y2, tone: 'accent', t: k.ez(t),
                    ring: 'accent',
                    ringR: 7
                });
            }
            if (step.flow) {
                a = NODES[step.from];
                b = step.to >= 0 ? NODES[step.to] : a;
                var flowX = (a.x + b.x) / 2;
                var flowY = -80;
                var signal = k.text(svg, {
                    x: flowX, y: flowY, text: step.flow, size: 9, wrap: 240, plate: true,
                    tone: 'accent'
                });
                k.mark(signal, 'label');
            }
            for (i = 0; i < NODES.length; i++) {
                n = NODES[i];
                var active = i === (step.to >= 0 ? step.to : step.from);
                var changed = !prev || prev.values[i] !== step.values[i];
                var tone = active ? 'accent' : 'calm';
                var rise = active ? 7 * k.ez(t) : 0;
                var hw = nodeHw(k, n);
                k.box(svg, {
                    cx: n.x, cy: n.y, hw: hw, hh: 22, body: 30, tone: tone,
                    state: active ? 'now' : changed ? 'done' : 'idle', rise: rise
                });
                k.text(svg, { x: n.x, y: n.y - rise, text: n.name, size: 10, bold: true });
                var label = k.text(svg, {
                    x: n.x, y: n.y + 104, text: step.values[i], size: 10, wrap: 165, plate: true,
                    tone: tone
                });
                if (active || changed) k.mark(label, 'label');
            }
        }
    });
})();
/**
 * 포워드와 리버스 프록시 — 2.5D 시각화
 *
 * 클라이언트 · 프록시 · 백엔드 둘을 선으로 잇고, 클라이언트를 대신하는 포워드 프록시와
 * 백엔드 앞에 서는 리버스 프록시(TLS 종료, 부하 분산)가 요청을 넘기는 모습을 보인다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var HH = 28, BODY = 22, LABEL_DY = 92;

    var POS = [
        [-180, 0],
        [0, 0],
        [180, -85],
        [180, 85]
    ];

    var LINKS = [
        [0, 1],
        [1, 2],
        [1, 3]
    ];

    var NAMES_FW = ['내 PC', '포워드 프록시', '외부 서버 A', '외부 서버 B'];
    var NAMES_RV = ['사용자', '리버스 프록시', '백엔드 A', '백엔드 B'];
    var NAMES_ALL = ['클라이언트', '프록시', '서버 A', '서버 B'];

    var ZONES = {
        fw: { x: -255, y: -62, w: 360, h: 190, text: '클라이언트 편' },
        rv: { x: -105, y: -145, w: 357, h: 350, text: '서버 편' }
    };

    var GOALS = [
        '포워드 프록시는 클라이언트를 대신해 외부로 나간다는 것',
        '리버스 프록시는 서버를 대신해 요청을 받는다는 것',
        '누구를 대신하느냐가 두 프록시의 차이라는 것'
    ];

    var STEPS = [
        {
            key: 'step-0', name: '포워드 설정', kind: '원리', goal: 0,
            title: '포워드 설정',
            body: '포워드 프록시는 클라이언트의 대리인입니다. 클라이언트가 프록시를 지정합니다.',
            zone: 'fw', names: NAMES_FW, from: 0, to: 1, flow: '클라이언트가 프록시 지정',
            values: ['proxy:3128 설정', '클라이언트를 대신함', '', ''],
            hud: [
                ['대리 대상', '클라이언트', ''],
                ['프록시 위치', '클라이언트 편', ''],
                ['클라이언트 설정', 'proxy:3128', 'good']
            ],
            wide: true
        },
        {
            key: 'step-1', name: '대리 요청', kind: '원리', goal: 0,
            title: '대리 요청',
            body: '전체 URL을 받은 프록시가 정책 확인 후 외부 서버로 요청합니다.',
            zone: 'fw', names: NAMES_FW, from: 1, to: 2, flow: '전체 URL → 외부 요청',
            values: ['GET http://example.com', '외부 연결', '프록시 IP 수신', '대기'],
            hud: [
                ['대리 대상', '클라이언트', ''],
                ['서버가 보는 IP', '프록시 IP', ''],
                ['요청 형태', '전체 URL', '']
            ]
        },
        {
            key: 'step-2', name: '캐시·차단', kind: '원리', goal: 0,
            title: '캐시·차단',
            body: '응답을 캐시하고 유효한 재요청은 바로 반환합니다. 금지 도메인은 외부로 내보내지 않습니다.',
            zone: 'fw', names: NAMES_FW, from: 1, to: 0, flow: '캐시 HIT / 정책 차단',
            values: ['캐시 응답', 'HIT / 차단', '추가 요청 없음', '추가 요청 없음'],
            hud: [
                ['대리 대상', '클라이언트', ''],
                ['외부 요청', '없음', 'good'],
                ['금지 도메인', '차단', 'bad']
            ]
        },
        {
            key: 'step-3', name: '리버스 배치', kind: '원리', goal: 1,
            title: '리버스 배치',
            body: '별도 사례의 리버스 프록시는 서버 대리인입니다. 클라이언트는 서비스 주소만 압니다.',
            zone: 'rv', names: NAMES_RV, from: 0, to: 1, flow: '서비스 주소 → 프록시',
            values: ['서비스 도메인', '서버를 대신함', '사설 주소', '사설 주소'],
            hud: [
                ['대리 대상', '서버', ''],
                ['프록시 위치', '서버 편', ''],
                ['클라이언트가 아는 것', '서비스 주소', '']
            ]
        },
        {
            key: 'step-4', name: 'TLS 종료', kind: '원리', goal: 1,
            title: 'TLS 종료',
            body: '프록시가 인증서로 TLS를 끝맺고 A에 전달합니다. 원래 주소는 신뢰한 전달 헤더로 알릴 수 있습니다.',
            zone: 'rv', names: NAMES_RV, from: 1, to: 2, flow: 'TLS 종료 → 백엔드 A',
            values: ['HTTPS', 'TLS 종료', '요청1 처리', '대기'],
            hud: [
                ['대리 대상', '서버', ''],
                ['암호화 구간', '사용자 ~ 프록시', ''],
                ['받는 서버', '백엔드 A', 'good']
            ]
        },
        {
            key: 'step-5', name: '부하 분산', kind: '원리', goal: 2,
            title: '부하 분산',
            body: '다음 요청을 B로 보내고 응답은 같은 프록시를 통해 돌아옵니다.',
            zone: 'rv', names: NAMES_RV, from: 1, to: 3, flow: '다음 요청 → 백엔드 B',
            values: ['동일 서비스 주소', 'Round Robin', '요청1 완료', '요청2 처리'],
            hud: [
                ['대리 대상', '서버', ''],
                ['분산 방식', 'Round Robin', ''],
                ['받는 서버', '백엔드 B', 'good']
            ]
        },
        {
            key: 'summary', name: '정리', kind: '원리', goal: 2,
            title: '정리',
            body: '누구를 대신하느냐가 차이입니다. 포워드는 클라이언트, 리버스는 백엔드 구조를 가립니다.',
            zone: '', names: NAMES_ALL, from: 1, to: -1, flow: '',
            values: ['포워드: 지정 필요', '캐시·정책', '리버스: A', '리버스: B'],
            hud: [
                ['포워드', '클라이언트를 가림', ''],
                ['리버스', '서버를 가림', ''],
                ['공통', '중간에서 대신 처리', 'good']
            ],
            wide: true
        }
    ];

    /**
     * 선분의 양 끝을 상자 윗면(마름모) 가장자리까지 줄여 글자 밑으로 선이 지나지 않게 한다.
     *
     * @param a 시작 상자 번호
     * @param b 끝 상자 번호
     * @param hw 상자 반폭 목록
     * @returns [x1, y1, x2, y2]
     */
    function trimmed(a, b, hw) {
        var dx = POS[b][0] - POS[a][0], dy = POS[b][1] - POS[a][1];
        var len = Math.sqrt(dx * dx + dy * dy);
        var ux = dx / len, uy = dy / len;
        var ca = 1 / (Math.abs(ux) / hw[a] + Math.abs(uy) / HH) + 4;
        var cb = 1 / (Math.abs(ux) / hw[b] + Math.abs(uy) / HH) + 4;
        return [POS[a][0] + ux * ca, POS[a][1] + uy * ca, POS[b][0] - ux * cb, POS[b][1] - uy * cb];
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '포워드와 리버스 프록시',
        aspect: 1.35,
        minW: 460,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '현재 처리' },
            { tone: 'calm', text: '참여자 · 저장 상태' }
        ],

        /**
         * 클라이언트 · 프록시 · 백엔드 상자를 잇는 선 위로 요청을 보내고, 상자 아래에 각자의 처리 상태를 적는다.
         * 포워드 단계는 클라이언트 편, 리버스 단계는 서버 편을 바탕 판으로 묶어 프록시가 누구 쪽인지 보인다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var zone = ZONES[step.zone];
            if (zone) {
                k.cell(svg, {
                    x: zone.x, y: zone.y, w: zone.w, h: zone.h, r: 14, tone: 'accent', state: 'idle'
                });
                k.text(svg, {
                    x: zone.x + 14, y: zone.y + 16, anchor: 'start', text: zone.text,
                    size: 9, bold: true, tone: 'accent'
                });
            }
            var hws = step.names.map(function (name) {
                return Math.max(52, k.textW(name, 10) * 0.66 + 6);
            });
            LINKS.forEach(function (e) {
                var s = trimmed(e[0], e[1], hws);
                k.link(svg, {
                    x1: s[0], y1: s[1], x2: s[2], y2: s[3], tone: 'calm', op: 0.35, arrow: 'none'
                });
            });
            if (step.to >= 0) {
                var m = trimmed(step.from, step.to, hws);
                k.link(svg, {
                    x1: m[0], y1: m[1], x2: m[2], y2: m[3], tone: 'accent', t: k.ez(t),
                    ring: 'accent', ringR: 7
                });
            }
            if (step.flow) {
                k.mark(k.text(svg, {
                    x: 0, y: -182, text: step.flow, size: 10, bold: true, tone: 'accent',
                    plate: true
                }), 'label');
            }
            step.names.forEach(function (name, i) {
                var p = POS[i];
                var active = i === (step.to >= 0 ? step.to : step.from);
                var changed = !prev || prev.values[i] !== step.values[i];
                var tone = active ? 'accent' : 'calm';
                var rise = active ? 7 * k.ez(t) : 0;
                k.box(svg, {
                    cx: p[0], cy: p[1], hw: hws[i], hh: HH, body: BODY, tone: tone,
                    state: active ? 'now' : (changed ? 'done' : 'idle'), rise: rise
                });
                k.text(svg, { x: p[0], y: p[1] - rise, text: name, size: 10, bold: true });
                if (step.values[i]) {
                    var label = k.text(svg, {
                        x: p[0], y: p[1] + LABEL_DY, text: step.values[i], size: 10, wrap: 150,
                        plate: true, tone: tone
                    });
                    if (active || changed) k.mark(label, 'label');
                }
            });
        }
    });
})();
/**
 * OAuth 2.0 — 2.5D 시각화
 *
 * 위에는 앱 · 사용자 · 인가 서버 · 리소스 서버 네 원 사이로 요청과 응답이 오가는 길을, 아래에는 액세스 토큰의
 * 수명 그래프를 그린다. 인가 코드 방식의 인가 요청, 로그인과 동의, 인가 코드, 토큰 교환, API 호출, 토큰 갱신,
 * PKCE가 코드 가로채기를 막는 장면까지 차례로 따라간다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var R = 22,
        ACTOR_Y = -62,
        UP_Y = -104,
        DOWN_Y = -20,
        DOWN2_Y = -6,
        NOTE_Y = 44,
        APP = -200,
        USER = -68,
        AUTH = 68,
        RES = 200;
    var NODES = [
        { x: APP, name: ['앱', ''], tone: 'accent' },
        { x: USER, name: ['사용자', ''], tone: 'calm' },
        { x: AUTH, name: ['인가', '서버'], tone: 'ok' },
        { x: RES, name: ['리소스', '서버'], tone: 'ok' }
    ];
    var ATTACKER = { x: USER, y: 8, r: 13 };

    var TL_TITLE_Y = 68,
        TL_REFRESH_Y = 100,
        TL_ACCESS_Y = 124,
        TL_AXIS_Y = 146,
        TL_LABEL_Y = 160,
        TL_NOTE_Y = 182,
        TL_X0 = -150,
        TL_PER_MIN = 5.5;
    var TL_FROM_STEP = [3, 4, 5];

    /**
     * 시간(분)을 타임라인의 가로 좌표로 바꾼다.
     *
     * @param m 분
     * @returns 가로 좌표
     */
    function tx(m) {
        return TL_X0 + m * TL_PER_MIN;
    }

    /**
     * 이웃한 두 원 사이를 잇는 직선 경로를 만든다.
     *
     * @param a 시작 원의 가로 좌표
     * @param b 끝 원의 가로 좌표
     * @param off 세로로 비킬 거리
     * @returns 경로 { pts, lx, ly, anchor }
     */
    function hop(a, b, off) {
        var dir = b > a ? 1 : -1;
        return {
            pts: [[a + dir * R, ACTOR_Y + off], [b - dir * (R + 4), ACTOR_Y + off]],
            lx: (a + b) / 2, ly: ACTOR_Y + off - 10, anchor: 'middle'
        };
    }

    /**
     * 원 위쪽으로 돌아가는 경로를 만든다.
     *
     * @param a 시작 원의 가로 좌표
     * @param b 끝 원의 가로 좌표
     * @returns 경로 { pts, lx, ly, anchor }
     */
    function arch(a, b) {
        return {
            pts: [[a, ACTOR_Y - R], [a, UP_Y], [b, UP_Y], [b, ACTOR_Y - R - 4]],
            lx: (a + b) / 2, ly: UP_Y - 8, anchor: 'middle'
        };
    }

    /**
     * 원 아래쪽으로 돌아가는 경로를 만든다.
     *
     * @param a 시작 원의 가로 좌표
     * @param b 끝 원의 가로 좌표
     * @param y 아래로 내려가는 높이
     * @param lx 글자의 가로 좌표 (없으면 가운데)
     * @param above 글자를 선 위에 쓸지 여부 (기본은 선 아래)
     * @returns 경로 { pts, lx, ly, anchor }
     */
    function under(a, b, y, lx, above) {
        return {
            pts: [[a, ACTOR_Y + R], [a, y], [b, y], [b, ACTOR_Y + R + 4]],
            lx: lx === undefined ? (a + b) / 2 : lx, ly: above ? y - 6 : y + 12, anchor: 'middle'
        };
    }

    /**
     * 경로에 시간 구간, 색, 글자를 붙여 움직임 하나를 만든다.
     *
     * @param path hop · arch · under가 돌려준 경로
     * @param from 단계 진행도에서 그려지기 시작하는 값
     * @param to 다 그려지는 값
     * @param tone 색
     * @param label 점 옆에 쓸 글자
     * @returns 움직임
     */
    function move(path, from, to, tone, label) {
        return {
            pts: path.pts, lx: path.lx, ly: path.ly, anchor: path.anchor, from: from, to: to,
            tone: tone, label: label
        };
    }

    var LEAK = {
        pts: [[USER, ACTOR_Y + R], [USER, ATTACKER.y - ATTACKER.r - 4]],
        lx: USER - 8, ly: -20, anchor: 'end'
    };
    var ATTACK = {
        pts: [[USER + 12, ATTACKER.y - 6], [AUTH - 10, ACTOR_Y + R + 4]],
        lx: 12, ly: 8, anchor: 'middle'
    };

    var GOALS = [
        '인가 코드를 받기까지의 흐름',
        '토큰을 받고 쓰고 갱신하는 법',
        'PKCE가 코드 가로채기를 막는 이유'
    ];

    var STEPS = [
        {
            key: 'request', name: '요청', kind: '원리', goal: 0,
            title: '앱이 사용자를 인가 서버로 보낸다',
            body: '앱은 사용자를 인가 서버의 로그인 주소로 리다이렉트합니다. 요청에는 앱을 알아보는 '
                + 'client_id, 돌아올 주소 redirect_uri, 원하는 권한 scope, 요청을 묶는 state, 그리고 PKCE의 '
                + 'code_challenge가 들어갑니다. code_challenge는 앱이 만든 비밀값 code_verifier의 해시입니다.',
            moves: [
                move(hop(APP, USER, 0), 0, 0.45, 'accent', '인가 요청'),
                move(hop(USER, AUTH, 0), 0.5, 0.95, 'accent', 'challenge')
            ],
            note: '앱이 사용자를 인가 서버로 보낸다',
            hud: [['앱이 보냄', 'challenge', ''], ['앱이 보관', 'verifier', 'good'], ['경로', '리다이렉트', '']]
        },
        {
            key: 'consent', name: '동의', kind: '원리', goal: 0,
            title: '사용자가 로그인하고 동의한다',
            body: '사용자는 인가 서버의 화면에서 직접 로그인하고, 앱이 요청한 권한을 허락할지 정합니다. '
                + '비밀번호는 인가 서버에만 입력하므로 앱은 사용자의 비밀번호를 알지 못합니다. '
                + '이것이 OAuth가 해결하려는 문제입니다.',
            moves: [move(hop(USER, AUTH, 0), 0, 0.9, 'ok', '로그인')],
            note: '사용자가 로그인하고 권한에 동의한다',
            hud: [['사용자', '로그인 · 동의', ''], ['비밀번호', '앱이 모름', 'good'], ['앱이 가진 것', '아직 없음', 'warn']]
        },
        {
            key: 'code', name: '코드', kind: '원리', goal: 0,
            title: '일회용 인가 코드가 돌아온다',
            body: '인가 서버는 사용자를 redirect_uri로 돌려보내며 주소에 인가 코드(code)와 state를 붙입니다. '
                + '앱은 state가 처음 보낸 값과 같은지 확인합니다. code는 토큰이 아니라 토큰과 바꿀 수 있는 '
                + '표이고, RFC 6749는 수명을 최대 10분으로 짧게 하고 한 번만 쓰게 하라고 권고합니다.',
            moves: [
                move(hop(AUTH, USER, 0), 0, 0.45, 'ok', 'code'),
                move(hop(USER, APP, 0), 0.5, 0.95, 'ok', 'code + state')
            ],
            note: '일회용 code가 앱으로 돌아온다',
            hud: [
                ['받은 값', 'code · state', 'good'],
                ['code 수명', '최대 10분', ''],
                ['사용 횟수', '한 번', 'warn']
            ]
        },
        {
            key: 'token', name: '교환', kind: '원리', goal: 1,
            title: 'code를 토큰으로 바꾼다',
            body: '앱 서버가 인가 서버의 토큰 엔드포인트에 code와 code_verifier를 직접 보냅니다. 인가 '
                + '서버는 verifier를 해시해 처음 받은 challenge와 같은지 확인한 뒤 액세스 토큰과 리프레시 '
                + '토큰을 발급합니다. 토큰은 브라우저를 거치지 않고 서버끼리 주고받습니다.',
            moves: [
                move(arch(APP, AUTH), 0, 0.5, 'accent', 'code + verifier'),
                move(under(AUTH, APP, DOWN_Y), 0.5, 1, 'ok', 'access · refresh')
            ],
            note: 'code + verifier를 보내 토큰을 받는다',
            hud: [
                ['보낸 값', 'code + verifier', ''],
                ['검증', 'SHA-256 일치', 'good'],
                ['받은 값', 'access · refresh', 'good']
            ]
        },
        {
            key: 'api', name: '호출', kind: '원리', goal: 1,
            title: '액세스 토큰으로 자원을 요청한다',
            body: '앱은 리소스 서버를 호출할 때 Authorization 헤더에 Bearer 토큰으로 액세스 토큰을 '
                + '싣습니다. 리소스 서버는 토큰이 유효하고 요청한 권한(scope)이 맞는지 확인한 뒤 사용자의 '
                + '자원을 돌려줍니다. 이 과정에 사용자의 비밀번호는 등장하지 않습니다.',
            moves: [
                move(arch(APP, RES), 0, 0.5, 'accent', 'Bearer 토큰'),
                move(under(RES, APP, DOWN_Y), 0.5, 1, 'ok', '200 · 데이터')
            ],
            note: '토큰을 Bearer로 실어 자원을 요청한다',
            hud: [['헤더', 'Bearer 토큰', ''], ['확인하는 쪽', '리소스 서버', ''], ['결과', '200 OK', 'good']]
        },
        {
            key: 'refresh', name: '갱신', kind: '원리', goal: 1,
            title: '만료되면 리프레시 토큰으로 갱신한다',
            body: '액세스 토큰은 수명이 짧아서 만료되면 리소스 서버가 401로 거부합니다. 앱은 사용자를 '
                + '다시 로그인시키지 않고 리프레시 토큰을 인가 서버에 보내 새 액세스 토큰을 받습니다. '
                + '수명이 짧은 토큰을 자주 쓰고 수명이 긴 토큰은 갱신에만 쓰는 구조입니다.',
            moves: [
                move(under(RES, APP, DOWN2_Y, RES - 40), 0, 0.3, 'bad', '401 만료'),
                move(arch(APP, AUTH), 0.3, 0.65, 'accent', 'refresh token'),
                move(under(AUTH, APP, DOWN_Y, undefined, true), 0.65, 1, 'ok', '새 access')
            ],
            note: '만료되면 refresh token으로 새로 받는다',
            hud: [
                ['access', '만료 → 401', 'bad'],
                ['갱신', 'refresh token', ''],
                ['결과', '새 access', 'good']
            ]
        },
        {
            key: 'attack', name: '가로채기', kind: '함정', goal: 2,
            title: 'PKCE가 없다면 코드가 곧 토큰이다',
            body: '인가 코드는 브라우저와 리다이렉트를 거치므로 악성 앱이나 중간 경로에서 가로챌 수 있습니다. '
                + 'PKCE가 없으면 코드만으로 토큰을 받을 수 있지만, PKCE가 있으면 인가 서버가 verifier의 '
                + '해시를 확인하므로 앱만 아는 verifier를 모르는 공격자의 요청은 거부됩니다.',
            attack: true,
            moves: [
                move(LEAK, 0, 0.4, 'bad', 'code 가로챔'),
                move(ATTACK, 0.45, 0.9, 'bad', 'code만 보냄')
            ],
            note: 'verifier를 몰라서 가로챈 code는 쓸모없다',
            hud: [
                ['공격자가 가진 것', 'code만', 'bad'],
                ['없는 것', 'code_verifier', 'warn'],
                ['결과', '거부', 'good']
            ]
        },
        {
            key: 'summary', name: '정리', kind: '트레이드오프', goal: 2,
            title: '인가 코드 + PKCE가 기본이다',
            body: 'RFC 9700은 인가 서버가 PKCE를 지원해야 한다고 요구하고, 토큰을 인가 응답에 바로 실어 '
                + '주는 implicit 방식은 쓰지 말라고 권고합니다. 사용자의 비밀번호를 앱이 받는 방식은 '
                + '쓰면 안 됩니다. 수명이 짧은 액세스 토큰과 갱신용 리프레시 토큰의 조합이 표준 흐름입니다.',
            moves: [],
            note: '인가 코드 + PKCE가 기본이다',
            hud: [
                ['권장', 'code + PKCE', 'good'],
                ['쓰면 안 됨', '비밀번호 방식', 'bad'],
                ['피할 것', 'implicit', 'warn']
            ]
        }
    ];

    /**
     * 점 둘 사이의 거리를 잰다.
     *
     * @param a 앞 점 [x, y]
     * @param b 뒤 점 [x, y]
     * @returns 거리
     */
    function dist(a, b) {
        var dx = b[0] - a[0], dy = b[1] - a[1];
        return Math.sqrt(dx * dx + dy * dy);
    }

    /**
     * 경로를 진행도 p만큼 선과 화살표로 그리고 글자를 붙인다.
     *
     * @param svg 그릴 SVG 루트
     * @param k 그리기 도구
     * @param m 움직임
     * @param p 진행도 (0~1)
     */
    function drawMove(svg, k, m, p) {
        var pts = m.pts, total = 0, i, len, a, b, left, tt;
        if (p <= 0.01) return;
        for (i = 1; i < pts.length; i++) total += dist(pts[i - 1], pts[i]);
        left = total * p;
        for (i = 1; i < pts.length && left > 0; i++) {
            a = pts[i - 1];
            b = pts[i];
            len = dist(a, b);
            tt = Math.min(1, left / len);
            k.link(svg, {
                x1: a[0], y1: a[1], x2: b[0], y2: b[1], tone: m.tone, t: tt, op: 0.85,
                arrow: i === pts.length - 1 ? 'end' : 'none'
            });
            left -= len;
        }
        k.text(svg, {
            x: m.lx, y: m.ly, text: m.label, size: 9, bold: true, tone: m.tone, anchor: m.anchor,
            op: Math.min(1, p * 3)
        });
    }

    /**
     * 아래 그래프: 액세스 토큰의 유효 구간과 API 호출 결과를 시간 순서로 그린다.
     *
     * @param svg 그릴 SVG 루트
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구
     * @param idx 지금 단계 번호
     */
    function drawTimeline(svg, prev, t, k, idx) {
        var i, m, e, now, was, bars = [[0, 15, 3], [20, 35, 5]];
        k.text(svg, { x: 0, y: TL_TITLE_Y, text: '액세스 토큰의 유효 구간(예시)', size: 10, bold: true });
        k.text(svg, {
            x: TL_X0 - 6, y: TL_REFRESH_Y + 3, text: 'refresh', size: 9, anchor: 'end',
            tone: 'accent', bold: true
        });
        k.text(svg, {
            x: TL_X0 - 6, y: TL_ACCESS_Y + 3, text: 'access', size: 9, anchor: 'end', tone: 'ok',
            bold: true
        });
        k.line(svg, { x1: TL_X0, y1: TL_AXIS_Y, x2: tx(60), y2: TL_AXIS_Y, w: 1.5, op: 0.6 });
        for (m = 0; m <= 60; m += 15) {
            k.text(svg, { x: tx(m), y: TL_LABEL_Y, text: m + '분', size: 9, dim: true });
        }
        k.text(svg, {
            x: 0, y: TL_NOTE_Y, text: '15분은 예시 값, 실제 수명은 서비스마다 다르다', size: 9, dim: true
        });
        now = idx >= TL_FROM_STEP[0];
        if (!now) return;
        was = prev && idx - 1 >= TL_FROM_STEP[0];
        e = was ? 1 : k.ez(t);
        k.link(svg, {
            x1: tx(0), y1: TL_REFRESH_Y, x2: tx(60), y2: TL_REFRESH_Y, tone: 'accent', op: 0.8,
            arrow: 'end', t: e
        });
        k.text(svg, {
            x: tx(60) - 4, y: TL_REFRESH_Y - 9, text: '수명이 길다', size: 9, anchor: 'end',
            tone: 'accent', op: e
        });
        for (i = 0; i < bars.length; i++) {
            if (idx < bars[i][2]) continue;
            e = prev && idx - 1 >= bars[i][2] ? 1 : k.ez(t);
            k.line(svg, {
                x1: tx(bars[i][0]), y1: TL_ACCESS_Y, y2: TL_ACCESS_Y, w: 12, tone: 'ok', op: 0.85,
                x2: k.lerp(tx(bars[i][0]), tx(bars[i][1]), e)
            });
        }
        if (idx >= 4) {
            e = prev && idx - 1 >= 4 ? 1 : k.ez(t);
            k.circle(svg, { cx: tx(5), cy: TL_ACCESS_Y, r: 4.5, tone: 'accent', w: 2, op: e });
            k.text(svg, {
                x: tx(5), y: TL_ACCESS_Y - 12, text: '200', size: 8, bold: true, tone: 'accent',
                op: e
            });
        }
        if (idx >= 5) {
            e = prev && idx - 1 >= 5 ? 1 : k.ez(t);
            k.circle(svg, { cx: tx(20), cy: TL_ACCESS_Y, r: 4.5, tone: 'bad', w: 2, op: e });
            k.text(svg, {
                x: tx(20), y: TL_ACCESS_Y - 12, text: '401', size: 8, bold: true, tone: 'bad', op: e
            });
        }
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'OAuth 2.0',
        aspect: 1.3,
        minW: 500,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '요청' },
            { tone: 'ok', text: '응답' },
            { tone: 'bad', text: '거부 · 공격' }
        ],

        /**
         * 위에는 네 원과 요청 · 응답이 지나가는 길을 그리고, 아래에는 액세스 토큰의 유효 구간 그래프를 그린다.
         * 길은 단계 안에서 차례대로 그려지고, 가로채기 단계에서는 거부한 인가 서버에 파문이 인다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var idx = STEPS.indexOf(step), i, n, p;

            for (i = 0; i < step.moves.length; i++) {
                p = prev ? k.ez(k.seg(t, step.moves[i].from, step.moves[i].to)) : 1;
                drawMove(svg, k, step.moves[i], p);
            }

            for (i = 0; i < NODES.length; i++) {
                n = NODES[i];
                k.circle(svg, { cx: n.x, cy: ACTOR_Y, r: R, tone: n.tone, w: 2 });
                if (n.name[1]) {
                    k.text(svg, { x: n.x, y: ACTOR_Y - 1, text: n.name[0], size: 9, bold: true });
                    k.text(svg, { x: n.x, y: ACTOR_Y + 10, text: n.name[1], size: 9, bold: true });
                } else {
                    k.text(svg, { x: n.x, y: ACTOR_Y + 4, text: n.name[0], size: 10, bold: true });
                }
            }

            if (step.attack) {
                k.circle(svg, {
                    cx: ATTACKER.x, cy: ATTACKER.y, r: ATTACKER.r, tone: 'bad', w: 2,
                    op: prev && prev.attack ? 1 : k.ez(t)
                });
                k.text(svg, {
                    x: ATTACKER.x, y: ATTACKER.y + 3, text: '공격자', size: 8, bold: true, tone: 'bad',
                    op: prev && prev.attack ? 1 : k.ez(t)
                });
                if (prev && t > 0.9) {
                    k.fx(svg, { kind: 'burst', cx: AUTH, cy: ACTOR_Y, r: R + 8, tone: 'bad' });
                }
            }

            if (step.key === 'summary') {
                k.text(svg, {
                    x: 0, y: UP_Y - 18, text: '권장: 인가 코드 + PKCE', size: 10, bold: true, tone: 'ok'
                });
                k.text(svg, {
                    x: 0, y: UP_Y, text: '쓰면 안 됨: 비밀번호 방식 · implicit은 비권장', size: 10,
                    bold: true, tone: 'bad'
                });
            }

            k.text(svg, {
                x: 0, y: NOTE_Y, text: step.note, size: 10, bold: true,
                tone: step.attack ? 'bad' : 'accent',
                op: prev && prev.note === step.note ? 1 : k.ez(k.seg(t, 0.4, 0.9))
            });

            drawTimeline(svg, prev, t, k, idx);
        }
    });
})();
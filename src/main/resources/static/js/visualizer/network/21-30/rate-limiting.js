/**
 * 처리율 제한 — 2.5D 시각화
 *
 * 가운데 버킷에 토큰 다섯 칸을 쌓고, 왼쪽에서 온 요청이 토큰을 하나씩 가져가며 서버로 간다. 토큰이 없으면
 * 왼쪽에 남아 429 가 된다. 뒤에서 같은 요청 흐름을 고정 윈도와 시간 축 위에서 견준다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var CAP = 5, CHIP_W = 56, CHIP_H = 22;

    var GOALS = [
        '토큰을 하나 가져가야 요청이 통과한다는 것',
        '토큰이 없으면 429 로 거절하는 것',
        '용량과 채우는 속도가 각각 정하는 것',
        '고정 윈도가 경계에서 두 배 가까이 통과시키는 이유'
    ];

    var STEPS = [
        {
            key: 'full', name: '가득 찬 버킷', kind: '원리', goal: 0,
            title: '토큰 다섯 개로 시작합니다',
            body: '버킷은 토큰을 최대 <code>5</code>개 담고, 1초에 <code>1</code>개씩 다시 채워집니다. 요청 하나는 토큰 '
                + '하나를 가져가야 서버로 갈 수 있습니다.',
            view: 'flow', time: 't = 0초', before: 5, after: 5, reqs: [],
            hud: [
                ['남은 토큰', '5 / 5', 'good'],
                ['통과', '0', ''],
                ['거절 429', '0', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '제한하는 대상은 서버가 아니라 한 사용자나 한 API 키가 보내는 속도입니다.'
            }
        },
        {
            key: 'burst', name: '요청 3개', kind: '원리', goal: 0,
            title: '한꺼번에 온 3개가 모두 통과합니다',
            body: '토큰이 <code>5</code>개 있으니 요청 <code>3</code>개는 기다리지 않고 지나갑니다. 남은 토큰은 '
                + '<code>2</code>개입니다.',
            view: 'flow', time: 't = 0초', before: 5, after: 2, reqs: [1, 1, 1],
            hud: [
                ['남은 토큰', '2 / 5', ''],
                ['통과', '3', 'good'],
                ['거절 429', '0', '']
            ],
            deltas: [
                ['-', '토큰 3개 사용'],
                ['+', '요청 3개 통과']
            ]
        },
        {
            key: 'empty', name: '토큰 바닥', kind: '함정', goal: 1,
            title: '바로 4개가 더 오면 2개는 거절됩니다',
            body: '앞의 <code>2</code>개가 남은 토큰을 가져가면 버킷이 빕니다. 나머지 <code>2</code>개는 서버에 닿지 않고 '
                + '<code>429 Too Many Requests</code> 를 받습니다.',
            view: 'flow', time: 't = 0초', before: 2, after: 0, reqs: [1, 1, 0, 0],
            hud: [
                ['남은 토큰', '0 / 5', 'bad'],
                ['통과', '5', ''],
                ['거절 429', '2', 'bad']
            ],
            deltas: [
                ['+', '요청 2개 통과'],
                ['-', '요청 2개 거절']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: '응답에 Retry-After 헤더를 실으면 클라이언트가 언제 다시 보낼지 알 수 있습니다.'
            }
        },
        {
            key: 'refill', name: '2초 뒤', kind: '원리', goal: 2,
            title: '시간이 지나면 토큰이 돌아옵니다',
            body: '2초가 지나 토큰 <code>2</code>개가 다시 찼습니다. 타이머를 돌리지 않아도 됩니다. 다음 요청이 왔을 때 '
                + '지난 시간만큼 더하면 같은 결과가 납니다.',
            view: 'flow', time: 't = 2초', before: 0, after: 2, reqs: [],
            hud: [
                ['남은 토큰', '2 / 5', ''],
                ['통과', '5', ''],
                ['거절 429', '2', '']
            ],
            deltas: [
                ['+', '토큰 2개 충전']
            ]
        },
        {
            key: 'retry', name: '다시 보내기', kind: '원리', goal: 2,
            title: '거절됐던 요청을 다시 보냅니다',
            body: '이번에는 토큰이 있어서 통과합니다. 남은 토큰은 <code>1</code>개입니다.',
            view: 'flow', time: 't = 2초', before: 2, after: 1, reqs: [1],
            hud: [
                ['남은 토큰', '1 / 5', ''],
                ['통과', '6', 'good'],
                ['거절 429', '2', '']
            ],
            deltas: [
                ['-', '토큰 1개 사용'],
                ['+', '요청 1개 통과']
            ]
        },
        {
            key: 'cap', name: '긴 휴식', kind: '트레이드오프', goal: 2,
            title: '오래 쉬어도 5개를 넘지 않습니다',
            body: '10초를 쉬면 <code>10</code>개가 더 생길 시간이지만 버킷에는 <code>5</code>개까지만 담깁니다. 용량이 곧 '
                + '한 번에 몰아서 보낼 수 있는 최대치입니다.',
            view: 'flow', time: 't = 12초', before: 1, after: 5, reqs: [], note: '넘치는 토큰은 버림',
            hud: [
                ['남은 토큰', '5 / 5', 'good'],
                ['통과', '6', ''],
                ['거절 429', '2', '']
            ],
            deltas: [
                ['+', '토큰 4개 충전'],
                ['~', '남는 시간은 쌓이지 않음']
            ]
        },
        {
            key: 'window', name: '고정 윈도 비교', kind: '함정', goal: 3,
            title: '구간 경계에서 10개가 지나갑니다',
            body: '고정 윈도는 5초 구간마다 <code>5</code>개를 세고 구간이 바뀌면 0 으로 돌립니다. <code>4.5</code>초에 '
                + '5개, <code>5.5</code>초에 5개를 보내면 1초 사이에 10개가 통과합니다. 같은 요청을 토큰 버킷에 보내면 '
                + '6개만 통과합니다.',
            view: 'window',
            hud: [
                ['고정 윈도', '10개', 'bad'],
                ['토큰 버킷', '6개', 'good'],
                ['걸린 시간', '1초', '']
            ],
            callout: {
                kind: 'warn',
                title: '주의',
                body: '슬라이딩 윈도는 지금 시각에서 거꾸로 5초를 세어 이 틈을 없앱니다. 대신 기록할 것이 늘어납니다.'
            }
        },
        {
            key: 'summary', name: '정리', kind: '정리', goal: 3,
            title: '정할 값은 두 가지입니다',
            body: '<code>용량</code>은 순간적으로 몰리는 요청을 얼마나 받아 줄지, <code>채우는 속도</code>는 길게 보아 '
                + '초당 몇 개를 받을지 정합니다.',
            view: 'summary',
            hud: [
                ['용량', '5', ''],
                ['채우는 속도', '1개/초', ''],
                ['거절 응답', '429', '']
            ],
            deltas: [
                ['~', '용량은 순간 최대'],
                ['~', '속도는 평균']
            ]
        }
    ];

    /**
     * 토큰 다섯 칸 버킷과 위에서 채우는 화살표를 그린다.
     *
     * @param svg 그릴 부모 요소
     * @param k 그리기 도구 묶음(kit)
     * @param count 지금 담긴 토큰 수
     */
    function drawBucket(svg, k, count) {
        k.link(svg, { x1: 0, y1: -118, x2: 0, y2: -84, tone: 'ok', w: 2, head: 8 });
        k.text(svg, { x: 12, y: -104, anchor: 'start', text: '1초에 1개 채움', size: 10 });
        for (var i = 0; i < CAP; i++) {
            var y = 34 - i * 28;
            var filled = i < count;
            k.cell(svg, {
                x: -52, y: y, w: 104, h: 24, r: 6, tone: filled ? 'ok' : 'calm', state: filled ? 'now' : 'idle'
            });
            if (filled) k.text(svg, { x: 0, y: y + 13, text: '토큰', size: 9.5, bold: true });
        }
        k.text(svg, { x: 0, y: 76, text: '토큰 버킷 (용량 5)', size: 10, bold: true });
    }

    /**
     * 요청 하나를 이름이 적힌 칸으로 그린다.
     *
     * @param svg 그릴 부모 요소
     * @param k 그리기 도구 묶음(kit)
     * @param x 왼쪽 x
     * @param y 위 y
     * @param label 칸에 적을 글
     * @param tone 색 톤
     */
    function drawChip(svg, k, x, y, label, tone) {
        k.cell(svg, { x: x, y: y, w: CHIP_W, h: CHIP_H, tone: tone, state: 'now' });
        k.text(svg, { x: x + CHIP_W / 2, y: y + CHIP_H / 2 + 1, text: label, size: 10, bold: true });
    }

    /**
     * 버킷, 서버, 이번 단계의 요청을 그린다. 통과하는 요청은 서버 아래로 옮겨 가고 거절된 요청은 왼쪽에 남는다.
     *
     * @param svg 그릴 부모 요소
     * @param step 지금 단계
     * @param t 진행도 (0~1)
     * @param k 그리기 도구 묶음(kit)
     */
    function drawFlow(svg, step, t, k) {
        var moves = step.reqs.map(function (ok, i) {
            return { ok: ok, p: k.ez(k.seg(t, 0.15 + i * 0.1, 0.55 + i * 0.1)) };
        });
        var used = moves.filter(function (m) {
            return m.ok && m.p > 0.5;
        }).length;
        var filled = Math.round(k.ez(k.seg(t, 0.2, 0.8)) * (step.after - step.before));

        drawBucket(svg, k, moves.length ? step.before - used : step.before + filled);
        k.box(svg, { cx: 200, cy: -20, hw: 52, hh: 24, body: 28, tone: 'accent', state: 'done' });
        k.text(svg, { x: 200, y: 19, text: '서버', size: 11, bold: true });
        k.text(svg, { x: -236, y: -90, anchor: 'start', text: step.time, size: 11, bold: true });
        if (step.note) k.text(svg, { x: 62, y: -66, anchor: 'start', text: step.note, size: 10, tone: 'warn' });

        var passed = 0;
        moves.forEach(function (m, i) {
            var y = -62 + i * 28;
            if (m.ok) {
                var destY = 42 + passed * 28;
                passed++;
                drawChip(svg, k, k.lerp(-236, 172, m.p), k.lerp(y, destY, m.p),
                    m.p >= 1 ? '200' : '요청', m.p >= 1 ? 'ok' : 'accent');
            } else {
                drawChip(svg, k, -236, y, m.p > 0.5 ? '429' : '요청', m.p > 0.5 ? 'bad' : 'accent');
            }
        });
    }

    /**
     * 0~10초 시간 축 위에서 고정 윈도와 토큰 버킷이 같은 요청을 몇 개 통과시키는지 견준다.
     *
     * @param svg 그릴 부모 요소
     * @param t 진행도 (0~1)
     * @param k 그리기 도구 묶음(kit)
     */
    function drawWindow(svg, t, k) {
        k.text(svg, { x: -240, y: -114, anchor: 'start', text: '고정 윈도: 5초에 5개', size: 11, bold: true });
        k.cell(svg, { x: -240, y: -100, w: 237, h: 86, r: 8, tone: 'calm' });
        k.cell(svg, { x: 3, y: -100, w: 237, h: 86, r: 8, tone: 'calm' });
        k.text(svg, { x: -180, y: -57, text: '0 ~ 5초', size: 10 });
        k.text(svg, { x: 180, y: -57, text: '5 ~ 10초', size: 10 });

        k.text(svg, { x: -240, y: 8, anchor: 'start', text: '토큰 버킷: 용량 5, 1초에 1개', size: 11, bold: true });
        k.cell(svg, { x: -240, y: 22, w: 480, h: 86, r: 8, tone: 'calm' });

        [-36, 36].forEach(function (x, side) {
            if (k.seg(t, 0.1 + side * 0.35, 0.4 + side * 0.35) <= 0) return;
            for (var i = 0; i < CAP; i++) {
                var bucketOk = side === 0 || i === 0;
                k.cell(svg, { x: x - 14, y: -85 + i * 12, w: 28, h: 9, r: 3, tone: 'ok', state: 'now' });
                k.cell(svg, {
                    x: x - 14, y: 37 + i * 12, w: 28, h: 9, r: 3, tone: bucketOk ? 'ok' : 'bad', state: 'now'
                });
            }
        });

        k.text(svg, { x: -36, y: 122, text: '4.5초', size: 10 });
        k.text(svg, { x: 36, y: 122, text: '5.5초', size: 10 });
        if (k.seg(t, 0.75, 1) > 0) {
            k.text(svg, { x: 140, y: -30, text: '1초에 10개 통과', size: 11, bold: true, tone: 'bad' });
            k.text(svg, { x: 140, y: 92, text: '1초에 6개 통과', size: 11, bold: true, tone: 'ok' });
        }
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '처리율 제한 토큰 버킷',
        pad: 16,
        aspect: 1.3,
        barPad: 36,
        hudPad: 18,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'ok', text: '토큰 · 통과' },
            { tone: 'accent', text: '들어온 요청' },
            { tone: 'bad', text: '거절 429' }
        ],

        /**
         * 단계의 view 에 맞춰 요청 흐름, 윈도 비교, 정리 화면 중 하나를 그린다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            if (step.view === 'window') {
                drawWindow(svg, t, k);
                return;
            }
            if (step.view === 'flow') {
                drawFlow(svg, step, t, k);
                return;
            }
            drawBucket(svg, k, CAP);
            k.text(svg, { x: -170, y: -24, text: '용량 5', size: 14, bold: true, tone: 'accent' });
            k.text(svg, { x: -170, y: 4, text: '한 번에 5개까지', size: 10 });
            k.text(svg, { x: 170, y: -24, text: '속도 1개/초', size: 14, bold: true, tone: 'ok' });
            k.text(svg, { x: 170, y: 4, text: '길게 보면 초당 1개', size: 10 });
        }
    });
})();
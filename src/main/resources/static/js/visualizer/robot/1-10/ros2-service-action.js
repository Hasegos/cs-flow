/**
 * ROS 2 Service와 Action — 2.5D 시각화
 *
 * 클라이언트와 서버가 요청과 응답으로 끝나는 서비스, 그리고 목표 수락 · 진행 피드백 ·
 * 취소 · 최종 상태를 거치는 액션을 한 장면에서 비교해 따라간다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NODES = [
        [
            '클라이언트', -200, 0, ['future 대기'],
            [
                '클라이언트', 'future 대기', 'AddTwoInts(2,3)', 'future: 5', 'Fibonacci order=5',
                'feedback: 0,1,1', '최종 상태 수신'
            ]
        ],
        [
            '서버', 200, 0, ['콜백 등록'],
            ['서버', '콜백 등록', 'sum = 5', '목표 확인', '목표 실행', '작업 중', '중단 중', '작업 종료']
        ],
        ['액션 상태', 0, 160, ['대기'], ['액션 상태', '대기', '목표 전송', 'EXECUTING', 'CANCELING', 'CANCELED']]
    ];

    var GOALS = ['요청과 응답으로 완료되는 서비스', '목표 수락과 진행 피드백', '취소 요청과 최종 액션 상태'];

    var STEPS = [
        {
            key: 'request', name: '서비스 요청', kind: '원리', goal: 0,
            title: '서비스 요청',
            body: '준비된 서비스에 a=2, b=3을 요청합니다.',
            hot: 0, records: { '0': ['AddTwoInts(2,3)'] }, edges: [[0, 1]], visited: [],
            flow: 'a=2,b=3',
            hud: [
                ['단계', '1', ''],
                ['대상', '클라이언트', ''],
                ['진행', '서비스 요청', '']
            ],
            wide: true
        },
        {
            key: 'response', name: '서비스 응답', kind: '원리', goal: 0,
            title: '서비스 응답',
            body: '서버가 sum=5를 돌려주면 future가 완료됩니다.',
            hot: 1,
            records: { '0': ['future: 5'], '1': ['sum = 5'] },
            edges: [[1, 0]], visited: [0], flow: 'sum=5',
            hud: [
                ['단계', '2', ''],
                ['대상', '서버', ''],
                ['진행', '서비스 응답', '']
            ],
            wide: false
        },
        {
            key: 'goal', name: '액션 목표', kind: '원리', goal: 0,
            title: '액션 목표',
            body: '장기 작업은 order=5 목표를 보내고 수락을 기다립니다.',
            hot: 0,
            records: { '0': ['Fibonacci order=5'], '1': ['목표 확인'], '2': ['목표 전송'] },
            edges: [[0, 1]], visited: [0, 1], flow: 'order=5',
            hud: [
                ['단계', '3', ''],
                ['대상', '클라이언트', ''],
                ['진행', '액션 목표', '']
            ],
            wide: false
        },
        {
            key: 'accept', name: '목표 수락', kind: '원리', goal: 1,
            title: '목표 수락',
            body: '수락은 작업 완료가 아닙니다. 상태가 EXECUTING이 됩니다.',
            hot: 2,
            records: { '0': ['Fibonacci order=5'], '1': ['목표 실행'], '2': ['EXECUTING'] },
            edges: [[1, 0]], visited: [0, 1], flow: 'ACCEPTED',
            hud: [
                ['단계', '4', ''],
                ['대상', '액션 상태', ''],
                ['진행', '목표 수락', '']
            ],
            wide: false
        },
        {
            key: 'feedback', name: '진행 피드백', kind: '원리', goal: 1,
            title: '진행 피드백',
            body: '작업 중 [0,1,1] 같은 부분 결과를 반복해서 전달합니다.',
            hot: 0,
            records: { '0': ['feedback: 0,1,1'], '1': ['작업 중'], '2': ['EXECUTING'] },
            edges: [[1, 0]], visited: [0, 1, 2], flow: 'feedback',
            hud: [
                ['단계', '5', ''],
                ['대상', '클라이언트', ''],
                ['진행', '진행 피드백', '']
            ],
            wide: false
        },
        {
            key: 'cancel', name: '취소 요청', kind: '원리', goal: 2,
            title: '취소 요청',
            body: '취소 콜백이 수락하면 CANCELING을 거쳐 작업을 중단합니다. 기본 rclpy 콜백은 거절합니다.',
            hot: 1,
            records: { '0': ['feedback: 0,1,1'], '1': ['중단 중'], '2': ['CANCELING'] },
            edges: [[0, 1]], visited: [0, 1, 2], flow: 'cancel',
            hud: [
                ['단계', '6', ''],
                ['대상', '서버', ''],
                ['진행', '취소 요청', '']
            ],
            wide: false
        },
        {
            key: 'done', name: '최종 상태', kind: '원리', goal: 2,
            title: '최종 상태',
            body: '취소가 완료되면 CANCELED를 받습니다. 정상 완료 경로는 SUCCEEDED와 최종 수열을 반환합니다.',
            hot: 2,
            records: { '0': ['최종 상태 수신'], '1': ['작업 종료'], '2': ['CANCELED'] },
            edges: [[1, 0]], visited: [0, 1, 2], flow: 'CANCELED',
            hud: [
                ['단계', '7', ''],
                ['대상', '액션 상태', ''],
                ['진행', '최종 상태', '']
            ],
            wide: true
        }
    ];

    var ROUTES = [
        [0, 1],
        [1, 0]
    ];

    window.CsFlow.viz25.stage({
        mount: mount,
        title: 'ROS 2 Service와 Action',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '이번 단계의 처리 대상' },
            { tone: 'calm', text: '다른 데이터' }
        ],

        /**
         * 클라이언트 · 서버 · 액션 상태 세 칸을 놓고 칸 아래에 그 칸이 쥔 값을 줄마다 적는다. 이번 단계에 오가는 선은 고리가 따라가고, 그 위로 보내는
         * 값(flow)이 떠올랐다 사라진다. 지금 처리 중이거나 값이 바뀐 칸은 올려 강조한다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, e, a, b, node, rows, row, x, y, w, hot, label, rise, px, py, active, dir, ly, x1,
                x2;

            /**
             * 칸 이름에 맞춘 칸 반폭. 칸 아래 글자 길이에는 맞추지 않는다.
             *
             * @param n 칸 정의
             * @returns 반폭
             */
            function halfW(n) {
                return Math.max(64, k.textW(n[0], 11) / 2 + 16);
            }

            for (i = 0; i < ROUTES.length; i++) {
                e = ROUTES[i];
                active = JSON.stringify(step.edges).indexOf(JSON.stringify(e)) >= 0;
                a = NODES[e[0]];
                b = NODES[e[1]];
                dir = b[1] > a[1] ? 1 : -1;
                ly = i === 0 ? -8 : 20;
                x1 = a[1] + dir * (halfW(a) + 6);
                x2 = b[1] - dir * (halfW(b) + 6);
                k.link(svg, { x1: x1, y1: ly, x2: x2, y2: ly,
                    tone: active ? 'accent' : 'calm', t: active ? k.ez(k.seg(t, 0.08, 0.92)) : null,
                    op: active ? 0.8 : 0.22, dash: active ? null : '5 5',
                    arrow: active ? 'end' : 'none' });
                if (active) {
                    px = (x1 + x2) / 2;
                    py = ly + (i === 0 ? -26 : 28);
                    k.mark(k.text(svg, {
                        x: px, y: py, text: step.flow, size: 10, bold: true, tone: 'accent',
                        plate: true, op: t < 1 ? k.ez(k.seg(t, 0.2, 0.6)) : 1
                    }), 'label');
                }
            }
            for (i = 0; i < NODES.length; i++) {
                node = NODES[i];
                x = node[1];
                y = node[2];
                rows = step.records[i] || node[3];
                hot = step.hot === i;
                w = halfW(node);
                rise = hot ? 10 * k.back(k.seg(t, 0.15, 0.85)) : 0;
                k.box(svg, { cx: x, cy: y, hw: w, hh: 22, body: 30,
                    tone: hot ? 'accent' : 'calm',
                    state: hot ? 'now' : (step.visited.indexOf(i) >= 0 ? 'done' : 'idle'),
                    rise: rise });
                k.text(svg, { x: x, y: y + 3 - rise, text: node[0], size: 11, bold: true });
                for (row = 0; row < rows.length; row++) {
                    label = k.text(svg, {
                        x: x, y: y + 84 + row * 24, text: rows[row], size: 10, plate: true
                    });
                    k.mark(label, 'label');
                }
            }
        }
    });
})();
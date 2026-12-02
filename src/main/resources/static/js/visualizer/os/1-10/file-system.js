/**
 * 파일 시스템 — 2.5D 시각화
 *
 * 경로 탐색에서 디렉터리 항목, 파일 inode, 데이터 블록을 순서대로 잇는다.
 * FAT 단계에서는 현재 클러스터와 다음 번호를 따라가며 두 접근 방식을 구분한다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var FAT = [
        '예약',
        '예약',
        '빈',
        '7',
        '빈',
        '9',
        '빈',
        '12',
        '빈',
        'EOF',
        '빈',
        '빈',
        'EOF',
        '빈',
        '빈',
        '빈'
    ];

    var CHAIN = [3, 7, 12];
    var ROW_DY = 106, ROW_Y0 = -185;

    var GOALS = [
        '경로 탐색이 항상 루트 inode 에서 시작한다는 것',
        'inode 가 파일 크기와 데이터 블록 위치를 담는 방식',
        'FAT 이 클러스터를 연결 리스트로 잇는다는 것',
        '두 방식에서 원하는 데이터까지 가는 비용이 다른 이유'
    ];

    var STEPS = [
        {
            key: 'root', name: '루트 inode', kind: '원리', goal: 0,
            title: '탐색은 항상 루트에서 시작합니다',
            body: '<code>open("/home/user/hello.txt")</code> 를 부르면 OS 는 루트 디렉터리의 inode(번호 '
                + '<code>2</code>)부터 읽습니다. 경로가 어디를 가리키든 루트 inode 가 출발점입니다.',
            top: 0, topNow: [0], fat: false, fatNow: [], fatSeen: -1,
            hud: [
                ['읽은 inode', '1 개', ''],
                ['방식', 'inode', ''],
                ['디스크 접근', '1 회', '']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: '디렉터리도 파일입니다. 이름과 inode 번호의 짝을 데이터 블록에 담고 있을 뿐입니다.'
            }
        },
        {
            key: 'home', name: 'home 디렉터리', kind: '원리', goal: 0,
            title: '"home" 항목에서 inode 7 을 찾습니다',
            body: '루트 inode 가 가리키는 데이터 블록에서 <code>home</code> 항목을 찾고, 거기 적힌 inode 번호 '
                + '<code>7</code> 을 inode 테이블에서 읽습니다.',
            top: 1, topNow: [1], fat: false, fatNow: [], fatSeen: -1,
            hud: [
                ['읽은 inode', '2 개', ''],
                ['방식', 'inode', ''],
                ['디스크 접근', '3 회', '']
            ],
            deltas: [
                ['+', '루트 데이터 블록에서 home → 7'],
                ['+', 'inode 7 읽음']
            ]
        },
        {
            key: 'user', name: 'user 디렉터리', kind: '원리', goal: 0,
            title: '"user" 항목에서 inode 23 을 찾습니다',
            body: 'inode 7(home)의 데이터 블록에서 <code>user</code> 항목을 찾아 inode <code>23</code> 을 읽습니다. '
                + '경로 한 마디마다 inode 읽기와 블록 읽기가 한 번씩 필요합니다.',
            top: 2, topNow: [2], fat: false, fatNow: [], fatSeen: -1,
            hud: [
                ['읽은 inode', '3 개', ''],
                ['방식', 'inode', ''],
                ['디스크 접근', '5 회', 'warn']
            ],
            deltas: [
                ['+', 'home 데이터 블록에서 user → 23'],
                ['~', '경로가 깊을수록 접근이 늘어난다']
            ]
        },
        {
            key: 'file', name: '파일 inode', kind: '원리', goal: 1,
            title: 'hello.txt 의 inode 가 데이터 블록을 가리킵니다',
            body: 'inode 23 의 항목에서 <code>hello.txt → inode 91</code> 을 얻습니다. inode 91 에는 크기 · 권한과 '
                + '블록 포인터가 들어 있고, 직접 포인터가 데이터 블록 <code>#142</code> · <code>#143</code> 을 가리킵니다.',
            top: 4, topNow: [3, 4], fat: false, fatNow: [], fatSeen: -1,
            hud: [
                ['읽은 inode', '4 개', ''],
                ['방식', 'inode', ''],
                ['디스크 접근', '9 회', 'warn']
            ],
            deltas: [
                ['+', 'inode 91: 크기 2.3KB · 블록 #142 #143'],
                ['+', '데이터 블록 읽고 내용 반환']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: 'inode 에는 파일 이름이 없습니다. 이름은 디렉터리 항목이 가지고 있습니다.'
            }
        },
        {
            key: 'fat-start', name: 'FAT 시작', kind: '원리', goal: 2,
            title: 'FAT 은 시작 클러스터에서 출발합니다',
            body: 'FAT 방식은 디렉터리 항목에서 <code>hello.txt</code> 의 시작 클러스터 <code>3</code> 을 얻습니다. '
                + '그 클러스터의 데이터를 읽고, FAT 표의 3 번 칸에서 다음 클러스터 번호를 찾습니다.',
            top: 4, topNow: [], fat: true, fatNow: [3], fatSeen: 0,
            hud: [
                ['읽은 클러스터', '1 개', ''],
                ['방식', 'FAT', ''],
                ['다음 클러스터', '7', '']
            ],
            deltas: [
                ['+', '시작 클러스터 3'],
                ['~', 'FAT[3] = 7']
            ],
            callout: {
                kind: 'insight',
                title: '핵심',
                body: 'FAT 은 파일마다 클러스터를 연결 리스트로 이어 둔 표입니다.'
            }
        },
        {
            key: 'fat-next', name: 'FAT 다음', kind: '트레이드오프', goal: 2,
            title: '표를 따라 클러스터 7 로 갑니다',
            body: 'FAT[3] = 7 이므로 다음 클러스터는 <code>7</code> 입니다. 클러스터 7 을 읽고 FAT[7] 을 보니 '
                + '<code>12</code> 입니다. 다음 위치는 현재 칸을 읽어야만 알 수 있습니다.',
            top: 4, topNow: [], fat: true, fatNow: [7], fatSeen: 1,
            hud: [
                ['읽은 클러스터', '2 개', ''],
                ['방식', 'FAT', ''],
                ['다음 클러스터', '12', '']
            ],
            deltas: [
                ['~', 'FAT[3] = 7 → 클러스터 7 읽음'],
                ['~', 'FAT[7] = 12']
            ]
        },
        {
            key: 'fat-end', name: 'FAT 끝', kind: '함정', goal: 3,
            title: 'EOF 에서 사슬이 끝납니다',
            body: 'FAT[12] = <code>EOF</code> 로 마지막 클러스터입니다. 사슬 <code>3 → 7 → 12</code> 세 클러스터를 '
                + '읽었습니다. 파일 중간의 한 곳만 읽고 싶어도 처음부터 사슬을 따라가야 합니다.',
            top: 4, topNow: [], fat: true, fatNow: [12], fatSeen: 2,
            hud: [
                ['읽은 클러스터', '3 개', ''],
                ['방식', 'FAT', ''],
                ['다음 클러스터', 'EOF', 'warn']
            ],
            deltas: [
                ['+', 'FAT[12] = EOF'],
                ['-', '임의 위치 접근이 느리다']
            ],
            callout: {
                kind: 'warn',
                title: '함정',
                body: '연결 리스트라 열 번째 클러스터를 읽으려면 앞의 아홉 개를 먼저 거쳐야 합니다.'
            }
        },
        {
            key: 'summary', name: '정리', kind: '트레이드오프', goal: 3,
            title: '찾아가는 길이 다릅니다',
            body: 'inode 방식은 경로를 따라 디렉터리 inode 를 거치고, inode 의 포인터로 어느 블록이든 바로 갑니다. '
                + 'FAT 방식은 표 한 장으로 단순하지만 사슬을 따라가야 합니다. 파일 중간을 자주 읽는다면 inode 쪽이 유리합니다.',
            top: 4, topNow: [], fat: true, fatNow: [], fatSeen: 2,
            hud: [
                ['inode', '임의 접근 빠름', 'good'],
                ['FAT', '구조 단순', ''],
                ['FAT 약점', '순차 탐색', 'warn']
            ],
            deltas: [
                ['~', 'inode: 포인터로 바로 접근'],
                ['~', 'FAT: 사슬을 따라 접근']
            ],
            callout: {
                kind: 'tip',
                title: '알아두면 좋아요',
                body: 'ext4 같은 리눅스 파일 시스템은 inode 를, USB 와 SD 카드는 FAT 계열을 흔히 씁니다.'
            },
            wide: true
        }
    ];

    /**
     * 경로 탐색 단계의 세로 사슬(루트 → home → user → inode → 데이터)을 그린다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구
     */
    function drawPath(svg, step, t, k) {
        var names = ['루트 /', 'home/', 'user/', 'inode 91', '데이터'];
        var notes = [
            'home → inode 7', 'user → inode 23', 'hello.txt → inode 91', '포인터 #142 · #143',
            '파일 내용 반환'
        ];
        k.text(svg, {
            x: 0, y: ROW_Y0 - 85, text: '/home/user/hello.txt 읽기', size: 9.5, bold: true
        });
        for (var i = 0; i < names.length; i++) {
            var y = ROW_Y0 + i * ROW_DY;
            var active = step.topNow.indexOf(i) >= 0;
            if (i) {
                k.link(svg, {
                    x1: -175, y1: y - 52, x2: -175, y2: y - 34, head: 13,
                    tone: i <= step.top ? 'accent' : 'calm',
                    op: i <= step.top ? 0.8 : 0.2, t: active ? k.ez(t) : undefined, ring: 'accent'
                });
            }
            k.box(svg, {
                cx: -175, cy: y, hw: 105, hh: 27, body: 26, tone: i === 4 ? 'ok' : 'accent',
                state: active ? 'now' : (i <= step.top ? 'done' : 'idle')
            });
            k.text(svg, { x: -175, y: y, text: names[i], size: 8.5, bold: true });
            k.text(svg, {
                x: 95, y: y + 7, text: notes[i], size: 8.5, wrap: 310, bold: i <= step.top,
                dim: i > step.top, plate: true
            });
        }
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '파일 시스템',
        pad: 16,
        aspect: 1.6,
        readable: true,
        view: '-320 -300 640 620',
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: 'inode / hello.txt 사슬' },
            { tone: 'ok', text: '데이터' }
        ],

        /**
         * 이름과 다음 inode 를 한 줄에 짝짓고, FAT 은 파일에 속한 세 클러스터만 이어서 보여준다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, x, y, active;
            if (step.key === 'summary') {
                k.text(svg, { x: 0, y: -245, text: 'inode와 FAT 비교', size: 10, bold: true });
                k.text(svg, { x: 0, y: -155, text: 'inode: 블록으로 바로 접근', size: 9.5, bold: true });
                k.box(svg, {
                    cx: -170, cy: -55, hw: 105, hh: 34, body: 38, tone: 'accent', state: 'done'
                });
                k.text(svg, { x: -170, y: -55, text: 'inode 91', size: 9, bold: true });
                k.link(svg, { x1: -50, y1: -55, x2: 65, y2: -55, tone: 'ok' });
                k.box(svg, {
                    cx: 180, cy: -55, hw: 105, hh: 34, body: 38, tone: 'ok', state: 'done'
                });
                k.text(svg, { x: 180, y: -55, text: '#143', size: 9, bold: true });
                k.text(svg, { x: 0, y: 70, text: 'FAT: 앞 클러스터부터 순서대로', size: 9.5, bold: true });
            } else if (!step.fat) {
                drawPath(svg, step, t, k);
                return;
            } else {
                k.text(svg, {
                    x: 0, y: -240, text: 'FAT · hello.txt 의 시작은 클러스터 3', size: 9.5, bold: true,
                    wrap: 550
                });
                k.text(svg, { x: 0, y: -140, text: '현재 칸을 읽어야 다음 위치를 압니다', size: 9, wrap: 550 });
            }
            y = step.key === 'summary' ? 170 : 0;
            for (i = 0; i < CHAIN.length; i++) {
                x = (i - 1) * 200;
                active = step.key !== 'summary' && i === step.fatSeen;
                if (i) {
                    k.link(svg, {
                        x1: x - 115, y1: y, x2: x - 85, y2: y, tone: 'accent',
                        op: i <= step.fatSeen ? 0.85 : 0.2,
                        t: active ? k.ez(t) : undefined, ring: 'accent'
                    });
                }
                k.box(svg, {
                    cx: x, cy: y, hw: 82, hh: 34, body: 38, tone: 'accent',
                    state: active ? 'now' : (i <= step.fatSeen ? 'done' : 'idle')
                });
                k.text(svg, { x: x, y: y, text: String(CHAIN[i]), size: 11, bold: true });
                k.text(svg, {
                    x: x, y: y + 105, text: '다음 ' + FAT[CHAIN[i]], size: 8.5, bold: true
                });
            }
            if (step.key !== 'summary') {
                k.text(svg, {
                    x: 0, y: 210, bold: true, size: 9.5, wrap: 550,
                    text: '읽은 사슬: ' + CHAIN.slice(0, step.fatSeen + 1).join(' → ')
                        + (step.fatSeen === 2 ? ' → EOF' : '')
                });
            }
        }
    });
})();
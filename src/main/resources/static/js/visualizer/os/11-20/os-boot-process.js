/**
 * 운영체제 부팅 — 2.5D 시각화
 *
 * 펌웨어 · 부트로더 · 커널 · initramfs · PID 1 · 서비스 여섯 칸을 이어 놓고,
 * 전원이 들어온 뒤 제어권이 한 칸씩 넘어가며 각 칸의 상태가 바뀌는 모습을 따라간다.
 */
(function () {
    'use strict';

    var mount = document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;

    var NODES = [
        { name: '펌웨어', x: -115, y: 0 },
        { name: '부트로더', x: 115, y: 0 },
        { name: '커널', x: 115, y: 134 },
        { name: 'initramfs', x: -115, y: 134 },
        { name: 'PID 1', x: -115, y: 268 },
        { name: '서비스', x: 115, y: 268 }
    ];

    var HW = 78,
        SIDE = 18;

    var LINKS = [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
        [4, 5]
    ];

    var GOALS = [
        '펌웨어에서 부트로더를 거쳐 커널이 적재되는 순서',
        '커널 초기화와 initramfs 에서 실제 루트로 바꾸는 과정',
        'PID 1 이 서비스를 올리기까지 제어권이 넘어가는 흐름'
    ];

    var STEPS = [
        {
            key: 'step-0', name: '전원·POST', kind: '원리', goal: 0,
            title: '전원·POST',
            body: 'CPU가 펌웨어를 실행하고 메모리와 장치를 초기화합니다.',
            from: 0, to: -1,
            values: ['BIOS / UEFI', '미실행', '미적재', '미적재', '없음', '없음'],
            flow: 'POST · 장치 초기화',
            hud: [
                ['현재', '펌웨어', ''],
                ['실행 중', '펌웨어 (POST)', ''],
                ['루트 파일시스템', '없음', '']
            ],
            wide: true
        },
        {
            key: 'step-1', name: '부팅 항목', kind: '원리', goal: 0,
            title: '부팅 항목',
            body: 'BIOS는 MBR 부트 코드, UEFI는 NVRAM BootOrder에 따라 ESP의 .efi 파일을 실행합니다.',
            from: 0, to: 1,
            values: ['MBR / ESP', 'GRUB / .efi', '미적재', '미적재', '없음', '없음'],
            flow: 'MBR 코드 / ESP .efi',
            hud: [
                ['현재', '부트로더', ''],
                ['실행 중', '부트로더', ''],
                ['루트 파일시스템', '없음', '']
            ],
            wide: true
        },
        {
            key: 'step-2', name: '커널 적재', kind: '원리', goal: 0,
            title: '커널 적재',
            body: '부트로더가 커널과 initramfs를 메모리에 올려 제어를 넘깁니다.',
            from: 1, to: 2,
            values: ['완료', '이미지 적재', '시작', '적재됨', '없음', '없음'],
            flow: 'kernel + initramfs 적재',
            hud: [
                ['현재', '커널', ''],
                ['실행 중', '커널', ''],
                ['루트 파일시스템', 'initramfs (임시)', '']
            ],
            wide: true
        },
        {
            key: 'step-3', name: '초기화', kind: '원리', goal: 1,
            title: '초기화',
            body: '커널이 메모리·스케줄러·인터럽트와 드라이버를 준비합니다.',
            from: 2, to: -1,
            values: ['완료', '완료', '초기화', '임시 루트', '없음', '없음'],
            flow: '메모리·스케줄러 초기화',
            hud: [
                ['현재', '커널', ''],
                ['실행 중', '커널', ''],
                ['루트 파일시스템', 'initramfs (임시)', '']
            ],
            wide: true
        },
        {
            key: 'step-4', name: '루트 전환', kind: '원리', goal: 1,
            title: '루트 전환',
            body: 'initramfs에서 실제 루트를 마운트합니다. 초기 /init에서 실제 init으로 이어집니다.',
            from: 3, to: 4,
            values: ['완료', '완료', '실제 / 마운트', 'switch_root', 'systemd', '없음'],
            flow: '실제 루트 → init',
            hud: [
                ['현재', 'PID 1', ''],
                ['실행 중', 'systemd (PID 1)', ''],
                ['루트 파일시스템', '실제 /', 'good']
            ],
            wide: true
        },
        {
            key: 'step-5', name: '서비스 시작', kind: '원리', goal: 2,
            title: '서비스 시작',
            body: 'PID 1이 유닛 의존 관계를 따라 서비스와 로그인 환경을 시작합니다.',
            from: 4, to: 5,
            values: ['완료', '완료', '동작', '역할 완료', 'PID 1', '로그인 가능'],
            flow: '유닛 의존 순서',
            hud: [
                ['현재', '서비스', ''],
                ['실행 중', '서비스', 'good'],
                ['루트 파일시스템', '실제 /', '']
            ],
            wide: true
        },
        {
            key: 'summary', name: '정리', kind: '원리', goal: 2,
            title: '정리',
            body: '펌웨어 → 로더 → 커널 → 루트 파일 시스템 → PID 1 → 서비스로 제어권이 이동합니다.',
            from: 5, to: -1,
            values: ['하드웨어', '적재', '자원 관리', '초기 루트', '사용자 공간', '서비스'],
            flow: '',
            hud: [
                ['현재', '서비스', ''],
                ['실행 중', '사용자 공간', ''],
                ['루트 파일시스템', '실제 /', '']
            ],
            wide: true
        }
    ];

    /**
     * 두 칸을 잇는 길의 꺾는 점. 가로는 칸 사이를 곧게 잇고,
     * 세로는 아래 값 글자를 피해 칸 바깥쪽으로 돌아간다.
     *
     * @param a 시작 칸
     * @param b 도착 칸
     * @returns 점 [x, y] 배열
     */
    function route(a, b) {
        if (a.y === b.y) {
            var d = b.x > a.x ? 1 : -1;
            return [
                [a.x + d * (HW + 4), a.y],
                [b.x - d * (HW + 4), b.y]
            ];
        }
        var side = a.x > 0 ? 1 : -1;
        var near = a.x + side * (HW + 2),
            far = near + side * SIDE;
        return [
            [near, a.y],
            [far, a.y],
            [far, b.y],
            [near, b.y]
        ];
    }

    /**
     * 길을 선분으로 나눠 긋는다. 마지막 선분에만 화살촉을 단다.
     *
     * @param svg 그릴 부모 요소
     * @param k 그리기 도구
     * @param pts 꺾는 점 배열
     * @param look 선 모양 { tone, op, arrow }
     */
    function path(svg, k, pts, look) {
        for (var j = 1; j < pts.length; j++) {
            k.link(svg, {
                x1: pts[j - 1][0], y1: pts[j - 1][1], x2: pts[j][0], y2: pts[j][1], tone: look.tone,
                op: look.op, arrow: j === pts.length - 1 ? look.arrow : 'none', head: 8
            });
        }
    }

    window.CsFlow.viz25.stage({
        mount: mount,
        title: '운영체제 부팅',
        pad: 10,
        aspect: 1.04,
        minW: 440,
        goals: GOALS,
        steps: STEPS,
        legend: [
            { tone: 'accent', text: '현재 처리' },
            { tone: 'calm', text: '참여자 · 저장 상태' }
        ],

        /**
         * 펌웨어에서 서비스까지 여섯 칸을 지그재그로 놓고, 제어권이 넘어가는 길 위로 고리를 움직인다. 맨 위에는 지금 넘기는 일(flow)을, 칸 아래에는 칸마다의
         * 상태 값을 적고, 지금 처리 중인 칸은 올려 강조한다.
         *
         * @param svg 그릴 SVG 루트
         * @param step 지금 단계
         * @param prev 이전 단계 (첫 단계는 null)
         * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
         * @param k 그리기 도구 (box · text · link ...)
         */
        scene: function (svg, step, prev, t, k) {
            var i, n, pts;
            for (i = 0; i < LINKS.length; i++) {
                path(svg, k, route(NODES[LINKS[i][0]], NODES[LINKS[i][1]]), {
                    tone: 'calm', op: 0.25, arrow: 'none'
                });
            }
            if (step.to >= 0) {
                pts = route(NODES[step.from], NODES[step.to]);
                path(svg, k, pts, { tone: 'accent', op: 0.9, arrow: 'end' });
                var seg = pts.length === 2 ? 0 : 1;
                var p = k.ez(t);
                k.circle(svg, {
                    cx: k.lerp(pts[seg][0], pts[seg + 1][0], p),
                    cy: k.lerp(pts[seg][1], pts[seg + 1][1], p), r: 7, tone: 'accent', w: 2.4
                });
            }
            k.text(svg, {
                x: 0, y: -66, text: step.flow || '부팅 흐름 전체', size: 12, bold: true, plate: true,
                tone: 'accent'
            });
            for (i = 0; i < NODES.length; i++) {
                n = NODES[i];
                var active = i === (step.to >= 0 ? step.to : step.from);
                var changed = !prev || prev.values[i] !== step.values[i];
                var tone = active ? 'accent' : 'calm';
                var rise = active ? 7 * k.ez(t) : 0;
                k.box(svg, {
                    cx: n.x, cy: n.y, hw: HW, hh: 26, body: 24, tone: tone,
                    state: active ? 'now' : changed ? 'done' : 'idle', rise: rise
                });
                k.text(svg, { x: n.x, y: n.y + 4 - rise, text: n.name, size: 11.5, bold: true });
                k.text(svg, { x: n.x, y: n.y + 80, text: step.values[i], size: 11, tone: tone });
            }
        }
    });
})();
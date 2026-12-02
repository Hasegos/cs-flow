/**
 * 시스템 콜 — 2.5D 시각화
 *
 * open("/etc/passwd") 한 번이 APP · glibc · 트랩 · syscall 표 · VFS · fd 여섯 블록을 차례로 지나
 * 파일 디스크립터 3 으로 돌아오는 과정을 따라간다. 블록마다 그 순간의 상태 값이 붙는다.
 */
(function () {
    'use strict';
    var mount=document.getElementById('visualizer-container');
    if (!mount || !window.CsFlow || !window.CsFlow.viz25) return;
    var TITLE = "시스템 콜";
    var GOALS = [
        '함수 호출이 레지스터 설정을 거쳐 커널로 들어가는 과정',
        '커널이 시스템 콜 표에서 핸들러를 찾아 파일을 여는 과정',
        '결과를 돌려주고 사용자 모드로 복귀하는 순서'
    ];
    var NODES = [
    {
        "name": "APP",
        "x": -240,
        "y": -100
    },
    {
        "name": "glibc",
        "x": -60,
        "y": -100
    },
    {
        "name": "트랩",
        "x": 120,
        "y": -100
    },
    {
        "name": "syscall 표",
        "x": 120,
        "y": 65
    },
    {
        "name": "VFS",
        "x": -60,
        "y": 65
    },
    {
        "name": "fd",
        "x": -240,
        "y": 65
    }
];
    var LINKS = [
    [
        0,
        1
    ],
    [
        0,
        5
    ],
    [
        1,
        2
    ],
    [
        2,
        3
    ],
    [
        3,
        4
    ],
    [
        4,
        5
    ]
];
    var STEPS = [
    {
        "key": "step-0",
        "name": "open 호출",
        "kind": "원리",
        "goal": 0,
        "title": "open 호출",
        "body": "사용자 프로그램이 open(\"/etc/passwd\", O_RDONLY)를 호출합니다. 아직 Ring 3입니다.",
        "from": 0,
        "to": 1,
        "values": [
            "Ring 3",
            "open()",
            "대기",
            "대기",
            "대기",
            "없음"
        ],
        "hud": [
            [
                "단계",
                "1 / 7",
                ""
            ],
            [
                "현재",
                "glibc",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "open(path, flags)"
    },
    {
        "key": "step-1",
        "name": "인자 설정",
        "kind": "원리",
        "goal": 0,
        "title": "인자 설정",
        "body": "glibc가 RAX=2, RDI=경로, RSI=0을 설정합니다. x86-64의 전통적인 open 예시입니다.",
        "from": 1,
        "to": -1,
        "values": [
            "Ring 3",
            "RAX=2",
            "syscall 준비",
            "대기",
            "대기",
            "없음"
        ],
        "hud": [
            [
                "단계",
                "2 / 7",
                ""
            ],
            [
                "현재",
                "glibc",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "RAX=2 · RDI=path · RSI=0"
    },
    {
        "key": "step-2",
        "name": "커널 진입",
        "kind": "원리",
        "goal": 0,
        "title": "커널 진입",
        "body": "syscall이 Ring 0으로 전환합니다. 사용자 복귀에 필요한 레지스터를 보존합니다.",
        "from": 1,
        "to": 2,
        "values": [
            "복귀 대기",
            "인자 전달",
            "Ring 0",
            "조회 준비",
            "대기",
            "없음"
        ],
        "hud": [
            [
                "단계",
                "3 / 7",
                ""
            ],
            [
                "현재",
                "트랩",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "syscall · Ring 3 → 0"
    },
    {
        "key": "step-3",
        "name": "핸들러 조회",
        "kind": "원리",
        "goal": 1,
        "title": "핸들러 조회",
        "body": "sys_call_table[2]에서 sys_open을 찾습니다.",
        "from": 2,
        "to": 3,
        "values": [
            "복귀 대기",
            "인자 전달",
            "Ring 0",
            "[2] sys_open",
            "경로 확인",
            "없음"
        ],
        "hud": [
            [
                "단계",
                "4 / 7",
                ""
            ],
            [
                "현재",
                "syscall 표",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "sys_call_table[2]"
    },
    {
        "key": "step-4",
        "name": "파일 열기",
        "kind": "원리",
        "goal": 1,
        "title": "파일 열기",
        "body": "VFS가 경로와 권한을 검사하고 파일 디스크립터 3을 할당합니다.",
        "from": 3,
        "to": 4,
        "values": [
            "복귀 대기",
            "인자 전달",
            "Ring 0",
            "sys_open",
            "inode · 권한",
            "3"
        ],
        "hud": [
            [
                "단계",
                "5 / 7",
                ""
            ],
            [
                "현재",
                "VFS",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "VFS → fd 3"
    },
    {
        "key": "step-5",
        "name": "사용자 복귀",
        "kind": "원리",
        "goal": 2,
        "title": "사용자 복귀",
        "body": "반환 레지스터에 3을 넣고 sysret으로 Ring 3으로 돌아옵니다.",
        "from": 4,
        "to": 0,
        "values": [
            "Ring 3 · fd=3",
            "반환 3",
            "sysret",
            "완료",
            "완료",
            "3"
        ],
        "hud": [
            [
                "단계",
                "6 / 7",
                ""
            ],
            [
                "현재",
                "APP",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": false,
        "flow": "sysret · RAX=3"
    },
    {
        "key": "summary",
        "name": "정리",
        "kind": "원리",
        "goal": 2,
        "title": "정리",
        "body": "호출 → 인자 설정 → 특권 전환 → 검증 → 반환 순서입니다. 실패하면 오류를 반환합니다.",
        "from": 0,
        "to": -1,
        "values": [
            "Ring 3",
            "래퍼",
            "Ring 0 경계",
            "핸들러",
            "권한 검사",
            "결과 3"
        ],
        "hud": [
            [
                "단계",
                "7 / 7",
                ""
            ],
            [
                "현재",
                "APP",
                ""
            ],
            [
                "예시",
                "설명용 상태",
                ""
            ]
        ],
        "wide": true,
        "flow": ""
    }
];

    /**
     * APP 에서 glibc, 트랩, syscall 표, VFS, fd 까지 여섯 블록을 놓고 open 호출이 지나는 길을 선으로 잇는다.
     * 이번 단계의 출발 · 도착 블록이 떠오르고 두 줄 사이 빈 띠에 호출 내용이 뜨며, 블록 위 · 아래에 Ring · 레지스터 · fd 값을 적는다.
     *
     * @param svg 그릴 SVG 루트
     * @param step 지금 단계
     * @param prev 이전 단계 (첫 단계는 null)
     * @param t 이전 단계에서 지금으로 가는 진행도 (0~1)
     * @param k 그리기 도구 (box · text · link ...)
     */
    function scene(svg, step, prev, t, k) {
        var i, n, a, b;

        /**
         * 블록 이름 글자 폭에 맞춘 블록 반폭.
         *
         * @param node 블록
         * @returns 반폭
         */
        function halfW(node) { return Math.max(48, k.textW(node.name, 10) / 2 + 12); }

        /**
         * 두 블록을 잇는 선의 끝점. 블록 가장자리에서 시작해 글자를 지나지 않는다.
         *
         * @param from 출발 블록
         * @param to 도착 블록
         * @param o 선 옵션 (link 에 그대로 넘긴다)
         * @returns 선 옵션에 끝점을 더한 객체
         */
        function wire(from, to, o) {
            var dir = to.y === from.y ? Math.sign(to.x - from.x) : 0;
            var vert = to.y === from.y ? 0 : Math.sign(to.y - from.y);
            o.x1 = from.x + dir * (halfW(from) + 6);
            o.x2 = to.x - dir * (halfW(to) + 6);
            o.y1 = from.y + (vert > 0 ? 60 : (vert < 0 ? -32 : 0));
            o.y2 = to.y + (vert > 0 ? -32 : (vert < 0 ? 60 : 0));
            return o;
        }

        for (i = 0; i < LINKS.length; i++) {
            a = NODES[LINKS[i][0]]; b = NODES[LINKS[i][1]];
            k.link(svg, wire(a, b, { tone:'calm', op:0.22, arrow:'none' }));
        }
        if (step.to >= 0) {
            a = NODES[step.from]; b = NODES[step.to];
            k.link(svg, wire(a, b, { tone:'accent', t:k.ez(t), ring:'accent', ringR:7 }));
        }
        if (step.flow) {
            var signal = k.text(svg, { x:-60, y:-8, text:step.flow, size:10, wrap:200, bold:true, tone:'accent' });
            k.mark(signal, 'label');
        }
        for (i = 0; i < NODES.length; i++) {
            n = NODES[i];
            var active = i === (step.to >= 0 ? step.to : step.from);
            var changed = !prev || prev.values[i] !== step.values[i];
            var tone = active ? 'accent' : 'calm';
            var rise = active ? 7*k.ez(t) : 0;
            k.box(svg, { cx:n.x, cy:n.y, hw:halfW(n), hh:22, body:30, tone:tone, state:active?'now':(changed?'done':'idle'), rise:rise });
            k.text(svg, { x:n.x, y:n.y-rise, text:n.name, size:10, bold:true });
            var above = n.y < 0;
            var label = k.text(svg, { x:n.x, y:above ? n.y-60 : n.y+78, text:step.values[i], size:10, wrap:150, plate:true, tone:tone });
            if (active || changed) k.mark(label,'label');
        }
    }
    window.CsFlow.viz25.stage({ mount:mount, title:TITLE, goals:GOALS, steps:STEPS,
        legend:[{tone:'accent',text:'현재 처리'},{tone:'calm',text:'참여자 · 저장 상태'}],
        scene:scene });
})();
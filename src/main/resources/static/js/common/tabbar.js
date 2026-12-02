/**
 * 하단 과목 시트
 *
 * 좁은 화면의 하단 탭바와 과목 시트.
 */
(function () {
    'use strict';

    /* ===================== 과목 시트 ===================== */
    const sheetBtns = [
        document.getElementById('tabbarBrowse'), document.getElementById('gnbBrowse')
    ]
        .filter(Boolean);
    const sheet = document.getElementById('tabbarSheet');
    const scrim = document.getElementById('tabbarScrim');

    if (sheetBtns.length && sheet && scrim) {
        let lastSheetBtn = sheetBtns[0];

        /**
         * 과목 시트를 열거나 닫는다.
         *
         * @param open true면 연다
         */
        function toggleSheet(open) {
            sheet.hidden = !open;
            scrim.hidden = !open;
            sheetBtns.forEach(function (btn) {
                btn.setAttribute('aria-expanded', open ? 'true' : 'false');
            });
            document.body.classList.toggle('is-sheet-open', open);
            if (open) {
                const first = sheet.querySelector('.tabbar__sheet-item');
                if (first) first.focus();
            }
        }

        sheetBtns.forEach(function (btn) {
            btn.addEventListener('click', function () {
                lastSheetBtn = btn;
                toggleSheet(sheet.hidden);
            });
        });

        scrim.addEventListener('click', function () {
            toggleSheet(false);
        });

        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && !sheet.hidden) {
                toggleSheet(false);
                lastSheetBtn.focus();
            }
        });
    }
})();
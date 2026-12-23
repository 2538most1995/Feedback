// Shared 1-5 Rating Template Registry & Renderer (11 Distinct Styles)
// /Applications/MAMP/htdocs/Feedback/js/rating-templates.js

(function (global) {
    'use strict';

    const DEFAULT_ID = 'emoji-classic';

    const LEVELS_DESC = [
        { value: 5, label: 'มากที่สุด', emoji: '😍' },
        { value: 4, label: 'มาก', emoji: '😊' },
        { value: 3, label: 'ปานกลาง', emoji: '😐' },
        { value: 2, label: 'น้อย', emoji: '🙁' },
        { value: 1, label: 'น้อยที่สุด', emoji: '😡' }
    ];

    const LEVELS_ASC = [...LEVELS_DESC].reverse();

    const LEVEL_MAP = {
        5: { value: 5, label: 'มากที่สุด', emoji: '😍' },
        4: { value: 4, label: 'มาก', emoji: '😊' },
        3: { value: 3, label: 'ปานกลาง', emoji: '😐' },
        2: { value: 2, label: 'น้อย', emoji: '🙁' },
        1: { value: 1, label: 'น้อยที่สุด', emoji: '😡' }
    };

    const LIST = [
        {
            id: 'emoji-classic',
            name: 'อีโมจิคลาสสิก',
            subtitle: 'รูปแบบมาตรฐาน วงกลมอีโมจิ 5 อารมณ์',
            direction: 'desc',
            cumulative: false
        },
        {
            id: 'star-gold',
            name: 'ดาวทองเปล่งประกาย',
            subtitle: 'ให้คะแนน 1–5 ดาว เติมสีทองแบบสะสม',
            direction: 'asc',
            cumulative: true
        },
        {
            id: 'vector-mood',
            name: 'หน้ายิ้มเวกเตอร์พาสเทล',
            subtitle: 'ไอคอนสีหน้า SVG คมชัด สีพาสเทลพร้อมติ๊กถูก',
            direction: 'desc',
            cumulative: false
        },
        {
            id: 'heart-pulse',
            name: 'หัวใจความประทับใจ',
            subtitle: 'เติมหัวใจ 1–5 ดวง เหมาะกับงานบริการและกิจกรรม',
            direction: 'asc',
            cumulative: true
        },
        {
            id: 'pill-segmented',
            name: 'แถบสเกลโมเดิร์น',
            subtitle: 'แถบแคปซูลเชื่อมต่อ เรียบหรูสไตล์แอปยุคใหม่',
            direction: 'desc',
            cumulative: false
        },
        {
            id: 'likert-cards',
            name: 'การ์ดระดับคะแนน',
            subtitle: 'การ์ดตัวเลขเด่น แถบสีด้านบน พร้อมเครื่องหมายถูก',
            direction: 'desc',
            cumulative: false
        },
        {
            id: 'ribbon-medal',
            name: 'เหรียญรางวัลเกียรติยศ',
            subtitle: 'ไอคอนมงกุฎ เหรียญ และระดับคุณภาพ 5 ขั้น',
            direction: 'desc',
            cumulative: false
        },
        {
            id: 'thumb-meter',
            name: 'ไอคอนท่าทางความพอใจ',
            subtitle: 'ปุ่มสี่เหลี่ยมมนพร้อมสัญลักษณ์นิ้วโป้งและระดับพอใจ',
            direction: 'desc',
            cumulative: false
        },
        {
            id: 'battery-energy',
            name: 'ระดับพลังงานสเต็ปบาร์',
            subtitle: 'แท่งระดับสัญญาณไล่ความสูง 1–5 เติมสีตามระดับ',
            direction: 'asc',
            cumulative: true
        },
        {
            id: 'thermometer-heat',
            name: 'แถบสีไล่ระดับสเปกตรัม',
            subtitle: 'แถบสีเขียวถึงแดงพร้อมจุดบอกตำแหน่งสเกลชัดเจน',
            direction: 'desc',
            cumulative: false
        },
        {
            id: 'academic-bubble',
            name: 'วงกลมมาตรฐานวิจัย',
            subtitle: 'สเกลวงกลมแบบทางการ เหมาะกับงานวิชาการและราชการ',
            direction: 'desc',
            cumulative: false
        }
    ];

    const MAP = {};
    LIST.forEach(t => { MAP[t.id] = t; });

    function get(id) {
        return MAP[id] || MAP[DEFAULT_ID];
    }

    function isValid(id) {
        return Boolean(MAP[id]);
    }

    function escapeAttr(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    // --- Inline SVG Artwork Helpers (decorative, aria-hidden="true") ---
    function starSvg(cls) {
        return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4l2.92 5.91 6.53.95-4.72 4.6 1.11 6.5L12 17.28l-5.84 3.08 1.11-6.5-4.72-4.6 6.53-.95L12 2.4z" stroke-linejoin="round"/></svg>`;
    }

    function heartSvg(cls) {
        return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6l-1.35-1.23C5.8 14.98 2.6 12.08 2.6 8.5 2.6 5.6 4.88 3.4 7.7 3.4c1.62 0 3.18.76 4.3 1.96A5.78 5.78 0 0 1 16.3 3.4c2.82 0 5.1 2.2 5.1 5.1 0 3.58-3.2 6.48-8.05 10.88L12 20.6z" stroke-linejoin="round"/></svg>`;
    }

    function vectorMoodFaceSvg(val, cls) {
        const palettes = {
            5: { face: '#34D399', stroke: '#047857', cheek: '#A7F3D0' },
            4: { face: '#A3E635', stroke: '#3F6212', cheek: '#ECFCCB' },
            3: { face: '#FBBF24', stroke: '#92400E', cheek: '#FEF3C7' },
            2: { face: '#FB923C', stroke: '#9A3412', cheek: '#FFEDD5' },
            1: { face: '#F87171', stroke: '#991B1B', cheek: '#FEE2E2' }
        };
        const p = palettes[val] || palettes[3];
        let eyesAndMouth = '';
        if (val === 5) {
            eyesAndMouth = `
                <path d="M10.5 14.2c.8-1.6 2.6-1.6 3.4 0M22.1 14.2c.8-1.6 2.6-1.6 3.4 0" stroke="${p.stroke}" stroke-width="2.3" stroke-linecap="round" fill="none"/>
                <path d="M11 20.5c1.6 4.4 12.4 4.4 14 0z" fill="${p.stroke}"/>
                <path d="M14.2 22.8c2.2 1.2 5.4 1.2 7.6 0" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" fill="none"/>`;
        } else if (val === 4) {
            eyesAndMouth = `
                <circle cx="12.8" cy="14.2" r="1.9" fill="${p.stroke}"/>
                <circle cx="23.2" cy="14.2" r="1.9" fill="${p.stroke}"/>
                <path d="M12.2 21.2c2.2 3.3 9.4 3.3 11.6 0" stroke="${p.stroke}" stroke-width="2.3" stroke-linecap="round" fill="none"/>`;
        } else if (val === 3) {
            eyesAndMouth = `
                <circle cx="12.8" cy="14.4" r="1.9" fill="${p.stroke}"/>
                <circle cx="23.2" cy="14.4" r="1.9" fill="${p.stroke}"/>
                <line x1="12.8" y1="22.5" x2="23.2" y2="22.5" stroke="${p.stroke}" stroke-width="2.4" stroke-linecap="round"/>`;
        } else if (val === 2) {
            eyesAndMouth = `
                <circle cx="12.8" cy="14.4" r="1.9" fill="${p.stroke}"/>
                <circle cx="23.2" cy="14.4" r="1.9" fill="${p.stroke}"/>
                <path d="M13 24.4c2.4-2.6 7.6-2.6 10 0" stroke="${p.stroke}" stroke-width="2.3" stroke-linecap="round" fill="none"/>`;
        } else {
            eyesAndMouth = `
                <path d="M10.4 11.6l4.4 1.8M25.6 11.6l-4.4 1.8" stroke="${p.stroke}" stroke-width="2.1" stroke-linecap="round"/>
                <circle cx="12.8" cy="15.4" r="1.8" fill="${p.stroke}"/>
                <circle cx="23.2" cy="15.4" r="1.8" fill="${p.stroke}"/>
                <path d="M12 25.2c2.8-3.6 9.2-3.6 12 0" stroke="${p.stroke}" stroke-width="2.4" stroke-linecap="round" fill="none"/>`;
        }
        return `<svg class="${cls}" viewBox="0 0 36 36" aria-hidden="true">
            <circle cx="18" cy="18" r="15.5" fill="${p.face}" stroke="${p.stroke}" stroke-width="1.8"/>
            <circle cx="9.6" cy="18.6" r="2.2" fill="${p.cheek}" opacity="0.65"/>
            <circle cx="26.4" cy="18.6" r="2.2" fill="${p.cheek}" opacity="0.65"/>
            ${eyesAndMouth}
        </svg>`;
    }

    function medalIconSvg(val, cls) {
        if (val === 5) {
            // Crown / Trophy excellence
            return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8l4 4 5-7 5 7 4-4-2 10H5L3 8z"/><path d="M5 21h14"/></svg>`;
        }
        if (val === 4) {
            // Award Ribbon Medal
            return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="5.5"/><path d="M9.5 14l-1.5 7 4-2.2L16 21l-1.5-7"/><path d="M10.2 9l1.3 1.3 2.5-2.6"/></svg>`;
        }
        if (val === 3) {
            // Balanced Diamond Shield
            return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 9-8 9-8-9 8-9z"/><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/></svg>`;
        }
        if (val === 2) {
            // Improvement Triangle
            return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 4.3L2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9.5" x2="12" y2="14"/><circle cx="12" cy="17" r="1" fill="currentColor" stroke="none"/></svg>`;
        }
        // Alert Flag
        return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4"/><path d="M5 5h12l-2.5 4.5L17 14H5"/></svg>`;
    }

    function thumbIconSvg(val, cls) {
        if (val === 5) {
            // Sparkling Thumbs Up
            return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3zm0 0l3.6-6.2a1.7 1.7 0 0 1 3 .95L13 10h5.4a2 2 0 0 1 1.95 2.44l-1.2 5.4A2.2 2.2 0 0 1 17 19.6H7"/><path d="M18.5 3.5l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6.6-1.6z" fill="currentColor" stroke="none"/></svg>`;
        }
        if (val === 4) {
            // Classic Thumbs Up
            return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3zm0 0l3.6-6.2a1.7 1.7 0 0 1 3 .95L13 10h5.4a2 2 0 0 1 1.95 2.44l-1.2 5.4A2.2 2.2 0 0 1 17 19.6H7"/></svg>`;
        }
        if (val === 3) {
            // Neutral Equal / OK Circle
            return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><line x1="8.5" y1="10.2" x2="15.5" y2="10.2"/><line x1="8.5" y1="14.2" x2="15.5" y2="14.2"/></svg>`;
        }
        if (val === 2) {
            // Thumbs Down
            return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 13V4h3a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-3zm0 0l-3.6 6.2a1.7 1.7 0 0 1-3-.95L11 14H5.6a2 2 0 0 1-1.95-2.44l1.2-5.4A2.2 2.2 0 0 1 7 4.4h10"/></svg>`;
        }
        // Strong Dislike / Cross Circle
        return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><line x1="9" y1="9" x2="15" y2="15"/><line x1="15" y1="9" x2="9" y2="15"/></svg>`;
    }

    // Semantic per-level theme tokens
    const MOOD_THEME = {
        5: '--mood-bg:#ECFDF5;--mood-border:#10B981;--mood-shadow:rgba(16,185,129,0.28);--mood-text:#047857;',
        4: '--mood-bg:#F7FEE7;--mood-border:#84CC16;--mood-shadow:rgba(132,204,22,0.28);--mood-text:#4D7C0F;',
        3: '--mood-bg:#FFFBEB;--mood-border:#F59E0B;--mood-shadow:rgba(245,158,11,0.28);--mood-text:#B45309;',
        2: '--mood-bg:#FFF7ED;--mood-border:#F97316;--mood-shadow:rgba(249,115,22,0.28);--mood-text:#C2410C;',
        1: '--mood-bg:#FEF2F2;--mood-border:#EF4444;--mood-shadow:rgba(239,68,68,0.28);--mood-text:#B91C1C;'
    };

    const SEG_THEME = {
        5: '--seg-bg:#059669;--seg-shadow:rgba(5,150,105,0.32);',
        4: '--seg-bg:#65A30D;--seg-shadow:rgba(101,163,13,0.32);',
        3: '--seg-bg:#D97706;--seg-shadow:rgba(217,119,6,0.32);',
        2: '--seg-bg:#EA580C;--seg-shadow:rgba(234,88,12,0.32);',
        1: '--seg-bg:#DC2626;--seg-shadow:rgba(220,38,38,0.32);'
    };

    const CARD_THEME = {
        5: '--card-accent:#10B981;--card-bg:#ECFDF5;--card-shadow:rgba(16,185,129,0.18);--card-text:#065F46;',
        4: '--card-accent:#84CC16;--card-bg:#F7FEE7;--card-shadow:rgba(132,204,22,0.18);--card-text:#3F6212;',
        3: '--card-accent:#F59E0B;--card-bg:#FFFBEB;--card-shadow:rgba(245,158,11,0.18);--card-text:#92400E;',
        2: '--card-accent:#F97316;--card-bg:#FFF7ED;--card-shadow:rgba(249,115,22,0.18);--card-text:#9A3412;',
        1: '--card-accent:#EF4444;--card-bg:#FEF2F2;--card-shadow:rgba(239,68,68,0.18);--card-text:#991B1B;'
    };

    const MEDAL_THEME = {
        5: '--medal-bg:#FEF3C7;--medal-border:#D97706;--medal-color:#B45309;--medal-shadow:rgba(217,119,6,0.3);',
        4: '--medal-bg:#D1FAE5;--medal-border:#059669;--medal-color:#047857;--medal-shadow:rgba(5,150,105,0.28);',
        3: '--medal-bg:#E0F2FE;--medal-border:#0284C7;--medal-color:#0369A1;--medal-shadow:rgba(2,132,199,0.25);',
        2: '--medal-bg:#FFEDD5;--medal-border:#EA580C;--medal-color:#C2410C;--medal-shadow:rgba(234,88,12,0.25);',
        1: '--medal-bg:#FFE4E6;--medal-border:#E11D48;--medal-color:#BE123C;--medal-shadow:rgba(225,29,72,0.25);'
    };

    const THUMB_THEME = {
        5: '--thumb-color:#059669;--thumb-soft:#ECFDF5;--thumb-shadow:rgba(5,150,105,0.3);',
        4: '--thumb-color:#2563EB;--thumb-soft:#EFF6FF;--thumb-shadow:rgba(37,99,235,0.28);',
        3: '--thumb-color:#D97706;--thumb-soft:#FFFBEB;--thumb-shadow:rgba(217,119,6,0.28);',
        2: '--thumb-color:#EA580C;--thumb-soft:#FFF7ED;--thumb-shadow:rgba(234,88,12,0.28);',
        1: '--thumb-color:#DC2626;--thumb-soft:#FEF2F2;--thumb-shadow:rgba(220,38,38,0.28);'
    };

    const BAR_THEME = {
        1: '--bar-h:28%;--bar-color:#EF4444;--bar-shadow:rgba(239,68,68,0.28);--bar-text:#B91C1C;',
        2: '--bar-h:44%;--bar-color:#F97316;--bar-shadow:rgba(249,115,22,0.28);--bar-text:#C2410C;',
        3: '--bar-h:62%;--bar-color:#F59E0B;--bar-shadow:rgba(245,158,11,0.28);--bar-text:#B45309;',
        4: '--bar-h:80%;--bar-color:#84CC16;--bar-shadow:rgba(132,204,22,0.28);--bar-text:#4D7C0F;',
        5: '--bar-h:100%;--bar-color:#10B981;--bar-shadow:rgba(16,185,129,0.32);--bar-text:#047857;'
    };

    const HEAT_THEME = {
        5: '--heat-soft:#DCFCE7;--heat-border:#86EFAC;--heat-solid:#10B981;--heat-text:#065F46;--heat-shadow:rgba(16,185,129,0.3);',
        4: '--heat-soft:#ECFCCB;--heat-border:#BEF264;--heat-solid:#65A30D;--heat-text:#3F6212;--heat-shadow:rgba(101,163,13,0.3);',
        3: '--heat-soft:#FEF3C7;--heat-border:#FCD34D;--heat-solid:#F59E0B;--heat-text:#92400E;--heat-shadow:rgba(245,158,11,0.3);',
        2: '--heat-soft:#FFEDD5;--heat-border:#FDBA74;--heat-solid:#F97316;--heat-text:#9A3412;--heat-shadow:rgba(249,115,22,0.3);',
        1: '--heat-soft:#FEE2E2;--heat-border:#FCA5A5;--heat-solid:#EF4444;--heat-text:#991B1B;--heat-shadow:rgba(239,68,68,0.3);'
    };

    function renderOptionVisual(templateId, lvl) {
        const v = lvl.value;
        switch (templateId) {
            case 'star-gold':
                return `
                    <span class="rt-star-wrap">${starSvg('rt-star-svg')}</span>
                    <span class="rt-num">${v}</span>
                    <span class="rt-label">${lvl.label}</span>
                `;
            case 'vector-mood':
                return `
                    <span class="rt-face-badge">${vectorMoodFaceSvg(v, 'rt-face-svg')}</span>
                    <span class="rt-num">${v}</span>
                    <span class="rt-label">${lvl.label}</span>
                `;
            case 'heart-pulse':
                return `
                    <span class="rt-heart-wrap">${heartSvg('rt-heart-svg')}</span>
                    <span class="rt-num">${v}</span>
                    <span class="rt-label">${lvl.label}</span>
                `;
            case 'pill-segmented':
                return `
                    <span class="rt-num">${v}</span>
                    <span class="rt-label">${lvl.label}</span>
                `;
            case 'likert-cards':
                return `
                    <span class="rt-card-check" aria-hidden="true">
                        <svg viewBox="0 0 16 16" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.3L6.5 11.2L12.5 5"/></svg>
                    </span>
                    <span class="rt-num">${v}</span>
                    <span class="rt-label">${lvl.label}</span>
                `;
            case 'ribbon-medal':
                return `
                    <span class="rt-medal-ring">${medalIconSvg(v, 'rt-medal-svg')}</span>
                    <span class="rt-num">${v}</span>
                    <span class="rt-label">${lvl.label}</span>
                `;
            case 'thumb-meter':
                return `
                    <span class="rt-thumb-tile">${thumbIconSvg(v, 'rt-thumb-svg')}</span>
                    <span class="rt-num">${v}</span>
                    <span class="rt-label">${lvl.label}</span>
                `;
            case 'battery-energy':
                return `
                    <span class="rt-bar-stage"><span class="rt-bar-pillar" aria-hidden="true"></span></span>
                    <span class="rt-num">${v}</span>
                    <span class="rt-label">${lvl.label}</span>
                `;
            case 'thermometer-heat':
                return `
                    <span class="rt-heat-cap">${v}</span>
                    <span class="rt-heat-dot" aria-hidden="true"></span>
                    <span class="rt-label">${lvl.label}</span>
                `;
            case 'academic-bubble':
                return `
                    <span class="rt-bubble-circle">${v}</span>
                    <span class="rt-label">${lvl.label}</span>
                `;
            case 'emoji-classic':
            default:
                return `
                    <span class="rt-emoji-circle" aria-hidden="true">${lvl.emoji}</span>
                    <span class="rt-num">${v}</span>
                    <span class="rt-label">${lvl.label}</span>
                `;
        }
    }

    function getOptionStyle(templateId, val) {
        switch (templateId) {
            case 'vector-mood': return MOOD_THEME[val] || '';
            case 'pill-segmented': return SEG_THEME[val] || '';
            case 'likert-cards': return CARD_THEME[val] || '';
            case 'ribbon-medal': return MEDAL_THEME[val] || '';
            case 'thumb-meter': return THUMB_THEME[val] || '';
            case 'battery-energy': return BAR_THEME[val] || '';
            case 'thermometer-heat': return HEAT_THEME[val] || '';
            default: return '';
        }
    }

    function render(templateId, opts) {
        const options = opts || {};
        const tpl = get(templateId);
        const levels = tpl.direction === 'asc' ? LEVELS_ASC : LEVELS_DESC;
        const name = escapeAttr(options.name || 'rating_preview');
        const required = Boolean(options.required);
        const selectedVal = options.selectedValue ? Number(options.selectedValue) : 0;
        const showCaption = Boolean(options.showCaption);

        const itemsHtml = levels.map((lvl, idx) => {
            const isChecked = selectedVal === lvl.value;
            const isLit = tpl.cumulative && selectedVal > 0 && lvl.value <= selectedVal;
            const isExact = selectedVal === lvl.value;
            const optClasses = ['rt-option'];
            if (isLit) optClasses.push('is-lit');
            if (isExact) optClasses.push('is-exact');
            const styleAttr = getOptionStyle(tpl.id, lvl.value);
            const reqAttr = required && idx === 0 ? 'required' : '';
            const checkedAttr = isChecked ? 'checked' : '';
            return `
                <label class="${optClasses.join(' ')}" data-val="${lvl.value}" ${styleAttr ? `style="${styleAttr}"` : ''}>
                    <input class="rt-radio" type="radio" name="${name}" value="${lvl.value}" ${reqAttr} ${checkedAttr}>
                    <span class="rt-visual">
                        ${renderOptionVisual(tpl.id, lvl)}
                    </span>
                </label>
            `;
        }).join('');

        const captionText = selectedVal && LEVEL_MAP[selectedVal]
            ? `<span class="rt-selected-pill">คะแนนที่เลือก: ${selectedVal} (${LEVEL_MAP[selectedVal].label})</span>`
            : `<span class="rt-selected-pill" style="opacity:0.75;">ลองแตะเลือกคะแนน 1–5 เพื่อดูเอฟเฟกต์</span>`;

        return `
            <div class="rt-group rt-tpl-${tpl.id}" data-template="${tpl.id}" data-cumulative="${tpl.cumulative ? '1' : '0'}">
                <div class="rt-grid">
                    ${itemsHtml}
                </div>
                ${showCaption ? `<div class="rt-selected-caption" aria-live="polite">${captionText}</div>` : ''}
            </div>
        `;
    }

    function syncCumulativeGroup(group, hoverVal) {
        if (!group || group.dataset.cumulative !== '1') return;
        const checkedInput = group.querySelector('input[type="radio"]:checked');
        const selectedVal = checkedInput ? Number(checkedInput.value) : 0;
        const opts = group.querySelectorAll('.rt-option');
        opts.forEach(opt => {
            const v = Number(opt.dataset.val || 0);
            opt.classList.toggle('is-lit', selectedVal > 0 && v <= selectedVal);
            opt.classList.toggle('is-exact', selectedVal > 0 && v === selectedVal);
            opt.classList.toggle('is-hover-lit', hoverVal > 0 && v <= hoverVal);
        });
    }

    function bindInteractions(root, config) {
        const container = root || document;
        const onSelect = config && typeof config.onSelect === 'function' ? config.onSelect : null;
        const groups = container.querySelectorAll('.rt-group');

        groups.forEach(group => {
            if (group.dataset.rtBound === '1') return;
            group.dataset.rtBound = '1';

            const isCumulative = group.dataset.cumulative === '1';

            if (isCumulative) {
                syncCumulativeGroup(group, 0);
                group.querySelectorAll('.rt-option').forEach(opt => {
                    opt.addEventListener('mouseenter', () => {
                        syncCumulativeGroup(group, Number(opt.dataset.val || 0));
                    });
                });
                group.addEventListener('mouseleave', () => {
                    syncCumulativeGroup(group, 0);
                });
            }

            group.querySelectorAll('input[type="radio"]').forEach(input => {
                input.addEventListener('change', (e) => {
                    const val = Number(e.target.value || 0);
                    if (isCumulative) {
                        syncCumulativeGroup(group, 0);
                    }
                    const caption = group.querySelector('.rt-selected-caption');
                    if (caption && LEVEL_MAP[val]) {
                        caption.innerHTML = `<span class="rt-selected-pill" style="background:#EEF2FF;color:#3730A3;">คะแนนที่เลือก: ${val} (${LEVEL_MAP[val].label})</span>`;
                    }
                    if (onSelect) {
                        onSelect(e, val, group);
                    }
                });
            });
        });
    }

    function renderMiniPreview(templateId) {
        const tpl = get(templateId);
        switch (tpl.id) {
            case 'star-gold':
                return `<div class="rt-mini-row">${[1, 2, 3, 4, 5].map(i => {
                    const active = i <= 4;
                    return `<svg class="rt-mini-star" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4l2.92 5.91 6.53.95-4.72 4.6 1.11 6.5L12 17.28l-5.84 3.08 1.11-6.5-4.72-4.6 6.53-.95L12 2.4z" fill="${active ? '#F59E0B' : '#E2E8F0'}" stroke="${active ? '#D97706' : '#CBD5E1'}" stroke-width="1.3"/></svg>`;
                }).join('')}</div>`;
            case 'vector-mood':
                return `<div class="rt-mini-row">${[5, 4, 3, 2, 1].map(v =>
                    `<span style="width:27px;height:27px;display:inline-flex;opacity:${v === 5 ? 1 : 0.72};">${vectorMoodFaceSvg(v, '')}</span>`
                ).join('')}</div>`;
            case 'heart-pulse':
                return `<div class="rt-mini-row">${[1, 2, 3, 4, 5].map(i => {
                    const active = i <= 4;
                    return `<svg class="rt-mini-heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6l-1.35-1.23C5.8 14.98 2.6 12.08 2.6 8.5 2.6 5.6 4.88 3.4 7.7 3.4c1.62 0 3.18.76 4.3 1.96A5.78 5.78 0 0 1 16.3 3.4c2.82 0 5.1 2.2 5.1 5.1 0 3.58-3.2 6.48-8.05 10.88L12 20.6z" fill="${active ? '#E11D48' : '#FFE4E6'}" stroke="${active ? '#BE123C' : '#FDA4AF'}" stroke-width="1.6"/></svg>`;
                }).join('')}</div>`;
            case 'pill-segmented':
                return `<div class="rt-mini-row" style="background:#E2E8F0;padding:3px;border-radius:9px;gap:3px;">${[5, 4, 3, 2, 1].map(v =>
                    `<span class="rt-mini-seg ${v === 5 ? 'is-hi' : ''}">${v}</span>`
                ).join('')}</div>`;
            case 'likert-cards': {
                const colors = { 5: '#10B981', 4: '#84CC16', 3: '#F59E0B', 2: '#F97316', 1: '#EF4444' };
                return `<div class="rt-mini-row" style="gap:4px;">${[5, 4, 3, 2, 1].map(v =>
                    `<span class="rt-mini-card ${v === 5 ? 'is-hi' : ''}" style="--mc:${colors[v]};">${v}</span>`
                ).join('')}</div>`;
            }
            case 'ribbon-medal':
                return `<div class="rt-mini-row">${[5, 4, 3, 2, 1].map(v =>
                    `<span class="rt-mini-medal ${v === 5 ? 'is-hi' : ''}">${medalIconSvg(v, '')}</span>`
                ).join('')}</div>`;
            case 'thumb-meter':
                return `<div class="rt-mini-row">${[5, 4, 3, 2, 1].map(v =>
                    `<span class="rt-mini-tile ${v === 5 ? 'is-hi' : ''}">${thumbIconSvg(v, '')}</span>`
                ).join('')}</div>`;
            case 'battery-energy': {
                const bars = [
                    { h: 9, c: '#EF4444', on: true },
                    { h: 14, c: '#F97316', on: true },
                    { h: 19, c: '#F59E0B', on: true },
                    { h: 25, c: '#84CC16', on: true },
                    { h: 30, c: '#CBD5E1', on: false }
                ];
                return `<div class="rt-mini-bar-wrap">${bars.map(b =>
                    `<span class="rt-mini-bar" style="height:${b.h}px;background:${b.c};"></span>`
                ).join('')}</div>`;
            }
            case 'thermometer-heat': {
                const heats = [
                    { v: 5, bg: '#10B981', fg: '#FFFFFF' },
                    { v: 4, bg: '#ECFCCB', fg: '#3F6212' },
                    { v: 3, bg: '#FEF3C7', fg: '#92400E' },
                    { v: 2, bg: '#FFEDD5', fg: '#9A3412' },
                    { v: 1, bg: '#FEE2E2', fg: '#991B1B' }
                ];
                return `<div class="rt-mini-row" style="gap:4px;">${heats.map(h =>
                    `<span class="rt-mini-heat" style="background:${h.bg};color:${h.fg};">${h.v}</span>`
                ).join('')}</div>`;
            }
            case 'academic-bubble':
                return `<div class="rt-mini-bubble-row">${[5, 4, 3, 2, 1].map(v =>
                    `<span class="rt-mini-bubble ${v === 5 ? 'is-hi' : ''}">${v}</span>`
                ).join('')}</div>`;
            case 'emoji-classic':
            default:
                return `<div class="rt-mini-row">${LEVELS_DESC.map(l =>
                    `<span class="rt-mini-emoji ${l.value === 5 ? 'is-hi' : ''}">${l.emoji}</span>`
                ).join('')}</div>`;
        }
    }

    global.RatingTemplates = {
        DEFAULT_ID,
        LIST,
        LEVELS_DESC,
        LEVELS_ASC,
        LEVEL_MAP,
        get,
        isValid,
        render,
        renderMiniPreview,
        bindInteractions
    };
})(window);

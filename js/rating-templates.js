// Shared 1-5 Rating Template Registry & Renderer (21 Distinct Styles)
// /Applications/MAMP/htdocs/Feedback/js/rating-templates.js

(function (global) {
    'use strict';

    const DEFAULT_ID = 'emoji-classic';

    const LEVELS_DESC = [
        { value: 5, label: 'มากที่สุด', emoji: '😍', grade: 'A' },
        { value: 4, label: 'มาก', emoji: '😊', grade: 'B' },
        { value: 3, label: 'ปานกลาง', emoji: '😐', grade: 'C' },
        { value: 2, label: 'น้อย', emoji: '🙁', grade: 'D' },
        { value: 1, label: 'น้อยที่สุด', emoji: '😡', grade: 'F' }
    ];

    const LEVELS_ASC = [...LEVELS_DESC].reverse();

    const LEVEL_MAP = {
        5: { value: 5, label: 'มากที่สุด', emoji: '😍', grade: 'A' },
        4: { value: 4, label: 'มาก', emoji: '😊', grade: 'B' },
        3: { value: 3, label: 'ปานกลาง', emoji: '😐', grade: 'C' },
        2: { value: 2, label: 'น้อย', emoji: '🙁', grade: 'D' },
        1: { value: 1, label: 'น้อยที่สุด', emoji: '😡', grade: 'F' }
    };

    const CATEGORIES = [
        { id: 'all', label: 'ทั้งหมด' },
        { id: 'mood', label: 'อีโมจิ & คาแรกเตอร์' },
        { id: 'icon', label: 'ดาว & ไอคอน' },
        { id: 'scale', label: 'สเกล & มาตรวัด' },
        { id: 'formal', label: 'การ์ด & ทางการ' }
    ];

    const LIST = [
        {
            id: 'emoji-classic',
            name: 'อีโมจิคลาสสิก',
            subtitle: 'รูปแบบมาตรฐาน วงกลมอีโมจิ 5 อารมณ์',
            category: 'mood',
            direction: 'desc',
            cumulative: false
        },
        {
            id: 'star-gold',
            name: 'ดาวทองเปล่งประกาย',
            subtitle: 'ให้คะแนน 1–5 ดาว เติมสีทองแบบสะสม',
            category: 'icon',
            direction: 'asc',
            cumulative: true
        },
        {
            id: 'vector-mood',
            name: 'หน้ายิ้มเวกเตอร์พาสเทล',
            subtitle: 'ไอคอนสีหน้า SVG คมชัด สีพาสเทลพร้อมติ๊กถูก',
            category: 'mood',
            direction: 'desc',
            cumulative: false
        },
        {
            id: 'heart-pulse',
            name: 'หัวใจความประทับใจ',
            subtitle: 'เติมหัวใจ 1–5 ดวง เหมาะกับงานบริการและกิจกรรม',
            category: 'icon',
            direction: 'asc',
            cumulative: true
        },
        {
            id: 'pill-segmented',
            name: 'แถบสเกลโมเดิร์น',
            subtitle: 'แถบแคปซูลเชื่อมต่อ เรียบหรูสไตล์แอปยุคใหม่',
            category: 'scale',
            direction: 'desc',
            cumulative: false
        },
        {
            id: 'likert-cards',
            name: 'การ์ดระดับคะแนน',
            subtitle: 'การ์ดตัวเลขเด่น แถบสีด้านบน พร้อมเครื่องหมายถูก',
            category: 'formal',
            direction: 'desc',
            cumulative: false
        },
        {
            id: 'ribbon-medal',
            name: 'เหรียญรางวัลเกียรติยศ',
            subtitle: 'ไอคอนมงกุฎ เหรียญ และระดับคุณภาพ 5 ขั้น',
            category: 'icon',
            direction: 'desc',
            cumulative: false
        },
        {
            id: 'thumb-meter',
            name: 'ไอคอนท่าทางความพอใจ',
            subtitle: 'ปุ่มสี่เหลี่ยมมนพร้อมสัญลักษณ์นิ้วโป้งและระดับพอใจ',
            category: 'icon',
            direction: 'desc',
            cumulative: false
        },
        {
            id: 'battery-energy',
            name: 'ระดับพลังงานสเต็ปบาร์',
            subtitle: 'แท่งระดับสัญญาณไล่ความสูง 1–5 เติมสีตามระดับ',
            category: 'scale',
            direction: 'asc',
            cumulative: true
        },
        {
            id: 'thermometer-heat',
            name: 'แถบสีไล่ระดับสเปกตรัม',
            subtitle: 'แถบสีเขียวถึงแดงพร้อมจุดบอกตำแหน่งสเกลชัดเจน',
            category: 'scale',
            direction: 'desc',
            cumulative: false
        },
        {
            id: 'academic-bubble',
            name: 'วงกลมมาตรฐานวิจัย',
            subtitle: 'สเกลวงกลมแบบทางการ เหมาะกับงานวิชาการและราชการ',
            category: 'formal',
            direction: 'desc',
            cumulative: false
        },
        // --- 10 Brand-New Diverse Templates (#12 - #21) ---
        {
            id: 'flame-streak',
            name: 'เปลวไฟความประทับใจ',
            subtitle: 'จุดเปลวไฟสะสม 1–5 ดวง สดใส เหมาะกับเวิร์กชอปและอบรม',
            category: 'icon',
            direction: 'asc',
            cumulative: true
        },
        {
            id: 'gem-diamond',
            name: 'เพชรเจียระไนพรีเมียม',
            subtitle: 'เพชรสีฟ้าครามสะสม 1–5 เม็ด หรูหราสำหรับงานบริการ',
            category: 'icon',
            direction: 'asc',
            cumulative: true
        },
        {
            id: 'weather-sky',
            name: 'สภาพอากาศความรู้สึก',
            subtitle: 'แดดสดใสถึงพายุฝน สื่อความพึงพอใจเข้าใจง่ายในพริบตา',
            category: 'mood',
            direction: 'desc',
            cumulative: false
        },
        {
            id: 'plant-growth',
            name: 'ต้นไม้แห่งการเติบโต',
            subtitle: 'เมล็ดพันธุ์ถึงต้นไม้ใหญ่ เหมาะกับงานศึกษาและพัฒนาผู้เรียน',
            category: 'icon',
            direction: 'asc',
            cumulative: false
        },
        {
            id: 'grade-stamp',
            name: 'ตราประทับเกรด A–F',
            subtitle: 'ตราประทับเกรด A B C D F ชัดเจนแนวประเมินมาตรฐาน',
            category: 'formal',
            direction: 'desc',
            cumulative: false
        },
        {
            id: 'dot-step-slider',
            name: 'สเกลจุดเชื่อมต่อ',
            subtitle: 'เส้นสไลเดอร์จุด 5 ระดับ เติมแถบสีตามช่วงคะแนนที่เลือก',
            category: 'scale',
            direction: 'asc',
            cumulative: true
        },
        {
            id: 'swiss-minimal',
            name: 'เรียบหรูสไตล์มินิมอล',
            subtitle: 'ตารางตัวเลขขาว-ดำคมชัด สไตล์งานออกแบบสวิสระดับผู้บริหาร',
            category: 'formal',
            direction: 'desc',
            cumulative: false
        },
        {
            id: 'soft-3d-keys',
            name: 'ปุ่มกด 3D นุ่มมือ',
            subtitle: 'แป้นปุ่มนูน 3 มิติ ยุบตัวเมื่อแตะเลือก สนุกและกดง่ายบนมือถือ',
            category: 'formal',
            direction: 'desc',
            cumulative: false
        },
        {
            id: 'speed-gauge',
            name: 'มาตรวัดระดับคะแนน',
            subtitle: 'หน้าปัดเกจวัดเข็มชี้ 5 ระดับ ตั้งแต่แดงถึงเขียวมรกต',
            category: 'scale',
            direction: 'asc',
            cumulative: false
        },
        {
            id: 'cat-mascot',
            name: 'น้องแมวอารมณ์ดี',
            subtitle: 'คาแรกเตอร์น้องแมว 5 อารมณ์ น่ารัก เป็นกันเองกับผู้ตอบ',
            category: 'mood',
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

    function flameSvg(cls, activeColor, coreColor) {
        const fillOuter = activeColor ? `fill="${activeColor}"` : 'fill="currentColor"';
        const coreClass = activeColor ? '' : 'class="rt-flame-core"';
        const fillCore = coreColor ? `fill="${coreColor}"` : '';
        return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">
            <path ${fillOuter} d="M12.6 2.2c.4 3.1-1.6 4.9-2.8 6.4-1.2 1.5-2.1 2.9-2.1 4.8 0 2.5 1.9 4.7 4.4 4.7 2.8 0 4.9-2.2 4.9-5.1 0-1.9-.9-3.6-2.1-4.8.2 1.3-.4 2.4-1.2 2.8.5-2.2.3-6.1-1.1-8.8zM12 22c-4.3 0-7.5-3.2-7.5-7.6 0-3.2 1.8-5.9 3.6-8 1.5-1.7 3.1-3.4 3.4-5.4.1-.5.8-.7 1.2-.3 2.7 2.5 4.2 5.4 4.1 8.1.9.8 2.7 2.9 2.7 5.6 0 4.4-3.2 7.6-7.5 7.6z"/>
            <path ${coreClass} ${fillCore} d="M12.2 12.2c.8 1.2 2.1 2.5 2.1 4.2 0 1.4-1 2.6-2.3 2.6-1.3 0-2.3-1.1-2.3-2.5 0-1.5 1.3-2.9 2.5-4.3z"/>
        </svg>`;
    }

    function gemSvg(cls, fillColor, strokeColor) {
        const f = fillColor || 'currentColor';
        const s = strokeColor || '#FFFFFF';
        return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">
            <polygon points="6.2,3.5 17.8,3.5 22,9.2 12,21 2,9.2" fill="${f}" opacity="0.92"/>
            <polyline points="2,9.2 22,9.2" stroke="${s}" stroke-width="1.3" fill="none" opacity="0.7"/>
            <polyline points="6.2,3.5 9.2,9.2 12,21 14.8,9.2 17.8,3.5" stroke="${s}" stroke-width="1.2" fill="none" opacity="0.7"/>
        </svg>`;
    }

    function weatherSvg(val, cls) {
        if (val === 5) {
            return `<svg class="${cls}" viewBox="0 0 36 36" aria-hidden="true">
                <circle cx="18" cy="18" r="7.2" fill="#F59E0B" stroke="#D97706" stroke-width="1.5"/>
                <g stroke="#F59E0B" stroke-width="2.2" stroke-linecap="round">
                    <line x1="18" y1="4.5" x2="18" y2="7.5"/><line x1="18" y1="28.5" x2="18" y2="31.5"/>
                    <line x1="4.5" y1="18" x2="7.5" y2="18"/><line x1="28.5" y1="18" x2="31.5" y2="18"/>
                    <line x1="8.4" y1="8.4" x2="10.6" y2="10.6"/><line x1="25.4" y1="25.4" x2="27.6" y2="27.6"/>
                    <line x1="27.6" y1="8.4" x2="25.4" y2="10.6"/><line x1="10.6" y1="25.4" x2="8.4" y2="27.6"/>
                </g>
            </svg>`;
        }
        if (val === 4) {
            return `<svg class="${cls}" viewBox="0 0 36 36" aria-hidden="true">
                <circle cx="22.5" cy="13.5" r="5.5" fill="#FBBF24" stroke="#D97706" stroke-width="1.3"/>
                <path d="M11 26h13.5a4.5 4.5 0 0 0 .8-8.9A6.2 6.2 0 0 0 13.4 15a5 5 0 0 0-2.4 11z" fill="#FFFFFF" stroke="#38BDF8" stroke-width="1.8" stroke-linejoin="round"/>
            </svg>`;
        }
        if (val === 3) {
            return `<svg class="${cls}" viewBox="0 0 36 36" aria-hidden="true">
                <path d="M10.5 25.5h15a5 5 0 0 0 .8-9.9 7 7 0 0 0-13.5-1.5 5.4 5.4 0 0 0-2.3 11.4z" fill="#E2E8F0" stroke="#64748B" stroke-width="1.8" stroke-linejoin="round"/>
            </svg>`;
        }
        if (val === 2) {
            return `<svg class="${cls}" viewBox="0 0 36 36" aria-hidden="true">
                <path d="M10.5 21.5h15a4.6 4.6 0 0 0 .7-9.1 6.4 6.4 0 0 0-12.4-1.3 5 5 0 0 0-3.3 10.4z" fill="#CBD5E1" stroke="#475569" stroke-width="1.7" stroke-linejoin="round"/>
                <g stroke="#3B82F6" stroke-width="2" stroke-linecap="round">
                    <line x1="13" y1="25" x2="11.5" y2="29"/><line x1="18.5" y1="25" x2="17" y2="29"/><line x1="24" y1="25" x2="22.5" y2="29"/>
                </g>
            </svg>`;
        }
        return `<svg class="${cls}" viewBox="0 0 36 36" aria-hidden="true">
            <path d="M10.5 20.5h15a4.5 4.5 0 0 0 .7-8.9 6.3 6.3 0 0 0-12.3-1.3 4.8 4.8 0 0 0-3.4 10.2z" fill="#94A3B8" stroke="#334155" stroke-width="1.7" stroke-linejoin="round"/>
            <polygon points="19,20.5 14.5,27 18.2,27 16.5,32.5 22.8,24.8 19,24.8" fill="#EF4444" stroke="#B91C1C" stroke-width="0.9" stroke-linejoin="round"/>
        </svg>`;
    }

    function plantSvg(val, cls) {
        if (val === 1) {
            return `<svg class="${cls}" viewBox="0 0 36 36" aria-hidden="true">
                <path d="M8 27c4-2.5 16-2.5 20 0" stroke="#92400E" stroke-width="2.2" stroke-linecap="round" fill="none"/>
                <ellipse cx="18" cy="21.5" rx="4.2" ry="5.6" transform="rotate(-18 18 21.5)" fill="#D97706" stroke="#92400E" stroke-width="1.6"/>
            </svg>`;
        }
        if (val === 2) {
            return `<svg class="${cls}" viewBox="0 0 36 36" aria-hidden="true">
                <path d="M9 28c4-2 14-2 18 0" stroke="#92400E" stroke-width="2" stroke-linecap="round" fill="none"/>
                <path d="M18 27V16" stroke="#16A34A" stroke-width="2.4" stroke-linecap="round"/>
                <path d="M18 19c-4.5-.5-6.5-3.5-5.8-6.2 3.3-.4 6 1.5 5.8 6.2z" fill="#84CC16" stroke="#4D7C0F" stroke-width="1.4" stroke-linejoin="round"/>
                <path d="M18 18c4.2-.6 6-3 5.4-5.4-3-.3-5.4 1.3-5.4 5.4z" fill="#A3E635" stroke="#4D7C0F" stroke-width="1.4" stroke-linejoin="round"/>
            </svg>`;
        }
        if (val === 3) {
            return `<svg class="${cls}" viewBox="0 0 36 36" aria-hidden="true">
                <path d="M9 29c4-2 14-2 18 0" stroke="#92400E" stroke-width="2" stroke-linecap="round" fill="none"/>
                <path d="M18 28V12" stroke="#15803D" stroke-width="2.4" stroke-linecap="round"/>
                <path d="M18 22c-5 0-8-3-7-6.5 3.8-.3 7 2 7 6.5z" fill="#4ADE80" stroke="#15803D" stroke-width="1.4"/>
                <path d="M18 20c5 0 8-3 7-6.5-3.8-.3-7 2-7 6.5z" fill="#22C55E" stroke="#15803D" stroke-width="1.4"/>
                <path d="M18 13c-3-2.5-2.5-6 0-7.5 2.5 1.5 3 5 0 7.5z" fill="#86EFAC" stroke="#15803D" stroke-width="1.3"/>
            </svg>`;
        }
        if (val === 4) {
            return `<svg class="${cls}" viewBox="0 0 36 36" aria-hidden="true">
                <rect x="15.8" y="21" width="4.4" height="9" rx="1.5" fill="#92400E"/>
                <circle cx="18" cy="14" r="8.5" fill="#22C55E" stroke="#15803D" stroke-width="1.6"/>
                <circle cx="12.5" cy="17.5" r="4.8" fill="#4ADE80" stroke="#15803D" stroke-width="1.4"/>
                <circle cx="23.5" cy="17.5" r="4.8" fill="#4ADE80" stroke="#15803D" stroke-width="1.4"/>
                <circle cx="15" cy="12" r="2" fill="#FDE047"/><circle cx="21.5" cy="15" r="2" fill="#FDE047"/>
            </svg>`;
        }
        return `<svg class="${cls}" viewBox="0 0 36 36" aria-hidden="true">
            <rect x="15.5" y="22" width="5" height="9" rx="1.6" fill="#78350F"/>
            <circle cx="18" cy="14.2" r="9.2" fill="#10B981" stroke="#047857" stroke-width="1.6"/>
            <circle cx="11.2" cy="17.5" r="5.2" fill="#34D399" stroke="#047857" stroke-width="1.4"/>
            <circle cx="24.8" cy="17.5" r="5.2" fill="#34D399" stroke="#047857" stroke-width="1.4"/>
            <circle cx="14.2" cy="11.8" r="2.2" fill="#FBBF24"/><circle cx="22" cy="12.2" r="2.2" fill="#FB7185"/><circle cx="18.2" cy="17" r="2.2" fill="#FDE047"/>
            <path d="M28.5 5.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7.7-1.8z" fill="#F59E0B"/>
        </svg>`;
    }

    function gaugeSvg(val, cls) {
        const colors = { 1: '#EF4444', 2: '#F97316', 3: '#F59E0B', 4: '#84CC16', 5: '#10B981' };
        const angles = { 1: -72, 2: -36, 3: 0, 4: 36, 5: 72 };
        const dashes = { 1: '13 66', 2: '26 66', 3: '39 66', 4: '52 66', 5: '66 66' };
        const c = colors[val] || '#10B981';
        const ang = angles[val] ?? 0;
        const dash = dashes[val] || '39 66';
        return `<svg class="${cls}" viewBox="0 0 56 36" aria-hidden="true">
            <path d="M7 30 A21 21 0 0 1 49 30" fill="none" stroke="#E2E8F0" stroke-width="6" stroke-linecap="round"/>
            <path d="M7 30 A21 21 0 0 1 49 30" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${dash}"/>
            <g transform="rotate(${ang} 28 30)">
                <line x1="28" y1="30" x2="28" y2="12.5" stroke="#1E293B" stroke-width="2.4" stroke-linecap="round"/>
            </g>
            <circle cx="28" cy="30" r="3.4" fill="#1E293B"/>
            <circle cx="28" cy="30" r="1.4" fill="#FFFFFF"/>
        </svg>`;
    }

    function catMascotSvg(val, cls) {
        const palettes = {
            5: { fur: '#FDE68A', stroke: '#B45309', ear: '#FCA5A5' },
            4: { fur: '#DCFCE7', stroke: '#15803D', ear: '#FDBA74' },
            3: { fur: '#E0F2FE', stroke: '#0369A1', ear: '#CBD5E1' },
            2: { fur: '#FFEDD5', stroke: '#C2410C', ear: '#FED7AA' },
            1: { fur: '#FFE4E6', stroke: '#BE123C', ear: '#FDA4AF' }
        };
        const p = palettes[val] || palettes[3];
        let face = '';
        if (val === 5) {
            face = `
                <path d="M11.5 18.5c1-2 3-2 4 0M22.5 18.5c1-2 3-2 4 0" stroke="${p.stroke}" stroke-width="2.1" stroke-linecap="round" fill="none"/>
                <path d="M16.2 22.8c1.1 1.6 2.3 1.4 2.8.3.5 1.1 1.7 1.3 2.8-.3" stroke="${p.stroke}" stroke-width="1.8" stroke-linecap="round" fill="none"/>
                <circle cx="11.2" cy="22.5" r="1.8" fill="#FB7185" opacity="0.55"/><circle cx="26.8" cy="22.5" r="1.8" fill="#FB7185" opacity="0.55"/>`;
        } else if (val === 4) {
            face = `
                <circle cx="13.8" cy="18.2" r="1.8" fill="${p.stroke}"/><circle cx="24.2" cy="18.2" r="1.8" fill="${p.stroke}"/>
                <path d="M16.2 22.8c1 1.3 2.2 1.1 2.8.2.6.9 1.8 1.1 2.8-.2" stroke="${p.stroke}" stroke-width="1.8" stroke-linecap="round" fill="none"/>`;
        } else if (val === 3) {
            face = `
                <circle cx="13.8" cy="18.5" r="1.8" fill="${p.stroke}"/><circle cx="24.2" cy="18.5" r="1.8" fill="${p.stroke}"/>
                <line x1="16" y1="23.5" x2="22" y2="23.5" stroke="${p.stroke}" stroke-width="1.9" stroke-linecap="round"/>`;
        } else if (val === 2) {
            face = `
                <circle cx="13.8" cy="19" r="1.7" fill="${p.stroke}"/><circle cx="24.2" cy="19" r="1.7" fill="${p.stroke}"/>
                <path d="M15.6 24.8c1.8-1.8 5-1.8 6.8 0" stroke="${p.stroke}" stroke-width="1.9" stroke-linecap="round" fill="none"/>`;
        } else {
            face = `
                <path d="M11.6 15.8l4.2 1.8M26.4 15.8l-4.2 1.8" stroke="${p.stroke}" stroke-width="1.9" stroke-linecap="round"/>
                <circle cx="13.8" cy="19.3" r="1.7" fill="${p.stroke}"/><circle cx="24.2" cy="19.3" r="1.7" fill="${p.stroke}"/>
                <path d="M15.2 25.2c2-2.4 5.6-2.4 7.6 0" stroke="${p.stroke}" stroke-width="2" stroke-linecap="round" fill="none"/>`;
        }
        return `<svg class="${cls}" viewBox="0 0 38 38" aria-hidden="true">
            <path d="M7.5 16L9.5 6.5l7.2 5.2h4.6l7.2-5.2L30.5 16c1.6 2.2 2.2 4.6 2.2 7 0 6.2-5.6 10.5-13.7 10.5S5.3 29.2 5.3 23c0-2.4.6-4.8 2.2-7z" fill="${p.fur}" stroke="${p.stroke}" stroke-width="1.8" stroke-linejoin="round"/>
            <polygon points="10.4,13.5 11.4,9.2 15,12" fill="${p.ear}" opacity="0.8"/>
            <polygon points="27.6,13.5 26.6,9.2 23,12" fill="${p.ear}" opacity="0.8"/>
            <polygon points="19,20.2 17.7,21.8 20.3,21.8" fill="${p.stroke}"/>
            <g stroke="${p.stroke}" stroke-width="1.2" stroke-linecap="round" opacity="0.65">
                <line x1="6.5" y1="21.5" x2="10.5" y2="22"/><line x1="6.8" y1="24.5" x2="10.5" y2="24"/>
                <line x1="31.5" y1="21.5" x2="27.5" y2="22"/><line x1="31.2" y1="24.5" x2="27.5" y2="24"/>
            </g>
            ${face}
        </svg>`;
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
            return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8l4 4 5-7 5 7 4-4-2 10H5L3 8z"/><path d="M5 21h14"/></svg>`;
        }
        if (val === 4) {
            return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="5.5"/><path d="M9.5 14l-1.5 7 4-2.2L16 21l-1.5-7"/><path d="M10.2 9l1.3 1.3 2.5-2.6"/></svg>`;
        }
        if (val === 3) {
            return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 9-8 9-8-9 8-9z"/><circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/></svg>`;
        }
        if (val === 2) {
            return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 4.3L2.8 17.5A2 2 0 0 0 4.5 20.5h15a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9.5" x2="12" y2="14"/><circle cx="12" cy="17" r="1" fill="currentColor" stroke="none"/></svg>`;
        }
        return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4"/><path d="M5 5h12l-2.5 4.5L17 14H5"/></svg>`;
    }

    function thumbIconSvg(val, cls) {
        if (val === 5) {
            return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3zm0 0l3.6-6.2a1.7 1.7 0 0 1 3 .95L13 10h5.4a2 2 0 0 1 1.95 2.44l-1.2 5.4A2.2 2.2 0 0 1 17 19.6H7"/><path d="M18.5 3.5l.6 1.6 1.6.6-1.6.6-.6 1.6-.6-1.6-1.6-.6 1.6-.6.6-1.6z" fill="currentColor" stroke="none"/></svg>`;
        }
        if (val === 4) {
            return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3zm0 0l3.6-6.2a1.7 1.7 0 0 1 3 .95L13 10h5.4a2 2 0 0 1 1.95 2.44l-1.2 5.4A2.2 2.2 0 0 1 17 19.6H7"/></svg>`;
        }
        if (val === 3) {
            return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><line x1="8.5" y1="10.2" x2="15.5" y2="10.2"/><line x1="8.5" y1="14.2" x2="15.5" y2="14.2"/></svg>`;
        }
        if (val === 2) {
            return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 13V4h3a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1h-3zm0 0l-3.6 6.2a1.7 1.7 0 0 1-3-.95L11 14H5.6a2 2 0 0 1-1.95-2.44l1.2-5.4A2.2 2.2 0 0 1 7 4.4h10"/></svg>`;
        }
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

    const SKY_THEME = {
        5: '--sky-bg:#FFFBEB;--sky-border:#F59E0B;--sky-shadow:rgba(245,158,11,0.28);--sky-text:#B45309;',
        4: '--sky-bg:#F0F9FF;--sky-border:#38BDF8;--sky-shadow:rgba(56,189,248,0.28);--sky-text:#0369A1;',
        3: '--sky-bg:#F1F5F9;--sky-border:#94A3B8;--sky-shadow:rgba(100,116,139,0.22);--sky-text:#475569;',
        2: '--sky-bg:#EFF6FF;--sky-border:#3B82F6;--sky-shadow:rgba(59,130,246,0.25);--sky-text:#1D4ED8;',
        1: '--sky-bg:#FEF2F2;--sky-border:#EF4444;--sky-shadow:rgba(239,68,68,0.25);--sky-text:#B91C1C;'
    };

    const PLANT_THEME = {
        1: '--plant-bg:#FEF3C7;--plant-border:#D97706;--plant-shadow:rgba(217,119,6,0.24);--plant-text:#92400E;',
        2: '--plant-bg:#F7FEE7;--plant-border:#84CC16;--plant-shadow:rgba(132,204,22,0.24);--plant-text:#4D7C0F;',
        3: '--plant-bg:#DCFCE7;--plant-border:#22C55E;--plant-shadow:rgba(34,197,94,0.26);--plant-text:#15803D;',
        4: '--plant-bg:#D1FAE5;--plant-border:#10B981;--plant-shadow:rgba(16,185,129,0.28);--plant-text:#047857;',
        5: '--plant-bg:#ECFDF5;--plant-border:#059669;--plant-shadow:rgba(5,150,105,0.32);--plant-text:#065F46;'
    };

    const STAMP_THEME = {
        5: '--stamp-color:#059669;--stamp-soft:#ECFDF5;--stamp-shadow:rgba(5,150,105,0.3);--stamp-text:#047857;',
        4: '--stamp-color:#0284C7;--stamp-soft:#F0F9FF;--stamp-shadow:rgba(2,132,199,0.28);--stamp-text:#0369A1;',
        3: '--stamp-color:#D97706;--stamp-soft:#FFFBEB;--stamp-shadow:rgba(217,119,6,0.28);--stamp-text:#B45309;',
        2: '--stamp-color:#EA580C;--stamp-soft:#FFF7ED;--stamp-shadow:rgba(234,88,12,0.28);--stamp-text:#C2410C;',
        1: '--stamp-color:#DC2626;--stamp-soft:#FEF2F2;--stamp-shadow:rgba(220,38,38,0.28);--stamp-text:#B91C1C;'
    };

    const KEY_THEME = {
        5: '--key-bg:#10B981;--key-lip:#047857;--key-shadow:rgba(16,185,129,0.3);',
        4: '--key-bg:#22C55E;--key-lip:#15803D;--key-shadow:rgba(34,197,94,0.28);',
        3: '--key-bg:#F59E0B;--key-lip:#B45309;--key-shadow:rgba(245,158,11,0.28);',
        2: '--key-bg:#F97316;--key-lip:#C2410C;--key-shadow:rgba(249,115,22,0.28);',
        1: '--key-bg:#EF4444;--key-lip:#B91C1C;--key-shadow:rgba(239,68,68,0.28);'
    };

    const GAUGE_THEME = {
        1: '--gauge-color:#EF4444;--gauge-soft:#FEF2F2;--gauge-shadow:rgba(239,68,68,0.24);--gauge-text:#B91C1C;',
        2: '--gauge-color:#F97316;--gauge-soft:#FFF7ED;--gauge-shadow:rgba(249,115,22,0.24);--gauge-text:#C2410C;',
        3: '--gauge-color:#F59E0B;--gauge-soft:#FFFBEB;--gauge-shadow:rgba(245,158,11,0.24);--gauge-text:#B45309;',
        4: '--gauge-color:#84CC16;--gauge-soft:#F7FEE7;--gauge-shadow:rgba(132,204,22,0.24);--gauge-text:#4D7C0F;',
        5: '--gauge-color:#10B981;--gauge-soft:#ECFDF5;--gauge-shadow:rgba(16,185,129,0.28);--gauge-text:#047857;'
    };

    const CAT_THEME = {
        5: '--cat-bg:#FEF3C7;--cat-border:#F59E0B;--cat-shadow:rgba(245,158,11,0.28);--cat-text:#B45309;',
        4: '--cat-bg:#DCFCE7;--cat-border:#22C55E;--cat-shadow:rgba(34,197,94,0.28);--cat-text:#15803D;',
        3: '--cat-bg:#E0F2FE;--cat-border:#0284C7;--cat-shadow:rgba(2,132,199,0.25);--cat-text:#0369A1;',
        2: '--cat-bg:#FFEDD5;--cat-border:#F97316;--cat-shadow:rgba(249,115,22,0.26);--cat-text:#C2410C;',
        1: '--cat-bg:#FFE4E6;--cat-border:#E11D48;--cat-shadow:rgba(225,29,72,0.26);--cat-text:#BE123C;'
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
            case 'flame-streak':
                return `
                    <span class="rt-flame-wrap">${flameSvg('rt-flame-svg')}</span>
                    <span class="rt-num">${v}</span>
                    <span class="rt-label">${lvl.label}</span>
                `;
            case 'gem-diamond':
                return `
                    <span class="rt-gem-wrap">${gemSvg('rt-gem-svg')}</span>
                    <span class="rt-num">${v}</span>
                    <span class="rt-label">${lvl.label}</span>
                `;
            case 'weather-sky':
                return `
                    <span class="rt-weather-orb">${weatherSvg(v, 'rt-weather-svg')}</span>
                    <span class="rt-num">${v}</span>
                    <span class="rt-label">${lvl.label}</span>
                `;
            case 'plant-growth':
                return `
                    <span class="rt-plant-pot">${plantSvg(v, 'rt-plant-svg')}</span>
                    <span class="rt-num">${v}</span>
                    <span class="rt-label">${lvl.label}</span>
                `;
            case 'grade-stamp':
                return `
                    <span class="rt-stamp-seal">
                        <span class="rt-stamp-letter">${lvl.grade}</span>
                        <span class="rt-stamp-sub">${v}</span>
                    </span>
                    <span class="rt-label">${lvl.label}</span>
                `;
            case 'dot-step-slider':
                return `
                    <span class="rt-slider-rail"><span class="rt-slider-node" aria-hidden="true"></span></span>
                    <span class="rt-num">${v}</span>
                    <span class="rt-label">${lvl.label}</span>
                `;
            case 'swiss-minimal':
                return `
                    <span class="rt-num">${v}</span>
                    <span class="rt-label">${lvl.label}</span>
                    <span class="rt-swiss-bar" aria-hidden="true"></span>
                `;
            case 'soft-3d-keys':
                return `
                    <span class="rt-num">${v}</span>
                    <span class="rt-label">${lvl.label}</span>
                `;
            case 'speed-gauge':
                return `
                    <span class="rt-gauge-box">${gaugeSvg(v, 'rt-gauge-svg')}</span>
                    <span class="rt-num">${v}</span>
                    <span class="rt-label">${lvl.label}</span>
                `;
            case 'cat-mascot':
                return `
                    <span class="rt-cat-badge">${catMascotSvg(v, 'rt-cat-svg')}</span>
                    <span class="rt-num">${v}</span>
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
            case 'weather-sky': return SKY_THEME[val] || '';
            case 'plant-growth': return PLANT_THEME[val] || '';
            case 'grade-stamp': return STAMP_THEME[val] || '';
            case 'soft-3d-keys': return KEY_THEME[val] || '';
            case 'speed-gauge': return GAUGE_THEME[val] || '';
            case 'cat-mascot': return CAT_THEME[val] || '';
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
            opt.classList.toggle('is-hover-exact', hoverVal > 0 && v === hoverVal);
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
                    { h: 9, c: '#EF4444' },
                    { h: 14, c: '#F97316' },
                    { h: 19, c: '#F59E0B' },
                    { h: 25, c: '#84CC16' },
                    { h: 30, c: '#CBD5E1' }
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
            case 'flame-streak':
                return `<div class="rt-mini-row">${[1, 2, 3, 4, 5].map(i => {
                    const on = i <= 4;
                    return `<span style="width:22px;height:22px;display:inline-flex;">${flameSvg('', on ? '#EA580C' : '#CBD5E1', on ? '#FDE047' : '#F1F5F9')}</span>`;
                }).join('')}</div>`;
            case 'gem-diamond':
                return `<div class="rt-mini-row">${[1, 2, 3, 4, 5].map(i => {
                    const on = i <= 4;
                    return `<span style="width:22px;height:22px;display:inline-flex;">${gemSvg('', on ? '#0284C7' : '#CBD5E1', '#FFFFFF')}</span>`;
                }).join('')}</div>`;
            case 'weather-sky':
                return `<div class="rt-mini-row">${[5, 4, 3, 2, 1].map(v =>
                    `<span style="width:27px;height:27px;display:inline-flex;opacity:${v === 5 ? 1 : 0.72};">${weatherSvg(v, '')}</span>`
                ).join('')}</div>`;
            case 'plant-growth':
                return `<div class="rt-mini-row">${[1, 2, 3, 4, 5].map(v =>
                    `<span style="width:27px;height:27px;display:inline-flex;opacity:${v === 5 ? 1 : 0.75};">${plantSvg(v, '')}</span>`
                ).join('')}</div>`;
            case 'grade-stamp':
                return `<div class="rt-mini-row">${LEVELS_DESC.map(l =>
                    `<span class="rt-mini-stamp ${l.value === 5 ? 'is-hi' : ''}">${l.grade}</span>`
                ).join('')}</div>`;
            case 'dot-step-slider':
                return `<div class="rt-mini-slider-row">
                    <span class="rt-mini-sdot"></span>
                    <span class="rt-mini-sdot"></span>
                    <span class="rt-mini-sdot"></span>
                    <span class="rt-mini-sdot is-thumb"></span>
                    <span class="rt-mini-sdot is-off"></span>
                </div>`;
            case 'swiss-minimal':
                return `<div class="rt-mini-swiss-row">${[5, 4, 3, 2, 1].map(v =>
                    `<span class="rt-mini-swiss ${v === 5 ? 'is-hi' : ''}">${v}</span>`
                ).join('')}</div>`;
            case 'soft-3d-keys':
                return `<div class="rt-mini-row" style="gap:4px;">${[5, 4, 3, 2, 1].map(v =>
                    `<span class="rt-mini-key ${v === 5 ? 'is-hi' : ''}">${v}</span>`
                ).join('')}</div>`;
            case 'speed-gauge':
                return `<div class="rt-mini-row" style="gap:3px;">${[1, 2, 3, 4, 5].map(v =>
                    `<span style="width:28px;height:18px;display:inline-flex;opacity:${v === 5 ? 1 : 0.7};">${gaugeSvg(v, '')}</span>`
                ).join('')}</div>`;
            case 'cat-mascot':
                return `<div class="rt-mini-row">${[5, 4, 3, 2, 1].map(v =>
                    `<span style="width:27px;height:27px;display:inline-flex;opacity:${v === 5 ? 1 : 0.72};">${catMascotSvg(v, '')}</span>`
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
        CATEGORIES,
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

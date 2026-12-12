// Academic Satisfaction Evaluation Report - Native OOXML Word (.docx) Exporter
// Generates .docx files (A4, embedded Sarabun with Complex Script support,
// APA three-line tables with repeating headers, Word PAGE/NUMPAGES footer, and crisp 3x PNG charts).
(function (global) {
    'use strict';

    const { load, documentDetails, ratingChartPages } = global.AcademicReportSettings;
    const DOC_FONT = 'Sarabun';
    const FONT_ASSET_PATH = new URL('../assets/fonts/sarabun/', document.currentScript.src);
    const FONT_FACES = ['Regular', 'Bold', 'Italic', 'BoldItalic'];
    const THAI_MONTHS = [
        'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
        'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
    ];
    const THAI_DIGITS = ['๐', '๑', '๒', '๓', '๔', '๕', '๖', '๗', '๘', '๙'];

    // A4 geometry in twips (1 mm = 56.6929 twips, 1 twip = 635 EMU)
    const PAGE_W = 11906;       // 210 mm
    const PAGE_H = 16838;       // 297 mm
    const MARGIN_TOP = 1134;    // 20 mm
    const MARGIN_BOTTOM = 1134; // 20 mm
    const MARGIN_LEFT = 1247;   // 22 mm
    const MARGIN_RIGHT = 1020;  // 18 mm
    const CONTENT_W = PAGE_W - MARGIN_LEFT - MARGIN_RIGHT;
    const EMU_PER_TWIP = 635;
    const WORD_RELATIONSHIP = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

    const RUBRICS = {
        standard_50: {
            citation: 'เกณฑ์การแปลความหมายค่าเฉลี่ยสำหรับมาตราส่วนประมาณค่า 5 ระดับ (ช่วงชั้น 0.50)',
            levels: [
                { min: 4.50, range: '4.50 – 5.00', label: 'มากที่สุด', color: '065F46', desc: 'มีความพึงพอใจอยู่ในระดับมากที่สุด' },
                { min: 3.50, range: '3.50 – 4.49', label: 'มาก', color: '1E3A8A', desc: 'มีความพึงพอใจอยู่ในระดับมาก' },
                { min: 2.50, range: '2.50 – 3.49', label: 'ปานกลาง', color: '92400E', desc: 'มีความพึงพอใจอยู่ในระดับปานกลาง' },
                { min: 1.50, range: '1.50 – 2.49', label: 'น้อย', color: '9A3412', desc: 'มีความพึงพอใจอยู่ในระดับน้อย' },
                { min: 0.01, range: '1.00 – 1.49', label: 'น้อยที่สุด', color: '991B1B', desc: 'มีความพึงพอใจอยู่ในระดับน้อยที่สุด' }
            ]
        },
        boonchom: {
            citation: 'อ้างอิง บุญชม ศรีสะอาด (2560). การวิจัยเบื้องต้น (พิมพ์ครั้งที่ 10). กรุงเทพฯ: สุวีริยาสาส์น',
            levels: [
                { min: 4.51, range: '4.51 – 5.00', label: 'มากที่สุด', color: '065F46', desc: 'มีความพึงพอใจอยู่ในระดับมากที่สุด' },
                { min: 3.51, range: '3.51 – 4.50', label: 'มาก', color: '1E3A8A', desc: 'มีความพึงพอใจอยู่ในระดับมาก' },
                { min: 2.51, range: '2.51 – 3.50', label: 'ปานกลาง', color: '92400E', desc: 'มีความพึงพอใจอยู่ในระดับปานกลาง' },
                { min: 1.51, range: '1.51 – 2.50', label: 'น้อย', color: '9A3412', desc: 'มีความพึงพอใจอยู่ในระดับน้อย' },
                { min: 0.01, range: '1.00 – 1.50', label: 'น้อยที่สุด', color: '991B1B', desc: 'มีความพึงพอใจอยู่ในระดับน้อยที่สุด' }
            ]
        },
        best: {
            citation: 'อ้างอิง Best, J. W., & Kahn, J. V. (1993). Research in Education (7th ed.). Boston: Allyn and Bacon',
            levels: [
                { min: 4.21, range: '4.21 – 5.00', label: 'มากที่สุด', color: '065F46', desc: 'มีความพึงพอใจอยู่ในระดับมากที่สุด' },
                { min: 3.41, range: '3.41 – 4.20', label: 'มาก', color: '1E3A8A', desc: 'มีความพึงพอใจอยู่ในระดับมาก' },
                { min: 2.61, range: '2.61 – 3.40', label: 'ปานกลาง', color: '92400E', desc: 'มีความพึงพอใจอยู่ในระดับปานกลาง' },
                { min: 1.81, range: '1.81 – 2.60', label: 'น้อย', color: '9A3412', desc: 'มีความพึงพอใจอยู่ในระดับน้อย' },
                { min: 0.01, range: '1.00 – 1.80', label: 'น้อยที่สุด', color: '991B1B', desc: 'มีความพึงพอใจอยู่ในระดับน้อยที่สุด' }
            ]
        }
    };

    function getThemeColors(themeName) {
        if (themeName === 'mono') {
            return {
                primary: '111827',
                primarySoft: 'F3F4F6',
                surfaceTint: 'F9FAFB',
                ink: '000000',
                secondary: '1F2937',
                muted: '4B5563',
                rule: 'D1D5DB',
                ruleStrong: '000000',
                bar: '#374151',
                barHigh: '#111827',
                barLow: '#6B7280',
                track: '#E5E7EB',
                grid: '#D1D5DB',
                axis: '#374151',
                meanLine: '#000000',
                dist: ['#111827', '#374151', '#6B7280', '#9CA3AF', '#D1D5DB'],
                monoLevels: true
            };
        }
        if (themeName === 'indigo') {
            return {
                primary: '312E81',
                primarySoft: 'EEF2FF',
                surfaceTint: 'F8FAFC',
                ink: '0F172A',
                secondary: '334155',
                muted: '64748B',
                rule: 'CBD5E1',
                ruleStrong: '1E1B4B',
                bar: '#4338CA',
                barHigh: '#0D9488',
                barLow: '#D97706',
                track: '#E2E8F0',
                grid: '#E2E8F0',
                axis: '#475569',
                meanLine: '#DC2626',
                dist: ['#059669', '#4F46E5', '#D97706', '#EA580C', '#DC2626'],
                monoLevels: false
            };
        }
        return {
            primary: '1E3A5F',
            primarySoft: 'EBF1F8',
            surfaceTint: 'F8FAFC',
            ink: '111827',
            secondary: '334155',
            muted: '64748B',
            rule: 'CBD5E1',
            ruleStrong: '1E293B',
            bar: '#2B5486',
            barHigh: '#0F766E',
            barLow: '#B45309',
            track: '#E2E8F0',
            grid: '#E2E8F0',
            axis: '#475569',
            meanLine: '#B91C1C',
            dist: ['#0F766E', '#2563EB', '#D97706', '#EA580C', '#B91C1C'],
            monoLevels: false
        };
    }

    // ---------------------------------------------------------
    // XML & Text Utilities
    // ---------------------------------------------------------
    function xmlEsc(value) {
        if (value === null || value === undefined) return '';
        // Strip invalid XML 1.0 control chars except tab, LF, CR
        return String(value)
            .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&apos;');
    }

    function toThaiDigits(str) {
        return String(str).replace(/\d/g, d => THAI_DIGITS[Number(d)]);
    }

    function makeFormatter(numeralMode) {
        const isThai = numeralMode === 'thai';
        const fmtNum = v => {
            const s = String(v === null || v === undefined ? '' : v);
            return isThai ? toThaiDigits(s) : s;
        };
        const fmtInt = n => fmtNum(Number(n || 0).toLocaleString('en-US'));
        const fmtDec = (n, digits = 2) => {
            if (n === null || n === undefined || Number.isNaN(Number(n))) return '-';
            return fmtNum(Number(n).toFixed(digits));
        };
        return { fmtNum, fmtInt, fmtDec };
    }

    function parseSqlDate(sqlStr) {
        if (!sqlStr) return null;
        const m = String(sqlStr).match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
        if (!m) {
            const d = new Date(sqlStr);
            return Number.isNaN(d.getTime()) ? null : d;
        }
        return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] || 0), Number(m[5] || 0), Number(m[6] || 0));
    }

    function formatThaiDate(dateObj, fmtNum) {
        if (!dateObj || Number.isNaN(dateObj.getTime())) return '-';
        return fmtNum(`${dateObj.getDate()} ${THAI_MONTHS[dateObj.getMonth()]} ${dateObj.getFullYear() + 543}`);
    }

    function formatCollectionPeriod(period, fmtNum) {
        if (!period || !period.first_submitted_at) return 'ไม่ระบุช่วงเวลา';
        const d1 = parseSqlDate(period.first_submitted_at);
        const d2 = parseSqlDate(period.last_submitted_at || period.first_submitted_at);
        if (!d1 || !d2) return 'ไม่ระบุช่วงเวลา';
        const y1 = d1.getFullYear() + 543;
        const y2 = d2.getFullYear() + 543;
        const m1 = d1.getMonth();
        const m2 = d2.getMonth();
        const day1 = d1.getDate();
        const day2 = d2.getDate();
        if (y1 === y2 && m1 === m2 && day1 === day2) return fmtNum(`วันที่ ${day1} ${THAI_MONTHS[m1]} ${y1}`);
        if (y1 === y2 && m1 === m2) return fmtNum(`ระหว่างวันที่ ${day1} – ${day2} ${THAI_MONTHS[m1]} ${y1}`);
        if (y1 === y2) return fmtNum(`ระหว่างวันที่ ${day1} ${THAI_MONTHS[m1]} – ${day2} ${THAI_MONTHS[m2]} ${y1}`);
        return fmtNum(`ระหว่างวันที่ ${day1} ${THAI_MONTHS[m1]} ${y1} – ${day2} ${THAI_MONTHS[m2]} ${y2}`);
    }

    function interpretScore(score, rubricKey) {
        const val = Number(score);
        const rubric = RUBRICS[rubricKey] || RUBRICS.boonchom;
        if (!Number.isFinite(val) || val <= 0) return { label: '-', color: '111827', desc: '-' };
        const rounded = Math.round(val * 100) / 100;
        for (const lvl of rubric.levels) {
            if (rounded >= lvl.min) return lvl;
        }
        return rubric.levels[rubric.levels.length - 1];
    }

    function interpretCronbach(alpha) {
        if (alpha === null || alpha === undefined || !Number.isFinite(Number(alpha))) return null;
        const a = Number(alpha);
        if (a >= 0.90) return 'ดีเยี่ยม (Excellent)';
        if (a >= 0.80) return 'ดี (Good)';
        if (a >= 0.70) return 'ยอมรับได้ (Acceptable)';
        if (a >= 0.60) return 'พอใช้ (Questionable)';
        return 'ต่ำกว่าเกณฑ์มาตรฐาน 0.70';
    }

    function isTrivialComment(text) {
        const s = String(text || '').trim();
        if (!s) return true;
        if (/^[\s\-–—._/\\*•=+~!?]+$/.test(s)) return true;
        if (/^(ไม่มี|ยังไม่มี|ไม่ระบุ|ไม่ทราบ|none|n\/a|na|nil|no)(\s*(ครับ|ค่ะ|คะ|ค่า|จ้า|ข้อเสนอแนะ|เพิ่มเติม|อะไร|ความคิดเห็น)*)?[\s.!]*$/i.test(s)) {
            return true;
        }
        return false;
    }

    function truncateText(str, maxChars) {
        const s = String(str || '').trim();
        if (s.length <= maxChars) return s;
        return s.slice(0, Math.max(1, maxChars - 1)).trimEnd() + '…';
    }

    function normalizeDemographicList(data) {
        if (Array.isArray(data.demographic_questions) && data.demographic_questions.length > 0) {
            return data.demographic_questions;
        }
        const list = [];
        const pushFallback = (id, title, rows, key) => {
            if (!Array.isArray(rows) || rows.length === 0) return;
            const total = rows.reduce((sum, r) => sum + Number(r.count || 0), 0);
            list.push({
                id,
                question_text: title,
                question_type: 'radio',
                total_answered: total,
                items: rows.map(r => ({
                    label: r[key] || 'ไม่ระบุ',
                    count: Number(r.count || 0)
                }))
            });
        };
        pushFallback('fb_gender', 'เพศ', data.gender, 'gender');
        pushFallback('fb_age', 'อายุ', data.age_range, 'age_range');
        pushFallback('fb_role', 'บทบาท', data.role, 'role');
        return list;
    }

    // ---------------------------------------------------------
    // Minimal Standards-Compliant ZIP Packer (IEEE CRC-32, STORE)
    // ---------------------------------------------------------
    const CRC_TABLE = (() => {
        const table = new Uint32Array(256);
        for (let i = 0; i < 256; i++) {
            let c = i;
            for (let k = 0; k < 8; k++) {
                c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
            }
            table[i] = c >>> 0;
        }
        return table;
    })();

    function crc32(bytes) {
        let crc = 0xFFFFFFFF;
        for (let i = 0; i < bytes.length; i++) {
            crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
        }
        return (crc ^ 0xFFFFFFFF) >>> 0;
    }

    function buildZipBytes(files) {
        const encoder = new TextEncoder();
        const entries = files.map(f => {
            const nameBytes = encoder.encode(f.name);
            const dataBytes = (f.data instanceof Uint8Array) ? f.data : encoder.encode(String(f.data));
            return {
                nameBytes,
                dataBytes,
                crc: crc32(dataBytes)
            };
        });

        const now = new Date();
        const dosTime = ((now.getHours() & 0x1F) << 11) | ((now.getMinutes() & 0x3F) << 5) | ((now.getSeconds() >> 1) & 0x1F);
        const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 0x7F) << 9) | (((now.getMonth() + 1) & 0x0F) << 5) | (now.getDate() & 0x1F);

        let localTotal = 0;
        let centralTotal = 0;
        for (const e of entries) {
            e.offset = localTotal;
            localTotal += 30 + e.nameBytes.length + e.dataBytes.length;
            centralTotal += 46 + e.nameBytes.length;
        }

        const out = new Uint8Array(localTotal + centralTotal + 22);
        const view = new DataView(out.buffer);
        let pos = 0;

        // Local file headers + payloads
        for (const e of entries) {
            view.setUint32(pos, 0x04034B50, true); pos += 4;
            view.setUint16(pos, 20, true); pos += 2;         // version needed
            view.setUint16(pos, 0x0800, true); pos += 2;     // UTF-8 flag
            view.setUint16(pos, 0, true); pos += 2;          // method: STORE
            view.setUint16(pos, dosTime, true); pos += 2;
            view.setUint16(pos, dosDate, true); pos += 2;
            view.setUint32(pos, e.crc, true); pos += 4;
            view.setUint32(pos, e.dataBytes.length, true); pos += 4;
            view.setUint32(pos, e.dataBytes.length, true); pos += 4;
            view.setUint16(pos, e.nameBytes.length, true); pos += 2;
            view.setUint16(pos, 0, true); pos += 2;          // extra len
            out.set(e.nameBytes, pos); pos += e.nameBytes.length;
            out.set(e.dataBytes, pos); pos += e.dataBytes.length;
        }

        // Central directory headers
        const centralStart = pos;
        for (const e of entries) {
            view.setUint32(pos, 0x02014B50, true); pos += 4;
            view.setUint16(pos, 20, true); pos += 2;         // version made by
            view.setUint16(pos, 20, true); pos += 2;         // version needed
            view.setUint16(pos, 0x0800, true); pos += 2;     // UTF-8 flag
            view.setUint16(pos, 0, true); pos += 2;          // STORE
            view.setUint16(pos, dosTime, true); pos += 2;
            view.setUint16(pos, dosDate, true); pos += 2;
            view.setUint32(pos, e.crc, true); pos += 4;
            view.setUint32(pos, e.dataBytes.length, true); pos += 4;
            view.setUint32(pos, e.dataBytes.length, true); pos += 4;
            view.setUint16(pos, e.nameBytes.length, true); pos += 2;
            view.setUint16(pos, 0, true); pos += 2;          // extra len
            view.setUint16(pos, 0, true); pos += 2;          // comment len
            view.setUint16(pos, 0, true); pos += 2;          // disk start
            view.setUint16(pos, 0, true); pos += 2;          // internal attr
            view.setUint32(pos, 0, true); pos += 4;          // external attr
            view.setUint32(pos, e.offset, true); pos += 4;
            out.set(e.nameBytes, pos); pos += e.nameBytes.length;
        }

        // End of central directory
        view.setUint32(pos, 0x06054B50, true); pos += 4;
        view.setUint16(pos, 0, true); pos += 2;
        view.setUint16(pos, 0, true); pos += 2;
        view.setUint16(pos, entries.length, true); pos += 2;
        view.setUint16(pos, entries.length, true); pos += 2;
        view.setUint32(pos, centralTotal, true); pos += 4;
        view.setUint32(pos, centralStart, true); pos += 4;
        view.setUint16(pos, 0, true); pos += 2;

        return out;
    }

    // ---------------------------------------------------------
    // High-DPI Canvas Chart Renderers (Crisp 3x PNG with Thai Fonts!)
    // Uses direct Canvas 2D API so browser's loaded Sarabun webfont renders natively!
    // ---------------------------------------------------------
    async function ensureThaiFontsLoaded() {
        if (!document.fonts) return;
        try {
            await Promise.all([
                document.fonts.load('400 16px "Sarabun"', 'ภาษาไทย'),
                document.fonts.load('500 16px "Sarabun"', 'ภาษาไทย'),
                document.fonts.load('600 16px "Sarabun"', 'ภาษาไทย'),
                document.fonts.load('700 16px "Sarabun"', 'ภาษาไทย')
            ]);
        } catch (_) {}
    }

    function canvasToPngBytes(canvas) {
        return new Promise((resolve, reject) => {
            canvas.toBlob(blob => {
                if (!blob) {
                    reject(new Error('Canvas PNG export failed'));
                    return;
                }
                blob.arrayBuffer().then(buf => resolve(new Uint8Array(buf))).catch(reject);
            }, 'image/png');
        });
    }

    function dataUrlToNormalizedPng(dataUrl) {
        return new Promise((resolve) => {
            if (!dataUrl) { resolve(null); return; }
            const img = new Image();
            img.onload = async () => {
                try {
                    const maxDim = 480;
                    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
                    const w = Math.max(1, Math.round((img.naturalWidth || 120) * scale));
                    const h = Math.max(1, Math.round((img.naturalHeight || 120) * scale));
                    const canvas = document.createElement('canvas');
                    canvas.width = w;
                    canvas.height = h;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, w, h);
                    const bytes = await canvasToPngBytes(canvas);
                    resolve({ bytes, width: w, height: h });
                } catch (_) {
                    resolve(null);
                }
            };
            img.onerror = () => resolve(null);
            img.src = dataUrl;
        });
    }

    const CHART_FONT = '"Sarabun", "TH Sarabun New", "Prompt", "Thonburi", "Tahoma", sans-serif';

    function drawRoundRect(ctx, x, y, w, h, r) {
        const radius = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + w - radius, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
        ctx.lineTo(x + w, y + h - radius);
        ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
        ctx.lineTo(x + radius, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
    }

    async function renderSatisfactionBarChartPng({ rows: rated, offset }, overallMean, colors, fmt, minMean, maxMean) {
        const w = 760;
        const rowH = 29;
        const topPad = 56;
        const bottomPad = 36;
        const plotH = rated.length * rowH;
        const h = topPad + plotH + bottomPad;
        const dpr = 2.5;

        const canvas = document.createElement('canvas');
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);

        // Background & subtle academic frame
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#' + colors.rule;
        ctx.lineWidth = 1;
        ctx.strokeRect(0.5, 0.5, w - 1, h - 1);

        const labelRightX = 312;
        const plotLeft = 322;
        const plotW = 315;
        const plotRight = plotLeft + plotW;
        const scaleX = val => plotLeft + (Math.max(0, Math.min(5, Number(val || 0))) / 5) * plotW;

        // Legend row
        const legY = 20;
        ctx.font = `500 11.5px ${CHART_FONT}`;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';

        const drawLegend = (x, color, text) => {
            ctx.fillStyle = color;
            drawRoundRect(ctx, x, legY - 5, 12, 10, 2);
            ctx.fill();
            ctx.fillStyle = '#' + colors.muted;
            ctx.fillText(text, x + 17, legY);
        };
        drawLegend(16, colors.barHigh, 'ค่าเฉลี่ยสูงสุด');
        drawLegend(112, colors.bar, 'ค่าเฉลี่ยรายข้อ');
        drawLegend(212, colors.barLow, 'ค่าเฉลี่ยต่ำสุด');

        ctx.save();
        ctx.strokeStyle = colors.meanLine;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        ctx.moveTo(312, legY);
        ctx.lineTo(332, legY);
        ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#' + colors.muted;
        ctx.fillText(`ค่าเฉลี่ยรวม (x̄ = ${fmt.fmtDec(overallMean, 2)})`, 338, legY);

        ctx.font = `700 11.5px ${CHART_FONT}`;
        ctx.fillStyle = colors.axis;
        ctx.fillText('x̄ (S.D.)', plotRight + 10, topPad - 13);

        // Bars & labels
        const barH = Math.max(12, rowH - 9);
        rated.forEach((q, idx) => {
            const rowTop = topPad + idx * rowH;
            const cy = rowTop + rowH / 2;
            const meanVal = Number(q.avg_rating || 0);
            const sdVal = Number(q.std_dev || 0);

            if (idx % 2 === 1) {
                ctx.fillStyle = '#F8FAFC';
                ctx.fillRect(10, rowTop, w - 20, rowH);
            }

            // Item label
            ctx.font = `400 12px ${CHART_FONT}`;
            ctx.fillStyle = '#' + colors.ink;
            ctx.textAlign = 'right';
            const txt = truncateText(`${fmt.fmtNum(offset + idx + 1)}. ${q.question_text}`, 44);
            ctx.fillText(txt, labelRightX, cy, labelRightX - 16);

            // Track
            ctx.fillStyle = colors.track;
            ctx.globalAlpha = 0.55;
            drawRoundRect(ctx, plotLeft, cy - barH / 2, plotW, barH, 2.5);
            ctx.fill();
            ctx.globalAlpha = 1;

            // Bar
            let barFill = colors.bar;
            if (maxMean > minMean && Math.abs(meanVal - maxMean) < 0.001) barFill = colors.barHigh;
            else if (maxMean > minMean && Math.abs(meanVal - minMean) < 0.001) barFill = colors.barLow;
            const bw = Math.max(2, (meanVal / 5) * plotW);
            ctx.fillStyle = barFill;
            drawRoundRect(ctx, plotLeft, cy - barH / 2, bw, barH, 2.5);
            ctx.fill();

            // Value label
            ctx.textAlign = 'left';
            ctx.font = `700 11.5px ${CHART_FONT}`;
            ctx.fillStyle = '#' + colors.ink;
            const meanStr = fmt.fmtDec(meanVal, 2);
            ctx.fillText(meanStr, plotRight + 10, cy);
            const mw = ctx.measureText(meanStr).width;
            ctx.font = `400 11px ${CHART_FONT}`;
            ctx.fillStyle = '#' + colors.muted;
            ctx.fillText(` (${fmt.fmtDec(sdVal, 2)})`, plotRight + 10 + mw, cy);
        });

        // Gridlines & x-axis ticks
        ctx.font = `500 11px ${CHART_FONT}`;
        ctx.textAlign = 'center';
        for (let tick = 0; tick <= 5; tick++) {
            const x = scaleX(tick);
            ctx.save();
            ctx.strokeStyle = tick === 0 ? colors.axis : colors.grid;
            ctx.lineWidth = tick === 0 ? 1.1 : 0.8;
            if (tick > 0) ctx.setLineDash([2.5, 2.5]);
            ctx.beginPath();
            ctx.moveTo(x, topPad - 5);
            ctx.lineTo(x, topPad + plotH);
            ctx.stroke();
            ctx.restore();

            ctx.fillStyle = '#' + colors.muted;
            ctx.fillText(fmt.fmtNum(`${tick}.0`), x, topPad + plotH + 16);
        }

        // Mean reference line
        const meanX = scaleX(overallMean);
        ctx.save();
        ctx.strokeStyle = colors.meanLine;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        ctx.moveTo(meanX, topPad - 8);
        ctx.lineTo(meanX, topPad + plotH);
        ctx.stroke();
        ctx.restore();

        ctx.font = `700 11px ${CHART_FONT}`;
        ctx.fillStyle = colors.meanLine;
        ctx.textAlign = overallMean >= 3.8 ? 'right' : 'left';
        ctx.fillText(`x̄ รวม ${fmt.fmtDec(overallMean, 2)}`, overallMean >= 3.8 ? meanX - 6 : meanX + 6, topPad - 13);

        return { bytes: await canvasToPngBytes(canvas), width: w, height: h };
    }

    async function renderDistributionChartPng(distribution, academicSummary, colors, fmt) {
        const levels = [
            { score: '5', label: fmt.fmtNum('ระดับ 5 (มากที่สุด)') },
            { score: '4', label: fmt.fmtNum('ระดับ 4 (มาก)') },
            { score: '3', label: fmt.fmtNum('ระดับ 3 (ปานกลาง)') },
            { score: '2', label: fmt.fmtNum('ระดับ 2 (น้อย)') },
            { score: '1', label: fmt.fmtNum('ระดับ 1 (น้อยที่สุด)') }
        ];
        const counts = levels.map(l => Number((distribution && distribution[l.score]) || 0));
        const total = counts.reduce((a, b) => a + b, 0);
        if (total === 0) return null;

        const w = 760;
        const h = 232;
        const dpr = 2.5;

        const canvas = document.createElement('canvas');
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#' + colors.rule;
        ctx.lineWidth = 1;
        ctx.strokeRect(0.5, 0.5, w - 1, h - 1);

        const top2Pct = academicSummary ? Number(academicSummary.top2_percent || 0) : (((counts[0] + counts[1]) / total) * 100);
        ctx.font = `700 12px ${CHART_FONT}`;
        ctx.fillStyle = colors.axis;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`สัดส่วนการกระจายคะแนนทั้งสิ้น ${fmt.fmtInt(total)} รายการคำตอบ (ระดับมาก–มากที่สุด คิดเป็นร้อยละ ${fmt.fmtDec(top2Pct, 2)})`, 18, 22);

        // Stacked proportion ribbon
        const ribX = 18;
        const ribY = 36;
        const ribW = w - 36;
        const ribH = 24;
        ctx.save();
        drawRoundRect(ctx, ribX, ribY, ribW, ribH, 4);
        ctx.clip();
        ctx.fillStyle = colors.track;
        ctx.fillRect(ribX, ribY, ribW, ribH);
        let curX = ribX;
        counts.forEach((c, idx) => {
            if (c <= 0) return;
            const segW = (c / total) * ribW;
            const pct = (c / total) * 100;
            ctx.fillStyle = colors.dist[idx];
            ctx.fillRect(curX, ribY, segW, ribH);
            if (segW >= 48) {
                ctx.font = `700 11.5px ${CHART_FONT}`;
                ctx.fillStyle = '#FFFFFF';
                ctx.textAlign = 'center';
                ctx.fillText(`${fmt.fmtDec(pct, 1)}%`, curX + segW / 2, ribY + ribH / 2);
            }
            curX += segW;
        });
        ctx.restore();

        // 5 horizontal level bars
        const listTop = 80;
        const rowH = 28;
        const barLeft = 176;
        const barMaxW = 410;
        levels.forEach((lvl, idx) => {
            const c = counts[idx];
            const pct = (c / total) * 100;
            const cy = listTop + idx * rowH + 10;

            ctx.fillStyle = colors.dist[idx];
            drawRoundRect(ctx, 18, cy - 6, 12, 12, 2.5);
            ctx.fill();

            ctx.font = `500 12px ${CHART_FONT}`;
            ctx.fillStyle = '#' + colors.ink;
            ctx.textAlign = 'left';
            ctx.fillText(lvl.label, 38, cy);

            ctx.fillStyle = colors.track;
            ctx.globalAlpha = 0.6;
            drawRoundRect(ctx, barLeft, cy - 7, barMaxW, 14, 3);
            ctx.fill();
            ctx.globalAlpha = 1;

            if (c > 0) {
                const bw = Math.max(3, (pct / 100) * barMaxW);
                ctx.fillStyle = colors.dist[idx];
                drawRoundRect(ctx, barLeft, cy - 7, bw, 14, 3);
                ctx.fill();
            }

            ctx.font = `700 12px ${CHART_FONT}`;
            ctx.fillStyle = '#' + colors.ink;
            const cntStr = `${fmt.fmtInt(c)} ครั้ง`;
            ctx.fillText(cntStr, barLeft + barMaxW + 12, cy);
            const cw = ctx.measureText(cntStr).width;
            ctx.font = `400 11.5px ${CHART_FONT}`;
            ctx.fillStyle = '#' + colors.muted;
            ctx.fillText(` (${fmt.fmtDec(pct, 2)}%)`, barLeft + barMaxW + 12 + cw, cy);
        });

        return { bytes: await canvasToPngBytes(canvas), width: w, height: h };
    }

    async function renderDemographicGridPng(demoList, colors, fmt) {
        const chartable = (demoList || [])
            .filter(dq => (dq.items || []).some(i => Number(i.count || 0) > 0))
            .slice(0, 6);
        if (chartable.length === 0) return null;

        const cols = chartable.length === 1 ? 1 : 2;
        const rows = Math.ceil(chartable.length / cols);
        const cardW = cols === 1 ? 724 : 354;
        const cardH = 166;
        const gap = 16;
        const pad = 18;
        const w = pad * 2 + cols * cardW + (cols - 1) * gap;
        const h = pad * 2 + rows * cardH + (rows - 1) * gap;
        const dpr = 2.5;

        const canvas = document.createElement('canvas');
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);

        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);

        chartable.forEach((dq, idx) => {
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            const cx = pad + col * (cardW + gap);
            const cy = pad + row * (cardH + gap);

            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(cx, cy, cardW, cardH);
            ctx.strokeStyle = '#' + colors.rule;
            ctx.lineWidth = 1;
            ctx.strokeRect(cx + 0.5, cy + 0.5, cardW - 1, cardH - 1);

            // Card header
            ctx.font = `700 12px ${CHART_FONT}`;
            ctx.fillStyle = '#' + colors.primary;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillText(truncateText(fmt.fmtNum(dq.question_text), 30), cx + 12, cy + 18);

            ctx.font = `500 10.5px ${CHART_FONT}`;
            ctx.fillStyle = '#' + colors.muted;
            ctx.textAlign = 'right';
            ctx.fillText(`n = ${fmt.fmtInt(dq.total_answered || 0)}`, cx + cardW - 12, cy + 18);

            ctx.strokeStyle = '#' + colors.rule;
            ctx.beginPath();
            ctx.moveTo(cx + 12, cy + 31);
            ctx.lineTo(cx + cardW - 12, cy + 31);
            ctx.stroke();

            // Active items (top 5 + rest)
            const active = (dq.items || [])
                .filter(i => Number(i.count || 0) > 0)
                .sort((a, b) => Number(b.count) - Number(a.count));
            const total = Number(dq.total_answered || 0) || active.reduce((s, i) => s + Number(i.count || 0), 0);
            let display = active;
            if (active.length > 5) {
                const top = active.slice(0, 4);
                const rest = active.slice(4);
                display = [...top, { label: `กลุ่มอื่น ๆ (${fmt.fmtInt(rest.length)} กลุ่ม)`, count: rest.reduce((s, i) => s + Number(i.count || 0), 0) }];
            }
            const maxC = Math.max(...display.map(i => Number(i.count || 0)), 1);

            const labelEnd = cx + (cols === 1 ? 220 : 138);
            const barLeft = labelEnd + 8;
            const barMaxW = cols === 1 ? 350 : 116;
            const rowStep = 24;

            display.forEach((item, rIdx) => {
                const ry = cy + 48 + rIdx * rowStep;
                const c = Number(item.count || 0);
                const pct = total > 0 ? (c / total) * 100 : 0;

                ctx.font = `400 11px ${CHART_FONT}`;
                ctx.fillStyle = '#' + colors.ink;
                ctx.textAlign = 'right';
                ctx.fillText(truncateText(fmt.fmtNum(item.label), cols === 1 ? 36 : 20), labelEnd, ry);

                ctx.fillStyle = colors.track;
                ctx.globalAlpha = 0.55;
                drawRoundRect(ctx, barLeft, ry - 5.5, barMaxW, 11, 2);
                ctx.fill();
                ctx.globalAlpha = 1;

                const bw = Math.max(3, (c / maxC) * barMaxW);
                ctx.fillStyle = rIdx === 0 ? '#' + colors.primary : colors.bar;
                ctx.globalAlpha = rIdx === 0 ? 1 : 0.78;
                drawRoundRect(ctx, barLeft, ry - 5.5, bw, 11, 2);
                ctx.fill();
                ctx.globalAlpha = 1;

                ctx.textAlign = 'left';
                ctx.font = `700 10.5px ${CHART_FONT}`;
                ctx.fillStyle = '#' + colors.ink;
                const cText = fmt.fmtInt(c);
                ctx.fillText(cText, barLeft + barMaxW + 6, ry);
                const cw = ctx.measureText(cText).width;
                ctx.font = `400 10px ${CHART_FONT}`;
                ctx.fillStyle = '#' + colors.muted;
                ctx.fillText(` (${fmt.fmtDec(pct, 1)}%)`, barLeft + barMaxW + 6 + cw, ry);
            });
        });

        return { bytes: await canvasToPngBytes(canvas), width: w, height: h };
    }

    // ---------------------------------------------------------
    // OOXML Building Primitives
    // ---------------------------------------------------------
    function rPr(opts = {}) {
        const sizeHalfPt = Math.round((opts.sizePt || 11) * 2);
        const font = opts.font || DOC_FONT;
        // Strict ECMA-376 CT_RPr order: rFonts -> b -> bCs -> i -> iCs -> color -> sz -> szCs -> lang
        const parts = [
            `<w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}" w:eastAsia="${font}"/>`
        ];
        if (opts.bold) parts.push('<w:b/><w:bCs/>');
        if (opts.italic) parts.push('<w:i/><w:iCs/>');
        if (opts.color) parts.push(`<w:color w:val="${opts.color}"/>`);
        parts.push(`<w:sz w:val="${sizeHalfPt}"/><w:szCs w:val="${sizeHalfPt}"/>`);
        parts.push('<w:lang w:val="th-TH" w:bidi="th-TH"/>');
        return `<w:rPr>${parts.join('')}</w:rPr>`;
    }

    function run(text, opts = {}) {
        const lines = String(text ?? '').split(/\r?\n/);
        const content = lines.map(line => `<w:t xml:space="preserve">${xmlEsc(line)}</w:t>`).join('<w:br/>');
        return `<w:r>${rPr(opts)}${content}</w:r>`;
    }

    function para(runsOrText, opts = {}) {
        // Strict ECMA-376 CT_PPrBase order:
        // keepNext -> keepLines -> pageBreakBefore -> pBdr -> shd -> tabs -> spacing -> ind -> jc
        const pPrParts = [];
        if (opts.style) pPrParts.push(`<w:pStyle w:val="${opts.style}"/>`);
        if (opts.keepNext) pPrParts.push('<w:keepNext/>');
        if (opts.keepLines) pPrParts.push('<w:keepLines/>');
        if (opts.pageBreakBefore) pPrParts.push('<w:pageBreakBefore/>');
        if (opts.borderBottom || opts.borderTop || opts.borderLeft) {
            const b = [];
            if (opts.borderTop) b.push(`<w:top w:val="single" w:sz="${opts.borderTop.sz || 8}" w:space="${opts.borderTop.space || 4}" w:color="${opts.borderTop.color}"/>`);
            if (opts.borderLeft) b.push(`<w:left w:val="single" w:sz="${opts.borderLeft.sz || 18}" w:space="${opts.borderLeft.space || 8}" w:color="${opts.borderLeft.color}"/>`);
            if (opts.borderBottom) b.push(`<w:bottom w:val="single" w:sz="${opts.borderBottom.sz || 12}" w:space="${opts.borderBottom.space || 4}" w:color="${opts.borderBottom.color}"/>`);
            if (opts.borderBottomBox) b.push(`<w:bottom w:val="single" w:sz="${opts.borderBottomBox.sz || 4}" w:space="${opts.borderBottomBox.space || 4}" w:color="${opts.borderBottomBox.color}"/>`);
            if (opts.borderRight) b.push(`<w:right w:val="single" w:sz="${opts.borderRight.sz || 4}" w:space="${opts.borderRight.space || 6}" w:color="${opts.borderRight.color}"/>`);
            pPrParts.push(`<w:pBdr>${b.join('')}</w:pBdr>`);
        }
        if (opts.shading) {
            pPrParts.push(`<w:shd w:val="clear" w:color="auto" w:fill="${opts.shading}"/>`);
        }
        const before = opts.spaceBefore ?? 0;
        const after = opts.spaceAfter ?? 80;
        const line = opts.line ?? 276;
        pPrParts.push(`<w:spacing w:before="${before}" w:after="${after}" w:line="${line}" w:lineRule="${opts.lineRule || 'auto'}"/>`);

        const indParts = [];
        if (opts.leftIndent) indParts.push(`w:left="${opts.leftIndent}"`);
        if (opts.hanging) indParts.push(`w:hanging="${opts.hanging}"`);
        if (opts.firstLine) indParts.push(`w:firstLine="${opts.firstLine}"`);
        if (indParts.length > 0) pPrParts.push(`<w:ind ${indParts.join(' ')}/>`);

        pPrParts.push(`<w:jc w:val="${opts.align || 'left'}"/>`);

        const pPr = `<w:pPr>${pPrParts.join('')}</w:pPr>`;
        const content = Array.isArray(runsOrText)
            ? runsOrText.join('')
            : run(runsOrText, opts.runOpts || {});

        return `<w:p>${pPr}${content}</w:p>`;
    }

    function pageBreakPara() {
        return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
    }

    function drawingParagraph(rId, docPrId, imgWidthPx, imgHeightPx, maxTwipsWidth, opts = {}) {
        const maxEmuW = Math.round(maxTwipsWidth * EMU_PER_TWIP);
        const naturalEmuW = Math.round(imgWidthPx * 9525); // 96 dpi baseline
        const cx = Math.min(maxEmuW, opts.exactWidthTwips ? Math.round(opts.exactWidthTwips * EMU_PER_TWIP) : maxEmuW);
        const aspect = (imgHeightPx || 1) / (imgWidthPx || 1);
        let cy = Math.round(cx * aspect);
        if (opts.maxHeightTwips) {
            const maxEmuH = Math.round(opts.maxHeightTwips * EMU_PER_TWIP);
            if (cy > maxEmuH) {
                cy = maxEmuH;
                const adjCx = Math.round(cy / aspect);
                return drawingParagraphRaw(rId, docPrId, adjCx, cy, opts);
            }
        }
        const finalCx = opts.dontUpscale ? Math.min(cx, naturalEmuW) : cx;
        const finalCy = Math.round(finalCx * aspect);
        return drawingParagraphRaw(rId, docPrId, finalCx, finalCy, opts);
    }

    function drawingParagraphRaw(rId, docPrId, cx, cy, opts = {}) {
        // Strict CT_PPrBase order: keepNext -> spacing -> jc
        const pPrParts = [];
        if (opts.keepNext) pPrParts.push('<w:keepNext/>');
        pPrParts.push(`<w:spacing w:before="${opts.spaceBefore ?? 100}" w:after="${opts.spaceAfter ?? 60}"/>`);
        pPrParts.push(`<w:jc w:val="${opts.align || 'center'}"/>`);
        const name = xmlEsc(opts.name || `Picture ${docPrId}`);
        return `<w:p><w:pPr>${pPrParts.join('')}</w:pPr><w:r><w:drawing>`
            + `<wp:inline distT="0" distB="0" distL="0" distR="0" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing">`
            + `<wp:extent cx="${cx}" cy="${cy}"/>`
            + `<wp:effectExtent l="0" t="0" r="0" b="0"/>`
            + `<wp:docPr id="${docPrId}" name="${name}"/>`
            + `<wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr>`
            + `<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">`
            + `<a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">`
            + `<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">`
            + `<pic:nvPicPr><pic:cNvPr id="${docPrId}" name="${name}"/><pic:cNvPicPr/></pic:nvPicPr>`
            + `<pic:blipFill><a:blip r:embed="${rId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>`
            + `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>`
            + `</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;
    }

    function buildTable(colWidths, rowsXml, opts = {}) {
        const totalW = colWidths.reduce((a, b) => a + b, 0);
        const gridCols = colWidths.map(w => `<w:gridCol w:w="${w}"/>`).join('');
        const topSz = opts.borderless ? 0 : (opts.topSz ?? 12);
        const bottomSz = opts.borderless ? 0 : (opts.bottomSz ?? 12);
        const insideHSz = opts.borderless ? 0 : (opts.insideHSz ?? 4);
        const borderVal = sz => sz > 0 ? 'single' : 'none';
        const strongColor = opts.strongColor || '1E293B';
        const ruleColor = opts.ruleColor || 'CBD5E1';

        const borders = opts.boxBorders
            ? `<w:tblBorders>`
                + `<w:top w:val="single" w:sz="${opts.boxTopSz || 4}" w:space="0" w:color="${opts.boxTopColor || ruleColor}"/>`
                + `<w:bottom w:val="single" w:sz="4" w:space="0" w:color="${ruleColor}"/>`
                + `<w:left w:val="single" w:sz="${opts.boxLeftSz || 4}" w:space="0" w:color="${opts.boxLeftColor || ruleColor}"/>`
                + `<w:right w:val="single" w:sz="4" w:space="0" w:color="${ruleColor}"/>`
                + `<w:insideH w:val="${opts.boxInsideH ? 'single' : 'none'}" w:sz="${opts.boxInsideH ? 4 : 0}" w:space="0" w:color="${ruleColor}"/>`
                + `<w:insideV w:val="${opts.boxInsideV ? 'single' : 'none'}" w:sz="${opts.boxInsideV ? 4 : 0}" w:space="0" w:color="${ruleColor}"/>`
                + `</w:tblBorders>`
            : `<w:tblBorders>`
                + `<w:top w:val="${borderVal(topSz)}" w:sz="${topSz}" w:space="0" w:color="${opts.topColor || strongColor}"/>`
                + `<w:bottom w:val="${borderVal(bottomSz)}" w:sz="${bottomSz}" w:space="0" w:color="${strongColor}"/>`
                + `<w:left w:val="none" w:sz="0" w:space="0" w:color="auto"/>`
                + `<w:right w:val="none" w:sz="0" w:space="0" w:color="auto"/>`
                + `<w:insideH w:val="${borderVal(insideHSz)}" w:sz="${insideHSz}" w:space="0" w:color="${ruleColor}"/>`
                + `<w:insideV w:val="none" w:sz="0" w:space="0" w:color="auto"/>`
                + `</w:tblBorders>`;

        const cellMarTop = opts.padV ?? 75;
        const cellMarSide = opts.padH ?? 100;

        return `<w:tbl>`
            + `<w:tblPr>`
            + `<w:tblW w:w="${totalW}" w:type="dxa"/>`
            + `<w:jc w:val="${opts.align || 'center'}"/>`
            + borders
            + `<w:tblLayout w:type="fixed"/>`
            + `<w:tblCellMar><w:top w:w="${cellMarTop}" w:type="dxa"/><w:left w:w="${cellMarSide}" w:type="dxa"/><w:bottom w:w="${opts.padBottom ?? cellMarTop}" w:type="dxa"/><w:right w:w="${cellMarSide}" w:type="dxa"/></w:tblCellMar>`
            + `</w:tblPr>`
            + `<w:tblGrid>${gridCols}</w:tblGrid>`
            + rowsXml
            + `</w:tbl>`;
    }

    function tableRow(cellsXml, opts = {}) {
        const trPrParts = [];
        if (!opts.allowSplit) trPrParts.push('<w:cantSplit/>');
        if (opts.isHeader) trPrParts.push('<w:tblHeader/>');
        return `<w:tr><w:trPr>${trPrParts.join('')}</w:trPr>${cellsXml}</w:tr>`;
    }

    function tableCell(paragraphsXml, widthTwips, opts = {}) {
        // Strict CT_TcPrInner order: tcW -> gridSpan -> tcBorders -> shd -> vAlign
        const tcPrParts = [`<w:tcW w:w="${widthTwips}" w:type="dxa"/>`];
        if (opts.colSpan && opts.colSpan > 1) tcPrParts.push(`<w:gridSpan w:val="${opts.colSpan}"/>`);
        const tcBorders = [];
        if (opts.topBorder) tcBorders.push(`<w:top w:val="single" w:sz="${opts.topBorder.sz}" w:space="0" w:color="${opts.topBorder.color}"/>`);
        if (opts.leftBorder) tcBorders.push(`<w:left w:val="single" w:sz="${opts.leftBorder.sz}" w:space="0" w:color="${opts.leftBorder.color}"/>`);
        if (opts.bottomBorder) tcBorders.push(`<w:bottom w:val="single" w:sz="${opts.bottomBorder.sz}" w:space="0" w:color="${opts.bottomBorder.color}"/>`);
        if (opts.rightBorder) tcBorders.push(`<w:right w:val="single" w:sz="${opts.rightBorder.sz}" w:space="0" w:color="${opts.rightBorder.color}"/>`);
        if (tcBorders.length > 0) tcPrParts.push(`<w:tcBorders>${tcBorders.join('')}</w:tcBorders>`);
        if (opts.shading) tcPrParts.push(`<w:shd w:val="clear" w:color="auto" w:fill="${opts.shading}"/>`);
        if (opts.vAlign) tcPrParts.push(`<w:vAlign w:val="${opts.vAlign}"/>`);
        return `<w:tc><w:tcPr>${tcPrParts.join('')}</w:tcPr>${paragraphsXml}</w:tc>`;
    }

    async function embeddedFontParts() {
        const fonts = await Promise.all(FONT_FACES.map(async (face, index) => {
            const response = await fetch(new URL(`${DOC_FONT}-${face}.ttf`, FONT_ASSET_PATH));
            if (!response.ok) throw new Error('ไม่สามารถโหลดฟอนต์ Sarabun สำหรับไฟล์ Word ได้');
            const bytes = new Uint8Array(await response.arrayBuffer());
            if (bytes.length < 32 || new DataView(bytes.buffer).getUint32(0) !== 0x00010000) {
                throw new Error('ไฟล์ฟอนต์ Sarabun สำหรับ Word ไม่ถูกต้อง');
            }

            // ECMA-376 font parts mask the first 32 bytes using the reversed GUID.
            const key = crypto.getRandomValues(new Uint8Array(16));
            key[6] = (key[6] & 0x0f) | 0x40;
            key[8] = (key[8] & 0x3f) | 0x80;
            const hex = Array.from(key, byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();
            const guid = `{${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}}`;
            for (let i = 0; i < 32; i++) bytes[i] ^= key[15 - (i % 16)];

            return { face, id: `rId${index + 1}`, target: `fonts/${DOC_FONT}-${face}.odttf`, bytes, guid };
        }));
        const fontsXml = fonts.map(font => `<w:embed${font.face} r:id="${font.id}" w:fontKey="${font.guid}"/>`).join('');
        const relationships = fonts.map(font => `<Relationship Id="${font.id}" Type="${WORD_RELATIONSHIP}/font" Target="${font.target}"/>`).join('');

        return [
            { name: 'word/fontTable.xml', data: `<?xml version="1.0" encoding="UTF-8"?><w:fonts xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="${WORD_RELATIONSHIP}"><w:font w:name="${DOC_FONT}">${fontsXml}</w:font></w:fonts>` },
            { name: 'word/_rels/fontTable.xml.rels', data: `<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relationships}</Relationships>` },
            ...fonts.map(font => ({ name: `word/${font.target}`, data: font.bytes }))
        ];
    }

    // ---------------------------------------------------------
    // Full Academic Document Builder
    // ---------------------------------------------------------
    async function generateDocxBlob(data, customPrefs = null, customOverrides = null) {
        if (!data) throw new Error('ไม่มีข้อมูลสำหรับสร้างไฟล์ Word');

        const survey = data.survey || {};
        const stored = load(survey.id);
        const prefs = { ...stored.prefs, ...(customPrefs || {}) };
        const overrides = { ...stored.overrides, ...(customOverrides || {}) };
        const colors = getThemeColors(prefs.theme);
        const fmt = makeFormatter(prefs.numeralMode);

        const details = documentDetails(survey, overrides);
        const { title: reportTitle, description: reportDesc, author } = details;
        const documentCode = String(overrides.docCode ?? '').trim();
        const totalResponses = Number(data.total_responses || 0);
        const questions = Array.isArray(data.questions) ? data.questions : [];
        const ratedQuestions = questions.filter(q => Number(q.count || 0) > 0);
        const ratingSections = Array.isArray(data.rating_sections) ? data.rating_sections : [];
        const academic = data.academic_summary || {};
        const demoList = normalizeDemographicList(data);
        const rawComments = Array.isArray(data.text_comments) ? data.text_comments : [];
        const sectionsOverview = Array.isArray(data.sections_overview) ? data.sections_overview : [];

        const overallMean = Number(academic.overall_mean ?? data.avg_rating ?? 0);
        const overallSd = Number(academic.overall_sd ?? academic.pooled_sd ?? 0);
        const overallLevel = interpretScore(overallMean, prefs.rubric);
        const meanPercent = Number(academic.mean_percent ?? ((overallMean / 5) * 100));
        const top2Percent = Number(academic.top2_percent ?? 0);
        const collectionPeriodText = formatCollectionPeriod(data.collection_period, fmt.fmtNum);
        const reportDateText = formatThaiDate(parseSqlDate(details.reportDate), fmt.fmtNum);
        const exportDateText = formatThaiDate(parseSqlDate(details.exportDate), fmt.fmtNum);
        const rubric = RUBRICS[prefs.rubric] || RUBRICS.boonchom;

        // Rank rated questions (mean DESC, S.D. ASC)
        const rankedQuestions = [...ratedQuestions].sort((a, b) => {
            const dm = Number(b.avg_rating || 0) - Number(a.avg_rating || 0);
            return Math.abs(dm) > 0.0001 ? dm : Number(a.std_dev || 0) - Number(b.std_dev || 0);
        });
        const rankMap = new Map();
        let curRank = 1;
        rankedQuestions.forEach((q, idx) => {
            if (idx > 0) {
                const prev = rankedQuestions[idx - 1];
                if (Math.abs(Number(q.avg_rating || 0) - Number(prev.avg_rating || 0)) >= 0.001
                    || Math.abs(Number(q.std_dev || 0) - Number(prev.std_dev || 0)) >= 0.001) {
                    curRank = idx + 1;
                }
            }
            rankMap.set(q.id, curRank);
        });

        const highestItem = rankedQuestions[0] || null;
        const lowestItem = rankedQuestions.length > 0 ? rankedQuestions[rankedQuestions.length - 1] : null;
        const top3Items = rankedQuestions.slice(0, Math.min(3, rankedQuestions.length));
        const bottom3Items = rankedQuestions.length > 3 ? [...rankedQuestions].reverse().slice(0, 3) : [];

        // Media registry for embedded PNGs
        const mediaFiles = [];
        let nextRelIdx = 4; // rId1=styles, rId2=header, rId3=footer
        let nextDocPrId = 1;
        function registerPng(pngObj, name) {
            if (!pngObj || !pngObj.bytes) return null;
            const rId = `rId${nextRelIdx++}`;
            const docPrId = nextDocPrId++;
            const target = `media/img${docPrId}.png`;
            mediaFiles.push({ rId, target, bytes: pngObj.bytes });
            return { rId, docPrId, width: pngObj.width, height: pngObj.height, name };
        }

        // Pre-render images (logo + high-DPI PNG charts)
        const includeDemoChart = prefs.showDemographics && prefs.showDemographicCharts && demoList.length > 0;
        const includeRatingCharts = prefs.showSatisfactionCharts && ratedQuestions.length > 0;
        if (includeDemoChart || includeRatingCharts) await ensureThaiFontsLoaded();

        const [fontParts, logoPng] = await Promise.all([
            embeddedFontParts(),
            prefs.logoDataUrl ? dataUrlToNormalizedPng(prefs.logoDataUrl) : null
        ]);
        const logoRef = logoPng ? registerPng(logoPng, 'Organization Logo') : null;

        let demoChartRef = null;
        if (includeDemoChart) {
            const png = await renderDemographicGridPng(demoList, colors, fmt);
            demoChartRef = registerPng(png, 'Demographic Summary Chart');
        }

        const barCharts = [];
        let distChartRef = null;
        if (includeRatingCharts) {
            for (const page of ratingChartPages(ratedQuestions)) {
                const barPng = await renderSatisfactionBarChartPng(page, overallMean, colors, fmt,
                    Number(lowestItem.avg_rating), Number(highestItem.avg_rating));
                barCharts.push({
                    image: registerPng(barPng, 'Satisfaction Mean Bar Chart'),
                    start: page.offset + 1,
                    end: page.offset + page.rows.length
                });
            }
            const distPng = await renderDistributionChartPng(data.distribution || {}, academic, colors, fmt);
            distChartRef = registerPng(distPng, 'Rating Distribution Chart');
        }

        // Typography follows the A4 preview and leaves room for Thai vowel marks.
        const sectionHeading = (num, title) => para(
            [
                run(`ส่วนที่ ${fmt.fmtNum(num)}  `, { sizePt: 13, bold: true, color: colors.primary }),
                run(title, { sizePt: 13, bold: true, color: colors.primary })
            ],
            {
                style: 'Heading1',
                keepNext: true,
                keepLines: true,
                spaceBefore: 240,
                spaceAfter: 120,
                borderBottom: { sz: 12, space: 4, color: colors.primary }
            }
        );

        const subHeading = (label, title) => para(
            [run(`${fmt.fmtNum(label)} ${title}`, { sizePt: 11, bold: true, color: colors.ink })],
            { style: 'Heading2', keepNext: true, keepLines: true, spaceBefore: 160, spaceAfter: 80 }
        );

        const bodyPara = (runsOrStr, indent = true) => para(runsOrStr, {
            firstLine: indent ? 567 : 0, // 1 cm Thai academic paragraph indent
            spaceBefore: 0,
            spaceAfter: 170,
            line: 365,
            lineRule: 'atLeast',
            runOpts: { sizePt: 11, color: colors.ink }
        });

        const bulletPara = (runsOrStr) => para(
            Array.isArray(runsOrStr)
                ? [run('•  ', { sizePt: 11, bold: true, color: colors.primary }), ...runsOrStr]
                : [run('•  ', { sizePt: 11, bold: true, color: colors.primary }), run(runsOrStr, { sizePt: 11, color: colors.ink })],
            { leftIndent: 480, hanging: 220, spaceBefore: 20, spaceAfter: 90, line: 350, lineRule: 'atLeast' }
        );

        const tableCaption = (num, title) => para(
            [
                run(`ตารางที่ ${fmt.fmtNum(num)} `, { sizePt: 10.5, bold: true, color: colors.ink }),
                run(title, { sizePt: 10.5, color: colors.ink })
            ],
            { keepNext: true, keepLines: true, spaceBefore: 160, spaceAfter: 70 }
        );

        const tableNote = (text) => para(
            [run(text, { sizePt: 9.5, italic: true, color: colors.muted })],
            { spaceBefore: 60, spaceAfter: 140, line: 252 }
        );

        const figureCaption = (num, title) => para(
            [
                run(`ภาพที่ ${fmt.fmtNum(num)} `, { sizePt: 10, bold: true, color: colors.ink }),
                run(title, { sizePt: 10, color: colors.ink })
            ],
            { align: 'center', spaceBefore: 40, spaceAfter: 160 }
        );

        const levelColor = lvl => colors.monoLevels ? colors.ink : (lvl.color || colors.ink);

        let secNo = 0;
        let tblNo = 0;
        let figNo = 0;
        const nextSec = () => ++secNo;
        const nextTbl = () => ++tblNo;
        const nextFig = () => ++figNo;

        const bodyParts = [];

        // =====================================================
        // 1. COVER PAGE OR INLINE HEADER
        // =====================================================
        if (prefs.showCover) {
            // Top accent rule
            bodyParts.push(para('', { spaceBefore: 0, spaceAfter: 260, borderBottom: { sz: 24, space: 2, color: colors.primary } }));

            if (logoRef) {
                bodyParts.push(drawingParagraph(logoRef.rId, logoRef.docPrId, logoRef.width, logoRef.height, 2800, {
                    maxHeightTwips: 1400,
                    dontUpscale: true,
                    spaceBefore: 100,
                    spaceAfter: 140
                }));
            } else {
                bodyParts.push(para('', { spaceBefore: 240, spaceAfter: 120 }));
            }

            bodyParts.push(para(
                [run('รายงานผลการประเมินความพึงพอใจ', { sizePt: 14.5, bold: true, color: colors.primary })],
                { align: 'center', spaceBefore: 60, spaceAfter: 40 }
            ));
            bodyParts.push(para(
                [run('ACADEMIC SATISFACTION EVALUATION REPORT', { sizePt: 9.5, bold: true, color: colors.muted })],
                { align: 'center', spaceBefore: 0, spaceAfter: 420 }
            ));

            // Title block framed with subtle top/bottom rules
            bodyParts.push(para(
                [run(fmt.fmtNum(reportTitle), { sizePt: 19, bold: true, color: colors.ink })],
                {
                    style: 'Title',
                    align: 'center',
                    spaceBefore: 240,
                    spaceAfter: reportDesc ? 120 : 280,
                    line: 300,
                    borderTop: { sz: 6, space: 14, color: colors.rule }
                }
            ));

            if (reportDesc) {
                bodyParts.push(para(
                    [run(fmt.fmtNum(reportDesc), { sizePt: 11, color: colors.secondary })],
                    { align: 'center', spaceBefore: 0, spaceAfter: 280, line: 276 }
                ));
            }

            // Cover metadata box (clean left-aligned 2-column table with navy left bar)
            const metaRows = [];
            if (survey.category) metaRows.push(['หมวดหมู่ / ประเภท', survey.category]);
            if (documentCode) metaRows.push(['รหัสโครงการ / เอกสาร', fmt.fmtNum(documentCode)]);
            metaRows.push(['กลุ่มตัวอย่างที่ตอบแบบประเมิน', `จำนวนทั้งสิ้น ${fmt.fmtInt(totalResponses)} คน`]);
            metaRows.push(['ระยะเวลาเก็บรวบรวมข้อมูล', collectionPeriodText]);
            if (ratedQuestions.length > 0) {
                metaRows.push([
                    'สรุปผลความพึงพอใจภาพรวม',
                    `ค่าเฉลี่ย (x̄) = ${fmt.fmtDec(overallMean, 2)}, S.D. = ${fmt.fmtDec(overallSd, 2)} (ระดับ${overallLevel.label} / ร้อยละ ${fmt.fmtDec(meanPercent, 2)})`
                ]);
            }
            metaRows.push(['วันที่จัดทำรายงาน', reportDateText]);
            if (author) metaRows.push(['ผู้จัดทำรายงาน', fmt.fmtNum(author)]);

            const metaRowsXml = metaRows.map(([k, v]) => tableRow(
                tableCell(para([run(k, { sizePt: 10.5, bold: true, color: colors.primary })], { spaceAfter: 0 }), 3100, { shading: colors.surfaceTint, vAlign: 'top' })
                + tableCell(para([run(`: ${v}`, { sizePt: 10.5, color: colors.ink })], { spaceAfter: 0 }), 5400, { shading: colors.surfaceTint, vAlign: 'top' })
            )).join('');

            bodyParts.push(buildTable([3100, 5400], metaRowsXml, {
                boxBorders: true,
                boxLeftSz: 24,
                boxLeftColor: colors.primary,
                ruleColor: colors.rule,
                padV: 75,
                padH: 130
            }));

            // Spacer & Organization footer on cover
            bodyParts.push(para('', { spaceBefore: 720, spaceAfter: 240, borderBottom: { sz: 6, space: 4, color: colors.rule } }));
            if (prefs.orgName) {
                bodyParts.push(para([run(fmt.fmtNum(prefs.orgName), { sizePt: 13, bold: true, color: colors.ink })], { align: 'center', spaceBefore: 160, spaceAfter: 40 }));
            }
            if (prefs.deptName) {
                bodyParts.push(para([run(fmt.fmtNum(prefs.deptName), { sizePt: 11, color: colors.secondary })], { align: 'center', spaceBefore: 0, spaceAfter: 40 }));
            }
            if (prefs.fiscalYear) {
                bodyParts.push(para([run(`ประจำปี พ.ศ. ${fmt.fmtNum(prefs.fiscalYear)}`, { sizePt: 11, bold: true, color: colors.primary })], { align: 'center', spaceBefore: 20, spaceAfter: 120 }));
            }
            bodyParts.push(para('', { spaceBefore: 100, spaceAfter: 0, borderBottom: { sz: 18, space: 2, color: colors.primary } }));
            bodyParts.push(pageBreakPara());
        } else {
            const heading = para(
                [run(`รายงานผลการประเมินความพึงพอใจเชิงวิชาการ${prefs.orgName ? ` • ${fmt.fmtNum(prefs.orgName)}` : ''}`, { sizePt: 9.5, bold: true, color: colors.primary })],
                { spaceAfter: 57, keepNext: true }
            );
            const title = para(
                [run(fmt.fmtNum(reportTitle), { sizePt: 14.5, bold: true, color: colors.ink })],
                { style: 'Title', spaceAfter: 85, line: 392, lineRule: 'atLeast', keepNext: true }
            );
            const description = reportDesc ? para(
                [run(fmt.fmtNum(reportDesc.replace(/[^\S\r\n]+/g, ' ')), { sizePt: 11, color: colors.ink })],
                { spaceAfter: 113, line: 356, lineRule: 'atLeast' }
            ) : '';
            const metaLines = [
                `กลุ่มตัวอย่าง (N) = ${fmt.fmtInt(totalResponses)} คน\u2003\u2002ระยะเวลาเก็บข้อมูล: ${collectionPeriodText}`,
                `วันที่จัดทำรายงาน: ${reportDateText}`,
                author && `ผู้จัดทำรายงาน ${fmt.fmtNum(author)}`,
                documentCode && `รหัสเอกสาร ${fmt.fmtNum(documentCode)}`
            ].filter(Boolean);
            const metadata = metaLines.map((line, i) => para(
                [run(line, { sizePt: 9.5, color: colors.muted })],
                { spaceAfter: i === metaLines.length - 1 ? 0 : 70, line: 300, lineRule: 'atLeast' }
            )).join('');

            // Keep the mark in a separate column so the headline remains editable beside it.
            const widths = [];
            let cells = '';
            let textWidth = CONTENT_W;
            if (logoRef) {
                const logoWidth = Math.min(1587, Math.max(1, Math.round(1020 * logoRef.width / logoRef.height)), logoRef.width * 15);
                const logoColumn = logoWidth + 340; // 6 mm gap before the headline.
                const logo = drawingParagraph(logoRef.rId, logoRef.docPrId, logoRef.width, logoRef.height, logoWidth, {
                    align: 'left', spaceBefore: 0, spaceAfter: 0, name: logoRef.name
                });
                widths.push(logoColumn);
                cells = tableCell(logo, logoColumn, { vAlign: 'center' });
                textWidth -= logoColumn;
            }
            widths.push(textWidth);
            cells += tableCell(heading + title + description + metadata, textWidth, { vAlign: 'top' });
            bodyParts.push(buildTable(widths, tableRow(cells, { allowSplit: true }), {
                topSz: 24, bottomSz: 10, insideHSz: 0, topColor: colors.primary, strongColor: colors.ruleStrong,
                padV: 283, padBottom: 255, padH: 0
            }));
        }

        // =====================================================
        // 2. EXECUTIVE SUMMARY
        // =====================================================
        if (prefs.showExecutiveSummary) {
            const sIdx = nextSec();
            const customObjective = (overrides.objective || '').trim();
            const defaultObjective = `เพื่อศึกษาและประเมินระดับความพึงพอใจของผู้เข้าร่วม/ผู้รับบริการที่มีต่อ “${reportTitle}” ตลอดจนรวบรวมข้อมูลสารสนเทศและข้อเสนอแนะเชิงประจักษ์สำหรับนำไปใช้ในการวางแผนพัฒนาและยกระดับคุณภาพการดำเนินงานให้มีประสิทธิภาพยิ่งขึ้น`;

            bodyParts.push(sectionHeading(sIdx, 'บทสรุปสำหรับผู้บริหารและภาพรวมผลการประเมิน'));

            // Objective Callout Box
            const objTableXml = tableRow(
                tableCell(
                    para([run('วัตถุประสงค์ของการประเมิน', { sizePt: 10.5, bold: true, color: colors.primary })], { spaceAfter: 65, keepNext: true })
                    + para([run(fmt.fmtNum(customObjective || defaultObjective), { sizePt: 11, color: colors.ink })], { spaceAfter: 0, line: 350, lineRule: 'atLeast' }),
                    CONTENT_W,
                    { shading: colors.surfaceTint }
                ), { allowSplit: true }
            );
            bodyParts.push(buildTable([CONTENT_W], objTableXml, {
                boxBorders: true,
                boxLeftSz: 24,
                boxLeftColor: colors.primary,
                ruleColor: colors.rule,
                padV: 155,
                padH: 255
            }));
            bodyParts.push(para('', { spaceBefore: 0, spaceAfter: 0, line: 225, lineRule: 'exact' }));

            // Separate the four summary cards with the same spacing used in the preview.
            const alphaLabel = interpretCronbach(academic.cronbach_alpha);
            const cardGap = 170;
            const cardWidth = Math.floor((CONTENT_W - cardGap * 3) / 4);
            const lastCardWidth = CONTENT_W - (cardWidth + cardGap) * 3;
            const cardGrid = [cardWidth, cardGap, cardWidth, cardGap, cardWidth, cardGap, lastCardWidth];
            const kpis = [
                {
                    label: 'กลุ่มตัวอย่าง (N)',
                    val: `${fmt.fmtInt(totalResponses)} คน`,
                    sub: 'ตอบแบบประเมินครบถ้วน'
                },
                {
                    label: 'ค่าเฉลี่ยรวม (x̄ ± S.D.)',
                    val: ratedQuestions.length > 0 ? `${fmt.fmtDec(overallMean, 2)} ± ${fmt.fmtDec(overallSd, 2)}` : '-',
                    sub: ratedQuestions.length > 0 ? `คะแนนเต็ม ${fmt.fmtNum('5.00')}` : '-'
                },
                {
                    label: 'ระดับความพึงพอใจรวม',
                    val: ratedQuestions.length > 0 ? overallLevel.label : '-',
                    sub: ratedQuestions.length > 0 ? `ร้อยละ ${fmt.fmtDec(meanPercent, 2)} (ระดับ ${fmt.fmtNum('4–5')}: ${fmt.fmtDec(top2Percent, 1)}%)` : '-'
                },
                {
                    label: alphaLabel ? "ค่าความเชื่อมั่น (Cronbach's α)" : 'ช่วงค่าเฉลี่ยรายข้อ',
                    val: alphaLabel ? fmt.fmtDec(academic.cronbach_alpha, 3) : (highestItem && lowestItem ? `${fmt.fmtDec(lowestItem.avg_rating, 2)}–${fmt.fmtDec(highestItem.avg_rating, 2)}` : '-'),
                    sub: alphaLabel ? alphaLabel : `${fmt.fmtInt(ratedQuestions.length)} ข้อคำถามประเมิน`
                }
            ];

            const cardBorder = { sz: 6, color: colors.rule };
            const cardGapCell = tableCell('<w:p/>', cardGap);
            bodyParts.push(buildTable(cardGrid, tableRow(
                kpis.map((k, i) => tableCell(
                    para([run(k.label, { sizePt: 9, bold: true, color: colors.muted })], { align: 'center', spaceAfter: 55 })
                    + para([run(k.val, { sizePt: 14, bold: true, color: colors.primary })], { align: 'center', spaceAfter: 40 })
                    + para([run(k.sub, { sizePt: 8.5, color: colors.secondary })], { align: 'center', spaceAfter: 0 }),
                    i === kpis.length - 1 ? lastCardWidth : cardWidth,
                    {
                        topBorder: { sz: 16, color: colors.primary },
                        leftBorder: cardBorder, bottomBorder: cardBorder, rightBorder: cardBorder,
                        shading: colors.surfaceTint, vAlign: 'center'
                    }
                )).join(cardGapCell)
            ), {
                borderless: true, padV: 140, padH: 80
            }));
            bodyParts.push(para('', { spaceBefore: 0, spaceAfter: 0, line: 245, lineRule: 'exact' }));

            // Executive Narrative
            const demoHighlights = (prefs.showDemographics ? demoList.slice(0, 3) : []).map(dq => {
                const sorted = [...(dq.items || [])].filter(i => i.count > 0).sort((a, b) => b.count - a.count);
                if (sorted.length === 0) return null;
                const top = sorted[0];
                const tot = Number(dq.total_answered || 0) || sorted.reduce((s, i) => s + Number(i.count || 0), 0);
                return `${dq.question_text}ส่วนใหญ่คือ ${top.label} (ร้อยละ ${fmt.fmtDec(tot > 0 ? (top.count / tot) * 100 : 0, 2)})`;
            }).filter(Boolean);

            bodyParts.push(bodyPara([
                run('การประเมินความพึงพอใจเรื่อง ', { sizePt: 11, color: colors.ink }),
                run(`“${fmt.fmtNum(reportTitle)}”`, { sizePt: 11, bold: true, color: colors.ink }),
                run(' ได้ดำเนินการเก็บรวบรวมข้อมูลจากกลุ่มผู้ตอบแบบประเมินทั้งสิ้นจำนวน ', { sizePt: 11, color: colors.ink }),
                run(`${fmt.fmtInt(totalResponses)} คน`, { sizePt: 11, bold: true, color: colors.ink }),
                run(` ${collectionPeriodText}`, { sizePt: 11, color: colors.ink }),
                ...(demoHighlights.length > 0 ? [run(` โดยลักษณะข้อมูลพื้นฐานของกลุ่มตัวอย่างพบว่า ${fmt.fmtNum(demoHighlights.join(' • '))}`, { sizePt: 11, color: colors.ink })] : [])
            ]));

            if (ratedQuestions.length > 0) {
                const pRuns = [
                    run('ผลการวิเคราะห์ข้อมูลทางสถิติแสดงให้เห็นว่า ผู้ตอบแบบประเมินมีความพึงพอใจในภาพรวมอยู่ในระดับ ', { sizePt: 11, color: colors.ink }),
                    run(`“${overallLevel.label}”`, { sizePt: 11, bold: true, color: colors.ink }),
                    run(' โดยมีค่าเฉลี่ย (x̄) เท่ากับ ', { sizePt: 11, color: colors.ink }),
                    run(fmt.fmtDec(overallMean, 2), { sizePt: 11, bold: true, color: colors.ink }),
                    run(' ส่วนเบี่ยงเบนมาตรฐาน (S.D.) เท่ากับ ', { sizePt: 11, color: colors.ink }),
                    run(fmt.fmtDec(overallSd, 2), { sizePt: 11, bold: true, color: colors.ink }),
                    run(' คิดเป็นร้อยละ ', { sizePt: 11, color: colors.ink }),
                    run(fmt.fmtDec(meanPercent, 2), { sizePt: 11, bold: true, color: colors.ink }),
                    run(` ของคะแนนเต็ม และมีสัดส่วนการให้คะแนนในระดับมากถึงมากที่สุด (${fmt.fmtNum('4–5')} คะแนน) สูงถึงร้อยละ `, { sizePt: 11, color: colors.ink }),
                    run(fmt.fmtDec(top2Percent, 2), { sizePt: 11, bold: true, color: colors.ink })
                ];
                if (highestItem) {
                    pRuns.push(
                        run(' ทั้งนี้ ประเด็นที่มีค่าเฉลี่ยความพึงพอใจสูงสุด ได้แก่ ', { sizePt: 11, color: colors.ink }),
                        run(`“${fmt.fmtNum(highestItem.question_text)}”`, { sizePt: 11, italic: true, color: colors.ink }),
                        run(` (x̄ = ${fmt.fmtDec(highestItem.avg_rating, 2)}, S.D. = ${fmt.fmtDec(highestItem.std_dev, 2)})`, { sizePt: 11, color: colors.ink })
                    );
                }
                if (lowestItem && highestItem && lowestItem.id !== highestItem.id) {
                    pRuns.push(
                        run(' ขณะที่ประเด็นที่มีค่าเฉลี่ยต่ำสุดเมื่อเทียบกับข้ออื่น ได้แก่ ', { sizePt: 11, color: colors.ink }),
                        run(`“${fmt.fmtNum(lowestItem.question_text)}”`, { sizePt: 11, italic: true, color: colors.ink }),
                        run(` (x̄ = ${fmt.fmtDec(lowestItem.avg_rating, 2)}, S.D. = ${fmt.fmtDec(lowestItem.std_dev, 2)})`, { sizePt: 11, color: colors.ink })
                    );
                }
                bodyParts.push(bodyPara(pRuns));
            }
        }

        // =====================================================
        // 3. METHODOLOGY & RUBRIC CRITERIA
        // =====================================================
        if (prefs.showMethodology) {
            const sIdx = nextSec();
            const critTblNo = nextTbl();
            const alphaLabel = interpretCronbach(academic.cronbach_alpha);

            bodyParts.push(sectionHeading(sIdx, 'ระเบียบวิธีประเมิน เครื่องมือ และเกณฑ์การวิเคราะห์ข้อมูล'));
            bodyParts.push(subHeading(`${sIdx}.1`, 'เครื่องมือที่ใช้ในการเก็บรวบรวมข้อมูลและคุณภาพเครื่องมือ'));
            bodyParts.push(bodyPara(`เครื่องมือที่ใช้ในการประเมินครั้งนี้เป็นแบบสอบถามออนไลน์ (Online Questionnaire) ซึ่งแบ่งโครงสร้างออกเป็น ${fmt.fmtInt(sectionsOverview.length || 1)} ส่วน ดังรายละเอียดต่อไปนี้`));

            if (sectionsOverview.length > 0) {
                sectionsOverview.forEach((sec, idx) => {
                    let desc = `จำนวน ${fmt.fmtInt(sec.question_count)} ข้อคำถาม`;
                    if (sec.rating_count > 0 && sec.choice_count === 0 && sec.text_count === 0) {
                        desc = `แบบมาตราส่วนประมาณค่า ${fmt.fmtNum(5)} ระดับ (5-Point Likert Scale) จำนวน ${fmt.fmtInt(sec.rating_count)} ข้อ`;
                    } else if (sec.choice_count > 0 && sec.rating_count === 0) {
                        desc = `แบบเลือกตอบ (Multiple Choice / Dropdown) จำนวน ${fmt.fmtInt(sec.choice_count)} ข้อ`;
                    } else if (sec.text_count > 0 && sec.rating_count === 0 && sec.choice_count === 0) {
                        desc = `คำถามปลายเปิด (Open-ended Questions) จำนวน ${fmt.fmtInt(sec.text_count)} ข้อ`;
                    }
                    bodyParts.push(bulletPara([
                        run(fmt.fmtNum(sec.title || `ตอนที่ ${idx + 1}`), { sizePt: 11, bold: true, color: colors.ink }),
                        run(` — ${desc}`, { sizePt: 11, color: colors.ink })
                    ]));
                });
            } else {
                bodyParts.push(bulletPara(`แบบสอบถามออนไลน์แบบมีโครงสร้าง ประกอบด้วยข้อคำถามแบบมาตราส่วนประมาณค่า ${fmt.fmtNum(5)} ระดับ จำนวน ${fmt.fmtInt(ratedQuestions.length)} ข้อ`));
            }

            if (alphaLabel) {
                const relWidth = Math.floor(CONTENT_W / 3);
                const relCols = [relWidth, relWidth, CONTENT_W - relWidth * 2];
                const relItems = [
                    { l: "ค่าสัมประสิทธิ์แอลฟาของครอนบาค (Cronbach's α)", v: `α = ${fmt.fmtDec(academic.cronbach_alpha, 3)}` },
                    { l: 'จำนวนข้อคำถามและชุดข้อมูลสมบูรณ์', v: `k = ${fmt.fmtInt(academic.cronbach_k)} ข้อ (n = ${fmt.fmtInt(academic.cronbach_n)} ชุด)` },
                    { l: 'การแปลผลความเชื่อมั่น (Reliability)', v: alphaLabel }
                ];
                bodyParts.push(para('', { spaceBefore: 0, spaceAfter: 40 }));
                bodyParts.push(buildTable(relCols, tableRow(
                    relItems.map((it, i) => tableCell(
                        para([run(it.l, { sizePt: 9, color: colors.muted })], { spaceAfter: 20 })
                        + para([run(it.v, { sizePt: 10.5, bold: true, color: colors.ink })], { spaceAfter: 0 }),
                        relCols[i],
                        { shading: colors.surfaceTint }
                    )).join('')
                ), { boxBorders: true, boxInsideV: true, ruleColor: colors.rule, padV: 75, padH: 100 }));
            }

            bodyParts.push(subHeading(`${sIdx}.2`, 'สถิติที่ใช้ในการวิเคราะห์ข้อมูลและเกณฑ์การแปลความหมาย'));
            bodyParts.push(bodyPara(
                `การวิเคราะห์ข้อมูลเชิงปริมาณใช้สถิติเชิงพรรณนา (Descriptive Statistics) ประกอบด้วย ค่าความถี่ (Frequency: f) และค่าร้อยละ (Percentage: %) สำหรับข้อมูลทั่วไปของผู้ตอบแบบประเมิน และใช้ค่าเฉลี่ยเลขคณิต (Arithmetic Mean: x̄) ร่วมกับส่วนเบี่ยงเบนมาตรฐานของกลุ่มตัวอย่าง (Sample Standard Deviation: S.D.) สำหรับการวิเคราะห์ระดับความพึงพอใจ โดยกำหนดค่าน้ำหนักคะแนนแบบมาตราส่วนประมาณค่า ${fmt.fmtNum(5)} ระดับ (${fmt.fmtNum('5 = มากที่สุด, 4 = มาก, 3 = ปานกลาง, 2 = น้อย, 1 = น้อยที่สุด')}) และแปลความหมายของค่าเฉลี่ยตามเกณฑ์ดังแสดงในตารางที่ ${fmt.fmtNum(critTblNo)}`
            ));

            // APA Criteria Table
            bodyParts.push(tableCaption(critTblNo, 'เกณฑ์การแปลความหมายค่าเฉลี่ยระดับความพึงพอใจ'));
            const critWidths = [2400, 2200, CONTENT_W - 4600];
            const critRows = [
                tableRow(
                    tableCell(para([run('ช่วงคะแนนเฉลี่ย (x̄)', { sizePt: 10.5, bold: true, color: colors.ink })], { align: 'center', spaceAfter: 0 }), critWidths[0], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } })
                    + tableCell(para([run('ระดับความพึงพอใจ', { sizePt: 10.5, bold: true, color: colors.ink })], { align: 'center', spaceAfter: 0 }), critWidths[1], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } })
                    + tableCell(para([run('ความหมายในการแปลผล', { sizePt: 10.5, bold: true, color: colors.ink })], { spaceAfter: 0 }), critWidths[2], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } }),
                    { isHeader: true }
                ),
                ...rubric.levels.map(lvl => tableRow(
                    tableCell(para([run(fmt.fmtNum(lvl.range), { sizePt: 10, bold: true, color: colors.ink })], { align: 'center', spaceAfter: 0 }), critWidths[0])
                    + tableCell(para([run(lvl.label, { sizePt: 10, bold: true, color: levelColor(lvl) })], { align: 'center', spaceAfter: 0 }), critWidths[1])
                    + tableCell(para([run(lvl.desc, { sizePt: 10, color: colors.ink })], { spaceAfter: 0 }), critWidths[2])
                ))
            ].join('');
            bodyParts.push(buildTable(critWidths, critRows, { strongColor: colors.ruleStrong, ruleColor: colors.rule, padV: 60, padH: 90 }));
            bodyParts.push(tableNote(`ที่มา: ${fmt.fmtNum(rubric.citation)}`));
        }

        // =====================================================
        // 4. DEMOGRAPHICS TABLE + NARRATIVE + CHART
        // =====================================================
        if (prefs.showDemographics && demoList.length > 0) {
            const sIdx = nextSec();
            const demoTblNo = nextTbl();
            let hasCheckbox = false;
            let hiddenZeros = 0;
            const demoRows = [];
            const narrativeParts = [];

            const demoWidths = [CONTENT_W - 3400, 1700, 1700];
            demoRows.push(tableRow(
                tableCell(para([run('ข้อมูลทั่วไป / รายการ', { sizePt: 10.5, bold: true, color: colors.ink })], { spaceAfter: 0 }), demoWidths[0], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } })
                + tableCell(para([run('จำนวน (คน)', { sizePt: 10.5, bold: true, color: colors.ink })], { align: 'right', spaceAfter: 0 }), demoWidths[1], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } })
                + tableCell(para([run('ร้อยละ (%)', { sizePt: 10.5, bold: true, color: colors.ink })], { align: 'right', spaceAfter: 0 }), demoWidths[2], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } }),
                { isHeader: true }
            ));

            demoList.forEach((dq, qIdx) => {
                if (dq.question_type === 'checkbox') hasCheckbox = true;
                const items = Array.isArray(dq.items) ? dq.items : [];
                const totalAns = Number(dq.total_answered || 0);
                const visible = prefs.showZeroDemographics ? items : items.filter(i => Number(i.count || 0) > 0);
                hiddenZeros += Math.max(0, items.length - visible.length);

                const lowerQ = (dq.question_text || '').toLowerCase();
                const isOrdinal = lowerQ.includes('อายุ') || lowerQ.includes('การศึกษา') || lowerQ.includes('ระดับชั้น') || lowerQ.includes('ฐาน') || lowerQ.includes('จำนวน');
                const ordered = isOrdinal ? visible : [...visible].sort((a, b) => Number(b.count || 0) - Number(a.count || 0));
                const sumCounts = ordered.reduce((s, i) => s + Number(i.count || 0), 0);
                const denom = totalAns > 0 ? totalAns : sumCounts;

                // Group Header Row
                demoRows.push(tableRow(
                    tableCell(
                        para([
                            run(fmt.fmtNum(`${qIdx + 1}. ${dq.question_text}`), { sizePt: 10, bold: true, color: colors.primary }),
                            ...(dq.question_type === 'checkbox' ? [run(' (เลือกตอบได้มากกว่า 1 ข้อ)', { sizePt: 9, color: colors.muted })] : [])
                        ], { keepNext: true, spaceAfter: 0 }),
                        CONTENT_W,
                        { colSpan: 3, shading: colors.surfaceTint }
                    )
                ));

                if (ordered.length === 0) {
                    demoRows.push(tableRow(
                        tableCell(para([run('ไม่มีข้อมูลคำตอบ', { sizePt: 10, color: colors.muted })], { leftIndent: 320, spaceAfter: 0 }), demoWidths[0])
                        + tableCell(para([run(fmt.fmtInt(0), { sizePt: 10 })], { align: 'right', spaceAfter: 0 }), demoWidths[1])
                        + tableCell(para([run(fmt.fmtDec(0, 2), { sizePt: 10 })], { align: 'right', spaceAfter: 0 }), demoWidths[2])
                    ));
                } else {
                    ordered.forEach(item => {
                        const c = Number(item.count || 0);
                        const pct = denom > 0 ? (c / denom) * 100 : 0;
                        demoRows.push(tableRow(
                            tableCell(para([run(fmt.fmtNum(item.label), { sizePt: 10, color: colors.ink })], { leftIndent: 320, spaceAfter: 0 }), demoWidths[0])
                            + tableCell(para([run(fmt.fmtInt(c), { sizePt: 10, color: colors.ink })], { align: 'right', spaceAfter: 0 }), demoWidths[1])
                            + tableCell(para([run(fmt.fmtDec(pct, 2), { sizePt: 10, color: colors.ink })], { align: 'right', spaceAfter: 0 }), demoWidths[2])
                        ));
                    });
                    demoRows.push(tableRow(
                        tableCell(para([run(`รวม (${dq.question_type === 'checkbox' ? `ผู้ตอบ ${fmt.fmtInt(denom)} คน` : 'ทั้งหมด'})`, { sizePt: 10, bold: true, color: colors.ink })], { leftIndent: 320, spaceAfter: 0 }), demoWidths[0], { shading: colors.surfaceTint, topBorder: { sz: 6, color: colors.ruleStrong }, bottomBorder: { sz: 6, color: colors.ruleStrong } })
                        + tableCell(para([run(fmt.fmtInt(dq.question_type === 'checkbox' ? denom : sumCounts), { sizePt: 10, bold: true, color: colors.ink })], { align: 'right', spaceAfter: 0 }), demoWidths[1], { shading: colors.surfaceTint, topBorder: { sz: 6, color: colors.ruleStrong }, bottomBorder: { sz: 6, color: colors.ruleStrong } })
                        + tableCell(para([run(dq.question_type === 'checkbox' ? '-' : fmt.fmtDec(denom > 0 ? 100 : 0, 2), { sizePt: 10, bold: true, color: colors.ink })], { align: 'right', spaceAfter: 0 }), demoWidths[2], { shading: colors.surfaceTint, topBorder: { sz: 6, color: colors.ruleStrong }, bottomBorder: { sz: 6, color: colors.ruleStrong } })
                    ));
                }

                const sortedActive = [...items].filter(i => Number(i.count || 0) > 0).sort((a, b) => Number(b.count) - Number(a.count));
                if (sortedActive.length > 0 && denom > 0) {
                    const t1 = sortedActive[0];
                    let s = `ด้าน${fmt.fmtNum(dq.question_text)} พบว่าส่วนใหญ่คือ ${fmt.fmtNum(t1.label)} จำนวน ${fmt.fmtInt(t1.count)} คน (ร้อยละ ${fmt.fmtDec((t1.count / denom) * 100, 2)})`;
                    if (sortedActive.length > 1) {
                        const t2 = sortedActive[1];
                        s += ` รองลงมาคือ ${fmt.fmtNum(t2.label)} จำนวน ${fmt.fmtInt(t2.count)} คน (ร้อยละ ${fmt.fmtDec((t2.count / denom) * 100, 2)})`;
                    }
                    narrativeParts.push(s);
                }
            });

            bodyParts.push(sectionHeading(sIdx, 'ผลการวิเคราะห์ข้อมูลทั่วไปของผู้ตอบแบบประเมิน'));
            bodyParts.push(bodyPara(`ผลการวิเคราะห์ข้อมูลพื้นฐานและลักษณะทั่วไปของกลุ่มตัวอย่างที่ตอบแบบประเมินความพึงพอใจ จำนวนทั้งสิ้น ${fmt.fmtInt(totalResponses)} คน จำแนกตามตัวแปรพื้นฐาน ปรากฏรายละเอียดดังแสดงในตารางที่ ${fmt.fmtNum(demoTblNo)}`));
            bodyParts.push(tableCaption(demoTblNo, `จำนวนและร้อยละของข้อมูลทั่วไปของผู้ตอบแบบประเมิน (N = ${fmt.fmtInt(totalResponses)})`));
            bodyParts.push(buildTable(demoWidths, demoRows.join(''), { strongColor: colors.ruleStrong, ruleColor: colors.rule, padV: 55, padH: 90 }));

            const notes = [];
            if (hasCheckbox) notes.push('สำหรับคำถามที่เลือกตอบได้มากกว่า 1 ข้อ ร้อยละคำนวณเทียบกับจำนวนผู้ตอบข้อนั้นทั้งหมด จึงอาจมีผลรวมมากกว่าร้อยละ 100');
            if (!prefs.showZeroDemographics && hiddenZeros > 0) notes.push(`แสดงเฉพาะรายการที่มีผู้ตอบแบบประเมิน (ซ่อนตัวเลือกที่มีจำนวน 0 คน จำนวน ${fmt.fmtInt(hiddenZeros)} รายการ)`);
            if (notes.length > 0) bodyParts.push(tableNote(`หมายเหตุ: ${fmt.fmtNum(notes.join(' • '))}`));

            if (narrativeParts.length > 0) {
                bodyParts.push(bodyPara(`จากตารางที่ ${fmt.fmtNum(demoTblNo)} สรุปสาระสำคัญของกลุ่มตัวอย่างได้ว่า ${narrativeParts.join(' ')}`));
            }

            if (demoChartRef) {
                const figNum = nextFig();
                bodyParts.push(drawingParagraph(demoChartRef.rId, demoChartRef.docPrId, demoChartRef.width, demoChartRef.height, CONTENT_W, { keepNext: true }));
                bodyParts.push(figureCaption(figNum, 'แผนภูมิสรุปสัดส่วนข้อมูลทั่วไปของผู้ตอบแบบประเมิน'));
            }
        }

        // =====================================================
        // 5. SATISFACTION EVALUATION RESULTS (TABLES + CHARTS)
        // =====================================================
        if ((prefs.showSatisfactionTable || prefs.showSatisfactionCharts) && ratedQuestions.length > 0) {
            const sIdx = nextSec();
            const hasMultiSections = ratingSections.length > 1;
            let aspectTblNo = null;
            let detailTblNo = null;

            bodyParts.push(sectionHeading(sIdx, 'ผลการวิเคราะห์ระดับความพึงพอใจ'));

            if (prefs.showSatisfactionTable && hasMultiSections) aspectTblNo = nextTbl();
            if (prefs.showSatisfactionTable) detailTblNo = nextTbl();

            const refLabel = detailTblNo
                ? (aspectTblNo ? `ตารางที่ ${fmt.fmtNum(aspectTblNo)} และตารางที่ ${fmt.fmtNum(detailTblNo)}` : `ตารางที่ ${fmt.fmtNum(detailTblNo)}`)
                : 'แผนภูมิประกอบรายงาน';

            bodyParts.push(bodyPara(`ผลการวิเคราะห์ระดับความพึงพอใจของผู้ตอบแบบประเมินจำนวน ${fmt.fmtInt(totalResponses)} คน ครอบคลุมประเด็นการประเมินจำนวน ${fmt.fmtInt(ratedQuestions.length)} ข้อ ปรากฏรายละเอียดดังแสดงใน${refLabel}`));

            // Aspect Summary Table (when 2+ rating sections)
            if (prefs.showSatisfactionTable && hasMultiSections) {
                const rankedSecs = [...ratingSections].sort((a, b) => {
                    const dm = Number(b.avg_rating || 0) - Number(a.avg_rating || 0);
                    return Math.abs(dm) > 0.0001 ? dm : Number(a.std_dev || 0) - Number(b.std_dev || 0);
                });
                const secRankMap = new Map();
                rankedSecs.forEach((s, i) => secRankMap.set(s.section_id, i + 1));

                const aspW = [780, CONTENT_W - 4460, 920, 920, 1240, 600];
                const aspRows = [
                    tableRow(
                        tableCell(para([run('ด้านที่', { sizePt: 10, bold: true })], { align: 'center', spaceAfter: 0 }), aspW[0], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } })
                        + tableCell(para([run('ประเด็น / ด้านการประเมิน', { sizePt: 10, bold: true })], { spaceAfter: 0 }), aspW[1], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } })
                        + tableCell(para([run('x̄', { sizePt: 10, bold: true })], { align: 'right', spaceAfter: 0 }), aspW[2], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } })
                        + tableCell(para([run('S.D.', { sizePt: 10, bold: true })], { align: 'right', spaceAfter: 0 }), aspW[3], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } })
                        + tableCell(para([run('ระดับความพึงพอใจ', { sizePt: 10, bold: true })], { align: 'center', spaceAfter: 0 }), aspW[4], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } })
                        + tableCell(para([run('อันดับ', { sizePt: 10, bold: true })], { align: 'center', spaceAfter: 0 }), aspW[5], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } }),
                        { isHeader: true }
                    ),
                    ...ratingSections.map((sec, idx) => {
                        const lvl = interpretScore(sec.avg_rating, prefs.rubric);
                        return tableRow(
                            tableCell(para([run(fmt.fmtNum(idx + 1), { sizePt: 10 })], { align: 'center', spaceAfter: 0 }), aspW[0])
                            + tableCell(para([
                                run(fmt.fmtNum(sec.section_title), { sizePt: 10 }),
                                run(` (${fmt.fmtInt(sec.item_count)} ข้อ)`, { sizePt: 9.5, color: colors.muted })
                            ], { spaceAfter: 0 }), aspW[1])
                            + tableCell(para([run(fmt.fmtDec(sec.avg_rating, 2), { sizePt: 10, bold: true })], { align: 'right', spaceAfter: 0 }), aspW[2])
                            + tableCell(para([run(fmt.fmtDec(sec.std_dev, 2), { sizePt: 10 })], { align: 'right', spaceAfter: 0 }), aspW[3])
                            + tableCell(para([run(lvl.label, { sizePt: 10, bold: true, color: levelColor(lvl) })], { align: 'center', spaceAfter: 0 }), aspW[4])
                            + tableCell(para([run(fmt.fmtNum(secRankMap.get(sec.section_id) || '-'), { sizePt: 10 })], { align: 'center', spaceAfter: 0 }), aspW[5])
                        );
                    }),
                    tableRow(
                        tableCell(para([run('-', { sizePt: 10, bold: true })], { align: 'center', spaceAfter: 0 }), aspW[0], { shading: colors.primarySoft, topBorder: { sz: 8, color: colors.ruleStrong } })
                        + tableCell(para([run('รวมภาพรวมทั้งหมด', { sizePt: 10, bold: true })], { spaceAfter: 0 }), aspW[1], { shading: colors.primarySoft, topBorder: { sz: 8, color: colors.ruleStrong } })
                        + tableCell(para([run(fmt.fmtDec(overallMean, 2), { sizePt: 10, bold: true })], { align: 'right', spaceAfter: 0 }), aspW[2], { shading: colors.primarySoft, topBorder: { sz: 8, color: colors.ruleStrong } })
                        + tableCell(para([run(fmt.fmtDec(overallSd, 2), { sizePt: 10, bold: true })], { align: 'right', spaceAfter: 0 }), aspW[3], { shading: colors.primarySoft, topBorder: { sz: 8, color: colors.ruleStrong } })
                        + tableCell(para([run(overallLevel.label, { sizePt: 10, bold: true, color: levelColor(overallLevel) })], { align: 'center', spaceAfter: 0 }), aspW[4], { shading: colors.primarySoft, topBorder: { sz: 8, color: colors.ruleStrong } })
                        + tableCell(para([run('-', { sizePt: 10, bold: true })], { align: 'center', spaceAfter: 0 }), aspW[5], { shading: colors.primarySoft, topBorder: { sz: 8, color: colors.ruleStrong } })
                    )
                ].join('');

                bodyParts.push(tableCaption(aspectTblNo, `ค่าเฉลี่ย ส่วนเบี่ยงเบนมาตรฐาน และระดับความพึงพอใจของผู้ตอบแบบประเมิน จำแนกรายด้าน (N = ${fmt.fmtInt(totalResponses)})`));
                bodyParts.push(buildTable(aspW, aspRows, { strongColor: colors.ruleStrong, ruleColor: colors.rule, padV: 60, padH: 75 }));
                bodyParts.push(tableNote('หมายเหตุ: ค่าเฉลี่ยและส่วนเบี่ยงเบนมาตรฐานรายด้านคำนวณจากคะแนนเฉลี่ยรวมรายบุคคลของแต่ละด้าน'));
            }

            // Detailed Item-by-Item APA Table
            if (prefs.showSatisfactionTable) {
                const extra = Boolean(prefs.showExtraStatCols);
                // Exact column widths summing to CONTENT_W (9468 twips)
                const finalDetW = extra
                    ? [480, 3968, 720, 720, 780, 540, 820, 960, 480] // sum = 9468
                    : [620, 5268, 860, 860, 1260, 600];               // sum = 9468
                const totalCols = finalDetW.length;
                const fontSz = extra ? 9.5 : 10;

                const headerCells = [
                    tableCell(para([run('ข้อ', { sizePt: fontSz, bold: true })], { align: 'center', spaceAfter: 0 }), finalDetW[0], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } }),
                    tableCell(para([run('รายการประเมินความพึงพอใจ', { sizePt: fontSz, bold: true })], { spaceAfter: 0 }), finalDetW[1], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } }),
                    tableCell(para([run('x̄', { sizePt: fontSz, bold: true })], { align: 'right', spaceAfter: 0 }), finalDetW[2], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } }),
                    tableCell(para([run('S.D.', { sizePt: fontSz, bold: true })], { align: 'right', spaceAfter: 0 }), finalDetW[3], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } }),
                    ...(extra ? [
                        tableCell(para([run('Min–Max', { sizePt: fontSz, bold: true })], { align: 'center', spaceAfter: 0 }), finalDetW[4], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } }),
                        tableCell(para([run('N', { sizePt: fontSz, bold: true })], { align: 'center', spaceAfter: 0 }), finalDetW[5], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } }),
                        tableCell(para([run('ระดับ 4–5', { sizePt: fontSz, bold: true })], { align: 'right', spaceAfter: 0 }), finalDetW[6], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } })
                    ] : []),
                    tableCell(para([run('ระดับความพึงพอใจ', { sizePt: fontSz, bold: true })], { align: 'center', spaceAfter: 0 }), finalDetW[totalCols - 2], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } }),
                    tableCell(para([run('อันดับ', { sizePt: fontSz, bold: true })], { align: 'center', spaceAfter: 0 }), finalDetW[totalCols - 1], { shading: colors.primarySoft, bottomBorder: { sz: 8, color: colors.ruleStrong } })
                ].join('');

                const detRows = [tableRow(headerCells, { isHeader: true })];
                const sectionsToRender = ratingSections.length > 0
                    ? ratingSections
                    : [{ section_id: 0, section_title: '', avg_rating: overallMean, std_dev: overallSd, questions }];
                let itemIdx = 0;

                sectionsToRender.forEach(sec => {
                    const secQs = (sec.questions || []).filter(q => Number(q.count || 0) > 0);
                    if (secQs.length === 0) return;

                    if (hasMultiSections && sec.section_title) {
                        detRows.push(tableRow(
                            tableCell(
                                para([run(fmt.fmtNum(sec.section_title), { sizePt: fontSz, bold: true, color: colors.primary })], { keepNext: true, spaceAfter: 0 }),
                                CONTENT_W,
                                { colSpan: totalCols, shading: colors.surfaceTint }
                            )
                        ));
                    }

                    secQs.forEach(q => {
                        itemIdx++;
                        const lvl = interpretScore(q.avg_rating, prefs.rubric);
                        const r = rankMap.get(q.id) || '-';
                        detRows.push(tableRow([
                            tableCell(para([run(fmt.fmtNum(itemIdx), { sizePt: fontSz })], { align: 'center', spaceAfter: 0 }), finalDetW[0]),
                            tableCell(para([run(fmt.fmtNum(q.question_text), { sizePt: fontSz })], { spaceAfter: 0 }), finalDetW[1]),
                            tableCell(para([run(fmt.fmtDec(q.avg_rating, 2), { sizePt: fontSz, bold: true })], { align: 'right', spaceAfter: 0 }), finalDetW[2]),
                            tableCell(para([run(fmt.fmtDec(q.std_dev, 2), { sizePt: fontSz })], { align: 'right', spaceAfter: 0 }), finalDetW[3]),
                            ...(extra ? [
                                tableCell(para([run(fmt.fmtNum(`${q.min_rating ?? '-'}–${q.max_rating ?? '-'}`), { sizePt: fontSz })], { align: 'center', spaceAfter: 0 }), finalDetW[4]),
                                tableCell(para([run(fmt.fmtInt(q.count || 0), { sizePt: fontSz })], { align: 'center', spaceAfter: 0 }), finalDetW[5]),
                                tableCell(para([run(`${fmt.fmtDec(q.top2_percent || 0, 1)}%`, { sizePt: fontSz })], { align: 'right', spaceAfter: 0 }), finalDetW[6])
                            ] : []),
                            tableCell(para([run(lvl.label, { sizePt: fontSz, bold: true, color: levelColor(lvl) })], { align: 'center', spaceAfter: 0 }), finalDetW[totalCols - 2]),
                            tableCell(para([run(fmt.fmtNum(r), { sizePt: fontSz })], { align: 'center', spaceAfter: 0 }), finalDetW[totalCols - 1])
                        ].join('')));
                    });

                    if (hasMultiSections) {
                        const secLvl = interpretScore(sec.avg_rating, prefs.rubric);
                        const subBorder = { shading: colors.surfaceTint, topBorder: { sz: 6, color: colors.ruleStrong }, bottomBorder: { sz: 6, color: colors.ruleStrong } };
                        detRows.push(tableRow([
                            tableCell(para([run('-', { sizePt: fontSz, bold: true })], { align: 'center', spaceAfter: 0 }), finalDetW[0], subBorder),
                            tableCell(para([run(`เฉลี่ย${fmt.fmtNum(sec.section_title)}`, { sizePt: fontSz, bold: true })], { spaceAfter: 0 }), finalDetW[1], subBorder),
                            tableCell(para([run(fmt.fmtDec(sec.avg_rating, 2), { sizePt: fontSz, bold: true })], { align: 'right', spaceAfter: 0 }), finalDetW[2], subBorder),
                            tableCell(para([run(fmt.fmtDec(sec.std_dev, 2), { sizePt: fontSz, bold: true })], { align: 'right', spaceAfter: 0 }), finalDetW[3], subBorder),
                            ...(extra ? [
                                tableCell(para([run('-', { sizePt: fontSz })], { align: 'center', spaceAfter: 0 }), finalDetW[4], subBorder),
                                tableCell(para([run(fmt.fmtInt(sec.respondent_count || totalResponses), { sizePt: fontSz, bold: true })], { align: 'center', spaceAfter: 0 }), finalDetW[5], subBorder),
                                tableCell(para([run('-', { sizePt: fontSz })], { align: 'right', spaceAfter: 0 }), finalDetW[6], subBorder)
                            ] : []),
                            tableCell(para([run(secLvl.label, { sizePt: fontSz, bold: true, color: levelColor(secLvl) })], { align: 'center', spaceAfter: 0 }), finalDetW[totalCols - 2], subBorder),
                            tableCell(para([run('-', { sizePt: fontSz, bold: true })], { align: 'center', spaceAfter: 0 }), finalDetW[totalCols - 1], subBorder)
                        ].join('')));
                    }
                });

                // Overall summary row
                const ovStyle = { shading: colors.primarySoft, topBorder: { sz: 8, color: colors.ruleStrong } };
                detRows.push(tableRow([
                    tableCell(para([run('-', { sizePt: fontSz, bold: true })], { align: 'center', spaceAfter: 0 }), finalDetW[0], ovStyle),
                    tableCell(para([run('รวมภาพรวมทั้งหมด (Overall)', { sizePt: fontSz, bold: true })], { spaceAfter: 0 }), finalDetW[1], ovStyle),
                    tableCell(para([run(fmt.fmtDec(overallMean, 2), { sizePt: fontSz, bold: true })], { align: 'right', spaceAfter: 0 }), finalDetW[2], ovStyle),
                    tableCell(para([run(fmt.fmtDec(overallSd, 2), { sizePt: fontSz, bold: true })], { align: 'right', spaceAfter: 0 }), finalDetW[3], ovStyle),
                    ...(extra ? [
                        tableCell(para([run('-', { sizePt: fontSz, bold: true })], { align: 'center', spaceAfter: 0 }), finalDetW[4], ovStyle),
                        tableCell(para([run(fmt.fmtInt(academic.respondent_rated_count || totalResponses), { sizePt: fontSz, bold: true })], { align: 'center', spaceAfter: 0 }), finalDetW[5], ovStyle),
                        tableCell(para([run(`${fmt.fmtDec(top2Percent, 1)}%`, { sizePt: fontSz, bold: true })], { align: 'right', spaceAfter: 0 }), finalDetW[6], ovStyle)
                    ] : []),
                    tableCell(para([run(overallLevel.label, { sizePt: fontSz, bold: true, color: levelColor(overallLevel) })], { align: 'center', spaceAfter: 0 }), finalDetW[totalCols - 2], ovStyle),
                    tableCell(para([run('-', { sizePt: fontSz, bold: true })], { align: 'center', spaceAfter: 0 }), finalDetW[totalCols - 1], ovStyle)
                ].join('')));

                bodyParts.push(tableCaption(detailTblNo, `ค่าเฉลี่ย ส่วนเบี่ยงเบนมาตรฐาน ระดับความพึงพอใจ และการจัดลำดับ จำแนกรายข้อ (N = ${fmt.fmtInt(totalResponses)})`));
                bodyParts.push(buildTable(finalDetW, detRows.join(''), { strongColor: colors.ruleStrong, ruleColor: colors.rule, padV: 50, padH: extra ? 55 : 75 }));
                bodyParts.push(tableNote(`หมายเหตุ: การจัดลำดับพิจารณาจากค่าเฉลี่ย (x̄) จากมากไปน้อย กรณีค่าเฉลี่ยเท่ากันพิจารณาจากส่วนเบี่ยงเบนมาตรฐาน (S.D.) ที่น้อยกว่า • ค่าเฉลี่ยรวมคิดเป็นร้อยละ ${fmt.fmtDec(meanPercent, 2)} ของคะแนนเต็ม`));
            }

            // Narrative below satisfaction table
            bodyParts.push(bodyPara([
                run('จากผลการวิเคราะห์ดังกล่าวพบว่า ผู้ตอบแบบประเมินมีความพึงพอใจโดยภาพรวมอยู่ในระดับ ', { sizePt: 11 }),
                run(`“${overallLevel.label}”`, { sizePt: 11, bold: true }),
                run(` (x̄ = ${fmt.fmtDec(overallMean, 2)}, S.D. = ${fmt.fmtDec(overallSd, 2)}) โดยประเด็นที่ได้รับคะแนนความพึงพอใจเฉลี่ยสูงสุด ${fmt.fmtNum(top3Items.length)} ลำดับแรก ได้แก่`, { sizePt: 11 })
            ]));

            top3Items.forEach((q, idx) => {
                bodyParts.push(bulletPara(`อันดับที่ ${fmt.fmtNum(idx + 1)}: ${fmt.fmtNum(q.question_text)} (x̄ = ${fmt.fmtDec(q.avg_rating, 2)}, S.D. = ${fmt.fmtDec(q.std_dev, 2)}, ระดับ${interpretScore(q.avg_rating, prefs.rubric).label})`));
            });

            const bottomList = bottom3Items.length > 0 ? bottom3Items : (lowestItem ? [lowestItem] : []);
            if (bottomList.length > 0) {
                const bottomStr = bottomList.map(q => `“${fmt.fmtNum(q.question_text)}” (x̄ = ${fmt.fmtDec(q.avg_rating, 2)}, S.D. = ${fmt.fmtDec(q.std_dev, 2)})`).join(' • ');
                bodyParts.push(bodyPara(`ในทางกลับกัน ประเด็นที่มีค่าเฉลี่ยต่ำที่สุดเมื่อเปรียบเทียบกับประเด็นอื่นและควรพิจารณาเป็นแนวทางในการพัฒนาปรับปรุงสำหรับการดำเนินงานในครั้งถัดไป ได้แก่ ${bottomStr}`));
            }

            // Embedded High-DPI Charts
            for (const { image, start, end } of barCharts) {
                const f1 = nextFig();
                bodyParts.push(drawingParagraph(image.rId, image.docPrId, image.width, image.height, CONTENT_W, { keepNext: true }));
                const range = barCharts.length > 1 ? ` ลำดับ ${fmt.fmtNum(`${start}–${end}`)}` : '';
                bodyParts.push(figureCaption(f1, `ค่าเฉลี่ย (x̄) และส่วนเบี่ยงเบนมาตรฐาน (S.D.) รายข้อ${range}`));
            }
            if (distChartRef) {
                const f2 = nextFig();
                bodyParts.push(drawingParagraph(distChartRef.rId, distChartRef.docPrId, distChartRef.width, distChartRef.height, CONTENT_W, { keepNext: true }));
                bodyParts.push(figureCaption(f2, `การกระจายความถี่และร้อยละของระดับคะแนนความพึงพอใจภาพรวม (${fmt.fmtNum('ระดับ 5 ถึงระดับ 1')})`));
            }
        }

        // =====================================================
        // 6. QUALITATIVE FEEDBACK
        // =====================================================
        if (prefs.showComments && rawComments.length > 0) {
            const grouped = new Map();
            let filteredOut = 0;
            rawComments.forEach(c => {
                const txt = String(c.text_value || '').trim();
                if (!txt) return;
                if (prefs.filterTrivialComments && isTrivialComment(txt)) {
                    filteredOut++;
                    return;
                }
                const key = c.question_text || 'ข้อเสนอแนะเพิ่มเติม';
                if (!grouped.has(key)) grouped.set(key, []);
                grouped.get(key).push(txt);
            });

            if (grouped.size > 0 || filteredOut > 0) {
                const sIdx = nextSec();
                const subTotal = Array.from(grouped.values()).reduce((s, arr) => s + arr.length, 0);

                bodyParts.push(sectionHeading(sIdx, 'ข้อคิดเห็นและข้อเสนอแนะเพิ่มเติมเชิงคุณภาพ'));
                bodyParts.push(bodyPara(
                    `จากการรวบรวมความคิดเห็นและข้อเสนอแนะปลายเปิดของผู้ตอบแบบประเมิน พบข้อมูลข้อคิดเห็นทั้งสิ้น ${fmt.fmtInt(rawComments.length)} รายการ${filteredOut > 0 ? ` โดยคัดกรองเฉพาะข้อคิดเห็นที่มีสาระสำคัญจำนวน ${fmt.fmtInt(subTotal)} รายการ (ไม่นับรวมคำตอบที่ระบุว่าไม่มีข้อเสนอแนะหรือเครื่องหมายขีด จำนวน ${fmt.fmtInt(filteredOut)} รายการ)` : ''} สรุปรายละเอียดแยกตามประเด็นคำถามดังนี้`
                ));

                if (subTotal > 0) {
                    let gIdx = 0;
                    grouped.forEach((list, qText) => {
                        gIdx++;
                        bodyParts.push(subHeading(`${sIdx}.${gIdx}`, `${fmt.fmtNum(qText)} (${fmt.fmtInt(list.length)} รายการ)`));
                        list.forEach((val, cIdx) => {
                            bodyParts.push(para(
                                [
                                    run(`${fmt.fmtNum(cIdx + 1)}.  `, { sizePt: 11, bold: true, color: colors.primary }),
                                    run(val, { sizePt: 11, color: colors.ink })
                                ],
                                { leftIndent: 480, hanging: 260, spaceBefore: 15, spaceAfter: 50, line: 268 }
                            ));
                        });
                    });
                } else {
                    bodyParts.push(bodyPara('ไม่พบข้อเสนอแนะเพิ่มเติมที่มีสาระสำคัญนอกเหนือจากข้อความที่ระบุว่าไม่มีข้อเสนอแนะ', false));
                }
            }
        }

        // =====================================================
        // 7. CONCLUSION & RECOMMENDATIONS
        // =====================================================
        if (prefs.showConclusion) {
            const sIdx = nextSec();
            const customDiscussion = (overrides.customDiscussion || '').trim();
            const lvlCounts = { 'มากที่สุด': 0, 'มาก': 0, 'ปานกลาง': 0, 'น้อย': 0, 'น้อยที่สุด': 0 };
            ratedQuestions.forEach(q => {
                const lbl = interpretScore(q.avg_rating, prefs.rubric).label;
                if (lbl in lvlCounts) lvlCounts[lbl]++;
            });
            const distText = Object.entries(lvlCounts)
                .filter(([, cnt]) => cnt > 0)
                .map(([lbl, cnt]) => `ระดับ${lbl}จำนวน ${fmt.fmtInt(cnt)} ข้อ`)
                .join(', ');

            bodyParts.push(sectionHeading(sIdx, 'สรุปผล อภิปรายผล และข้อเสนอแนะเพื่อการพัฒนา'));
            bodyParts.push(subHeading(`${sIdx}.1`, 'สรุปสาระสำคัญจากผลการประเมิน'));

            const overview = [run('ภาพรวมการประเมิน ', { sizePt: 11, bold: true }),
                run(`ผู้ตอบแบบประเมินจำนวน ${fmt.fmtInt(totalResponses)} คน `, { sizePt: 11 })];
            if (ratedQuestions.length > 0) {
                overview.push(
                    run('มีความพึงพอใจโดยรวมในระดับ ', { sizePt: 11 }),
                    run(overallLevel.label, { sizePt: 11, bold: true }),
                    run(` (x̄ = ${fmt.fmtDec(overallMean, 2)}, S.D. = ${fmt.fmtDec(overallSd, 2)} หรือร้อยละ ${fmt.fmtDec(meanPercent, 2)})${distText ? ` เมื่อจำแนกรายข้อพบว่ามีประเด็นที่อยู่ใน${distText}` : ''}`, { sizePt: 11 })
                );
            } else {
                overview.push(run('ไม่มีข้อมูลคะแนนความพึงพอใจสำหรับคำนวณค่าเฉลี่ย', { sizePt: 11 }));
            }
            bodyParts.push(bulletPara(overview));

            if (highestItem) {
                bodyParts.push(bulletPara([
                    run('จุดแข็งที่ควรธำรงรักษาและขยายผล: ', { sizePt: 11, bold: true }),
                    run('ประเด็น ', { sizePt: 11 }),
                    run(`“${fmt.fmtNum(highestItem.question_text)}”`, { sizePt: 11, italic: true }),
                    run(` ได้รับการประเมินสูงที่สุด (x̄ = ${fmt.fmtDec(highestItem.avg_rating, 2)}, S.D. = ${fmt.fmtDec(highestItem.std_dev, 2)}) แสดงถึงประสิทธิภาพและคุณภาพการดำเนินงานที่ตอบสนองความคาดหวังของผู้เข้าร่วมได้เป็นอย่างดี`, { sizePt: 11 })
                ]));
            }

            if (lowestItem && highestItem && lowestItem.id !== highestItem.id) {
                bodyParts.push(bulletPara([
                    run('ประเด็นที่ควรพัฒนาและปรับปรุงต่อยอด: ', { sizePt: 11, bold: true }),
                    run('ประเด็น ', { sizePt: 11 }),
                    run(`“${fmt.fmtNum(lowestItem.question_text)}”`, { sizePt: 11, italic: true }),
                    run(` มีค่าเฉลี่ยต่ำที่สุดในชุดแบบประเมิน (x̄ = ${fmt.fmtDec(lowestItem.avg_rating, 2)}, S.D. = ${fmt.fmtDec(lowestItem.std_dev, 2)}) ควรนำมาทบทวนกระบวนการวางแผนและจัดสรรทรัพยากรให้เหมาะสมยิ่งขึ้นในการจัดกิจกรรมครั้งต่อไป`, { sizePt: 11 })
                ]));
            }

            if (customDiscussion) {
                bodyParts.push(subHeading(`${sIdx}.2`, 'อภิปรายผลและข้อเสนอแนะเชิงนโยบายเพิ่มเติม'));
                customDiscussion.split(/\r?\n+/).filter(Boolean).forEach(line => {
                    bodyParts.push(bodyPara(fmt.fmtNum(line.trim())));
                });
            }
        }

        for (const section of details.sections) {
            bodyParts.push(sectionHeading(nextSec(), fmt.fmtNum(section.title || 'ข้อมูลเพิ่มเติม')));
            for (const paragraph of section.paragraphs) {
                bodyParts.push(bodyPara(fmt.fmtNum(paragraph)));
            }
        }

        // =====================================================
        // 8. SIGN-OFF BLOCK
        // =====================================================
        if (prefs.showSignoff) {
            const colCount = Math.min(3, Math.max(1, Number(prefs.signoffCols || 2)));
            const signers = [
                { role: prefs.signer1Role || 'ผู้จัดทำรายงาน', name: prefs.signer1Name, pos: prefs.signer1Position },
                { role: prefs.signer2Role || 'ผู้ตรวจสอบ / ผู้อนุมัติ', name: prefs.signer2Name, pos: prefs.signer2Position },
                { role: prefs.signer3Role || 'ผู้อำนวยการ', name: prefs.signer3Name, pos: prefs.signer3Position }
            ].slice(0, colCount);

            bodyParts.push(para('', { spaceBefore: 160, spaceAfter: 80 }));
            const cellW = Math.floor(CONTENT_W / colCount);
            const signWidths = Array(colCount).fill(cellW);
            signWidths[colCount - 1] += CONTENT_W - cellW * colCount;

            const signCells = signers.map((s, idx) => tableCell(
                para([run(fmt.fmtNum(s.role), { sizePt: 11, bold: true, color: colors.primary })], { align: 'center', keepNext: true, spaceAfter: 440 })
                + para([run('ลงชื่อ .............................................', { sizePt: 10.5, color: colors.ink })], { align: 'center', keepNext: true, spaceAfter: 40 })
                + para([run(`(${s.name ? fmt.fmtNum(s.name) : '.............................................'})`, { sizePt: 10.5, bold: true, color: colors.ink })], { align: 'center', keepNext: true, spaceAfter: 30 })
                + para([run(s.pos ? fmt.fmtNum(s.pos) : 'ตำแหน่ง ...........................................', { sizePt: 10, color: colors.secondary })], { align: 'center', keepNext: true, spaceAfter: 30 })
                + para([run('วันที่ ......... / .................. / .............', { sizePt: 10, color: colors.muted })], { align: 'center', spaceAfter: 0 }),
                signWidths[idx],
                { vAlign: 'top' }
            )).join('');

            bodyParts.push(buildTable(signWidths, tableRow(signCells), { borderless: true, padV: 60, padH: 80 }));
        }

        // Colophon line
        bodyParts.push(para(
            [run(`เอกสารฉบับนี้ประมวลผลจากระบบประเมินความพึงพอใจและรายงานผลสถิติอัตโนมัติ\nส่งออกเมื่อวันที่ ${exportDateText}`, { sizePt: 9, italic: true, color: colors.muted })],
            { align: 'center', spaceBefore: 240, spaceAfter: 0, borderTop: { sz: 4, space: 6, color: colors.rule } }
        ));

        // ---------------------------------------------------------
        // Assemble Complete OOXML Package Parts
        // ---------------------------------------------------------
        // Strict CT_SectPr order: headerReference -> footerReference -> pgSz -> pgMar -> titlePg
        const sectPr = `<w:sectPr>`
            + `<w:headerReference w:type="default" r:id="rId2"/>`
            + `<w:footerReference w:type="default" r:id="rId3"/>`
            + `<w:pgSz w:w="${PAGE_W}" w:h="${PAGE_H}"/>`
            + `<w:pgMar w:top="${MARGIN_TOP}" w:right="${MARGIN_RIGHT}" w:bottom="${MARGIN_BOTTOM}" w:left="${MARGIN_LEFT}" w:header="567" w:footer="567" w:gutter="0"/>`
            + (prefs.showCover ? '<w:titlePg/>' : '')
            + `</w:sectPr>`;

        const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`
            + `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">`
            + `<w:body>${bodyParts.join('')}${sectPr}</w:body></w:document>`;

        const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`
            + `<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">`
            + `<w:docDefaults><w:rPrDefault>${rPr()}</w:rPrDefault>`
            + `<w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>`
            + `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>`
            + `<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/></w:style>`
            + `<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:outlineLvl w:val="0"/></w:pPr></w:style>`
            + `<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:outlineLvl w:val="1"/></w:pPr></w:style>`
            + `</w:styles>`;

        // Hide automatic spelling marks for this document while keeping manual review available.
        const settingsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`
            + `<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">`
            + `<w:embedTrueTypeFonts/>`
            + `<w:hideSpellingErrors w:val="true"/>`
            + `<w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat>`
            + `</w:settings>`;

        const shortRunningTitle = truncateText(fmt.fmtNum(reportTitle), 62);
        const headerXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`
            + `<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">`
            + para([run(shortRunningTitle, { sizePt: 9, color: colors.muted })], { align: 'right', spaceAfter: 0 })
            + `</w:hdr>`;

        const footerLeftText = prefs.orgName
            ? truncateText(fmt.fmtNum(prefs.orgName), 50)
            : 'รายงานผลการประเมินความพึงพอใจเชิงวิชาการ';

        const fieldRun = (instr) => `<w:r>${rPr({ sizePt: 9, color: colors.secondary })}<w:fldChar w:fldCharType="begin"/></w:r>`
            + `<w:r>${rPr({ sizePt: 9, color: colors.secondary })}<w:instrText xml:space="preserve"> ${instr} </w:instrText></w:r>`
            + `<w:r>${rPr({ sizePt: 9, color: colors.secondary })}<w:fldChar w:fldCharType="separate"/></w:r>`
            + `<w:r>${rPr({ sizePt: 9, color: colors.secondary })}<w:t>1</w:t></w:r>`
            + `<w:r>${rPr({ sizePt: 9, color: colors.secondary })}<w:fldChar w:fldCharType="end"/></w:r>`;

        const footerXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`
            + `<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">`
            + `<w:p><w:pPr><w:tabs><w:tab w:val="right" w:pos="${CONTENT_W}"/></w:tabs><w:spacing w:before="0" w:after="0"/></w:pPr>`
            + run(footerLeftText, { sizePt: 9, color: colors.muted })
            + `<w:r>${rPr({ sizePt: 9, color: colors.muted })}<w:tab/></w:r>`
            + run('หน้า ', { sizePt: 9, color: colors.secondary })
            + fieldRun('PAGE')
            + run(' / ', { sizePt: 9, color: colors.secondary })
            + fieldRun('NUMPAGES')
            + `</w:p></w:ftr>`;

        const docRelsItems = [
            '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>',
            '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>',
            '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>',
            '<Relationship Id="rIdSettings" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/>',
            `<Relationship Id="rIdFonts" Type="${WORD_RELATIONSHIP}/fontTable" Target="fontTable.xml"/>`,
            ...mediaFiles.map(m => `<Relationship Id="${m.rId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${m.target}"/>`)
        ];
        const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`
            + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${docRelsItems.join('')}</Relationships>`;

        const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`
            + `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">`
            + `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>`
            + `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>`
            + `<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>`
            + `</Relationships>`;

        const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`
            + `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">`
            + `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>`
            + `<Default Extension="xml" ContentType="application/xml"/>`
            + `<Default Extension="png" ContentType="image/png"/>`
            + `<Default Extension="odttf" ContentType="application/vnd.openxmlformats-officedocument.obfuscatedFont"/>`
            + `<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>`
            + `<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>`
            + `<Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/>`
            + `<Override PartName="/word/fontTable.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.fontTable+xml"/>`
            + `<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>`
            + `<Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>`
            + `<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>`
            + `<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>`
            + `</Types>`;

        const isoNow = new Date().toISOString();
        const coreXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`
            + `<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">`
            + `<dc:title>${xmlEsc(reportTitle)}</dc:title>`
            + `<dc:subject>รายงานผลการประเมินความพึงพอใจเชิงวิชาการ</dc:subject>`
            + `<dc:creator>${xmlEsc(author || prefs.orgName || 'FeedbackAdmin System')}</dc:creator>`
            + `<dcterms:created xsi:type="dcterms:W3CDTF">${isoNow}</dcterms:created>`
            + `<dcterms:modified xsi:type="dcterms:W3CDTF">${isoNow}</dcterms:modified>`
            + `</cp:coreProperties>`;

        const appXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n`
            + `<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties">`
            + `<Application>FeedbackAdmin Academic Report Exporter</Application>`
            + `</Properties>`;

        const zipFiles = [
            { name: '[Content_Types].xml', data: contentTypesXml },
            { name: '_rels/.rels', data: rootRelsXml },
            { name: 'docProps/core.xml', data: coreXml },
            { name: 'docProps/app.xml', data: appXml },
            { name: 'word/document.xml', data: documentXml },
            { name: 'word/styles.xml', data: stylesXml },
            { name: 'word/settings.xml', data: settingsXml },
            { name: 'word/header1.xml', data: headerXml },
            { name: 'word/footer1.xml', data: footerXml },
            { name: 'word/_rels/document.xml.rels', data: docRelsXml },
            ...fontParts,
            ...mediaFiles.map(m => ({ name: `word/${m.target}`, data: m.bytes }))
        ];

        const zipBytes = buildZipBytes(zipFiles);

        return {
            blob: new Blob([zipBytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }),
            bytes: zipBytes,
            filename: `${details.fileName}.docx`
        };
    }

    async function exportDocx(data, customPrefs = null, customOverrides = null) {
        const result = await generateDocxBlob(data, customPrefs, customOverrides);
        const url = URL.createObjectURL(result.blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = result.filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        return result;
    }

    global.AcademicWordExporter = {
        generateDocxBlob,
        exportDocx
    };
})(window);

// Academic Satisfaction Evaluation Report Engine (A4 Print / PDF Ready)
(function (global) {
    'use strict';

    const { defaults, load, save, documentDetails, ratingChartPages } = global.AcademicReportSettings;
    const THAI_MONTHS = [
        'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
        'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
    ];
    const THAI_DIGITS = ['๐', '๑', '๒', '๓', '๔', '๕', '๖', '๗', '๘', '๙'];

    const RUBRICS = {
        standard_50: {
            id: 'standard_50',
            name: 'เกณฑ์ช่วงชั้น 0.50 (4.50 – 5.00 = มากที่สุด)',
            citation: 'เกณฑ์การแปลความหมายค่าเฉลี่ยสำหรับมาตราส่วนประมาณค่า 5 ระดับ (ช่วงชั้น 0.50)',
            levels: [
                { min: 4.50, range: '4.50 – 5.00', label: 'มากที่สุด', cls: 'lvl-5', desc: 'มีความพึงพอใจอยู่ในระดับมากที่สุด' },
                { min: 3.50, range: '3.50 – 4.49', label: 'มาก', cls: 'lvl-4', desc: 'มีความพึงพอใจอยู่ในระดับมาก' },
                { min: 2.50, range: '2.50 – 3.49', label: 'ปานกลาง', cls: 'lvl-3', desc: 'มีความพึงพอใจอยู่ในระดับปานกลาง' },
                { min: 1.50, range: '1.50 – 2.49', label: 'น้อย', cls: 'lvl-2', desc: 'มีความพึงพอใจอยู่ในระดับน้อย' },
                { min: 0.01, range: '1.00 – 1.49', label: 'น้อยที่สุด', cls: 'lvl-1', desc: 'มีความพึงพอใจอยู่ในระดับน้อยที่สุด' }
            ]
        },
        boonchom: {
            id: 'boonchom',
            name: 'เกณฑ์บุญชม ศรีสะอาด (2560) (4.51 – 5.00 = มากที่สุด)',
            citation: 'อ้างอิง บุญชม ศรีสะอาด (2560). การวิจัยเบื้องต้น (พิมพ์ครั้งที่ 10). กรุงเทพฯ: สุวีริยาสาส์น',
            levels: [
                { min: 4.51, range: '4.51 – 5.00', label: 'มากที่สุด', cls: 'lvl-5', desc: 'มีความพึงพอใจอยู่ในระดับมากที่สุด' },
                { min: 3.51, range: '3.51 – 4.50', label: 'มาก', cls: 'lvl-4', desc: 'มีความพึงพอใจอยู่ในระดับมาก' },
                { min: 2.51, range: '2.51 – 3.50', label: 'ปานกลาง', cls: 'lvl-3', desc: 'มีความพึงพอใจอยู่ในระดับปานกลาง' },
                { min: 1.51, range: '1.51 – 2.50', label: 'น้อย', cls: 'lvl-2', desc: 'มีความพึงพอใจอยู่ในระดับน้อย' },
                { min: 0.01, range: '1.00 – 1.50', label: 'น้อยที่สุด', cls: 'lvl-1', desc: 'มีความพึงพอใจอยู่ในระดับน้อยที่สุด' }
            ]
        },
        best: {
            id: 'best',
            name: 'เกณฑ์ Best & Kahn (1993) (4.21 – 5.00 = มากที่สุด)',
            citation: 'อ้างอิง Best, J. W., & Kahn, J. V. (1993). Research in Education (7th ed.). Boston: Allyn and Bacon',
            levels: [
                { min: 4.21, range: '4.21 – 5.00', label: 'มากที่สุด', cls: 'lvl-5', desc: 'มีความพึงพอใจอยู่ในระดับมากที่สุด' },
                { min: 3.41, range: '3.41 – 4.20', label: 'มาก', cls: 'lvl-4', desc: 'มีความพึงพอใจอยู่ในระดับมาก' },
                { min: 2.61, range: '2.61 – 3.40', label: 'ปานกลาง', cls: 'lvl-3', desc: 'มีความพึงพอใจอยู่ในระดับปานกลาง' },
                { min: 1.81, range: '1.81 – 2.60', label: 'น้อย', cls: 'lvl-2', desc: 'มีความพึงพอใจอยู่ในระดับน้อย' },
                { min: 0.01, range: '1.00 – 1.80', label: 'น้อยที่สุด', cls: 'lvl-1', desc: 'มีความพึงพอใจอยู่ในระดับน้อยที่สุด' }
            ]
        }
    };

    let state = {
        surveyId: null,
        token: '',
        isPublic: false,
        data: null,
        ...defaults()
    };

    let renderDebounceTimer = null;
    const pendingSettings = new Set();

    // ---------------------------------------------------------
    // Utilities
    // ---------------------------------------------------------
    function escHtml(value) {
        if (value === null || value === undefined) return '';
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function toThaiDigits(str) {
        return String(str).replace(/\d/g, d => THAI_DIGITS[Number(d)]);
    }

    function fmtNum(str) {
        const s = String(str === null || str === undefined ? '' : str);
        return state.prefs.numeralMode === 'thai' ? toThaiDigits(s) : s;
    }

    function fmtInt(n) {
        const num = Number(n || 0);
        return fmtNum(num.toLocaleString('en-US'));
    }

    function fmtDec(n, digits = 2) {
        if (n === null || n === undefined || Number.isNaN(Number(n))) return '-';
        return fmtNum(Number(n).toFixed(digits));
    }

    function parseSqlDate(sqlStr) {
        if (!sqlStr) return null;
        const m = String(sqlStr).match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
        if (!m) {
            const d = new Date(sqlStr);
            return Number.isNaN(d.getTime()) ? null : d;
        }
        return new Date(
            Number(m[1]),
            Number(m[2]) - 1,
            Number(m[3]),
            Number(m[4] || 0),
            Number(m[5] || 0),
            Number(m[6] || 0)
        );
    }

    function formatThaiDate(dateObj) {
        if (!dateObj || Number.isNaN(dateObj.getTime())) return '-';
        const day = dateObj.getDate();
        const month = THAI_MONTHS[dateObj.getMonth()];
        const year = dateObj.getFullYear() + 543;
        return fmtNum(`${day} ${month} ${year}`);
    }

    function formatCollectionPeriod(period) {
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

        if (y1 === y2 && m1 === m2 && day1 === day2) {
            return fmtNum(`วันที่ ${day1} ${THAI_MONTHS[m1]} ${y1}`);
        }
        if (y1 === y2 && m1 === m2) {
            return fmtNum(`ระหว่างวันที่ ${day1} – ${day2} ${THAI_MONTHS[m1]} ${y1}`);
        }
        if (y1 === y2) {
            return fmtNum(`ระหว่างวันที่ ${day1} ${THAI_MONTHS[m1]} – ${day2} ${THAI_MONTHS[m2]} ${y1}`);
        }
        return fmtNum(`ระหว่างวันที่ ${day1} ${THAI_MONTHS[m1]} ${y1} – ${day2} ${THAI_MONTHS[m2]} ${y2}`);
    }

    function getActiveRubric() {
        return RUBRICS[state.prefs.rubric] || RUBRICS.boonchom;
    }

    function interpretScore(score) {
        const val = Number(score);
        if (!Number.isFinite(val) || val <= 0) {
            return { label: '-', cls: '', desc: '-' };
        }
        const rounded = Math.round(val * 100) / 100;
        const rubric = getActiveRubric();
        for (const lvl of rubric.levels) {
            if (rounded >= lvl.min) {
                return lvl;
            }
        }
        return rubric.levels[rubric.levels.length - 1];
    }

    function interpretCronbach(alpha) {
        if (alpha === null || alpha === undefined || !Number.isFinite(Number(alpha))) return null;
        const a = Number(alpha);
        if (a >= 0.90) return { label: 'ดีเยี่ยม (Excellent)', acceptable: true };
        if (a >= 0.80) return { label: 'ดี (Good)', acceptable: true };
        if (a >= 0.70) return { label: 'ยอมรับได้ (Acceptable)', acceptable: true };
        if (a >= 0.60) return { label: 'พอใช้ (Questionable)', acceptable: false };
        return { label: 'ต่ำกว่าเกณฑ์มาตรฐาน 0.70', acceptable: false };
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

    function escapeCssString(str) {
        return String(str || '')
            .replace(/\\/g, '\\\\')
            .replace(/"/g, '\\"')
            .replace(/[\u0000-\u001F\u007F]/g, ' ');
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
                section_title: 'ข้อมูลทั่วไปของผู้ตอบแบบประเมิน',
                section_type: 'demographic',
                question_text: title,
                question_type: 'radio',
                total_answered: total,
                options_count: rows.length,
                items: rows.map(r => {
                    const c = Number(r.count || 0);
                    return {
                        label: r[key] || 'ไม่ระบุ',
                        count: c,
                        percent: total > 0 ? Math.round((c / total) * 1000) / 10 : 0,
                        is_defined: true
                    };
                })
            });
        };
        pushFallback('fb_gender', 'เพศ', data.gender, 'gender');
        pushFallback('fb_age', 'อายุ', data.age_range, 'age_range');
        pushFallback('fb_role', 'บทบาท', data.role, 'role');
        return list;
    }

    // ---------------------------------------------------------
    // Theme & Dynamic @page Rules
    // ---------------------------------------------------------
    function applyThemeClass() {
        document.body.classList.remove('theme-navy', 'theme-mono', 'theme-indigo');
        const theme = ['navy', 'mono', 'indigo'].includes(state.prefs.theme) ? state.prefs.theme : 'navy';
        document.body.classList.add(`theme-${theme}`);

        document.querySelectorAll('.studio-theme-pill').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.theme === theme);
        });
        const sel = document.getElementById('prefTheme');
        if (sel && sel.value !== theme) sel.value = theme;
    }

    function updateDynamicPrintRules(reportTitle, fileName) {
        let styleEl = document.getElementById('dynamicPagePrintRules');
        if (!styleEl) {
            styleEl = document.createElement('style');
            styleEl.id = 'dynamicPagePrintRules';
            document.head.appendChild(styleEl);
        }

        const shortTitle = escapeCssString(truncateText(fmtNum(reportTitle), 56));
        const footerLeft = escapeCssString(
            state.prefs.orgName
                ? truncateText(fmtNum(state.prefs.orgName), 48)
                : 'รายงานผลการประเมินความพึงพอใจเชิงวิชาการ'
        );

        const firstPageSuppression = state.prefs.showCover
            ? `
                @page :first {
                    @top-right { content: none; }
                    @bottom-left { content: none; }
                    @bottom-right { content: none; }
                }
            `
            : '';

        styleEl.textContent = `
            @page {
                size: A4 portrait;
                margin: 20mm 18mm 20mm 22mm;
                @top-right {
                    content: "${shortTitle}";
                    font-family: 'Sarabun', 'TH Sarabun New', sans-serif;
                    font-size: 8.5pt;
                    color: #64748B;
                }
                @bottom-left {
                    content: "${footerLeft}";
                    font-family: 'Sarabun', 'TH Sarabun New', sans-serif;
                    font-size: 8.5pt;
                    color: #64748B;
                }
                @bottom-right {
                    content: "หน้า " counter(page) " / " counter(pages);
                    font-family: 'Sarabun', 'TH Sarabun New', sans-serif;
                    font-size: 9pt;
                    color: #334155;
                }
            }
            ${firstPageSuppression}
        `;

        document.title = fileName;

        const topDocName = document.getElementById('studioDocName');
        if (topDocName) topDocName.textContent = reportTitle || 'รายงานผลการประเมินความพึงพอใจ';
    }

    // ---------------------------------------------------------
    // Vector SVG Chart Generators (100% Crisp Vector in PDF)
    // ---------------------------------------------------------
    function getThemePalette() {
        if (state.prefs.theme === 'mono') {
            return {
                primary: '#111827',
                bar: '#374151',
                barHigh: '#111827',
                barLow: '#6B7280',
                track: '#E5E7EB',
                grid: '#D1D5DB',
                axis: '#374151',
                text: '#000000',
                muted: '#4B5563',
                meanLine: '#000000',
                dist: ['#111827', '#374151', '#6B7280', '#9CA3AF', '#D1D5DB']
            };
        }
        if (state.prefs.theme === 'indigo') {
            return {
                primary: '#312E81',
                bar: '#4338CA',
                barHigh: '#0D9488',
                barLow: '#D97706',
                track: '#E2E8F0',
                grid: '#E2E8F0',
                axis: '#475569',
                text: '#0F172A',
                muted: '#64748B',
                meanLine: '#DC2626',
                dist: ['#059669', '#4F46E5', '#D97706', '#EA580C', '#DC2626']
            };
        }
        return {
            primary: '#1E3A5F',
            bar: '#2B5486',
            barHigh: '#0F766E',
            barLow: '#B45309',
            track: '#E2E8F0',
            grid: '#E2E8F0',
            axis: '#475569',
            text: '#111827',
            muted: '#64748B',
            meanLine: '#B91C1C',
            dist: ['#0F766E', '#2563EB', '#D97706', '#EA580C', '#B91C1C']
        };
    }

    function renderSatisfactionBarSvg({ rows: rated, offset }, overallMean, minMean, maxMean) {
        const palette = getThemePalette();

        const svgWidth = 680;
        const labelXEnd = 278;
        const plotLeft = 286;
        const plotWidth = 286; // 0..5 scale => 57.2px per point
        const plotRight = plotLeft + plotWidth;
        const topPad = 42;
        const bottomPad = 26;
        const rowH = 25;
        const barH = Math.max(10, rowH - 8);
        const plotHeight = rated.length * rowH;
        const svgHeight = topPad + plotHeight + bottomPad;

        const scaleX = val => plotLeft + (Math.max(0, Math.min(5, Number(val || 0))) / 5) * plotWidth;
        const meanX = scaleX(overallMean);

        let gridLines = '';
        for (let tick = 0; tick <= 5; tick++) {
            const x = scaleX(tick);
            gridLines += `
                <line x1="${x.toFixed(1)}" y1="${topPad - 4}" x2="${x.toFixed(1)}" y2="${topPad + plotHeight}" stroke="${tick === 0 ? palette.axis : palette.grid}" stroke-width="${tick === 0 ? '1' : '0.75'}" ${tick > 0 ? 'stroke-dasharray="2,2"' : ''} />
                <text x="${x.toFixed(1)}" y="${topPad + plotHeight + 14}" text-anchor="middle" font-size="9.5" fill="${palette.muted}">${escHtml(fmtNum(`${tick}.0`))}</text>
            `;
        }

        let rowsSvg = '';
        rated.forEach((q, idx) => {
            const yCenter = topPad + idx * rowH + rowH / 2;
            const yBar = yCenter - barH / 2;
            const meanVal = Number(q.avg_rating || 0);
            const sdVal = Number(q.std_dev || 0);
            const barW = Math.max(2, (meanVal / 5) * plotWidth);

            let barColor = palette.bar;
            if (maxMean > minMean && Math.abs(meanVal - maxMean) < 0.001) {
                barColor = palette.barHigh;
            } else if (maxMean > minMean && Math.abs(meanVal - minMean) < 0.001) {
                barColor = palette.barLow;
            }

            const rawLabel = `${fmtNum(offset + idx + 1)}. ${q.question_text}`;
            const displayLabel = truncateText(rawLabel, 43);

            rowsSvg += `
                <g>
                    ${idx % 2 === 1 ? `<rect x="0" y="${(topPad + idx * rowH).toFixed(1)}" width="${svgWidth}" height="${rowH}" fill="#F8FAFC" />` : ''}
                    <text x="${labelXEnd}" y="${(yCenter + 3.5).toFixed(1)}" text-anchor="end" font-size="11" fill="${palette.text}">${escHtml(displayLabel)}</text>
                    <rect x="${plotLeft}" y="${yBar.toFixed(1)}" width="${plotWidth}" height="${barH}" rx="2" fill="${palette.track}" opacity="0.55" />
                    <rect x="${plotLeft}" y="${yBar.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH}" rx="2" fill="${barColor}" />
                    <text x="${plotRight + 8}" y="${(yCenter + 3.4).toFixed(1)}" text-anchor="start" font-size="9.3" font-weight="600" fill="${palette.text}">${escHtml(fmtDec(meanVal, 2))} <tspan font-weight="400" fill="${palette.muted}">(${escHtml(fmtDec(sdVal, 2))})</tspan></text>
                </g>
            `;
        });

        const legendY = 14;
        const meanAnchor = overallMean >= 3.8 ? 'end' : 'start';
        const meanLabelX = overallMean >= 3.8 ? meanX - 5 : meanX + 5;

        return `
            <svg viewBox="0 0 ${svgWidth} ${svgHeight}" xmlns="http://www.w3.org/2000/svg" style="font-family: 'Sarabun', 'TH Sarabun New', sans-serif;" role="img" aria-label="แผนภูมิแท่งเปรียบเทียบค่าเฉลี่ยความพึงพอใจรายข้อ">
                <!-- Legend -->
                <g font-size="9" fill="${palette.muted}">
                    <rect x="6" y="${legendY - 7}" width="10" height="8" rx="1.5" fill="${palette.barHigh}" />
                    <text x="20" y="${legendY}">ค่าเฉลี่ยสูงสุด</text>
                    <rect x="88" y="${legendY - 7}" width="10" height="8" rx="1.5" fill="${palette.bar}" />
                    <text x="102" y="${legendY}">ค่าเฉลี่ยรายข้อ</text>
                    <rect x="172" y="${legendY - 7}" width="10" height="8" rx="1.5" fill="${palette.barLow}" />
                    <text x="186" y="${legendY}">ค่าเฉลี่ยต่ำสุด</text>
                    <line x1="258" y1="${legendY - 3}" x2="274" y2="${legendY - 3}" stroke="${palette.meanLine}" stroke-width="1.3" stroke-dasharray="3,2" />
                    <text x="278" y="${legendY}">ค่าเฉลี่ยรวม (x̄ = ${escHtml(fmtDec(overallMean, 2))})</text>
                    <text x="${plotRight + 8}" y="${topPad - 10}" font-size="8.8" font-weight="700" fill="${palette.axis}">x̄ (S.D.)</text>
                </g>
                ${rowsSvg}
                ${gridLines}
                <!-- Overall Mean Reference Line -->
                <line x1="${meanX.toFixed(1)}" y1="${topPad - 6}" x2="${meanX.toFixed(1)}" y2="${topPad + plotHeight}" stroke="${palette.meanLine}" stroke-width="1.35" stroke-dasharray="4,2.5" />
                <text x="${meanLabelX.toFixed(1)}" y="${topPad - 9}" text-anchor="${meanAnchor}" font-size="8.6" font-weight="700" fill="${palette.meanLine}">x̄ รวม ${escHtml(fmtDec(overallMean, 2))}</text>
            </svg>
        `;
    }

    function renderDistributionSvg(distribution, academicSummary) {
        const levels = [
            { score: '5', label: 'ระดับ 5 (มากที่สุด)' },
            { score: '4', label: 'ระดับ 4 (มาก)' },
            { score: '3', label: 'ระดับ 3 (ปานกลาง)' },
            { score: '2', label: 'ระดับ 2 (น้อย)' },
            { score: '1', label: 'ระดับ 1 (น้อยที่สุด)' }
        ];
        const counts = levels.map(l => Number((distribution && distribution[l.score]) || 0));
        const total = counts.reduce((a, b) => a + b, 0);
        if (total === 0) return '';

        const palette = getThemePalette();
        const svgWidth = 680;
        const svgHeight = 196;
        const stackedLeft = 10;
        const stackedWidth = 660;
        const stackedY = 18;
        const stackedH = 20;

        // Stacked 100% ribbon
        let stackedSegments = '';
        let curX = stackedLeft;
        counts.forEach((c, idx) => {
            if (c <= 0) return;
            const segW = (c / total) * stackedWidth;
            const pct = (c / total) * 100;
            stackedSegments += `<rect x="${curX.toFixed(1)}" y="${stackedY}" width="${segW.toFixed(1)}" height="${stackedH}" fill="${palette.dist[idx]}" />`;
            if (segW >= 42) {
                stackedSegments += `<text x="${(curX + segW / 2).toFixed(1)}" y="${stackedY + 13.5}" text-anchor="middle" font-size="9.2" font-weight="700" fill="#FFFFFF">${escHtml(fmtDec(pct, 1))}%</text>`;
            }
            curX += segW;
        });

        // Individual horizontal bars
        const listTop = 58;
        const rowH = 25;
        const barLeft = 148;
        const barMaxW = 376;
        let rowsSvg = '';
        levels.forEach((lvl, idx) => {
            const c = counts[idx];
            const pct = (c / total) * 100;
            const y = listTop + idx * rowH;
            const w = c > 0 ? Math.max(2, (pct / 100) * barMaxW) : 0;
            rowsSvg += `
                <g>
                    <rect x="10" y="${y + 4}" width="10" height="10" rx="2" fill="${palette.dist[idx]}" />
                    <text x="26" y="${y + 12.5}" font-size="10" fill="${palette.text}">${escHtml(fmtNum(lvl.label))}</text>
                    <rect x="${barLeft}" y="${y + 3}" width="${barMaxW}" height="12" rx="2" fill="${palette.track}" opacity="0.6" />
                    ${w > 0 ? `<rect x="${barLeft}" y="${y + 3}" width="${w.toFixed(1)}" height="12" rx="2" fill="${palette.dist[idx]}" />` : ''}
                    <text x="${barLeft + barMaxW + 10}" y="${y + 12.5}" font-size="9.8" font-weight="600" fill="${palette.text}">${escHtml(fmtInt(c))} ครั้ง <tspan font-weight="400" fill="${palette.muted}">(${escHtml(fmtDec(pct, 2))}%)</tspan></text>
                </g>
            `;
        });

        const top2Pct = academicSummary ? Number(academicSummary.top2_percent || 0) : (((counts[0] + counts[1]) / total) * 100);

        return `
            <svg viewBox="0 0 ${svgWidth} ${svgHeight}" xmlns="http://www.w3.org/2000/svg" style="font-family: 'Sarabun', 'TH Sarabun New', sans-serif;" role="img" aria-label="แผนภูมิการกระจายความถี่ของระดับคะแนนความพึงพอใจ">
                <text x="10" y="12" font-size="9.2" font-weight="700" fill="${palette.axis}">สัดส่วนการกระจายคะแนนทั้งสิ้น ${escHtml(fmtInt(total))} รายการคำตอบ (ระดับมาก–มากที่สุด คิดเป็นร้อยละ ${escHtml(fmtDec(top2Pct, 2))})</text>
                <rect x="${stackedLeft}" y="${stackedY}" width="${stackedWidth}" height="${stackedH}" rx="3" fill="${palette.track}" />
                <clipPath id="distRibbonClip"><rect x="${stackedLeft}" y="${stackedY}" width="${stackedWidth}" height="${stackedH}" rx="3" /></clipPath>
                <g clip-path="url(#distRibbonClip)">${stackedSegments}</g>
                ${rowsSvg}
            </svg>
        `;
    }

    function renderDemographicMiniSvg(demoQuestion) {
        const activeItems = (demoQuestion.items || [])
            .filter(i => Number(i.count || 0) > 0)
            .sort((a, b) => Number(b.count) - Number(a.count));

        if (activeItems.length === 0) return '';

        const total = Number(demoQuestion.total_answered || 0) || activeItems.reduce((s, i) => s + Number(i.count || 0), 0);
        const maxDisplay = 6;
        let displayItems = activeItems;
        if (activeItems.length > maxDisplay) {
            const top = activeItems.slice(0, maxDisplay - 1);
            const rest = activeItems.slice(maxDisplay - 1);
            const restCount = rest.reduce((s, i) => s + Number(i.count || 0), 0);
            displayItems = [
                ...top,
                { label: `กลุ่มอื่น ๆ (รวม ${fmtInt(rest.length)} กลุ่ม)`, count: restCount }
            ];
        }

        const maxCount = Math.max(...displayItems.map(i => Number(i.count || 0)), 1);
        const palette = getThemePalette();
        const svgWidth = 310;
        const rowH = 22;
        const svgHeight = displayItems.length * rowH + 6;
        const labelMaxX = 128;
        const barLeft = 134;
        const barMaxW = 104;

        const rows = displayItems.map((item, idx) => {
            const c = Number(item.count || 0);
            const pct = total > 0 ? (c / total) * 100 : 0;
            const w = Math.max(2, (c / maxCount) * barMaxW);
            const y = idx * rowH + 4;
            const fill = idx === 0 ? palette.primary : palette.bar;
            const opacity = idx === 0 ? '1' : '0.78';
            return `
                <g>
                    <text x="${labelMaxX}" y="${y + 11.5}" text-anchor="end" font-size="9.2" fill="${palette.text}">${escHtml(truncateText(fmtNum(item.label), 22))}</text>
                    <rect x="${barLeft}" y="${y + 3}" width="${barMaxW}" height="10" rx="1.8" fill="${palette.track}" opacity="0.55" />
                    <rect x="${barLeft}" y="${y + 3}" width="${w.toFixed(1)}" height="10" rx="1.8" fill="${fill}" opacity="${opacity}" />
                    <text x="${barLeft + barMaxW + 5}" y="${y + 11.5}" font-size="8.8" font-weight="600" fill="${palette.text}">${escHtml(fmtInt(c))} <tspan font-weight="400" fill="${palette.muted}">(${escHtml(fmtDec(pct, 1))}%)</tspan></text>
                </g>
            `;
        }).join('');

        return `<svg viewBox="0 0 ${svgWidth} ${svgHeight}" xmlns="http://www.w3.org/2000/svg" style="font-family: 'Sarabun', 'TH Sarabun New', sans-serif;">${rows}</svg>`;
    }

    // ---------------------------------------------------------
    // Academic Report HTML Builder
    // ---------------------------------------------------------
    function buildReportHtml(data) {
        const survey = data.survey || {};
        const prefs = state.prefs;
        const overrides = state.overrides;
        const details = documentDetails(survey, overrides);
        const { title: reportTitle, description: reportDesc, author } = details;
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
        const overallLevel = interpretScore(overallMean);
        const meanPercent = Number(academic.mean_percent ?? ((overallMean / 5) * 100));
        const top2Percent = Number(academic.top2_percent ?? 0);
        const collectionPeriodText = formatCollectionPeriod(data.collection_period);
        const reportDateText = formatThaiDate(parseSqlDate(details.reportDate));
        const exportDateText = formatThaiDate(parseSqlDate(details.exportDate));
        const documentCode = String(overrides.docCode ?? '').trim();

        // Rank rated questions (higher mean first; lower S.D. breaks ties — academic convention)
        const rankedQuestions = [...ratedQuestions].sort((a, b) => {
            const diffMean = Number(b.avg_rating || 0) - Number(a.avg_rating || 0);
            if (Math.abs(diffMean) > 0.0001) return diffMean;
            return Number(a.std_dev || 0) - Number(b.std_dev || 0);
        });
        const rankMap = new Map();
        let currentRank = 1;
        rankedQuestions.forEach((q, idx) => {
            if (idx > 0) {
                const prev = rankedQuestions[idx - 1];
                const sameMean = Math.abs(Number(q.avg_rating || 0) - Number(prev.avg_rating || 0)) < 0.001;
                const sameSd = Math.abs(Number(q.std_dev || 0) - Number(prev.std_dev || 0)) < 0.001;
                if (!sameMean || !sameSd) {
                    currentRank = idx + 1;
                }
            }
            rankMap.set(q.id, currentRank);
        });

        const highestItem = rankedQuestions[0] || null;
        const lowestItem = rankedQuestions.length > 0 ? rankedQuestions[rankedQuestions.length - 1] : null;
        const top3Items = rankedQuestions.slice(0, Math.min(3, rankedQuestions.length));
        const bottom3Items = rankedQuestions.length > 3
            ? [...rankedQuestions].reverse().slice(0, Math.min(3, rankedQuestions.length))
            : [];

        // Dynamic sequential numbering for sections, tables, and figures
        let sectionNum = 0;
        let tableNum = 0;
        let figureNum = 0;
        const nextSection = () => ++sectionNum;
        const nextTable = () => ++tableNum;
        const nextFigure = () => ++figureNum;

        updateDynamicPrintRules(reportTitle, details.fileName);

        let html = '';

        // =====================================================
        // COVER PAGE OR INLINE ACADEMIC HEADER
        // =====================================================
        if (prefs.showCover) {
            const metaRows = [];
            if (survey.category) {
                metaRows.push(['หมวดหมู่ / ประเภท', escHtml(survey.category)]);
            }
            if (documentCode) {
                metaRows.push(['รหัสโครงการ / เอกสาร', escHtml(fmtNum(documentCode))]);
            }
            metaRows.push(['กลุ่มตัวอย่างที่ตอบแบบประเมิน', `จำนวนทั้งสิ้น <strong>${escHtml(fmtInt(totalResponses))}</strong> คน`]);
            metaRows.push(['ระยะเวลาเก็บรวบรวมข้อมูล', escHtml(collectionPeriodText)]);
            if (ratedQuestions.length > 0) {
                metaRows.push([
                    'สรุปผลความพึงพอใจภาพรวม',
                    `ค่าเฉลี่ย (x̄) = <strong>${escHtml(fmtDec(overallMean, 2))}</strong>, S.D. = ${escHtml(fmtDec(overallSd, 2))} (ระดับ<strong>${escHtml(overallLevel.label)}</strong> / ร้อยละ ${escHtml(fmtDec(meanPercent, 2))})`
                ]);
            }
            metaRows.push(['วันที่จัดทำรายงาน', escHtml(reportDateText)]);
            if (author) metaRows.push(['ผู้จัดทำรายงาน', escHtml(fmtNum(author))]);

            html += `
                <section class="acad-cover" aria-label="หน้าปกรายงาน">
                    <div class="acad-cover-top">
                        ${prefs.logoDataUrl ? `<img class="acad-cover-logo" src="${escHtml(prefs.logoDataUrl)}" alt="ตราสัญลักษณ์หน่วยงาน">` : '<div class="acad-cover-emblem-rule"></div>'}
                        <div class="acad-cover-doc-type">รายงานผลการประเมินความพึงพอใจ</div>
                        <div class="acad-cover-doc-type-en">Academic Satisfaction Evaluation Report</div>
                    </div>

                    <div class="acad-cover-center">
                        <h1 class="acad-cover-title">${escHtml(fmtNum(reportTitle))}</h1>
                        ${reportDesc ? `<p class="acad-cover-subtitle">${escHtml(fmtNum(reportDesc))}</p>` : ''}

                        <div class="acad-cover-meta-card">
                            <table class="acad-cover-meta-table">
                                <tbody>
                                    ${metaRows.map(([lbl, val]) => `
                                        <tr>
                                            <td class="meta-label">${escHtml(lbl)}</td>
                                            <td class="meta-val">: ${val}</td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <div class="acad-cover-bottom">
                        ${prefs.orgName ? `<div class="acad-cover-org">${escHtml(fmtNum(prefs.orgName))}</div>` : ''}
                        ${prefs.deptName ? `<div class="acad-cover-dept">${escHtml(fmtNum(prefs.deptName))}</div>` : ''}
                        ${prefs.fiscalYear ? `<div class="acad-cover-year">ประจำปี พ.ศ. ${escHtml(fmtNum(prefs.fiscalYear))}</div>` : ''}
                    </div>
                </section>
                <div class="cover-page-divider no-print">สิ้นสุดหน้าปก • เริ่มเนื้อหารายงานหน้าถัดไป</div>
            `;
        } else {
            html += `
                <header class="acad-inline-header">
                    ${prefs.logoDataUrl ? `<img class="acad-inline-header-logo" src="${escHtml(prefs.logoDataUrl)}" alt="โลโก้หน่วยงาน">` : ''}
                    <div class="acad-inline-header-body">
                        <div class="acad-inline-header-kicker">รายงานผลการประเมินความพึงพอใจเชิงวิชาการ${prefs.orgName ? ` • ${escHtml(fmtNum(prefs.orgName))}` : ''}</div>
                        <h1 class="acad-inline-header-title">${escHtml(fmtNum(reportTitle))}</h1>
                        ${reportDesc ? `<p class="acad-inline-description">${escHtml(fmtNum(reportDesc))}</p>` : ''}
                        <div class="acad-inline-header-meta">
                            <span>กลุ่มตัวอย่าง (N) = ${escHtml(fmtInt(totalResponses))} คน</span>
                            <span>ระยะเวลาเก็บข้อมูล: ${escHtml(collectionPeriodText)}</span>
                            <span>วันที่จัดทำรายงาน: ${escHtml(reportDateText)}</span>
                            ${author ? `<span>ผู้จัดทำรายงาน ${escHtml(fmtNum(author))}</span>` : ''}
                            ${documentCode ? `<span>รหัสเอกสาร ${escHtml(fmtNum(documentCode))}</span>` : ''}
                        </div>
                    </div>
                </header>
            `;
        }

        // =====================================================
        // SECTION: EXECUTIVE SUMMARY
        // =====================================================
        if (prefs.showExecutiveSummary) {
            const secIdx = nextSection();
            const customObjective = (overrides.objective || '').trim();
            const defaultObjective = `เพื่อศึกษาและประเมินระดับความพึงพอใจของผู้เข้าร่วม/ผู้รับบริการที่มีต่อ “${reportTitle}” ตลอดจนรวบรวมข้อมูลสารสนเทศและข้อเสนอแนะเชิงประจักษ์สำหรับนำไปใช้ในการวางแผนพัฒนาและยกระดับคุณภาพการดำเนินงานให้มีประสิทธิภาพยิ่งขึ้น`;

            // Dominant demographic highlight for summary prose
            const demoHighlights = (prefs.showDemographics ? demoList.slice(0, 3) : []).map(dq => {
                const sorted = [...(dq.items || [])].filter(i => i.count > 0).sort((a, b) => b.count - a.count);
                if (sorted.length === 0) return null;
                const top = sorted[0];
                const tot = Number(dq.total_answered || 0) || sorted.reduce((s, i) => s + Number(i.count || 0), 0);
                const pct = tot > 0 ? (top.count / tot) * 100 : 0;
                return `${dq.question_text}ส่วนใหญ่คือ ${top.label} (ร้อยละ ${fmtDec(pct, 2)})`;
            }).filter(Boolean);

            const alphaInfo = interpretCronbach(academic.cronbach_alpha);

            html += `
                <section class="acad-section">
                    <h2 class="acad-section-heading">
                        <span class="acad-section-num">ส่วนที่ ${escHtml(fmtNum(secIdx))}</span>
                        <span>บทสรุปสำหรับผู้บริหารและภาพรวมผลการประเมิน</span>
                    </h2>

                    <div class="acad-callout">
                        <div class="acad-callout-title">วัตถุประสงค์ของการประเมิน</div>
                        <p class="acad-paragraph no-indent acad-authored-text" style="margin-bottom:0;">${escHtml(fmtNum(customObjective || defaultObjective))}</p>
                    </div>

                    <div class="acad-kpi-grid">
                        <div class="acad-kpi-box">
                            <div class="acad-kpi-label">กลุ่มตัวอย่าง (N)</div>
                            <div class="acad-kpi-value">${escHtml(fmtInt(totalResponses))} คน</div>
                            <div class="acad-kpi-sub">ตอบแบบประเมินครบถ้วน</div>
                        </div>
                        <div class="acad-kpi-box">
                            <div class="acad-kpi-label">ค่าเฉลี่ยรวม (x̄ ± S.D.)</div>
                            <div class="acad-kpi-value">${ratedQuestions.length > 0 ? `${escHtml(fmtDec(overallMean, 2))} ± ${escHtml(fmtDec(overallSd, 2))}` : '-'}</div>
                            <div class="acad-kpi-sub">${ratedQuestions.length > 0 ? `คะแนนเต็ม ${escHtml(fmtNum('5.00'))}` : 'ไม่มีข้อคำถามระดับคะแนน'}</div>
                        </div>
                        <div class="acad-kpi-box">
                            <div class="acad-kpi-label">ระดับความพึงพอใจรวม</div>
                            <div class="acad-kpi-value">${ratedQuestions.length > 0 ? escHtml(overallLevel.label) : '-'}</div>
                            <div class="acad-kpi-sub">${ratedQuestions.length > 0 ? `ร้อยละ ${escHtml(fmtDec(meanPercent, 2))} (ระดับ ${escHtml(fmtNum('4–5'))}: ${escHtml(fmtDec(top2Percent, 1))}%)` : '-'}</div>
                        </div>
                        <div class="acad-kpi-box">
                            <div class="acad-kpi-label">${alphaInfo ? "ค่าความเชื่อมั่น (Cronbach's α)" : 'ช่วงค่าเฉลี่ยรายข้อ'}</div>
                            <div class="acad-kpi-value">${alphaInfo ? escHtml(fmtDec(academic.cronbach_alpha, 3)) : (highestItem && lowestItem ? `${escHtml(fmtDec(lowestItem.avg_rating, 2))}–${escHtml(fmtDec(highestItem.avg_rating, 2))}` : '-')}</div>
                            <div class="acad-kpi-sub">${alphaInfo ? escHtml(alphaInfo.label) : `${escHtml(fmtInt(ratedQuestions.length))} ข้อคำถามประเมิน`}</div>
                        </div>
                    </div>

                    <p class="acad-paragraph">
                        การประเมินความพึงพอใจเรื่อง <strong>“${escHtml(fmtNum(reportTitle))}”</strong> ได้ดำเนินการเก็บรวบรวมข้อมูลจากกลุ่มผู้ตอบแบบประเมินทั้งสิ้นจำนวน <strong>${escHtml(fmtInt(totalResponses))} คน</strong> ${escHtml(collectionPeriodText)}${demoHighlights.length > 0 ? ` โดยลักษณะข้อมูลพื้นฐานของกลุ่มตัวอย่างพบว่า ${escHtml(fmtNum(demoHighlights.join(' • ')))}` : ''}
                    </p>
                    ${ratedQuestions.length > 0 ? `
                        <p class="acad-paragraph">
                            ผลการวิเคราะห์ข้อมูลทางสถิติแสดงให้เห็นว่า ผู้ตอบแบบประเมินมีความพึงพอใจในภาพรวมอยู่ในระดับ <strong>“${escHtml(overallLevel.label)}”</strong> โดยมีค่าเฉลี่ย (x̄) เท่ากับ <strong>${escHtml(fmtDec(overallMean, 2))}</strong> ส่วนเบี่ยงเบนมาตรฐาน (S.D.) เท่ากับ <strong>${escHtml(fmtDec(overallSd, 2))}</strong> คิดเป็นร้อยละ <strong>${escHtml(fmtDec(meanPercent, 2))}</strong> ของคะแนนเต็ม และมีสัดส่วนการให้คะแนนในระดับมากถึงมากที่สุด (${escHtml(fmtNum('4–5'))} คะแนน) สูงถึงร้อยละ <strong>${escHtml(fmtDec(top2Percent, 2))}</strong>${highestItem ? ` ทั้งนี้ ประเด็นที่มีค่าเฉลี่ยความพึงพอใจสูงสุด ได้แก่ <em>“${escHtml(fmtNum(highestItem.question_text))}”</em> (x̄ = ${escHtml(fmtDec(highestItem.avg_rating, 2))}, S.D. = ${escHtml(fmtDec(highestItem.std_dev, 2))})` : ''}${lowestItem && highestItem && lowestItem.id !== highestItem.id ? ` ขณะที่ประเด็นที่มีค่าเฉลี่ยต่ำสุดเมื่อเทียบกับข้ออื่น ได้แก่ <em>“${escHtml(fmtNum(lowestItem.question_text))}”</em> (x̄ = ${escHtml(fmtDec(lowestItem.avg_rating, 2))}, S.D. = ${escHtml(fmtDec(lowestItem.std_dev, 2))})` : ''}
                        </p>
                    ` : ''}
                </section>
            `;
        }

        // =====================================================
        // SECTION: METHODOLOGY & INTERPRETATION CRITERIA
        // =====================================================
        if (prefs.showMethodology) {
            const secIdx = nextSection();
            const rubric = getActiveRubric();
            const alphaInfo = interpretCronbach(academic.cronbach_alpha);
            const instrumentBullets = sectionsOverview.length > 0
                ? sectionsOverview.map((sec, idx) => {
                    let detail = '';
                    if (sec.rating_count > 0 && sec.choice_count === 0 && sec.text_count === 0) {
                        detail = `แบบมาตราส่วนประมาณค่า ${fmtNum(5)} ระดับ (5-Point Likert Scale) จำนวน ${fmtInt(sec.rating_count)} ข้อ`;
                    } else if (sec.choice_count > 0 && sec.rating_count === 0) {
                        detail = `แบบเลือกตอบ (Multiple Choice / Dropdown) จำนวน ${fmtInt(sec.choice_count)} ข้อ`;
                    } else if (sec.text_count > 0 && sec.rating_count === 0 && sec.choice_count === 0) {
                        detail = `คำถามปลายเปิด (Open-ended Questions) จำนวน ${fmtInt(sec.text_count)} ข้อ`;
                    } else {
                        detail = `จำนวน ${fmtInt(sec.question_count)} ข้อคำถาม`;
                    }
                    return `<li><strong>${escHtml(fmtNum(sec.title || `ตอนที่ ${idx + 1}`))}</strong> — ${escHtml(detail)}</li>`;
                }).join('')
                : `<li>แบบสอบถามออนไลน์แบบมีโครงสร้าง ประกอบด้วยข้อคำถามประเมินความพึงพอใจแบบมาตราส่วนประมาณค่า 5 ระดับ จำนวน ${escHtml(fmtInt(ratedQuestions.length))} ข้อ</li>`;

            const criteriaTableNo = nextTable();

            html += `
                <section class="acad-section">
                    <h2 class="acad-section-heading">
                        <span class="acad-section-num">ส่วนที่ ${escHtml(fmtNum(secIdx))}</span>
                        <span>ระเบียบวิธีประเมิน เครื่องมือ และเกณฑ์การวิเคราะห์ข้อมูล</span>
                    </h2>

                    <h3 class="acad-subheading">${escHtml(fmtNum(`${secIdx}.1`))} เครื่องมือที่ใช้ในการเก็บรวบรวมข้อมูลและคุณภาพเครื่องมือ</h3>
                    <p class="acad-paragraph">
                        เครื่องมือที่ใช้ในการประเมินครั้งนี้เป็นแบบสอบถามออนไลน์ (Online Questionnaire) ซึ่งแบ่งโครงสร้างออกเป็น ${escHtml(fmtInt(sectionsOverview.length || 1))} ส่วน ดังรายละเอียดต่อไปนี้
                    </p>
                    <ul class="acad-list">${instrumentBullets}</ul>

                    ${alphaInfo ? `
                        <div class="acad-reliability-box">
                            <div class="acad-rel-item">
                                <div class="rel-label">ค่าสัมประสิทธิ์แอลฟาของครอนบาค (Cronbach's α)</div>
                                <div class="rel-value">α = ${escHtml(fmtDec(academic.cronbach_alpha, 3))}</div>
                            </div>
                            <div class="acad-rel-item">
                                <div class="rel-label">จำนวนข้อคำถามและชุดข้อมูลสมบูรณ์</div>
                                <div class="rel-value">k = ${escHtml(fmtInt(academic.cronbach_k))} ข้อ (n = ${escHtml(fmtInt(academic.cronbach_n))} ชุด)</div>
                            </div>
                            <div class="acad-rel-item">
                                <div class="rel-label">การแปลผลความเชื่อมั่น (Reliability)</div>
                                <div class="rel-value">${escHtml(alphaInfo.label)}</div>
                            </div>
                        </div>
                    ` : ''}

                    <h3 class="acad-subheading">${escHtml(fmtNum(`${secIdx}.2`))} สถิติที่ใช้ในการวิเคราะห์ข้อมูลและเกณฑ์การแปลความหมาย</h3>
                    <p class="acad-paragraph">
                        การวิเคราะห์ข้อมูลเชิงปริมาณใช้สถิติเชิงพรรณนา (Descriptive Statistics) ประกอบด้วย ค่าความถี่ (Frequency: <em>f</em>) และค่าร้อยละ (Percentage: %) สำหรับข้อมูลทั่วไปของผู้ตอบแบบประเมิน และใช้ค่าเฉลี่ยเลขคณิต (Arithmetic Mean: x̄) ร่วมกับส่วนเบี่ยงเบนมาตรฐานของกลุ่มตัวอย่าง (Sample Standard Deviation: S.D.) สำหรับการวิเคราะห์ระดับความพึงพอใจ โดยกำหนดค่าน้ำหนักคะแนนแบบมาตราส่วนประมาณค่า ${escHtml(fmtNum(5))} ระดับ (${escHtml(fmtNum('5 = มากที่สุด, 4 = มาก, 3 = ปานกลาง, 2 = น้อย, 1 = น้อยที่สุด'))}) และแปลความหมายของค่าเฉลี่ยตามเกณฑ์ดังแสดงในตารางที่ ${escHtml(fmtNum(criteriaTableNo))}
                    </p>

                    <div class="acad-table-block" style="break-inside: avoid; page-break-inside: avoid;">
                        <div class="acad-table-caption">
                            <span class="acad-table-caption-num">ตารางที่ ${escHtml(fmtNum(criteriaTableNo))}</span>
                            <span class="acad-table-caption-title">เกณฑ์การแปลความหมายค่าเฉลี่ยระดับความพึงพอใจ</span>
                        </div>
                        <table class="acad-table compact-table">
                            <thead>
                                <tr>
                                    <th class="col-center" style="width: 28%;">ช่วงคะแนนเฉลี่ย (x̄)</th>
                                    <th class="col-center" style="width: 24%;">ระดับความพึงพอใจ</th>
                                    <th>ความหมายในการแปลผล</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${rubric.levels.map(lvl => `
                                    <tr>
                                        <td class="col-center" style="font-weight: 600;">${escHtml(fmtNum(lvl.range))}</td>
                                        <td class="col-center"><span class="acad-level-tag ${lvl.cls}">${escHtml(lvl.label)}</span></td>
                                        <td>${escHtml(lvl.desc)}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                        <div class="acad-table-note">ที่มา: ${escHtml(fmtNum(rubric.citation))}</div>
                    </div>
                </section>
            `;
        }

        // =====================================================
        // SECTION: DEMOGRAPHICS (TABLE + NARRATIVE + MINI CHARTS)
        // =====================================================
        if (prefs.showDemographics && demoList.length > 0) {
            const secIdx = nextSection();
            const demoTableNo = nextTable();
            let hasCheckboxDemo = false;
            let hiddenZeroCountTotal = 0;

            let demoBodiesHtml = '';
            const narrativePieces = [];

            demoList.forEach((dq, qIdx) => {
                if (dq.question_type === 'checkbox') hasCheckboxDemo = true;
                const items = Array.isArray(dq.items) ? dq.items : [];
                const totalAns = Number(dq.total_answered || 0);
                const visibleItems = prefs.showZeroDemographics
                    ? items
                    : items.filter(i => Number(i.count || 0) > 0);
                hiddenZeroCountTotal += Math.max(0, items.length - visibleItems.length);

                // Sort active items descending only when it's not an ordinal age/education scale
                const lowerQ = (dq.question_text || '').toLowerCase();
                const isOrdinal = lowerQ.includes('อายุ') || lowerQ.includes('การศึกษา') || lowerQ.includes('ระดับชั้น') || lowerQ.includes('ฐาน') || lowerQ.includes('จำนวน');
                const orderedItems = isOrdinal
                    ? visibleItems
                    : [...visibleItems].sort((a, b) => Number(b.count || 0) - Number(a.count || 0));

                const sumCounts = orderedItems.reduce((s, i) => s + Number(i.count || 0), 0);
                const denom = totalAns > 0 ? totalAns : sumCounts;

                let groupRows = `
                    <tr class="row-group-header">
                        <td colspan="3">${escHtml(fmtNum(`${qIdx + 1}. ${dq.question_text}`))}${dq.question_type === 'checkbox' ? ' <span style="font-weight:400; font-size:9pt;">(เลือกตอบได้มากกว่า 1 ข้อ)</span>' : ''}</td>
                    </tr>
                `;

                if (orderedItems.length === 0) {
                    groupRows += `
                        <tr class="row-indent">
                            <td style="color:var(--acad-muted);">ไม่มีข้อมูลคำตอบ</td>
                            <td class="col-stat">0</td>
                            <td class="col-stat">${escHtml(fmtDec(0, 2))}</td>
                        </tr>
                    `;
                } else {
                    orderedItems.forEach(item => {
                        const c = Number(item.count || 0);
                        const pct = denom > 0 ? (c / denom) * 100 : 0;
                        groupRows += `
                            <tr class="row-indent">
                                <td>${escHtml(fmtNum(item.label))}</td>
                                <td class="col-stat">${escHtml(fmtInt(c))}</td>
                                <td class="col-stat">${escHtml(fmtDec(pct, 2))}</td>
                            </tr>
                        `;
                    });
                    groupRows += `
                        <tr class="row-subtotal">
                            <td style="padding-left: 7mm;">รวม (${escHtml(dq.question_type === 'checkbox' ? `ผู้ตอบ ${fmtInt(denom)} คน` : 'ทั้งหมด')})</td>
                            <td class="col-stat">${escHtml(fmtInt(dq.question_type === 'checkbox' ? denom : sumCounts))}</td>
                            <td class="col-stat">${escHtml(dq.question_type === 'checkbox' ? '-' : fmtDec(denom > 0 ? 100 : 0, 2))}</td>
                        </tr>
                    `;
                }

                // Keep compact demographic variable blocks together across page breaks
                const keepClass = orderedItems.length <= 10 ? ' class="keep-group"' : '';
                demoBodiesHtml += `<tbody${keepClass}>${groupRows}</tbody>`;

                // Narrative snippet
                const sortedActive = [...items].filter(i => Number(i.count || 0) > 0).sort((a, b) => Number(b.count) - Number(a.count));
                if (sortedActive.length > 0 && denom > 0) {
                    const top1 = sortedActive[0];
                    const p1 = (top1.count / denom) * 100;
                    let sentence = `ด้าน<strong>${escHtml(fmtNum(dq.question_text))}</strong> พบว่าส่วนใหญ่คือ ${escHtml(fmtNum(top1.label))} จำนวน ${escHtml(fmtInt(top1.count))} คน (ร้อยละ ${escHtml(fmtDec(p1, 2))})`;
                    if (sortedActive.length > 1) {
                        const top2 = sortedActive[1];
                        const p2 = (top2.count / denom) * 100;
                        sentence += ` รองลงมาคือ ${escHtml(fmtNum(top2.label))} จำนวน ${escHtml(fmtInt(top2.count))} คน (ร้อยละ ${escHtml(fmtDec(p2, 2))})`;
                    }
                    narrativePieces.push(sentence);
                }
            });

            const demoNotes = [];
            if (hasCheckboxDemo) {
                demoNotes.push('สำหรับคำถามที่เลือกตอบได้มากกว่า 1 ข้อ ร้อยละคำนวณเทียบกับจำนวนผู้ตอบข้อนั้นทั้งหมด จึงอาจมีผลรวมมากกว่าร้อยละ 100');
            }
            if (!prefs.showZeroDemographics && hiddenZeroCountTotal > 0) {
                demoNotes.push(`แสดงเฉพาะรายการที่มีผู้ตอบแบบประเมิน (ซ่อนตัวเลือกที่มีจำนวน 0 คน จำนวน ${fmtInt(hiddenZeroCountTotal)} รายการ)`);
            }

            let demoChartsHtml = '';
            if (prefs.showDemographicCharts) {
                const chartable = demoList.filter(dq => (dq.items || []).some(i => Number(i.count || 0) > 0)).slice(0, 6);
                if (chartable.length > 0) {
                    const demoFigNo = nextFigure();
                    demoChartsHtml = `
                        <div class="acad-figure">
                            <div class="acad-demo-charts-grid">
                                ${chartable.map(dq => `
                                    <div class="acad-demo-mini-card">
                                        <div class="acad-demo-mini-title">
                                            <span>${escHtml(fmtNum(dq.question_text))}</span>
                                            <span class="mini-n">n = ${escHtml(fmtInt(dq.total_answered || 0))}</span>
                                        </div>
                                        ${renderDemographicMiniSvg(dq)}
                                    </div>
                                `).join('')}
                            </div>
                            <div class="acad-figure-caption">
                                <strong>ภาพที่ ${escHtml(fmtNum(demoFigNo))}</strong> แผนภูมิสรุปสัดส่วนข้อมูลทั่วไปของผู้ตอบแบบประเมิน
                            </div>
                        </div>
                    `;
                }
            }

            html += `
                <section class="acad-section">
                    <h2 class="acad-section-heading">
                        <span class="acad-section-num">ส่วนที่ ${escHtml(fmtNum(secIdx))}</span>
                        <span>ผลการวิเคราะห์ข้อมูลทั่วไปของผู้ตอบแบบประเมิน</span>
                    </h2>

                    <p class="acad-paragraph">
                        ผลการวิเคราะห์ข้อมูลพื้นฐานและลักษณะทั่วไปของกลุ่มตัวอย่างที่ตอบแบบประเมินความพึงพอใจ จำนวนทั้งสิ้น ${escHtml(fmtInt(totalResponses))} คน จำแนกตามตัวแปรพื้นฐาน ปรากฏรายละเอียดดังแสดงในตารางที่ ${escHtml(fmtNum(demoTableNo))}
                    </p>

                    <div class="acad-table-block">
                        <div class="acad-table-caption">
                            <span class="acad-table-caption-num">ตารางที่ ${escHtml(fmtNum(demoTableNo))}</span>
                            <span class="acad-table-caption-title">จำนวนและร้อยละของข้อมูลทั่วไปของผู้ตอบแบบประเมิน (N = ${escHtml(fmtInt(totalResponses))})</span>
                        </div>
                        <table class="acad-table">
                            <thead>
                                <tr>
                                    <th>ข้อมูลทั่วไป / รายการ</th>
                                    <th class="col-stat" style="width: 22%;">จำนวน (คน)</th>
                                    <th class="col-stat" style="width: 20%;">ร้อยละ (%)</th>
                                </tr>
                            </thead>
                            ${demoBodiesHtml}
                        </table>
                        ${demoNotes.length > 0 ? `<div class="acad-table-note">หมายเหตุ: ${escHtml(fmtNum(demoNotes.join(' • ')))}</div>` : ''}
                    </div>

                    ${narrativePieces.length > 0 ? `
                        <p class="acad-paragraph">
                            จากตารางที่ ${escHtml(fmtNum(demoTableNo))} สรุปสาระสำคัญของกลุ่มตัวอย่างได้ว่า ${narrativePieces.join(' ')}
                        </p>
                    ` : ''}

                    ${demoChartsHtml}
                </section>
            `;
        }

        // =====================================================
        // SECTION: SATISFACTION EVALUATION RESULTS
        // =====================================================
        if ((prefs.showSatisfactionTable || prefs.showSatisfactionCharts) && ratedQuestions.length > 0) {
            const secIdx = nextSection();
            const hasMultipleRatingSections = ratingSections.length > 1;

            let sectionSummaryTableHtml = '';
            let sectionSummaryTableNo = null;

            // If survey has 2+ rating sections, provide an APA Aspect Summary Table first!
            if (prefs.showSatisfactionTable && hasMultipleRatingSections) {
                sectionSummaryTableNo = nextTable();
                const rankedSections = [...ratingSections].sort((a, b) => {
                    const dm = Number(b.avg_rating || 0) - Number(a.avg_rating || 0);
                    return Math.abs(dm) > 0.0001 ? dm : Number(a.std_dev || 0) - Number(b.std_dev || 0);
                });
                const secRankMap = new Map();
                rankedSections.forEach((s, idx) => secRankMap.set(s.section_id, idx + 1));

                sectionSummaryTableHtml = `
                    <div class="acad-table-block" style="break-inside: avoid; page-break-inside: avoid;">
                        <div class="acad-table-caption">
                            <span class="acad-table-caption-num">ตารางที่ ${escHtml(fmtNum(sectionSummaryTableNo))}</span>
                            <span class="acad-table-caption-title">ค่าเฉลี่ย ส่วนเบี่ยงเบนมาตรฐาน และระดับความพึงพอใจของผู้ตอบแบบประเมิน จำแนกรายด้าน (N = ${escHtml(fmtInt(totalResponses))})</span>
                        </div>
                        <table class="acad-table">
                            <thead>
                                <tr>
                                    <th class="col-num" style="width: 9%;">ด้านที่</th>
                                    <th>ประเด็น / ด้านการประเมิน</th>
                                    <th class="col-stat" style="width: 11%;">x̄</th>
                                    <th class="col-stat" style="width: 11%;">S.D.</th>
                                    <th class="col-center" style="width: 18%;">ระดับความพึงพอใจ</th>
                                    <th class="col-num" style="width: 10%;">อันดับ</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${ratingSections.map((sec, sIdx) => {
                                    const lvl = interpretScore(sec.avg_rating);
                                    return `
                                        <tr>
                                            <td class="col-num">${escHtml(fmtNum(sIdx + 1))}</td>
                                            <td>${escHtml(fmtNum(sec.section_title))} <span style="color:var(--acad-muted); font-size:9pt;">(${escHtml(fmtInt(sec.item_count))} ข้อ)</span></td>
                                            <td class="col-stat" style="font-weight:600;">${escHtml(fmtDec(sec.avg_rating, 2))}</td>
                                            <td class="col-stat">${escHtml(fmtDec(sec.std_dev, 2))}</td>
                                            <td class="col-center"><span class="acad-level-tag ${lvl.cls}">${escHtml(lvl.label)}</span></td>
                                            <td class="col-num">${escHtml(fmtNum(secRankMap.get(sec.section_id) || '-'))}</td>
                                        </tr>
                                    `;
                                }).join('')}
                                <tr class="row-overall">
                                    <td class="col-num">-</td>
                                    <td>รวมภาพรวมทั้งหมด</td>
                                    <td class="col-stat">${escHtml(fmtDec(overallMean, 2))}</td>
                                    <td class="col-stat">${escHtml(fmtDec(overallSd, 2))}</td>
                                    <td class="col-center"><span class="acad-level-tag ${overallLevel.cls}">${escHtml(overallLevel.label)}</span></td>
                                    <td class="col-num">-</td>
                                </tr>
                            </tbody>
                        </table>
                        <div class="acad-table-note">หมายเหตุ: ค่าเฉลี่ยและส่วนเบี่ยงเบนมาตรฐานรายด้านคำนวณจากคะแนนเฉลี่ยรวมรายบุคคลของแต่ละด้าน</div>
                    </div>
                `;
            }

            let detailTableHtml = '';
            let detailTableNo = null;
            if (prefs.showSatisfactionTable) {
                detailTableNo = nextTable();
                const extraCols = prefs.showExtraStatCols;
                const totalColSpan = extraCols ? 9 : 6;
                let itemCounter = 0;
                let rowsHtml = '';

                const sectionsToRender = ratingSections.length > 0
                    ? ratingSections
                    : [{ section_id: 0, section_title: '', avg_rating: overallMean, std_dev: overallSd, questions }];

                sectionsToRender.forEach(sec => {
                    const secQuestions = (sec.questions || []).filter(q => Number(q.count || 0) > 0);
                    if (secQuestions.length === 0) return;

                    if (hasMultipleRatingSections && sec.section_title) {
                        rowsHtml += `
                            <tr class="row-group-header">
                                <td colspan="${totalColSpan}">${escHtml(fmtNum(sec.section_title))}</td>
                            </tr>
                        `;
                    }

                    secQuestions.forEach(q => {
                        itemCounter++;
                        const lvl = interpretScore(q.avg_rating);
                        const rank = rankMap.get(q.id) || '-';
                        rowsHtml += `
                            <tr>
                                <td class="col-num">${escHtml(fmtNum(itemCounter))}</td>
                                <td>${escHtml(fmtNum(q.question_text))}</td>
                                <td class="col-stat" style="font-weight: 600;">${escHtml(fmtDec(q.avg_rating, 2))}</td>
                                <td class="col-stat">${escHtml(fmtDec(q.std_dev, 2))}</td>
                                ${extraCols ? `
                                    <td class="col-center">${escHtml(fmtNum(`${q.min_rating ?? '-'}–${q.max_rating ?? '-'}`))}</td>
                                    <td class="col-center">${escHtml(fmtInt(q.count || 0))}</td>
                                    <td class="col-stat">${escHtml(fmtDec(q.top2_percent || 0, 1))}%</td>
                                ` : ''}
                                <td class="col-center"><span class="acad-level-tag ${lvl.cls}">${escHtml(lvl.label)}</span></td>
                                <td class="col-num">${escHtml(fmtNum(rank))}</td>
                            </tr>
                        `;
                    });

                    if (hasMultipleRatingSections) {
                        const secLvl = interpretScore(sec.avg_rating);
                        rowsHtml += `
                            <tr class="row-subtotal">
                                <td class="col-num">-</td>
                                <td>เฉลี่ย${escHtml(fmtNum(sec.section_title))}</td>
                                <td class="col-stat">${escHtml(fmtDec(sec.avg_rating, 2))}</td>
                                <td class="col-stat">${escHtml(fmtDec(sec.std_dev, 2))}</td>
                                ${extraCols ? `<td class="col-center">-</td><td class="col-center">${escHtml(fmtInt(sec.respondent_count || totalResponses))}</td><td class="col-stat">-</td>` : ''}
                                <td class="col-center"><span class="acad-level-tag ${secLvl.cls}">${escHtml(secLvl.label)}</span></td>
                                <td class="col-num">-</td>
                            </tr>
                        `;
                    }
                });

                rowsHtml += `
                    <tr class="row-overall">
                        <td class="col-num">-</td>
                        <td>รวมภาพรวมทั้งหมด (Overall)</td>
                        <td class="col-stat">${escHtml(fmtDec(overallMean, 2))}</td>
                        <td class="col-stat">${escHtml(fmtDec(overallSd, 2))}</td>
                        ${extraCols ? `<td class="col-center">-</td><td class="col-center">${escHtml(fmtInt(academic.respondent_rated_count || totalResponses))}</td><td class="col-stat">${escHtml(fmtDec(top2Percent, 1))}%</td>` : ''}
                        <td class="col-center"><span class="acad-level-tag ${overallLevel.cls}">${escHtml(overallLevel.label)}</span></td>
                        <td class="col-num">-</td>
                    </tr>
                `;

                detailTableHtml = `
                    <div class="acad-table-block">
                        <div class="acad-table-caption">
                            <span class="acad-table-caption-num">ตารางที่ ${escHtml(fmtNum(detailTableNo))}</span>
                            <span class="acad-table-caption-title">ค่าเฉลี่ย ส่วนเบี่ยงเบนมาตรฐาน ระดับความพึงพอใจ และการจัดลำดับ จำแนกรายข้อ (N = ${escHtml(fmtInt(totalResponses))})</span>
                        </div>
                        <table class="acad-table ${extraCols ? 'compact-table' : ''}">
                            <thead>
                                <tr>
                                    <th class="col-num" style="width: 7%;">ข้อ</th>
                                    <th>รายการประเมินความพึงพอใจ</th>
                                    <th class="col-stat" style="width: 10%;">x̄</th>
                                    <th class="col-stat" style="width: 10%;">S.D.</th>
                                    ${extraCols ? `
                                        <th class="col-center" style="width: 9%;">Min–Max</th>
                                        <th class="col-center" style="width: 7%;">N</th>
                                        <th class="col-stat" style="width: 11%;">ระดับ 4–5</th>
                                    ` : ''}
                                    <th class="col-center" style="width: 15%;">ระดับความพึงพอใจ</th>
                                    <th class="col-num" style="width: 8%;">อันดับ</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${rowsHtml}
                            </tbody>
                        </table>
                        <div class="acad-table-note">
                            หมายเหตุ: การจัดลำดับพิจารณาจากค่าเฉลี่ย (x̄) จากมากไปน้อย กรณีค่าเฉลี่ยเท่ากันพิจารณาจากส่วนเบี่ยงเบนมาตรฐาน (S.D.) ที่น้อยกว่า • ค่าเฉลี่ยรวมคิดเป็นร้อยละ ${escHtml(fmtDec(meanPercent, 2))} ของคะแนนเต็ม
                        </div>
                    </div>
                `;
            }

            // Narrative synthesis below table
            const top3ListHtml = top3Items.map((q, idx) =>
                `<li>อันดับที่ ${escHtml(fmtNum(idx + 1))}: ${escHtml(fmtNum(q.question_text))} (x̄ = ${escHtml(fmtDec(q.avg_rating, 2))}, S.D. = ${escHtml(fmtDec(q.std_dev, 2))}, ระดับ${escHtml(interpretScore(q.avg_rating).label)})</li>`
            ).join('');

            const bottom3Text = bottom3Items.length > 0
                ? bottom3Items.map(q => `“${fmtNum(q.question_text)}” (x̄ = ${fmtDec(q.avg_rating, 2)}, S.D. = ${fmtDec(q.std_dev, 2)})`).join(' • ')
                : (lowestItem ? `“${fmtNum(lowestItem.question_text)}” (x̄ = ${fmtDec(lowestItem.avg_rating, 2)}, S.D. = ${fmtDec(lowestItem.std_dev, 2)})` : '');

            let chartsHtml = '';
            if (prefs.showSatisfactionCharts) {
                const chartPages = ratingChartPages(ratedQuestions);
                chartsHtml = chartPages.map(page => `
                    <figure class="acad-figure">
                        <div class="acad-figure-frame">
                            ${renderSatisfactionBarSvg(page, overallMean, Number(lowestItem.avg_rating), Number(highestItem.avg_rating))}
                        </div>
                        <figcaption class="acad-figure-caption">
                            <strong>ภาพที่ ${escHtml(fmtNum(nextFigure()))}</strong> ค่าเฉลี่ย (x̄) และส่วนเบี่ยงเบนมาตรฐาน (S.D.) รายข้อ${chartPages.length > 1 ? ` ลำดับ ${escHtml(fmtNum(`${page.offset + 1}–${page.offset + page.rows.length}`))}` : ''}
                        </figcaption>
                    </figure>
                `).join('');
                const figDistNo = nextFigure();
                chartsHtml += `
                    <div class="acad-figure">
                        <div class="acad-figure-frame">
                            ${renderDistributionSvg(data.distribution || {}, academic)}
                        </div>
                        <div class="acad-figure-caption">
                            <strong>ภาพที่ ${escHtml(fmtNum(figDistNo))}</strong> การกระจายความถี่และร้อยละของระดับคะแนนความพึงพอใจภาพรวม (${escHtml(fmtNum('ระดับ 5 ถึงระดับ 1'))})
                        </div>
                    </div>
                `;
            }

            const refTableLabel = detailTableNo
                ? (sectionSummaryTableNo ? `ตารางที่ ${fmtNum(sectionSummaryTableNo)} และตารางที่ ${fmtNum(detailTableNo)}` : `ตารางที่ ${fmtNum(detailTableNo)}`)
                : 'แผนภูมิประกอบรายงาน';

            html += `
                <section class="acad-section">
                    <h2 class="acad-section-heading">
                        <span class="acad-section-num">ส่วนที่ ${escHtml(fmtNum(secIdx))}</span>
                        <span>ผลการวิเคราะห์ระดับความพึงพอใจ</span>
                    </h2>

                    <p class="acad-paragraph">
                        ผลการวิเคราะห์ระดับความพึงพอใจของผู้ตอบแบบประเมินจำนวน ${escHtml(fmtInt(totalResponses))} คน ครอบคลุมประเด็นการประเมินจำนวน ${escHtml(fmtInt(ratedQuestions.length))} ข้อ ปรากฏรายละเอียดดังแสดงใน${escHtml(refTableLabel)}
                    </p>

                    ${sectionSummaryTableHtml}
                    ${detailTableHtml}

                    <p class="acad-paragraph">
                        จากผลการวิเคราะห์ดังกล่าวพบว่า ผู้ตอบแบบประเมินมีความพึงพอใจโดยภาพรวมอยู่ในระดับ <strong>“${escHtml(overallLevel.label)}”</strong> (x̄ = ${escHtml(fmtDec(overallMean, 2))}, S.D. = ${escHtml(fmtDec(overallSd, 2))}) โดยประเด็นที่ได้รับคะแนนความพึงพอใจเฉลี่ยสูงสุด ${escHtml(fmtNum(top3Items.length))} ลำดับแรก ได้แก่
                    </p>
                    <ul class="acad-list">${top3ListHtml}</ul>
                    ${bottom3Text ? `
                        <p class="acad-paragraph">
                            ในทางกลับกัน ประเด็นที่มีค่าเฉลี่ยต่ำที่สุดเมื่อเปรียบเทียบกับประเด็นอื่นและควรพิจารณาเป็นแนวทางในการพัฒนาปรับปรุงสำหรับการดำเนินงานในครั้งถัดไป ได้แก่ ${escHtml(bottom3Text)}
                        </p>
                    ` : ''}

                    ${chartsHtml}
                </section>
            `;
        }

        // =====================================================
        // SECTION: QUALITATIVE FEEDBACK (OPEN-ENDED COMMENTS)
        // =====================================================
        if (prefs.showComments && rawComments.length > 0) {
            const grouped = new Map();
            let filteredOutCount = 0;

            rawComments.forEach(c => {
                const txt = String(c.text_value || '').trim();
                if (!txt) return;
                if (prefs.filterTrivialComments && isTrivialComment(txt)) {
                    filteredOutCount++;
                    return;
                }
                const key = c.question_text || 'ข้อเสนอแนะเพิ่มเติม';
                if (!grouped.has(key)) grouped.set(key, []);
                grouped.get(key).push(txt);
            });

            if (grouped.size > 0 || filteredOutCount > 0) {
                const secIdx = nextSection();
                const substantiveTotal = Array.from(grouped.values()).reduce((s, arr) => s + arr.length, 0);

                html += `
                    <section class="acad-section">
                        <h2 class="acad-section-heading">
                            <span class="acad-section-num">ส่วนที่ ${escHtml(fmtNum(secIdx))}</span>
                            <span>ข้อคิดเห็นและข้อเสนอแนะเพิ่มเติมเชิงคุณภาพ</span>
                        </h2>

                        <p class="acad-paragraph">
                            จากการรวบรวมความคิดเห็นและข้อเสนอแนะปลายเปิดของผู้ตอบแบบประเมิน พบข้อมูลข้อคิดเห็นทั้งสิ้น ${escHtml(fmtInt(rawComments.length))} รายการ${filteredOutCount > 0 ? ` โดยคัดกรองเฉพาะข้อคิดเห็นที่มีสาระสำคัญจำนวน ${escHtml(fmtInt(substantiveTotal))} รายการ (ไม่นับรวมคำตอบที่ระบุว่าไม่มีข้อเสนอแนะหรือเครื่องหมายขีด จำนวน ${escHtml(fmtInt(filteredOutCount))} รายการ)` : ''} สรุปรายละเอียดแยกตามประเด็นคำถามดังนี้
                        </p>

                        ${substantiveTotal > 0 ? Array.from(grouped.entries()).map(([qText, list], gIdx) => `
                            <div class="acad-comment-group">
                                <h3 class="acad-subheading">${escHtml(fmtNum(`${secIdx}.${gIdx + 1}`))} ${escHtml(fmtNum(qText))} <span style="font-weight:500; font-size:9.6pt; color:var(--acad-muted);">(${escHtml(fmtInt(list.length))} รายการ)</span></h3>
                                <ol class="acad-comment-list" style="list-style:none; padding-left: 2mm;">
                                    ${list.map((val, cIdx) => `<li><span style="display:inline-block; min-width:6mm; font-weight:600; color:var(--acad-primary);">${escHtml(fmtNum(cIdx + 1))}.</span>${escHtml(val)}</li>`).join('')}
                                </ol>
                            </div>
                        `).join('') : `
                            <p class="acad-paragraph no-indent" style="color:var(--acad-muted);">ไม่พบข้อเสนอแนะเพิ่มเติมที่มีสาระสำคัญนอกเหนือจากข้อความที่ระบุว่าไม่มีข้อเสนอแนะ</p>
                        `}
                    </section>
                `;
            }
        }

        // =====================================================
        // SECTION: CONCLUSION, DISCUSSION & RECOMMENDATIONS
        // =====================================================
        if (prefs.showConclusion) {
            const secIdx = nextSection();
            const customDiscussion = (overrides.customDiscussion || '').trim();
            const levelCounts = { lvl5: 0, lvl4: 0, lvl3: 0, lvl2: 0, lvl1: 0 };
            ratedQuestions.forEach(q => {
                const cls = interpretScore(q.avg_rating).cls;
                if (cls === 'lvl-5') levelCounts.lvl5++;
                else if (cls === 'lvl-4') levelCounts.lvl4++;
                else if (cls === 'lvl-3') levelCounts.lvl3++;
                else if (cls === 'lvl-2') levelCounts.lvl2++;
                else if (cls === 'lvl-1') levelCounts.lvl1++;
            });

            const distributionProse = [];
            if (levelCounts.lvl5 > 0) distributionProse.push(`ระดับมากที่สุดจำนวน ${fmtInt(levelCounts.lvl5)} ข้อ`);
            if (levelCounts.lvl4 > 0) distributionProse.push(`ระดับมากจำนวน ${fmtInt(levelCounts.lvl4)} ข้อ`);
            if (levelCounts.lvl3 > 0) distributionProse.push(`ระดับปานกลางจำนวน ${fmtInt(levelCounts.lvl3)} ข้อ`);
            if (levelCounts.lvl2 > 0) distributionProse.push(`ระดับน้อยจำนวน ${fmtInt(levelCounts.lvl2)} ข้อ`);
            if (levelCounts.lvl1 > 0) distributionProse.push(`ระดับน้อยที่สุดจำนวน ${fmtInt(levelCounts.lvl1)} ข้อ`);

            html += `
                <section class="acad-section">
                    <h2 class="acad-section-heading">
                        <span class="acad-section-num">ส่วนที่ ${escHtml(fmtNum(secIdx))}</span>
                        <span>สรุปผล อภิปรายผล และข้อเสนอแนะเพื่อการพัฒนา</span>
                    </h2>

                    <h3 class="acad-subheading">${escHtml(fmtNum(`${secIdx}.1`))} สรุปสาระสำคัญจากผลการประเมิน</h3>
                    <ul class="acad-list">
                        <li><strong>ภาพรวมการประเมิน</strong> ผู้ตอบแบบประเมินจำนวน ${escHtml(fmtInt(totalResponses))} คน
                            ${ratedQuestions.length > 0
                                ? `มีความพึงพอใจโดยรวมในระดับ <strong>${escHtml(overallLevel.label)}</strong> (x̄ = ${escHtml(fmtDec(overallMean, 2))}, S.D. = ${escHtml(fmtDec(overallSd, 2))} หรือร้อยละ ${escHtml(fmtDec(meanPercent, 2))})${distributionProse.length ? ` เมื่อจำแนกรายข้อพบว่ามีประเด็นที่อยู่ใน${escHtml(distributionProse.join(', '))}` : ''}`
                                : 'ไม่มีข้อมูลคะแนนความพึงพอใจสำหรับคำนวณค่าเฉลี่ย'}
                        </li>
                        ${highestItem ? `<li><strong>จุดแข็งที่ควรธำรงรักษาและขยายผล:</strong> ประเด็น <em>“${escHtml(fmtNum(highestItem.question_text))}”</em> ได้รับการประเมินสูงที่สุด (x̄ = ${escHtml(fmtDec(highestItem.avg_rating, 2))}, S.D. = ${escHtml(fmtDec(highestItem.std_dev, 2))}) แสดงถึงประสิทธิภาพและคุณภาพการดำเนินงานที่ตอบสนองความคาดหวังของผู้เข้าร่วมได้เป็นอย่างดี</li>` : ''}
                        ${lowestItem && highestItem && lowestItem.id !== highestItem.id ? `<li><strong>ประเด็นที่ควรพัฒนาและปรับปรุงต่อยอด:</strong> ประเด็น <em>“${escHtml(fmtNum(lowestItem.question_text))}”</em> มีค่าเฉลี่ยต่ำที่สุดในชุดแบบประเมิน (x̄ = ${escHtml(fmtDec(lowestItem.avg_rating, 2))}, S.D. = ${escHtml(fmtDec(lowestItem.std_dev, 2))}) ควรนำมาทบทวนกระบวนการวางแผนและจัดสรรทรัพยากรให้เหมาะสมยิ่งขึ้นในการจัดกิจกรรมครั้งต่อไป</li>` : ''}
                    </ul>

                    ${customDiscussion ? `
                        <h3 class="acad-subheading">${escHtml(fmtNum(`${secIdx}.2`))} อภิปรายผลและข้อเสนอแนะเชิงนโยบายเพิ่มเติม</h3>
                        ${customDiscussion.split(/\r?\n+/).filter(Boolean).map(p => `<p class="acad-paragraph">${escHtml(fmtNum(p.trim()))}</p>`).join('')}
                    ` : ''}
                </section>
            `;
        }

        for (const section of details.sections) {
            const shortSection = section.paragraphs.join(' ').length <= 360;
            html += `
                <section class="acad-section${shortSection ? ' acad-custom-section-short' : ''}">
                    <h2 class="acad-section-heading">
                        <span class="acad-section-num">ส่วนที่ ${escHtml(fmtNum(nextSection()))}</span>
                        <span>${escHtml(fmtNum(section.title || 'ข้อมูลเพิ่มเติม'))}</span>
                    </h2>
                    ${section.paragraphs.map(paragraph => `<p class="acad-paragraph">${escHtml(fmtNum(paragraph))}</p>`).join('')}
                </section>
            `;
        }

        // =====================================================
        // SIGN-OFF CERTIFICATION BLOCK
        // =====================================================
        if (prefs.showSignoff) {
            const colCount = Math.min(3, Math.max(1, Number(prefs.signoffCols || 2)));
            const signers = [
                { role: prefs.signer1Role || 'ผู้จัดทำรายงาน', name: prefs.signer1Name, pos: prefs.signer1Position },
                { role: prefs.signer2Role || 'ผู้ตรวจสอบ / ผู้อนุมัติ', name: prefs.signer2Name, pos: prefs.signer2Position },
                { role: prefs.signer3Role || 'ผู้อำนวยการ', name: prefs.signer3Name, pos: prefs.signer3Position }
            ].slice(0, colCount);

            html += `
                <section class="acad-signoff-section" aria-label="ส่วนลงนามรับรองรายงาน">
                    <div class="acad-signoff-grid cols-${colCount}">
                        ${signers.map(s => `
                            <div class="acad-sign-card">
                                <div class="acad-sign-role">${escHtml(fmtNum(s.role))}</div>
                                <div class="acad-sign-line">ลงชื่อ ....................................................</div>
                                <div class="acad-sign-name">(${s.name ? escHtml(fmtNum(s.name)) : '....................................................'})</div>
                                <div class="acad-sign-pos">${s.pos ? escHtml(fmtNum(s.pos)) : 'ตำแหน่ง ..................................................'}</div>
                                <div class="acad-sign-date">วันที่ ......... / ................... / .............</div>
                            </div>
                        `).join('')}
                    </div>
                </section>
            `;
        }

        // Colophon footer
        html += `
            <footer class="acad-doc-colophon">
                <span>เอกสารฉบับนี้ประมวลผลจากระบบประเมินความพึงพอใจและรายงานผลสถิติอัตโนมัติ</span>
                <span>ส่งออกเมื่อวันที่ ${escHtml(exportDateText)}</span>
            </footer>
        `;

        return html;
    }

    function renderDocument() {
        const paper = document.getElementById('academicPaper');
        if (!paper || !state.data) return;
        applyThemeClass();
        paper.innerHTML = buildReportHtml(state.data);
    }

    function flushPendingSettings() {
        if (!pendingSettings.size) return;
        clearTimeout(renderDebounceTimer);
        const saved = save(state.surveyId, state, pendingSettings);
        const status = document.getElementById('reportSaveStatus');
        status.hidden = saved;
        status.textContent = saved ? '' : 'บันทึกฉบับร่างในเบราว์เซอร์ไม่ได้ คุณยังส่งออกรายงานจากหน้านี้ได้';
        if (saved) pendingSettings.clear();
        renderDocument();
    }

    function scheduleRender(changed) {
        pendingSettings.add(changed);
        clearTimeout(renderDebounceTimer);
        renderDebounceTimer = setTimeout(flushPendingSettings, 120);
    }

    // ---------------------------------------------------------
    // Controls Binding
    // ---------------------------------------------------------
    function populateControlValues() {
        const setVal = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.value = val ?? '';
        };
        const setChk = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.checked = Boolean(val);
        };

        setVal('prefTheme', state.prefs.theme);
        setVal('prefRubric', state.prefs.rubric);
        setVal('prefNumeralMode', state.prefs.numeralMode);
        setVal('prefOrgName', state.prefs.orgName);
        setVal('prefDeptName', state.prefs.deptName);
        setVal('prefFiscalYear', state.prefs.fiscalYear);

        setVal('prefCustomTitle', state.overrides.customTitle);
        setVal('prefDocCode', state.overrides.docCode);
        setVal('prefDescription', state.overrides.description);
        setVal('prefAuthor', state.overrides.author);
        setVal('prefReportDate', state.overrides.reportDate);
        setVal('prefFileName', state.overrides.fileName);
        setVal('prefObjective', state.overrides.objective);
        setVal('prefCustomDiscussion', state.overrides.customDiscussion);

        setChk('prefShowCover', state.prefs.showCover);
        setChk('prefShowExecutiveSummary', state.prefs.showExecutiveSummary);
        setChk('prefShowMethodology', state.prefs.showMethodology);
        setChk('prefShowDemographics', state.prefs.showDemographics);
        setChk('prefShowDemographicCharts', state.prefs.showDemographicCharts);
        setChk('prefShowZeroDemographics', state.prefs.showZeroDemographics);
        setChk('prefShowSatisfactionTable', state.prefs.showSatisfactionTable);
        setChk('prefShowExtraStatCols', state.prefs.showExtraStatCols);
        setChk('prefShowSatisfactionCharts', state.prefs.showSatisfactionCharts);
        setChk('prefShowComments', state.prefs.showComments);
        setChk('prefFilterTrivialComments', state.prefs.filterTrivialComments);
        setChk('prefShowConclusion', state.prefs.showConclusion);
        setChk('prefShowSignoff', state.prefs.showSignoff);

        setVal('prefSignoffCols', state.prefs.signoffCols);
        setVal('prefSigner1Role', state.prefs.signer1Role);
        setVal('prefSigner1Name', state.prefs.signer1Name);
        setVal('prefSigner1Position', state.prefs.signer1Position);
        setVal('prefSigner2Role', state.prefs.signer2Role);
        setVal('prefSigner2Name', state.prefs.signer2Name);
        setVal('prefSigner2Position', state.prefs.signer2Position);
        setVal('prefSigner3Role', state.prefs.signer3Role);
        setVal('prefSigner3Name', state.prefs.signer3Name);
        setVal('prefSigner3Position', state.prefs.signer3Position);

        updateSignerFieldVisibility();
        updateLogoPreview();
        renderSectionControls();
    }

    function renderSectionControls() {
        const list = document.getElementById('customSections');
        const template = document.getElementById('customSectionTemplate');
        const sections = state.overrides.sections;
        list.replaceChildren(...sections.map((section, index) => {
            const fields = template.content.firstElementChild.cloneNode(true);
            fields.dataset.index = index;
            fields.querySelector('legend').textContent = `หัวข้อที่ ${index + 1}`;
            fields.querySelector('[data-field="title"]').value = section.title;
            fields.querySelector('[data-field="body"]').value = section.body;
            fields.querySelector('[data-action="up"]').disabled = index === 0;
            fields.querySelector('[data-action="down"]').disabled = index === sections.length - 1;
            return fields;
        }));
    }

    function bindSectionControls() {
        const list = document.getElementById('customSections');
        const add = document.getElementById('addCustomSectionBtn');
        add.addEventListener('click', () => {
            state.overrides.sections.push({ title: '', body: '' });
            renderSectionControls();
            list.lastElementChild.querySelector('input').focus();
            scheduleRender('overrides');
        });
        list.addEventListener('input', event => {
            const field = event.target.dataset.field;
            if (!field) return;
            const index = Number(event.target.closest('fieldset').dataset.index);
            state.overrides.sections[index][field] = event.target.value;
            scheduleRender('overrides');
        });
        list.addEventListener('click', event => {
            const button = event.target.closest('button[data-action]');
            if (!button) return;
            const index = Number(button.closest('fieldset').dataset.index);
            const sections = state.overrides.sections;
            let focusIndex = index;
            if (button.dataset.action === 'remove') {
                sections.splice(index, 1);
                focusIndex = Math.min(index, sections.length - 1);
            } else {
                focusIndex = index + (button.dataset.action === 'up' ? -1 : 1);
                [sections[index], sections[focusIndex]] = [sections[focusIndex], sections[index]];
            }
            renderSectionControls();
            const fields = list.children[focusIndex];
            (fields?.querySelector('input') || add).focus();
            scheduleRender('overrides');
        });
    }

    function updateSignerFieldVisibility() {
        const cols = Number(state.prefs.signoffCols || 2);
        const s2 = document.getElementById('signer2Fields');
        const s3 = document.getElementById('signer3Fields');
        if (s2) s2.style.display = cols >= 2 ? 'flex' : 'none';
        if (s3) s3.style.display = cols >= 3 ? 'flex' : 'none';
    }

    function updateLogoPreview() {
        const thumb = document.getElementById('logoPreviewThumb');
        const removeBtn = document.getElementById('removeLogoBtn');
        if (state.prefs.logoDataUrl) {
            if (thumb) {
                thumb.src = state.prefs.logoDataUrl;
                thumb.style.display = 'block';
            }
            if (removeBtn) removeBtn.style.display = 'inline-flex';
        } else {
            if (thumb) {
                thumb.src = '';
                thumb.style.display = 'none';
            }
            if (removeBtn) removeBtn.style.display = 'none';
        }
    }

    function bindControls() {
        const bindPref = (id, key, isCheckbox = false) => {
            const el = document.getElementById(id);
            if (!el) return;
            const evt = isCheckbox || el.tagName === 'SELECT' ? 'change' : 'input';
            el.addEventListener(evt, () => {
                state.prefs[key] = isCheckbox ? el.checked : el.value;
                if (key === 'signoffCols') updateSignerFieldVisibility();
                scheduleRender('prefs');
            });
        };

        const bindOverride = (id, key) => {
            const el = document.getElementById(id);
            if (!el) return;
            el.addEventListener('input', () => {
                state.overrides[key] = el.value;
                scheduleRender('overrides');
            });
        };

        bindPref('prefTheme', 'theme');
        bindPref('prefRubric', 'rubric');
        bindPref('prefNumeralMode', 'numeralMode');
        bindPref('prefOrgName', 'orgName');
        bindPref('prefDeptName', 'deptName');
        bindPref('prefFiscalYear', 'fiscalYear');

        bindOverride('prefCustomTitle', 'customTitle');
        bindOverride('prefDocCode', 'docCode');
        bindOverride('prefDescription', 'description');
        bindOverride('prefAuthor', 'author');
        bindOverride('prefReportDate', 'reportDate');
        bindOverride('prefFileName', 'fileName');
        bindOverride('prefObjective', 'objective');
        bindOverride('prefCustomDiscussion', 'customDiscussion');
        bindSectionControls();

        bindPref('prefShowCover', 'showCover', true);
        bindPref('prefShowExecutiveSummary', 'showExecutiveSummary', true);
        bindPref('prefShowMethodology', 'showMethodology', true);
        bindPref('prefShowDemographics', 'showDemographics', true);
        bindPref('prefShowDemographicCharts', 'showDemographicCharts', true);
        bindPref('prefShowZeroDemographics', 'showZeroDemographics', true);
        bindPref('prefShowSatisfactionTable', 'showSatisfactionTable', true);
        bindPref('prefShowExtraStatCols', 'showExtraStatCols', true);
        bindPref('prefShowSatisfactionCharts', 'showSatisfactionCharts', true);
        bindPref('prefShowComments', 'showComments', true);
        bindPref('prefFilterTrivialComments', 'filterTrivialComments', true);
        bindPref('prefShowConclusion', 'showConclusion', true);
        bindPref('prefShowSignoff', 'showSignoff', true);

        bindPref('prefSignoffCols', 'signoffCols');
        bindPref('prefSigner1Role', 'signer1Role');
        bindPref('prefSigner1Name', 'signer1Name');
        bindPref('prefSigner1Position', 'signer1Position');
        bindPref('prefSigner2Role', 'signer2Role');
        bindPref('prefSigner2Name', 'signer2Name');
        bindPref('prefSigner2Position', 'signer2Position');
        bindPref('prefSigner3Role', 'signer3Role');
        bindPref('prefSigner3Name', 'signer3Name');
        bindPref('prefSigner3Position', 'signer3Position');

        // Quick theme pills in top bar
        document.querySelectorAll('.studio-theme-pill').forEach(btn => {
            btn.addEventListener('click', () => {
                state.prefs.theme = btn.dataset.theme;
                pendingSettings.add('prefs');
                flushPendingSettings();
            });
        });

        // Logo file upload
        const logoInput = document.getElementById('logoFileInput');
        if (logoInput) {
            logoInput.addEventListener('change', () => {
                const file = logoInput.files && logoInput.files[0];
                if (!file) return;
                if (file.size > 1.5 * 1024 * 1024) {
                    alert('ไฟล์โลโก้ควรมีขนาดไม่เกิน 1.5 MB');
                    logoInput.value = '';
                    return;
                }
                const reader = new FileReader();
                reader.onload = () => {
                    state.prefs.logoDataUrl = String(reader.result || '');
                    updateLogoPreview();
                    pendingSettings.add('prefs');
                    flushPendingSettings();
                };
                reader.readAsDataURL(file);
            });
        }
    }

    function removeLogo() {
        state.prefs.logoDataUrl = '';
        const input = document.getElementById('logoFileInput');
        if (input) input.value = '';
        updateLogoPreview();
        pendingSettings.add('prefs');
        flushPendingSettings();
    }

    function toggleDrawer() {
        const drawer = document.getElementById('studioDrawer');
        const btn = document.getElementById('toggleDrawerBtn');
        if (!drawer) return;
        const collapsed = drawer.classList.toggle('is-collapsed');
        if (btn) {
            btn.classList.toggle('active', !collapsed);
            btn.setAttribute('aria-expanded', String(!collapsed));
            if (collapsed) btn.focus();
        }
    }

    function resetPreferences() {
        if (!confirm('ต้องการรีเซ็ตการตั้งค่ารายงานทั้งหมดกลับเป็นค่าเริ่มต้นหรือไม่?')) return;
        Object.assign(state, defaults());
        pendingSettings.add('prefs').add('overrides');
        populateControlValues();
        flushPendingSettings();
    }

    async function printAcademicPdf() {
        if (!state.data) return;
        const button = document.getElementById('printPdfBtn');
        button.disabled = true;
        try {
            flushPendingSettings();
            const images = Array.from(document.querySelectorAll('#academicPaper img'));
            await Promise.allSettled([document.fonts?.ready, ...images.map(image => image.decode?.())]);
            window.print();
        } finally {
            button.disabled = false;
        }
    }

    async function exportWordDocx() {
        if (!state.data) return;
        if (!global.AcademicWordExporter || typeof global.AcademicWordExporter.exportDocx !== 'function') {
            alert('ไม่สามารถโหลดโมดูลส่งออกไฟล์ Word ได้ กรุณารีเฟรชหน้าเว็บ');
            return;
        }
        const btn = document.getElementById('exportWordBtn');
        const originalHtml = btn ? btn.innerHTML : '';
        try {
            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>กำลังสร้าง .docx...</span>';
            }
            flushPendingSettings();
            await global.AcademicWordExporter.exportDocx(state.data, { ...state.prefs }, {
                ...state.overrides,
                sections: state.overrides.sections.map(section => ({ ...section }))
            });
        } catch (err) {
            console.error('Word export error:', err);
            alert('เกิดข้อผิดพลาดในการสร้างไฟล์ Word (.docx): ' + (err.message || 'ไม่ทราบสาเหตุ'));
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = originalHtml;
            }
        }
    }

    // ---------------------------------------------------------
    // Data Loading & State Transitions
    // ---------------------------------------------------------
    function showStateError(title, desc, actionHref = '', actionLabel = '') {
        const loading = document.getElementById('studioLoadingState');
        const errBox = document.getElementById('studioErrorState');
        const paper = document.getElementById('academicPaper');
        if (loading) loading.style.display = 'none';
        if (paper) paper.style.display = 'none';
        if (errBox) {
            document.getElementById('studioErrorTitle').textContent = title;
            document.getElementById('studioErrorDesc').textContent = desc;
            const actionEl = document.getElementById('studioErrorAction');
            if (actionEl) {
                if (actionHref && actionLabel) {
                    actionEl.href = actionHref;
                    actionEl.textContent = actionLabel;
                    actionEl.style.display = 'inline-flex';
                } else {
                    actionEl.style.display = 'none';
                }
            }
            errBox.style.display = 'block';
        }
    }

    async function loadAcademicReportData() {
        const params = new URLSearchParams(window.location.search);
        const id = params.get('id');
        const token = (params.get('token') || '').trim();
        const autoPrint = params.get('autoprint') === '1';

        if (!id) {
            showStateError('ไม่พบรหัสแบบประเมิน', 'กรุณาเปิดหน้ารายงานวิชาการจากหน้ารายงานผลสถิติของระบบ', 'admin/stats.html', 'ไปหน้ารายงานผลสถิติ');
            return;
        }

        state.surveyId = id;
        state.token = token;
        state.isPublic = token.length > 0;

        // Back button link
        const backBtn = document.getElementById('studioBackBtn');
        if (backBtn) {
            backBtn.href = state.isPublic
                ? `report.html?id=${encodeURIComponent(id)}&token=${encodeURIComponent(token)}`
                : `admin/stats.html?id=${encodeURIComponent(id)}`;
        }

        Object.assign(state, load(state.surveyId));
        populateControlValues();
        bindControls();

        const apiUrl = state.isPublic
            ? `api/stats.php?type=public_report&id=${encodeURIComponent(id)}&token=${encodeURIComponent(token)}`
            : `api/stats.php?type=survey&id=${encodeURIComponent(id)}`;

        try {
            const response = await fetch(apiUrl, { credentials: 'same-origin' });
            let json = null;
            try {
                json = await response.json();
            } catch (_) {
                json = null;
            }

            if (response.status === 401 && !state.isPublic) {
                showStateError(
                    'กรุณาเข้าสู่ระบบผู้ดูแลก่อน',
                    'รายงานฉบับเต็มสำหรับผู้ดูแลระบบต้องเข้าสู่ระบบก่อนจึงจะสามารถดึงข้อมูลสถิติและพิมพ์ PDF ได้',
                    'admin/login.html',
                    'เข้าสู่ระบบผู้ดูแล'
                );
                return;
            }

            if (!response.ok || !json || !json.success || !json.data) {
                showStateError(
                    'ไม่สามารถโหลดข้อมูลรายงานได้',
                    (json && json.message) || 'ไม่พบข้อมูลแบบประเมินหรือลิงก์รายงานไม่ถูกต้อง'
                );
                return;
            }

            const data = json.data;
            if (!data.total_responses || Number(data.total_responses) === 0) {
                showStateError(
                    'ยังไม่มีผู้ตอบแบบประเมินนี้',
                    'ระบบยังไม่สามารถสร้างรายงานผลเชิงวิชาการได้ เนื่องจากยังไม่มีข้อมูลการตอบแบบประเมิน',
                    state.isPublic ? '' : `admin/stats.html?id=${encodeURIComponent(id)}`,
                    state.isPublic ? '' : 'กลับหน้ารายงานผล'
                );
                return;
            }

            state.data = data;

            // Set helpful placeholder for custom title
            const titleInput = document.getElementById('prefCustomTitle');
            if (titleInput && data.survey && data.survey.title) {
                titleInput.placeholder = data.survey.title;
            }

            document.getElementById('studioLoadingState').style.display = 'none';
            document.getElementById('studioErrorState').style.display = 'none';
            document.getElementById('academicPaper').style.display = 'block';

            const printBtn = document.getElementById('printPdfBtn');
            if (printBtn) printBtn.disabled = false;
            const wordBtn = document.getElementById('exportWordBtn');
            if (wordBtn) wordBtn.disabled = false;

            renderDocument();

            if (autoPrint) {
                setTimeout(() => printAcademicPdf(), 450);
            }
        } catch (err) {
            console.error('Academic report fetch error:', err);
            showStateError('เกิดข้อผิดพลาดในการเชื่อมต่อ', 'ไม่สามารถติดต่อเซิร์ฟเวอร์เพื่อดึงข้อมูลรายงานได้ กรุณาลองใหม่อีกครั้ง');
        }
    }

    // Export public handlers
    global.AcademicReportStudio = {
        toggleDrawer,
        removeLogo,
        resetPreferences,
        printAcademicPdf,
        exportWordDocx,
        // Expose pure helper for testing
        _buildReportHtml: buildReportHtml,
        _setStateForPreview: (data, prefs = {}, overrides = {}) => {
            state.data = data;
            const initial = defaults();
            state.prefs = { ...initial.prefs, ...prefs };
            state.overrides = { ...initial.overrides, ...overrides };
            const paper = document.getElementById('academicPaper');
            if (paper) paper.style.display = 'block';
            renderDocument();
        }
    };

    window.addEventListener('beforeprint', flushPendingSettings);
    window.addEventListener('pagehide', flushPendingSettings);
    document.addEventListener('DOMContentLoaded', () => {
        const topbar = document.querySelector('.studio-topbar');
        if (topbar && typeof ResizeObserver === 'function') {
            new ResizeObserver(() => {
                document.documentElement.style.setProperty('--studio-topbar-height', `${topbar.offsetHeight}px`);
            }).observe(topbar);
        }
        loadAcademicReportData();
    });
})(window);

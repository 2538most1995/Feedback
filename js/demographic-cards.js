// Shared Diverse Demographic Cards Renderer (Used by admin/stats.html and report.html)

(function (global) {
    'use strict';

    function esc(text) {
        if (text === null || text === undefined) return '';
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function escJsAttr(text) {
        return esc(JSON.stringify(String(text || '')));
    }

    function shortAgeLabel(label) {
        const s = String(label || '').trim();
        if (/(\d+)\s*ปีขึ้นไป/.test(s)) {
            return s.replace(/(\d+)\s*ปีขึ้นไป.*/, '$1+');
        }
        if (/ต่ำกว่า\s*(\d+)/.test(s)) {
            return s.replace(/ต่ำกว่า\s*(\d+).*/, '<$1');
        }
        return s.replace(/\s*ปี$/g, '').trim();
    }

    function shortEduLabel(label) {
        const s = String(label || '').trim();
        const map = [
            [/มัธยมศึกษาตอนต้น/, 'ม.ต้น'],
            [/มัธยมศึกษาตอนปลาย/, 'ม.ปลาย'],
            [/ประถมศึกษา/, 'ประถม'],
            [/ปริญญาตรี/, 'ป.ตรี'],
            [/ปริญญาโท/, 'ป.โท'],
            [/ปริญญาเอก/, 'ป.เอก'],
            [/ประกาศนียบัตรวิชาชีพชั้นสูง|ปวส/, 'ปวส.'],
            [/ประกาศนียบัตรวิชาชีพ|ปวช/, 'ปวช.']
        ];
        for (const [regex, shortName] of map) {
            if (regex.test(s)) return shortName;
        }
        return s.length > 14 ? s.slice(0, 13) + '…' : s;
    }

    function shortGroupLabel(label) {
        const s = String(label || '').trim();
        if (/^ศกร\.ระดับตำบล/.test(s)) {
            const trimmed = s.replace(/^ศกร\.ระดับตำบล/, '').trim();
            if (trimmed) return trimmed;
        }
        if (/^ศกร\.ตำบล/.test(s)) {
            const trimmed = s.replace(/^ศกร\.ตำบล/, '').trim();
            if (trimmed) return trimmed;
        }
        return s;
    }

    function shortJobLabel(label) {
        const s = String(label || '').trim();
        return s.replace(/\s*\(ไม่ได้ประกอบอาชีพ\)/g, '').trim();
    }

    function pickVisualStyle(question, index) {
        const text = (question.question_text || '').toLowerCase();
        const nonZero = (question.items || []).filter(i => i.count > 0);

        if (text.includes('เพศ')) {
            return { style: 'donut', tier: 'compact', icon: 'fas fa-venus-mars', color: '#635BFF' };
        }
        if (text.includes('อายุ')) {
            return { style: 'column', tier: 'compact', icon: 'fas fa-birthday-cake', color: '#F59E0B' };
        }
        if (text.includes('การศึกษา') || text.includes('ระดับชั้น') || text.includes('วุฒิ')) {
            return { style: 'treemap', tier: 'compact', icon: 'fas fa-graduation-cap', color: '#7C3AED' };
        }
        if (text.includes('อาชีพ') || text.includes('บทบาท') || text.includes('สถานะ')) {
            return { style: 'pills', tier: 'wide', icon: 'fas fa-user-tag', color: '#7C3AED' };
        }
        if (text.includes('กลุ่มเรียน') || text.includes('ศูนย์') || text.includes('ตำบล') || text.includes('ห้อง') || text.includes('สังกัด')) {
            return { style: 'dotplot', tier: 'wide', icon: 'fas fa-school', color: '#7C3AED' };
        }
        if (text.includes('ฐาน') || text.includes('กิจกรรม') || text.includes('จำนวน')) {
            return { style: 'segmented', tier: 'full', icon: 'fas fa-layer-group', color: '#0D9488' };
        }

        // Smart fallback rotation for arbitrary surveys
        if (nonZero.length <= 3) {
            return { style: index % 2 === 0 ? 'donut' : 'treemap', tier: 'compact', icon: 'fas fa-chart-pie', color: '#635BFF' };
        }
        if (nonZero.length <= 6) {
            return { style: index % 2 === 0 ? 'column' : 'pills', tier: index % 2 === 0 ? 'compact' : 'wide', icon: 'fas fa-chart-bar', color: '#7C3AED' };
        }
        return { style: index % 2 === 0 ? 'dotplot' : 'pills', tier: 'wide', icon: 'fas fa-list-ul', color: '#7C3AED' };
    }

    function computeRowSpans(entries) {
        // Order cards so compact visual cards (donut, column, treemap) group cleanly on the top row,
        // wide list cards (pills, dotplot) pair side-by-side below, and full-width showcase cards anchor cleanly.
        const compact = entries.filter(e => e.meta.tier === 'compact');
        const wide = entries.filter(e => e.meta.tier === 'wide');
        const full = entries.filter(e => e.meta.tier === 'full');
        const ordered = [...compact, ...wide, ...full];

        // Assign 6-column spans per logical tier so every row fills 6/6 columns with zero empty holes
        const assignGroupSpans = (group, defaultSpan) => {
            const n = group.length;
            if (n === 0) return;
            if (defaultSpan === 6) {
                group.forEach(item => { item.span = 6; });
                return;
            }
            if (defaultSpan === 2) {
                let i = 0;
                while (i < n) {
                    const rem = n - i;
                    if (rem === 1) {
                        group[i].span = 6;
                        i += 1;
                    } else if (rem === 2) {
                        group[i].span = 3;
                        group[i + 1].span = 3;
                        i += 2;
                    } else {
                        group[i].span = 2;
                        group[i + 1].span = 2;
                        group[i + 2].span = 2;
                        i += 3;
                    }
                }
                return;
            }
            // defaultSpan === 3 (wide cards: 2 per row)
            let i = 0;
            while (i < n) {
                const rem = n - i;
                if (rem === 1) {
                    group[i].span = 6;
                    i += 1;
                } else {
                    group[i].span = 3;
                    group[i + 1].span = 3;
                    i += 2;
                }
            }
        };

        assignGroupSpans(compact, 2);
        assignGroupSpans(wide, 3);
        assignGroupSpans(full, 6);

        return ordered;
    }

    function renderDonutViz(q, storeIdx) {
        const items = (q.items || []).filter(i => i.count > 0).sort((a, b) => b.count - a.count);
        if (items.length === 0) return '<div class="demo-empty-msg">ยังไม่มีคำตอบในข้อนี้</div>';

        const colors = ['#635BFF', '#2DD4BF', '#FACC15', '#F472B6', '#38BDF8', '#A78BFA'];
        const total = items.reduce((sum, i) => sum + i.count, 0) || 1;
        const radius = 52;
        const circumference = 2 * Math.PI * radius;
        let offset = 0;

        const circles = items.map((item, idx) => {
            const frac = item.count / total;
            const segLen = Math.max(0, frac * circumference - (items.length > 1 ? 2 : 0));
            const color = colors[idx % colors.length];
            const svgCircle = `
                <circle class="viz-donut-seg" cx="70" cy="70" r="${radius}"
                    fill="none" stroke="${color}" stroke-width="22"
                    stroke-dasharray="${segLen.toFixed(2)} ${(circumference - segLen).toFixed(2)}"
                    stroke-dashoffset="${(-offset).toFixed(2)}"
                    onclick="event.stopPropagation(); openDemographicDetailModal(${storeIdx}, ${escJsAttr(item.label)})">
                    <title>${esc(item.label)}: ${item.count} คน (${item.percent}%)</title>
                </circle>`;
            offset += frac * circumference;
            return svgCircle;
        }).join('');

        const legendHtml = items.slice(0, 5).map((item, idx) => {
            const color = colors[idx % colors.length];
            return `
                <div class="viz-donut-leg-item" onclick="event.stopPropagation(); openDemographicDetailModal(${storeIdx}, ${escJsAttr(item.label)})" title="${esc(item.label)}: ${item.count} คน (${item.percent}%)">
                    <div class="viz-donut-leg-left">
                        <span class="viz-donut-swatch" style="background:${color};"></span>
                        <span>${esc(item.label)}</span>
                    </div>
                    <span class="viz-donut-leg-count">${item.count.toLocaleString()}</span>
                </div>`;
        }).join('');

        return `
            <div class="viz-donut-wrap">
                <div class="viz-donut-svg-box">
                    <svg class="viz-donut-svg" viewBox="0 0 140 140" aria-hidden="true">${circles}</svg>
                    <div class="viz-donut-center">
                        <span class="viz-donut-total">${total.toLocaleString()} คน</span>
                    </div>
                </div>
                <div class="viz-donut-legend">${legendHtml}</div>
            </div>`;
    }

    function renderColumnPeakViz(q, storeIdx) {
        const items = (q.items || []).filter(i => i.count > 0);
        if (items.length === 0) return '<div class="demo-empty-msg">ยังไม่มีคำตอบในข้อนี้</div>';

        const shown = items.slice(0, 7);
        const maxVal = Math.max(...shown.map(i => i.count), 1);

        const barsHtml = shown.map(item => {
            const ratio = item.count / maxVal;
            const heightPx = Math.max(14, Math.round(ratio * 96));
            let bg = '#DDD6FE';
            if (item.count === maxVal) {
                bg = '#FACC15'; // Warm gold peak highlight
            } else if (ratio >= 0.65) {
                bg = '#7C3AED';
            } else if (ratio >= 0.45) {
                bg = '#9370F8';
            } else if (ratio >= 0.25) {
                bg = '#B79CF9';
            }
            return `
                <div class="viz-col-item" onclick="event.stopPropagation(); openDemographicDetailModal(${storeIdx}, ${escJsAttr(item.label)})" title="${esc(item.label)}: ${item.count} คน (${item.percent}%)">
                    <span class="viz-col-val">${item.count.toLocaleString()}</span>
                    <div class="viz-col-bar" style="height:${heightPx}px; background:${bg};"></div>
                </div>`;
        }).join('');

        const labelsHtml = shown.map(item => `
            <div class="viz-col-lbl" title="${esc(item.label)}">${esc(shortAgeLabel(item.label))}</div>
        `).join('');

        return `
            <div class="viz-cols-wrap">
                <div class="viz-cols-bars">${barsHtml}</div>
                <div class="viz-cols-labels">${labelsHtml}</div>
            </div>`;
    }

    function renderTreemapViz(q, storeIdx) {
        const items = (q.items || []).filter(i => i.count > 0).sort((a, b) => b.count - a.count);
        if (items.length === 0) return '<div class="demo-empty-msg">ยังไม่มีคำตอบในข้อนี้</div>';

        const palette = [
            { bg: '#D8CCFC', text: '#1E1B4B' },
            { bg: '#B4DCFD', text: '#0C4A6E' },
            { bg: '#FDEFC3', text: '#713F12' },
            { bg: '#CCFBF1', text: '#115E59' }
        ];

        const shown = items.slice(0, 4);
        const count = shown.length;
        let inlineStyle = '';
        if (count === 2) {
            const c1 = Math.max(1, Math.min(2.2, shown[0].count / Math.max(1, shown[1].count)));
            inlineStyle = `--tm-c1: ${c1.toFixed(2)}fr; --tm-c2: 1fr;`;
        } else if (count === 3) {
            const rightSum = shown[1].count + shown[2].count;
            const c1 = Math.max(0.85, Math.min(1.5, shown[0].count / Math.max(1, rightSum) * 1.15));
            const r1 = Math.max(0.9, Math.min(1.35, shown[1].count / Math.max(1, shown[2].count)));
            inlineStyle = `--tm-c1: ${c1.toFixed(2)}fr; --tm-c2: 1fr; --tm-r1: ${r1.toFixed(2)}fr; --tm-r2: 1fr;`;
        }

        const tilesHtml = shown.map((item, idx) => {
            const p = palette[idx % palette.length];
            const displayLabel = shortEduLabel(item.label);
            return `
                <div class="viz-tm-tile" style="background:${p.bg}; color:${p.text};"
                     onclick="event.stopPropagation(); openDemographicDetailModal(${storeIdx}, ${escJsAttr(item.label)})"
                     title="${esc(item.label)}: ${item.count} คน (${item.percent}%)">
                    <span class="viz-tm-count">${item.count.toLocaleString()}</span>
                    <span class="viz-tm-label">${esc(displayLabel)}</span>
                </div>`;
        }).join('');

        return `<div class="viz-treemap layout-${count}" style="${inlineStyle}">${tilesHtml}</div>`;
    }

    function renderPillBarsViz(q, storeIdx) {
        const items = (q.items || []).filter(i => i.count > 0).sort((a, b) => b.count - a.count);
        if (items.length === 0) return '<div class="demo-empty-msg">ยังไม่มีคำตอบในข้อนี้</div>';

        const shown = items.slice(0, 5);
        const maxVal = Math.max(...shown.map(i => i.count), 1);
        const barColors = ['#6D28D9', '#7C3AED', '#8B5CF6', '#A78BFA', '#B79CF9'];

        const rowsHtml = shown.map((item, idx) => {
            const pctWidth = Math.max(8, Math.round((item.count / maxVal) * 100));
            const color = barColors[idx % barColors.length];
            return `
                <div class="viz-pill-row" onclick="event.stopPropagation(); openDemographicDetailModal(${storeIdx}, ${escJsAttr(item.label)})" title="${esc(item.label)}: ${item.count} คน (${item.percent}%)">
                    <span class="viz-pill-label">${esc(shortJobLabel(item.label))}</span>
                    <div class="viz-pill-track">
                        <div class="viz-pill-fill" style="width:${pctWidth}%; background:${color};"></div>
                    </div>
                    <span class="viz-pill-count">${item.count.toLocaleString()}</span>
                </div>`;
        }).join('');

        return `<div class="viz-pills-list">${rowsHtml}</div>`;
    }

    function renderDotPlotViz(q, storeIdx) {
        const items = (q.items || []).filter(i => i.count > 0).sort((a, b) => b.count - a.count);
        if (items.length === 0) return '<div class="demo-empty-msg">ยังไม่มีคำตอบในข้อนี้</div>';

        const shown = items.slice(0, 5);
        const rawMax = Math.max(...shown.map(i => i.count), 1);

        // Compute clean integer axis ticks
        let step = 1;
        if (rawMax > 40) step = 10;
        else if (rawMax > 20) step = 5;
        else if (rawMax > 10) step = 2;
        const axisMax = Math.max(step, Math.ceil(rawMax / step) * step);

        const ticks = [];
        for (let v = 0; v <= axisMax; v += step) {
            ticks.push(v);
        }

        const rowsHtml = shown.map(item => {
            const pct = Math.min(100, Math.max(0, (item.count / axisMax) * 100));
            return `
                <div class="viz-dot-row" onclick="event.stopPropagation(); openDemographicDetailModal(${storeIdx}, ${escJsAttr(item.label)})" title="${esc(item.label)}: ${item.count} คน (${item.percent}%)">
                    <span class="viz-dot-label">${esc(shortGroupLabel(item.label))}</span>
                    <div class="viz-dot-lane">
                        <div class="viz-dot-line" style="width:${pct.toFixed(2)}%;"></div>
                        <div class="viz-dot-marker" style="left:${pct.toFixed(2)}%;"></div>
                        <span class="viz-dot-val" style="left:${pct.toFixed(2)}%;">${item.count.toLocaleString()}</span>
                    </div>
                </div>`;
        }).join('');

        const axisHtml = ticks.map(t => {
            const pct = (t / axisMax) * 100;
            return `<div class="viz-dot-tick" style="left:${pct.toFixed(2)}%;"><span>${t}</span></div>`;
        }).join('');

        return `
            <div class="viz-dot-plot">
                ${rowsHtml}
                <div class="viz-dot-axis-row">
                    <div></div>
                    <div class="viz-dot-axis">${axisHtml}</div>
                </div>
            </div>`;
    }

    function renderSegmentedViz(q, storeIdx) {
        const items = (q.items || []).filter(i => i.count > 0);
        if (items.length === 0) return '<div class="demo-empty-msg">ยังไม่มีคำตอบในข้อนี้</div>';

        const colors = ['#14B8A6', '#635BFF', '#FACC15', '#A78BFA', '#94A3B8', '#38BDF8', '#FB7185'];
        const total = items.reduce((s, i) => s + i.count, 0) || 1;

        const barSegments = items.map((item, idx) => {
            const w = ((item.count / total) * 100).toFixed(2);
            const color = colors[idx % colors.length];
            return `<div class="viz-seg-slice" style="width:${w}%; background:${color};"
                        onclick="event.stopPropagation(); openDemographicDetailModal(${storeIdx}, ${escJsAttr(item.label)})"
                        title="${esc(item.label)}: ${item.count} คน (${item.percent}%)"></div>`;
        }).join('');

        const chipsHtml = items.map((item, idx) => {
            const color = colors[idx % colors.length];
            return `
                <div class="viz-seg-chip" onclick="event.stopPropagation(); openDemographicDetailModal(${storeIdx}, ${escJsAttr(item.label)})" title="${esc(item.label)}: ${item.count} คน (${item.percent}%)">
                    <div class="viz-seg-chip-left">
                        <span class="viz-seg-dot" style="background:${color};"></span>
                        <span class="viz-seg-name">${esc(item.label)}</span>
                    </div>
                    <div class="viz-seg-nums">
                        <span class="viz-seg-count">${item.count.toLocaleString()}</span>
                        <span class="viz-seg-pct">(${Number(item.percent || 0).toFixed(0)}%)</span>
                    </div>
                </div>`;
        }).join('');

        return `
            <div class="viz-seg-wrap">
                <div class="viz-seg-bar">${barSegments}</div>
                <div class="viz-seg-chips">${chipsHtml}</div>
            </div>`;
    }

    function renderDemographicBentoGrid(gridEl, demoList) {
        if (!gridEl) return;

        const entries = (demoList || []).map((q, origIdx) => ({
            question: q,
            storeIdx: origIdx,
            meta: pickVisualStyle(q, origIdx)
        }));

        const arranged = computeRowSpans(entries);

        gridEl.className = 'demo-bento-grid';
        gridEl.innerHTML = arranged.map(({ question: q, storeIdx, meta, span }) => {
            const nonZeroCount = (q.items || []).filter(i => i.count > 0).length;
            let bodyHtml = '';
            switch (meta.style) {
                case 'donut': bodyHtml = renderDonutViz(q, storeIdx); break;
                case 'column': bodyHtml = renderColumnPeakViz(q, storeIdx); break;
                case 'treemap': bodyHtml = renderTreemapViz(q, storeIdx); break;
                case 'pills': bodyHtml = renderPillBarsViz(q, storeIdx); break;
                case 'dotplot': bodyHtml = renderDotPlotViz(q, storeIdx); break;
                case 'segmented': bodyHtml = renderSegmentedViz(q, storeIdx); break;
                default: bodyHtml = renderPillBarsViz(q, storeIdx);
            }

            const showFooterLink = (meta.tier !== 'compact');
            const footerHtml = showFooterLink
                ? `
                    <div class="demo-bento-foot">
                        <button type="button" class="demo-view-all-link" onclick="event.stopPropagation(); openDemographicDetailModal(${storeIdx})">
                            ดูทั้งหมด (${nonZeroCount} กลุ่ม) <i class="fas fa-arrow-right" style="font-size:0.75rem;"></i>
                        </button>
                        <span class="demo-foot-meta">ผู้ตอบ ${(q.total_answered || 0).toLocaleString()} คน</span>
                    </div>`
                : '';

            return `
                <article class="demo-bento-card span-${span}" onclick="openDemographicDetailModal(${storeIdx})" role="button" tabindex="0"
                         aria-label="ดูรายละเอียด${esc(q.question_text)}"
                         onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openDemographicDetailModal(${storeIdx});}">
                    <div class="demo-bento-head">
                        <h3 class="demo-bento-title" title="${esc(q.question_text)}">
                            <span>${esc(q.question_text)}</span>
                        </h3>
                        ${!showFooterLink ? `<span class="demo-bento-pill">ดูรายละเอียด</span>` : ''}
                    </div>
                    <div class="demo-bento-body">
                        ${bodyHtml}
                    </div>
                    ${footerHtml}
                </article>
            `;
        }).join('');
    }

    global.renderDemographicBentoGrid = renderDemographicBentoGrid;
})(window);

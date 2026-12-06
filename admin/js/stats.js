// Stats JS - Real API Integration

let currentSurveyId = null;
let currentStatsData = null;
let surveyCombobox = null;
let demographicChartInstances = [];
let demographicQuestionsStore = [];
let activeDemographicDetail = null;

document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    setupDialogLightDismissFallback();

    // Check if survey ID is in URL
    const urlParams = new URLSearchParams(window.location.search);
    const urlId = urlParams.get('id');
    if (urlId) {
        currentSurveyId = urlId;
    }

    renderInitialEmptyState();
    loadSurveySelector();
});

function renderInitialEmptyState() {
    const emptyStateContainer = document.getElementById('emptyStatsState');
    if (emptyStateContainer) {
        emptyStateContainer.innerHTML = getEmptyStateHtml({
            icon: 'fas fa-chart-pie',
            title: 'เลือกแบบประเมินเพื่อดูรายงานสถิติ',
            desc: 'กรุณาเลือกแบบประเมินจากแถบด้านบน เพื่อแสดงผลวิเคราะห์คะแนน แผนภูมิ และสรุปข้อมูลสถิติ',
            actionText: 'จัดการแบบประเมิน',
            actionOnClick: "location.href='surveys.html'",
            actionIcon: 'fas fa-clipboard-list'
        });
    }
}

async function loadSurveySelector() {
    const container = document.getElementById('surveyComboboxContainer');
    if (!container) return;

    try {
        const res = await api('../api/surveys.php');
        if (res && res.success && res.data) {
            const surveyOptions = res.data.map(s => ({
                id: s.id,
                title: s.title,
                category: s.category || 'ทั่วไป',
                badge: `${s.response_count || 0} คำตอบ`
            }));

            surveyCombobox = createCombobox({
                container: '#surveyComboboxContainer',
                options: surveyOptions,
                value: currentSurveyId,
                placeholder: '-- เลือกแบบประเมินเพื่อดูรายงานผล --',
                searchPlaceholder: '🔍 พิมพ์ค้นหาชื่อแบบประเมิน...',
                onChange: (selectedId) => {
                    currentSurveyId = selectedId;
                    if (currentSurveyId) {
                        loadSurveyStats(currentSurveyId);
                    } else {
                        hideStatsAndShowEmpty();
                    }
                }
            });

            // Load initial stats if survey ID is preset
            if (currentSurveyId) {
                loadSurveyStats(currentSurveyId);
            }
        }
    } catch (err) {
        console.error('Error loading surveys:', err);
    }
}

function hideStatsAndShowEmpty() {
    const statsArea = document.getElementById('statsArea');
    const emptyState = document.getElementById('emptyStatsState');
    const skeleton = document.getElementById('statsLoadingSkeleton');
    const exportBtn = document.getElementById('exportExcelBtn');
    const exportSpssBtn = document.getElementById('exportSpssBtn');
    const shareBtn = document.getElementById('shareReportBtn');
    const mobileStickyBar = document.getElementById('statsMobileStickyBar');

    if (statsArea) statsArea.style.display = 'none';
    if (skeleton) skeleton.style.display = 'none';
    if (emptyState) {
        emptyState.style.display = 'block';
        renderInitialEmptyState();
    }
    if (exportBtn) exportBtn.disabled = true;
    if (exportSpssBtn) exportSpssBtn.disabled = true;
    if (shareBtn) shareBtn.disabled = true;
    if (mobileStickyBar) mobileStickyBar.classList.remove('is-visible');
}

async function loadSurveyStats(surveyId) {
    const statsArea = document.getElementById('statsArea');
    const emptyState = document.getElementById('emptyStatsState');
    const skeleton = document.getElementById('statsLoadingSkeleton');
    const exportBtn = document.getElementById('exportExcelBtn');
    const exportSpssBtn = document.getElementById('exportSpssBtn');
    const shareBtn = document.getElementById('shareReportBtn');
    const mobileStickyBar = document.getElementById('statsMobileStickyBar');

    if (!statsArea) return;

    // Show loading skeleton
    statsArea.style.display = 'none';
    if (emptyState) emptyState.style.display = 'none';
    if (skeleton) skeleton.style.display = 'block';
    if (exportBtn) exportBtn.disabled = true;
    if (exportSpssBtn) exportSpssBtn.disabled = true;
    if (shareBtn) shareBtn.disabled = true;
    if (mobileStickyBar) mobileStickyBar.classList.remove('is-visible');

    try {
        const res = await api(`../api/stats.php?type=survey&id=${surveyId}`);
        if (skeleton) skeleton.style.display = 'none';

        if (!res || !res.success || !res.data) {
            if (emptyState) {
                emptyState.style.display = 'block';
                emptyState.innerHTML = getEmptyStateHtml({
                    icon: 'fas fa-exclamation-triangle',
                    title: 'ไม่สามารถโหลดข้อมูลสถิติได้',
                    desc: res ? res.message : 'เกิดข้อผิดพลาดในการดึงข้อมูลจากเซิร์ฟเวอร์',
                    actionText: 'ลองใหม่อีกครั้ง',
                    actionOnClick: `loadSurveyStats(${surveyId})`,
                    actionIcon: 'fas fa-sync-alt'
                });
            }
            return;
        }

        currentStatsData = res.data;
        const data = res.data;

        // Check if 0 responses
        if (!data.total_responses || data.total_responses == 0) {
            if (emptyState) {
                emptyState.style.display = 'block';
                emptyState.innerHTML = getEmptyStateHtml({
                    icon: 'fas fa-inbox',
                    title: 'ยังไม่มีผู้ตอบแบบประเมินนี้',
                    desc: 'ยังไม่มีการบันทึกคำตอบสำหรับแบบประเมินนี้ คุณสามารถแชร์ลิงก์หรือ QR Code เพื่อเริ่มเก็บข้อมูลได้',
                    actionText: 'ดูแบบประเมิน / ทำแบบทดสอบ',
                    actionOnClick: `window.open('../survey.html?id=${surveyId}', '_blank')`,
                    actionIcon: 'fas fa-external-link-alt'
                });
            }
            return;
        }

        // Show stats content
        statsArea.style.display = 'block';
        if (exportBtn) exportBtn.disabled = false;
        if (exportSpssBtn) exportSpssBtn.disabled = false;
        if (shareBtn) shareBtn.disabled = false;
        if (mobileStickyBar) mobileStickyBar.classList.add('is-visible');

        // Update overview cards
        const totalEl = document.getElementById('statsTotalResponses');
        const avgEl = document.getElementById('statsAvgRating');
        if (totalEl) totalEl.textContent = (data.total_responses || 0).toLocaleString();
        if (avgEl) avgEl.innerHTML = `${parseFloat(data.avg_rating || 0).toFixed(2)} <span class="stat-unit">/ 5.00</span>`;

        // Find highest/lowest questions
        const questions = data.questions || [];
        if (questions.length > 0) {
            const sorted = [...questions].sort((a, b) => parseFloat(b.avg_rating || 0) - parseFloat(a.avg_rating || 0));
            const highEl = document.getElementById('statsHighest');
            const lowEl = document.getElementById('statsLowest');
            if (highEl) highEl.innerHTML = `${sorted[0].question_text} <strong style="color:var(--success);">(${parseFloat(sorted[0].avg_rating || 0).toFixed(2)})</strong>`;
            if (lowEl) lowEl.innerHTML = `${sorted[sorted.length - 1].question_text} <strong style="color:var(--error);">(${parseFloat(sorted[sorted.length - 1].avg_rating || 0).toFixed(2)})</strong>`;
        }

        // Render charts
        renderDonutChart(data.distribution || {});
        renderBarChart(data.questions || []);
        renderDemographicCharts(data);
        renderQuestionTable(data.questions || []);

    } catch (err) {
        if (skeleton) skeleton.style.display = 'none';
        console.error('Error loading stats:', err);
        if (emptyState) {
            emptyState.style.display = 'block';
            emptyState.innerHTML = getEmptyStateHtml({
                icon: 'fas fa-wifi',
                title: 'เกิดข้อผิดพลาดในการเชื่อมต่อ',
                desc: 'ไม่สามารถติดต่อเซิร์ฟเวอร์ได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต',
                actionText: 'ลองใหม่',
                actionOnClick: `loadSurveyStats(${surveyId})`,
                actionIcon: 'fas fa-redo'
            });
        }
    }
}

function renderDonutChart(distribution) {
    const ctx = document.getElementById('donutChart');
    if (!ctx) return;

    // Destroy existing chart
    if (ctx._chartInstance) ctx._chartInstance.destroy();

    const labels = ['5 ดาว', '4 ดาว', '3 ดาว', '2 ดาว', '1 ดาว'];
    const chartData = [
        distribution['5'] || 0,
        distribution['4'] || 0,
        distribution['3'] || 0,
        distribution['2'] || 0,
        distribution['1'] || 0
    ];

    const chart = new Chart(ctx.getContext('2d'), {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: chartData,
                backgroundColor: ['#10B981', '#34D399', '#FCD34D', '#F87171', '#EF4444'],
                borderWidth: 0,
                cutout: '70%'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom' }
            }
        }
    });
    ctx._chartInstance = chart;
}

function renderBarChart(questions) {
    const ctx = document.getElementById('barChart');
    if (!ctx || !questions || questions.length === 0) return;

    if (ctx._chartInstance) ctx._chartInstance.destroy();

    const labels = questions.map((q, i) => `ข้อ ${i + 1}`);
    const data = questions.map(q => parseFloat(q.avg_rating || 0));

    const chart = new Chart(ctx.getContext('2d'), {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'คะแนนเฉลี่ย',
                data: data,
                backgroundColor: 'rgba(79, 70, 229, 0.8)',
                borderRadius: 6,
                barThickness: 40
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true, max: 5, ticks: { stepSize: 1 } }
            },
            plugins: {
                tooltip: {
                    callbacks: {
                        title: function(tooltipItems) {
                            const idx = tooltipItems[0].dataIndex;
                            return questions[idx].question_text;
                        }
                    }
                }
            }
        }
    });
    ctx._chartInstance = chart;
}

function escapeHtmlText(text) {
    if (text === null || text === undefined) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function setupDialogLightDismissFallback() {
    if ('closedBy' in HTMLDialogElement.prototype) return;
    const outside = (e, dialog) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    document.querySelectorAll('dialog[closedby="any"]').forEach(dialog => {
        let pressedOutside = false;
        dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
        dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e, dialog)) dialog.close(); });
    });
}

function getDemographicMeta(questionText, index) {
    const text = (questionText || '').toLowerCase();
    if (text.includes('เพศ')) {
        return { icon: 'fas fa-venus-mars', color: '#EC4899', barColor: 'rgba(236, 72, 153, 0.82)', chartType: 'pie' };
    }
    if (text.includes('อายุ')) {
        return { icon: 'fas fa-birthday-cake', color: '#10B981', barColor: 'rgba(16, 185, 129, 0.82)', chartType: 'bar', preserveOptionOrder: true };
    }
    if (text.includes('อาชีพ') || text.includes('บทบาท') || text.includes('สถานะ')) {
        return { icon: 'fas fa-user-tag', color: '#F59E0B', barColor: 'rgba(245, 158, 11, 0.85)', chartType: 'bar' };
    }
    if (text.includes('การศึกษา') || text.includes('ระดับชั้น') || text.includes('วุฒิ')) {
        return { icon: 'fas fa-graduation-cap', color: '#8B5CF6', barColor: 'rgba(139, 92, 246, 0.82)', chartType: 'bar', preserveOptionOrder: true };
    }
    if (text.includes('กลุ่มเรียน') || text.includes('ศูนย์') || text.includes('ตำบล') || text.includes('ห้อง') || text.includes('สังกัด')) {
        return { icon: 'fas fa-school', color: '#0284C7', barColor: 'rgba(2, 132, 199, 0.84)', chartType: 'bar' };
    }
    if (text.includes('ฐาน') || text.includes('กิจกรรม') || text.includes('จำนวน')) {
        return { icon: 'fas fa-layer-group', color: '#0D9488', barColor: 'rgba(13, 148, 136, 0.84)', chartType: 'bar', preserveOptionOrder: true };
    }
    const palette = [
        { color: '#4F46E5', barColor: 'rgba(79, 70, 229, 0.82)' },
        { color: '#0284C7', barColor: 'rgba(2, 132, 199, 0.82)' },
        { color: '#10B981', barColor: 'rgba(16, 185, 129, 0.82)' },
        { color: '#F59E0B', barColor: 'rgba(245, 158, 11, 0.82)' },
        { color: '#8B5CF6', barColor: 'rgba(139, 92, 246, 0.82)' },
        { color: '#EC4899', barColor: 'rgba(236, 72, 153, 0.82)' }
    ];
    const picked = palette[index % palette.length];
    return { icon: 'fas fa-chart-pie', color: picked.color, barColor: picked.barColor, chartType: 'bar' };
}

function buildFallbackDemographicQuestions(data) {
    const list = [];
    const pushIfAny = (id, title, rows, key) => {
        if (!Array.isArray(rows) || rows.length === 0) return;
        const total = rows.reduce((acc, r) => acc + parseInt(r.count || 0, 10), 0);
        list.push({
            id,
            section_title: 'ข้อมูลทั่วไปของผู้ตอบแบบประเมิน',
            section_type: 'demographic',
            question_text: title,
            question_type: 'radio',
            total_answered: total,
            options_count: rows.length,
            items: rows.map(r => {
                const c = parseInt(r.count || 0, 10);
                return {
                    label: r[key] || 'ไม่ระบุ',
                    count: c,
                    percent: total > 0 ? Math.round((c / total) * 1000) / 10 : 0,
                    is_defined: true
                };
            })
        });
    };
    pushIfAny('fallback_gender', 'เพศ', data.gender, 'gender');
    pushIfAny('fallback_age', 'อายุ', data.age_range, 'age_range');
    pushIfAny('fallback_role', 'บทบาท', data.role, 'role');
    return list;
}

function truncateChartLabel(str, maxLen = 24) {
    const s = String(str || '');
    return s.length > maxLen ? s.slice(0, maxLen - 1) + '…' : s;
}

function renderDemographicCharts(data) {
    const grid = document.getElementById('demographicsGrid');
    const wrap = document.getElementById('demographicsSectionWrap');
    const headingEl = document.getElementById('demographicsSectionHeading');
    if (!grid) return;

    // Destroy previous chart instances
    demographicChartInstances.forEach(inst => {
        try { inst.destroy(); } catch (_) {}
    });
    demographicChartInstances = [];

    let demoList = Array.isArray(data.demographic_questions) && data.demographic_questions.length > 0
        ? data.demographic_questions
        : buildFallbackDemographicQuestions(data);

    demographicQuestionsStore = demoList;

    if (!demoList || demoList.length === 0) {
        if (wrap) wrap.style.display = 'none';
        grid.innerHTML = '';
        return;
    }

    if (wrap) wrap.style.display = 'block';
    if (headingEl) {
        const firstSectionTitle = demoList[0].section_title || 'ข้อมูลทั่วไปของผู้ตอบแบบประเมิน';
        headingEl.textContent = firstSectionTitle;
    }

    grid.innerHTML = demoList.map((q, idx) => {
        const meta = getDemographicMeta(q.question_text, idx);
        const nonZeroItems = (q.items || []).filter(item => item.count > 0);
        const topItem = [...nonZeroItems].sort((a, b) => b.count - a.count)[0] || null;

        const footerLeft = nonZeroItems.length > 8
            ? `แสดง 8 อันดับแรกจาก <strong>${nonZeroItems.length}</strong> กลุ่ม`
            : `ผู้ตอบ <strong>${q.total_answered || 0}</strong> คน • <strong>${nonZeroItems.length}</strong> กลุ่ม`;
        const footerRight = topItem
            ? `มากสุด: <strong>${escapeHtmlText(truncateChartLabel(topItem.label, 18))} (${topItem.count})</strong>`
            : 'ยังไม่มีข้อมูล';

        return `
            <div class="card demo-chart-card" onclick="openDemographicDetailModal(${idx})" role="button" tabindex="0"
                 aria-label="ดูรายละเอียด${escapeHtmlText(q.question_text)}"
                 onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openDemographicDetailModal(${idx});}">
                <div class="demo-card-header">
                    <h3 class="demo-card-title" title="${escapeHtmlText(q.question_text)}">
                        <i class="${meta.icon}" style="color:${meta.color};"></i>
                        <span>${escapeHtmlText(q.question_text)}</span>
                    </h3>
                    <button type="button" class="demo-detail-btn" onclick="event.stopPropagation(); openDemographicDetailModal(${idx});">
                        <i class="fas fa-list-ul"></i> ดูรายละเอียด
                    </button>
                </div>
                <div class="demo-chart-box">
                    ${nonZeroItems.length > 0
                        ? `<canvas id="demoChart_${idx}" onclick="event.stopPropagation()"></canvas>`
                        : `<div style="height:100%; display:flex; align-items:center; justify-content:center; color:var(--text-light); font-size:0.9rem;">ยังไม่มีคำตอบในข้อนี้</div>`
                    }
                </div>
                <div class="demo-card-footer">
                    <span>${footerLeft}</span>
                    <span>${footerRight}</span>
                </div>
            </div>
        `;
    }).join('');

    // Initialize Chart.js for each demographic question
    demoList.forEach((q, idx) => {
        const canvas = document.getElementById(`demoChart_${idx}`);
        if (!canvas) return;

        const meta = getDemographicMeta(q.question_text, idx);
        let chartItems = (q.items || []).filter(item => item.count > 0);
        if (chartItems.length === 0) return;

        // Sort descending by count for large/unordered lists (like กลุ่มเรียน / อาชีพหลัก),
        // preserve natural scale order for ordered questions (อายุ / ระดับการศึกษา / จำนวนฐาน)
        if (!meta.preserveOptionOrder && meta.chartType === 'bar') {
            chartItems = [...chartItems].sort((a, b) => b.count - a.count);
        }

        // Cap visible bars on card to top 8 so labels stay clean; popup shows all items
        const displayedItems = meta.chartType === 'bar' && chartItems.length > 8
            ? chartItems.slice(0, 8)
            : chartItems;

        const fullLabels = displayedItems.map(item => item.label);
        const shortLabels = displayedItems.map(item => truncateChartLabel(item.label, 22));
        const counts = displayedItems.map(item => item.count);

        const piePalette = ['#4F46E5', '#EC4899', '#10B981', '#F59E0B', '#0284C7', '#8B5CF6', '#94A3B8'];

        const config = meta.chartType === 'pie'
            ? {
                type: 'pie',
                data: {
                    labels: fullLabels,
                    datasets: [{
                        data: counts,
                        backgroundColor: piePalette.slice(0, counts.length),
                        borderWidth: 2,
                        borderColor: '#FFFFFF'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    onClick: (evt, elements) => {
                        if (evt && evt.native) evt.native.stopPropagation();
                        const clickedLabel = elements && elements.length > 0 ? fullLabels[elements[0].index] : null;
                        openDemographicDetailModal(idx, clickedLabel);
                    },
                    plugins: {
                        legend: { position: 'bottom' },
                        tooltip: {
                            callbacks: {
                                label: (ctx) => {
                                    const item = displayedItems[ctx.dataIndex];
                                    return ` ${item.label}: ${item.count} คน (${item.percent}%)`;
                                }
                            }
                        }
                    }
                }
            }
            : {
                type: 'bar',
                data: {
                    labels: shortLabels,
                    datasets: [{
                        label: 'จำนวน (คน)',
                        data: counts,
                        backgroundColor: meta.barColor,
                        borderRadius: 6,
                        maxBarThickness: 22
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    indexAxis: 'y',
                    onClick: (evt, elements) => {
                        if (evt && evt.native) evt.native.stopPropagation();
                        const clickedLabel = elements && elements.length > 0 ? fullLabels[elements[0].index] : null;
                        openDemographicDetailModal(idx, clickedLabel);
                    },
                    scales: {
                        x: {
                            beginAtZero: true,
                            ticks: { precision: 0, stepSize: 1 }
                        },
                        y: {
                            ticks: { autoSkip: false, font: { size: 11 } }
                        }
                    },
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            callbacks: {
                                title: (items) => {
                                    const itemIdx = items[0].dataIndex;
                                    return fullLabels[itemIdx] || '';
                                },
                                label: (ctx) => {
                                    const item = displayedItems[ctx.dataIndex];
                                    return ` จำนวน: ${item.count} คน (${item.percent}%)`;
                                }
                            }
                        }
                    }
                }
            };

        const chart = new Chart(canvas.getContext('2d'), config);
        demographicChartInstances.push(chart);
    });
}

function openDemographicDetailModal(questionIndex, highlightLabel = null) {
    const q = demographicQuestionsStore[questionIndex];
    const dialog = document.getElementById('demographicDetailDialog');
    const titleEl = document.getElementById('demoDialogTitle');
    const subtitleEl = document.getElementById('demoDialogSubtitle');
    const bodyEl = document.getElementById('demoDialogBody');
    if (!q || !dialog || !bodyEl) return;

    const meta = getDemographicMeta(q.question_text, questionIndex);
    activeDemographicDetail = {
        question: q,
        meta: meta,
        highlightLabel: highlightLabel
    };

    if (titleEl) {
        titleEl.innerHTML = `<i class="${meta.icon}" style="color:${meta.color};"></i><span>${escapeHtmlText(q.question_text)}</span>`;
    }
    if (subtitleEl) {
        const totalSurveyResp = currentStatsData ? (currentStatsData.total_responses || 0) : 0;
        subtitleEl.textContent = `${q.section_title || 'ข้อมูลทั่วไป'} • ผู้ตอบข้อนี้ ${q.total_answered || 0} คน${totalSurveyResp ? ` (จากทั้งหมด ${totalSurveyResp} คน)` : ''}`;
    }

    const items = q.items || [];
    const activeItems = items.filter(i => i.count > 0).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'th'));
    const zeroItems = items.filter(i => i.count === 0);
    const topItem = activeItems[0] || null;
    const totalGroupsLabel = q.options_count > 0
        ? `${activeItems.length} / ${Math.max(q.options_count, items.length)} กลุ่ม`
        : `${activeItems.length} กลุ่ม`;

    const showSearch = items.length >= 6;

    bodyEl.innerHTML = `
        <div class="demo-kpi-strip">
            <div class="demo-kpi-tile">
                <div class="demo-kpi-label">ผู้ตอบข้อนี้ทั้งหมด</div>
                <div class="demo-kpi-val" style="color:var(--primary);">${(q.total_answered || 0).toLocaleString()} คน</div>
            </div>
            <div class="demo-kpi-tile">
                <div class="demo-kpi-label">จำนวนกลุ่มที่มีผู้เข้าร่วม</div>
                <div class="demo-kpi-val">${totalGroupsLabel}</div>
            </div>
            <div class="demo-kpi-tile">
                <div class="demo-kpi-label">กลุ่มที่มีผู้เข้าร่วมมากที่สุด</div>
                <div class="demo-kpi-val" style="font-size:0.88rem;">${topItem ? `${escapeHtmlText(topItem.label)} (${topItem.count} คน)` : '-'}</div>
            </div>
        </div>
        ${showSearch ? `
            <div class="demo-search-wrap">
                <i class="fas fa-search"></i>
                <input type="search" id="demoDetailSearchInput" class="form-control" placeholder="พิมพ์ค้นหาชื่อกลุ่ม..." oninput="filterDemographicDetailRows(this.value)">
            </div>
        ` : ''}
        <div id="demoDetailListContainer"></div>
    `;

    renderDemographicDetailRows(activeItems, zeroItems, meta, highlightLabel, '');

    if (!dialog.open) {
        dialog.showModal();
    }

    // Scroll highlighted row into view if user clicked a specific bar/slice
    if (highlightLabel) {
        const hi = bodyEl.querySelector('.demo-breakdown-row.is-highlighted');
        if (hi) hi.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
}

function renderDemographicDetailRows(activeItems, zeroItems, meta, highlightLabel, keyword) {
    const container = document.getElementById('demoDetailListContainer');
    if (!container) return;

    const kw = (keyword || '').trim().toLowerCase();
    const filteredActive = kw ? activeItems.filter(i => i.label.toLowerCase().includes(kw)) : activeItems;
    const filteredZero = kw ? zeroItems.filter(i => i.label.toLowerCase().includes(kw)) : zeroItems;

    const maxCount = activeItems.length > 0 ? Math.max(...activeItems.map(i => i.count)) : 1;

    if (filteredActive.length === 0 && filteredZero.length === 0) {
        container.innerHTML = `<div style="text-align:center; padding:1.5rem; color:var(--text-light);">ไม่พบกลุ่มที่ตรงกับคำค้นหา</div>`;
        return;
    }

    let html = `<div class="demo-breakdown-list">`;
    filteredActive.forEach((item, idx) => {
        const barWidth = maxCount > 0 ? Math.max(4, Math.round((item.count / maxCount) * 100)) : 0;
        const isHighlighted = highlightLabel && item.label === highlightLabel;
        const legacyTag = item.is_defined === false
            ? ' <span style="font-size:0.72rem; color:#64748B; background:#F1F5F9; padding:1px 6px; border-radius:4px; font-weight:500;">ชื่อเดิม</span>'
            : '';
        html += `
            <div class="demo-breakdown-row ${isHighlighted ? 'is-highlighted' : ''}">
                <div class="demo-row-top">
                    <div class="demo-row-name">
                        <span class="demo-rank-badge">${idx + 1}</span>
                        <span>${escapeHtmlText(item.label)}${legacyTag}</span>
                    </div>
                    <div class="demo-row-stats">
                        <span class="demo-count-pill">${item.count.toLocaleString()} คน</span>
                        <span class="demo-pct-text">${Number(item.percent || 0).toFixed(1)}%</span>
                    </div>
                </div>
                <div class="demo-bar-track">
                    <div class="demo-bar-fill" style="width:${barWidth}%; background:${meta.color};"></div>
                </div>
            </div>
        `;
    });

    if (filteredZero.length > 0) {
        html += `<div class="demo-zero-divider"><i class="far fa-circle"></i> กลุ่มที่ยังไม่มีผู้เข้าร่วม (${filteredZero.length} กลุ่ม)</div>`;
        filteredZero.forEach((item) => {
            html += `
                <div class="demo-breakdown-row is-zero">
                    <div class="demo-row-top" style="margin-bottom:0;">
                        <div class="demo-row-name">
                            <span class="demo-rank-badge">-</span>
                            <span>${escapeHtmlText(item.label)}</span>
                        </div>
                        <div class="demo-row-stats">
                            <span class="demo-count-pill">0 คน</span>
                            <span class="demo-pct-text">0.0%</span>
                        </div>
                    </div>
                </div>
            `;
        });
    }

    html += `</div>`;
    container.innerHTML = html;
}

function filterDemographicDetailRows(keyword) {
    if (!activeDemographicDetail) return;
    const items = activeDemographicDetail.question.items || [];
    const activeItems = items.filter(i => i.count > 0).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'th'));
    const zeroItems = items.filter(i => i.count === 0);
    renderDemographicDetailRows(activeItems, zeroItems, activeDemographicDetail.meta, activeDemographicDetail.highlightLabel, keyword);
}

function closeDemographicDetailModal() {
    const dialog = document.getElementById('demographicDetailDialog');
    if (dialog && dialog.open) {
        dialog.close();
    }
}

function copyCurrentDemographicSummary() {
    if (!activeDemographicDetail) return;
    const q = activeDemographicDetail.question;
    const items = q.items || [];
    const activeItems = items.filter(i => i.count > 0).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'th'));
    const zeroItems = items.filter(i => i.count === 0);

    const lines = [
        `สรุปข้อมูล: ${q.question_text} (ผู้ตอบทั้งหมด ${q.total_answered || 0} คน)`
    ];
    activeItems.forEach((item, idx) => {
        lines.push(`${idx + 1}. ${item.label}: ${item.count} คน (${Number(item.percent || 0).toFixed(1)}%)`);
    });
    if (zeroItems.length > 0) {
        lines.push(`--- ยังไม่มีผู้เข้าร่วม (${zeroItems.length} กลุ่ม) ---`);
        zeroItems.forEach(item => {
            lines.push(`- ${item.label}: 0 คน`);
        });
    }

    const summaryText = lines.join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(summaryText)
            .then(() => showToast('คัดลอกสรุปจำนวนรายกลุ่มเรียบร้อยแล้ว', 'success'))
            .catch(() => showToast('ไม่สามารถคัดลอกข้อความได้', 'error'));
    } else {
        prompt('คัดลอกข้อความสรุปด้านล่างนี้:', summaryText);
    }
}

function renderQuestionTable(questions) {
    const tbody = document.getElementById('questionStatsTable');
    if (!tbody || !questions) return;

    tbody.innerHTML = questions.map((q, i) => `
        <tr>
            <td style="text-align:center;">${i + 1}</td>
            <td>${q.question_text}</td>
            <td style="text-align:center; font-weight:600;">${parseFloat(q.avg_rating || 0).toFixed(2)}</td>
            <td style="text-align:center;">${q.min_rating || '-'}</td>
            <td style="text-align:center;">${q.max_rating || '-'}</td>
            <td style="text-align:center;">${parseFloat(q.std_dev || 0).toFixed(2)}</td>
            <td style="text-align:center;">${q.count || 0}</td>
        </tr>
    `).join('');
}

function getPublicReportUrl() {
    if (!currentSurveyId || !currentStatsData || !currentStatsData.share_token) return '';
    const baseUrl = window.location.origin + window.location.pathname.replace(/\/admin\/.*$/, '');
    return `${baseUrl}/report.html?id=${encodeURIComponent(currentSurveyId)}&token=${encodeURIComponent(currentStatsData.share_token)}`;
}

function openShareReportModal() {
    const shareUrl = getPublicReportUrl();
    if (!shareUrl) {
        showToast('กรุณาเลือกแบบประเมินก่อนแชร์รายงาน', 'warning');
        return;
    }

    const dialog = document.getElementById('shareReportDialog');
    const titleEl = document.getElementById('shareReportSurveyTitle');
    const urlInput = document.getElementById('shareReportUrlInput');
    const openLink = document.getElementById('openPublicReportLink');
    const qrBox = document.getElementById('shareReportQrBox');

    if (titleEl) {
        titleEl.textContent = (currentStatsData.survey && currentStatsData.survey.title) || `แบบประเมิน #${currentSurveyId}`;
    }
    if (urlInput) urlInput.value = shareUrl;
    if (openLink) openLink.href = shareUrl;

    if (qrBox) {
        qrBox.innerHTML = '';
        if (typeof QRCode !== 'undefined') {
            new QRCode(qrBox, {
                text: shareUrl,
                width: 200,
                height: 200,
                colorDark: '#1E293B',
                colorLight: '#FFFFFF',
                correctLevel: QRCode.CorrectLevel.M
            });
        } else {
            const img = document.createElement('img');
            img.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(shareUrl)}`;
            img.alt = 'QR Code รายงานผล';
            img.style.width = '200px';
            img.style.height = '200px';
            qrBox.appendChild(img);
        }
    }

    if (dialog && !dialog.open) {
        dialog.showModal();
    }
}

function closeShareReportModal() {
    const dialog = document.getElementById('shareReportDialog');
    if (dialog && dialog.open) {
        dialog.close();
    }
}

function copyShareReportUrl() {
    const shareUrl = getPublicReportUrl();
    if (!shareUrl) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(shareUrl)
            .then(() => showToast('คัดลอกลิงก์รายงานเรียบร้อยแล้ว', 'success'))
            .catch(() => prompt('คัดลอกลิงก์รายงานด้านล่างนี้:', shareUrl));
    } else {
        prompt('คัดลอกลิงก์รายงานด้านล่างนี้:', shareUrl);
    }
}

function downloadShareReportQr() {
    const qrBox = document.getElementById('shareReportQrBox');
    if (!qrBox) return;
    const canvas = qrBox.querySelector('canvas');
    const img = qrBox.querySelector('img');
    const dataUrl = canvas ? canvas.toDataURL('image/png') : (img ? img.src : '');
    if (!dataUrl) {
        showToast('ไม่สามารถดาวน์โหลด QR Code ได้', 'error');
        return;
    }
    const surveyTitle = (currentStatsData && currentStatsData.survey && currentStatsData.survey.title) || `report_${currentSurveyId}`;
    const link = document.createElement('a');
    link.download = `QR_Report_${surveyTitle.replace(/[^a-zA-Z0-9ก-๙]/g, '_').slice(0, 50)}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast('ดาวน์โหลด QR Code รายงานผลสำเร็จ', 'success');
}

async function exportToSpss() {
    if (!currentSurveyId) {
        showToast('กรุณาเลือกแบบประเมินก่อน', 'warning');
        return;
    }

    const buttons = [
        document.getElementById('exportSpssBtn'),
        document.getElementById('mobileSpssExportBtn')
    ].filter(Boolean);
    const originalContent = buttons.map(button => button.innerHTML);

    try {
        buttons.forEach(button => {
            button.disabled = true;
            button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> <span>กำลังสร้าง...</span>';
        });
        showToast('กำลังสร้างไฟล์ SPSS พร้อมป้ายกำกับตัวแปร...', 'info');

        const response = await fetch(`../api/spss_export.php?id=${encodeURIComponent(currentSurveyId)}`, {
            credentials: 'same-origin'
        });
        if (!response.ok) {
            let message = 'ไม่สามารถสร้างไฟล์ SPSS ได้';
            try {
                const errorData = await response.json();
                message = errorData.message || message;
            } catch (_) {
                // ใช้ข้อความมาตรฐานเมื่อเซิร์ฟเวอร์ไม่ได้ตอบกลับเป็น JSON
            }
            throw new Error(message);
        }

        const blob = await response.blob();
        if (blob.size === 0) {
            throw new Error('ไฟล์ SPSS ที่สร้างไม่มีข้อมูล');
        }

        let fileName = `SPSS_Survey_${currentSurveyId}_${new Date().toISOString().slice(0, 10)}.sav`;
        const disposition = response.headers.get('Content-Disposition') || '';
        const utf8Name = disposition.match(/filename\*=UTF-8''([^;]+)/i);
        if (utf8Name) {
            fileName = decodeURIComponent(utf8Name[1]);
        }

        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        showToast('ส่งออกไฟล์ SPSS (.sav) สำเร็จ พร้อมนำไปวิเคราะห์ต่อ', 'success');
    } catch (error) {
        console.error('SPSS export error:', error);
        showToast(error.message || 'เกิดข้อผิดพลาดในการส่งออก SPSS', 'error');
    } finally {
        buttons.forEach((button, index) => {
            button.disabled = false;
            button.innerHTML = originalContent[index];
        });
    }
}

async function exportToExcel() {
    if (!currentSurveyId) {
        showToast('กรุณาเลือกแบบประเมินก่อน', 'warning');
        return;
    }

    try {
        showToast('กำลังเตรียมข้อมูลสำหรับส่งออก...', 'info');

        const res = await api(`../api/stats.php?type=export&id=${currentSurveyId}`);
        if (!res || !res.success) {
            showToast('ไม่สามารถโหลดข้อมูลได้', 'error');
            return;
        }

        const exportData = res.data;
        const wb = XLSX.utils.book_new();

        // Sheet 1: Summary
        const summaryRows = [
            ['รายงานผลสถิติแบบประเมิน'],
            ['ชื่อแบบประเมิน', exportData.survey],
            ['จำนวนผู้ตอบ', (exportData.data || []).length + ' คน'],
            [],
            ['ลำดับ', 'หัวข้อ', 'คะแนนเฉลี่ย', 'ต่ำสุด', 'สูงสุด', 'จำนวน']
        ];
        (exportData.summary || []).forEach((s, i) => {
            summaryRows.push([i + 1, s.question, s.avg, s.min, s.max, s.count]);
        });
        const ws_summary = XLSX.utils.aoa_to_sheet(summaryRows);
        XLSX.utils.book_append_sheet(wb, ws_summary, 'สรุปผล');

        // Sheet 2: Raw Data
        if (exportData.data && exportData.data.length > 0) {
            const ws_data = XLSX.utils.json_to_sheet(exportData.data);
            XLSX.utils.book_append_sheet(wb, ws_data, 'ข้อมูลดิบ');
        }

        // Sheet 3: Statistics (from current stats data)
        if (currentStatsData && currentStatsData.questions) {
            const statsRows = [
                ['ข้อ', 'หัวข้อ', 'คะแนนเฉลี่ย', 'ต่ำสุด', 'สูงสุด', 'S.D.', 'จำนวน']
            ];
            currentStatsData.questions.forEach((q, i) => {
                statsRows.push([
                    i + 1,
                    q.question_text,
                    parseFloat(q.avg_rating || 0).toFixed(2),
                    q.min_rating || '',
                    q.max_rating || '',
                    parseFloat(q.std_dev || 0).toFixed(2),
                    q.count || 0
                ]);
            });
            const ws_stats = XLSX.utils.aoa_to_sheet(statsRows);
            XLSX.utils.book_append_sheet(wb, ws_stats, 'สถิติรายข้อ');
        }

        // Generate and download file
        const fileName = `รายงานผล_${exportData.survey || 'survey'}_${new Date().toISOString().slice(0, 10)}.xlsx`;
        XLSX.writeFile(wb, fileName);
        showToast('ส่งออกไฟล์ Excel สำเร็จ', 'success');

    } catch (error) {
        console.error('Export error:', error);
        showToast('เกิดข้อผิดพลาดในการส่งออกไฟล์', 'error');
    }
}

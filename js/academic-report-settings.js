// Shared settings and document details for the academic report preview and exports.
(function (global) {
    'use strict';

    const GLOBAL_PREFS_KEY = 'feedback_academic_report_prefs_v1';
    const dateFormatter = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit'
    });

    function today() {
        const date = Object.fromEntries(dateFormatter.formatToParts().map(part => [part.type, part.value]));
        return [date.year, date.month, date.day].join('-');
    }

    const DEFAULT_PREFS = {
        theme: 'navy', // 'navy' | 'mono' | 'indigo'
        rubric: 'boonchom', // 'standard_50' | 'boonchom' | 'best'
        numeralMode: 'arabic', // 'arabic' | 'thai'
        orgName: '',
        deptName: '',
        fiscalYear: String(Number(today().slice(0, 4)) + 543),
        logoDataUrl: '',
        showCover: true,
        showExecutiveSummary: true,
        showMethodology: true,
        showDemographics: true,
        showDemographicCharts: true,
        showZeroDemographics: false,
        showSatisfactionTable: true,
        showExtraStatCols: false,
        showSatisfactionCharts: true,
        showComments: true,
        filterTrivialComments: true,
        showConclusion: true,
        showSignoff: true,
        signoffCols: '2',
        signer1Role: 'ผู้จัดทำรายงาน',
        signer1Name: '',
        signer1Position: '',
        signer2Role: 'ผู้ตรวจสอบ / ผู้อนุมัติ',
        signer2Name: '',
        signer2Position: '',
        signer3Role: 'ผู้อำนวยการ',
        signer3Name: '',
        signer3Position: ''
    };

    const DEFAULT_OVERRIDES = {
        customTitle: '',
        docCode: '',
        objective: '',
        customDiscussion: '',
        description: '',
        author: '',
        reportDate: '',
        fileName: '',
        sections: []
    };

    function defaults() {
        return { prefs: { ...DEFAULT_PREFS }, overrides: { ...DEFAULT_OVERRIDES, sections: [] } };
    }

    function surveyKey(surveyId) {
        return `feedback_academic_report_survey_${surveyId}_v1`;
    }

    function readSettings(key) {
        try {
            return JSON.parse(localStorage.getItem(key));
        } catch (_) {
            return null;
        }
    }

    function load(surveyId) {
        const settings = defaults();
        Object.assign(settings.prefs, readSettings(GLOBAL_PREFS_KEY));
        if (surveyId) Object.assign(settings.overrides, readSettings(surveyKey(surveyId)));
        settings.overrides.sections = Array.isArray(settings.overrides.sections)
            ? settings.overrides.sections.filter(section => section && typeof section === 'object').map(section => ({
                title: String(section.title ?? ''),
                body: String(section.body ?? '')
            }))
            : [];
        return settings;
    }

    function save(surveyId, settings, changed) {
        try {
            for (const entry of changed) {
                const key = entry === 'prefs' ? GLOBAL_PREFS_KEY : surveyKey(surveyId);
                localStorage.setItem(key, JSON.stringify(settings[entry]));
            }
            return true;
        } catch (_) {
            return false;
        }
    }

    function paragraphs(value) {
        return String(value ?? '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
    }

    function safeFileName(value, maxLength = 80) {
        const clean = String(value ?? '')
            .replace(/[\\/:*?"<>|\u0000-\u001F\u007F]/g, '')
            .trim()
            .replace(/\.(pdf|docx)$/i, '')
            .replace(/^[.\s]+|[.\s]+$/g, '');
        return Array.from(clean).slice(0, maxLength).join('').replace(/[.\s]+$/g, '');
    }

    function documentDetails(survey, overrides) {
        const title = String(overrides.customTitle ?? '').trim() || survey.title || 'รายงานผลการประเมินความพึงพอใจ';
        const exportDate = today();
        const candidate = String(overrides.reportDate ?? '');
        const parsedDate = new Date(candidate + 'T00:00:00Z');
        const validDate = /^\d{4}-\d{2}-\d{2}$/.test(candidate) && !Number.isNaN(parsedDate.getTime())
            && parsedDate.toISOString().startsWith(candidate + 'T');
        const sections = (Array.isArray(overrides.sections) ? overrides.sections : []).map(section => ({
            title: String(section?.title ?? '').trim(),
            paragraphs: paragraphs(section?.body)
        })).filter(section => section.title || section.paragraphs.length > 0);

        return {
            title,
            description: String(overrides.description ?? '').trim() || String(survey.description ?? '').trim(),
            author: String(overrides.author ?? '').trim(),
            reportDate: validDate ? candidate : exportDate,
            exportDate,
            fileName: safeFileName(overrides.fileName) || `รายงานผลเชิงวิชาการ_${safeFileName(title, 50).replace(/\s+/g, '_') || 'รายงาน'}_${exportDate}`,
            sections
        };
    }

    function ratingChartPages(ratedQuestions) {
        const rowsPerPage = 18;
        const pages = [];
        for (let offset = 0; offset < ratedQuestions.length; offset += rowsPerPage) {
            pages.push({ rows: ratedQuestions.slice(offset, offset + rowsPerPage), offset });
        }
        return pages;
    }

    global.AcademicReportSettings = { defaults, load, save, documentDetails, ratingChartPages };
})(window);

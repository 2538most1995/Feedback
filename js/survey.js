// Public & Preview Survey Form Handler
// /Applications/MAMP/htdocs/Feedback/js/survey.js

document.addEventListener('DOMContentLoaded', () => {
    const urlParams = new URLSearchParams(window.location.search);
    const surveyId = urlParams.get('id');
    const isPreview = urlParams.get('preview') === '1';
    const previewTemplateParam = isPreview ? (urlParams.get('template') || '') : '';

    const loading = document.getElementById('loading');
    const surveyContainer = document.getElementById('surveyContainer');
    const formContent = document.getElementById('formContent');
    const surveyTitle = document.getElementById('surveyTitle');
    const surveyDesc = document.getElementById('surveyDesc');
    const surveyCategory = document.getElementById('surveyCategory');
    const surveyForm = document.getElementById('surveyForm');
    const thankYou = document.getElementById('thankYou');
    const previewBanner = document.getElementById('previewBanner');
    const previewStatusTag = document.getElementById('previewStatusTag');
    const adminReturnBtn = document.getElementById('adminReturnBtn');

    let surveyData = null;
    let currentCertificateAsset = null;

    if (isPreview && previewBanner) {
        previewBanner.classList.remove('hidden');
        if (adminReturnBtn) adminReturnBtn.style.display = 'inline-flex';
    }

    if (!surveyId) {
        window.location.href = 'index.html';
        return;
    }

    const fetchSurvey = async () => {
        if (loading) loading.classList.remove('hidden');
        if (surveyContainer) surveyContainer.classList.add('hidden');

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15000);
        try {
            const previewQuery = isPreview ? '&preview=1' : '';
            const res = await fetch(`api/surveys.php?id=${encodeURIComponent(surveyId)}&public=1${previewQuery}`, {
                credentials: 'include',
                signal: controller.signal
            });

            const json = await res.json();

            if (!res.ok || !json.success) {
                const err = new Error(json.message || 'ไม่พบแบบประเมินที่ระบุ');
                err.httpStatus = res.status;
                err.surveyMeta = json.data || null;
                throw err;
            }

            surveyData = json.data;
            if (isPreview && previewStatusTag) {
                const statusLabels = {
                    published: 'เปิดรับประเมินอยู่',
                    closed: 'ปิดรับประเมินอยู่',
                    draft: 'แบบร่าง (ยังไม่เปิดรับ)'
                };
                previewStatusTag.textContent = `• สถานะปัจจุบัน: ${statusLabels[surveyData.status] || surveyData.status}`;
            }
            renderForm(surveyData);

            if (surveyContainer) surveyContainer.classList.remove('hidden');
        } catch (error) {
            const meta = error && error.surveyMeta ? error.surveyMeta : null;
            const isClosedOrDraft = error && error.httpStatus === 403;
            if (!isClosedOrDraft) {
                console.error('Error fetching survey:', error);
            }
            if (surveyContainer) surveyContainer.classList.remove('hidden');

            if (surveyCategory) {
                surveyCategory.textContent = (meta && meta.category) ? meta.category : 'แจ้งเตือน';
            }
            if (surveyTitle) {
                surveyTitle.textContent = (meta && meta.title) ? meta.title : 'ไม่สามารถเปิดแบบประเมินได้';
            }
            if (surveyDesc) surveyDesc.textContent = '';

            const closedIcon = (meta && meta.status === 'closed') ? 'fa-lock' : (isClosedOrDraft ? 'fa-clock' : 'fa-exclamation-triangle');
            const closedHeading = error.message || 'ไม่สามารถเปิดแบบประเมินได้';
            const closedSub = (meta && meta.status === 'closed')
                ? 'ขณะนี้แบบประเมินได้ปิดรับข้อมูลเรียบร้อยแล้ว ขอบคุณที่ให้ความสนใจ'
                : (isClosedOrDraft
                    ? 'แบบประเมินนี้ยังไม่เปิดให้ทำในขณะนี้ กรุณาตรวจสอบอีกครั้งภายหลัง'
                    : 'กรุณาตรวจสอบลิงก์อีกครั้ง หรือลองรีเฟรชหน้านี้ใหม่');

            if (formContent) {
                formContent.innerHTML = `
                    <div class="closed-survey-card" role="status">
                        <div class="closed-survey-icon ${isClosedOrDraft ? 'is-closed' : 'is-error'}" aria-hidden="true">
                            <i class="fas ${closedIcon}"></i>
                        </div>
                        <h3>${escapeHtml(closedHeading)}</h3>
                        <p>${escapeHtml(closedSub)}</p>
                        <div class="closed-survey-actions">
                            ${!isClosedOrDraft ? `<button type="button" class="btn btn-primary" onclick="window.location.reload()"><i class="fas fa-redo"></i> ลองใหม่อีกครั้ง</button>` : ''}
                            ${isPreview ? `<a href="admin/surveys.html" class="btn btn-outline" style="display:inline-flex;">กลับหน้าจัดการแบบประเมิน</a>` : ''}
                        </div>
                    </div>`;
                const submitBtn = surveyForm ? surveyForm.querySelector('button[type="submit"]') : null;
                if (submitBtn) submitBtn.style.display = 'none';
            }
        } finally {
            clearTimeout(timer);
            if (loading) loading.classList.add('hidden');
        }
    };

    const renderForm = (data) => {
        if (!data) return;
        if (surveyTitle) surveyTitle.textContent = data.title || 'แบบประเมินความพึงพอใจ';
        if (surveyDesc) surveyDesc.textContent = data.description || '';
        if (surveyCategory) surveyCategory.textContent = data.category || 'ทั่วไป';

        let html = '';
        const sections = data.sections || [];

        if (sections.length === 0) {
            formContent.innerHTML = '<div style="text-align:center; padding:2rem; color:#64748B;">แบบประเมินนี้ยังไม่มีคำถาม</div>';
            return;
        }

        sections.forEach((section, sIdx) => {
            const sectionType = section.section_type || 'rating';
            const sectionNum = sIdx + 1;
            const questions = section.questions || [];
            let questionIndex = 1; // Reset to 1 for every section

            html += `
                <section class="survey-section ${sectionType}" style="margin-bottom: 24px; background: white; border-radius: 12px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.04); border: 1px solid var(--border);">
                    <h3 style="margin-bottom: 16px; padding-bottom: 12px; border-bottom: 1px solid var(--border); color: var(--primary-dark); font-size: 1.15rem; display: flex; align-items: center; gap: 8px;">
                        <i class="fas fa-list-check" style="color: var(--primary);"></i>
                        ${escapeHtml(section.title || 'ส่วนที่ ' + sectionNum)}
                    </h3>
                    <div class="section-content">
            `;

            if (questions.length === 0) {
                html += '<p style="color: var(--text-secondary); font-size: 0.9rem;">(ไม่มีคำถามในส่วนนี้)</p>';
            }

            questions.forEach((q) => {
                const qType = q.question_type || 'rating';
                const isRequired = q.is_required ? true : false;
                const reqStar = isRequired ? '<span class="required-badge" title="จำเป็นต้องตอบ">*</span>' : '';
                const questionDescription = q.question_description || q.description || '';
                const descriptionHtml = questionDescription
                    ? `<p class="question-description" style="margin: -6px 0 12px; color: var(--text-secondary); font-size: 0.9rem; line-height: 1.55;">${escapeHtml(questionDescription)}</p>`
                    : '';
                
                let options = [];
                if (Array.isArray(q.options)) {
                    options = q.options;
                } else if (q.options_json) {
                    try {
                        const parsed = JSON.parse(q.options_json);
                        options = Array.isArray(parsed) ? parsed : [];
                    } catch (e) {
                        options = [];
                    }
                }

                html += `<div class="question-block" style="margin-bottom: 1.75rem;" id="qb_${q.id}">`;

                if (qType === 'rating') {
                    const activeRatingTemplate = (
                        previewTemplateParam &&
                        typeof RatingTemplates !== 'undefined' &&
                        RatingTemplates.isValid(previewTemplateParam)
                    )
                        ? previewTemplateParam
                        : (data.rating_template || 'emoji-classic');

                    const ratingWidgetHtml = (typeof RatingTemplates !== 'undefined')
                        ? RatingTemplates.render(activeRatingTemplate, {
                            name: `q_${q.id}`,
                            questionId: q.id,
                            required: isRequired
                        })
                        : `
                            <div class="emoji-rating">
                                <label><input type="radio" name="q_${q.id}" value="5" ${isRequired ? 'required' : ''}><span class="emoji">😍</span><span class="rating-num">5</span><span class="rating-text">มากที่สุด</span></label>
                                <label><input type="radio" name="q_${q.id}" value="4"><span class="emoji">😊</span><span class="rating-num">4</span><span class="rating-text">มาก</span></label>
                                <label><input type="radio" name="q_${q.id}" value="3"><span class="emoji">😐</span><span class="rating-num">3</span><span class="rating-text">ปานกลาง</span></label>
                                <label><input type="radio" name="q_${q.id}" value="2"><span class="emoji">🙁</span><span class="rating-num">2</span><span class="rating-text">น้อย</span></label>
                                <label><input type="radio" name="q_${q.id}" value="1"><span class="emoji">😡</span><span class="rating-num">1</span><span class="rating-text">น้อยที่สุด</span></label>
                            </div>
                        `;

                    html += `
                        <div class="rating-question" style="margin-bottom: 0.5rem;">
                            <fieldset class="rt-fieldset">
                                <legend class="rt-legend">
                                    ${questionIndex}. ${escapeHtml(q.question_text)} ${reqStar}
                                </legend>
                                ${descriptionHtml}
                                ${ratingWidgetHtml}
                            </fieldset>
                        </div>
                    `;
                } else if (qType === 'radio') {
                    html += `
                        <div style="margin-bottom: 0.5rem;">
                            <p style="font-weight: 600; font-size: 1rem; margin-bottom: 10px; color: var(--text);">
                                ${questionIndex}. ${escapeHtml(q.question_text)} ${reqStar}
                            </p>
                            ${descriptionHtml}
                            <div class="radio-group">
                    `;
                    options.forEach((opt) => {
                        html += `
                            <label class="radio-label">
                                <input type="radio" name="q_${q.id}" value="${escapeHtmlAttr(opt)}" ${isRequired ? 'required' : ''}>
                                <span>${escapeHtml(opt)}</span>
                            </label>
                        `;
                    });
                    html += `</div></div>`;
                } else if (qType === 'dropdown') {
                    const inputId = `q_input_${q.id}`;
                    html += `
                        <div style="margin-bottom: 0.5rem;">
                            <label for="${inputId}" style="display: block; font-weight: 600; font-size: 1rem; margin-bottom: 10px; color: var(--text);">
                                ${questionIndex}. ${escapeHtml(q.question_text)} ${reqStar}
                            </label>
                            ${descriptionHtml}
                            <select id="${inputId}" class="form-control" name="q_${q.id}" style="width: 100%; border-radius: 8px; padding: 11px 12px;" ${isRequired ? 'required' : ''}>
                                <option value="">-- กรุณาเลือก --</option>
                                ${options.map(opt => `<option value="${escapeHtmlAttr(opt)}">${escapeHtml(opt)}</option>`).join('')}
                            </select>
                        </div>
                    `;
                } else if (qType === 'checkbox') {
                    html += `
                        <div style="margin-bottom: 0.5rem;">
                            <p style="font-weight: 600; font-size: 1rem; margin-bottom: 10px; color: var(--text);">
                                ${questionIndex}. ${escapeHtml(q.question_text)} ${reqStar} 
                                <span style="font-weight: normal; font-size: 0.8rem; color: var(--text-secondary);">(เลือกได้มากกว่า 1 ข้อ)</span>
                            </p>
                            ${descriptionHtml}
                            <div class="checkbox-group">
                    `;
                    options.forEach((opt) => {
                        html += `
                            <label class="checkbox-label">
                                <input type="checkbox" name="q_${q.id}[]" value="${escapeHtmlAttr(opt)}">
                                <span>${escapeHtml(opt)}</span>
                            </label>
                        `;
                    });
                    html += `</div></div>`;
                } else if (qType === 'text') {
                    const inputId = `q_input_${q.id}`;
                    html += `
                        <div style="margin-bottom: 0.5rem;">
                            <label for="${inputId}" style="display: block; font-weight: 600; font-size: 1rem; margin-bottom: 8px; color: var(--text);">
                                <i class="fas fa-comment-dots" aria-hidden="true" style="color:var(--primary); margin-right:6px;"></i>
                                ${questionIndex}. ${escapeHtml(q.question_text)} ${reqStar}
                            </label>
                            ${descriptionHtml}
                            <textarea id="${inputId}" class="form-control" name="q_${q.id}" rows="3" placeholder="พิมพ์คำตอบหรือข้อเสนอแนะที่นี่..." style="width: 100%; border-radius: 8px; padding: 10px 12px;" ${isRequired ? 'required' : ''}></textarea>
                        </div>
                    `;
                }

                html += `</div>`;
                questionIndex++;
            });

            html += `</div></section>`;
        });

        formContent.innerHTML = html;

        // Bind interactive rating template effects + smooth auto-scroll on select
        const scrollToNextQuestion = (e) => {
            const currentBlock = e.target.closest('.question-block');
            if (currentBlock && currentBlock.nextElementSibling) {
                setTimeout(() => {
                    currentBlock.nextElementSibling.scrollIntoView({ behavior: 'smooth', block: 'center' });
                }, 250);
            }
        };

        const draftKey = `survey_draft_${surveyId}`;
        const saveDraftToSession = () => {
            try {
                const draft = {};
                const fd = new FormData(surveyForm);
                for (const [k, v] of fd.entries()) {
                    if (k.endsWith('[]')) {
                        if (!Array.isArray(draft[k])) draft[k] = [];
                        draft[k].push(v);
                    } else {
                        draft[k] = v;
                    }
                }
                sessionStorage.setItem(draftKey, JSON.stringify(draft));
            } catch (_) {}
        };
        const restoreDraftFromSession = () => {
            try {
                const raw = sessionStorage.getItem(draftKey);
                if (!raw) return;
                const draft = JSON.parse(raw);
                Object.entries(draft).forEach(([k, v]) => {
                    if (k.endsWith('[]') && Array.isArray(v)) {
                        surveyForm.querySelectorAll(`input[type="checkbox"][name="${CSS.escape(k)}"]`).forEach(cb => {
                            cb.checked = v.includes(cb.value);
                        });
                    } else {
                        const radios = surveyForm.querySelectorAll(`input[type="radio"][name="${CSS.escape(k)}"]`);
                        if (radios.length > 0) {
                            radios.forEach(r => { if (r.value === String(v)) r.checked = true; });
                        } else {
                            const field = surveyForm.querySelector(`[name="${CSS.escape(k)}"]`);
                            if (field) field.value = v;
                        }
                    }
                });
            } catch (_) {}
        };
        if (surveyForm) {
            restoreDraftFromSession();
            surveyForm.addEventListener('change', saveDraftToSession);
            surveyForm.addEventListener('input', saveDraftToSession);
        }

        if (typeof RatingTemplates !== 'undefined') {
            RatingTemplates.bindInteractions(formContent, {
                onSelect: scrollToNextQuestion
            });
        } else {
            const emojiInputs = formContent.querySelectorAll('.emoji-rating input[type="radio"]');
            emojiInputs.forEach(input => {
                input.addEventListener('change', scrollToNextQuestion);
            });
        }
    };

    if (surveyForm) {
        surveyForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            if (!surveyForm.checkValidity()) {
                surveyForm.classList.add('shake');
                setTimeout(() => surveyForm.classList.remove('shake'), 400);

                const firstInvalid = surveyForm.querySelector(':invalid');
                if (firstInvalid) {
                    firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    firstInvalid.focus();
                }
                return;
            }

            const formData = new FormData(surveyForm);
            const answers = [];
            let gender = '';
            let ageRange = '';
            let role = '';
            let respondentName = '';

            if (surveyData && surveyData.sections) {
                surveyData.sections.forEach(section => {
                    (section.questions || []).forEach(q => {
                        const qType = q.question_type || 'rating';
                        const fieldName = `q_${q.id}`;
                        const qText = (q.question_text || '').toLowerCase();

                        if (qType === 'checkbox') {
                            const values = formData.getAll(`${fieldName}[]`);
                            if (values.length > 0) {
                                answers.push({
                                    question_id: q.id,
                                    rating_value: null,
                                    text_value: values.join(', ')
                                });
                            }
                        } else if (qType === 'radio' || qType === 'dropdown' || qType === 'rating' || qType === 'text') {
                            const val = formData.get(fieldName);
                            if (val !== null && val !== '') {
                                if (qType === 'rating') {
                                    answers.push({
                                        question_id: q.id,
                                        rating_value: parseInt(val),
                                        text_value: null
                                    });
                                } else {
                                    answers.push({
                                        question_id: q.id,
                                        rating_value: null,
                                        text_value: val
                                    });

                                    // Extract demographic name / gender / age / role
                                    if (qText.includes('ชื่อ') || qText.includes('นามสกุล') || qText.includes('ผู้ประเมิน')) {
                                        respondentName = val;
                                    }
                                    if (qText.includes('เพศ') && !gender) {
                                        gender = val;
                                    }
                                    if (qText.includes('อายุ') && !ageRange) {
                                        ageRange = val;
                                    }
                                    if ((qText.includes('สถานะ') || qText.includes('ตำแหน่ง') || qText.includes('อาชีพ')) && !role) {
                                        role = val;
                                    }
                                }
                            }
                        }
                    });
                });
            }

            const payload = {
                survey_id: parseInt(surveyId),
                is_preview: isPreview,
                respondent_name: respondentName || null,
                gender: gender,
                age_range: ageRange,
                role: role,
                answers: answers
            };

            const submitBtn = surveyForm.querySelector('button[type="submit"]');
            const submitController = new AbortController();
            const submitTimer = setTimeout(() => submitController.abort(), 15000);

            try {
                if (submitBtn) {
                    submitBtn.disabled = true;
                    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin" aria-hidden="true"></i> กำลังส่งแบบประเมิน...';
                }

                const res = await fetch('api/responses.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    credentials: 'include',
                    signal: submitController.signal,
                    body: JSON.stringify(payload)
                });

                const json = await res.json();

                if (json.success) {
                    try { sessionStorage.removeItem(`survey_draft_${surveyId}`); } catch (_) {}
                    surveyContainer.classList.add('hidden');
                    thankYou.classList.remove('hidden');
                    window.scrollTo({ top: 0, behavior: 'smooth' });

                    // Check if this survey has certificate enabled
                    checkAndSetupCertificate(parseInt(surveyId), respondentName || '');
                } else {
                    throw new Error(json.message || 'เกิดข้อผิดพลาดในการส่งข้อมูล');
                }
            } catch (error) {
                console.error('Submit error:', error);
                const msg = error && error.name === 'AbortError'
                    ? 'การส่งข้อมูลใช้เวลานานเกินไป คำตอบของท่านยังถูกเก็บไว้ในหน้านี้ กรุณากดส่งอีกครั้ง'
                    : (error.message || 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง (คำตอบของท่านยังไม่สูญหาย)');
                alert(msg);

                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = '<i class="fas fa-paper-plane" aria-hidden="true"></i> ส่งแบบประเมิน';
                }
            } finally {
                clearTimeout(submitTimer);
            }
        });
    }

    // Modal helper + Escape dismissal
    window.closeCertModal = function() {
        const modal = document.getElementById('certModal');
        if (modal) modal.style.display = 'none';
    };
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const modal = document.getElementById('certModal');
            if (modal && modal.style.display !== 'none') window.closeCertModal();
        }
    });

    function isLineBrowser() {
        const ua = (navigator.userAgent || '') + ' ' + (navigator.vendor || '');
        return /Line\//i.test(ua) || /LineApp/i.test(ua);
    }

    function isMobileDevice() {
        return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') || navigator.maxTouchPoints > 1;
    }

    function addLineExternalBrowserParam(url) {
        try {
            const externalUrl = new URL(url, window.location.href);
            externalUrl.searchParams.set('openExternalBrowser', '1');
            return externalUrl.toString();
        } catch (e) {
            return url + (String(url).includes('?') ? '&' : '?') + 'openExternalBrowser=1';
        }
    }

    function dataUrlToBlob(dataUrl) {
        const parts = String(dataUrl).split(',');
        const mimeMatch = parts[0].match(/data:([^;]+)/);
        const binary = atob(parts[1] || '');
        const bytes = new Uint8Array(binary.length);
        for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
        return new Blob([bytes], { type: mimeMatch ? mimeMatch[1] : 'image/png' });
    }

    async function publishTemporaryCertificateImage(imageBlob, filename) {
        try {
            const response = await fetch('api/certificate_image.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'image/png',
                    'X-Certificate-Filename': encodeURIComponent(filename)
                },
                credentials: 'include',
                body: imageBlob
            });
            const json = await response.json();
            if (!response.ok || !json.success || !json.data?.url) return '';
            return new URL(json.data.url, window.location.href).toString();
        } catch (error) {
            console.warn('Temporary certificate image unavailable:', error);
            return '';
        }
    }

    function triggerCertificateDownload(asset) {
        const link = document.createElement('a');
        link.download = asset.filename;
        link.href = asset.objectUrl || asset.dataUrl;
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    function canShareCertificateFile(asset) {
        if (!asset?.file || typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') return false;
        try {
            return navigator.canShare({ files: [asset.file] });
        } catch (error) {
            return false;
        }
    }

    async function saveCertificateImageToDevice(asset) {
        if (!asset) return;
        const saveButton = document.getElementById('certModalSaveImageBtn');
        const originalHtml = saveButton ? saveButton.innerHTML : '';
        if (saveButton) {
            saveButton.disabled = true;
            saveButton.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังเปิดเมนูบันทึก...';
        }

        try {
            if (canShareCertificateFile(asset)) {
                await navigator.share({
                    files: [asset.file],
                    title: 'เกียรติบัตร',
                    text: 'บันทึกเกียรติบัตรลงในอัลบั้มรูปภาพ'
                });
                return;
            }

            if (isLineBrowser() && asset.publicUrl) {
                window.location.href = addLineExternalBrowserParam(asset.publicUrl);
                return;
            }

            triggerCertificateDownload(asset);
            if (/iPhone|iPad|iPod/i.test(navigator.userAgent || '')) {
                const target = asset.publicUrl || asset.objectUrl || asset.dataUrl;
                window.open(target, '_blank', 'noopener');
            }
        } catch (error) {
            if (error && error.name === 'AbortError') return;
            console.warn('Native certificate save failed:', error);
            if (isLineBrowser() && asset.publicUrl) {
                window.location.href = addLineExternalBrowserParam(asset.publicUrl);
            } else {
                triggerCertificateDownload(asset);
            }
        } finally {
            if (saveButton) {
                saveButton.disabled = false;
                saveButton.innerHTML = originalHtml;
            }
        }
    }

    async function checkAndSetupCertificate(surveyId, respondentName) {
        try {
            const res = await fetch(`api/certificates.php?survey_id=${surveyId}&_t=${Date.now()}`);
            const json = await res.json();
            if (json.success && json.data && Number(json.data.is_enabled) === 1) {
                const cert = json.data;
                const awardBox = document.getElementById('certAwardBox');
                if (awardBox) awardBox.style.display = 'block';

                const isLine = isLineBrowser();
                const lineNotice = document.getElementById('lineBrowserNotice');
                const openExtBtn = document.getElementById('openExternalBrowserBtn');

                if (isLine) {
                    if (lineNotice) lineNotice.style.display = 'block';
                    if (openExtBtn) {
                        openExtBtn.style.display = isMobileDevice() ? 'none' : 'inline-flex';
                        try {
                            const currentUrl = new URL(window.location.href);
                            currentUrl.searchParams.set('openExternalBrowser', '1');
                            openExtBtn.href = currentUrl.toString();
                        } catch (e) {
                            openExtBtn.href = window.location.href + (window.location.href.includes('?') ? '&' : '?') + 'openExternalBrowser=1';
                        }
                    }
                }

                const nameInput = document.getElementById('certRecipientInput');
                if (nameInput) {
                    if (respondentName) {
                        nameInput.value = respondentName;
                    }
                    nameInput.focus();
                }

                const downloadBtn = document.getElementById('downloadCertBtn');
                if (downloadBtn) {
                    downloadBtn.style.display = isMobileDevice() ? 'none' : 'inline-flex';
                    downloadBtn.onclick = () => {
                        const finalName = nameInput ? nameInput.value.trim() : '';
                        if (!finalName) {
                            alert('กรุณากรอกชื่อ - นามสกุล สำหรับพิมพ์บนเกียรติบัตร');
                            if (nameInput) nameInput.focus();
                            return;
                        }
                        generateCertificate(cert, finalName, 'pdf');
                    };
                }

                const downloadImgBtn = document.getElementById('downloadCertImgBtn');
                if (downloadImgBtn) {
                    if (isMobileDevice()) {
                        downloadImgBtn.innerHTML = '<i class="fas fa-share-alt"></i> บันทึกลงอัลบั้ม / แชร์';
                    }
                    downloadImgBtn.onclick = () => {
                        const finalName = nameInput ? nameInput.value.trim() : '';
                        if (!finalName) {
                            alert('กรุณากรอกชื่อ - นามสกุล สำหรับพิมพ์บนเกียรติบัตร');
                            if (nameInput) nameInput.focus();
                            return;
                        }
                        generateCertificate(cert, finalName, 'image');
                    };
                }
            }
        } catch (err) {
            console.error('Cert check error:', err);
        }
    }

    // Dynamic library loader helper for html2canvas & jsPDF
    async function loadPdfLibraries() {
        if (window.html2canvas && (window.jspdf || window.jsPDF)) return true;

        const loadScript = (src) => {
            return new Promise((resolve, reject) => {
                const s = document.createElement('script');
                s.src = src;
                s.onload = resolve;
                s.onerror = reject;
                document.head.appendChild(s);
            });
        };

        try {
            if (!window.html2canvas) {
                await loadScript('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js');
            }
            if (!window.jspdf && !window.jsPDF) {
                await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
            }
            return true;
        } catch (err) {
            console.error('Failed to load PDF libraries:', err);
            return false;
        }
    }

    function normalizeCertificateColor(color, fallback) {
        return /^#[0-9A-F]{6}$/i.test(String(color || '')) ? String(color).toUpperCase() : fallback;
    }

    function renderCertificateStyledText(rawValue, styleConfig, colorKey, rangesKey, defaultColor, replacements = {}) {
        const text = String(rawValue ?? '');
        const baseColor = normalizeCertificateColor(styleConfig && styleConfig[colorKey], defaultColor);
        const rawRanges = styleConfig && Array.isArray(styleConfig[rangesKey]) ? styleConfig[rangesKey] : [];
        const ranges = rawRanges
            .map(range => ({
                start: Math.max(0, Math.min(text.length, Number(range.start) || 0)),
                end: Math.max(0, Math.min(text.length, Number(range.end) || 0)),
                color: normalizeCertificateColor(range.color, baseColor)
            }))
            .filter(range => range.end > range.start)
            .sort((a, b) => a.start - b.start || a.end - b.end);
        const boundaries = new Set([0, text.length]);
        ranges.forEach(range => {
            boundaries.add(range.start);
            boundaries.add(range.end);
        });
        const points = Array.from(boundaries).sort((a, b) => a - b);
        let html = '';
        for (let index = 0; index < points.length - 1; index++) {
            const start = points[index];
            const end = points[index + 1];
            const activeRange = ranges.find(range => range.start <= start && range.end >= end);
            let content = escapeHtml(text.slice(start, end)).replace(/\n/g, '<br>');
            content = content
                .replace(/\{name\}/g, escapeHtml(replacements.name || ''))
                .replace(/\{date\}/g, escapeHtml(replacements.date || ''));
            html += `<span style="color:${activeRange ? activeRange.color : baseColor};">${content}</span>`;
        }
        return { html, color: baseColor };
    }

    async function generateCertificate(cert, name, targetMode = 'pdf') {
        const downloadBtn = document.getElementById('downloadCertBtn');
        const downloadImgBtn = document.getElementById('downloadCertImgBtn');
        const activeBtn = (targetMode === 'image') ? downloadImgBtn : downloadBtn;

        if (activeBtn) {
            activeBtn.disabled = true;
            activeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังโหลดระบบ...';
        }

        const loaded = await loadPdfLibraries();
        if (!loaded) {
            if (activeBtn) {
                activeBtn.disabled = false;
                activeBtn.innerHTML = (targetMode === 'image')
                    ? (isMobileDevice()
                        ? '<i class="fas fa-share-alt"></i> บันทึกลงอัลบั้ม / แชร์'
                        : '<i class="fas fa-image"></i> บันทึกเป็นรูปภาพ (PNG คมชัดสูง)')
                    : '<i class="fas fa-file-pdf"></i> สร้างและดาวน์โหลดเกียรติบัตร (PDF)';
            }
            alert('ไม่สามารถโหลดไลบรารีสร้างเกียรติบัตรได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต');
            return;
        }

        if (activeBtn) {
            activeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังสร้างเกียรติบัตร...';
        }

        const now = new Date();
        const thaiMonths = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน',
                           'กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
        const formattedDate = `${now.getDate()} ${thaiMonths[now.getMonth()]} พ.ศ. ${now.getFullYear() + 543}`;

        // Create an offscreen wrapper container with top:0, left:0, opacity:0 to avoid negative coordinate calculation bugs in html2canvas
        const renderWrapper = document.createElement('div');
        renderWrapper.style.cssText = 'position: fixed; top: 0; left: 0; width: 840px; height: 594px; z-index: -9999; opacity: 0; pointer-events: none; overflow: hidden; margin: 0; padding: 0;';

        let rawConfig = cert.elements_config;
        if (typeof rawConfig === 'string') {
            try { rawConfig = JSON.parse(rawConfig); } catch(e) {}
            if (typeof rawConfig === 'string') {
                try { rawConfig = JSON.parse(rawConfig); } catch(e) {}
            }
        }
        rawConfig = (rawConfig && typeof rawConfig === 'object') ? rawConfig : {};

        const defaultPos = {
            logo: { x: 50, y: 14, size: 70 },
            title: { x: 50, y: 26, size: 34 },
            subtitle: { x: 50, y: 35, size: 17 },
            recipient: { x: 50, y: 45, size: 28 },
            body: { x: 50, y: 58, size: 15 },
            date: { x: 50, y: 70, size: 14 },
            signature: { x: 50, y: 79, size: 50 },
            issuer: { x: 50, y: 89, size: 15 }
        };

        const pos = {};
        Object.keys(defaultPos).forEach(k => {
            pos[k] = {
                ...(rawConfig[k] || {}),
                x: (rawConfig[k] && rawConfig[k].x !== undefined) ? Number(rawConfig[k].x) : defaultPos[k].x,
                y: (rawConfig[k] && rawConfig[k].y !== undefined) ? Number(rawConfig[k].y) : defaultPos[k].y,
                size: (rawConfig[k] && rawConfig[k].size !== undefined) ? Number(rawConfig[k].size) : defaultPos[k].size
            };
        });

        const titleText = cert.title || 'เกียรติบัตร';
        const subtitleText = cert.subtitle || 'มอบให้ไว้เพื่อแสดงว่า';
        const recipientSource = (cert.recipient_name || '{name}').includes('{name}') ? (cert.recipient_name || '{name}') : '{name}';
        const bodyText = cert.body_text || '';
        const dateText = cert.issued_date || '{date}';
        const issuerName = cert.issuer_name || '';
        const issuerTitle = cert.issuer_title || '';
        const issuerTitleSize = Math.round(pos.issuer.size * 0.85);
        const replacements = { name, date: formattedDate };
        const styledTitle = renderCertificateStyledText(titleText, pos.title, 'color', 'color_ranges', '#1E293B', replacements);
        const styledSubtitle = renderCertificateStyledText(subtitleText, pos.subtitle, 'color', 'color_ranges', '#64748B', replacements);
        const styledRecipient = renderCertificateStyledText(recipientSource, pos.recipient, 'color', 'color_ranges', '#4F46E5', replacements);
        const styledBody = renderCertificateStyledText(bodyText, pos.body, 'color', 'color_ranges', '#334155', replacements);
        const styledDate = renderCertificateStyledText(dateText, pos.date, 'color', 'color_ranges', '#64748B', replacements);
        const styledIssuerName = renderCertificateStyledText(issuerName, pos.issuer, 'name_color', 'name_color_ranges', '#1E293B', replacements);
        const styledIssuerTitle = renderCertificateStyledText(issuerTitle, pos.issuer, 'title_color', 'title_color_ranges', '#64748B', replacements);

        const sheet = document.createElement('div');
        sheet.className = `cert-sheet-render cert-bg-${cert.bg_preset || 'gold-luxury'}`;
        sheet.style.cssText = 'width: 840px; height: 594px; position: relative; background-color: #FFFFFF; box-sizing: border-box; overflow: hidden; user-select: none; margin: 0; padding: 0;';

        if (cert.bg_preset === 'custom' && cert.bg_image_url) {
            sheet.style.backgroundImage = `url(${cert.bg_image_url})`;
            sheet.style.backgroundSize = 'cover';
            sheet.style.backgroundPosition = 'center';
            sheet.style.backgroundRepeat = 'no-repeat';
        }

        const logoInner = cert.logo_url 
            ? `<img src="${cert.logo_url}" style="max-width: 100%; max-height: 100%; object-fit: contain;" alt="Logo">` 
            : `<i class="fas fa-award" style="font-size: ${Math.round(pos.logo.size * 0.74)}px; color: #D97706;"></i>`;

        sheet.innerHTML = `
            <div class="cert-element el-logo" style="left: ${pos.logo.x}%; top: ${pos.logo.y}%;">
                <div id="logoWrapper" style="width: ${pos.logo.size}px; height: ${pos.logo.size}px; display: flex; align-items: center; justify-content: center;">
                    ${logoInner}
                </div>
            </div>
            <div class="cert-element el-title" style="left: ${pos.title.x}%; top: ${pos.title.y}%; font-size: ${pos.title.size}px; color: ${styledTitle.color};">
                <div class="el-text-inner" id="dispTitle">${styledTitle.html}</div>
            </div>
            <div class="cert-element el-subtitle" style="left: ${pos.subtitle.x}%; top: ${pos.subtitle.y}%; font-size: ${pos.subtitle.size}px; color: ${styledSubtitle.color};">
                <div class="el-text-inner" id="dispSubtitle">${styledSubtitle.html}</div>
            </div>
            <div class="cert-element el-recipient" style="left: ${pos.recipient.x}%; top: ${pos.recipient.y}%; font-size: ${pos.recipient.size}px; color: ${styledRecipient.color}; border-bottom: 2px solid #C7D2FE; padding-bottom: 4px; min-width: 280px;">
                <div class="el-text-inner" id="dispRecipient">${styledRecipient.html}</div>
            </div>
            <div class="cert-element el-body" style="left: ${pos.body.x}%; top: ${pos.body.y}%; font-size: ${pos.body.size}px; color: ${styledBody.color}; width: 620px;">
                <div class="el-text-inner" id="dispBody">${styledBody.html}</div>
            </div>
            <div class="cert-element el-date" style="left: ${pos.date.x}%; top: ${pos.date.y}%; font-size: ${pos.date.size}px; color: ${styledDate.color};">
                <div class="el-text-inner" id="dispDate">${styledDate.html}</div>
            </div>
            ${cert.signature_url ? `
            <div class="cert-element el-signature" style="left: ${pos.signature.x}%; top: ${pos.signature.y}%;">
                <div id="signatureImgBox" style="display:flex; align-items:center; justify-content:center; line-height:0; height:${pos.signature.size}px;">
                    <img src="${cert.signature_url}" style="display:block; height:100%; max-height:100%; max-width:100%; object-fit:contain;" alt="Signature">
                </div>
            </div>` : ''}
            <div class="cert-element el-issuer" style="left: ${pos.issuer.x}%; top: ${pos.issuer.y}%; font-size: ${pos.issuer.size}px;">
                <div class="el-text-inner el-issuer-name" id="dispIssuerName" style="color: ${styledIssuerName.color};">${styledIssuerName.html}</div>
                <div class="el-text-inner el-issuer-title" id="dispIssuerTitle" style="margin-top: 2px; font-size: ${issuerTitleSize}px; color: ${styledIssuerTitle.color};">${styledIssuerTitle.html}</div>
            </div>
        `;

        renderWrapper.appendChild(sheet);
        document.body.appendChild(renderWrapper);

        try {
            // Wait for all web fonts to load completely
            if (document.fonts && document.fonts.ready) {
                await document.fonts.ready;
            }
            try {
                if (document.fonts && document.fonts.load) {
                    await Promise.all([
                        document.fonts.load(`700 ${pos.title.size}px "Prompt"`),
                        document.fonts.load(`500 ${pos.subtitle.size}px "Sarabun"`),
                        document.fonts.load(`700 ${pos.recipient.size}px "Prompt"`),
                        document.fonts.load(`400 ${pos.body.size}px "Sarabun"`),
                        document.fonts.load(`500 ${pos.date.size}px "Sarabun"`),
                        document.fonts.load(`600 ${pos.issuer.size}px "Sarabun"`),
                        document.fonts.load(`${issuerTitleSize}px "Sarabun"`)
                    ]);
                }
            } catch (fontErr) {}

            // Wait for all images in sheet to finish loading
            const imgs = Array.from(sheet.querySelectorAll('img'));
            await Promise.all(imgs.map(img => {
                if (img.complete) return Promise.resolve();
                return new Promise(resolve => {
                    img.onload = resolve;
                    img.onerror = resolve;
                });
            }));

            const canvas = await html2canvas(sheet, {
                scale: 3,
                useCORS: true,
                allowTaint: true,
                logging: false,
                width: 840,
                height: 594,
                x: 0,
                y: 0,
                scrollX: 0,
                scrollY: 0,
                backgroundColor: '#FFFFFF',
                windowWidth: 840,
                windowHeight: 594
            });

            if (document.body.contains(renderWrapper)) {
                document.body.removeChild(renderWrapper);
            }

            const pngDataUrl = canvas.toDataURL('image/png', 1.0);
            const isLine = isLineBrowser();
            const safeFileName = `Certificate_${name.replace(/[^a-zA-Z0-9ก-๙]/g, '_')}`;
            const pngFilename = `${safeFileName}.png`;
            const pngBlob = dataUrlToBlob(pngDataUrl);
            if (currentCertificateAsset?.objectUrl) {
                URL.revokeObjectURL(currentCertificateAsset.objectUrl);
            }
            const objectUrl = URL.createObjectURL(pngBlob);
            let pngFile = null;
            try {
                pngFile = new File([pngBlob], pngFilename, { type: 'image/png', lastModified: Date.now() });
            } catch (error) {}

            const publicUrl = (isLine || isMobileDevice())
                ? await publishTemporaryCertificateImage(pngBlob, pngFilename)
                : '';
            currentCertificateAsset = {
                dataUrl: pngDataUrl,
                blob: pngBlob,
                file: pngFile,
                filename: pngFilename,
                objectUrl,
                publicUrl
            };

            // Set up Modal preview
            const modal = document.getElementById('certModal');
            const modalImg = document.getElementById('certModalImg');
            const modalSaveBtn = document.getElementById('certModalSaveImageBtn');
            const modalPngBtn = document.getElementById('certModalDownloadPngBtn');
            const modalOpenImageBtn = document.getElementById('certModalOpenImageBtn');
            const modalPdfBtn = document.getElementById('certModalDownloadPdfBtn');
            const modalLineTip = document.getElementById('certModalLineTip');
            const modalExtBtn = document.getElementById('certModalOpenExtBtn');
            const modalCloseBtn = document.getElementById('certModalCloseBtn');
            const mobileMode = isMobileDevice();

            if (modalImg) modalImg.src = objectUrl;
            if (modalSaveBtn) {
                modalSaveBtn.onclick = () => saveCertificateImageToDevice(currentCertificateAsset);
                if (mobileMode) {
                    modalSaveBtn.innerHTML = '<i class="fas fa-share-alt"></i> บันทึกลงอัลบั้ม / แชร์';
                    modalSaveBtn.style.width = '100%';
                    modalSaveBtn.style.maxWidth = '360px';
                } else if (canShareCertificateFile(currentCertificateAsset)) {
                    modalSaveBtn.innerHTML = '<i class="fas fa-share-alt"></i> บันทึกลงอัลบั้ม / แชร์';
                } else if (isLine && publicUrl) {
                    modalSaveBtn.innerHTML = '<i class="fas fa-external-link-alt"></i> เปิด Safari / Chrome เพื่อบันทึก';
                } else {
                    modalSaveBtn.innerHTML = '<i class="fas fa-download"></i> ดาวน์โหลดรูปภาพ';
                }
            }
            if (modalPngBtn) {
                modalPngBtn.href = objectUrl;
                modalPngBtn.download = pngFilename;
                modalPngBtn.style.display = mobileMode ? 'none' : 'inline-flex';
            }
            if (modalOpenImageBtn) {
                modalOpenImageBtn.style.display = mobileMode ? 'none' : 'inline-flex';
                modalOpenImageBtn.onclick = () => {
                    const target = publicUrl || objectUrl;
                    if (isLine && publicUrl) {
                        window.location.href = addLineExternalBrowserParam(publicUrl);
                    } else {
                        window.open(target, '_blank', 'noopener');
                    }
                };
            }
            if (modalPdfBtn) modalPdfBtn.style.display = mobileMode ? 'none' : 'inline-flex';
            if (modalCloseBtn) modalCloseBtn.style.display = mobileMode ? 'none' : 'inline-flex';
            if (modalLineTip) {
                modalLineTip.style.display = (isLine || isMobileDevice()) ? 'block' : 'none';
                if (isLine) {
                    modalLineTip.innerHTML = '<i class="fab fa-line" style="color:#06C755;"></i> <strong>LINE:</strong> กดปุ่มบันทึกด้านล่าง หาก LINE ไม่รองรับ ระบบจะเปิดรูปใน Safari / Chrome เพื่อให้แตะค้างแล้วเลือก “บันทึกรูปภาพ”';
                } else if (/iPhone|iPad|iPod/i.test(navigator.userAgent || '')) {
                    modalLineTip.innerHTML = '<i class="fab fa-apple"></i> กด <strong>“บันทึกลงอัลบั้ม / แชร์”</strong> แล้วเลือก <strong>“บันทึกรูปภาพ”</strong> เพื่อเก็บในแอป Photos';
                } else {
                    modalLineTip.innerHTML = '<i class="fab fa-android"></i> กด <strong>“บันทึกลงอัลบั้ม / แชร์”</strong> แล้วเลือก Photos / Gallery หรือกดดาวน์โหลด PNG';
                }
            }
            if (modalExtBtn) {
                if (!mobileMode && isLine && publicUrl) {
                    modalExtBtn.style.display = 'inline-flex';
                    modalExtBtn.href = addLineExternalBrowserParam(publicUrl);
                } else {
                    modalExtBtn.style.display = 'none';
                }
            }

            const downloadPdfAction = () => {
                const jsPDFConstructor = (window.jspdf && window.jspdf.jsPDF) ? window.jspdf.jsPDF : (window.jsPDF || null);
                if (!jsPDFConstructor) {
                    alert('ไม่พบไลบรารีสร้างไฟล์ PDF ในเบราว์เซอร์');
                    return;
                }
                const pdf = new jsPDFConstructor({
                    orientation: 'landscape',
                    unit: 'mm',
                    format: 'a4',
                    compress: true
                });
                pdf.addImage(pngDataUrl, 'PNG', 0, 0, 297, 210, undefined, 'FAST');
                pdf.save(`${safeFileName}.pdf`);
            };

            if (modalPdfBtn) {
                modalPdfBtn.onclick = () => {
                    downloadPdfAction();
                };
            }

            if (targetMode === 'image') {
                if (modal) modal.style.display = 'flex';
                if (!isLine && !isMobileDevice()) {
                    triggerCertificateDownload(currentCertificateAsset);
                }
            } else {
                // targetMode === 'pdf'
                if (isLine) {
                    if (modal) modal.style.display = 'flex';
                } else {
                    downloadPdfAction();
                }
            }
        } catch (err) {
            console.error('PDF/Image error:', err);
            if (document.body.contains(renderWrapper)) {
                document.body.removeChild(renderWrapper);
            }
            alert('เกิดข้อผิดพลาดในการสร้างเกียรติบัตร');
        } finally {
            if (activeBtn) {
                activeBtn.disabled = false;
                activeBtn.innerHTML = (targetMode === 'image')
                    ? (isMobileDevice()
                        ? '<i class="fas fa-share-alt"></i> บันทึกลงอัลบั้ม / แชร์'
                        : '<i class="fas fa-image"></i> บันทึกเป็นรูปภาพ (PNG คมชัดสูง)')
                    : '<i class="fas fa-file-pdf"></i> สร้างและดาวน์โหลดเกียรติบัตร (PDF)';
            }
        }
    }

    function escapeHtml(text) {
        if (!text) return '';
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function escapeHtmlAttr(text) {
        if (!text) return '';
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    fetchSurvey();
});

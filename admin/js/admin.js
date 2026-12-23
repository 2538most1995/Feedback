// Common Admin JS - Real API Integration

// Grapheme-safe avatar initials (preserves Thai combining vowels and tone marks)
function getAvatarInitials(name, fallback = 'AD') {
    const cleaned = String(name || '').trim();
    if (!cleaned) return fallback;
    if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
        const segmenter = new Intl.Segmenter('th', { granularity: 'grapheme' });
        const graphemes = Array.from(segmenter.segment(cleaned), s => s.segment).filter(ch => ch.trim() !== '');
        if (graphemes.length > 0) {
            return graphemes.slice(0, 2).join('').toUpperCase();
        }
    }
    return Array.from(cleaned).slice(0, 2).join('').toUpperCase();
}

// Lazy-load external CDN scripts on demand (deduplicated)
const _externalScriptPromises = new Map();
function loadExternalScript(src) {
    if (_externalScriptPromises.has(src)) return _externalScriptPromises.get(src);
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
        const resolved = Promise.resolve(true);
        _externalScriptPromises.set(src, resolved);
        return resolved;
    }
    const p = new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = src;
        s.async = true;
        s.crossOrigin = 'anonymous';
        s.referrerPolicy = 'no-referrer';
        s.onload = () => resolve(true);
        s.onerror = () => {
            _externalScriptPromises.delete(src);
            reject(new Error(`Failed to load script: ${src}`));
        };
        document.head.appendChild(s);
    });
    _externalScriptPromises.set(src, p);
    return p;
}

// Light-dismiss fallback for <dialog closedby="any"> on browsers without closedBy support
function attachDialogLightDismiss(dialogEl) {
    if (!dialogEl || dialogEl.dataset.lightDismissBound === '1') return;
    dialogEl.dataset.lightDismissBound = '1';
    if (!('closedBy' in HTMLDialogElement.prototype)) {
        dialogEl.addEventListener('click', (event) => {
            if (event.target !== dialogEl) return;
            const rect = dialogEl.getBoundingClientRect();
            const isDialogContent = (
                rect.top <= event.clientY &&
                event.clientY <= rect.top + rect.height &&
                rect.left <= event.clientX &&
                event.clientX <= rect.left + rect.width
            );
            if (!isDialogContent) dialogEl.close();
        });
    }
}

// Auth check using PHP sessions
async function checkAuth() {
    if (window.location.href.includes('login.html')) return false;

    try {
        const res = await fetch('../api/auth.php', { credentials: 'include' });
        const json = await res.json();

        if (!json || !json.success) {
            window.location.href = 'login.html';
            return false;
        }

        // Update UI with admin name
        const adminData = json.data;
        const userNameEl = document.querySelector('.user-name');
        if (userNameEl && adminData.fullname) {
            userNameEl.textContent = adminData.fullname;
        }
        const avatarEl = document.querySelector('.user-avatar');
        if (avatarEl && adminData.fullname) {
            avatarEl.textContent = getAvatarInitials(adminData.fullname);
        }
        return true;
    } catch (err) {
        console.error('Auth check failed:', err);
        window.location.href = 'login.html';
        return false;
    }
}

// Logout using PHP session
async function logout() {
    try {
        await fetch('../api/auth.php', { method: 'DELETE', credentials: 'include' });
    } catch (e) {
        console.error('Logout error:', e);
    }
    window.location.href = 'login.html';
}

// Sidebar toggle for Mobile & iPad
document.addEventListener('DOMContentLoaded', () => {
    const sidebar = document.getElementById('sidebar');
    const mobileToggle = document.getElementById('mobileToggle');

    let backdrop = document.querySelector('.sidebar-backdrop');
    if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.className = 'sidebar-backdrop';
        document.body.appendChild(backdrop);
    }

    // Ensure accessible labels on common admin header/sidebar buttons
    if (mobileToggle && !mobileToggle.getAttribute('aria-label')) {
        mobileToggle.setAttribute('aria-label', 'เปิดเมนูนำทาง');
    }
    document.querySelectorAll('.logout-btn').forEach(btn => {
        if (!btn.getAttribute('aria-label')) btn.setAttribute('aria-label', 'ออกจากระบบ');
    });

    // Add close button inside sidebar header if not present
    if (sidebar) {
        const logo = sidebar.querySelector('.sidebar-logo');
        if (logo && !logo.querySelector('.sidebar-close-btn')) {
            const logoText = logo.innerHTML;
            logo.innerHTML = `
                <div class="sidebar-logo-brand">${logoText}</div>
                <button type="button" class="sidebar-close-btn" id="sidebarCloseBtn" title="ปิดเมนู" aria-label="ปิดเมนู">
                    <i class="fas fa-times" aria-hidden="true"></i>
                </button>
            `;
            const closeBtn = logo.querySelector('#sidebarCloseBtn');
            if (closeBtn) {
                closeBtn.addEventListener('click', closeSidebar);
            }
        }
    }

    function openSidebar() {
        if (sidebar) sidebar.classList.add('open');
        if (backdrop) backdrop.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function closeSidebar() {
        if (sidebar) sidebar.classList.remove('open');
        if (backdrop) backdrop.classList.remove('active');
        document.body.style.overflow = '';
    }

    if (mobileToggle && sidebar) {
        mobileToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            if (sidebar.classList.contains('open')) {
                closeSidebar();
            } else {
                openSidebar();
            }
        });

        if (backdrop) {
            backdrop.addEventListener('click', closeSidebar);
        }

        // Close when clicking nav items on mobile
        document.querySelectorAll('.sidebar-nav .nav-item').forEach(item => {
            item.addEventListener('click', () => {
                if (window.innerWidth <= 1024) {
                    closeSidebar();
                }
            });
        });

        // Close on Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && sidebar.classList.contains('open')) {
                closeSidebar();
            }
        });
    }

    // Date formatting - Thai Buddhist year
    const dateDisplay = document.getElementById('currentDate');
    if (dateDisplay) {
        const now = new Date();
        const thaiMonths = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน',
                           'กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
        const thaiDays = ['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์'];
        const day = thaiDays[now.getDay()];
        const date = now.getDate();
        const month = thaiMonths[now.getMonth()];
        const year = now.getFullYear() + 543;
        dateDisplay.textContent = `วัน${day}ที่ ${date} ${month} ${year}`;
    }

    // Set active nav item based on current page
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-item').forEach(item => {
        const href = item.getAttribute('href');
        if (href === currentPage) {
            item.classList.add('active');
        } else {
            item.classList.remove('active');
        }
    });
});

// Toast notification
function showToast(message, type = 'success') {
    let container = document.getElementById('toastContainer');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        container.id = 'toastContainer';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    const iconMap = {
        success: 'fas fa-check-circle',
        error: 'fas fa-exclamation-circle',
        warning: 'fas fa-exclamation-triangle',
        info: 'fas fa-info-circle'
    };

    const safeType = iconMap[type] ? type : 'info';
    toast.setAttribute('role', safeType === 'error' ? 'alert' : 'status');
    toast.setAttribute('aria-live', safeType === 'error' ? 'assertive' : 'polite');
    toast.innerHTML = `
        <div class="toast-icon ${safeType}"><i class="${iconMap[safeType]}" aria-hidden="true"></i></div>
        <div class="toast-message">${escapeHtml(message)}</div>
    `;

    container.appendChild(toast);
    
    // Force reflow before adding show class
    void toast.offsetWidth;
    toast.classList.add('show');

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            if (toast.parentNode) toast.parentNode.removeChild(toast);
        }, 350);
    }, 3800);
}

// Accessible native confirmation modal (<dialog closedby="any">)
function showConfirm(message, onConfirm) {
    const dialog = document.createElement('dialog');
    dialog.className = 'admin-confirm-dialog';
    dialog.setAttribute('closedby', 'any');
    dialog.setAttribute('aria-labelledby', 'confirmDialogTitle');
    dialog.innerHTML = `
        <div class="modal-dialog" style="margin: 0; border-radius: 16px; background: #fff; max-width: 420px; width: min(420px, calc(100vw - 32px)); box-shadow: 0 24px 48px rgba(15,23,42,0.22);">
            <div style="padding: 1.75rem 1.5rem; text-align: center;">
                <i class="fas fa-exclamation-triangle" aria-hidden="true" style="font-size: 2.75rem; color: #D97706; margin-bottom: 0.85rem;"></i>
                <h2 id="confirmDialogTitle" style="font-size: 1.15rem; margin-bottom: 0.5rem; color: #1E293B;">ยืนยันการดำเนินการ</h2>
                <p style="color: #475569; margin-bottom: 1.5rem; line-height: 1.6;">${escapeHtml(message)}</p>
                <div style="display: flex; gap: 0.75rem; justify-content: center;">
                    <button type="button" class="btn btn-outline" id="cancelConfirmBtn">ยกเลิก</button>
                    <button type="button" class="btn btn-danger" id="confirmBtn">ยืนยัน</button>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(dialog);
    attachDialogLightDismiss(dialog);

    const cleanup = () => {
        if (dialog.parentNode) dialog.parentNode.removeChild(dialog);
    };

    dialog.addEventListener('close', cleanup);
    dialog.querySelector('#cancelConfirmBtn').addEventListener('click', () => dialog.close());
    dialog.querySelector('#confirmBtn').addEventListener('click', () => {
        dialog.close();
        if (onConfirm) onConfirm();
    });

    if (typeof dialog.showModal === 'function') {
        dialog.showModal();
    } else {
        dialog.setAttribute('open', '');
    }
}

// HTML Escaper helper
function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// API helper with session credentials and timeout/abort support
async function api(endpoint, method = 'GET', body = null, { timeoutMs = 15000, signal = null } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    if (signal) {
        if (signal.aborted) {
            clearTimeout(timer);
            controller.abort();
        } else {
            signal.addEventListener('abort', () => controller.abort(), { once: true });
        }
    }
    try {
        const options = {
            method,
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            signal: controller.signal
        };
        if (body) options.body = JSON.stringify(body);

        const response = await fetch(endpoint, options);
        let json;
        try {
            json = await response.json();
        } catch (e) {
            json = { success: response.ok, message: response.statusText, data: null };
        }

        if (!response.ok && response.status === 401) {
            window.location.href = 'login.html';
            return null;
        }

        return json;
    } catch (error) {
        if (error && error.name === 'AbortError') {
            if (!signal || !signal.aborted) {
                showToast('การเชื่อมต่อใช้เวลานานเกินไป กรุณาลองใหม่อีกครั้ง', 'error');
            }
            throw error;
        }
        console.error('API Error:', error);
        showToast('เกิดข้อผิดพลาดในการเชื่อมต่อ', 'error');
        throw error;
    } finally {
        clearTimeout(timer);
    }
}

// Format Thai date
function formatThaiDate(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    if (isNaN(d)) return dateStr;
    const thaiMonthsShort = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
    return `${d.getDate()} ${thaiMonthsShort[d.getMonth()]} ${d.getFullYear() + 543}`;
}

function formatThaiDateTime(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr);
    if (isNaN(d)) return dateStr;
    const thaiMonthsShort = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
    const hours = String(d.getHours()).padStart(2, '0');
    const mins = String(d.getMinutes()).padStart(2, '0');
    return `${d.getDate()} ${thaiMonthsShort[d.getMonth()]} ${d.getFullYear() + 543} ${hours}:${mins}`;
}

// Status badge helper
function statusBadge(status) {
    const map = {
        'published': { label: 'เผยแพร่', cls: 'success' },
        'draft': { label: 'ร่าง', cls: 'draft' },
        'closed': { label: 'ปิด', cls: 'danger' }
    };
    const s = map[status] || { label: status, cls: 'draft' };
    return `<span class="badge ${s.cls}">${s.label}</span>`;
}

// Progressive enhancement for <input type="checkbox" switch> on browsers without native switch support
function enhanceSwitchInputs(root = document) {
    const supportsNativeSwitch = typeof HTMLInputElement !== 'undefined' && ('switch' in HTMLInputElement.prototype);
    if (supportsNativeSwitch) return;
    root.querySelectorAll('input[type="checkbox"][switch]').forEach((el) => {
        if (!el.hasAttribute('role')) {
            el.setAttribute('role', 'switch');
        }
    });
}

// Reusable accessible Toggle Switch HTML for opening/closing a survey
function renderSurveyToggleSwitch({ id, status, title = '', handlerName = 'toggleSurveyOpen', idPrefix = 'survey-toggle' }) {
    const isOpen = status === 'published';
    const stateCls = isOpen ? 'is-open' : (status === 'draft' ? 'is-draft' : 'is-closed');
    const stateLabel = isOpen ? 'เปิดรับ' : (status === 'draft' ? 'ร่าง' : 'ปิดรับ');
    const inputId = `${idPrefix}-${id}`;
    const safeTitle = escapeHtml(title || `แบบประเมิน #${id}`);
    const roleAttr = (typeof HTMLInputElement !== 'undefined' && ('switch' in HTMLInputElement.prototype)) ? '' : ' role="switch"';

    return `
        <label class="survey-toggle-control" for="${inputId}" title="เปิด-ปิด การให้ทำแบบประเมิน">
            <input
                type="checkbox"
                switch${roleAttr}
                id="${inputId}"
                class="toggle-switch"
                ${isOpen ? 'checked' : ''}
                aria-label="เปิดให้ทำแบบประเมิน ${safeTitle}"
                onchange="${handlerName}(${Number(id)}, this)"
            >
            <span class="survey-toggle-state ${stateCls}">${stateLabel}</span>
        </label>
    `;
}

// Star rating HTML
function starRating(rating) {
    const full = Math.floor(rating);
    const half = rating - full >= 0.5 ? 1 : 0;
    const empty = 5 - full - half;
    let html = '';
    for (let i = 0; i < full; i++) html += '<i class="fas fa-star" style="color:#F59E0B;"></i>';
    if (half) html += '<i class="fas fa-star-half-alt" style="color:#F59E0B;"></i>';
    for (let i = 0; i < empty; i++) html += '<i class="far fa-star" style="color:#E2E8F0;"></i>';
    return html;
}

// Button loading state helper
function setButtonLoading(btn, isLoading, loadingText = 'กำลังดำเนินการ...') {
    if (!btn) return;
    if (isLoading) {
        btn.dataset.originalHtml = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> <span>${loadingText}</span>`;
    } else {
        btn.disabled = false;
        if (btn.dataset.originalHtml) {
            btn.innerHTML = btn.dataset.originalHtml;
        }
    }
}

// Inline Validation helpers
function showFieldError(inputEl, message, customErrorId = null) {
    if (!inputEl) return;
    inputEl.classList.remove('is-valid');
    inputEl.classList.add('is-invalid');
    
    let feedback = customErrorId ? document.getElementById(customErrorId) : null;
    if (!feedback) {
        const formGroup = inputEl.closest('.form-group') || inputEl.parentNode;
        feedback = formGroup.querySelector('.invalid-feedback');
        if (!feedback) {
            feedback = document.createElement('div');
            feedback.className = 'invalid-feedback';
            formGroup.appendChild(feedback);
        }
    }
    feedback.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${escapeHtml(message)}`;
    feedback.style.display = 'flex';
}

function clearFieldError(inputEl, customErrorId = null) {
    if (!inputEl) return;
    inputEl.classList.remove('is-invalid');
    let feedback = customErrorId ? document.getElementById(customErrorId) : null;
    if (!feedback) {
        const formGroup = inputEl.closest('.form-group') || inputEl.parentNode;
        feedback = formGroup.querySelector('.invalid-feedback');
    }
    if (feedback) feedback.style.display = 'none';
}

function markFieldValid(inputEl, customErrorId = null) {
    if (!inputEl) return;
    inputEl.classList.remove('is-invalid');
    inputEl.classList.add('is-valid');
    let feedback = customErrorId ? document.getElementById(customErrorId) : null;
    if (!feedback) {
        const formGroup = inputEl.closest('.form-group') || inputEl.parentNode;
        feedback = formGroup.querySelector('.invalid-feedback');
    }
    if (feedback) feedback.style.display = 'none';
}

// Empty State HTML renderer
function getEmptyStateHtml({
    icon = 'fas fa-inbox',
    title = 'ไม่พบข้อมูล',
    desc = 'ยังไม่มีข้อมูลที่จะแสดงในขณะนี้',
    actionText = '',
    actionOnClick = '',
    actionIcon = 'fas fa-plus'
} = {}) {
    return `
        <div class="empty-state-card animate-fade">
            <div class="empty-state-icon">
                <i class="${icon}"></i>
            </div>
            <h3 class="empty-state-title">${title}</h3>
            <p class="empty-state-desc">${desc}</p>
            ${actionText ? `
                <div class="empty-state-action">
                    <button type="button" class="btn btn-primary" onclick="${actionOnClick}">
                        <i class="${actionIcon}"></i> ${actionText}
                    </button>
                </div>
            ` : ''}
        </div>
    `;
}

// Responsive Searchable Combobox Component
function createCombobox({
    container,
    options = [],
    value = null,
    placeholder = '-- เลือกรายการ --',
    searchPlaceholder = 'ค้นหา...',
    onChange = null
}) {
    if (typeof container === 'string') {
        container = document.querySelector(container);
    }
    if (!container) return null;

    let selectedValue = value;
    let filteredOptions = [...options];

    const wrapper = document.createElement('div');
    wrapper.className = 'combobox';
    wrapper.innerHTML = `
        <button type="button" class="combobox-btn" aria-haspopup="listbox" aria-expanded="false">
            <span class="combobox-selected-text placeholder">${escapeHtml(placeholder)}</span>
            <span class="combobox-badge" style="display:none;"></span>
            <i class="fas fa-chevron-down combobox-arrow" aria-hidden="true"></i>
        </button>
        <div class="combobox-dropdown">
            <div class="combobox-search-box">
                <i class="fas fa-search" aria-hidden="true"></i>
                <input type="text" class="combobox-search-input" aria-label="${escapeHtml(searchPlaceholder)}" placeholder="${escapeHtml(searchPlaceholder)}" autocomplete="off">
            </div>
            <div class="combobox-options" role="listbox"></div>
        </div>
    `;

    container.innerHTML = '';
    container.appendChild(wrapper);

    const btn = wrapper.querySelector('.combobox-btn');
    const selectedText = wrapper.querySelector('.combobox-selected-text');
    const badgeEl = wrapper.querySelector('.combobox-badge');
    const searchInput = wrapper.querySelector('.combobox-search-input');
    const optionsContainer = wrapper.querySelector('.combobox-options');

    function renderOptionsList() {
        if (filteredOptions.length === 0) {
            optionsContainer.innerHTML = '<div class="combobox-empty"><i class="fas fa-search" aria-hidden="true" style="margin-right:6px;"></i> ไม่พบรายการที่ค้นหา</div>';
            return;
        }

        optionsContainer.innerHTML = filteredOptions.map(opt => {
            const isSelected = String(opt.id) === String(selectedValue);
            const badgeHtml = opt.badge !== undefined && opt.badge !== null ? `<span class="combobox-badge">${escapeHtml(opt.badge)}</span>` : '';
            return `
                <div class="combobox-item ${isSelected ? 'selected' : ''}" data-id="${escapeHtml(opt.id)}" role="option" aria-selected="${isSelected}">
                    <span class="combobox-item-title">${escapeHtml(opt.title)}</span>
                    ${badgeHtml}
                </div>
            `;
        }).join('');

        optionsContainer.querySelectorAll('.combobox-item').forEach(itemEl => {
            itemEl.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = itemEl.getAttribute('data-id');
                selectItem(id);
                closeDropdown();
            });
        });
    }

    function selectItem(id, triggerChange = true) {
        selectedValue = id;
        const selectedOpt = options.find(o => String(o.id) === String(id));

        if (selectedOpt) {
            selectedText.textContent = selectedOpt.title;
            selectedText.classList.remove('placeholder');
            if (selectedOpt.badge !== undefined && selectedOpt.badge !== null) {
                badgeEl.textContent = selectedOpt.badge;
                badgeEl.style.display = 'inline-block';
            } else {
                badgeEl.style.display = 'none';
            }
        } else {
            selectedText.textContent = placeholder;
            selectedText.classList.add('placeholder');
            badgeEl.style.display = 'none';
        }

        renderOptionsList();
        if (triggerChange && onChange) {
            onChange(selectedValue, selectedOpt);
        }
    }

    function openDropdown() {
        // Close other open comboboxes
        document.querySelectorAll('.combobox.open').forEach(c => {
            if (c !== wrapper) c.classList.remove('open');
        });

        wrapper.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        searchInput.value = '';
        filteredOptions = [...options];
        renderOptionsList();
        setTimeout(() => searchInput.focus(), 50);
    }

    function closeDropdown() {
        wrapper.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
    }

    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (wrapper.classList.contains('open')) {
            closeDropdown();
        } else {
            openDropdown();
        }
    });

    searchInput.addEventListener('input', () => {
        const query = searchInput.value.toLowerCase().trim();
        if (!query) {
            filteredOptions = [...options];
        } else {
            filteredOptions = options.filter(o => {
                const matchTitle = (o.title || '').toLowerCase().includes(query);
                const matchCategory = (o.category || '').toLowerCase().includes(query);
                return matchTitle || matchCategory;
            });
        }
        renderOptionsList();
    });

    searchInput.addEventListener('click', (e) => e.stopPropagation());

    document.addEventListener('click', (e) => {
        if (!wrapper.contains(e.target)) {
            closeDropdown();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && wrapper.classList.contains('open')) {
            closeDropdown();
        }
    });

    // Initial render
    if (selectedValue) {
        selectItem(selectedValue, false);
    } else {
        renderOptionsList();
    }

    return {
        getValue: () => selectedValue,
        setValue: (id, trigger = true) => selectItem(id, trigger),
        updateOptions: (newOptions, newSelectedId = null) => {
            options = newOptions;
            filteredOptions = [...options];
            if (newSelectedId !== null) {
                selectItem(newSelectedId, false);
            } else if (selectedValue) {
                selectItem(selectedValue, false);
            } else {
                selectedText.textContent = placeholder;
                selectedText.classList.add('placeholder');
                badgeEl.style.display = 'none';
                renderOptionsList();
            }
        }
    };
}


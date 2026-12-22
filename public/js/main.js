/**
 * Client-side script for Hola Radio - Số 2: Giáng Sinh Noel
 */

document.addEventListener('DOMContentLoaded', () => {
    // ==========================================
    // 0. Live Stats Hydration (avoid stale cache / bfcache)
    // ==========================================
    const statTotalEl = document.getElementById('stat-total');
    const statPerfEl = document.getElementById('stat-perf');

    async function refreshLiveStats() {
        if (!statTotalEl && !statPerfEl) return;
        try {
            const response = await fetch('/api/stats', { cache: 'no-store' });
            if (!response.ok) return;
            const data = await response.json();
            if (statTotalEl && data?.orders && typeof data.orders.total === 'number') {
                statTotalEl.textContent = data.orders.total;
            }
            if (statPerfEl && data?.performances && typeof data.performances.total === 'number') {
                statPerfEl.textContent = data.performances.total;
            }
        } catch (err) {
            console.warn('Could not refresh live stats:', err);
        }
    }

    window.addEventListener('pageshow', (event) => {
        if (event.persisted) {
            refreshLiveStats();
        }
    });

    // ==========================================
    // 1. Optional Stage Performance Toggle
    // ==========================================
    const wantPerformCheck = document.getElementById('wantPerform');
    const perfFieldsPanel = document.getElementById('performanceFieldsPanel');
    const perfPerformerNameInput = document.getElementById('perfPerformerName');
    const perfSongTitleInput = document.getElementById('perfSongTitle');
    const submitBtn = document.getElementById('submitBtn');

    function syncPerformanceToggle() {
        if (!wantPerformCheck || !perfFieldsPanel) return;
        const checked = wantPerformCheck.checked;
        perfFieldsPanel.style.display = checked ? 'block' : 'none';

        if (submitBtn) {
            const btnText = submitBtn.querySelector('.btn-text');
            if (btnText) {
                btnText.textContent = checked
                    ? 'Gửi Tâm Thư & Đăng Ký Giao Lưu'
                    : 'Gửi Tâm Thư & Order Bài Hát';
            }
        }
    }

    if (wantPerformCheck) {
        wantPerformCheck.addEventListener('change', syncPerformanceToggle);

        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('tab') === 'performance' || window.location.hash === '#performance-section') {
            wantPerformCheck.checked = true;
        }
        syncPerformanceToggle();
    }

    // ==========================================
    // 2. Order Form Handlers
    // ==========================================
    const orderForm = document.getElementById('radioOrderForm');
    const isAnonymousCheck = document.getElementById('isAnonymous');
    const senderNameInput = document.getElementById('senderName');
    const letterContentArea = document.getElementById('letterContent');
    const charCountDisplay = document.getElementById('charCount');
    const songChips = document.querySelectorAll('.song-chip');
    const songTitleInput = document.getElementById('songTitle');
    const songArtistInput = document.getElementById('songArtist');

    // Character counter for Letter
    if (letterContentArea && charCountDisplay) {
        const updateCharCount = () => {
            const count = letterContentArea.value.length;
            charCountDisplay.textContent = count;
            if (count < 15) {
                charCountDisplay.style.color = '#dc2626';
            } else {
                charCountDisplay.style.color = '#164230';
            }
        };

        letterContentArea.addEventListener('input', updateCharCount);
        updateCharCount();
    }

    // Anonymous toggle handler
    if (isAnonymousCheck && senderNameInput) {
        const handleAnonymousToggle = () => {
            if (isAnonymousCheck.checked) {
                senderNameInput.disabled = true;
                senderNameInput.dataset.prevVal = senderNameInput.value;
                senderNameInput.value = 'Một bạn sinh viên giấu tên';
                senderNameInput.style.backgroundColor = 'rgba(255, 255, 255, 0.22)';
                senderNameInput.style.color = '#9b1d26';
            } else {
                senderNameInput.disabled = false;
                senderNameInput.value = senderNameInput.dataset.prevVal || '';
                senderNameInput.style.backgroundColor = 'rgba(255, 255, 255, 0.42)';
                senderNameInput.style.color = '#231a18';
                senderNameInput.focus();
            }
        };

        isAnonymousCheck.addEventListener('change', handleAnonymousToggle);
        if (isAnonymousCheck.checked) {
            handleAnonymousToggle();
        }
    }

    // Quick pick song chips
    if (songChips && songChips.length > 0) {
        songChips.forEach(chip => {
            chip.addEventListener('click', () => {
                const title = chip.getAttribute('data-title');
                const artist = chip.getAttribute('data-artist');

                if (songTitleInput && title) {
                    songTitleInput.value = title;
                    songTitleInput.style.transition = 'all 0.3s ease';
                    songTitleInput.style.boxShadow = '0 0 0 3px rgba(155, 29, 38, 0.28)';
                    setTimeout(() => {
                        songTitleInput.style.boxShadow = '';
                    }, 800);
                }

                if (songArtistInput && artist) {
                    songArtistInput.value = artist;
                }

                showToast(`Đã chọn bài hát: "${title}"`);
            });
        });
    }

    // Helper function for safe AJAX form submission with native fallback
    function handleFormSubmitWithAjax(formElement, submitButton, loadingText, onValidation) {
        if (!formElement) return;

        formElement.addEventListener('submit', async (e) => {
            e.preventDefault();

            // Run validation
            const validation = onValidation();
            if (validation.hasError) {
                showToast(validation.errorMsg, 'error');
                return;
            }

            // Visual feedback: Spinner & loading text, use pointerEvents instead of disabled to avoid browser abort
            const btnText = submitButton ? submitButton.querySelector('.btn-text') : null;
            const btnSpinner = submitButton ? submitButton.querySelector('.btn-spinner') : null;
            const originalText = btnText ? btnText.textContent : '';

            if (btnText) btnText.textContent = loadingText;
            if (btnSpinner) btnSpinner.style.display = 'inline-block';
            if (submitButton) {
                submitButton.style.pointerEvents = 'none';
                submitButton.style.opacity = '0.75';
            }

            try {
                const formData = new FormData(formElement);
                const urlParams = new URLSearchParams(formData);

                const response = await fetch(formElement.action, {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json',
                        'Content-Type': 'application/x-www-form-urlencoded'
                    },
                    body: urlParams.toString()
                });

                const result = await response.json().catch(() => null);

                if (response.ok && result && result.success) {
                    showToast(result.message || 'Thành công!', 'info');
                    window.location.href = result.redirectUrl || '/thank-you';
                } else {
                    const errorMsg = (result && result.errors && result.errors.length)
                        ? result.errors[0]
                        : 'Đã có lỗi xảy ra khi gửi. Vui lòng thử lại.';
                    showToast(errorMsg, 'error');

                    // Reset button
                    if (btnText) btnText.textContent = originalText;
                    if (btnSpinner) btnSpinner.style.display = 'none';
                    if (submitButton) {
                        submitButton.style.pointerEvents = 'auto';
                        submitButton.style.opacity = '1';
                    }
                }
            } catch (err) {
                console.warn('AJAX submit fallback to native submit:', err);
                formElement.submit();
            }
        });
    }

    // Order form validation & submit
    if (orderForm) {
        handleFormSubmitWithAjax(orderForm, submitBtn, 'Đang gửi tâm thư đến Hola Radio...', () => {
            let hasError = false;
            let errorMsg = '';

            // Check sender name if not anonymous
            if (!isAnonymousCheck.checked && (!senderNameInput.value || senderNameInput.value.trim().length < 2)) {
                hasError = true;
                errorMsg = 'Vui lòng nhập họ và tên của bạn hoặc tích chọn "Gửi ẩn danh".';
                senderNameInput.focus();
            }

            // Check recipient
            const recipientInput = document.getElementById('recipientTeacher');
            if (!hasError && (!recipientInput.value || recipientInput.value.trim().length < 2)) {
                hasError = true;
                errorMsg = 'Vui lòng nhập tên người nhận bạn muốn gửi gắm lời chúc Giáng Sinh.';
                recipientInput.focus();
            }

            // Check letter content
            if (!hasError && (!letterContentArea.value || letterContentArea.value.trim().length < 15)) {
                hasError = true;
                errorMsg = 'Nội dung tâm thư tối thiểu 15 ký tự để bức thư thật ý nghĩa bạn nhé!';
                letterContentArea.focus();
            }

            // Check song title
            if (!hasError && (!songTitleInput.value || songTitleInput.value.trim().length < 2)) {
                hasError = true;
                errorMsg = 'Vui lòng chọn hoặc nhập tên ca khúc bạn muốn order cho ban nhạc.';
                songTitleInput.focus();
            }

            // Check optional performance registration fields if checked
            if (!hasError && wantPerformCheck && wantPerformCheck.checked) {
                const resolvedPerfName = (perfPerformerNameInput?.value || '').trim()
                    || (!isAnonymousCheck?.checked ? (senderNameInput?.value || '').trim() : '');
                if (resolvedPerfName.length < 2) {
                    hasError = true;
                    errorMsg = 'Vui lòng nhập tên người / nhóm biểu diễn giao lưu trên sân khấu.';
                    perfPerformerNameInput?.focus();
                }

                const resolvedPerfSong = (perfSongTitleInput?.value || '').trim()
                    || (songTitleInput?.value || '').trim();
                if (!hasError && resolvedPerfSong.length < 2) {
                    hasError = true;
                    errorMsg = 'Vui lòng nhập tên bài hát bạn đăng ký biểu diễn giao lưu.';
                    perfSongTitleInput?.focus();
                }
            }

            return { hasError, errorMsg };
        });
    }

    // ==========================================
    // 4. Toast Notification Helper
    // ==========================================
    function showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        const iconSvg = type === 'error'
            ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`
            : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`;
        toast.innerHTML = `<span class="toast-icon">${iconSvg}</span><span>${message}</span>`;
        container.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(10px)';
            toast.style.transition = 'all 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3200);
    }
});
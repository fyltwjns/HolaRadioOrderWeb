/**
 * Client-side script for Hola Radio - Số 2: Giáng Sinh Noel
 */

document.addEventListener('DOMContentLoaded', () => {
    // ==========================================
    // 1. Dual-Mode Tabs Navigation Switcher
    // ==========================================
    const tabBtnOrder = document.getElementById('tabBtnOrder');
    const tabBtnPerf = document.getElementById('tabBtnPerformance');
    const panelOrder = document.getElementById('panelOrderForm');
    const panelPerf = document.getElementById('panelPerformanceForm');

    function switchModeTab(tabName) {
        if (!panelOrder || !panelPerf) return;

        if (tabName === 'performance') {
            tabBtnOrder?.classList.remove('active');
            tabBtnOrder?.setAttribute('aria-selected', 'false');
            tabBtnPerf?.classList.add('active');
            tabBtnPerf?.setAttribute('aria-selected', 'true');

            panelOrder.classList.remove('active');
            panelPerf.classList.add('active');
            
            // Update URL query string without reloading page
            const newUrl = new URL(window.location.href);
            newUrl.searchParams.set('tab', 'performance');
            window.history.replaceState({}, '', newUrl.toString());
        } else {
            tabBtnPerf?.classList.remove('active');
            tabBtnPerf?.setAttribute('aria-selected', 'false');
            tabBtnOrder?.classList.add('active');
            tabBtnOrder?.setAttribute('aria-selected', 'true');

            panelPerf.classList.remove('active');
            panelOrder.classList.add('active');

            const newUrl = new URL(window.location.href);
            newUrl.searchParams.delete('tab');
            window.history.replaceState({}, '', newUrl.toString());
        }
    }

    if (tabBtnOrder && tabBtnPerf) {
        tabBtnOrder.addEventListener('click', () => switchModeTab('order'));
        tabBtnPerf.addEventListener('click', () => switchModeTab('performance'));
    }

    // Check URL parameters for tab initial open
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('tab') === 'performance') {
        switchModeTab('performance');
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
    const submitBtn = document.getElementById('submitBtn');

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
                senderNameInput.style.backgroundColor = '#f4ede3';
                senderNameInput.style.color = '#9b1d26';
            } else {
                senderNameInput.disabled = false;
                senderNameInput.value = senderNameInput.dataset.prevVal || '';
                senderNameInput.style.backgroundColor = '#ffffff';
                senderNameInput.style.color = '#23272e';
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

            return { hasError, errorMsg };
        });
    }

    // ==========================================
    // 3. Performance Form Handlers & Validation
    // ==========================================
    const performanceForm = document.getElementById('performanceForm');
    const perfSubmitBtn = document.getElementById('perfSubmitBtn');
    const performerNameInput = document.getElementById('performerName');
    const performerContactInput = document.getElementById('performerContact');
    const perfSongTitleInput = document.getElementById('perfSongTitle');

    if (performanceForm) {
        handleFormSubmitWithAjax(performanceForm, perfSubmitBtn, 'Đang gửi đăng ký tiết mục...', () => {
            let hasError = false;
            let errorMsg = '';

            // Check performer name
            if (!performerNameInput || performerNameInput.value.trim().length < 2) {
                hasError = true;
                errorMsg = 'Vui lòng nhập họ tên người biểu diễn hoặc tên ban nhóm của bạn.';
                performerNameInput?.focus();
            }

            // Check contact phone/Zalo
            if (!hasError && (!performerContactInput || performerContactInput.value.trim().length < 8)) {
                hasError = true;
                errorMsg = 'Vui lòng nhập số điện thoại hoặc Zalo để BTC liên hệ hẹn lịch soundcheck.';
                performerContactInput?.focus();
            }

            // Check song title
            if (!hasError && (!perfSongTitleInput || perfSongTitleInput.value.trim().length < 2)) {
                hasError = true;
                errorMsg = 'Vui lòng nhập tên bài hát bạn đăng ký biểu diễn giao lưu.';
                perfSongTitleInput?.focus();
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
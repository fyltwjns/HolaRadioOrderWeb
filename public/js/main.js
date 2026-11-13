/**
 * Client-side script for Hola Radio 20/11
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Element selectors
    const orderForm = document.getElementById('radioOrderForm');
    const isAnonymousCheck = document.getElementById('isAnonymous');
    const senderNameInput = document.getElementById('senderName');
    const senderNameGroup = document.getElementById('senderNameGroup');
    const letterContentArea = document.getElementById('letterContent');
    const charCountDisplay = document.getElementById('charCount');
    const songChips = document.querySelectorAll('.song-chip');
    const songTitleInput = document.getElementById('songTitle');
    const songArtistInput = document.getElementById('songArtist');
    const submitBtn = document.getElementById('submitBtn');

    // 2. Character counter for Letter
    if (letterContentArea && charCountDisplay) {
        const updateCharCount = () => {
            const count = letterContentArea.value.length;
            charCountDisplay.textContent = count;
            if (count < 15) {
                charCountDisplay.style.color = '#dc2626';
            } else {
                charCountDisplay.style.color = '#64748b';
            }
        };

        letterContentArea.addEventListener('input', updateCharCount);
        updateCharCount();
    }

    // 3. Anonymous toggle handler
    if (isAnonymousCheck && senderNameInput) {
        const handleAnonymousToggle = () => {
            if (isAnonymousCheck.checked) {
                senderNameInput.disabled = true;
                senderNameInput.dataset.prevVal = senderNameInput.value;
                senderNameInput.value = 'Một bạn sinh viên giấu tên';
                senderNameInput.style.backgroundColor = '#f1f5f9';
                senderNameInput.style.color = '#64748b';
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

    // 4. Quick pick song chips
    if (songChips && songChips.length > 0) {
        songChips.forEach(chip => {
            chip.addEventListener('click', () => {
                const title = chip.getAttribute('data-title');
                const artist = chip.getAttribute('data-artist');

                if (songTitleInput && title) {
                    songTitleInput.value = title;
                    songTitleInput.style.transition = 'all 0.3s ease';
                    songTitleInput.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.3)';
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

    // 5. Client-side Form Validation & Submission
    if (orderForm) {
        orderForm.addEventListener('submit', (e) => {
            let hasError = false;
            let errorMsg = '';

            // Check sender name if not anonymous
            if (!isAnonymousCheck.checked && (!senderNameInput.value || senderNameInput.value.trim().length < 2)) {
                hasError = true;
                errorMsg = 'Vui lòng nhập họ và tên của bạn hoặc tích chọn "Gửi ẩn danh".';
                senderNameInput.focus();
            }

            // Check recipient teacher
            const recipientInput = document.getElementById('recipientTeacher');
            if (!hasError && (!recipientInput.value || recipientInput.value.trim().length < 2)) {
                hasError = true;
                errorMsg = 'Vui lòng nhập tên thầy cô bạn muốn gửi gắm lời chúc 20/11.';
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

            if (hasError) {
                e.preventDefault();
                showToast(errorMsg, 'error');
                return;
            }

            // If valid, show loading state on button
            if (submitBtn) {
                const btnText = submitBtn.querySelector('.btn-text');
                const btnSpinner = submitBtn.querySelector('.btn-spinner');
                if (btnText) btnText.textContent = 'Đang gửi tâm thư đến Hola Radio...';
                if (btnSpinner) btnSpinner.style.display = 'inline-block';
                submitBtn.disabled = true;
                submitBtn.style.opacity = '0.75';
            }
        });
    }

    // 6. Toast Notification Helper
    function showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `<span>${type === 'error' ? '⚠️' : '🎵'}</span><span>${message}</span>`;
        container.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(10px)';
            toast.style.transition = 'all 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, 3200);
    }
});

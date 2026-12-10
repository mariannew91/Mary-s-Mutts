const loginPopup = document.getElementById('login-popup');
const blurOverlay = document.getElementById('blur-overlay');
const loginBtn = document.querySelectorAll('.login-btn');
const logoutBtn = document.getElementById('logout-btn');
const loginCloseBtn = document.getElementById('login-close');
const loginSubmitBtn = document.getElementById('login-submit');
const loginPassword = document.getElementById('login-password');
const calendar = document.getElementById('calendar');
const calendarLoggedOut = document.getElementById('calendar-logged-out');
const alertEl = document.getElementById('alert');
const walkDateInput = document.getElementById('walk-date');
const legend = document.getElementById('legend');
const MAX_SPACES = 4;
let lastFocusedElement = null;
let currentUserType = '';
let isLoggedIn = false;

document.addEventListener('DOMContentLoaded', () => {
    checkLoginStatus();
});

function closeLoginPopup() {
    loginPopup.style.display = 'none';
    blurOverlay.style.display = 'none';
    if (lastFocusedElement) {
        lastFocusedElement.focus();
        lastFocusedElement = null;
    }
}

if (loginBtn && loginCloseBtn && loginSubmitBtn) {
    loginBtn.forEach((btn) => {
        btn.addEventListener('click', () => {
            lastFocusedElement = document.activeElement;
            loginPopup.style.display = 'flex';
            blurOverlay.style.display = 'flex';
            loginPassword.focus();
        });
    });

    loginCloseBtn.addEventListener('click', () => {
        closeLoginPopup();
    });

    document.addEventListener('click', (e) => {
        if (e.target === blurOverlay) {
            closeLoginPopup();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (loginPopup.style.display !== 'flex') return;

        if (e.key === 'Escape') {
            closeLoginPopup();
            return;
        }

        if (e.key === 'Tab') {
            const focusableElements = loginPopup.querySelectorAll('button, input, [tabindex]:not([tabindex="-1"])');
            if (focusableElements.length === 0) return;
            const firstElement = focusableElements[0];
            const lastElement = focusableElements[focusableElements.length - 1];

            if (e.shiftKey && document.activeElement === firstElement) {
                e.preventDefault();
                lastElement.focus();
            } else if (!e.shiftKey && document.activeElement === lastElement) {
                e.preventDefault();
                firstElement.focus();
            }
        }
    });

    const loginForm = document.getElementById('login-form');

    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            const response = await fetch('/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password: loginPassword.value }),
            });

            if (response.ok) {
                const data = await response.json();
                if (alertEl) alertEl.style.display = 'none';
                currentUserType = data.userType;
                localStorage.setItem('userType', data.userType);
                localStorage.setItem('isLoggedIn', 'true');
                checkLoginStatus();
                closeLoginPopup();
                loginPassword.value = '';
            } else {
                if (alertEl) alertEl.style.display = 'block';
            }
        });
    }
}

function checkLoginStatus() {
    isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    currentUserType = localStorage.getItem('userType');
    if (isLoggedIn) {
        loginBtn.forEach((btn) => {
            btn.style.display = 'none';
        });
        if (logoutBtn) logoutBtn.style.display = 'inline-block';
        if (calendarLoggedOut) calendarLoggedOut.style.display = 'none';
        if (calendar) calendar.style.display = 'flex';
        legend.style.display = 'flex';
        if (currentUserType === 'admin') {
            dayForm.style.display = 'flex';
        } else {
            dayForm.style.display = 'none';
        }
    } else {
        loginBtn.forEach((btn) => {
            btn.style.display = 'inline-block';
        });
        if (logoutBtn) logoutBtn.style.display = 'none';
        if (calendar) calendar.style.display = 'none';
        if (calendarLoggedOut) calendarLoggedOut.style.display = 'flex';
        legend.style.display = 'none';
    }
}

if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
        localStorage.setItem('isLoggedIn', 'false');
        checkLoginStatus();
    });
}

// Calendar //

const now = new Date();
let viewYear = now.getFullYear();
let viewMonth = now.getMonth();

const prevMonthBtn = document.getElementById('prev-month');
const nextMonthBtn = document.getElementById('next-month');

function getMaxMonth() {
    let maxYear = now.getFullYear();
    let maxMonth = now.getMonth() + 12;
    if (maxMonth > 11) {
        maxYear += Math.floor(maxMonth / 12);
        maxMonth %= 12;
    }
    return { maxYear, maxMonth };
}

function updateNavButtons() {
    const { maxYear, maxMonth } = getMaxMonth();

    if (prevMonthBtn) {
        prevMonthBtn.disabled =
            viewYear === now.getFullYear() && viewMonth === now.getMonth();
    }

    if (nextMonthBtn) {
        nextMonthBtn.disabled =
            viewYear === maxYear && viewMonth === maxMonth;
    }
}

function updateSpacesDropdown() {
    const inputEl = document.getElementById('spaces-left');
    const actionEl = document.getElementById('action-type');
    if (!walkDateInput || !inputEl) return;

    const selectedDate = walkDateInput.value;
    const remainingSpaces =
        window.currentSpaceMap && selectedDate in window.currentSpaceMap
            ? window.currentSpaceMap[selectedDate]
            : MAX_SPACES;

    const action = actionEl ? actionEl.value : 'book';
    if (action === 'day-off') {
        inputEl.innerHTML = '<option value="0">0</option>';
        inputEl.value = '0';
        inputEl.disabled = true;
        return;
    }

    if (remainingSpaces < 0 && action === 'cancel') {
        inputEl.value = String(MAX_SPACES);
    }
    inputEl.disabled = false;
    const maxSpaces = action === 'cancel' ? MAX_SPACES - remainingSpaces : remainingSpaces;

    const optionLimit = Math.max(0, maxSpaces);
    inputEl.innerHTML = '';
    for (let i = 0; i <= optionLimit; i++) {
        const option = document.createElement('option');
        option.value = String(i);
        option.textContent = String(i);
        inputEl.appendChild(option);
    }

    inputEl.min = '0';
    inputEl.max = String(maxSpaces);

    if (Number(inputEl.value) > maxSpaces) {
        inputEl.value = String(maxSpaces);
    }
}

async function loadCalendar() {
    const response = await fetch('/days');
    const days = await response.json();
    const grid = document.getElementById('calendar-grid');
    const monthLabel = document.getElementById('month-label');
    grid.innerHTML = '';

    const spaceMap = {};
    for (const row of days) {
        const d = new Date(row.booking_date);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        spaceMap[key] = row.spaces_left;
    }

    window.currentSpaceMap = spaceMap;

    if (monthLabel) {
        monthLabel.textContent = new Date(viewYear, viewMonth, 1).toLocaleDateString('en-GB', {
            month: 'long',
            year: 'numeric',
        });
    }

    const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    for (const label of weekdays) {
        const header = document.createElement('div');
        header.className = 'weekday-header';
        header.textContent = label;
        grid.appendChild(header);
    }

    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    if (walkDateInput) {
        const existingDay = walkDateInput.value ? Number(walkDateInput.value.split('-')[2]) : 1;
        const clampedDay = Math.min(existingDay, daysInMonth);
        walkDateInput.value = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(clampedDay).padStart(2, '0')}`;
    }
    updateSpacesDropdown();
    const firstDayIndex = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;

    for (let i = 0; i < firstDayIndex; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.className = 'day-cell empty-cell';
        grid.appendChild(emptyCell);
    }

    for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
        const mm = String(viewMonth + 1).padStart(2, '0');
        const dd = String(dayNum).padStart(2, '0');
        const isoDate = `${viewYear}-${mm}-${dd}`;

        const cell = document.createElement('div');
        cell.dataset.date = isoDate;
        cell.className = 'day-cell';
        const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        if (isoDate < todayIso) {
            cell.classList.add('past-day');
        }
        const isPast = isoDate < todayIso;
        if (isPast) {
            cell.classList.remove('full-day');
            cell.innerHTML = `<p>${dayNum}</p>`;
        } else if (isoDate in spaceMap) {
            const spotsLeft = spaceMap[isoDate];
            if (spotsLeft < 0) {
                cell.classList.remove('full-day');
                cell.classList.add('day-off');
                cell.innerHTML = `<p>${dayNum}</p><h3>Off</h3>`;
            } else if (spotsLeft === 0) {
                cell.classList.remove('day-off');
                cell.classList.add('full-day');
                cell.innerHTML = `<p>${dayNum}</p><h3>Full</h3>`;
            } else if (spotsLeft >= 1 && spotsLeft <= MAX_SPACES - 1) {
                cell.classList.remove('day-off');
                cell.classList.remove('full-day');
                const label = spotsLeft === 1 ? 'spot left' : 'spots left';
                cell.innerHTML = `<p>${dayNum}</p><h3>${spotsLeft} <span class="space-label">${label}</span></h3>`;
            } else {
                cell.classList.remove('day-off');
                cell.classList.remove('full-day');
                cell.innerHTML = `<p>${dayNum}</p>`;
            }
        } else {
            cell.classList.remove('full-day');
            cell.innerHTML = `<p>${dayNum}</p>`;
        }

        if (!isPast && walkDateInput) {
            cell.addEventListener('click', () => {
                walkDateInput.value = isoDate;
                updateSpacesDropdown();
                updateSelectedDayCell();
            });
        }

        grid.appendChild(cell);
    }

    const lastDayIndex = (new Date(viewYear, viewMonth, daysInMonth).getDay() + 6) % 7;
    const trailingEmptyCells = 6 - lastDayIndex;
    for (let i = 0; i < trailingEmptyCells; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.className = 'day-cell empty-cell';
        grid.appendChild(emptyCell);
    }

    updateNavButtons();
}

if (prevMonthBtn) {
    prevMonthBtn.addEventListener('click', () => {
        const isAtCurrentMonth =
            viewYear === now.getFullYear() && viewMonth === now.getMonth();
        if (isAtCurrentMonth) {
            updateNavButtons();
            return;
        }

        viewMonth -= 1;
        if (viewMonth < 0) {
            viewMonth = 11;
            viewYear -= 1;
        }
        loadCalendar();
    });
}

if (nextMonthBtn) {
    nextMonthBtn.addEventListener('click', () => {
        const { maxYear, maxMonth } = getMaxMonth();
        const isAtMaxMonth = viewYear === maxYear && viewMonth === maxMonth;
        if (isAtMaxMonth) {
            updateNavButtons();
            return;
        }

        viewMonth += 1;
        if (viewMonth > 11) {
            viewMonth = 0;
            viewYear += 1;
        }
        loadCalendar();
    });
}

const dayForm = document.getElementById('day-form');
if (dayForm) {
    dayForm.addEventListener('submit', async (event) => {
        event.preventDefault();

        const booking_date = document.getElementById('walk-date').value;
        const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        if (!booking_date || booking_date < todayIso) {
            return;
        }

        const action = document.getElementById('action-type')?.value || 'book';
        const spaces_left = action === 'day-off' ? -1 : Number(document.getElementById('spaces-left').value);

        await fetch('/days', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ booking_date, spaces_left, action }),
        });
        document.getElementById('spaces-left').value = '0';

        await loadCalendar();
        document.getElementById('spaces-left').value = '0';
        updateSpacesDropdown();
    });
}

loadCalendar();

if (walkDateInput) {
    walkDateInput.addEventListener('change', () => {
        updateSpacesDropdown();
        if (!walkDateInput.value) {
            updateSelectedDayCell();
            return;
        }
        const [yearStr, monthStr] = walkDateInput.value.split('-');
        const nextYear = Number(yearStr);
        const nextMonth = Number(monthStr) - 1;
        if (!Number.isNaN(nextYear) && !Number.isNaN(nextMonth)) {
            viewYear = nextYear;
            viewMonth = nextMonth;
            loadCalendar().then(updateSelectedDayCell);
        } else {
            updateSelectedDayCell();
        }
    });
}

const actionTypeSelect = document.getElementById('action-type');
if (actionTypeSelect) {
    actionTypeSelect.addEventListener('change', updateSpacesDropdown);
}

function updateSelectedDayCell() {
    document.querySelectorAll('.day-cell.selected').forEach((el) => {
        el.classList.remove('selected');
    });
    if (!walkDateInput || !walkDateInput.value) return;
    const match = document.querySelector(`.day-cell[data-date="${walkDateInput.value}"]`);
    if (match && !match.classList.contains('past-day')) {
        match.classList.add('selected');
    }
}

document.addEventListener('click', (e) => {
    const clickedCell = e.target.closest('.day-cell');
    const clickedForm = e.target.closest('#day-form');
    if (!clickedCell && !clickedForm) {
        document.querySelectorAll('.day-cell.selected').forEach((el) => {
            el.classList.remove('selected');
        });
    }
});
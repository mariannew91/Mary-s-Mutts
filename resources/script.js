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
        cell.className = 'day-cell';

        if (isoDate in spaceMap) {
            const spaces = spaceMap[isoDate];
            let status;
            if (spaces === 0) {
                status = 'Full';
                cell.classList.add('full-day');
            } else if (spaces === 1) {
                status = `1 <span class="space-label">spot left</span>`;
            } else {
                status = `${spaces} <span class="space-label">spots left</span>`;
            }
            cell.innerHTML = `<p>${dayNum}</p><h3>${status}</h3>`;
        } else {
            cell.innerHTML = `<p>${dayNum}</p>`;
        }

        grid.appendChild(cell);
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
        const spaces_left = Number(document.getElementById('spaces-left').value);

        await fetch('/days', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ booking_date, spaces_left }),
        });
        document.getElementById('spaces-left').value = '0';

        loadCalendar();
    });
}

loadCalendar();
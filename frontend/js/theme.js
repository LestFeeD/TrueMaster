// theme.js
function initTheme() {
    const savedTheme = localStorage.getItem('crm-theme');
    const body = document.body;
    if (savedTheme === 'light') {
        body.classList.add('light');
    } else {
        body.classList.remove('light');
    }
    // Обновить иконку кнопки, если она уже есть
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.textContent = body.classList.contains('light') ? '☀️' : '🌙';
    }
}

function toggleTheme() {
    const body = document.body;
    if (body.classList.contains('light')) {
        body.classList.remove('light');
        localStorage.setItem('crm-theme', 'dark');
    } else {
        body.classList.add('light');
        localStorage.setItem('crm-theme', 'light');
    }
    // Обновить иконку кнопки
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.textContent = body.classList.contains('light') ? '☀️' : '🌙';
    }
}

// Автоматически применить сохранённую тему при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    // Если есть кнопка переключения – добавить обработчик
    const toggleBtn = document.getElementById('themeToggle');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', toggleTheme);
    }
});
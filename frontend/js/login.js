function getUserRoleFromToken(token) {
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        let role = null;
        const rolesObj = payload.role;
        if (Array.isArray(rolesObj) && rolesObj.length > 0) {
            const first = rolesObj[0];
            role = typeof first === 'string' ? first : first.authority;
        } else if (typeof rolesObj === 'string') {
            role = rolesObj;
        }
        switch (role) {
            case 'MANAGER': return 'Менеджер';
            case 'SENIOR_MASTER': return 'Старший мастер';
            case 'ADMINISTRATOR': return 'Администратор';
            case 'MASTER': return 'Мастер';
            default: return null;
        }
    } catch(e) {
        console.error('Ошибка парсинга JWT', e);
        return null;
    }
} 
 
 
 async function login() {
            const email = document.getElementById('email').value;
            const password = document.getElementById('password').value;
            const errorElement = document.getElementById('error');

            try {
                const response = await fetch('/api2/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, password })
                });

               if (response.ok) {
            const data = await response.json();
            localStorage.setItem('jwtToken', data.token);
            const role = getUserRoleFromToken(data.token);
            // Перенаправление в зависимости от роли
            if (role === 'Мастер') {
                window.location.href = '/task.html';
            } else {
                window.location.href = '/main.html';
            }
        } else {
                    errorElement.style.display = 'block';
                }
            } catch (err) {
                console.error('Ошибка сети:', err);
            }
        }

              function initTheme() {
            const savedTheme = localStorage.getItem('crm-theme');
            const body = document.body;
            const themeToggle = document.getElementById('themeToggle');
            if (savedTheme === 'light') {
                body.classList.add('light');
                if (themeToggle) themeToggle.textContent = '☀️';
            } else {
                body.classList.remove('light');
                if (themeToggle) themeToggle.textContent = '🌙';
            }
        }

        function toggleTheme() {
            const body = document.body;
            const themeToggle = document.getElementById('themeToggle');
            if (body.classList.contains('light')) {
                body.classList.remove('light');
                localStorage.setItem('crm-theme', 'dark');
                themeToggle.textContent = '🌙';
            } else {
                body.classList.add('light');
                localStorage.setItem('crm-theme', 'light');
                themeToggle.textContent = '☀️';
            }
        }

         document.addEventListener('DOMContentLoaded', () => {
            initTheme();
            const toggleBtn = document.getElementById('themeToggle');
            if (toggleBtn) {
                toggleBtn.addEventListener('click', toggleTheme);
            }

            // Скрывать ошибку при вводе
            const emailInput = document.getElementById('email');
            const passwordInput = document.getElementById('password');
            const errorDiv = document.getElementById('error');
            if (emailInput && passwordInput) {
                const hideError = () => errorDiv.classList.add('hide');
                emailInput.addEventListener('input', hideError);
                passwordInput.addEventListener('input', hideError);
            }
        });
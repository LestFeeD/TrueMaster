 document.addEventListener("DOMContentLoaded", () => {
      const links = document.querySelectorAll(".menu__item a");
      const current = window.location.pathname;

      links.forEach(link => {
        if (current.includes(link.getAttribute("href"))) {
          link.parentElement.classList.add("menu__item--active");
        }
      });
    });




let currentUserRole = null;

document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem('jwtToken');
    if (!token) {
        window.location.href = '/login.html';
        return;
    }
    const userData = parseJwt(token);
    if (userData && userData.name) {
        document.querySelector('.header__user').textContent = `Привет, ${userData.name}`;
        currentUserRole = getUserRoleFromToken(token);
    } else {
        window.location.href = '/login.html';
    }

     applyRoleBasedVisibility();

});



function getUserRoleFromToken(token) {
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        let role = null;
        const rolesObj = payload.role;
        if (Array.isArray(rolesObj) && rolesObj.length > 0) {
            const firstRole = rolesObj[0];
            if (typeof firstRole === 'string') {
                role = firstRole;
            } else if (firstRole && firstRole.authority) {
                role = firstRole.authority;
            }
        } else if (typeof rolesObj === 'string') {
            role = rolesObj;
        }
        // Маппинг роли на русское название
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

function isManager() { return currentUserRole === 'Менеджер'; }
function isSeniorMaster() { return currentUserRole === 'Старший мастер'; }
function isAdmin() { return currentUserRole === 'Администратор'; }
function isMaster() {
    return currentUserRole === 'Мастер';
}
function applyRoleBasedVisibility() {
    // ===== 1. Скрыть кнопку "+ Новая заявка" для менеджера и старшего мастера =====
   
      const menuItems = {
                requests: document.querySelector('.menu__list a[href="main.html"]')?.parentElement,
        tasks: document.querySelector('.menu__list a[href="task.html"]')?.parentElement,
        supplies: document.querySelector('.menu__list a[href="supplies.html"]')?.parentElement,
        payments: document.querySelector('.menu__list a[href="payment.html"]')?.parentElement,
        stats: document.querySelector('.menu__list a[href="mainInf.html"]')?.parentElement,
        users: document.querySelector('.menu__list a[href="user.html"]')?.parentElement
    };

    if (isManager()) {
        if (menuItems.tasks) menuItems.tasks.style.display = 'none';
        if (menuItems.users) menuItems.users.style.display = 'none';
    }
    else if (isSeniorMaster()) {
        if (menuItems.supplies) menuItems.supplies.style.display = 'none';
        if (menuItems.payments) menuItems.payments.style.display = 'none';
        if (menuItems.stats) menuItems.stats.style.display = 'none';
        if (menuItems.users) menuItems.users.style.display = 'none';
    }
    else if (isMaster()) {
        // Скрыть всё, кроме задач
        Object.values(menuItems).forEach(item => {
            if (item && item !== menuItems.tasks) item.style.display = 'none';
        });
    }
    
    // ===== 3. Для старшего мастера – при открытии редактирования заблокировать все поля, кроме мастеров =====
    // Это делается не в applyRoleBasedVisibility, а внутри openEditRequestModal (см. ниже)
    
    // ===== 4. Для менеджера – скрыть вкладку "Задачи" и кнопку "Редактировать заказ" в модалке просмотра =====
    // Эти изменения применяются каждый раз при открытии модалки, поэтому код будет внутри openOrderModal
}



const originalFetch = window.fetch;
window.fetch = function(url, options = {}) {
    const token = localStorage.getItem('jwtToken');
    if (token) {
        options.headers = {
            ...options.headers,
            'Authorization': `Bearer ${token}`
        };
    }
    return originalFetch.call(this, url, options);
};
document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem('jwtToken');
    if (!token) {
        window.location.href = '/login.html';
        return;
    }

    const userData = parseJwt(token);
    if (userData && userData.name) {
        // Подставляем имя из токена в заголовок
        document.querySelector('.header__user').textContent = `Привет, ${userData.name}`;
    } else {
        window.location.href = '/login.html';
    }
});

function parseJwt(token) {
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        // Расшифровка с поддержкой UTF-8
        const decoded = decodeURIComponent(
            window.atob(base64)
                .split('')
                .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                .join('')
        );
        return JSON.parse(decoded);
    } catch (e) {
        console.error('Ошибка парсинга JWT', e);
        return null;
    }
}


    // Функция для форматирования денег
function formatMoney(value) {
    if (value === undefined || value === null) return '0.00 ₽';
    const num = typeof value === 'number' ? value : parseFloat(value);
    if (isNaN(num)) return '0.00 ₽';
    const parts = num.toFixed(2).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return parts.join('.') + ' ₽';
}

// Функция для форматирования процентов с знаком
function formatPercent(value) {
    const sign = value >= 0 ? '+' : '';
    return `${sign}${Math.round(value)}% от вчерашнего`;
}

// Обновление карточек
function updateCards(data) {
    const today = data.today;

    // Продажи сегодня
    const salesEl = document.querySelector('.dashboard__stats .stat:first-child .stat__value');
    if (salesEl) salesEl.textContent = formatMoney(today.sales);
    const salesChangeEl = document.querySelector('.dashboard__stats .stat:first-child .stat__change');
    if (salesChangeEl) {
        salesChangeEl.textContent = formatPercent(today.salesChangePercent);
        salesChangeEl.className = `stat__change ${today.salesChangePercent >= 0 ? 'stat__change--up' : 'stat__change--down'}`;
    }

    // Заявки сегодня
    const ordersEl = document.querySelector('.dashboard__stats .stat:nth-child(2) .stat__value');
    if (ordersEl) ordersEl.textContent = today.ordersCount;
    const ordersChangeEl = document.querySelector('.dashboard__stats .stat:nth-child(2) .stat__change');
    if (ordersChangeEl) {
        ordersChangeEl.textContent = formatPercent(today.ordersChangePercent);
        ordersChangeEl.className = `stat__change ${today.ordersChangePercent >= 0 ? 'stat__change--up' : 'stat__change--down'}`;
    }

    // Проданные товары
    const productsEl = document.querySelector('.dashboard__stats .stat:nth-child(3) .stat__value');
    if (productsEl) productsEl.textContent = today.soldProducts;
    const productsChangeEl = document.querySelector('.dashboard__stats .stat:nth-child(3) .stat__change');
    if (productsChangeEl) {
        productsChangeEl.textContent = formatPercent(today.soldProductsChangePercent);
        productsChangeEl.className = `stat__change ${today.soldProductsChangePercent >= 0 ? 'stat__change--up' : 'stat__change--down'}`;
    }

    // Новый работник
    const employeesEl = document.querySelector('.dashboard__stats .stat:nth-child(4) .stat__value');
    if (employeesEl) employeesEl.textContent = today.newEmployees;
    const employeesChangeEl = document.querySelector('.dashboard__stats .stat:nth-child(4) .stat__change');
    if (employeesChangeEl) {
        employeesChangeEl.textContent = formatPercent(today.newEmployeesChangePercent);
        employeesChangeEl.className = `stat__change ${today.newEmployeesChangePercent >= 0 ? 'stat__change--up' : 'stat__change--down'}`;
    }
}

// Топ продаж товаров
function updateTopProducts(products) {
    const tbody = document.querySelector('.dashboard__sales tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    products.forEach(p => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${p.rank}</td>
            <td>${escapeHtml(p.name)}</td>
            <td>
                <div class="progress">
                    <div class="progress__bar" style="width:${p.popularity}%"></div>
                </div>
            </td>
            <td>${p.salesPercent.toFixed(0)}%</td>
        `;
        tbody.appendChild(tr);
    });
}

// Вспомогательная функция для построения ломаной линии
function buildPath(points, width, height) {
    if (!points.length) return '';
    const stepX = width / (points.length - 1);
    const maxVal = Math.max(...points, 0.01);
    let path = `M0,${height - (points[0] / maxVal) * height}`;
    for (let i = 1; i < points.length; i++) {
        const x = i * stepX;
        const y = height - (points[i] / maxVal) * height;
        path += ` L${x},${y}`;
    }
    return path;
}

// Обновление графика "Рабочая эффективность"
function updateEfficiencyChart(weeklyPerf) {
    const current = weeklyPerf.currentMonth;
    const previous = weeklyPerf.previousMonth;
    const width = 400, height = 120;
    
    const currArr = (current && current.length) ? current : [0];
    const prevArr = (previous && previous.length) ? previous : [0];
    
    const allValues = [...currArr, ...prevArr];
    const maxVal = Math.max(...allValues, 0.01);
    const stepX = currArr.length > 1 ? width / (currArr.length - 1) : width;
    
    // Путь для предыдущего месяца
    let prevPath = `M0,${height - (prevArr[0] / maxVal) * height}`;
    for (let i = 1; i < prevArr.length; i++) {
        const x = i * stepX;
        const y = height - (prevArr[i] / maxVal) * height;
        prevPath += ` L${x},${y}`;
    }
    prevPath += ` L${width},${height} L0,${height} Z`;
    
    // Путь для текущего месяца
    let currPath = `M0,${height - (currArr[0] / maxVal) * height}`;
    for (let i = 1; i < currArr.length; i++) {
        const x = i * stepX;
        const y = height - (currArr[i] / maxVal) * height;
        currPath += ` L${x},${y}`;
    }
    currPath += ` L${width},${height} L0,${height} Z`;
    
    document.querySelector('.employees-area--prev')?.setAttribute('d', prevPath);
    document.querySelector('.employees-area--current')?.setAttribute('d', currPath);
    
    // Обновление кружков
    const prevCircles = document.querySelectorAll('.employees-point.prev');
    prevCircles.forEach((circle, idx) => {
        if (idx < prevArr.length) {
            const x = idx * stepX;
            const y = height - (prevArr[idx] / maxVal) * height;
            circle.setAttribute('cx', x);
            circle.setAttribute('cy', y);
            circle.style.display = 'block';
        } else circle.style.display = 'none';
    });
    
    const currCircles = document.querySelectorAll('.employees-point.current');
    currCircles.forEach((circle, idx) => {
        if (idx < currArr.length) {
            const x = idx * stepX;
            const y = height - (currArr[idx] / maxVal) * height;
            circle.setAttribute('cx', x);
            circle.setAttribute('cy', y);
            circle.style.display = 'block';
        } else circle.style.display = 'none';
    });
    
    const prevTotal = prevArr.reduce((s, v) => s + v, 0);
    const currTotal = currArr.reduce((s, v) => s + v, 0);
    
    // Безопасное обновление текстов
    const prevValueSpan = document.querySelector('.employees-stat__circle--prev')?.closest('.employees-stat')?.querySelector('.employees-stat__value');
    const currValueSpan = document.querySelector('.employees-stat__circle--current')?.closest('.employees-stat')?.querySelector('.employees-stat__value');
    if (prevValueSpan) prevValueSpan.textContent = formatMoney(prevTotal);
    if (currValueSpan) currValueSpan.textContent = formatMoney(currTotal);
}

// Обновление "Заработок компании"
function updateCompanyEarnings(earnings) {
    const totalEl = document.querySelector('.profit__value');
    if (totalEl) totalEl.textContent = formatMoney(earnings.total);
    const changeEl = document.querySelector('.profit__change');
    if (changeEl) {
        const sign = earnings.changePercent >= 0 ? '+' : '';
        changeEl.textContent = `${sign}${earnings.changePercent}% от прошлого месяца`;
        changeEl.className = `profit__change ${earnings.changePercent >= 0 ? 'profit__change--up' : 'profit__change--down'}`;
    }
    const percentEl = document.querySelector('.gauge__percent');
    if (percentEl) percentEl.textContent = `${earnings.targetPercent}%`;

    // Обновление кругового индикатора (gauge)
    const percent = Math.min(100, Math.max(0, earnings.targetPercent));
    const angle = (percent / 100) * Math.PI; // угол от 0 до pi (180 градусов)
    const radius = 80;
    const centerX = 100, centerY = 100;
    const startX = 20, startY = 100; // точка начала (угол pi)
    const endX = centerX + radius * Math.cos(Math.PI - angle);
    const endY = centerY - radius * Math.sin(Math.PI - angle);
    // Для дуги используем sweep-flag = 0 или 1
    const largeArc = angle > Math.PI / 2 ? 1 : 0;
    const pathData = `M${startX},${startY} A${radius},${radius} 0 ${largeArc} 1 ${endX},${endY}`;
    const progressPath = document.querySelector('.gauge__progress');
    if (progressPath) progressPath.setAttribute('d', pathData);
}

// Обновление графика посещений
function updateVisitsChart(visits) {
    const width = 480, height = 120;
    const maxVal = Math.max(...visits, 0.01);
    const stepX = width / (visits.length - 1);
    let path = `M0,${height - (visits[0] / maxVal) * height}`;
    for (let i = 1; i < visits.length; i++) {
        const x = i * stepX;
        const y = height - (visits[i] / maxVal) * height;
        path += ` L${x},${y}`;
    }
    path += ` L${width},${height} L0,${height} Z`;
    
    const areaPath = document.querySelector('.visits-area');
    if (areaPath) {
        areaPath.setAttribute('d', path);
        // Отключаем маску, которая скрывает график
        areaPath.removeAttribute('mask');
        // Делаем заливку более насыщенной
        areaPath.setAttribute('fill', 'rgba(169, 223, 216, 0.8)');
        // Увеличиваем толщину линии для лучшей видимости (опционально)
        areaPath.setAttribute('stroke', 'rgba(169, 223, 216, 1)');
        areaPath.setAttribute('stroke-width', '2');
    }
    
    // Точки (как у вас)
    let existingCircles = document.querySelectorAll('.visits-point');
    existingCircles.forEach(c => c.remove());
    const svg = document.querySelector('.visits-chart-svg');
    if (svg) {
        for (let i = 0; i < visits.length; i++) {
            const x = i * stepX;
            const y = height - (visits[i] / maxVal) * height;
            const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
            circle.setAttribute('cx', x);
            circle.setAttribute('cy', y);
            circle.setAttribute('r', '2.5');
            circle.setAttribute('fill', 'rgba(169, 223, 216, 1)');
            circle.classList.add('visits-point');
            svg.appendChild(circle);
        }
    }
    
    // Обновление оси Y
    const yLabels = document.querySelectorAll('.visits-y-axis span');
    if (yLabels.length) {
        const maxLabel = maxVal.toFixed(0);
        const step = maxVal / 5;
        for (let i = 0; i < yLabels.length; i++) {
            const labelValue = maxVal - step * i;
            yLabels[i].textContent = labelValue >= 0 ? Math.round(labelValue).toString() : '0';
        }
    }
}

// Получение данных и рендер
async function loadDashboard() {
    try {
        const response = await fetch('/api1/dashboard-stats');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();

        updateCards(data);
        updateTopProducts(data.topProducts);
        updateEfficiencyChart(data.weeklyPerformance);
        updateCompanyEarnings(data.companyEarnings);
        updateVisitsChart(data.monthlyVisits);
    } catch (err) {
        console.error('Ошибка загрузки дашборда:', err);
        // Показать ошибку на странице
        const cards = document.querySelector('.dashboard__stats');
        if (cards) cards.insertAdjacentHTML('afterend', '<div class="error">Ошибка загрузки данных</div>');
    }
}

// Вызов при загрузке страницы
document.addEventListener('DOMContentLoaded', loadDashboard);

// Простейшая защита от XSS
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}
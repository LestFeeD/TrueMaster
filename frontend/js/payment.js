let currentPage = 0;
let pageSize = 10;
let totalPages = 0;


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


// ===== Вспомогательные функции =====
function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('ru-RU');
}


function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}


async function loadPaymentMethods() {
    try {
        const res = await fetch('/api1/payments');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const methods = await res.json();
        console.log('Загружены способы оплаты:', methods);
        
        // Находим dropdown по более надёжному селектору
        const dropdown = document.querySelector('.filter.filter--dropdown .dropdown');
        if (!dropdown) {
            console.error('Не найден dropdown для способов оплаты');
            return;
        }
        const menu = dropdown.querySelector('.dropdown__menu');
        const trigger = dropdown.querySelector('.dropdown__trigger');
        if (!menu || !trigger) {
            console.error('Не найдены элементы меню или триггера');
            return;
        }
        let searchInput = menu.querySelector('.dropdown__search');
        if (!searchInput) {
            searchInput = document.createElement('input');
            searchInput.className = 'dropdown__search';
            searchInput.type = 'text';
            searchInput.placeholder = 'Поиск типа платежа';
        }
        
        menu.innerHTML = '';
        menu.appendChild(searchInput);
        
        methods.forEach(m => {
            const label = document.createElement('label');
            label.className = 'dropdown__item';
label.innerHTML = `<input type="checkbox" value="${m.id}"> ${m.name}`;
            menu.appendChild(label);
        });
        
        const checkboxes = menu.querySelectorAll('input[type="checkbox"]');
        const updateTrigger = () => {
            const selected = Array.from(checkboxes)
                .filter(cb => cb.checked)
                .map(cb => cb.parentElement.textContent.trim());
            trigger.textContent = selected.length ? selected.join(', ') : 'Выберите тип платежа';
        };
        checkboxes.forEach(cb => cb.addEventListener('change', updateTrigger));
        updateTrigger();
        
        const newTrigger = trigger.cloneNode(true);
        trigger.parentNode.replaceChild(newTrigger, trigger);
        const finalTrigger = dropdown.querySelector('.dropdown__trigger');
        finalTrigger.addEventListener('click', (e) => {
            e.stopPropagation();
            document.querySelectorAll('.dropdown__menu').forEach(m => {
                if (m !== menu) m.style.display = 'none';
            });
            menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
        });
        
        const items = menu.querySelectorAll('.dropdown__item');
        searchInput.addEventListener('input', (e) => {
            const val = e.target.value.toLowerCase();
            items.forEach(item => {
                const text = item.textContent.toLowerCase();
                item.style.display = text.includes(val) ? 'flex' : 'none';
            });
        });
        
        document.addEventListener('click', (e) => {
            if (!dropdown.contains(e.target)) {
                menu.style.display = 'none';
            }
        });
        
    } catch (err) {
        console.error('Ошибка загрузки способов оплаты:', err);
    }
}

async function loadPayments(resetPage = true) {
    if (resetPage) currentPage = 0;
    const filters = getPaymentFilters();
    filters.page = currentPage;
    filters.size = pageSize;

    try {
        const response = await fetch('/api1/payments', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(filters)
        });
        const data = await response.json(); // { dtoList, pageNumber, elementToPage, countPage, countElements }
        totalPages = data.countPage;
        currentPage = data.pageNumber;
        renderPaymentsTable(data.dtoList);
    //    updateStatsFromPayments(data.dtoList); // если нужно обновить статистику
        renderPagination();
    } catch (err) {
        console.error('Ошибка загрузки платежей:', err);
    }
}

function renderPaymentsTable(payments) {
    const tbody = document.querySelector('.userstable .tablebody');
    if (!tbody) return;
    tbody.innerHTML = '';
    if (!payments.length) {
        tbody.innerHTML = `</td><td colspan="8">Нет платежей</td></tr>`;
        return;
    }
    payments.forEach(p => {
        const row = document.createElement('tr');
        row.className = 'tablerow';
        row.dataset.id = p.id;
        row.innerHTML = `
            <td class="tableactions">
                <div class="actions">
                    <div class="actions__trigger">☰</div>   <!-- исправлено -->
                    <div class="actions__menu">
                        <div class="actions__item" data-action="print">Печать</div>
                    </div>
                </div>
              </td>
              <td>${formatDate(p.datePayment)}</td>
              <td>${formatMoney(p.amount)}</td>
              <td>${escapeHtml(p.paymentMethod)}</td>
              <td>${escapeHtml(p.orderName || '—')}</td>
              <td>${escapeHtml(p.counterpartyName || '—')}</td>
              <td>${escapeHtml(p.comment || '—')}</td>
        `;
        tbody.appendChild(row);
    });
    // НЕ вызываем здесь attachActionsHandlers – инициализация меню делается один раз
}

function attachActionsHandlers() {
    document.querySelectorAll('.actions').forEach(container => {
        const trigger = container.querySelector('.actionstrigger');
        const menu = container.querySelector('.actions__menu');
        if (!trigger || !menu) return;
        trigger.removeEventListener('click', trigger._handler);
        const handler = (e) => {
            e.stopPropagation();
            document.querySelectorAll('.actions__menu').forEach(m => {
                if (m !== menu) m.style.display = 'none';
            });
            menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
        };
        trigger.addEventListener('click', handler);
        trigger._handler = handler;
    });
    document.addEventListener('click', () => {
        document.querySelectorAll('.actions__menu').forEach(m => m.style.display = 'none');
    });
}

function initActionsMenu() {
    // Закрытие всех меню при клике вне
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.actions')) {
            document.querySelectorAll('.actions__menu').forEach(menu => {
                menu.style.display = 'none';
            });
        }
    });

    // Открытие/закрытие по клику на ☰
    document.addEventListener('click', (e) => {
        const trigger = e.target.closest('.actions__trigger');
        if (!trigger) return;
        e.preventDefault();
        e.stopPropagation();
        const actions = trigger.closest('.actions');
        if (!actions) return;
        const menu = actions.querySelector('.actions__menu');
        if (!menu) return;
        // Закрыть все другие меню
        document.querySelectorAll('.actions__menu').forEach(m => {
            if (m !== menu) m.style.display = 'none';
        });
        // Переключить текущее
        menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
    });

    // Обработка выбора пункта меню (печать)
    document.addEventListener('click', (e) => {
        const item = e.target.closest('.actions__item');
        if (!item) return;
        e.stopPropagation();
        const actions = item.closest('.actions');
        const row = actions?.closest('.tablerow');
        if (!row) return;
        const paymentId = row.dataset.id;
        if (item.textContent.trim() === 'Печать') {
            printPayment(paymentId);  // должна быть реализована
        }
        // Закрыть меню после выбора
        const menu = actions?.querySelector('.actions__menu');
        if (menu) menu.style.display = 'none';
    });
}

function getPaymentFilters() {
    const paymentCheckboxes = document.querySelectorAll('.filter.filter--dropdown .dropdown input:checked');
    let paymentMethod = paymentCheckboxes.length ? parseInt(paymentCheckboxes[0].value) : null;

    const employeeCheckbox = document.querySelector('.payments-filters__left .dropdown:last-child input:checked');
    const employeeId = employeeCheckbox ? parseInt(employeeCheckbox.value) : null;

    const fromInput = document.getElementById('paymentDateFrom');
    const toInput = document.getElementById('paymentDateTo');

    const datePaymentFrom = fromInput && fromInput.value ? fromInput.value : null;
    const datePaymentTo = toInput && toInput.value ? toInput.value : null;

    console.log('Фильтр:', { datePaymentFrom, datePaymentTo });

    return {
        page: currentPage,
        size: pageSize,
        sortedField: 'datePayment',
        sortDirection: 'desc',
        paymentMethod,
        datePaymentFrom,
        datePaymentTo,
        employeeId
    };
}

function renderPagination() {
    const container = document.querySelector('.pagination-container');
    if (!container) return;
    container.innerHTML = '';
    if (totalPages <= 1) return;
    for (let i = 0; i < totalPages; i++) {
        const btn = document.createElement('button');
        btn.textContent = i + 1;
        btn.classList.add('pagination__btn');
        if (i === currentPage) btn.classList.add('active');
        btn.addEventListener('click', () => {
            currentPage = i;
            loadPayments(false);
            refreshStatistics();
        });
        container.appendChild(btn);
    }
}

function bindPaymentFilters() {
    const periodBtns = document.querySelectorAll('.payments-period__btn');
    const fromInput = document.getElementById('paymentDateFrom');
    const toInput = document.getElementById('paymentDateTo');

    if (!fromInput || !toInput) {
        console.warn('Поля ввода дат не найдены');
        return;
    }

    // Обработка кнопок быстрого периода
    periodBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const period = btn.textContent.trim();
            const today = new Date();
            const yyyy = today.getFullYear();
            const mm = String(today.getMonth() + 1).padStart(2, '0');
            const dd = String(today.getDate()).padStart(2, '0');

            let fromDate = '', toDate = '';

            if (period === 'Сегодня') {
                fromDate = `${yyyy}-${mm}-${dd}`;
                toDate = `${yyyy}-${mm}-${dd}`;
            } else if (period === 'Вчера') {
                const yesterday = new Date(today);
                yesterday.setDate(today.getDate() - 1);
                const yyyy2 = yesterday.getFullYear();
                const mm2 = String(yesterday.getMonth() + 1).padStart(2, '0');
                const dd2 = String(yesterday.getDate()).padStart(2, '0');
                fromDate = `${yyyy2}-${mm2}-${dd2}`;
                toDate = `${yyyy2}-${mm2}-${dd2}`;
            } else if (period === 'Неделя') {
                const weekAgo = new Date(today);
                weekAgo.setDate(today.getDate() - 7);
                const yyyy3 = weekAgo.getFullYear();
                const mm3 = String(weekAgo.getMonth() + 1).padStart(2, '0');
                const dd3 = String(weekAgo.getDate()).padStart(2, '0');
                fromDate = `${yyyy3}-${mm3}-${dd3}`;
                toDate = `${yyyy}-${mm}-${dd}`;
            }

            // Заполняем поля дат
            fromInput.value = fromDate;
            toInput.value = toDate;

            // Визуально активируем нажатую кнопку, снимаем активность с остальных
            periodBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Загружаем платежи с новыми датами
            loadPayments(true);
               refreshStatistics();
        });
    });

    // При ручном изменении дат – сбрасываем активность кнопок периода
    fromInput.addEventListener('change', () => {
        periodBtns.forEach(b => b.classList.remove('active'));
        loadPayments(true);
          refreshStatistics(); 
    });
    toInput.addEventListener('change', () => {
        periodBtns.forEach(b => b.classList.remove('active'));
        loadPayments(true);
          refreshStatistics(); 
    });

    // Обработчики для dropdown способов оплаты и сотрудников (чекбоксы)
    const filterContainers = document.querySelectorAll('.filter.filter--dropdown .dropdown__menu');
    filterContainers.forEach(container => {
        container.addEventListener('change', (e) => {
            if (e.target.type === 'checkbox') loadPayments(true);
        });
    });
}

function refreshAllData(resetPage = true) {
    if (resetPage) currentPage = 0;
     loadPayments(true);          // перезагрузить таблицу
    refreshStatistics();    
}

async function refreshStatistics() {
    const filters = getPaymentFilters();   // уже есть, возвращает datePaymentFrom/datePaymentTo
    const startDate = filters.datePaymentFrom;
    const endDate = filters.datePaymentTo;
    await loadStatistics(startDate, endDate);
}



async function initPaymentPage() {
    await loadPaymentMethods();
    bindPaymentFilters();
    initActionsMenu();               // ← один раз инициализируем меню
    // Установка дат по умолчанию (последние 7 дней)
    const today = new Date();
    const weekAgo = new Date();
    weekAgo.setDate(today.getDate() - 7);
    document.getElementById('paymentDateFrom').value = weekAgo.toISOString().slice(0,10);
    document.getElementById('paymentDateTo').value = today.toISOString().slice(0,10);
    loadPayments(true);
     await refreshAllData(true); 
}

document.addEventListener('DOMContentLoaded', () => {
    initPaymentPage();
});


function renderPagination() {
    const container = document.querySelector('.pagination-container');
    if (!container) return;
    container.innerHTML = '';

    if (totalPages <= 1) return;

    // Стрелка "Назад" (<<)
    const prevBtn = document.createElement('button');
    prevBtn.textContent = '‹';
    prevBtn.classList.add('pagination__btn', 'pagination__nav');
    if (currentPage === 0) prevBtn.disabled = true;
    prevBtn.addEventListener('click', () => {
        if (currentPage > 0) {
            currentPage--;
            loadPayments(false);   // для платежей
            // если для пользователей – вызвать loadUsers(false)
            refreshStatistics?.(); // если есть
        }
    });
    container.appendChild(prevBtn);

    // Определяем диапазон отображаемых страниц (например, вокруг текущей)
    const maxVisible = 5;
    let start = Math.max(0, currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages - 1, start + maxVisible - 1);
    if (end - start + 1 < maxVisible) {
        start = Math.max(0, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
        const btn = document.createElement('button');
        btn.textContent = i + 1;
        btn.classList.add('pagination__btn');
        if (i === currentPage) btn.classList.add('active');
        btn.addEventListener('click', () => {
            currentPage = i;
            loadPayments(false);   // или loadUsers(false)
            refreshStatistics?.();
        });
        container.appendChild(btn);
    }

    // Стрелка "Вперед" (>)
    const nextBtn = document.createElement('button');
    nextBtn.textContent = '›';
    nextBtn.classList.add('pagination__btn', 'pagination__nav');
    if (currentPage === totalPages - 1) nextBtn.disabled = true;
    nextBtn.addEventListener('click', () => {
        if (currentPage < totalPages - 1) {
            currentPage++;
            loadPayments(false);
            refreshStatistics?.();
        }
    });
    container.appendChild(nextBtn);
}
    

            document.addEventListener("DOMContentLoaded", () => {
                const links = document.querySelectorAll(".menu__item a");
                const current = window.location.pathname;

                links.forEach(link => {
                    if (current.includes(link.getAttribute("href"))) {
                        link.parentElement.classList.add("menu__item--active");
                    }
                });
            });

      async function loadStatistics(startDate, endDate) {
    let url = '/api1/dashboard';
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    if (params.toString()) url += '?' + params.toString();

    try {
        const response = await fetch(url);
        const data = await response.json();

        const cards = document.querySelectorAll('.payments-card');
        if (cards.length >= 5) {
            cards[0].querySelector('.payments-card__value').innerText = formatMoney(data.totalRevenue);
            cards[1].querySelector('.payments-card__value').innerText = formatMoney(data.cashAmount);
            cards[2].querySelector('.payments-card__value').innerText = formatMoney(data.cardAmount);
            cards[3].querySelector('.payments-card__value').innerText = formatMoney(data.totalOrdersSum);
            cards[4].querySelector('.payments-card__value').innerText = formatMoney(data.supplyCosts);
        }
    } catch (err) {
        console.error('Ошибка статистики:', err);
    }
}

// Вспомогательная функция для форматирования чисел (два знака после запятой, разделители)
function formatNumber(value) {
    if (value === undefined || value === null) return '0';
    // Если value уже строка с запятой? Нет, с бэка приходит число.
    return Number(value).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatMoney(amount) {
    if (amount === undefined || amount === null) return '0.00 ₽';
    const num = typeof amount === 'number' ? amount : parseFloat(amount);
    if (isNaN(num)) return '0.00 ₽';
    const parts = num.toFixed(2).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return parts.join('.') + ' ₽';
}
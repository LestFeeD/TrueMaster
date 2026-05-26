const BACKEND_URL = '/api1'; 
let currentOrderIdForTask = null;   // ID заказа, для которого создаётся/редактируется задача
let currentTaskIdForEdit = null;

let currentPaymentId = null;        // ID платежа при редактировании
let currentPaymentOrderId = null;   // ID заказа, к которому относится платёж
let currentEditingOrderId = null;
let currentEditingClientId = null;

let currentAddressId = null;
let currentPassportAddressId = null;
let currentLegalAddressId = null;

let currentContractId = null;
let selectedWorkTemplate = null;
let selectedWorkTemplateId = null;


let currentEditingMaterialId = null;   // ID редактируемого материала
let currentSelectedProduct = null;  

let discountGood = null;

let currentProductId = null;          // ID редактируемого товара
let unitMeasurements = [];  

let selectedWorkId = null;
let selectedMaterialId = null;

let selectedOrderIds = [];
let selectedForPreviewOrderId = null;

let printingSingleOrderId = null;

let statusesLoaded = false;
let prioritiesLoaded = false;
let employeesLoaded = false;

let ordersCurrentPage = 0;   // текущая страница (0-индекс)
let ordersPageSize = 10;     // количество заявок на странице
let ordersTotalPages = 0;  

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
    if ( isSeniorMaster()) {
        const newRequestBtn = document.getElementById('open-request');
        if (newRequestBtn) newRequestBtn.style.display = 'none';
    }
    
    // ===== 2. В модалке создания/редактирования заявки (create-request) =====
    // Блок "Назначение мастера" для менеджера – скрыть
    if (isManager()) {
        const mastersSection = document.querySelector('#create-request .form-section:has(.filter--dropdown)');
        if (mastersSection) mastersSection.style.display = 'none';
    }
    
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

// Маппинг допустимых переходов (по ID статусов)
// Предполагаем: 1 – Новая, 2 – В работе, 3 – Завершена
const STATUS_FLOW = {
    1: [2],   // из Новой → В работу
    2: [3],   // из В работе → Завершена
    3: []     // Завершена – финальный, изменять нельзя
};

function getAvailableNextStatuses(currentStatusId) {
    return STATUS_FLOW[currentStatusId] || [];
}


// Константы статусов задачи (согласно вашей БД)
const TASK_STATUS = {
    NEW: 1,
    IN_PROGRESS: 2,
    COMPLETED: 4,
    CANCELLED: 5
};




// Допустимые переходы: из какого статуса в какие можно перейти
function getAvailableTaskNextStatuses(currentStatusId) {
    // Финальные статусы – редактирование запрещено
    if (currentStatusId === TASK_STATUS.COMPLETED || currentStatusId === TASK_STATUS.CANCELLED) {
        return [];
    }
    if (currentStatusId === TASK_STATUS.NEW) {
        // Из "Новой" можно перейти в "В работе" или "Отменена"
        return [TASK_STATUS.IN_PROGRESS, TASK_STATUS.CANCELLED];
    }
    if (currentStatusId === TASK_STATUS.IN_PROGRESS) {
        // Из "В работе" можно перейти в "Завершено" или "Отменена"
        return [TASK_STATUS.COMPLETED, TASK_STATUS.CANCELLED];
    }
    return [];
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

async function loadStatusesIfNeeded() {
    if (!statusesLoaded && typeof loadStatusesForForm === 'function') {
        await loadStatusesForForm();
        statusesLoaded = true;
    }
}

async function loadPrioritiesIfNeeded() {
    if (!prioritiesLoaded && typeof loadPrioritiesForForm === 'function') {
        await loadPrioritiesForForm();
        prioritiesLoaded = true;
    }
}

async function loadEmployeesIfNeeded() {
    if (!employeesLoaded && typeof loadEmployeesForForm === 'function') {
        await loadEmployeesForForm();
        employeesLoaded = true;
    }
}

function getStatusClass(statusName) {
  switch (statusName) {
    case 'Новая': return 'status--new';
    case 'В работе': return 'status--work';
    case 'На проверке': return 'status--check';
    case 'Завершено': return 'status--completed';
    case 'Отменена': return 'status--cancelled';
    default: return '';
  }
}

function getPriorityClass(priorityName) {
  switch (priorityName) {
    case 'Низкий': return 'priority--low';
    case 'Средний': return 'priority--medium';
    case 'Высокий': return 'priority--high';
    default: return '';
  }
}

function parseJwt(token) {
    try {
        const base64Url = token.split('.')[1];
        const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(window.atob(base64));
    } catch (e) {
        return null;
    }
}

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



// Функция сброса формы задачи
function resetTaskForm() {
  currentTaskIdForEdit = null;   // ← сбрасываем ID
  clearTaskFormFields();         // ← очищаем поля
}

function getFilters() {
  const filters = {
    page: ordersCurrentPage,
    size: ordersPageSize,
    sortedField: "dateOrder",
    sortDirection: "desc"
  };

  const number = document.querySelector('input[placeholder="Введите номер"]')?.value;
  if (number) filters.numberOrder = number;

  const client = document.querySelector('input[placeholder="Введите имя"]')?.value;
  if (client) filters.clientName = client;

  const statusCheckboxes = document.querySelectorAll('#status-dropdown input:checked');
  const statuses = Array.from(statusCheckboxes).map(cb => Number(cb.value));
  if (statuses.length > 0) filters.statusIdList = statuses;

  const masterCheckboxes = document.querySelectorAll('#masters-filter-dropdown input:checked');
  const masters = Array.from(masterCheckboxes).map(cb => Number(cb.value));
  if (masters.length > 0) filters.masterIdList = masters;

  const date = document.querySelector('input[type="date"]')?.value;
  if (date) filters.dateOrder = date;

  return filters;
}
function renderOrders(orders) {
  const tbody = document.querySelector('.table__body');
  tbody.innerHTML = '';

  if (!orders.length) {
    tbody.innerHTML = `<tr><td colspan="12">Ничего не найдено</td></tr>`;
    return;
  }

  orders.forEach(order => {
    const models = order.modelResponseDtoList?.map(m => m.nameModel).join(', ') || '-';
    const masters = order.workersDto?.map(w => `${w.name} ${w.surname}`).join(', ') || '-';

    const tr = document.createElement('tr');
    tr.dataset.orderId = order.id;
    tr.className = 'table__row';

    tr.innerHTML = `
      <td><input type="checkbox"></td>
      <td class="table__actions">
        <div class="actions">
          <div class="actions__trigger">☰</div>
          <div class="actions__menu">
            <div class="actions__item" data-action="edit">Редактировать</div>
            <div class="actions__item" data-action="history">История изменений</div>
            <div class="actions__item" data-action="info">Информация о заказе</div>
          </div>
        </div>
      </td>
      <td>${order.numberOrder || '-'}</td>
      <td>${order.dateOrder || '-'}</td>
      <td><span class="status">${order.statusDto?.name || '-'}</span></td>
      <td>${order.clientDto?.name || '-'}</td>
      <td>${order.clientDto?.phoneClient || '-'}</td>
      <td>${models}</td>
      <td>${masters}</td>
      <td>${order.markOrderResponseDto?.map(m => m.name).join(', ') || '-'}</td>
<td>${formatMoney(order.orderFinanceDto?.payment)}</td>
    `;

    tbody.appendChild(tr);

    // Обработчик двойного клика по строке
    tr.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      const orderId = tr.dataset.orderId;
      if (orderId) openOrderModal(orderId);
    });
  });
}

function formatMoney(amount) {
    if (amount === undefined || amount === null) return '0.00 ₽';
    const num = typeof amount === 'number' ? amount : parseFloat(amount);
    if (isNaN(num)) return '0.00 ₽';
    const parts = num.toFixed(2).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return parts.join('.') + ' ₽';
}

// Инициализация обработчиков для меню действий (глобально)
function initActionsMenu() {
  document.addEventListener('click', (e) => {
    // Открытие/закрытие по клику на ☰
    const trigger = e.target.closest('.actions__trigger');
    if (trigger) {
      e.preventDefault();
      e.stopPropagation();
      const actions = trigger.closest('.actions');
      if (actions) {
        const menu = actions.querySelector('.actions__menu');
        if (menu) {
          // Закрыть все другие открытые меню
          document.querySelectorAll('.actions__menu').forEach(m => {
            if (m !== menu) m.style.display = 'none';
          });
          // Переключить текущее
          const isVisible = menu.style.display === 'block';
          menu.style.display = isVisible ? 'none' : 'block';
        }
      }
      return;
    }

    // Клик по пункту меню
    const item = e.target.closest('.actions__item');
    if (item) {
      e.stopPropagation();
      const actions = item.closest('.actions');
      const row = actions?.closest('tr');
      if (!row) return;
      const orderId = row.dataset.orderId;
      if (!orderId) return;

      const action = item.textContent.trim();
      switch (action) {
        case 'Редактировать':
          openOrderModal(orderId);
          break;
        case 'История изменений':
          showOrderHistory(orderId);
          break;
        case 'Информация о заказе':
          openOrderModal(orderId);
          break;
      }
      // Закрыть меню после выбора
      if (actions) {
        const menu = actions.querySelector('.actions__menu');
        if (menu) menu.style.display = 'none';
      }
      return;
    }

    // Клик вне любого меню – закрыть все
    if (!e.target.closest('.actions')) {
      document.querySelectorAll('.actions__menu').forEach(menu => {
        menu.style.display = 'none';
      });
    }
  });
}

// Вызовите один раз при загрузке страницы

function updateSelectedOrders() {
    const checkboxes = document.querySelectorAll('.table__body input[type="checkbox"]');
    selectedOrderIds = Array.from(checkboxes)
        .filter(cb => cb.checked)
        .map(cb => {
            const row = cb.closest('tr');
            return row ? row.dataset.orderId : null;
        })
        .filter(id => id);
}

// Обработчик кнопки "Печать"
document.querySelector('.requests__toolbar .btn:first-child + .btn')?.addEventListener('click', (e) => {
    updateSelectedOrders();
    if (selectedOrderIds.length === 0) {
        alert('Выберите хотя бы один заказ');
        return;
    }
    printingSingleOrderId = null;
    document.getElementById('selectedOrdersCount').innerText = selectedOrderIds.length;
    resetPrintModal(); // добавить сброс перед открытием
    document.getElementById('printDocumentsModal').classList.add('active');
});


document.getElementById('generateDocsBtn').addEventListener('click', async () => {
    const docTypes = Array.from(document.querySelectorAll('#printDocumentsModal input[type="checkbox"]:checked'))
        .map(cb => cb.value);
    if (docTypes.length === 0) {
        alert('Выберите хотя бы один тип документа');
        return;
    }

    let orderIds = [];
    if (printingSingleOrderId !== null) {
        orderIds = [printingSingleOrderId];
    } else {
        if (selectedOrderIds.length === 0) {
            alert('Выберите хотя бы один заказ');
            return;
        }
        orderIds = selectedOrderIds;
    }

    try {
        const response = await fetch('/api1/document/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderIds, documentTypes: docTypes })
        });
        if (response.ok) {
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `documents_${new Date().toISOString().slice(0,19)}.pdf`;
            a.click();
            URL.revokeObjectURL(url);
        } else {
            alert('Ошибка при генерации документов');
        }
    } catch (err) {
        console.error(err);
        alert('Не удалось сформировать документы');
    } finally {
        document.getElementById('printDocumentsModal').classList.remove('active');
        resetPrintModal();
        printingSingleOrderId = null; // сбросить после печати
    }
});

// Закрытие по крестику, оверлею и кнопке "Отмена"
document.querySelectorAll('#printDocumentsModal .modal__close, #printDocumentsModal .modal__overlay, #printDocumentsModal .close-modal').forEach(btn => {
    btn.addEventListener('click', () => {
        document.getElementById('printDocumentsModal').classList.remove('active');
        resetPrintModal(); // очищаем форму
        printingSingleOrderId = null;
    });
});

document.getElementById('check-all')?.addEventListener('change', (e) => {
    document.querySelectorAll('.table__body input[type="checkbox"]').forEach(cb => {
        cb.checked = e.target.checked;
    });
    updateSelectedOrders();
});

// Кнопка предпросмотра
const previewBtn = document.createElement('button');
previewBtn.textContent = '👁 Предпросмотр';
previewBtn.className = 'btn btn--small';
previewBtn.addEventListener('click', async () => {
    const docTypes = Array.from(document.querySelectorAll('#printDocumentsModal input[type="checkbox"]:checked')).map(cb => cb.value);
    if (docTypes.length === 0) {
        alert('Выберите хотя бы один тип документа');
        return;
    }
    let orderIds = [];
    if (printingSingleOrderId !== null) {
        orderIds = [printingSingleOrderId];
    } else {
        if (selectedOrderIds.length === 0) {
            alert('Выберите хотя бы один заказ');
            return;
        }
        orderIds = selectedOrderIds;
    }
    try {
        const response = await fetch('/api1/document/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ orderIds, documentTypes: docTypes })
        });
        if (response.ok) {
            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            window.open(url, '_blank');
        } else {
            alert('Ошибка при генерации предпросмотра');
        }
    } catch (err) {
        console.error(err);
        alert('Ошибка');
    }
});
// Добавить кнопку в модалку
document.querySelector('#printDocumentsModal .modal__body').appendChild(previewBtn);

document.querySelectorAll('.preview-icon').forEach(icon => {
    icon.addEventListener('click', async (e) => {
        e.preventDefault();
        const docType = icon.dataset.type;
        let orderId = null;
        if (printingSingleOrderId !== null) {
            orderId = printingSingleOrderId;
        } else {
            if (selectedOrderIds.length === 0) {
                alert('Нет выбранных заказов');
                return;
            }
            orderId = selectedOrderIds[0];
        }
        try {
            const response = await fetch('/api1/document/preview', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orderId, documentType: docType })
            });
            if (response.ok) {
                const blob = await response.blob();
                const url = URL.createObjectURL(blob);
                const iframe = document.getElementById('previewIframe');
                iframe.src = url;
                const previewContainer = document.querySelector('.preview-container');
                previewContainer.style.display = 'block';
            } else {
                alert('Ошибка при генерации предпросмотра');
            }
        } catch (err) {
            console.error(err);
            alert('Не удалось сформировать документ');
        }
    });
});


function resetPrintModal() {
    // Сброс чекбоксов документов (оставляем только "Квитанция" по умолчанию)
    const checkboxes = document.querySelectorAll('#printDocumentsModal input[type="checkbox"]');
    checkboxes.forEach(cb => {
        if (cb.value === 'receipt') {
            cb.checked = true;
        } else {
            cb.checked = false;
        }
    });
    // Очистка iframe предпросмотра
    const iframe = document.getElementById('previewIframe');
    if (iframe) {
        iframe.src = '';
    }
    const previewContainer = document.querySelector('.preview-container');
    if (previewContainer) {
        previewContainer.style.display = 'none';
    }
    // Сброс счётчика выбранных заказов (он обновится при следующем открытии)
    // но глобальный массив selectedOrderIds не сбрасываем – он управляется таблицей
}


function bindFilterEvents() {
  const numberInput = document.querySelector('input[placeholder="Введите номер"]');
  const clientInput = document.querySelector('input[placeholder="Введите имя"]');
  const dateInput = document.querySelector('input[type="date"]');

  // Общая функция для перезагрузки с сбросом страницы
  const reloadWithReset = () => loadOrders(true);

  if (numberInput) numberInput.addEventListener('input', reloadWithReset);
  if (clientInput) clientInput.addEventListener('input', reloadWithReset);
  if (dateInput) dateInput.addEventListener('change', reloadWithReset);

  // Чекбоксы статусов и мастеров
  const statusContainer = document.getElementById('status-dropdown');
  const masterContainer = document.getElementById('masters-filter-dropdown');

  if (statusContainer) {
    statusContainer.addEventListener('change', (e) => {
      if (e.target.type === 'checkbox') reloadWithReset();
    });
  }
  if (masterContainer) {
    masterContainer.addEventListener('change', (e) => {
      if (e.target.type === 'checkbox') reloadWithReset();
    });
  }
}

async function loadOrders(resetPage = true) {
  if (resetPage) ordersCurrentPage = 0;

  const filters = getFilters(); // теперь page и size внутри filters
  filters.page = ordersCurrentPage;
  filters.size = ordersPageSize;

  try {
    const response = await fetch('/api1/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(filters)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    console.log('Ответ сервера (заявки):', data);

    // Адаптируйте под реальный формат ответа
    const orders = data.dtoList || data.content || [];
    ordersTotalPages = data.countPage || data.totalPages || 0;
    // Если бэкенд возвращает текущую страницу, синхронизируем
    if (data.pageNumber !== undefined) ordersCurrentPage = data.pageNumber;

    renderOrders(orders);
    renderOrdersPagination();  // отрисовать кнопки пагинации
  } catch (err) {
    console.error('Ошибка загрузки заявок:', err);
    const tbody = document.querySelector('.table__body');
    if (tbody) tbody.innerHTML = `<tr><td colspan="12">Ошибка загрузки: ${err.message}</td></tr>`;
  }
}

function renderOrdersPagination() {
  const container = document.querySelector('.pagination-container');
  if (!container) return;
  container.innerHTML = '';
  if (ordersTotalPages <= 1) return;

  // Стрелка "Назад"
  const prevBtn = document.createElement('button');
  prevBtn.textContent = '‹';
  prevBtn.classList.add('pagination__btn', 'pagination__nav');
  if (ordersCurrentPage === 0) prevBtn.disabled = true;
  prevBtn.addEventListener('click', () => {
    if (ordersCurrentPage > 0) {
      ordersCurrentPage--;
      loadOrders(false);
    }
  });
  container.appendChild(prevBtn);

  // Диапазон видимых страниц (максимум 5)
  const maxVisible = 5;
  let start = Math.max(0, ordersCurrentPage - Math.floor(maxVisible / 2));
  let end = Math.min(ordersTotalPages - 1, start + maxVisible - 1);
  if (end - start + 1 < maxVisible) {
    start = Math.max(0, end - maxVisible + 1);
  }

  for (let i = start; i <= end; i++) {
    const btn = document.createElement('button');
    btn.textContent = i + 1;
    btn.classList.add('pagination__btn');
    if (i === ordersCurrentPage) btn.classList.add('active');
    btn.addEventListener('click', () => {
      ordersCurrentPage = i;
      loadOrders(false);
    });
    container.appendChild(btn);
  }

  // Стрелка "Вперед"
  const nextBtn = document.createElement('button');
  nextBtn.textContent = '›';
  nextBtn.classList.add('pagination__btn', 'pagination__nav');
  if (ordersCurrentPage === ordersTotalPages - 1) nextBtn.disabled = true;
  nextBtn.addEventListener('click', () => {
    if (ordersCurrentPage < ordersTotalPages - 1) {
      ordersCurrentPage++;
      loadOrders(false);
    }
  });
  container.appendChild(nextBtn);
}

  function initDropdowns() {
    const dropdowns = document.querySelectorAll('.dropdown');

    dropdowns.forEach(dropdown => {
      const trigger = dropdown.querySelector('.dropdown__trigger');
      const menu = dropdown.querySelector('.dropdown__menu');
      if (!trigger || !menu) return;

      // Клик по триггеру — открыть/закрыть это меню, остальные закрыть
      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        // Закрываем все остальные меню
          document.querySelectorAll('.dropdown__menu').forEach(m => m.style.display = 'none');

        // Переключаем текущее
        menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
      });
    });

    // Закрыть все меню при клике вне любого дропдауна
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.dropdown')) {
        document.querySelectorAll('.dropdown__menu').forEach(menu => {
          menu.style.display = 'none';
        });
      }
    });
  }
  

  async function loadMasters(menuId, {
  selectedIds = [],
  onlyMasters = true, // фильтр по роли
  mode = 'dropdown'   // dropdown | filter
} = {}) {

  try {
    const response = await fetch('/api2/masters', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        page: 0,
        size: 1000,
        sortedField: "name",
        sortDirection: "asc",
        post: onlyMasters ? "Мастер" : null
      })
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    const masters = data.dtoList;

    // 👇 РАЗНЫЙ РЕНДЕР В ЗАВИСИМОСТИ ОТ МЕСТА
    if (mode === 'dropdown') {
      populateMastersDropdown(menuId, masters, selectedIds);
       initMastersDropdown(); 
    } else if (mode === 'filter') {
      renderMastersFilter(menuId, masters);
    }
  initDropdowns();
  } catch (error) {
    console.error('Ошибка загрузки мастеров:', error);
  }
}

  

  // ---------- 1. Глобальная инициализация: открытие / закрытие ----------

  

  // ---------- 2. Заполнение конкретного дропдауна данными ----------
function populateMastersDropdown(menuId, employees, selectedIds = []) {
  const menu = document.getElementById(menuId);
  if (!menu) return;

  // Приводим selectedIds к числам для надёжного сравнения
  const numericSelectedIds = selectedIds.map(id => Number(id));

  // Создаём структуру: поле поиска + все чекбоксы
  menu.innerHTML = '<input class="dropdown__search" type="text" placeholder="Поиск мастеров">';
  const searchInput = menu.querySelector('.dropdown__search');

  employees.forEach(emp => {
    const item = document.createElement('label');
    item.className = 'dropdown__item';
    const isChecked = numericSelectedIds.includes(Number(emp.id));
    item.innerHTML = `
      <input type="checkbox" value="${emp.id}" ${isChecked ? 'checked' : ''}>
      ${emp.name} ${emp.surname}
    `;
    // ★ Изначально скрываем НЕвыбранных мастеров
    item.style.display = isChecked ? 'flex' : 'none';
    menu.appendChild(item);
  });

  const items = menu.querySelectorAll('.dropdown__item');
  const checkboxes = menu.querySelectorAll('input[type="checkbox"]');
  const dropdown = menu.closest('.dropdown');
  const trigger = dropdown.querySelector('.dropdown__trigger');

  // Поиск (без пересоздания DOM, только фильтрация)
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const value = searchInput.value.toLowerCase().trim();
      items.forEach(item => {
        const text = item.textContent.toLowerCase();
        const cb = item.querySelector('input[type="checkbox"]');
        if (value === '') {
          // Пустой поиск → показываем только выбранных
          item.style.display = (cb && cb.checked) ? 'flex' : 'none';
        } else {
          // Есть текст → показываем всех, у кого совпадение
          item.style.display = text.includes(value) ? 'flex' : 'none';
        }
      });
    });
  }

  // Обновление текста на триггере
  function updateTriggerText() {
    const selected = [];
    checkboxes.forEach(cb => {
      if (cb.checked) selected.push(cb.parentElement.textContent.trim());
    });
    trigger.textContent = selected.length
      ? selected.join(', ')
      : (trigger.dataset.placeholder || 'Выберите мастеров');
  }

  checkboxes.forEach(cb => cb.addEventListener('change', updateTriggerText));

  if (!trigger.dataset.placeholder) trigger.dataset.placeholder = trigger.textContent;
  updateTriggerText();
}


async function loadStatusesDropdown(menuId) {
  try {
    const response = await fetch('/api1/statuses');
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const statuses = await response.json();

    const menu = document.getElementById(menuId);
    if (!menu) return;

    menu.innerHTML = `
      <input class="dropdown__search" type="text" placeholder="Поиск статуса">
    `;

    statuses.forEach(status => {
      const label = document.createElement('label');
      label.className = 'dropdown__item';
      label.innerHTML = `
        <input type="checkbox" value="${status.id}">
        ${status.name}
      `;
      menu.appendChild(label);
    });

const dropdown = menu.closest('.dropdown');
if (dropdown) initSingleDropdown(dropdown);
const trigger = dropdown.querySelector('.dropdown__trigger');
const checkboxes = menu.querySelectorAll('input[type="checkbox"]');

function updateStatusTrigger() {
  const selected = Array.from(checkboxes)
    .filter(cb => cb.checked)
    .map(cb => cb.parentElement.textContent.trim());
  trigger.textContent = selected.length ? selected.join(', ') : 'Выберите статус';
}

checkboxes.forEach(cb => cb.addEventListener('change', updateStatusTrigger));
updateStatusTrigger();

const searchInput = menu.querySelector('.dropdown__search');
const items = menu.querySelectorAll('.dropdown__item');

searchInput.addEventListener('input', () => {
  const value = searchInput.value.toLowerCase();
  items.forEach(item => {
    const text = item.textContent.toLowerCase();
    item.style.display = text.includes(value) ? 'flex' : 'none';
  });
});

  } catch (e) {
    console.error("Ошибка загрузки статусов:", e);
  }
}

async function loadMastersForFilter(menuId, options = {}) {
    try {
        const response = await fetch('/api2/masters', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                page: 0,
                size: 100,
                sortedField: "name",
                sortDirection: "asc",
            })
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        const masters = data.dtoList || [];
        const menu = document.getElementById(menuId);
        if (!menu) return;
        // Сохраняем поле поиска, если оно уже есть
        let searchInput = menu.querySelector('.dropdown__search');
        if (!searchInput) {
            searchInput = document.createElement('input');
            searchInput.className = 'dropdown__search';
            searchInput.type = 'text';
            searchInput.placeholder = 'Поиск мастера';
        }
        menu.innerHTML = '';
        menu.appendChild(searchInput);
        masters.forEach(m => {
            const label = document.createElement('label');
            label.className = 'dropdown__item';
            label.innerHTML = `<input type="checkbox" value="${m.id}"> ${m.name} ${m.surname}`;
            menu.appendChild(label);
        });
        const dropdown = menu.closest('.dropdown');
        const trigger = dropdown.querySelector('.dropdown__trigger');
        const checkboxes = menu.querySelectorAll('input[type="checkbox"]');
      const newTrigger = trigger.cloneNode(true);
trigger.parentNode.replaceChild(newTrigger, trigger);
newTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    // Закрыть все другие меню
    document.querySelectorAll('.dropdown__menu').forEach(m => {
        if (m !== menu) m.style.display = 'none';
    });
    // Переключить текущее
    menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
});
      
        // Поиск
        searchInput.addEventListener('input', (e) => {
            const value = e.target.value.toLowerCase();
            menu.querySelectorAll('.dropdown__item').forEach(item => {
                const text = item.textContent.toLowerCase();
                item.style.display = text.includes(value) ? 'flex' : 'none';
            });
        });
        // Обработчик открытия/закрытия меню
        if (trigger) {
            trigger.removeEventListener('click', window.masterFilterClickHandler);
            const clickHandler = (e) => {
                e.stopPropagation();
                document.querySelectorAll('.dropdown__menu').forEach(m => {
                    if (m !== menu) m.style.display = 'none';
                });
                menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
            };
            trigger.addEventListener('click', clickHandler);
            window.masterFilterClickHandler = clickHandler;
        }
    } catch (e) {
        console.error("Ошибка загрузки мастеров:", e);
    }
}



  // ---------- 3. Загрузка данных из БД (пример) ----------


function renderMastersFilter(menuId, masters) {
  const menu = document.getElementById(menuId);
  if (!menu) return;

  menu.innerHTML = `<input class="dropdown__search" type="text" placeholder="Поиск мастера">`;
  masters.forEach(m => {
    const label = document.createElement('label');
    label.className = 'dropdown__item';
    label.innerHTML = `<input type="checkbox" value="${m.id}"> ${m.name} ${m.surname}`;
    menu.appendChild(label);
  });

  // Добавляем обновление триггера
  const dropdown = menu.closest('.dropdown');
  const trigger = dropdown.querySelector('.dropdown__trigger');
  const checkboxes = menu.querySelectorAll('input[type="checkbox"]');

  function updateMasterTrigger() {
    const selected = Array.from(checkboxes)
      .filter(cb => cb.checked)
      .map(cb => cb.parentElement.textContent.trim());
    trigger.textContent = selected.length ? selected.join(', ') : 'Выберите мастера';
  }

  checkboxes.forEach(cb => cb.addEventListener('change', updateMasterTrigger));
  updateMasterTrigger();

  // Поиск
  const searchInput = menu.querySelector('.dropdown__search');
  const items = menu.querySelectorAll('.dropdown__item');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      const value = searchInput.value.toLowerCase();
      items.forEach(item => {
        const text = item.textContent.toLowerCase();
        item.style.display = text.includes(value) ? 'flex' : 'none';
      });
    });
  }
}






  // Запускаем инициализацию дропдаунов (один раз)

  

  // Загружаем мастеров сразу (или по клику на кнопку)
  // Если нужно по кнопке — закомментируйте следующую строку и раскомментируйте обработчик кнопки
 

  // Пример загрузки по кнопке (если есть)
  // const openBtn = document.getElementById('open-client-modal');
  // if (openBtn) {
  //   openBtn.addEventListener('click', loadMasters);
  // }

function initSingleDropdown(dropdownElement) {
    const trigger = dropdownElement.querySelector('.dropdown__trigger');
    const menu = dropdownElement.querySelector('.dropdown__menu');
    if (!trigger || !menu) return;
    // Удаляем старые обработчики, чтобы не дублировать
    const newTrigger = trigger.cloneNode(true);
    trigger.parentNode.replaceChild(newTrigger, trigger);
    newTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        document.querySelectorAll('.dropdown__menu').forEach(m => {
            if (m !== menu) m.style.display = 'none';
        });
        menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
    });
}


document.addEventListener("DOMContentLoaded", async () => {

    const closeTaskBtns = document.querySelectorAll('#closeTaskModal, #cancelTaskBtn');
closeTaskBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        resetTaskForm();
        document.getElementById('create-task').classList.remove('active');
    });
});
  // Инициализация UI-компонентов
  initComboboxes(); 
  initDropdowns();
  await loadClientTypes();
  initActionsMenu();

  // Загружаем данные для фильтров
  await loadMastersForFilter('masters-filter-dropdown', { mode: 'filter' });
  await loadStatusesDropdown('status-dropdown');
  bindFilterEvents();  // теперь все фильтры вызывают loadOrders(true)

  // Инициализация модалок (если есть)
  initModal();

  // Первая загрузка заявок (сброс страницы не нужен)
  await loadOrders(true);

  // Делегирование для пункта "Информация о заказе" – уже есть в actionsMenu, 
  // но можно оставить как резерв
  document.querySelector('.table__body')?.addEventListener('click', (e) => {
    const item = e.target.closest('.actions__item');
    if (item && item.textContent.trim() === 'Информация о заказе') {
      const row = e.target.closest('.table__row');
      const orderId = row?.dataset.orderId;
      if (orderId) openOrderModal(orderId);
    }
  });
});

function renderModels(models, { tableBody, currentInput, editBtn, deleteBtn, closeModal }) {
  tableBody.innerHTML = "";
  if (!models.length) {
    tableBody.innerHTML = `<tr><td colspan="3">Ничего не найдено</td></tr>`;
    return;
  }

  models.forEach((model, idx) => {
    const tr = document.createElement("tr");
    tr.dataset.modelId = model.modelId;
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td style="min-width:250px">${escapeHtml(model.nameModel)}</td>
      <td></td>
    `;

    // Одинарный клик – только выделение (не подстановка)
    tr.addEventListener("click", (e) => {
      e.stopPropagation();
      // Снимаем выделение со всех строк
      tableBody.querySelectorAll("tr").forEach(r => r.classList.remove("selected"));
      tr.classList.add("selected");
      selectedModel = model;
      if (editBtn) editBtn.disabled = false;
      if (deleteBtn) deleteBtn.disabled = false;
      console.log("Выбрана модель для редактирования/удаления:", selectedModel);
    });

    // Двойной клик – подстановка модели и закрытие
    tr.addEventListener("dblclick", (e) => {
      e.stopPropagation();
      if (!currentInput) return;
      if (isModelAlreadyAdded && isModelAlreadyAdded(model.modelId, currentInput)) {
        alert('Эта модель уже добавлена в заказ');
        return;
      }
      currentInput.value = model.nameModel;
      currentInput.dataset.modelId = model.modelId;
      clearError(currentInput);
      if (closeModal) closeModal();
    });

    tableBody.appendChild(tr);
  });
}

function isModelAlreadyAdded(modelId, excludeInput = null) {
    // Проверяем основное поле
    const mainInput = document.getElementById('model-name');
    if (mainInput && mainInput !== excludeInput && mainInput.dataset.modelId && Number(mainInput.dataset.modelId) === modelId) {
        return true;
    }
    // Проверяем дополнительные строки
    const rows = document.querySelectorAll('#modelsList .model-row');
    for (const row of rows) {
        const input = row.querySelector('.filter__input');
        if (input && input !== excludeInput && input.dataset.modelId && Number(input.dataset.modelId) === modelId) {
            return true;
        }
    }
    return false;
}


async function refreshTasksInOrderModal(orderId) {
  
  const tasksBody = document.querySelector('#orderViewModal .js-tasks-body');
  if (!tasksBody) return;
  try {
    const response = await fetch(`/api2/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: orderId,
        page: 0,
        size: 100,
        sortedField: "date",
        sortDirection: "desc"
      })
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const tasks = data.dtoList || [];
    tasksBody.innerHTML = '';
    if (tasks.length === 0) {
      tasksBody.innerHTML = `<tr><td colspan="7">Нет задач для этого заказа</td></tr>`;
    } else {
      tasks.forEach((task, idx) => {
        let participants = '-';
        if (task.employees && task.employees.length) {
          participants = task.employees.map(emp => `${emp.name} ${emp.surname}`).join(', ');
        }
        const row = document.createElement('tr');
        row.dataset.taskId = task.id;
        row.innerHTML = `
          <td><div class="actions"><div class="actions__trigger">⋮</div><div class="actions__menu"><div class="actions__item">Редактировать</div><div class="actions__item">Удалить</div></div></div></td>
          <td>${task.id || idx+1}</td>
          <td><span class="status ${getStatusClass(task.statusTaskResponse?.name)}">${task.statusTaskResponse?.name || '-'}</span></td>
          <td>${task.date || '-'}</td>
          <td>${task.name || '-'}</td>
          <td><div class="priority ${getPriorityClass(task.priorityTaskResponseDto?.name)}"><span></span><span></span><span></span></div></td>
          <td>${participants}</td>
        `;
        tasksBody.appendChild(row);
      });
      // Инициализация меню действий для этих строк (делегирование уже есть, но можно добавить)
      initOrderTaskActions();
    }
  } catch (err) {
    console.error('Ошибка загрузки задач для заказа:', err);
    tasksBody.innerHTML = `<tr><td colspan="7">Ошибка загрузки задач</td></tr>`;
  }
}
function initOrderTaskActions() {
  const modal = document.getElementById('orderViewModal');
  if (!modal) return;
  // Делегирование для кнопок ⋮
  modal.querySelectorAll('.actions').forEach(action => {
    const trigger = action.querySelector('.actions__trigger');
    const menu = action.querySelector('.actions__menu');
    if (!trigger || !menu) return;
    // Удаляем старые обработчики
    const newTrigger = trigger.cloneNode(true);
    trigger.parentNode.replaceChild(newTrigger, trigger);
    newTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      document.querySelectorAll('.actions__menu').forEach(m => m.style.display = 'none');
      menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
    });
  });
  // Закрытие меню при клике вне
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.actions')) {
      document.querySelectorAll('.actions__menu').forEach(m => m.style.display = 'none');
    }
  });
  // Обработка пунктов меню (Редактировать / Удалить) через делегирование
  modal.querySelector('.js-tasks-body')?.addEventListener('click', async (e) => {
    const item = e.target.closest('.actions__item');
    if (!item) return;
    const row = item.closest('tr');
    const taskId = row?.dataset.taskId;
    if (!taskId) return;
    if (item.textContent.trim() === 'Редактировать') {
      await openEditTaskModalForOrder(taskId);
    } else if (item.textContent.trim() === 'Удалить') {
      if (confirm('Удалить задачу?')) {
        await fetch(`/api2/task/${taskId}`, { method: 'DELETE' });
        await refreshTasksInOrderModal(currentOrderIdForTask || orderIdFromModal());
      }
    }
    // закрыть меню
    const menu = item.closest('.actions__menu');
    if (menu) menu.style.display = 'none';
  });
  // Двойной клик по строке
  modal.querySelector('.js-tasks-body')?.addEventListener('dblclick', (e) => {
    const row = e.target.closest('tr');
    const taskId = row?.dataset.taskId;
    if (taskId) openEditTaskModalForOrder(taskId);
  });
}

function orderIdFromModal() {
  // Извлекаем ID заказа из текущего открытого модального окна (можно хранить в переменной)
  return currentOrderIdForTask;
}

let taskFormInitialized = false;

async function initTaskForm() {
    if (taskFormInitialized) return;
    
    // Загружаем справочники
    await loadStatusesForForm();
    await loadPrioritiesForForm();
    await loadEmployeesForForm();
    
    // Инициализируем кастомные компоненты (один раз)
    if (typeof initComboboxes === 'function') initComboboxes();
    if (typeof initSingleSelects === 'function') initSingleSelects();
    
    taskFormInitialized = true;
}

// Вызовите при загрузке страницы (например, в DOMContentLoaded)
document.addEventListener('DOMContentLoaded', () => {
    initTaskForm();
});

  function openCreateTaskFromOrder(orderId, orderNumber, orderDate) {
  currentOrderIdForTask = orderId;
  currentTaskIdForEdit = null;
  const modal = document.getElementById('create-task');
  if (!modal) return;
  // Сброс формы
    // Сброс формы
    resetTaskForm();
    
  // Показать блок заказа
  const orderBlock = modal.querySelector('.task-order-block');
  if (orderBlock) {
    orderBlock.style.display = 'block';
    const numberSpan = orderBlock.querySelector('.task-order-number');
    const dateSpan = orderBlock.querySelector('.task-order-date');
    if (numberSpan) numberSpan.textContent = `Заказ №${orderNumber}`;
    if (dateSpan && orderDate) dateSpan.textContent = new Date(orderDate).toLocaleDateString('ru-RU');
  }
  // Изменить заголовок
  const title = modal.querySelector('.modal__title');
  if (title) title.textContent = 'Создание задачи';

 const statusSelect = document.getElementById('taskStatus');
    if (statusSelect) {
        // Установить статус "Новая" (id=1)
        statusSelect.value = '1';
        statusSelect.disabled = true; // заблокировать выбор
        // Можно также скрыть блок статуса, но лучше disabled
        const statusContainer = statusSelect.closest('.form-section');
        if (statusContainer) statusContainer.style.opacity = '0.7';
    }


  modal.classList.add('active');
}


async function loadMastersForOrderCard(orderId, masterSpanElement) {
  if (!masterSpanElement) return;
  try {
    const response = await fetch(`/api2/employee/by-order/${orderId}`);
    if (response.ok) {
      const assignedMasters = await response.json();
      const mastersText = assignedMasters.map(m => `${m.name} ${m.surname}`).join(', ') || '-';
      masterSpanElement.textContent = mastersText;
    } else {
      masterSpanElement.textContent = '-';
    }
  } catch (err) {
    console.error(`Ошибка загрузки мастеров для заказа ${orderId}:`, err);
    masterSpanElement.textContent = '-';
  }
}

async function openOrderModal(orderId) {
  currentOrderIdForTask = orderId;
currentEditingOrderId = orderId; 
    currentOrderIdInModal = orderId;

  const modal = document.getElementById('orderViewModal');
  if (!modal) {
    console.error('Модальное окно orderViewModal не найдено');
    return;
  }

  try {
    const response = await fetch(`${BACKEND_URL}/order/${orderId}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const order = await response.json();
await loadOrderHistory(orderId);

    // ---------------------- ШАПКА ----------------------
    const title = modal.querySelector('.modal__title');
    if (title) title.textContent = `Заказ №${order.numberOrder || ''}`;

    // ---------------------- КАРТОЧКА "ИНФОРМАЦИЯ О ЗАКАЗЕ" ----------------------
    const infoCard = modal.querySelector('.order-card:first-child');
    if (infoCard) {
      // Номер заказа
      const numberSpan = infoCard.querySelector('.order-card__row span:last-child');
      if (numberSpan && infoCard.querySelector('.order-card__row span:first-child')?.textContent === 'Номер заказа')
        numberSpan.textContent = order.numberOrder || '-';

      // Дата и время приемки
      const dateSpan = infoCard.querySelectorAll('.order-card__row span:last-child')[1];
      if (dateSpan && infoCard.querySelectorAll('.order-card__row span:first-child')[1]?.textContent === 'Дата и время приемки')
        dateSpan.textContent = order.dateOrder || '-';

      // Статус
      const statusSpan = infoCard.querySelectorAll('.order-card__row span:last-child')[2];
      if (statusSpan && infoCard.querySelectorAll('.order-card__row span:first-child')[2]?.textContent === 'Статус')
        statusSpan.textContent = order.statusDto?.name || '-';

      // Вид заказа
      const typeSpan = infoCard.querySelectorAll('.order-card__row span:last-child')[3];
      if (typeSpan && infoCard.querySelectorAll('.order-card__row span:first-child')[3]?.textContent === 'Вид заказа')
        typeSpan.textContent = order.typeOrderDto?.name || '-';

      // Отметки (marksOrder)
      const marksSpan = infoCard.querySelectorAll('.order-card__row span:last-child')[4];
      if (marksSpan && infoCard.querySelectorAll('.order-card__row span:first-child')[4]?.textContent === 'Отметки') {
        const marks = order.marksOrder?.map(m => m.name).join(', ') || '-';
        marksSpan.textContent = marks;
      }

      // Описание заказа
      const descDiv = infoCard.querySelector('.order-card__row--column .order-card__text');
      if (descDiv && descDiv.closest('.order-card__row')?.querySelector('.order-card__label')?.textContent === 'Описание заказа')
        descDiv.textContent = order.orderDescription || '-';

      // Причина заказа
      const reasonDiv = infoCard.querySelectorAll('.order-card__row--column .order-card__text')[1];
      if (reasonDiv && reasonDiv.closest('.order-card__row')?.querySelector('.order-card__label')?.textContent === 'Причина заказа')
        reasonDiv.textContent = order.reasonOrder || '-';

      // Состояние изделия 
      const conditionDiv = infoCard.querySelectorAll('.order-card__row--column .order-card__text')[2];
      if (conditionDiv && conditionDiv.closest('.order-card__row')?.querySelector('.order-card__label')?.textContent === 'Состояние изделия')
conditionDiv.textContent = order.productCondition || '-';
    }

    // ---------------------- КАРТОЧКА ЗАКАЗЧИКА ----------------------
    const clientCard = modal.querySelector('.order-card--client');
    if (clientCard) {
      // Клиент
      const clientSpan = clientCard.querySelectorAll('.order-card__row span:last-child')[0];
      if (clientSpan && clientCard.querySelectorAll('.order-card__row span:first-child')[0]?.textContent === 'Клиент')
        clientSpan.textContent = order.customerClientDto?.name || '-';

      // Телефон
      const phoneSpan = clientCard.querySelectorAll('.order-card__row span:last-child')[1];
      if (phoneSpan && clientCard.querySelectorAll('.order-card__row span:first-child')[1]?.textContent === 'Телефон')
        phoneSpan.textContent = order.customerClientDto?.phoneClient || '-';

      // Модель (предмет заказа)
      const modelSpan = clientCard.querySelectorAll('.order-card__row span:last-child')[2];
      if (modelSpan && clientCard.querySelectorAll('.order-card__row span:first-child')[2]?.textContent === 'Модель') {
        const models = order.modelDtoList?.map(m => m.nameModel).join(', ') || '-';
        modelSpan.textContent = models;
      }

      // Мастер (из работ)
  // Функция загрузки мастеров для заказа

// При рендере карточки заказа (вместо старого кода):
// Находим строку с меткой "Сотрудник"
  const rows = clientCard.querySelectorAll('.order-card__row');
  let masterSpan = null;
  for (let row of rows) {
    const label = row.querySelector('span:first-child');
    if (label && label.textContent.trim() === 'Сотрудник') {
      masterSpan = row.querySelector('span:last-child');
      break;
    }
  }
  if (masterSpan) {
    masterSpan.textContent = 'Загрузка...';
    loadMastersForOrderCard(orderId, masterSpan);
  }

      // ---------------------- УПРАВЛЕНИЕ КНОПКОЙ РЕДАКТИРОВАНИЯ ----------------------
// ---------------------- УПРАВЛЕНИЕ КНОПКОЙ РЕДАКТИРОВАНИЯ И ВКЛАДКАМИ ----------------------
const editBtn = modal.querySelector('.modal-tabs__actions .btn.btn--small');
if (editBtn && editBtn.textContent.trim() === 'Редактировать заказ') {
    // Если заказ завершён (статус 3) – блокируем кнопку
    if (order.statusDto?.id === 3) {
        editBtn.disabled = true;
        editBtn.style.opacity = '0.5';
        editBtn.style.pointerEvents = 'none';
        editBtn.title = 'Редактирование завершённого заказа невозможно';
    } else {
        editBtn.disabled = false;
        editBtn.style.opacity = '';
        editBtn.style.pointerEvents = '';
        editBtn.title = '';
    }
    // Для менеджера – скрыть кнопку полностью
    if (isManager()) {
        editBtn.style.display = 'none';
    }
}

// Скрытие вкладок по ролям
if (isManager()) {
    const tasksTab = modal.querySelector('.modal-tabs__tab[data-tab="tasks-tab"]');
    if (tasksTab) tasksTab.style.display = 'none';
}
if (isSeniorMaster()) {
    const paymentsTab = modal.querySelector('.modal-tabs__tab[data-tab="payments-tab"]');
    if (paymentsTab) paymentsTab.style.display = 'none';
}

      // Менеджер (нет данных – заглушка)
      // const managerSpan = clientCard.querySelectorAll('.order-card__row span:last-child')[4];
      // if (managerSpan && clientCard.querySelectorAll('.order-card__row span:first-child')[4]?.textContent === 'Менеджер')
      //   managerSpan.textContent = '-';
    }

    // ---------------------- ПЛАТЕЖИ (вкладка) ----------------------
await refreshPaymentsInOrderModal(orderId);

    // ---------------------- ОБНОВЛЕНИЕ СУММ В БЛОКЕ ПЛАТЕЖЕЙ ----------------------
const paidTotalSpan = modal.querySelector('.js-paid-total');
const orderTotalSpan = modal.querySelector('.js-order-total');

if (paidTotalSpan) {
    // Используем поле contributed, если оно есть в DTO
    const contributed = order.contributed !== undefined ? order.contributed : 
        (order.paymentOrderResponseDtoList?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0);
paidTotalSpan.textContent = formatMoney(contributed);
}
if (orderTotalSpan) {
    const totalAmount = order.orderFinanceDto?.amount || 0;
orderTotalSpan.textContent = formatMoney(order.orderFinanceDto?.amount);}

    

    // ---------------------- ИТОГИ (внизу) ----------------------
    const summaryCards = modal.querySelectorAll('.order-summary-card');
    if (summaryCards.length >= 3) {
      const totalVal = summaryCards[0]?.querySelector('.order-summary-card__value');
      if (totalVal) totalVal.textContent = formatMoney(order.orderFinanceDto?.amount);


      const paidVal = summaryCards[1]?.querySelector('.order-summary-card__value');
      if (paidVal) paidVal.textContent = formatMoney(order.orderFinanceDto?.payment);


      const profitVal = summaryCards[2]?.querySelector('.order-summary-card__value');
      if (profitVal) profitVal.textContent = formatMoney(order.orderFinanceDto?.grossProfit);

    }

    // ---------------------- ВЫПОЛНЕННЫЕ РАБОТЫ ----------------------
 const worksTableBody = modal.querySelector('.js-works-body');
if (worksTableBody && order.workDtoList) {
    worksTableBody.innerHTML = '';
    order.workDtoList.forEach((work, idx) => {
        // Название работы (из вложенного DTO)
        let workName = 'Без названия';
        if (work.workTemplatesResponseDto) {
            workName = work.workTemplatesResponseDto.name || 
                       work.workTemplatesResponseDto.directionResponseDto?.name || 
                       'Без названия';
        }
        // ФИО мастера
        const masterName = work.workerResponseDto 
            ? `${work.workerResponseDto.name} ${work.workerResponseDto.surname}` 
            : '-';

            
        
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${idx + 1}</td>
            <td>${workName}</td>
            <td>${work.quantity ?? 1}</td>
              <td>${formatMoney(work.price)}</td>
            <td>${work.discount ?? 0}%</td>
            <td>${masterName}</td>
        `;
        worksTableBody.appendChild(tr);
    });

    const worksTotalSpan = modal.querySelector('.works-total');
if (worksTotalSpan) {
    // Используем order.sumWork (он в JSON 2185.00)
       worksTotalSpan.textContent = formatMoney(order.sumWork);


} else {
    console.error('Элемент .works-total не найден');
}
}

    // ---------------------- МАТЕРИАЛЫ ----------------------
   const materialsTableBody = modal.querySelector('.js-materials-body');
if (materialsTableBody && order.productMaterialsDtoList) {
  materialsTableBody.innerHTML = '';
  order.productMaterialsDtoList.forEach((mat, idx) => {
    const tr = document.createElement('tr');
    const discountDisplay = mat.discountType === 'AMOUNT'
      ? `${mat.discount} ₽`
      : `${mat.discount} %`;
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td>${mat.productClientDto?.name || ''}</td>
      <td>${mat.quantity || 1} ${mat.productClientDto?.unitMeasurement || ''}</td>
      <td>${formatMoney(mat.productClientDto?.retailPrice)}</td>
      <td>${discountDisplay}</td>
       <td>${formatMoney(mat.amount)}</td> 
    `;
    materialsTableBody.appendChild(tr);
  });
  const materialsTotalSpan = modal.querySelector('.work-material-card:last-child .materials-total');
  if (materialsTotalSpan) materialsTotalSpan.textContent = formatMoney(order.sumProductMaterial);

}

    // ---------------------- ИСТОРИЯ (пока заглушка) ----------------------
    const historyBody = modal.querySelector('#history-tab .table tbody');
    if (historyBody && (!order.historyList || order.historyList.length === 0)) {
      // Если нет истории, показываем заглушку. При желании можно добавить поле historyList в DTO.
      if (historyBody.children.length === 0 || historyBody.innerHTML.trim() === '') {
        historyBody.innerHTML = '<tr><td colspan="3">Нет данных</td></tr>';
      }
    }

// ---------------------- ЗАДАЧИ (tasks-tab) ----------------------
await refreshTasksInOrderModal(orderId);
 

    // Показать модальное окно
    modal.style.display = 'flex';

    
  } catch (err) {
    console.error('Ошибка загрузки заказа:', err);
    alert('Не удалось загрузить информацию о заказе');
  }
}

async function saveTask() {
 if (!validateTaskForm()) return;
  const modal = document.getElementById('create-task');
  if (!modal) return;

  const nameInput = modal.querySelector('.modal__body input[placeholder="Введите название задачи"]');
  const statusSelect = document.getElementById('taskStatus');
  const priorityInput = document.getElementById('taskPriority');
  const deadlineInput = modal.querySelector('input[type="date"]');
  const responsibleTrigger = modal.querySelector('#responsibleDropdown .dropdown__trigger');
  const participantsMenu = document.getElementById('participantsMenu');
  const commentTextarea = modal.querySelector('textarea');

  // Получаем ID статуса (value из select)
  const statusTaskId = statusSelect ? Number(statusSelect.value) : null;
  // Получаем ID приоритета из data-id (он должен быть установлен при выборе)
 const priorityTaskId = priorityInput && priorityInput.dataset.id ? Number(priorityInput.dataset.id) : null;  // Получаем ID ответственного
  const responsibleEmployeeId = responsibleTrigger && responsibleTrigger.dataset.id ? Number(responsibleTrigger.dataset.id) : null;
  // Получаем ID участников (из чекбоксов)
  const employeeIds = [];
  if (participantsMenu) {
    const checkboxes = participantsMenu.querySelectorAll('input[type="checkbox"]:checked');
    checkboxes.forEach(cb => employeeIds.push(Number(cb.value)));
  }

     // 🔥 Определяем итоговый статус
    let finalStatusId = statusTaskId;
    if (employeeIds.length > 0) {
        // Если есть участники, статус не может быть "Новая" (1)
        if (finalStatusId === TASK_STATUS.NEW || !finalStatusId) {
            finalStatusId = TASK_STATUS.IN_PROGRESS;
        }
    } else {
        // Если участников нет, статус по умолчанию "Новая" (если не выбран)
        if (!finalStatusId) finalStatusId = TASK_STATUS.NEW;
    }

  const taskData = {
    name: nameInput ? nameInput.value : '',
    statusTaskId: finalStatusId,
    priorityTaskId: priorityTaskId,
    date: deadlineInput ? deadlineInput.value : null,
    comment: commentTextarea ? commentTextarea.value : '',
    responsibleEmployeeId: responsibleEmployeeId,
    employeeIds: employeeIds,
    orderId: currentOrderIdForTask 
  };

  try {
    let url = `/api2/task`;
    let method = 'POST';
    if (currentTaskIdForEdit) {
      url = `/api2/task/${currentTaskIdForEdit}`;
      method = 'PUT';
    }
    const response = await fetch(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(taskData)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    modal.classList.remove('active');
    resetTaskForm(); // добавить
resetEditMode();

 if (currentOrderIdForTask) {
  await refreshTasksInOrderModal(currentOrderIdForTask);
} else if (typeof loadTasks === 'function') {
  loadTasks();
}

  } catch (err) {
    console.error('Ошибка сохранения:', err);
    alert('Не удалось сохранить задачу');
  }
}

async function loadStatusesForForm() {
  const response = await fetch(`/api2/status-task`);
  const statuses = await response.json();
  const select = document.getElementById('taskStatus');
  if (select) {
    select.innerHTML = statuses.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
  }
}

async function loadPrioritiesForForm() {
  const response = await fetch(`/api2/priority-task`); // или ваш эндпоинт
  const priorities = await response.json();
  const list = document.getElementById('priorityList');
  if (list) {
    list.innerHTML = priorities.map(p => `<div class="combobox__item" data-id="${p.id}">${p.name}</div>`).join('');
    initComboboxes(); // если есть функция инициализации combobox
  }
}

function initComboboxes() {
    // Обработчик открытия/закрытия для всех комбобоксов (делегирование)
    document.addEventListener('click', (e) => {
        const input = e.target.closest('.combobox__input');
        if (!input) return;
        e.stopPropagation();
        const combobox = input.closest('.combobox');
        const list = combobox.querySelector('.combobox__list');
        if (!list) return;
        // Закрыть все другие списки
        document.querySelectorAll('.combobox__list').forEach(l => {
            if (l !== list) l.style.display = 'none';
            // Выбор элемента списка (делегирование)
document.addEventListener('click', (e) => {
    const item = e.target.closest('.combobox__item');
    if (!item) return;
    const list = item.closest('.combobox__list');
    if (!list) return;
    const combobox = list.closest('.combobox');
    const input = combobox.querySelector('.combobox__input');
    if (input) {
        input.value = item.textContent;
        input.dataset.id = item.dataset.id;
        // 👇 ДОБАВИТЬ ОЧИСТКУ ОШИБКИ
        if (typeof clearError === 'function') {
            clearError(input);
        }
    }
    list.style.display = 'none';
});
        });
        list.style.display = list.style.display === 'block' ? 'none' : 'block';
    });

    // Выбор элемента списка (делегирование)
    document.addEventListener('click', (e) => {
        const item = e.target.closest('.combobox__item');
        if (!item) return;
        const list = item.closest('.combobox__list');
        if (!list) return;
        const combobox = list.closest('.combobox');
        const input = combobox.querySelector('.combobox__input');
        if (input) {
            input.value = item.textContent;
            input.dataset.id = item.dataset.id;
        }
        list.style.display = 'none';
    });

    // Закрытие при клике вне
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.combobox')) {
            document.querySelectorAll('.combobox__list').forEach(l => l.style.display = 'none');
        }
    });
}

function initSingleSelects() {
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('.dropdown.single-select .dropdown__trigger');
    if (!trigger) return;
    const dropdown = trigger.closest('.dropdown.single-select');
    const menu = dropdown.querySelector('.dropdown__menu');
    if (!menu) return;
    e.stopPropagation();
    // Закрыть другие
    document.querySelectorAll('.dropdown.single-select .dropdown__menu').forEach(m => {
      if (m !== menu) m.style.display = 'none';
    });
    menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
    // Поиск
    const searchInput = menu.querySelector('.dropdown__search');
    if (searchInput) {
      searchInput.value = '';
      const items = menu.querySelectorAll('.dropdown__item');
      items.forEach(i => i.style.display = 'block');
    }
  });
  // Выбор элемента
  document.addEventListener('click', (e) => {
    const item = e.target.closest('.dropdown.single-select .dropdown__item');
    if (!item) return;
    const dropdown = item.closest('.dropdown.single-select');
    const trigger = dropdown.querySelector('.dropdown__trigger');
    if (trigger) {
      trigger.textContent = item.textContent;
      // Сохраняем id
      const itemId = item.dataset.id;
      if (itemId) trigger.dataset.id = itemId;
    }
    const menu = dropdown.querySelector('.dropdown__menu');
    if (menu) menu.style.display = 'none';
  });
  // Закрытие по клику вне
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.dropdown.single-select')) {
      document.querySelectorAll('.dropdown.single-select .dropdown__menu').forEach(menu => menu.style.display = 'none');
    }
  });
}

async function loadEmployeesForForm() {
  const res = await fetch(`/api2/employees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ page: 0, size: 1000 })
  });
  const data = await res.json();
  const employees = data.content || data.dtoList || data.items || data;
  if (!Array.isArray(employees)) return [];
  allEmployeesForForm = employees.map(emp => ({
    id: emp.id,
    name: `${emp.name} ${emp.surname}`
  }));

  // ========== 1. ЗАПОЛНЕНИЕ МЕНЮ ОТВЕТСТВЕННОГО ==========
const responsibleMenu = document.getElementById('responsibleMenu');
if (responsibleMenu) {
    let searchInput = responsibleMenu.querySelector('.dropdown__search');
    if (!searchInput) {
        searchInput = document.createElement('input');
        searchInput.className = 'dropdown__search';
        searchInput.type = 'text';
        searchInput.placeholder = 'Поиск сотрудника';
    }
    responsibleMenu.innerHTML = '';
    responsibleMenu.appendChild(searchInput);
    
    // Создаём радиокнопки
    allEmployeesForForm.forEach(emp => {
        const label = document.createElement('label');
        label.className = 'dropdown__item';
        const radio = document.createElement('input');
        radio.type = 'radio';
        radio.name = 'responsibleEmployee';
        radio.value = emp.id;
        label.appendChild(radio);
        label.appendChild(document.createTextNode(emp.name));
        responsibleMenu.appendChild(label);
    });
    
    // Скрываем все элементы (радиокнопки) изначально
    const items = responsibleMenu.querySelectorAll('.dropdown__item');
    items.forEach(item => item.style.display = 'none');
    
    // Поиск: при вводе текста показываем подходящие элементы
    searchInput.addEventListener('input', (e) => {
        const val = e.target.value.toLowerCase();
        items.forEach(item => {
            const text = item.textContent.toLowerCase();
            if (val === '') {
                item.style.display = 'none';
            } else {
                item.style.display = text.includes(val) ? 'flex' : 'none';
            }
        });
    });
}
  // ========== 2. НАСТРОЙКА DROPDOWN ОТВЕТСТВЕННОГО ==========
  const responsibleDropdown = document.getElementById('responsibleDropdown');
  if (responsibleDropdown) {
    const trigger = responsibleDropdown.querySelector('.dropdown__trigger');
    const menu = responsibleDropdown.querySelector('.dropdown__menu');
    if (trigger && menu) {
      // Клонируем триггер, чтобы избежать конфликта с глобальными обработчиками
      const newTrigger = trigger.cloneNode(true);
      trigger.parentNode.replaceChild(newTrigger, trigger);
      const finalTrigger = responsibleDropdown.querySelector('.dropdown__trigger');
      
      // Открытие/закрытие меню
      finalTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        document.querySelectorAll('.dropdown__menu').forEach(m => {
          if (m !== menu) m.style.display = 'none';
        });
        menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
      });
      
      // Обработка выбора радиокнопки
      const updateTriggerText = () => {
        const selectedRadio = menu.querySelector('input[type="radio"]:checked');
        if (selectedRadio) {
          const selectedItem = selectedRadio.closest('.dropdown__item');
          finalTrigger.textContent = selectedItem.textContent.trim();
          finalTrigger.dataset.id = selectedRadio.value;
        } else {
          finalTrigger.textContent = 'Выберите сотрудника';
          delete finalTrigger.dataset.id;
        }
        clearError(finalTrigger);
      };
      
      menu.querySelectorAll('input[type="radio"]').forEach(radio => {
        radio.addEventListener('change', updateTriggerText);
      });
      updateTriggerText();
      
      // Закрытие при клике вне
      document.addEventListener('click', (e) => {
        if (!responsibleDropdown.contains(e.target)) {
          menu.style.display = 'none';
        }
      });
    }
  }

  // ========== 3. УЧАСТНИКИ (ваш существующий код) ==========
  const participantsMenu = document.getElementById('participantsMenu');
  if (participantsMenu) {
    participantsMenu.innerHTML = '<input class="dropdown__search" type="text" placeholder="Поиск участника">';
    allEmployeesForForm.forEach(emp => {
      const label = document.createElement('label');
      label.className = 'dropdown__item';
      label.innerHTML = `<input type="checkbox" value="${emp.id}"> ${emp.name}`;
      participantsMenu.appendChild(label);
    });
    const searchInput = participantsMenu.querySelector('.dropdown__search');
    const allItems = participantsMenu.querySelectorAll('.dropdown__item');
    allItems.forEach(item => item.style.display = 'none');
    searchInput.addEventListener('input', (e) => {
      const val = e.target.value.toLowerCase();
      allItems.forEach(item => {
        const text = item.textContent.toLowerCase();
        if (val === '') {
          item.style.display = 'none';
        } else {
          item.style.display = text.includes(val) ? 'flex' : 'none';
        }
      });
    });
    const participantsDropdown = document.getElementById('participantsDropdown');
    if (participantsDropdown) {
      const trigger = participantsDropdown.querySelector('.dropdown__trigger');
      const menu = participantsDropdown.querySelector('.dropdown__menu');
      if (trigger && menu) {
        const newTrigger = trigger.cloneNode(true);
        trigger.parentNode.replaceChild(newTrigger, trigger);
        const finalTrigger = participantsDropdown.querySelector('.dropdown__trigger');
        finalTrigger.addEventListener('click', (e) => {
          e.stopPropagation();
          document.querySelectorAll('.dropdown__menu').forEach(m => {
            if (m !== menu) m.style.display = 'none';
          });
          menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
        });
        const updateTriggerText = () => {
          const checked = menu.querySelectorAll('input[type="checkbox"]:checked');
          const selected = Array.from(checked).map(cb => cb.closest('.dropdown__item').textContent.trim());
          finalTrigger.textContent = selected.length ? selected.join(', ') : 'Выберите участников';
        };
        menu.querySelectorAll('input[type="checkbox"]').forEach(cb => {
          cb.addEventListener('change', updateTriggerText);
        });
        updateTriggerText();
      }
    }
  }
}

function reinitDropdown(dropdown) {
  const trigger = dropdown.querySelector('.dropdown__trigger');
  const menu = dropdown.querySelector('.dropdown__menu');
  if (!trigger || !menu) return;
  // Клонируем, чтобы сбросить старые обработчики
  const newTrigger = trigger.cloneNode(true);
  trigger.parentNode.replaceChild(newTrigger, trigger);
  const newMenu = menu.cloneNode(true);
  menu.parentNode.replaceChild(newMenu, menu);
  const finalTrigger = dropdown.querySelector('.dropdown__trigger');
  const finalMenu = dropdown.querySelector('.dropdown__menu');
  finalTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    document.querySelectorAll('.dropdown__menu').forEach(m => {
      if (m !== finalMenu) m.style.display = 'none';
    });
    finalMenu.style.display = finalMenu.style.display === 'flex' ? 'none' : 'flex';
  });
  // Для чекбоксов
  const checkboxes = finalMenu.querySelectorAll('input[type="checkbox"]');
  const updateTrigger = () => {
    const selected = Array.from(checkboxes).filter(cb => cb.checked)
      .map(cb => cb.closest('.dropdown__item').textContent.trim());
    finalTrigger.textContent = selected.length ? selected.join(', ') : (finalTrigger.dataset.placeholder || 'Выберите');
  };
  checkboxes.forEach(cb => cb.addEventListener('change', updateTrigger));
  if (!finalTrigger.dataset.placeholder) finalTrigger.dataset.placeholder = finalTrigger.textContent;
}


async function openEditTaskModalForOrder(taskId) {

  try {
    const response = await fetch(`/api2/task/${taskId}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const task = await response.json();
    currentTaskIdForEdit = task.id;
    currentOrderIdForTask = task.orderClientDto?.id || null;
    const modal = document.getElementById('create-task');
    if (!modal) return;
        clearTaskFormFields();
   const saveBtn = document.getElementById('saveTaskBtn');
    if (saveBtn) saveBtn.disabled = false;
    const statusSelect = document.getElementById('taskStatus');
    if (statusSelect) statusSelect.disabled = false;
    // Заголовок
    modal.querySelector('.modal__title').textContent = 'Редактирование задачи';
    
    // Заполнение полей (как у вас)
    const nameInput = modal.querySelector('.modal__body input[placeholder="Введите название задачи"]');
    if (nameInput) nameInput.value = task.name || '';
    
    if (statusSelect && task.statusTaskResponse) {
            if (statusSelect.options.length === 0) await loadStatusesForForm();

            const currentStatusId = task.statusTaskResponse.id;
            const allowedIds = getAvailableTaskNextStatuses(currentStatusId);

            // Показываем текущий статус и разрешённые, остальные скрываем
            for (let i = 0; i < statusSelect.options.length; i++) {
                const opt = statusSelect.options[i];
                const optId = parseInt(opt.value);
                if (optId === currentStatusId) {
                    opt.selected = true;
                    opt.disabled = false;
                    opt.style.display = 'block';
                } else if (allowedIds.includes(optId)) {
                    opt.disabled = false;
                    opt.style.display = 'block';
                } else {
                    opt.disabled = true;
                    opt.style.display = 'none';
                }
            }
            // Если статус финальный – блокируем select и, возможно, кнопку сохранения
         if (currentStatusId === TASK_STATUS.COMPLETED || currentStatusId === TASK_STATUS.CANCELLED) {
    statusSelect.disabled = true;
    document.getElementById('saveTaskBtn').disabled = true;
    document.getElementById('saveTaskBtn').title = 'Редактирование завершённой/отменённой задачи невозможно';
    setTaskFormFieldsDisabled(true);   // блокируем все поля
} else {
    setTaskFormFieldsDisabled(false);  // на случай, если была блокировка
}
        }
    
    const priorityInput = document.getElementById('taskPriority');
    if (priorityInput && task.priorityTaskResponseDto) {
      priorityInput.value = task.priorityTaskResponseDto.name;
      priorityInput.dataset.id = task.priorityTaskResponseDto.id;
    }
    
    const deadlineInput = modal.querySelector('input[type="date"]');
    if (deadlineInput && task.date) deadlineInput.value = task.date;
    
    const responsibleTrigger = modal.querySelector('#responsibleDropdown .dropdown__trigger');
    if (responsibleTrigger && task.responsibleEmployeeResponseDto) {
      responsibleTrigger.textContent = `${task.responsibleEmployeeResponseDto.name} ${task.responsibleEmployeeResponseDto.surname}`;
      responsibleTrigger.dataset.id = task.responsibleEmployeeResponseDto.id;
    } else if (responsibleTrigger) {
      responsibleTrigger.textContent = 'Выберите сотрудника';
      delete responsibleTrigger.dataset.id;
    }
    
    const participantsMenu = document.getElementById('participantsMenu');
    if (participantsMenu && task.employees) {
      const checkboxes = participantsMenu.querySelectorAll('input[type="checkbox"]');
      checkboxes.forEach(cb => {
        const empId = Number(cb.value);
        cb.checked = task.employees.some(emp => emp.id === empId);
      });
      const participantsTrigger = modal.querySelector('#participantsDropdown .dropdown__trigger');
      if (participantsTrigger) {
        const selectedNames = task.employees.map(emp => `${emp.name} ${emp.surname}`).join(', ');
        participantsTrigger.textContent = selectedNames || 'Выберите участников';
      }
    }
    
    const commentTextarea = modal.querySelector('textarea');
    if (commentTextarea) commentTextarea.value = task.comment || '';
    
    const orderBlock = modal.querySelector('.task-order-block');
    if (orderBlock && task.orderClientDto) {
      orderBlock.style.display = 'block';
      orderBlock.querySelector('.task-order-number').textContent = `Заказ №${task.orderClientDto.numberOrder || task.orderClientDto.id}`;
      orderBlock.querySelector('.task-order-date').textContent = task.orderClientDto.date || '';
    } else if (orderBlock) {
      orderBlock.style.display = 'none';
    }
    
    if (typeof loadPrioritiesForForm === 'function') {
  await loadPrioritiesForForm();
}
    // ========== ПЕРЕИНИЦИАЛИЗАЦИЯ ЭЛЕМЕНТОВ ==========
    if (typeof initComboboxes === 'function') initComboboxes();
    if (typeof initSingleSelects === 'function') initSingleSelects();
    
    // Загружаем сотрудников, если ещё не загружены
    if (typeof allEmployeesForForm === 'undefined' || !allEmployeesForForm?.length) {
      await loadEmployeesForForm();
    }
    
    // // Переинициализируем дропдаун ответственного
    // const respDropdown = document.getElementById('responsibleDropdown');
    // if (respDropdown && typeof reinitDropdown === 'function') reinitDropdown(respDropdown);
    
    // // Переинициализируем дропдаун участников
    // const partDropdown = document.getElementById('participantsDropdown');
    // if (partDropdown && typeof reinitDropdown === 'function') reinitDropdown(partDropdown);
    
    // Обновляем текст триггера участников (на случай, если чекбоксы уже выбраны)
    const participantsTrigger = modal.querySelector('#participantsDropdown .dropdown__trigger');
    if (participantsTrigger) {
      const checkedNames = Array.from(document.querySelectorAll('#participantsMenu input:checked'))
        .map(cb => cb.closest('.dropdown__item').textContent.trim());
      participantsTrigger.textContent = checkedNames.length ? checkedNames.join(', ') : 'Выберите участников';
    }
    
    modal.classList.add('active');
  } catch (err) {
    console.error(err);
  }
}

function validateTaskForm() {
    const modal = document.getElementById('create-task');
    if (!modal) return false;
    
    clearAllErrors(modal);
    let isValid = true;
    
    // 1. Наименование задачи (обязательно, макс 130 символов)
    const nameInput = modal.querySelector('#taskName');
    const nameValue = nameInput?.value.trim() || '';
    if (!nameValue) {
        showError(nameInput, 'Введите наименование задачи');
        isValid = false;
    } else if (nameValue.length > 130) {
        showError(nameInput, 'Наименование не должно превышать 130 символов');
        isValid = false;
    }
    
    // 2. Крайний срок (обязателен)
    const dateInput = modal.querySelector('#taskDate');
    const dateValue = dateInput?.value;
    if (!dateValue) {
        showError(dateInput, 'Укажите крайний срок');
        isValid = false;
    } else {
        const selectedDate = new Date(dateValue);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (selectedDate < today) {
            showError(dateInput, 'Дата не может быть в прошлом');
            isValid = false;
        }
    }
    
    // 3. Статус (обязателен)
    const statusSelect = document.getElementById('taskStatus');
    if (!statusSelect?.value) {
        showError(statusSelect, 'Выберите статус');
        isValid = false;
    }
    
    // 4. Приоритет (обязателен)
    const priorityInput = document.getElementById('taskPriority');
    const priorityId = priorityInput?.dataset?.id;
    if (!priorityId) {
        showError(priorityInput, 'Выберите приоритет');
        isValid = false;
    }
    
    // 5. Ответственный (обязателен)
    const responsibleTrigger = document.querySelector('#responsibleDropdown .dropdown__trigger');
    const responsibleId = responsibleTrigger?.dataset?.id;
    if (!responsibleId) {
        showError(responsibleTrigger, 'Назначьте ответственного');
        isValid = false;
    }
    
    // 6. Комментарий (макс 600 символов)
    const commentTextarea = modal.querySelector('#taskComment');
    const commentValue = commentTextarea?.value || '';
    if (commentValue.length > 600) {
        showError(commentTextarea, 'Комментарий не должен превышать 600 символов');
        isValid = false;
    }
    
    // 7. Участники (не обязательны, но если выбраны – ID должны быть числами)
    const participantsChecked = document.querySelectorAll('#participantsMenu input:checked');
    for (let cb of participantsChecked) {
        if (isNaN(parseInt(cb.value))) {
            showError(document.querySelector('#participantsDropdown .dropdown__trigger'), 'Некорректный участник');
            isValid = false;
            break;
        }
    }
    
    return isValid;
}

function bindTaskValidationEvents() {
    const modal = document.getElementById('create-task');
    if (!modal) return;
    
    // Поля, которые очищают ошибку при вводе
    const nameInput = modal.querySelector('#taskName');
    const dateInput = modal.querySelector('#taskDate');
    const statusSelect = document.getElementById('taskStatus');
    const priorityInput = document.getElementById('taskPriority');
    const commentTextarea = modal.querySelector('#taskComment');
    const responsibleTrigger = document.querySelector('#responsibleDropdown .dropdown__trigger');
    const participantsTrigger = document.querySelector('#participantsDropdown .dropdown__trigger');
    
    if (nameInput) nameInput.addEventListener('input', () => clearError(nameInput));
    if (dateInput) dateInput.addEventListener('change', () => clearError(dateInput));
    if (statusSelect) statusSelect.addEventListener('change', () => clearError(statusSelect));
    if (priorityInput) priorityInput.addEventListener('change', () => clearError(priorityInput));
    if (commentTextarea) commentTextarea.addEventListener('input', () => clearError(commentTextarea));
    
    // Для кастомных дропдаунов – при выборе значения
    if (responsibleTrigger) {
        // Наблюдаем за изменением текста (можно использовать MutationObserver, но проще – событие клика на элементах меню)
        const observer = new MutationObserver(() => {
            if (responsibleTrigger.dataset.id) clearError(responsibleTrigger);
        });
        observer.observe(responsibleTrigger, { attributes: true, attributeFilter: ['data-id'] });
    }
    
    if (participantsTrigger) {
        const menu = document.getElementById('participantsMenu');
        if (menu) {
            menu.addEventListener('change', (e) => {
                if (e.target.type === 'checkbox') clearError(participantsTrigger);
            });
        }
    }
}

function clearTaskFormFields() {
  const modal = document.getElementById('create-task');
  if (!modal) return;
  modal.querySelector('.modal__title').textContent = 'Создание задачи';
  const inputs = modal.querySelectorAll('input, textarea, select');
  inputs.forEach(field => {
    if (field.type !== 'checkbox' && field.type !== 'radio') field.value = '';
  });
  // Сброс чекбоксов участников
  const participantsMenu = document.getElementById('participantsMenu');
  if (participantsMenu) {
    participantsMenu.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = false);
    const trigger = document.querySelector('#participantsDropdown .dropdown__trigger');
    if (trigger) trigger.textContent = 'Выберите участников';
  }
  // Сброс ответственного
  const responsibleTrigger = document.querySelector('#responsibleDropdown .dropdown__trigger');
  if (responsibleTrigger) {
    responsibleTrigger.textContent = 'Выберите сотрудника';
    delete responsibleTrigger.dataset.id;
  }
  // Сброс приоритета
  const priorityInput = document.getElementById('taskPriority');
  if (priorityInput) {
    priorityInput.value = '';
    delete priorityInput.dataset.id;
  }
  // Скрыть блок заказа
  const orderBlock = modal.querySelector('.task-order-block');
  if (orderBlock) orderBlock.style.display = 'none';

  const saveBtn = document.getElementById('saveTaskBtn');
  if (saveBtn) {
    saveBtn.disabled = false;
    saveBtn.title = '';
  }
  const statusSelect = document.getElementById('taskStatus');
  if (statusSelect) {
    statusSelect.value = '';
    statusSelect.disabled = false;
  }
  setTaskFormFieldsDisabled(false);

  if (modal) {
    modal.querySelectorAll('input, select, textarea, .combobox__input').forEach(f => {
      if (f.id !== 'closeTaskModal') f.disabled = false;
    });
    modal.querySelectorAll('.dropdown').forEach(dd => {
      dd.style.pointerEvents = '';
      dd.style.opacity = '';
    });
    clearAllErrors(modal);
  }
}
// Блокирует или разблокирует все поля ввода в модалке задачи
function setTaskFormFieldsDisabled(disabled) {
    const modal = document.getElementById('create-task');
    if (!modal) return;
    
    // Блокируем/разблокируем стандартные поля (input, select, textarea, combobox__input)
    const fields = modal.querySelectorAll('input, select, textarea, .combobox__input');
    fields.forEach(field => {
        // Исключаем кнопки и крестики
        if (field.closest('.form-actions')) return;
        if (field.id === 'closeTaskModal') return;
        if (field.closest('.modal__close')) return;
        if (field.classList.contains('modal__close')) return;
        field.disabled = disabled;
    });
    
    // Управляем кастомными dropdown (меняем pointer-events и opacity)
    const dropdowns = modal.querySelectorAll('.dropdown');
    dropdowns.forEach(dropdown => {
        if (disabled) {
            dropdown.style.pointerEvents = 'none';
            dropdown.style.opacity = '0.6';
        } else {
            dropdown.style.pointerEvents = '';
            dropdown.style.opacity = '';
        }
    });
}
// Вызовите при инициализации (например, в конце initModal)



function initModal() {
  // Модалка заказа
  const orderModal = document.getElementById('orderViewModal');
  if (orderModal) {
    const closeBtn = orderModal.querySelector('.modal__close');
    const overlay = orderModal.querySelector('.modal__overlay');
    const closeOrderModal = () => orderModal.style.display = 'none';
    if (closeBtn) closeBtn.addEventListener('click', closeOrderModal);
    if (overlay) overlay.addEventListener('click', closeOrderModal);
  }

  // Модалка задачи
  const taskModal = document.getElementById('create-task');
  if (taskModal) {
    const saveBtn = taskModal.querySelector('#saveTaskBtn');
const cancelBtn = taskModal.querySelector('#cancelTaskBtn');
    const closeTaskBtn = taskModal.querySelector('#closeTaskModal');
    const taskOverlay = taskModal.querySelector('.modal-order__overlay');
    const closeTaskModal = () => {
      taskModal.classList.remove('active');
    };
    if (closeTaskBtn) closeTaskBtn.addEventListener('click', closeTaskModal);
    if (taskOverlay) taskOverlay.addEventListener('click', closeTaskModal);

        if (saveBtn) {
      // Убираем старые обработчики (если были)
      const newSaveBtn = saveBtn.cloneNode(true);
      saveBtn.parentNode.replaceChild(newSaveBtn, saveBtn);
      newSaveBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        await saveTask(); // вызов универсальной функции сохранения
      });
    }

      if (cancelBtn) {
      const newCancelBtn = cancelBtn.cloneNode(true);
      cancelBtn.parentNode.replaceChild(newCancelBtn, cancelBtn);
      newCancelBtn.addEventListener('click', (e) => {
        e.preventDefault();
        taskModal.classList.remove('active');
        resetEditMode();
      });
    }
  
  }
 bindTaskValidationEvents();
  
}

    function resetEditMode() {
  currentTaskIdForEdit = null;
  const modal = document.getElementById('create-task');
  if (!modal) return;
  modal.querySelector('.modal__title').textContent = 'Создание задачи';
  modal.querySelectorAll('input, textarea, select').forEach(field => {
    if (field.type !== 'checkbox' && field.type !== 'radio') field.value = '';
  });
  // Сброс участников
  const participantsMenu = document.getElementById('participantsMenu');
  if (participantsMenu) {
    participantsMenu.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = false);
    const trigger = document.querySelector('#participantsDropdown .dropdown__trigger');
    if (trigger) trigger.textContent = 'Выберите участников';
  }
  // Сброс ответственного
  const responsibleTrigger = document.querySelector('#responsibleDropdown .dropdown__trigger');
  if (responsibleTrigger) {
    responsibleTrigger.textContent = 'Выберите сотрудника';
    delete responsibleTrigger.dataset.id;
  }
  // Сброс приоритета
  const priorityInput = document.getElementById('taskPriority');
  if (priorityInput) {
    priorityInput.value = '';
    delete priorityInput.dataset.id;
  }
  // Скрыть блок заказа
  const orderBlock = modal.querySelector('.task-order-block');
  if (orderBlock) orderBlock.style.display = 'none';
}







// Загрузка списка способов оплаты (GET /payments)
async function loadPaymentMethods() {
    try {
        const response = await fetch(`${BACKEND_URL}/payments`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const methods = await response.json();
        return methods; // массив { id, name }
    } catch (err) {
        console.error('Ошибка загрузки способов оплаты:', err);
        return [];
    }
}

function resetPaymentFormFields() {
    const modal = document.getElementById('paymentModal');
    if (!modal) return;
    const amountInput = modal.querySelector('input[type="number"]');
    if (amountInput) {
        amountInput.value = '';
        amountInput.disabled = false;
    }
    const commentTextarea = modal.querySelector('textarea');
    if (commentTextarea) commentTextarea.value = '';
    const dateInput = modal.querySelector('#payment-date-input');
    if (dateInput) dateInput.value = '';
    document.getElementById('payment-date-form').style.display = 'none';
    const paymentBtns = modal.querySelectorAll('.payment-btn');
    paymentBtns.forEach(btn => {
        btn.disabled = false;
        btn.classList.remove('active');
    });
    if (paymentBtns.length) paymentBtns[0]?.classList.add('active');
    clearAllErrors(modal);
}

// Открытие формы добавления платежа
async function openAddPaymentModal(orderId) {
        console.log('openAddPaymentModal получила orderId =', orderId);

     resetPaymentFormFields(); 
    currentPaymentId = null;
    currentPaymentOrderId = orderId;
    const modal = document.getElementById('paymentModal');
    if (!modal) return;
    
    // Сброс полей
    modal.querySelector('input[type="number"]').value = '';
    modal.querySelector('textarea').value = '';
    modal.querySelector('#payment-date-input').value = '';
    document.getElementById('payment-date-form').style.display = 'none';
    
    // Загружаем способы оплаты и отображаем кнопки
    const methods = await loadPaymentMethods();
    const container = modal.querySelector('.payment-methods');
    if (container && methods.length) {
        container.innerHTML = '';
        methods.forEach(method => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'payment-btn';
            btn.textContent = method.name;
            btn.dataset.id = method.id;
            btn.addEventListener('click', () => {
                container.querySelectorAll('.payment-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
            container.appendChild(btn);
        });
        // Активируем первый по умолчанию
        const firstBtn = container.querySelector('.payment-btn');
        if (firstBtn) firstBtn.classList.add('active');
    }
    
    modal.classList.add('active');
    modal.style.display = 'flex';

    bindPaymentDateHandler(modal);

}

// Открытие формы редактирования платежа
async function openEditPaymentModal(paymentId, orderId) {
        const modal = document.getElementById('paymentModal');
    if (!modal) return;

    // Сбрасываем только ошибки и текстовые поля
    clearAllErrors(modal);
    const commentTextarea = modal.querySelector('textarea');
    if (commentTextarea) commentTextarea.value = '';
    const dateInput = modal.querySelector('#payment-date-input');
    if (dateInput) dateInput.value = '';
    document.getElementById('payment-date-form').style.display = 'none';

    currentPaymentId = paymentId;
    currentPaymentOrderId = orderId;
    
    // Блокируем поля суммы и способа оплаты
    const amountInput = modal.querySelector('input[type="number"]');
    if (amountInput) amountInput.disabled = true;
    const paymentBtns = modal.querySelectorAll('.payment-btn');
    paymentBtns.forEach(btn => btn.disabled = true);
    
    // Заполняем данные из строки таблицы
    const row = document.querySelector(`.js-payments-body tr[data-payment-id="${paymentId}"]`);
    if (row) {
        const amount = row.cells[5]?.textContent.replace('₽', '').trim();
        const comment = row.cells[4]?.textContent.trim();
        const dateTime = row.cells[1]?.textContent.trim();
        const paymentMethod = row.cells[2]?.textContent.trim();
        
        if (amountInput) amountInput.value = amount;
        const commentTextarea = modal.querySelector('textarea');
        if (commentTextarea) commentTextarea.value = comment || '';
        const dateInput = modal.querySelector('#payment-date-input');
        if (dateInput && dateTime) {
            const localDateTime = dateTime.replace(' ', 'T');
            dateInput.value = localDateTime;
        }
        
        // Установить активный способ оплаты (для отображения, но он будет заблокирован)
        const container = modal.querySelector('.payment-methods');
        if (container && container.children.length) {
            Array.from(container.children).forEach(btn => {
                if (btn.textContent === paymentMethod) btn.classList.add('active');
                else btn.classList.remove('active');
            });
        } else {
            // Если кнопки ещё не загружены, загружаем их и блокируем
            const methods = await loadPaymentMethods();
            container.innerHTML = '';
            methods.forEach(method => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'payment-btn';
                btn.textContent = method.name;
                btn.dataset.id = method.id;
                btn.disabled = true; // блокируем
                if (method.name === paymentMethod) btn.classList.add('active');
                btn.addEventListener('click', () => {}); // пустой, чтобы не мешал
                container.appendChild(btn);
            });
        }
    }
    
    modal.classList.add('active');
    modal.style.display = 'flex';

    bindPaymentDateHandler(modal);

}

// Закрытие формы платежа
function closePaymentModal() {
    const modal = document.getElementById('paymentModal');
    if (modal) {
        modal.classList.remove('active');
        modal.style.display = 'none';
        currentPaymentId = null;
        currentPaymentOrderId = null;
    }
}

async function savePayment() {
   if (!validatePaymentForm()) return;
    const modal = document.getElementById('paymentModal');
    if (!modal) return;
    
    const amountInput = modal.querySelector('input[type="number"]');
    const commentTextarea = modal.querySelector('textarea');
    const dateInput = modal.querySelector('#payment-date-input');
    const paymentMethodBtn = modal.querySelector('.payment-methods .payment-btn.active');
    
    const amount = amountInput ? parseFloat(amountInput.value) : 0;
    const comment = commentTextarea ? commentTextarea.value : '';
    let datePayment = dateInput ? dateInput.value : null;
    if (!datePayment) {
        // Если дата не указана, используем текущую
        datePayment = new Date().toISOString().slice(0, 16);
    }
    const idPaymentMethod = paymentMethodBtn ? parseInt(paymentMethodBtn.dataset.id) : null;

    try {
        if (currentPaymentId) {
            // Редактирование (только комментарий и дата)
            const updateData = {
                comment: comment,
                datePayment: datePayment.split('T')[0] // формат YYYY-MM-DD
            };
            const response = await fetch(`/api1/payment/${currentPaymentId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updateData)
            });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
        } else {
            // Создание нового платежа
            const createData = {
                amount: amount,
                idPaymentMethod: idPaymentMethod,
                comment: comment,
                datePayment: datePayment.split('T')[0]
            };
            const response = await fetch(`/api1/payment/${currentPaymentOrderId}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(createData)
            });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
        }
        
        closePaymentModal();
        // Обновляем таблицу платежей в открытой модалке заказа
        await refreshPaymentsInOrderModal(currentPaymentOrderId || currentOrderIdForTask);
        await loadOrderHistory(currentOrderIdForTask);

        // Также обновляем общие данные заказа (суммы)
        await openOrderModal(currentPaymentOrderId || currentOrderIdForTask);
    } catch (err) {
        console.error('Ошибка сохранения платежа:', err);
        alert('Не удалось сохранить платёж');
    }
}

async function deletePayment(paymentId, orderId) {
    if (!confirm('Удалить платёж?')) return;
    try {
        const response = await fetch(`${BACKEND_URL}/payment/${paymentId}`, {
            method: 'DELETE'
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        await refreshPaymentsInOrderModal(orderId);
        await openOrderModal(orderId);
    } catch (err) {
        console.error('Ошибка удаления платежа:', err);
        alert('Не удалось удалить платёж');
    }
}

async function refreshPaymentsInOrderModal(orderId) {
    // Получаем свежие данные заказа (чтобы взять платежи и итоги)
    const response = await fetch(`/api1/order/${orderId}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const order = await response.json();
    
    const modal = document.getElementById('orderViewModal');
    if (!modal) return;
    
    const paymentsTbody = modal.querySelector('.js-payments-body');
    if (!paymentsTbody) return;
    
    paymentsTbody.innerHTML = '';
    if (order.paymentOrderResponseDtoList && order.paymentOrderResponseDtoList.length) {
        order.paymentOrderResponseDtoList.forEach(p => {
            const tr = document.createElement('tr');
            tr.dataset.paymentId = p.id;
            tr.innerHTML = `
                <td>
                    <button class="btn btn--small edit-payment" data-id="${p.id}">✎</button>
                    <button class="btn btn--small delete-payment" data-id="${p.id}">✕</button>
                </td>
                <td>${p.datePayment || ''}</td>
                <td>${p.paymentMethod || ''}</td>
                <td>Оплата</td>
                <td>${p.comment || ''}</td>
<td>${formatMoney(p.amount)}</td>            `;
            paymentsTbody.appendChild(tr);
        });
    } else {
        paymentsTbody.innerHTML = `<tr><td colspan="6">Нет платежей</td></tr>`;
    }
    
    // Обновляем суммы в блоке платежей
    const paidTotalSpan = modal.querySelector('.js-paid-total');
    const orderTotalSpan = modal.querySelector('.js-order-total');
    if (paidTotalSpan) {
        const contributed = order.contributed !== undefined ? order.contributed : 
            (order.paymentOrderResponseDtoList?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0);
paidTotalSpan.textContent = formatMoney(contributed);
    }
    if (orderTotalSpan) {
orderTotalSpan.textContent = formatMoney(order.orderFinanceDto?.amount);

    }
    
    // Привязываем события к кнопкам редактирования и удаления
    paymentsTbody.querySelectorAll('.edit-payment').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const paymentId = parseInt(btn.dataset.id);
            openEditPaymentModal(paymentId, orderId);
        });
    });
    paymentsTbody.querySelectorAll('.delete-payment').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const paymentId = parseInt(btn.dataset.id);
            deletePayment(paymentId, orderId);
        });
    });

    
}


function validatePaymentForm() {
    const modal = document.getElementById('paymentModal');
    if (!modal) return false;
    
    clearAllErrors(modal);
    let isValid = true;
    
    const isEdit = currentPaymentId !== null;
    
    // Сумма (только при создании)
    if (!isEdit) {
        const amountInput = modal.querySelector('input[type="number"]');
        const amount = parseFloat(amountInput?.value);
        if (!amountInput?.value || isNaN(amount) || amount <= 0) {
            showError(amountInput, 'Введите сумму (больше 0)');
            isValid = false;
        }
        const activePaymentBtn = modal.querySelector('.payment-methods .payment-btn.active');
        if (!activePaymentBtn || !activePaymentBtn.dataset.id) {
            showError(modal.querySelector('.payment-methods'), 'Выберите способ оплаты');
            isValid = false;
        }
    }
    
    // Комментарий (максимум 600 символов)
    const commentTextarea = modal.querySelector('textarea');
    const comment = commentTextarea?.value || '';
    if (comment.length > 600) {
        showError(commentTextarea, 'Комментарий не должен превышать 600 символов');
        isValid = false;
    }
    
    // Дата (если заполнена, должна быть корректной)
    const dateInput = modal.querySelector('#payment-date-input');
    if (dateInput && dateInput.value) {
        const selectedDate = new Date(dateInput.value);
        if (isNaN(selectedDate.getTime())) {
            showError(dateInput, 'Некорректная дата');
            isValid = false;
        }
        // Опционально: дата не должна быть в будущем
        // if (selectedDate > new Date()) {
        //     showError(dateInput, 'Дата не может быть в будущем');
        //     isValid = false;
        // }
    }
    
    return isValid;
}

function initMastersDropdown() {
    const dropdownContainer = document.querySelector('#masters-dropdown')?.closest('.dropdown');
    if (!dropdownContainer) return;
    const trigger = dropdownContainer.querySelector('.dropdown__trigger');
    const menu = dropdownContainer.querySelector('.dropdown__menu');
    if (!trigger || !menu) return;
    
    // Клонируем триггер, чтобы избежать конфликта с глобальными обработчиками
    const newTrigger = trigger.cloneNode(true);
    trigger.parentNode.replaceChild(newTrigger, trigger);
    const finalTrigger = dropdownContainer.querySelector('.dropdown__trigger');
    
    finalTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        // Закрыть все другие меню
        document.querySelectorAll('.dropdown__menu').forEach(m => {
            if (m !== menu) m.style.display = 'none';
        });
        menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
        if (menu.style.display === 'flex') {
            const search = menu.querySelector('.dropdown__search');
            if (search) search.focus();
        }
    });
    
    // Поиск
    const searchInput = menu.querySelector('.dropdown__search');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const val = e.target.value.toLowerCase();
            const items = menu.querySelectorAll('.dropdown__item');
            items.forEach(item => {
                const text = item.textContent.toLowerCase();
                item.style.display = text.includes(val) ? 'flex' : 'none';
            });
        });
    }
    
    // Закрытие при клике вне
    document.addEventListener('click', (e) => {
        if (!dropdownContainer.contains(e.target)) {
            menu.style.display = 'none';
        }
    });
}


let paymentModalInitialized = false;


function bindPaymentDateHandler(modal) {
    const changeDateSpan = modal.querySelector('#change-payment-date');
    const dateForm = modal.querySelector('#payment-date-form');
    const dateInput = modal.querySelector('#payment-date-input');
    if (!changeDateSpan || !dateForm) return;

    // Удаляем старые обработчики, чтобы не было дублирования
    const newSpan = changeDateSpan.cloneNode(true);
    changeDateSpan.parentNode.replaceChild(newSpan, changeDateSpan);
    newSpan.addEventListener('click', (e) => {
        e.preventDefault();
        const isVisible = dateForm.style.display === 'block';
        dateForm.style.display = isVisible ? 'none' : 'block';
        if (!isVisible && dateInput && !dateInput.value) {
            const now = new Date();
            const local = now.toISOString().slice(0, 16);
            dateInput.value = local;
        }
    });
}


function initPaymentModal() {
    if (paymentModalInitialized) return;
    const modal = document.getElementById('paymentModal');
    if (!modal) return;

    const saveBtn = modal.querySelector('#save-payment');
    const cancelBtn = modal.querySelector('#cancel-payment');
    const closeBtn = modal.querySelector('.modal__close');
    const overlay = modal.querySelector('.modal-order__overlay');

    if (saveBtn) saveBtn.addEventListener('click', savePayment);
    if (cancelBtn) cancelBtn.addEventListener('click', closePaymentModal);
    if (closeBtn) closeBtn.addEventListener('click', closePaymentModal);
    if (overlay) overlay.addEventListener('click', closePaymentModal);

    paymentModalInitialized = true;
}


function closeRequestModal() {
    const modal = document.getElementById('create-request');
    if (!modal) return;
    modal.style.display = 'none';   // или classList.remove('active') – смотря как открываете
    clearAllErrors(modal);
    // Дополнительно можно сбросить форму, если нужно
    clearRequestForm(); // если есть такая функция
}



async function openEditRequestModal(orderId) {
    currentEditingOrderId = orderId;
    const modal = document.getElementById('create-request');
    if (!modal) return;
clearAllErrors(modal);
    modal.classList.add('edit-mode');    
    try {
        const response = await fetch(`${BACKEND_URL}/order/${orderId}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const order = await response.json();
console.log('Данные заказа для редактирования:', order);

        // Меняем заголовок
        const modalTitle = modal.querySelector('.modal__title');
        if (modalTitle) modalTitle.textContent = `Редактирование заявки №${order.numberOrder || ''}`;

    

// ---------- РАБОТА СО СТАТУСОМ ----------
const statusSelect = document.getElementById('orderStatusSelect');
const statusContainer = statusSelect?.closest('.filter');

if (statusSelect && order.statusDto) {
    // 1. Показываем блок статуса (если был скрыт)
    if (statusContainer) statusContainer.style.display = 'block';
    statusSelect.disabled = false;

    // 2. Загружаем список статусов, если он ещё пуст (только плейсхолдер)
    if (statusSelect.options.length <= 1) {
        await loadOrderStatuses(); // ваша функция загрузки статусов
    }

    const currentStatusId = order.statusDto.id;
    const allowedNextIds = getAvailableNextStatuses(currentStatusId);

    // 3. Фильтруем опции: показываем текущий и разрешённые, остальные скрываем
    for (let i = 0; i < statusSelect.options.length; i++) {
        const opt = statusSelect.options[i];
        if (opt.value === '') continue; // плейсхолдер
        const optId = parseInt(opt.value);
        if (optId === currentStatusId) {
            opt.selected = true;
            opt.disabled = false;
            opt.style.display = 'block';
        } else if (allowedNextIds.includes(optId)) {
            opt.disabled = false;
            opt.style.display = 'block';
        } else {
            opt.disabled = true;
            opt.style.display = 'none';
        }
    }
} else {
    // Если статуса нет – скрываем блок (на всякий случай)
    if (statusContainer) statusContainer.style.display = 'none';
    if (statusSelect) statusSelect.disabled = true;
}

        // ----- 1. Клиент -----
        const clientInput = document.getElementById('client-name');
        if (clientInput && order.customerClientDto) {
            clientInput.value = order.customerClientDto.name || '';
            clientInput.dataset.clientId = order.customerClientDto.id;
        }

        // ----- 2. Модели -----
        const modelsList = document.getElementById('modelsList');
        const mainModelInput = document.getElementById('model-name');
        if (modelsList && mainModelInput) {
            modelsList.innerHTML = ''; // очищаем дополнительные строки
            const modelList = order.modelDtoList || [];
            if (modelList.length > 0) {
                // первая модель – в основное поле
                mainModelInput.value = modelList[0].nameModel || '';
                mainModelInput.dataset.modelId = modelList[0].modelId;
                // остальные – в дополнительные строки
                for (let i = 1; i < modelList.length; i++) {
                    addModelRow(modelList[i].nameModel, modelList[i].modelId);
                }
            } else {
                mainModelInput.value = '';
                delete mainModelInput.dataset.modelId;
            }
        }

        // ----- 3. Чекбоксы "Аппарат у клиента", "Срочный заказ" -----
        const marks = order.marksOrder || [];
        const isDeviceAtClient = marks.some(m => m.name === 'Аппарат у клиента');
        const isUrgent = marks.some(m => m.name === 'Срочный заказ');
        const urgentCheck = modal.querySelector('#urgent-check');
        const urgentDateDiv = modal.querySelector('#urgent-date');
        if (urgentCheck) urgentCheck.checked = isUrgent;
        if (urgentDateDiv) {
            urgentDateDiv.style.display = isUrgent ? 'block' : 'none';
            const dateInput = urgentDateDiv.querySelector('input[type="date"]');
            if (dateInput && isUrgent && order.expiredDate) {
                dateInput.value = order.expiredDate;
            }
        }
        const deviceCheck = modal.querySelector('.form-checkboxes input[type="checkbox"]:first-child');
        if (deviceCheck) deviceCheck.checked = isDeviceAtClient;

        // ----- 4. Текстовые поля -----
   // ----- 4. Текстовые поля (прямое обращение по ID) -----



const typeSelect = document.getElementById('orderTypeSelect');
if (typeSelect && order.typeOrderDto) {
    typeSelect.value = order.typeOrderDto.id;
}

const descTextarea = document.getElementById('orderDescription');
if (descTextarea) descTextarea.value = order.orderDescription || '';

const reasonTextarea = document.getElementById('reasonOrder');
if (reasonTextarea) reasonTextarea.value = order.reasonOrder || '';   // если поле есть в DTO

const conditionTextarea = document.getElementById('productCondition');
if (conditionTextarea) conditionTextarea.value = order.productCondition || '';

const noteTextarea = document.getElementById('note');
if (noteTextarea) noteTextarea.value = order.note || '';

        // ----- 5. Мастера -----
       // ----- 5. Мастера (исправлено с отдельным запросом) -----
const mastersMenu = document.getElementById('masters-dropdown');
if (mastersMenu) {
    try {
        // Запрашиваем мастеров, назначенных на этот заказ
        const mastersResponse = await fetch(`/api2/employee/by-order/${orderId}`);
        if (mastersResponse.ok) {
            const assignedMasters = await mastersResponse.json(); // массив EmployeeClientDto
            console.log('Назначенные мастера:', assignedMasters);
            const masterIds = assignedMasters.map(m => m.id);
            
            const checkboxes = mastersMenu.querySelectorAll('input[type="checkbox"]');
            checkboxes.forEach(cb => {
                const val = Number(cb.value);
                cb.checked = masterIds.includes(val);
                const item = cb.closest('.dropdown__item');
                if (item) item.style.display = cb.checked ? 'flex' : 'none';
            });
            
            const trigger = mastersMenu.closest('.dropdown')?.querySelector('.dropdown__trigger');
            if (trigger) {
                const selectedNames = assignedMasters.map(m => `${m.name} ${m.surname}`).join(', ');
                trigger.textContent = selectedNames || 'Выберите мастеров';
            }
        } else {
            console.warn('Не удалось загрузить мастеров для заказа');
        }



        
    } catch (err) {
        console.error('Ошибка загрузки мастеров заказа:', err);
    }
}
        // ----- 6. Работы и материалы (вкладка) -----
      // ---------------------- РАБОТЫ ----------------------

// ---------------------- МАТЕРИАЛЫ ----------------------

        // Итог к заказу
        const summarySpan = modal.querySelector('.materials-summary');
        if (summarySpan && order.orderFinanceDto) {
            summarySpan.textContent = `Итог к заказу: ${order.orderFinanceDto.amount || 0} ₽`;
        }

        const workTab = modal.querySelector('.modal-tabs__tab[data-tab="create-request-work-materials"]');
const workPane = modal.querySelector('#create-request-work-materials');
if (workTab) workTab.style.display = 'block';
if (workPane) workPane.style.display = 'block';
        // Показать модалку
modal.style.display = 'block';

// ===== ОГРАНИЧЕНИЯ ПО РОЛЯМ =====
if (isSeniorMaster()) {
    const modal = document.getElementById('create-request');
    if (!modal) return;

    // 1. Блокируем все поля и кнопки ТОЛЬКО во вкладке "Заказ" (create-request-order)
    const orderTab = modal.querySelector('#create-request-order');
    if (orderTab) {
        const allInteractive = orderTab.querySelectorAll('input, textarea, select, .combobox__input, button');
        allInteractive.forEach(el => {
            // Не трогаем блок мастеров
            if (el.closest('#masters-dropdown')) return;
            // Не трогаем кнопки внизу
            if (el.closest('.form-actions')) return;
            if (el.tagName !== 'BUTTON') {
                el.disabled = true;
            } else {
                el.disabled = true;
                el.style.pointerEvents = 'none';
                el.style.opacity = '0.5';
            }
        });
    }

    // 2. Визуально блокируем кастомные dropdown только в первой вкладке (кроме мастеров)
    const orderDropdowns = modal.querySelectorAll('#create-request-order .dropdown');
    orderDropdowns.forEach(dd => {
        if (dd.querySelector('#masters-dropdown')) return;
        dd.style.pointerEvents = 'none';
        dd.style.opacity = '0.6';
    });

    // 3. Убеждаемся, что триггер мастеров активен
    const mastersTrigger = modal.querySelector('.form-section:has(#masters-dropdown) .dropdown__trigger');
    if (mastersTrigger) {
        mastersTrigger.style.pointerEvents = '';
        mastersTrigger.style.opacity = '';
        mastersTrigger.disabled = false;
    }

    // 4. Разблокируем чекбоксы мастеров
    const masterCheckboxes = modal.querySelectorAll('#masters-dropdown input[type="checkbox"]');
    masterCheckboxes.forEach(cb => cb.disabled = false);
}
if (isManager()) {
    // Менеджер не должен видеть блок мастеров и вкладку "Работа и материалы"
    const mastersSection = modal.querySelector('#create-request .form-section:has(.filter--dropdown)');
    if (mastersSection) mastersSection.style.display = 'none';
    const workTab = modal.querySelector('.modal-tabs__tab[data-tab="create-request-work-materials"]');
    const workPane = modal.querySelector('#create-request-work-materials');
    if (workTab) workTab.style.display = 'none';
    if (workPane) workPane.style.display = 'none';
}

initDropdowns();        // Активировать первую вкладку
        const firstTab = modal.querySelector('.modal-tabs__tab');
        if (firstTab) firstTab.click();
window.currentWorkDiscount = order.customerClientDto?.workDiscount || 0;
discountGood = order.customerClientDto?.goodDiscount || 0;

await refreshOrderWorks();
refreshOrderMaterials();

    } catch (err) {
        console.error('Ошибка загрузки заказа для редактирования:', err);
        alert('Не удалось загрузить данные заказа');
    }
}




function addModelRow(modelName, modelId) {
    const modelsList = document.getElementById('modelsList');
    if (!modelsList) return;
    const newRow = document.createElement('div');
    newRow.className = 'model-row';
    newRow.style.cssText = 'display:flex; align-items:flex-end; gap:8px; margin-top:8px;';
    newRow.innerHTML = `
        <div class="model-index"></div>
        <div class="filter" style="flex:1">
            <input class="filter__input" type="text" placeholder="Введите модель" value="${modelName || ''}">
        </div>
        <button class="btn open-model-search">🔍</button>
        <button class="btn edit-model">✎</button>
        <button class="btn remove-model">✕</button>
    `;
    if (modelId) newRow.querySelector('.filter__input').dataset.modelId = modelId;
    modelsList.appendChild(newRow);
    updateIndexes(); // если есть функция обновления индексов
}

// Функция обновления номеров строк (если ещё нет)
function updateIndexes() {
    const rows = document.querySelectorAll('#modelsList .model-row');
    rows.forEach((row, idx) => {
        const idxDiv = row.querySelector('.model-index');
        if (idxDiv) idxDiv.textContent = idx + 1;
    });
}



function collectRequestData() {
      const clientInput = document.getElementById('client-name');
    const counterpartyId = clientInput?.dataset.clientId 
        ? Number(clientInput.dataset.clientId) 
        : null;

    const orderDescription = document.getElementById('orderDescription')?.value || '';
    const reasonOrder = document.getElementById('reasonOrder')?.value || '';
    const productCondition = document.getElementById('productCondition')?.value || '';
    const note = document.getElementById('note')?.value || '';

    const idStatus = document.getElementById('orderStatusSelect')?.value 
        ? Number(document.getElementById('orderStatusSelect').value) : null;
    const idTypeOrder = document.getElementById('orderTypeSelect')?.value 
        ? Number(document.getElementById('orderTypeSelect').value) : null;

            const idsModel = [];
    const mainModelId = document.getElementById('model-name')?.dataset.modelId;
    if (mainModelId) idsModel.push(Number(mainModelId));
    document.querySelectorAll('#modelsList .model-row .filter__input').forEach(input => {
        const modelId = input.dataset.modelId;
        if (modelId) idsModel.push(Number(modelId));
    });

      const idsMarks = [];
    const deviceCheck = document.querySelector('.form-checkboxes input[type="checkbox"]:first-child');
    const urgentCheck = document.getElementById('urgent-check');
    if (deviceCheck && deviceCheck.checked) idsMarks.push(3); // ID "Аппарат у клиента"
    if (urgentCheck && urgentCheck.checked) idsMarks.push(1); // ID "Срочный заказ"

    // Дата завершения для срочного заказа
    let lastDay = null;
    if (urgentCheck && urgentCheck.checked) {
        const dateInput = document.querySelector('#urgent-date input[type="date"]');
        if (dateInput && dateInput.value) lastDay = dateInput.value;
    }

    // Дату приёмки при редактировании не меняем (можно null)
    const dateOrder = null;

    return {
        dateOrder,
        orderDescription,
        reasonOrder,
        productCondition,
        note,
        idTypeOrder,
        idStatus,
        counterpartyId,
        idsModel,
         idsMarks,    // ✅ добавляем
        lastDay  
    };
}

function bindOrderClearErrorsOnChange() {
    // Поля, которые нужно очищать при изменении
    const fields = [
        'client-name',
        'orderStatusSelect',
        'model-name',
        'orderDescription',
        'reasonOrder',
        'productCondition',
        'note'
    ];
    
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', () => clearError(el));
            el.addEventListener('change', () => clearError(el)); // для select и date
        }
    });
    
    // Специально для select статуса (на всякий случай)
    const statusSelect = document.getElementById('orderStatusSelect');
    if (statusSelect) {
        statusSelect.addEventListener('change', () => clearError(statusSelect));
    }
    
    // Для чекбокса срочности и поля даты
    const urgentCheck = document.getElementById('urgent-check');
    const urgentDateInput = document.querySelector('#urgent-date input');
    if (urgentCheck) {
        urgentCheck.addEventListener('change', () => {
            if (urgentDateInput) clearError(urgentDateInput);
        });
    }
    if (urgentDateInput) {
        urgentDateInput.addEventListener('change', () => clearError(urgentDateInput));
        urgentDateInput.addEventListener('input', () => clearError(urgentDateInput));
    }
    
    // Для динамически добавляемых моделей – при добавлении/удалении нужно перевызывать очистку ошибки
    const addModelBtn = document.getElementById('add-model');
    if (addModelBtn) {
        addModelBtn.addEventListener('click', () => {
            // Небольшая задержка, чтобы DOM обновился
            setTimeout(() => {
                const modelNameInput = document.getElementById('model-name');
                if (modelNameInput && modelNameInput.value.trim() !== '') {
                    clearError(modelNameInput);
                }
            }, 100);
        });
    }
    
    // Наблюдатель за изменениями в списке моделей (если модели добавляются динамически)
    const modelsList = document.getElementById('modelsList');
    if (modelsList) {
        const observer = new MutationObserver(() => {
            const modelNameInput = document.getElementById('model-name');
            if (modelsList.children.length > 0 && modelNameInput) {
                clearError(modelNameInput);
            }
        });
        observer.observe(modelsList, { childList: true });
    }
}

// Вызовите эту функцию после инициализации модалки create-request
document.addEventListener('DOMContentLoaded', () => {
    bindOrderClearErrorsOnChange();
    const requestModal = document.getElementById('create-request');
if (requestModal) {
    const closeBtns = requestModal.querySelectorAll('.modal__close, .close-request');
    const overlay = requestModal.querySelector('.modal__overlay');
    closeBtns.forEach(btn => btn.addEventListener('click', closeRequestModal));
    if (overlay) overlay.addEventListener('click', closeRequestModal);
}

// Кнопка "Печать документа" в модалке просмотра заказа
const printOrderBtn = document.querySelector('#orderViewModal .modal-tabs__actions .btn:last-child');
if (printOrderBtn) {
    printOrderBtn.addEventListener('click', () => {
        if (!currentOrderIdInModal) {
            alert('Не удалось определить номер заказа');
            return;
        }
        // Устанавливаем флаг, что печатаем один заказ
        printingSingleOrderId = currentOrderIdInModal;
        // Обновляем счётчик в модалке печати
        document.getElementById('selectedOrdersCount').innerText = '1';
        // Сбрасываем предыдущее состояние модалки печати
        resetPrintModal();
        // Открываем модалку печати
        document.getElementById('printDocumentsModal').classList.add('active');
    });
}
});



async function saveRequest(isExit = false) {
    const flatData = collectRequestData();
    if (!validateOrderForm()) return;

    if (!currentEditingOrderId && !flatData.counterpartyId) {
        alert('Выберите клиента');
        return;
    }

    try {
        let url = `/api1/order`;
        let method = 'POST';
        let bodyData;

        // ---- СБОР МАСТЕРОВ (один раз для обоих веток) ----
        const masterIdList = [];
        const mastersMenu = document.getElementById('masters-dropdown');
        if (mastersMenu) {
            mastersMenu.querySelectorAll('input[type="checkbox"]:checked').forEach(cb => {
                masterIdList.push(Number(cb.value));
            });
        }
let finalStatusId = null; 
      if (currentEditingOrderId) {
    const statusSelect = document.getElementById('orderStatusSelect');
    const selectedStatus = statusSelect && statusSelect.value ? parseInt(statusSelect.value) : null;
    
    // Если есть мастера, статус не может быть "Новая" (1)
    if (masterIdList.length > 0) {
        if (selectedStatus === 1) {
            finalStatusId = 2;   // принудительно "В работе"
        } else {
            finalStatusId = selectedStatus; // оставляем выбранный (2 или 3)
        }
    } else {
        finalStatusId = selectedStatus; // нет мастеров – оставляем выбранный
    }
    
    if (finalStatusId !== null) {
        flatData.idStatus = finalStatusId;
    }
    url = `/api1/order/${currentEditingOrderId}`;
    method = 'PUT';
    bodyData = flatData;
}else {
            // ---- СОЗДАНИЕ ----
            const idsMarks = [];
            const isDeviceAtClient = document.querySelector('.form-checkboxes input[type="checkbox"]:first-child')?.checked;
            const isUrgent = document.getElementById('urgent-check')?.checked;
            if (isDeviceAtClient) idsMarks.push(1);
            if (isUrgent) idsMarks.push(2);

            let lastDay = null;
            if (isUrgent) {
                const dateInput = document.querySelector('#urgent-date input[type="date"]');
                if (dateInput && dateInput.value) lastDay = dateInput.value;
            }

            const orderData = {
                orderDescription: flatData.orderDescription,
                reasonOrder: flatData.reasonOrder,
                productCondition: flatData.productCondition,
                note: flatData.note,
                idsModel: flatData.idsModel,
                idTypeOrder: flatData.idTypeOrder,
                idsMarks: idsMarks,
                lastDay: lastDay
            };
            // Если есть мастера – сразу ставим статус "В работе"
            if (masterIdList.length > 0) {
                orderData.idStatus  = 2;
            }
            const counterpartyData = {
                counterpartyId: flatData.counterpartyId,
                masterIdList: masterIdList
            };
            bodyData = {
                order: orderData,
                counterparty: counterpartyData
            };
        }

        const response = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bodyData)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        // ---- Синхронизация мастеров (только при редактировании) ----
        if (currentEditingOrderId) {
            const selectedMasterIds = masterIdList;
            const mastersResp = await fetch(`/api2/employee/by-order/${currentEditingOrderId}`);
            if (mastersResp.ok) {
                const currentMasters = await mastersResp.json();
                const currentMasterIds = currentMasters.map(m => m.id);
                for (const mid of currentMasterIds) {
                    if (!selectedMasterIds.includes(mid)) {
                        await fetch(`/api2/employee/${mid}/order/${currentEditingOrderId}`, { method: 'DELETE' });
                    }
                }
                for (const mid of selectedMasterIds) {
                    if (!currentMasterIds.includes(mid)) {
                        await fetch(`/api2/employee/${mid}/order/${currentEditingOrderId}`, { method: 'POST' });
                    }
                }
            }
        }

  if (currentEditingOrderId && finalStatusId) {
    const statusSelect = document.getElementById('orderStatusSelect');
    if (statusSelect && parseInt(statusSelect.value) !== finalStatusId) {
        statusSelect.value = finalStatusId.toString();
        // Дополнительно обновить отображение списка (опции), если нужно
        const allowedNext = getAvailableNextStatuses(finalStatusId);
        for (let i = 0; i < statusSelect.options.length; i++) {
            const opt = statusSelect.options[i];
            if (opt.value === '') continue;
            const optId = parseInt(opt.value);
            if (optId === finalStatusId) {
                opt.selected = true;
                opt.disabled = false;
                opt.style.display = 'block';
            } else if (allowedNext.includes(optId)) {
                opt.disabled = false;
                opt.style.display = 'block';
            } else {
                opt.disabled = true;
                opt.style.display = 'none';
            }
        }
    }
}

        if (isExit) {
            document.getElementById('create-request').style.display = 'none';
            loadOrders();
            const viewModal = document.getElementById('orderViewModal');
            if (viewModal && viewModal.style.display === 'flex' && currentEditingOrderId) {
                await openOrderModal(currentEditingOrderId);
            }
        } else {
            alert('Сохранено');
            loadOrders();
            const viewModal = document.getElementById('orderViewModal');
            if (viewModal && viewModal.style.display === 'flex' && currentEditingOrderId) {
                await openOrderModal(currentEditingOrderId);
            }
            if (!currentEditingOrderId) clearRequestForm();
        }
        console.log('Saving order payload:', bodyData);
    } catch (err) {
        console.error('Ошибка сохранения заявки:', err);
        alert('Не удалось сохранить заявку');
    }
}







async function fetchStatuses() {
  const res = await fetch(`/api1/statuses`);
  const data = await res.json();
  return data.map(s => ({ id: s.id, name: s.name || s.statusName }));
}

async function fetchTypes() {
    const response = await fetch(`${BACKEND_URL}/types`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const types = await response.json();
    return types; // массив { id, name }
}

function validateOrderForm() {
    const modal = document.getElementById('create-request');
    if (!modal) return false;
    
    clearAllErrors(modal);
    let isValid = true;
    
    // 1. Клиент
    const clientInput = document.getElementById('client-name');
    const clientId = clientInput?.dataset.clientId; 
    if (!clientInput?.value.trim() || !clientId) {
        showError(clientInput, 'Выберите клиента');
        isValid = false;
    }
    
    // 2. Статус
    
    // 3. Модель (достаточно, чтобы поле model-name было не пустым)
    const modelNameInput = document.getElementById('model-name');
    if (!modelNameInput?.value.trim()) {
        showError(modelNameInput, 'Добавьте хотя бы одну модель');
        isValid = false;
    }
    
    // 4. Срочный заказ и дата
    const urgentCheck = document.getElementById('urgent-check');
    const urgentDateDiv = document.getElementById('urgent-date');
    if (urgentCheck?.checked) {
        const dateInput = urgentDateDiv?.querySelector('input[type="date"]');
        if (!dateInput?.value) {
           
        } else if (new Date(dateInput.value) < new Date().setHours(0,0,0,0)) {
            showError(dateInput, 'Дата не может быть в прошлом');
            isValid = false;
        }
    }
    
    // 5. Текстовые поля (max 600)
    ['orderDescription', 'reasonOrder', 'productCondition', 'note'].forEach(id => {
        const input = document.getElementById(id);
        if (input && input.value.length > 600) {
            showError(input, `${input.previousElementSibling?.innerText || 'Поле'} не должно превышать 600 символов`);
            isValid = false;
        }
    });
    
    return isValid;
}

// async function loadOrderTypes() {
//     const select = document.getElementById('orderTypeSelect');
//     if (!select) return;
//     try {
//         const types = await fetchTypes();
//         select.innerHTML = '<option value="">Выберите тип</option>';
//         types.forEach(type => {
//             const option = document.createElement('option');
//             option.value = type.id;
//             option.textContent = type.name;
//             select.appendChild(option);
//         });
//     } catch (err) {
//         console.error('Ошибка загрузки типов:', err);
//         select.innerHTML = '<option value="">Ошибка загрузки</option>';
//     }
// }

async function loadOrderStatuses() {
    const select = document.getElementById('orderStatusSelect');
    if (!select) return;
    try {
        const statuses = await fetchStatuses(); // используем уже готовую функцию
        select.innerHTML = '<option value="">Выберите статус</option>';
        statuses.forEach(status => {
            const option = document.createElement('option');
            option.value = status.id;
            option.textContent = status.name;
            select.appendChild(option);
        });
    } catch (err) {
        console.error('Ошибка загрузки статусов:', err);
        select.innerHTML = '<option value="">Ошибка загрузки</option>';
    }
}

function clearRequestForm() {
    const modal = document.getElementById('create-request');
    if (!modal) return;
    // Сброс заголовка
    modal.querySelector('.modal__title').textContent = 'Создание заявки';
    // Клиент
const clientInput = document.getElementById('client-name');
if (clientInput) {
    clientInput.value = '';
    delete clientInput.dataset.clientId;
}
    // Модели
    const mainModelInput = document.getElementById('model-name');
    if (mainModelInput) {
        mainModelInput.value = '';
        delete mainModelInput.dataset.modelId;
    }
    const modelsList = document.getElementById('modelsList');
    if (modelsList) modelsList.innerHTML = '';
    // Чекбоксы
    const urgentCheck = modal.querySelector('#urgent-check');
    if (urgentCheck) urgentCheck.checked = false;
    const urgentDateDiv = modal.querySelector('#urgent-date');
    if (urgentDateDiv) urgentDateDiv.style.display = 'none';
    const deviceCheck = modal.querySelector('.form-checkboxes input[type="checkbox"]:first-child');
    if (deviceCheck) deviceCheck.checked = false;
    // Текстовые поля
    const descTextarea = modal.querySelector('#orderDescription')?.closest('.filter')?.querySelector('textarea');
    if (descTextarea) descTextarea.value = '';
    const reasonTextarea = modal.querySelector('#reasonOrder')?.closest('.filter')?.querySelector('textarea');
    if (reasonTextarea) reasonTextarea.value = '';
    const conditionTextarea = modal.querySelector('#productCondition')?.closest('.filter')?.querySelector('textarea');
    if (conditionTextarea) conditionTextarea.value = '';
    const noteTextarea = modal.querySelector('#note')?.closest('.filter')?.querySelector('textarea');
    if (noteTextarea) noteTextarea.value = '';
    // Сброс выбора мастеров
    const mastersMenu = document.getElementById('masters-dropdown');
    if (mastersMenu) {
        mastersMenu.querySelectorAll('input[type="checkbox"]').forEach(cb => {
            cb.checked = false;
            const item = cb.closest('.dropdown__item');
            if (item) item.style.display = 'none';
        });
        const trigger = mastersMenu.closest('.dropdown')?.querySelector('.dropdown__trigger');
        if (trigger) trigger.textContent = 'Выберите мастеров';
    }
    // Таблицы работ и материалов очистить
    const worksTbody = modal.querySelector('#create-request-work-materials .work-material-card:first-child table tbody');
    if (worksTbody) worksTbody.innerHTML = '';
    
    // ===== ДОБАВЛЕНО: очистка таблицы материалов =====
    const materialsTbody = modal.querySelector('.js-materials-tbody');
    if (materialsTbody) materialsTbody.innerHTML = '';
    
    const summarySpan = modal.querySelector('.materials-summary');
    if (summarySpan) summarySpan.textContent = 'Итог к заказу: 0 ₽';

const statusSelect = document.getElementById('orderStatusSelect');
const statusContainer = statusSelect?.closest('.filter');
if (statusContainer) statusContainer.style.display = 'none';
if (statusSelect) statusSelect.disabled = true;
// Сброс типа заявки
const typeSelect = document.getElementById('orderTypeSelect');
if (typeSelect) {
    typeSelect.value = '';
}


}

document.addEventListener('DOMContentLoaded', async () => {
    // ... остальные инициализации ...
    await loadOrderStatuses();
    // await loadOrderTypes();

});


let selectedModel = null; // глобально для всей страницы
let currentInput = null;
document.addEventListener("DOMContentLoaded", () => {
  initPaymentModal();

const orderModal = document.getElementById('orderViewModal');
if (orderModal) {
    // ... существующие обработчики ...
    orderModal.addEventListener('click', (e) => {
        const editBtn = e.target.closest('.btn.btn--small');
        if (editBtn && editBtn.textContent.trim() === 'Редактировать заказ') {
            const orderId = currentOrderIdForTask; // переменная из openOrderModal
            if (orderId) {
                openEditRequestModal(orderId);
            }
        }
    });
}

// Загрузка мастеров для дропдауна в форме создания/редактирования
 loadMasters('masters-dropdown', { mode: 'dropdown' });

// Обработчики кнопок в модалке create-request
const requestModal = document.getElementById('create-request');
if (requestModal) {
    // Кнопки "Сохранить" и "Сохранить и выйти" – их несколько (на обеих вкладках)
    requestModal.addEventListener('click', (e) => {
        const btn = e.target.closest('.btn');
        if (!btn) return;
        if (btn.textContent.trim() === 'Сохранить') {
            e.preventDefault();
            saveRequest(false);
        } else if (btn.textContent.trim() === 'Сохранить и выйти') {
            e.preventDefault();
            saveRequest(true);
        } else if (btn.textContent.trim() === 'Отмена') {
            e.preventDefault();
            requestModal.style.display = 'none';
            if (!currentEditingOrderId) clearRequestForm();
        }
    });
}

// Открытие модалки для создания новой заявки
const openRequestBtn = document.getElementById('open-request');
if (openRequestBtn) {
  openRequestBtn.addEventListener('click', () => {
    const modal = document.getElementById('create-request');
    if (!modal) return;
    clearRequestForm();
    
    // Скрыть вкладку "Работа и материалы"
    const workTab = modal.querySelector('.modal-tabs__tab[data-tab="create-request-work-materials"]');
    const workPane = modal.querySelector('#create-request-work-materials');
    if (workTab) workTab.style.display = 'none';
    if (workPane) workPane.style.display = 'none';
    
    // 🔥 Скрыть блок выбора статуса
    const statusSelect = document.getElementById('orderStatusSelect');
    const statusContainer = statusSelect?.closest('.filter');
    if (statusContainer) statusContainer.style.display = 'none';
    // Также можно задизейблить select на всякий случай
    if (statusSelect) statusSelect.disabled = true;
    
    modal.classList.remove('edit-mode');
    modal.classList.add('active');
    const firstTab = modal.querySelector('.modal-tabs__tab');
    if (firstTab) firstTab.click();
});

 if (isManager()) {
        // Менеджер не должен видеть мастеров и работы/материалы
        const mastersSection = modal.querySelector('#create-request .form-section:has(.filter--dropdown)');
        if (mastersSection) mastersSection.style.display = 'none';
        const workTab = modal.querySelector('.modal-tabs__tab[data-tab="create-request-work-materials"]');
        const workPane = modal.querySelector('#create-request-work-materials');
        if (workTab) workTab.style.display = 'none';
        if (workPane) workPane.style.display = 'none';
    }
   
}


  // -------------------- Элементы модалки поиска --------------------
  const modal = document.getElementById("modelSearchModal");
  const openModalBtn = document.getElementById("open-model-search"); // старая кнопка (если нужна)
  const overlay = modal.querySelector(".modal__overlay");
  const closeBtn = modal.querySelector(".modal__close");
  const tableBody = document.getElementById("modelSearchTable");
  const searchInput = document.getElementById("modelSearchInput");

  // -------------------- Кнопки действий --------------------
  const addBtn = document.getElementById("add-model-btn");
  const editBtn = document.getElementById("edit-model-btn");
  const deleteBtn = document.getElementById("delete-model-btn");

  // -------------------- Модалка редактирования --------------------
  const editModal = document.getElementById("editModelModal");
  const editOverlay = editModal.querySelector(".modal__overlay");
  const editCloseBtn = editModal.querySelector(".modal__close");
  const editInput = document.getElementById("edit-model-input");
  const saveEditBtn = document.getElementById("save-model-btn");
const cancelEditBtn = document.querySelector(".close-edit-model");


const createTaskBtn = document.getElementById('createTaskFromOrderBtn');
if (createTaskBtn) {
  createTaskBtn.addEventListener('click', () => {
    // Получить текущий открытый заказ (можно хранить в переменной при открытии модалки)
    const modal = document.getElementById('orderViewModal');
    const orderNumberSpan = modal.querySelector('.modal__title')?.textContent.replace('Заказ №', '');
    const orderNumber = orderNumberSpan || '';
    // Получить номер и дату из карточки (лучше сохранить при открытии)
    const orderDateSpan = modal.querySelector('.js-date-order')?.textContent;
    const orderId = currentOrderIdForTask; // нужно сохранять при открытии модалки
    if (orderId) {
      openCreateTaskFromOrder(orderId, orderNumber, orderDateSpan);
    }
  });
}

  let models = [];

  editBtn.disabled = true;
  deleteBtn.disabled = true;

  // -------------------- Динамические строки --------------------
  const modelsList = document.getElementById("modelsList");
  const addModelBtn = document.getElementById("add-model");

  let currentInput = null;
  let page = 0;
  const size = 20;

  const mainButton = document.getElementById("open-main-model-search");
  const mainModelInput = document.getElementById("model-name"); // основной input

  // -------------------- Функции --------------------
  function clearSelection() {
    tableBody.querySelectorAll("tr").forEach(tr => tr.classList.remove("selected"));
    selectedModel = null;
    editBtn.disabled = true;
    deleteBtn.disabled = true;
  }

  function openModal() {
    modal.style.display = "flex";
    fetchModels();
  }

  function closeModal() {
    modal.style.display = "none";
    searchInput.value = "";
    tableBody.innerHTML = "";
    currentInput = null;
  }


  // -------------------- Загрузка моделей --------------------
  async function loadModels() {
    try {
      const response = await fetch(`${BACKEND_URL}/models`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page: 0, size: 100, sortedField: "name", sortDirection: "asc", modelName: "" })
      });
      if (!response.ok) throw new Error(`Ошибка HTTP ${response.status}`);
      const data = await response.json();
      models = data.dtoList || [];
renderModels(models, {
  tableBody: tableBody,
  currentInput: currentInput,
  editBtn: editBtn,
  deleteBtn: deleteBtn,
  closeModal: closeModal
});    } catch (err) {
      console.error("Не удалось загрузить модели:", err);
      tableBody.innerHTML = `<tr><td colspan="2">Ошибка загрузки: ${err.message}</td></tr>`;
    }
  }

  async function fetchModels(filter = "") {
    try {
      const response = await fetch(`${BACKEND_URL}/models`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page, size, sortedField: "name", sortDirection: "asc", modelName: filter })
      });
      if (!response.ok) throw new Error(`Ошибка HTTP ${response.status}`);
      const data = await response.json();
renderModels(data.dtoList || [], { tableBody, currentInput, editBtn, deleteBtn, closeModal });    } catch (err) {
      console.error("Не удалось загрузить модели:", err);
      tableBody.innerHTML = `<tr><td colspan="3">Ошибка загрузки данных: ${err.message}</td></tr>`;
    }
  }

  // function renderModels(models) {
  //   tableBody.innerHTML = "";
  //   if (!models.length) {
  //     tableBody.innerHTML = `<tr><td colspan="3">Ничего не найдено</td></tr>`;
  //     return;
  //   }

  //   models.forEach((model, idx) => {
  //     const tr = document.createElement("tr");
  //     tr.dataset.modelId = model.modelId;
  //     tr.innerHTML = `
  //       <td>${idx + 1}</td>
  //       <td style="min-width:250px">${model.nameModel}</td>
  //       <td></td>
  //     `;

  //     tr.addEventListener("click", () => {
  //       selectedModel = model;
  //       tableBody.querySelectorAll("tr").forEach(r => r.classList.remove("selected"));
  //       tr.classList.add("selected");
  //       editBtn.disabled = false;
  //       deleteBtn.disabled = false;
  //       console.log("Выбрана модель:", selectedModel);
  //     });

  //     tr.addEventListener("dblclick", () => {
  //       if (currentInput) currentInput.value = model.nameModel;
  //       closeModal();
  //     });

  //     tableBody.appendChild(tr);
  //   });
  // }

  // -------------------- Обработчики кнопок --------------------
  // Открытие модалки
  if (openModalBtn) openModalBtn.addEventListener("click", openModal);
  if (mainButton) mainButton.addEventListener("click", () => { currentInput = mainModelInput; openModal(); });
  if (overlay) overlay.addEventListener("click", closeModal);
  if (closeBtn) closeBtn.addEventListener("click", closeModal);

  // Добавление новой модели через модалку
  if (addBtn) addBtn.addEventListener("click", async () => {
    const name = prompt("Введите наименование новой модели:");
    if (!name) return;
    await fetch(`${BACKEND_URL}/model`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name })
    });
    loadModels();
  });

  // Редактирование модели
  if (editBtn) editBtn.addEventListener("click", () => {
    if (!selectedModel) return console.warn("Нет выбранной модели");
    editInput.value = selectedModel.nameModel;
    editModal.style.display = "flex";
  });

  // Сохранение редактирования
  saveEditBtn.addEventListener("click", async () => {
    if (!selectedModel) return;
    const newName = editInput.value.trim();
    if (!newName) return;
    if (selectedModel.modelId) {
        // 1. Отправляем запрос на обновление
        await fetch(`${BACKEND_URL}/models/${selectedModel.modelId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nameModel: newName })
        });

        // 2. Обновляем основное поле модели в форме заказа, если оно содержит эту модель
        const mainModelInput = document.getElementById('model-name');
        if (mainModelInput && mainModelInput.dataset.modelId == selectedModel.modelId) {
            mainModelInput.value = newName;
        }

        // 3. Обновляем дополнительные строки моделей в форме заказа
        document.querySelectorAll('#modelsList .model-row .filter__input').forEach(input => {
            if (input.dataset.modelId == selectedModel.modelId) {
                input.value = newName;
            }
        });

        // 4. Если есть ссылка на input в объекте selectedModel (из модалки поиска), обновляем и его
        if (selectedModel.inputRef) {
            selectedModel.inputRef.value = newName;
        }

        // 5. Обновляем список моделей в таблице (чтобы изменения отобразились в модалке поиска)
        loadModels();

        // 6. Если открыта модалка заказа (редактирование) – можно перезагрузить модели, но выше уже обновили поля
        editModal.style.display = "none";
    } else if (selectedModel.inputRef) {
        // для локально созданной модели (если не сохранена на сервере)
        selectedModel.inputRef.value = newName;
        editModal.style.display = "none";
    }
});

cancelEditBtn.addEventListener("click", () => {
  editModal.style.display = "none";
});  editOverlay.addEventListener("click", () => editModal.style.display = "none");
  editCloseBtn.addEventListener("click", () => editModal.style.display = "none");

  // Удаление модели
  deleteBtn.addEventListener("click", async () => {
    if (!selectedModel) return;
    if (!confirm(`Удалить модель "${selectedModel.nameModel}"?`)) return;
    await fetch(`${BACKEND_URL}/model/${selectedModel.modelId}`, { method: "DELETE" });
    clearSelection();
    loadModels();
  });

 

  // -------------------- Поиск --------------------
  let debounceTimer;
  if (searchInput) searchInput.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => fetchModels(searchInput.value), 300);
  });

});



document.addEventListener("DOMContentLoaded", () => {
  const modelsList = document.getElementById("modelsList");
  const addModelBtn = document.getElementById("add-model");

  const modal = document.getElementById("modelSearchModal");
  const overlay = modal.querySelector(".modal__overlay");
  const closeBtn = modal.querySelector(".modal__close");
  const tableBody = document.getElementById("modelSearchTable");
  const searchInput = document.getElementById("modelSearchInput");
const editBtn = document.getElementById("edit-model-btn");
const deleteBtn = document.getElementById("delete-model-btn");
  // -------------------- Модалка поиска --------------------
  function openModal(input) {
    currentInput = input; // запоминаем, куда вставлять
    modal.style.display = "flex";
    fetchModels();
  }

  function closeModal() {
    modal.style.display = "none";
    searchInput.value = "";
    tableBody.innerHTML = "";
    currentInput = null;
  }

  async function fetchModels(filter = "") {
    try {
      const response = await fetch(`${BACKEND_URL}/models`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ page: 0, size: 100, sortedField: "name", sortDirection: "asc", modelName: filter })
      });
      if (!response.ok) throw new Error(`Ошибка HTTP ${response.status}`);
      const data = await response.json();
renderModels(data.dtoList || [], { tableBody, currentInput, editBtn, deleteBtn, closeModal });    } catch (err) {
      console.error("Не удалось загрузить модели:", err);
      tableBody.innerHTML = `<tr><td colspan="3">Ошибка загрузки: ${err.message}</td></tr>`;
    }
  }



  // -------------------- Обработчики модалки --------------------
  overlay.addEventListener("click", closeModal);
  closeBtn.addEventListener("click", closeModal);

  let debounceTimer;
  searchInput.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => fetchModels(searchInput.value), 300);
  });

  // -------------------- Динамическое добавление строк --------------------
  function updateIndexes() {
    const rows = modelsList.querySelectorAll(".model-row");
    rows.forEach((row, i) => {
      const idxDiv = row.querySelector(".model-index");
      if (idxDiv) idxDiv.textContent = i + 1;
    });
  }

  addModelBtn.addEventListener("click", () => {
    const newRow = document.createElement("div");
    newRow.className = "model-row";
    newRow.style.cssText = "display:flex; align-items:flex-end; gap:8px; margin-top:8px;";
    newRow.innerHTML = `
      <div class="model-index"></div>
      <div class="filter" style="flex:1">
        <input class="filter__input" type="text" placeholder="Введите модель">
      </div>
      <button class="btn open-model-search">🔍</button>
          <button class="btn edit-model">✎</button>

      <button class="btn remove-model">✕</button>
    `;
    modelsList.appendChild(newRow);
    updateIndexes();
  });

  // Делегирование событий для всех строк
  modelsList.addEventListener("click", (e) => {
    const row = e.target.closest(".model-row");
    if (!row) return;
    const input = row.querySelector(".filter__input");

    if (e.target.classList.contains("remove-model")) {
      row.remove();
      updateIndexes();
    }

    if (e.target.classList.contains("open-model-search")) {
      openModal(input); // открываем модалку для конкретного input
    }
  });
});


//Выгрузка с окна список клиентов на форму
document.addEventListener("DOMContentLoaded", () => {
  const openSearchBtn = document.getElementById("open-client-search");
  const modal = document.getElementById("clientSearchModal");
  const closeModalBtn = modal.querySelector(".modal__close");
  const overlay = modal.querySelector(".modal__overlay");
  const searchInput = document.getElementById("clientSearchInput");
  const tableBody = document.getElementById("clientSearchTable");
  const addClientBtn = document.getElementById("add-client-btn");

  // Параметры пагинации (локальные для модалки)
  let currentPage = 0;
  const pageSize = 10;
  let totalPages = 0;

  // Контейнер для пагинации
  const paginationContainer = modal.querySelector(".pagination-container");
  
  // Функция загрузки клиентов
  async function fetchClients(resetPage = true) {
    if (resetPage) currentPage = 0;
    
    const filter = searchInput.value.trim();
    const requestBody = {
      page: currentPage,
      size: pageSize,
      sortedField: "name",
      sortDirection: "asc",
      name: filter || null,
      contactNumber: null,
      email: null,
      nameTypeCounteragent: null,
      nameTypeCounterparty: null
    };

    try {
      const response = await fetch(`/api2/counterparties`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody)
      });
      if (!response.ok) throw new Error(`Ошибка HTTP ${response.status}`);
      const data = await response.json();
      
      // Адаптируем под структуру ответа (проверьте реальные поля)
      const clients = data.counterpartyListResponseDtoList || [];
      totalPages = data.countPage || 0;
      // Если сервер возвращает pageNumber, синхронизируем
      if (data.pageNumber !== undefined) currentPage = data.pageNumber;
      
      renderClients(clients);
      renderPagination();
    } catch (err) {
      console.error(err);
      tableBody.innerHTML = `<td><td colspan="4">Ошибка: ${err.message}</td></td>`;
    }
  }

  // Отрисовка таблицы
  function renderClients(clients) {
    tableBody.innerHTML = "";
    if (!clients.length) {
      tableBody.innerHTML = `<tr><td colspan="4">Ничего не найдено</td></tr>`;
      return;
    }
    clients.forEach(client => {
      const tr = document.createElement("tr");
      const addr = client.addressResponseDto;
      let addressText = '';
      if (addr) {
        const city = addr.nameCity || '';
        const street = addr.street ? `ул. ${addr.street}` : '';
        const home = addr.home ? `д. ${addr.home}` : '';
        addressText = [city, street, home].filter(Boolean).join(', ');
      }
      tr.innerHTML = `
        <td>${escapeHtml(client.name || '')}</td>
        <td>${escapeHtml(client.contactNumber || '')}</td>
        <td>${escapeHtml(addressText)}</td>
        <td>${escapeHtml(client.email || '')}</td>
      `;
      tr.addEventListener("click", () => {
        const clientNameInput = document.getElementById("client-name");
        if (clientNameInput) {
          clientNameInput.value = client.name;
          clientNameInput.dataset.clientId = client.id;
          clearError?.(clientNameInput);
        }
        closeModal();
      });
      tableBody.appendChild(tr);
    });
  }

  // Отрисовка пагинации (стрелки + номера)
  function renderPagination() {
    if (!paginationContainer) return;
    paginationContainer.innerHTML = '';
    if (totalPages <= 1) return;

    // Стрелка "Назад"
    const prevBtn = document.createElement('button');
    prevBtn.textContent = '‹';
    prevBtn.classList.add('pagination__btn', 'pagination__nav');
    if (currentPage === 0) prevBtn.disabled = true;
    prevBtn.addEventListener('click', () => {
      if (currentPage > 0) {
        currentPage--;
        fetchClients(false);
      }
    });
    paginationContainer.appendChild(prevBtn);

    // Диапазон видимых страниц (максимум 5)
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
        fetchClients(false);
      });
      paginationContainer.appendChild(btn);
    }

    // Стрелка "Вперед"
    const nextBtn = document.createElement('button');
    nextBtn.textContent = '›';
    nextBtn.classList.add('pagination__btn', 'pagination__nav');
    if (currentPage === totalPages - 1) nextBtn.disabled = true;
    nextBtn.addEventListener('click', () => {
      if (currentPage < totalPages - 1) {
        currentPage++;
        fetchClients(false);
      }
    });
    paginationContainer.appendChild(nextBtn);
  }

  // Открытие модалки
  function openModal() {
    modal.style.display = "flex";
    currentPage = 0;
    fetchClients(true);
  }

  function closeModal() {
    modal.style.display = "none";
    searchInput.value = "";
    tableBody.innerHTML = "";
    if (paginationContainer) paginationContainer.innerHTML = "";
  }

  // Обработчики событий
  openSearchBtn.addEventListener("click", openModal);
  closeModalBtn.addEventListener("click", closeModal);
  overlay.addEventListener("click", closeModal);

  // Поиск с debounce и сбросом страницы
  let debounceTimer;
  searchInput.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      currentPage = 0;
      fetchClients(true);
    }, 300);
  });

  // Добавление нового клиента
  if (addClientBtn) {
    addClientBtn.addEventListener("click", () => {
      alert("Открываем форму для добавления нового клиента");
      // Здесь можно открыть модалку создания контрагента
    });
  }
});


// Глобальная функция инициализации dropdown города
function initCityDropdown(dropdownId) {
    const dropdown = document.getElementById(dropdownId);
    if (!dropdown) {
        console.warn(`Dropdown ${dropdownId} не найден`);
        return;
    }
    const trigger = dropdown.querySelector('.dropdown__trigger');
    const searchInput = dropdown.querySelector('.dropdown__search');
    const listContainer = dropdown.querySelector('.dropdown__list');
    if (!trigger || !searchInput || !listContainer) {
        console.warn(`Не найдены внутренние элементы для ${dropdownId}`);
        return;
    }

    let cities = [];

    async function fetchCities(filter = "") {
        const requestBody = {
            page: 0,
            size: 100,
            sortedField: "name",
            sortDirection: "asc",
            name: filter
        };
        try {
            const response = await fetch(`/api2/cities`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(requestBody)
            });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const data = await response.json();
            cities = data.cityResponseDtoList || [];
            renderCities(cities);
        } catch (err) {
            console.error("Не удалось загрузить города:", err);
            listContainer.innerHTML = `<div class="dropdown__item">Ошибка загрузки</div>`;
        }
    }

    function renderCities(list) {
        listContainer.innerHTML = "";
        if (!list.length) {
            listContainer.innerHTML = `<div class="dropdown__item">Ничего не найдено</div>`;
            return;
        }
        list.forEach(city => {
            const div = document.createElement("div");
            div.className = "dropdown__item";
            div.textContent = city.name;
            div.addEventListener("click", () => {
                trigger.textContent = city.name;
                dropdown.classList.remove("active");
                dropdown.dataset.selectedCity = city.name;
                dropdown.dataset.selectedCityId = city.id;
                clearError(trigger);
            });
            listContainer.appendChild(div);
        });
    }

    trigger.addEventListener("click", (e) => {
        e.stopPropagation();
        dropdown.classList.toggle("active");
        if (dropdown.classList.contains("active") && !cities.length) {
            fetchCities();
        }
    });

    let debounceTimer;
    searchInput.addEventListener("input", () => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            fetchCities(searchInput.value.trim());
        }, 300);
    });

    document.addEventListener("click", (e) => {
        if (!dropdown.contains(e.target)) {
            dropdown.classList.remove("active");
        }
    });
}

// Инициализация после загрузки DOM
document.addEventListener("DOMContentLoaded", () => {
    initCityDropdown('cityDropdown1');
    initCityDropdown('cityDropdown2');
    initCityDropdown('legalCityDropdown');
    bindClientFormClearEvents();
});


function bindClientFormClearEvents() {
  const modal = document.getElementById('create-client');
  if (!modal) return;

  // Текстовые поля и поля ввода
  const inputs = modal.querySelectorAll('input, textarea, select');
  inputs.forEach(input => {
    input.addEventListener('input', () => clearError(input));
    input.addEventListener('change', () => clearError(input));
  });

  // Специальная обработка для radio (правовой статус)
  const radioButtons = modal.querySelectorAll('input[name="legal-status"]');
  radioButtons.forEach(radio => {
    radio.addEventListener('change', () => {
      // Очистить ошибку у всех radio (если она была показана)
      radioButtons.forEach(r => clearError(r));
    });
  });

  // Очистка ошибки для dropdown'ов городов при выборе (уже добавлено в initCityDropdown)
  // Дополнительно: очистка ошибки для комбобокса "Тип контрагента"
  const typeCombobox = modal.querySelector('#client_type');
  const typeList = modal.querySelector('#client_type + .combobox__list');
  if (typeList) {
    typeList.addEventListener('click', (e) => {
      const item = e.target.closest('.combobox__item');
      if (item && typeCombobox) clearError(typeCombobox);
    });
  }
}



//Загрузка городов и рабоат с ними
// Загрузка городов для конкретного дропдауна
async function loadCitiesForDropdown(dropdown) {
  const listContainer = dropdown.querySelector('.dropdown__list');
  if (!listContainer) return;
  const searchInput = dropdown.querySelector('.dropdown__search');
  const filter = searchInput ? searchInput.value.trim() : '';

  listContainer.innerHTML = '<div class="dropdown__item">Загрузка...</div>';
  const requestBody = {
    page: 0,
    size: 10,
    sortedField: "name",
    sortDirection: "asc",
    name: filter
  };
  try {
    const response = await fetch(`/api2/cities`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody)
    });
    if (!response.ok) throw new Error(`Ошибка HTTP ${response.status}`);
    const data = await response.json();
    const cities = data.cityResponseDtoList || [];
    renderCityList(listContainer, cities, dropdown);
  } catch (err) {
    console.error("Не удалось загрузить города:", err);
    listContainer.innerHTML = `<div class="dropdown__item">Ошибка загрузки</div>`;
  }
}

function renderCityList(container, cities, dropdown) {
  container.innerHTML = '';
  if (!cities.length) {
    container.innerHTML = `<div class="dropdown__item">Ничего не найдено</div>`;
    return;
  }
  const trigger = dropdown.querySelector('.dropdown__trigger');
  cities.forEach(city => {
    const div = document.createElement('div');
    div.className = 'dropdown__item';
    div.textContent = city.name;
    div.addEventListener('click', (e) => {
      e.stopPropagation();
      if (trigger) trigger.textContent = city.name;
      dropdown.classList.remove('active');
      // Если нужно сохранить ID города, положите его в dataset или скрытое поле
      dropdown.dataset.selectedCityId = city.id;
    });
    container.appendChild(div);
  });
}

// Глобальное делегирование для открытия/закрытия и поиска
document.addEventListener('DOMContentLoaded', () => {
        bindMastersChangeEvent();

  // Открытие/закрытие по клику
  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('.dropdown__trigger');
    if (trigger) {
      const dropdown = trigger.closest('.dropdown.single-select');
      if (dropdown) {
        e.preventDefault();
        // Закрыть другие
        document.querySelectorAll('.dropdown.single-select.active').forEach(d => d !== dropdown && d.classList.remove('active'));
        const wasActive = dropdown.classList.contains('active');
        dropdown.classList.toggle('active');
        if (!wasActive && dropdown.classList.contains('active')) {
          if (!dropdown.dataset.citiesLoaded) {
            loadCitiesForDropdown(dropdown);
            dropdown.dataset.citiesLoaded = 'true';
          }
        }
      }
      return;
    }
    // Закрыть все при клике вне
    if (!e.target.closest('.dropdown.single-select')) {
      document.querySelectorAll('.dropdown.single-select.active').forEach(d => d.classList.remove('active'));
    }
  });

  // Поиск
  document.addEventListener('input', (e) => {
    const searchInput = e.target.closest('.dropdown__search');
    if (!searchInput) return;
    const dropdown = searchInput.closest('.dropdown.single-select');
    if (!dropdown || !dropdown.classList.contains('active')) return;
    clearTimeout(dropdown._debounce);
    dropdown._debounce = setTimeout(() => {
      loadCitiesForDropdown(dropdown);
    }, 300);
  });
});

async function loadClientTypes() {
    try {
        const response = await fetch(`/api2/types`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const types = await response.json();
        const list = document.querySelector('#client_type + .combobox__list');
        if (list) {
            list.innerHTML = types.map(t => `<div class="combobox__item" data-id="${t.id}">${t.name}</div>`).join('');
            // Не вызываем initComboboxes повторно – один раз при загрузке страницы достаточно
        }
    } catch (err) {
        console.error('Ошибка загрузки типов контрагентов:', err);
    }
}


async function openEditClientModal(clientId) {
    currentEditingClientId = clientId;
    const modal = document.getElementById('create-client');
    if (!modal) return;
 clearAllErrors(modal); 
    try {
        const response = await fetch(`/api2/counterparty/${clientId}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const client = await response.json();
        resetClientForm();
        currentAddressId = client.addressResponseDto?.id || null;

initClientOrderFilter();      // настраиваем фильтр (если уже есть чекбоксы)
await loadStatusesForClientFilter(); // загружаем статусы динамически
await loadClientOrders(currentEditingClientId); 

        const title = modal.querySelector('.modal__title');
        if (title) title.textContent = 'Редактирование контрагента';

        const setValue = (id, value) => {
            const el = document.getElementById(id);
            if (el) el.value = value ?? '';
            else console.warn(`Элемент с id "${id}" не найден`);
        };

        // ----- Общие поля -----
        setValue('common_inn', client.requisiteResponseDto?.inn);
        setValue('client_name', client.name);
        setValue('client_phone', client.contactNumber);
        setValue('client_email', client.email);
        setValue('client_web', client.webLink);
        setValue('client_comment', client.comment);
        if (client.addressResponseDto) {
            const cityTrigger = document.querySelector('#cityDropdown1 .dropdown__trigger');
            if (cityTrigger) cityTrigger.textContent = client.addressResponseDto.nameCity || 'Выберите город';
            setValue('client_street', client.addressResponseDto.street);
            setValue('client_home', client.addressResponseDto.home);
        }
        const typeCombobox = document.getElementById('client_type');
        if (typeCombobox && client.typeCounteragentResponseDto) {
            typeCombobox.value = client.typeCounteragentResponseDto.name || '';
            typeCombobox.dataset.id = client.typeCounteragentResponseDto.id;
        }
        setValue('client_work_discount', client.workDiscount);
        setValue('client_good_discount', client.goodDiscount);

        // ----- Банковские реквизиты -----
        if (client.requisiteResponseDto) {
            setValue('bank_bic', client.requisiteResponseDto.bic);
            setValue('bank_name', client.requisiteResponseDto.nameBank);
            setValue('bank_settlement_account', client.requisiteResponseDto.paymentAccount);
            setValue('bank_correspondent_account', client.requisiteResponseDto.correspondentAccount);
        }

        // ----- Определяем тип по полю nameTypeCounterparty (для начальной видимости) -----
        const isLegal = client.nameTypeCounterparty === 'Юридическое лицо';
        const legalRadio = document.querySelector('input[name="legal-status"][value="legal"]');
        const physicalRadio = document.querySelector('input[name="legal-status"][value="physical"]');
        const physicalSection = document.querySelector('.legal-physical');
        const legalSection = document.querySelector('.legal-legal');

        // Переключаем радиокнопки и видимость секций (без очистки полей)
        if (isLegal) {
            if (legalRadio) legalRadio.checked = true;
            if (physicalRadio) physicalRadio.checked = false;
            if (physicalSection) physicalSection.style.display = 'none';
            if (legalSection) legalSection.style.display = 'block';
        } else {
            if (legalRadio) legalRadio.checked = false;
            if (physicalRadio) physicalRadio.checked = true;
            if (physicalSection) physicalSection.style.display = 'block';
            if (legalSection) legalSection.style.display = 'none';
        }

        // ----- Заполняем данные физического лица (всегда, если есть) -----
        if (client.requisiteResponseDto?.passportResponseDto) {
            const passport = client.requisiteResponseDto.passportResponseDto;
            setValue('passport_series', passport.series);
            setValue('passport_number', passport.number);
            if (passport.dateIssue) setValue('passport_issue_date', passport.dateIssue);
            setValue('passport_unit_code', passport.unitCode);
            setValue('passport_issued_whom', passport.issuedWhom);
            if (passport.dateBirth) setValue('passport_birth_date', passport.dateBirth);
            setValue('passport_birth_place', passport.birthPlace);
            if (passport.passportAddressResponseDtos?.length > 0) {
                const addrDto = passport.passportAddressResponseDtos[0].addressResponseDto;
                if (addrDto) {
                    currentPassportAddressId = addrDto.id || null;
                    const cityTrigger2 = document.querySelector('#cityDropdown2 .dropdown__trigger');
                    if (cityTrigger2) cityTrigger2.textContent = addrDto.nameCity || 'Выберите город';
                    setValue('phys_street', addrDto.street);
                    setValue('phys_home', addrDto.home);
                }
            }
        }

        // ----- Заполняем данные юридического лица (всегда, если есть) -----
        if (client.requisiteResponseDto?.counterpartyRequisiteResponseDto) {
            const legal = client.requisiteResponseDto.counterpartyRequisiteResponseDto;
            setValue('legal_name', legal.legalName);
            setValue('legal_director_surname', legal.surname);
            setValue('legal_director_name', legal.name);
            setValue('legal_director_patronymic', legal.patronymic);
            setValue('legal_acting_basis', legal.actingBasis);
            setValue('legal_ogrn', legal.ogrn);
            setValue('legal_kpp', legal.kpp);
            setValue('legal_okpo', legal.okpo);
            if (legal.addressResponseDto) {
                currentLegalAddressId = legal.addressResponseDto.id || null;
                const legalCityDropdown = document.getElementById('legalCityDropdown');
                if (legalCityDropdown && legal.addressResponseDto.nameCity) {
                    const cityTrigger = legalCityDropdown.querySelector('.dropdown__trigger');
                    if (cityTrigger) cityTrigger.textContent = legal.addressResponseDto.nameCity;
                    legalCityDropdown.dataset.selectedCity = legal.addressResponseDto.nameCity;
                    legalCityDropdown.dataset.selectedCityId = legal.addressResponseDto.id;
                }
                setValue('legal_street', legal.addressResponseDto.street);
                setValue('legal_home', legal.addressResponseDto.home);
            }
        }

        modal.classList.add('active');
        if (clientId != null) {
    await loadContracts(clientId);
}
        const firstTab = modal.querySelector('.modal-tabs__tab');
        if (firstTab) firstTab.click();
    } catch (err) {
        console.error('Ошибка загрузки клиента для редактирования:', err);
        alert('Не удалось загрузить данные клиента');
    }
}



async function saveClient() {
    if (!validateClientForm()) return;
    const modal = document.getElementById('create-client');
    if (!modal) return;

    const isLegal = document.querySelector('input[name="legal-status"]:checked')?.value === 'legal';

    const name = document.getElementById('client_name').value;
    const contactNumber = document.getElementById('client_phone').value;
    const email = document.getElementById('client_email').value;
    const webLink = document.getElementById('client_web').value;
    const workDiscount = parseFloat(document.getElementById('client_work_discount').value) || 0;
    const goodDiscount = parseFloat(document.getElementById('client_good_discount').value) || 0;
    const typeCounteragentId = document.getElementById('client_type')?.dataset.id ? Number(document.getElementById('client_type').dataset.id) : null;

    const cityName1 = document.querySelector('#cityDropdown1 .dropdown__trigger')?.textContent || '';
    const street = document.getElementById('client_street').value;
    const home = document.getElementById('client_home').value;
    const addressUpdateDto = { street, home, nameCity: cityName1, addressType: 'REGISTRATION', id: currentAddressId || null };

    const bic = document.getElementById('bank_bic').value || null;
    const nameBank = document.getElementById('bank_name').value || null;
    const paymentAccount = document.getElementById('bank_settlement_account').value || null;
    const correspondentAccount = document.getElementById('bank_correspondent_account').value || null;
    const inn = document.getElementById('common_inn').value || null;
    const requisiteUpdateDto = { nameBank, nameCity: cityName1, inn, bic, paymentAccount, correspondentAccount };

    let passportUpdateDto = null;
    if (!isLegal) {
        const series = document.getElementById('passport_series').value || null;
        const number = document.getElementById('passport_number').value || null;
        const dateIssue = document.getElementById('passport_issue_date').value || null;
        const unitCode = document.getElementById('passport_unit_code').value || null;
        const issuedWhom = document.getElementById('passport_issued_whom').value || null;
        const dateBirth = document.getElementById('passport_birth_date').value || null;
        const cityName2 = document.querySelector('#cityDropdown2 .dropdown__trigger')?.textContent || '';
        const street2 = document.getElementById('phys_street').value;
        const home2 = document.getElementById('phys_home').value;
        const addressDto = { street: street2, home: home2, nameCity: cityName2, addressType: 'REGISTRATION', id: currentPassportAddressId || null };
        passportUpdateDto = { series, number, dateIssue, unitCode, issuedWhom, dateBirth, addressUpdateDto: [addressDto] };
    }

    let counterpartyRequisiteUpdateDto = null;
    if (isLegal) {
const legalCityDropdown = document.getElementById('legalCityDropdown');
const legalCity = legalCityDropdown?.dataset.selectedCity || '';        const legalStreet = document.getElementById('legal_street')?.value || '';
        const legalHome = document.getElementById('legal_home')?.value || '';
        const legalAddressDto = { street: legalStreet, home: legalHome, nameCity: legalCity, addressType: 'REGISTRATION', id: currentLegalAddressId || null };
        counterpartyRequisiteUpdateDto = {
            legalName: document.getElementById('legal_name').value,
            surname: document.getElementById('legal_director_surname').value,
            name: document.getElementById('legal_director_name').value,
            patronymic: document.getElementById('legal_director_patronymic').value,
            actingBasis: document.getElementById('legal_acting_basis').value,
            ogrn: document.getElementById('legal_ogrn').value || null,
            kpp: document.getElementById('legal_kpp').value || null,
            okpo: document.getElementById('legal_okpo').value || null,
            addressUpdateDto: legalAddressDto
        };
    }

    const typeCounterparty = isLegal ? 'LEGAL' : 'INDIVIDUALS';
    const data = {
        name, contactNumber, email, webLink,
        workDiscount, goodDiscount,
        typeCounterparty: typeCounterparty,
        typeCounteragentId,
        addressUpdateDto,
        requisiteUpdateDto,
        passportUpdateDto,
        counterpartyRequisiteUpdateDto
    };

    console.log('Отправляемые данные:', data);

    try {
        let url, method;
        if (currentEditingClientId) {
            url = `/api2/counterparty/${currentEditingClientId}`;
            method = 'PUT';
        } else {
            url = `/api2/counterparty`;
            method = 'POST';
        }
        const response = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
            
        });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        let savedClientId = currentEditingClientId;
if (method === 'POST') {
    const responseText = await response.text();
    const newId = parseInt(responseText, 10);
    if (!isNaN(newId)) {
        savedClientId = newId;
        currentEditingClientId = newId;
        window.selectedClientId = newId;
    }
}
        alert('Клиент сохранён');
        // Обновляем поле клиента в модалке заказа (если открыта)
        const clientNameInput = document.getElementById('client-name');
        if (clientNameInput) {
            clientNameInput.value = name;
            if (savedClientId) clientNameInput.dataset.clientId = savedClientId;
        }

        // Закрываем модалку клиента
        document.getElementById('create-client').classList.remove('active');

        // Обновляем таблицу заказов (список)
        if (typeof loadOrders === 'function') {
            loadOrders();
        }

        // Если открыта модалка просмотра заказа, обновляем её (чтобы клиент отобразился новый)
        const orderViewModal = document.getElementById('orderViewModal');
        if (orderViewModal && orderViewModal.style.display === 'flex' && currentEditingOrderId) {
            await openOrderModal(currentEditingOrderId);
        }

        // Если открыта модалка создания/редактирования заявки и выбран этот клиент, обновляем
        const requestModal = document.getElementById('create-request');
        if (requestModal && requestModal.style.display === 'block') {
            const requestClientInput = document.getElementById('client-name');
            if (requestClientInput && requestClientInput.dataset.clientId == savedClientId) {
                requestClientInput.value = name;
            }
        }

        // Если есть функция обновления таблицы клиентов (например, в поиске) – обновляем
        if (typeof fetchClients === 'function') {
            fetchClients();
        }

        // Сброс формы при создании нового клиента
        if (!currentEditingClientId && method === 'POST') {
            resetClientForm();
        } else if (currentEditingClientId) {
            // Если редактировали, возможно, нужно обновить и другие места (например, список клиентов в поиске)
            if (typeof loadClients === 'function') loadClients();
        }

    } catch (err) {
        console.error('Ошибка сохранения клиента:', err);
        alert('Не удалось сохранить клиента');
    }
}



function resetClientForm() {
    // Сброс всех полей с id
    const fields = [
        'common_inn', 'client_name', 'client_phone', 'client_email',
        'client_web', 'client_comment', 'client_street', 'client_home',
        'client_work_discount', 'client_good_discount', 'client_type',
        'bank_bic', 'bank_name', 'bank_settlement_account', 'bank_correspondent_account',
        'passport_series', 'passport_number', 'passport_issue_date',
        'passport_unit_code', 'passport_issued_whom', 'passport_birth_date',
        'passport_birth_place', 'phys_street', 'phys_home',
        'legal_name', 'legal_director_surname', 'legal_director_name',
        'legal_director_patronymic', 'legal_acting_basis', 'legal_ogrn', 'legal_kpp', 'legal_okpo',
        'legal_street', 'legal_home'   // добавим явно, хотя они уже были
    ];
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });

    // Сброс городов (выпадашки)
// Сброс городов (выпадашки)
const cityTrigger1 = document.querySelector('#cityDropdown1 .dropdown__trigger');
if (cityTrigger1) cityTrigger1.textContent = 'Выберите город';
const cityTrigger2 = document.querySelector('#cityDropdown2 .dropdown__trigger');
if (cityTrigger2) cityTrigger2.textContent = 'Выберите город';

const legalCityDropdown = document.getElementById('legalCityDropdown');
if (legalCityDropdown) {
    const cityTriggerLegal = legalCityDropdown.querySelector('.dropdown__trigger');
    if (cityTriggerLegal) cityTriggerLegal.textContent = 'Выберите город';
    delete legalCityDropdown.dataset.selectedCity;
    delete legalCityDropdown.dataset.selectedCityId;
    delete legalCityDropdown.dataset.citiesLoaded;   // добавить
    const legalList = legalCityDropdown.querySelector('.dropdown__list');
    if (legalList) legalList.innerHTML = '';         // добавить
    const legalSearch = legalCityDropdown.querySelector('.dropdown__search');
    if (legalSearch) legalSearch.value = '';         // добавить
}

// То же для cityDropdown1 и cityDropdown2
['#cityDropdown1', '#cityDropdown2'].forEach(sel => {
    const dd = document.querySelector(sel);
    if (dd) {
        delete dd.dataset.selectedCityId;
        delete dd.dataset.citiesLoaded;
        const list = dd.querySelector('.dropdown__list');
        if (list) list.innerHTML = '';
        const search = dd.querySelector('.dropdown__search');
        if (search) search.value = '';
    }
});
document.querySelectorAll('.dropdown.single-select.active').forEach(dd => dd.classList.remove('active'));
    // Сброс типа контрагента (комбобокс)
    const typeCombobox = document.getElementById('client_type');
    if (typeCombobox) {
        typeCombobox.value = '';
        delete typeCombobox.dataset.id;
    }

    // Сброс правового статуса на "Физическое лицо"
    const physicalRadio = document.querySelector('input[name="legal-status"][value="physical"]');
    if (physicalRadio) physicalRadio.checked = true;
    const legalRadio = document.querySelector('input[name="legal-status"][value="legal"]');
    if (legalRadio) legalRadio.checked = false;

    // Показать секцию физлица, скрыть юрлица
    const physicalSection = document.querySelector('.legal-physical');
    const legalSection = document.querySelector('.legal-legal');
    if (physicalSection) physicalSection.style.display = 'block';
    if (legalSection) legalSection.style.display = 'none';

    // Сброс глобальных переменных
    currentAddressId = null;
    currentPassportAddressId = null;
    currentLegalAddressId = null;
}





// Загрузка списка договоров для контрагента
async function loadContracts(counterpartyId) {
      const tableBody = document.querySelector('#create-client #tab-contracts .table tbody');
    if (!tableBody) {
        console.warn('Таблица договоров не найдена в модалке контрагента');
        return;
    }

    try {
        const response = await fetch(`/api2/counterparty/contract/${counterpartyId}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const contracts = await response.json();

        tableBody.innerHTML = '';
        if (contracts.length === 0) {
            tableBody.innerHTML = `<tr><td colspan="6">Нет договоров</td></tr>`;
            return;
        }

        contracts.forEach(contract => {
            const row = tableBody.insertRow();
            row.dataset.contractId = contract.id;
            row.innerHTML = `
                <td>${escapeHtml(contract.name || '')}</td>
                <td>${contract.stateAgreementResponseDto?.name || ''}</td>
                <td>${formatDate(contract.startDate)}</td>
                <td>${escapeHtml(contract.comment || '')}</td>
                <td>${contract.number || ''} ${contract.startDate ? 'от ' + formatDate(contract.startDate) : ''}</td>
                <td>${formatDate(contract.endDate)}</td>
            `;
            // Двойной клик для редактирования
            row.addEventListener('dblclick', () => openContractModal(contract.id));
        });
    } catch (err) {
        console.error('Ошибка загрузки договоров:', err);
        tableBody.innerHTML = `<tr><td colspan="6">Ошибка загрузки</td></tr>`;
    }
}

// Форматирование даты (YYYY-MM-DD -> DD.MM.YYYY)
function formatDate(dateStr) {
    if (!dateStr) return '-';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    return `${parts[2]}.${parts[1]}.${parts[0]}`;
}

// Загрузка состояний в выпадающий список модалки договора
async function loadStateAgreements() {
    const menu = document.getElementById('contract-state-dropdown');
    if (!menu) return;
    try {
        const response = await fetch(`/api2/state-agreements`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const states = await response.json();
        menu.innerHTML = '<input class="dropdown__search" type="text" placeholder="Поиск состояния">';
        states.forEach(state => {
            const item = document.createElement('div');
            item.className = 'dropdown__item';
            item.textContent = state.name;
            item.dataset.id = state.id;
            menu.appendChild(item);
        });
        // Инициализируем dropdown после добавления элементов
        initContractStateDropdown();
    } catch (err) {
        console.error('Ошибка загрузки состояний:', err);
    }
}
function initDropdownItems(dropdown) {
    const trigger = dropdown.querySelector('.dropdown__trigger');
    const items = dropdown.querySelectorAll('.dropdown__item');
    items.forEach(item => {
        item.removeEventListener('click', item._clickHandler);
        const handler = () => {
            trigger.textContent = item.textContent;
            trigger.dataset.id = item.dataset.id;
            items.forEach(i => i.classList.remove('selected'));
            item.classList.add('selected');
            dropdown.classList.remove('active');
            clearError(trigger); // 👈 добавить
        };
        item.addEventListener('click', handler);
        item._clickHandler = handler;
    });
}
// Открытие модального окна договора (создание/редактирование)
async function openContractModal(contractId = null) {
    resetContractFilters();
    currentContractId = contractId;
    const modal = document.getElementById('create-contract');
    const title = modal.querySelector('.modal__title');
    const stateTrigger = modal.querySelector('.dropdown.single-select .dropdown__trigger'); // исправлено
    const nameInput = document.getElementById('contract-name');
    const numberInput = document.getElementById('contract-number');
    const startDateInput = document.getElementById('contract-start-date');
    const endDateInput = document.getElementById('contract-end-date');
    const commentTextarea = document.getElementById('contract-comment');

    if (!stateTrigger) {
        console.error('Триггер состояния не найден');
        return;
    }

    // Сброс полей
    if (nameInput) nameInput.value = '';
    if (numberInput) numberInput.value = '';
    if (startDateInput) startDateInput.value = '';
    if (endDateInput) endDateInput.value = '';
    if (commentTextarea) commentTextarea.value = '';
    stateTrigger.textContent = 'Выберите состояние';
    delete stateTrigger.dataset.id;

    if (contractId) {
        title.textContent = 'Редактирование договора';
        try {
            const response = await fetch(`/api2/contract/${contractId}`);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const contract = await response.json();

            if (nameInput) nameInput.value = contract.name || '';
            if (numberInput) numberInput.value = contract.number || '';
            if (startDateInput) startDateInput.value = contract.startDate || '';
            if (endDateInput) endDateInput.value = contract.endDate || '';
            if (commentTextarea) commentTextarea.value = contract.comment || '';

            if (contract.stateAgreementResponseDto) {
                stateTrigger.textContent = contract.stateAgreementResponseDto.name;
                stateTrigger.dataset.id = contract.stateAgreementResponseDto.id;

                // Выделение активного элемента в меню
                const dropdown = stateTrigger.closest('.dropdown');
                const menu = dropdown.querySelector('.dropdown__menu');
                if (menu) {
                    const items = menu.querySelectorAll('.dropdown__item');
                    items.forEach(item => {
                        if (item.dataset.id == contract.stateAgreementResponseDto.id) {
                            item.classList.add('selected');
                        } else {
                            item.classList.remove('selected');
                        }
                    });
                }
            }
        } catch (err) {
            console.error('Ошибка загрузки договора:', err);
            alert('Не удалось загрузить договор');
            return;
        }
    } else {
        title.textContent = 'Добавление договора';
    }
    modal.classList.add('active');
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

function resetContractFilters() {
    const filterNumber = document.getElementById('contract-filter-number');
    const filterState = document.getElementById('contract-filter-state');
    const filterStartDate = document.getElementById('contract-filter-start-date');
    if (filterNumber) filterNumber.value = '';
    if (filterState) filterState.value = '';
    if (filterStartDate) filterStartDate.value = '';
}

function closeClientModal() {
    const modal = document.getElementById('create-client');
    if (!modal) return;
    modal.classList.remove('active');
    
    resetContractFilters(); // сброс фильтров договоров
    // Перезагрузить договоры без фильтров (если клиент открыт)
    if (currentEditingClientId) {
        loadContracts(currentEditingClientId);
    }
      clearAllErrors(modal);
       document.querySelectorAll('.dropdown.single-select').forEach(dd => {
        dd.classList.remove('active');
        delete dd.dataset.citiesLoaded;
        const list = dd.querySelector('.dropdown__list');
        if (list) list.innerHTML = '';
        const search = dd.querySelector('.dropdown__search');
        if (search) search.value = '';
    });
    // Также очистить ошибки в модалке договора, если она случайно открыта
    const contractModal = document.getElementById('create-contract');
    if (contractModal) clearAllErrors(contractModal);
}

// Сохранение договора (создание или обновление)
async function saveContract() {
      if (!validateContractForm()) return;
    const modal = document.getElementById('create-contract');
   const stateTrigger = modal.querySelector('.dropdown.single-select .dropdown__trigger');
    const nameInput = document.getElementById('contract-name');
    const numberInput = document.getElementById('contract-number');
    const startDateInput = document.getElementById('contract-start-date');
    const endDateInput = document.getElementById('contract-end-date');
    const commentTextarea = document.getElementById('contract-comment');
    
 const payload = {
    name: nameInput ? nameInput.value : '',
    number: numberInput ? numberInput.value : '',
    startDate: startDateInput ? startDateInput.value : null,
    endDate: endDateInput ? endDateInput.value : null,
    comment: commentTextarea ? commentTextarea.value : '',
    stateAgreementId: stateTrigger && stateTrigger.dataset.id ? Number(stateTrigger.dataset.id) : null,
        counterpartyId: currentEditingClientId   // исправлено
};
    
    if (!payload.name) {
        alert('Введите наименование договора');
        return;
    }
    if (!payload.stateAgreementId) {   // исправлено
        alert('Выберите состояние');
        return;
    }
    if (!payload.counterpartyId) {     // добавить проверку
        alert('Не указан контрагент');
        return;
    }
    
    try {
        let url = `/api2/contract`;
        let method = 'POST';
        if (currentContractId) {
            url = `/api2/contract/${currentContractId}`;
            method = 'PUT';
        }
        const response = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        modal.classList.remove('active');
        // Обновить список договоров
        if (currentEditingClientId) {
            await loadContracts(currentEditingClientId);
            
        }
    } catch (err) {
        console.error('Ошибка сохранения договора:', err);
        alert('Не удалось сохранить договор');
    }
}


// Валидация формы договора
function validateContractForm() {
    const modal = document.getElementById('create-contract');
    if (!modal) return false;
    clearAllErrors(modal);
    let isValid = true;

    // Наименование (обязательно, max 150)
    const nameInput = document.getElementById('contract-name');
    const name = nameInput?.value.trim();
    if (!name) {
        showError(nameInput, 'Введите наименование договора');
        isValid = false;
    } else if (name.length > 150) {
        showError(nameInput, 'Наименование не должно превышать 150 символов');
        isValid = false;
    }

    // Номер (необязательно, max 20)
    const numberInput = document.getElementById('contract-number');
    const number = numberInput?.value.trim();
    if (number && number.length > 20) {
        showError(numberInput, 'Номер не должен превышать 20 символов');
        isValid = false;
    }

    // Дата начала (обязательна)
    const startDateInput = document.getElementById('contract-start-date');
    const startDate = startDateInput?.value;
    if (!startDate) {
        showError(startDateInput, 'Укажите дату начала договора');
        isValid = false;
    }

    // Дата окончания (необязательна, но если есть – не раньше даты начала)
    const endDateInput = document.getElementById('contract-end-date');
    const endDate = endDateInput?.value;
    if (endDate && startDate && endDate < startDate) {
        showError(endDateInput, 'Дата окончания не может быть раньше даты начала');
        isValid = false;
    }

    // Комментарий (max 600)
    const comment = document.getElementById('contract-comment')?.value || '';
    if (comment.length > 600) {
        showError(document.getElementById('contract-comment'), 'Комментарий не должен превышать 600 символов');
        isValid = false;
    }

    // Состояние (выбрано)
    const stateTrigger = document.querySelector('#create-contract .dropdown.single-select .dropdown__trigger');
    const stateId = stateTrigger?.dataset.id;
    if (!stateId) {
        showError(stateTrigger, 'Выберите состояние договора');
        isValid = false;
    }

    return isValid;
}

// Очистка ошибок при изменении полей
function bindContractClearEvents() {
    const modal = document.getElementById('create-contract');
    if (!modal) return;
    const fields = ['contract-name', 'contract-number', 'contract-start-date', 'contract-end-date', 'contract-comment'];
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', () => clearError(el));
    });
    // Очистка ошибки для dropdown состояния (при выборе)
    const stateMenu = document.querySelector('#contract-state-dropdown');
    if (stateMenu) {
        stateMenu.addEventListener('click', (e) => {
            const item = e.target.closest('.dropdown__item');
            if (item) {
                const trigger = document.querySelector('#create-contract .dropdown.single-select .dropdown__trigger');
                clearError(trigger);
            }
        });
    }
}



// Инициализация обработчиков для модалки договора
function initContractModal() {
    const modal = document.getElementById('create-contract');
    if (!modal) return;
    const closeBtn = modal.querySelector('.modal__close');
    const overlay = modal.querySelector('.modal__overlay');
    const saveBtn = modal.querySelector('.btn.btn--primary');
    const cancelBtn = modal.querySelector('.btn:not(.btn--primary)');
    
    const closeModal = () => {
        modal.classList.remove('active');
        clearAllErrors(modal); // очистка ошибок при закрытии
    };
        if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (overlay) overlay.addEventListener('click', closeModal);
    if (saveBtn) saveBtn.addEventListener('click', saveContract);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    
    // Загрузка состояний при открытии (один раз)
    loadStateAgreements();
    bindContractClearEvents();
}

function initContractStateDropdown() {
    const wrapper = document.getElementById('contract-state-dropdown-wrapper');
    if (!wrapper) return;
    const trigger = wrapper.querySelector('.dropdown__trigger');
    const menu = wrapper.querySelector('.dropdown__menu');
    const searchInput = menu?.querySelector('.dropdown__search');
    if (!trigger || !menu) return;

    // Клонируем триггер, чтобы сбросить старые обработчики
    const newTrigger = trigger.cloneNode(true);
    trigger.parentNode.replaceChild(newTrigger, trigger);
    const finalTrigger = wrapper.querySelector('.dropdown__trigger');

    // Открытие/закрытие
    finalTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        // Закрыть все другие меню
        document.querySelectorAll('.dropdown__menu').forEach(m => {
            if (m !== menu) m.style.display = 'none';
        });
        menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
        // Очищаем поиск при открытии (опционально)
        if (searchInput) {
            searchInput.value = '';
            menu.querySelectorAll('.dropdown__item').forEach(item => item.style.display = 'flex');
        }
    });

    // Закрытие при клике вне
    document.addEventListener('click', (e) => {
        if (!wrapper.contains(e.target)) {
            menu.style.display = 'none';
        }
    });

    // Поиск
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const val = e.target.value.toLowerCase();
            const items = menu.querySelectorAll('.dropdown__item');
            items.forEach(item => {
                const text = item.textContent.toLowerCase();
                item.style.display = text.includes(val) ? 'flex' : 'none';
            });
        });
    }

    // Выбор элемента
    const items = menu.querySelectorAll('.dropdown__item');
    items.forEach(item => {
        item.addEventListener('click', () => {
            finalTrigger.textContent = item.textContent;
            finalTrigger.dataset.id = item.dataset.id;
            items.forEach(i => i.classList.remove('selected'));
            item.classList.add('selected');
            menu.style.display = 'none';
            if (typeof clearError === 'function') clearError(finalTrigger);
        });
    });
}

// function initDropdowns() {
//     document.querySelectorAll('.dropdown').forEach(dropdown => {
//         const trigger = dropdown.querySelector('.dropdown__trigger');
//         const menu = dropdown.querySelector('.dropdown__menu');
//         if (!trigger || !menu) return;

//         // Удаляем старый обработчик, чтобы не дублировать
//         trigger.removeEventListener('click', trigger._clickHandler);
//         const clickHandler = (e) => {
//             e.stopPropagation();
//             // Закрываем все другие открытые dropdown'ы
//             document.querySelectorAll('.dropdown').forEach(d => d.classList.remove('active'));
//             dropdown.classList.toggle('active');
//         };
//         trigger.addEventListener('click', clickHandler);
//         trigger._clickHandler = clickHandler;
//     });

//     // Закрытие dropdown при клике вне его
//     document.addEventListener('click', (e) => {
//         if (!e.target.closest('.dropdown')) {
//             document.querySelectorAll('.dropdown').forEach(d => d.classList.remove('active'));
//         }
//     });
// }

function initDropdownSearch(dropdown) {
    const searchInput = dropdown.querySelector('.dropdown__search');
    const items = dropdown.querySelectorAll('.dropdown__item');
    if (!searchInput) return;
    searchInput.addEventListener('input', () => {
        const value = searchInput.value.toLowerCase();
        items.forEach(item => {
            item.style.display = item.textContent.toLowerCase().includes(value) ? 'block' : 'none';
        });
    });
}

// При открытии модального окна заказа загружаем договоры
// В существующую функцию openOrderModal добавьте вызов:
// await loadContracts(order.id);



// Глобальная переменная для текущего ID контрагента (у вас уже есть currentEditingClientId)

// Загрузка списка статусов для фильтра
async function loadStatusesForClientFilter() {
    const menu = document.querySelector('#tab-orders .dropdown__menu');
    if (!menu) return;
    try {
        const response = await fetch('/api1/statuses');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const statuses = await response.json();
        
        // Очищаем меню и добавляем поле поиска (как в договорах)
        menu.innerHTML = '<input class="dropdown__search" type="text" placeholder="Поиск статуса">';
        
        statuses.forEach(status => {
            const label = document.createElement('label');
            label.className = 'dropdown__item';
            label.innerHTML = `
                <input type="checkbox" value="${status.id}">
                ${status.name}
            `;
            menu.appendChild(label);
        });
        
        // Инициализация dropdown (как в loadStateAgreements)
        const dropdown = menu.closest('.dropdown');
        if (dropdown && typeof initDropdownItems === 'function') {
            initDropdownItems(dropdown);
        }
        if (typeof initDropdowns === 'function') {
            initDropdowns(); // повторная инициализация для новых элементов
        }
        
        // Обработчики чекбоксов для фильтрации
        const checkboxes = menu.querySelectorAll('input[type="checkbox"]');
        const trigger = dropdown.querySelector('.dropdown__trigger');
        const updateTrigger = () => {
            const selected = Array.from(checkboxes)
                .filter(cb => cb.checked)
                .map(cb => cb.closest('.dropdown__item')?.textContent.trim() || '');
            trigger.textContent = selected.length ? selected.join(', ') : 'Выберите статус';
        };
        
        checkboxes.forEach(cb => {
            cb.addEventListener('change', () => {
                updateTrigger();
                const selectedStatusIds = Array.from(checkboxes)
                    .filter(c => c.checked)
                    .map(c => Number(c.value));
                if (currentEditingClientId) {
                    loadClientOrders(currentEditingClientId, selectedStatusIds);
                }
            });
        });
        updateTrigger();
        updateStatusBasedOnMasters();

    } catch (err) {
        console.error('Ошибка загрузки статусов:', err);
        menu.innerHTML = '<div class="dropdown__item">Ошибка загрузки</div>';
    }
}


// Инициализация фильтра и обработчиков
function initClientOrderFilter() {
    const dropdown = document.querySelector('#tab-orders .dropdown');
    if (!dropdown) return;

    const trigger = dropdown.querySelector('.dropdown__trigger');
    const checkboxes = dropdown.querySelectorAll('input[type="checkbox"]');

    // Обновление текста на триггере
    function updateTriggerText() {
        const selected = Array.from(checkboxes)
            .filter(cb => cb.checked)
            .map(cb => cb.closest('.dropdown__item')?.textContent.trim() || '');
        trigger.textContent = selected.length ? selected.join(', ') : 'Выберите статус';
    }

    // При изменении чекбокса перезагружаем заказы
    const onFilterChange = () => {
        updateTriggerText();
        const selectedStatusIds = Array.from(checkboxes)
            .filter(cb => cb.checked)
            .map(cb => Number(cb.value));
        if (currentEditingClientId) {
            loadClientOrders(currentEditingClientId, selectedStatusIds);
        }
    };

    checkboxes.forEach(cb => {
        cb.removeEventListener('change', onFilterChange);
        cb.addEventListener('change', onFilterChange);
    });
    updateTriggerText();

    // Поиск по статусам (если есть поле .dropdown__search)
    const searchInput = dropdown.querySelector('.dropdown__search');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const value = e.target.value.toLowerCase();
            const items = dropdown.querySelectorAll('.dropdown__item');
            items.forEach(item => {
                const text = item.textContent.toLowerCase();
                item.style.display = text.includes(value) ? 'flex' : 'none';
            });
        });
    }
}

function validateClientForm() {
    const modal = document.getElementById('create-client');
    if (!modal) return false;
    clearAllErrors(modal);
    let isValid = true;

    // ----- 1. ФИО / Наименование (max 150) -----
const nameInput = document.getElementById('client_name');
const name = nameInput?.value.trim();
if (!name) {
    showError(nameInput, 'Введите ФИО или наименование организации');
    isValid = false;
} else if (name.length > 150) {
    showError(nameInput, 'Наименование не должно превышать 150 символов');
    isValid = false;
}

    // ----- 2. Телефон (если заполнен) – формат +7XXXXXXXXXX -----
   const phoneInput = document.getElementById('client_phone');
const phone = phoneInput?.value.trim();
const phonePattern = /^(\+7\d{10}|\+375\d{9})$/;
if (phone && !phonePattern.test(phone)) {
    showError(phoneInput, 'Телефон должен быть в формате +7XXXXXXXXXX (10 цифр после +7) или +375XXXXXXXXX (9 цифр после +375)');
    isValid = false;
}

    // ----- 3. Email (если заполнен) -----
    const emailInput = document.getElementById('client_email');
    const email = emailInput?.value.trim();
    const emailPattern = /^[^\s@]+@([^\s@]+\.)+[^\s@]+$/;
    if (email && !emailPattern.test(email)) {
        showError(emailInput, 'Введите корректный email');
        isValid = false;
    }

    // ----- 4. Скидки (неотрицательные) -----
    const workDiscount = parseFloat(document.getElementById('client_work_discount')?.value);
    if (!isNaN(workDiscount) && workDiscount < 0) {
        showError(document.getElementById('client_work_discount'), 'Скидка на работы не может быть отрицательной');
        isValid = false;
    }
    const goodDiscount = parseFloat(document.getElementById('client_good_discount')?.value);
    if (!isNaN(goodDiscount) && goodDiscount < 0) {
        showError(document.getElementById('client_good_discount'), 'Скидка на товары не может быть отрицательной');
        isValid = false;
    }

    // ----- 5. Тип контрагента (выбран) -----
    const typeCombobox = document.getElementById('client_type');
    if (!typeCombobox?.dataset.id) {
        showError(typeCombobox, 'Выберите тип контрагента');
        isValid = false;
    }

    // ----- 6. Адрес (город, улица, дом) – не обязательны, но если город выбран, проверим -----
    // const cityTrigger = document.querySelector('#cityDropdown1 .dropdown__trigger');
    // const selectedCity = cityTrigger?.textContent?.trim();
    // if (selectedCity === 'Выберите город') {
    //     // Не ошибка, но можно предупредить – оставим на усмотрение
    //     // showError(cityTrigger, 'Выберите город');
    //     // isValid = false;
    // }

    // ----- 7. ИНН (если заполнен) – 10 или 12 цифр -----
    const innInput = document.getElementById('common_inn');
    const inn = innInput?.value.trim();
    if (inn && !/^\d{10}$|^\d{12}$/.test(inn)) {
        showError(innInput, 'ИНН должен содержать 10 или 12 цифр');
        isValid = false;
    }

    // ----- 8. Банковские реквизиты (если заполнен БИК, то проверим длину 9 цифр) -----
    const bicInput = document.getElementById('bank_bic');
    const bic = bicInput?.value.trim();
    if (bic && !/^\d{9}$/.test(bic)) {
        showError(bicInput, 'БИК должен содержать 9 цифр');
        isValid = false;
    }
    const accountInput = document.getElementById('bank_settlement_account');
    const account = accountInput?.value.trim();
    if (account && !/^\d{20}$/.test(account)) {
        showError(accountInput, 'Расчетный счет должен содержать 20 цифр');
        isValid = false;
    }

    // ----- 9. В зависимости от правового статуса -----
    const isLegal = document.querySelector('input[name="legal-status"]:checked')?.value === 'legal';

    if (!isLegal) {
        // Физическое лицо: паспортные данные (если заполнены, проверить серию/номер)
        const passportSeries = document.getElementById('passport_series')?.value.trim();
        const passportNumber = document.getElementById('passport_number')?.value.trim();
        if (passportSeries && !/^\d{4}$/.test(passportSeries)) {
            showError(document.getElementById('passport_series'), 'Серия паспорта – 4 цифры');
            isValid = false;
        }
        if (passportNumber && !/^\d{6}$/.test(passportNumber)) {
            showError(document.getElementById('passport_number'), 'Номер паспорта – 6 цифр');
            isValid = false;
        }
        // Дата выдачи не может быть в будущем
        const issueDate = document.getElementById('passport_issue_date')?.value;
        if (issueDate && new Date(issueDate) > new Date()) {
            showError(document.getElementById('passport_issue_date'), 'Дата выдачи не может быть в будущем');
            isValid = false;
        }
    } else {
        // Юридическое лицо
        const legalName = document.getElementById('legal_name')?.value.trim();
        if (!legalName) {
            showError(document.getElementById('legal_name'), 'Введите юридическое название');
            isValid = false;
        }
        const directorSurname = document.getElementById('legal_director_surname')?.value.trim();
        const directorName = document.getElementById('legal_director_name')?.value.trim();
        if (!directorSurname || !directorName) {
            showError(document.getElementById('legal_director_surname'), 'Заполните ФИО директора (фамилия и имя)');
            isValid = false;
        }
        const ogrn = document.getElementById('legal_ogrn')?.value.trim();
        if (ogrn && !/^\d{13}$|^\d{15}$/.test(ogrn)) {
            showError(document.getElementById('legal_ogrn'), 'ОГРН должен содержать 13 или 15 цифр');
            isValid = false;
        }
        const kpp = document.getElementById('legal_kpp')?.value.trim();
        if (kpp && !/^\d{9}$/.test(kpp)) {
            showError(document.getElementById('legal_kpp'), 'КПП должен содержать 9 цифр');
            isValid = false;
        }
        // Город юр. адреса
        const legalCity = document.getElementById('legalCityDropdown')?.dataset.selectedCity;
        if (!legalCity || legalCity === 'Выберите город') {
            showError(document.querySelector('#legalCityDropdown .dropdown__trigger'), 'Выберите город юр. адреса');
            isValid = false;
        }
    }

    return isValid;
}

// Загрузка заказов контрагента с фильтром по статусам
async function loadClientOrders(counterpartyId, statusIds = []) {
    const tableBody = document.querySelector('#tab-orders .table tbody');
    if (!tableBody) {
        console.warn('Таблица заказов не найдена в модалке контрагента');
        return;
    }

    const payload = {
        page: 0,
        size: 100,
        sortedField: "dateOrder",
        sortDirection: "desc",
        counterpartyId: counterpartyId,
        statusIdList: statusIds.length ? statusIds : null
    };

    try {
        const response = await fetch('/api1/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        const orders = data.dtoList || [];
        renderClientOrders(orders);
    } catch (err) {
        console.error('Ошибка загрузки заказов контрагента:', err);
        tableBody.innerHTML = `<tr><td colspan="6">Ошибка загрузки</td></tr>`;
    }
}

// Рендер таблицы заказов
function renderClientOrders(orders) {
    const tableBody = document.querySelector('#tab-orders .table tbody');
    if (!tableBody) return;

    if (!orders.length) {
        tableBody.innerHTML = `<tr><td colspan="6">Нет заказов</td></tr>`;
        return;
    }

    tableBody.innerHTML = '';
    orders.forEach(order => {
 let models = '-';
        if (order.modelResponseDtoList && order.modelResponseDtoList.length) {
            models = order.modelResponseDtoList.map(m => m.nameModel).join(', ');
        }        const statusName = order.statusDto?.name || '-';
        const amount = order.orderFinanceDto?.amount || 0;
        const paid = order.orderFinanceDto?.payment || 0;
        const paidText = paid > 0 ? `${paid} ₽` : 'Нет';

        const row = tableBody.insertRow();
        row.dataset.orderId = order.id;
        row.innerHTML = `
            <td>${order.numberOrder || '-'}</td>
            <td>${formatDate(order.dateOrder)}</td>
            <td>${models}</td>
            <td><span class="status">${statusName}</span></td>
            <td>${amount} ₽</td>
            <td>${paidText}</td>
        `;
        // Двойной клик по строке открывает модалку заказа
        row.addEventListener('dblclick', () => {
            if (order.id) openOrderModal(order.id);
        });
    });
}

// Функция форматирования даты (если ещё нет)
function formatDate(dateStr) {
    if (!dateStr) return '-';
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    return `${parts[2]}.${parts[1]}.${parts[0]}`;
}



async function loadDirectionsForWorkModal() {
    const menu = document.querySelector('#direction-dropdown .dropdown__menu');
    if (!menu) return;
    try {
        const response = await fetch('/api1/directions?name=&limit=100');
        const directions = await response.json();
        menu.innerHTML = '<input class="dropdown__search" type="text" placeholder="Поиск направления">';
        directions.forEach(dir => {
            const item = document.createElement('div');
            item.className = 'dropdown__item';
            item.textContent = dir.name;
            item.dataset.id = dir.id;
            menu.appendChild(item);
        });
        const dropdown = menu.closest('.dropdown');
        const trigger = dropdown.querySelector('.dropdown__trigger');
        trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
        });
        document.addEventListener('click', (e) => {
            if (!dropdown.contains(e.target)) menu.style.display = 'none';
        });
        const search = menu.querySelector('.dropdown__search');
        if (search) {
            search.addEventListener('input', (e) => {
                const val = e.target.value.toLowerCase();
                const items = menu.querySelectorAll('.dropdown__item');
                items.forEach(item => {
                    item.style.display = item.textContent.toLowerCase().includes(val) ? 'flex' : 'none';
                });
            });
        }
        menu.querySelectorAll('.dropdown__item').forEach(item => {
            item.addEventListener('click', () => {
                trigger.textContent = item.textContent;
                selectedDirectionId = item.dataset.id;
                menu.style.display = 'none';
            });
        });
    } catch (err) {
        console.error('Ошибка загрузки направлений:', err);
    }
}

// Загрузка направлений в select


let workSearchCurrentPage = 0;
let workSearchPageSize = 10;
let workSearchTotalPages = 0;

// Загрузка направлений в кастомный dropdown
async function loadWorkSearchDirections() {
    await loadDirectionsIntoDropdown('directionMenuWorkSearch', 'directionDropdownWorkSearch');
    // Добавляем обработчик изменения направления (сброс страницы)
    const directionTrigger = document.querySelector('#directionDropdownWorkSearch .dropdown__trigger');
    if (directionTrigger) {
        const observer = new MutationObserver(() => {
            workSearchCurrentPage = 0;
            loadWorkTemplatesForSearch(true);
        });
        observer.observe(directionTrigger, { attributes: true, attributeFilter: ['data-id'] });
    }
}


// Загрузка шаблонов работ по направлению
async function loadWorkTemplatesForSearch(resetPage = true) {
    if (resetPage) workSearchCurrentPage = 0;

    const searchName = document.getElementById('workSearchName')?.value.trim() || '';
const directionTrigger = document.querySelector('#directionDropdownWorkSearch .dropdown__trigger');
const directionId = directionTrigger?.dataset?.id ? parseInt(directionTrigger.dataset.id) : null;
console.log('directionId:', directionId);

    const requestBody = {
        page: workSearchCurrentPage,
        size: workSearchPageSize,
        sortedField: "name",
        sortDirection: "asc",
        name: searchName || null,
        directionId: directionId
    };

    try {
        const response = await fetch('/api1/workTemplates', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();

        const templates = data.dtoList || [];
        workSearchTotalPages = data.countPage || 0;
        if (data.pageNumber !== undefined) workSearchCurrentPage = data.pageNumber;

        renderWorkTemplatesTable(templates);
        renderWorkSearchPagination();
    } catch (err) {
        console.error('Ошибка загрузки шаблонов работ:', err);
        const tbody = document.querySelector('#workSearchTable tbody');
        if (tbody) tbody.innerHTML = `<tr><td colspan="6">Ошибка: ${err.message}<\/tr>`;
    }
}
// Рендер таблицы шаблонов
function renderWorkTemplatesTable(templates) {
    const tbody = document.querySelector('#workSearchTable tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    if (!templates.length) {
        tbody.innerHTML = `<td><td colspan="6">Ничего не найдено<\/tr>`;
        return;
    }

    window.workTemplatesList = templates;

    templates.forEach((template, idx) => {
        const tr = document.createElement('tr');
        tr.dataset.id = template.id;
        const rowNumber = workSearchCurrentPage * workSearchPageSize + idx + 1;
        tr.innerHTML = `
            <td><input type="radio" name="workTemplate" class="work-template-radio" data-id="${template.id}"></td>
            <td>${escapeHtml(template.name)}</td>
            <td>${escapeHtml(template.directionResponseDto?.name || '-')}</td>
        <td>${formatMoney(template.basePrice)}</td>
    <td>${formatMoney(template.costPrice)}</td>
        `;

        // Обработчик клика по строке
        tr.addEventListener('click', (e) => {
            // Если кликнули не на самом радио, выбираем его
            if (e.target.type !== 'radio') {
                const radio = tr.querySelector('.work-template-radio');
                if (radio) radio.checked = true;
            }

            // Определяем выбранную радиокнопку
            const selectedRadio = document.querySelector('#workSearchTable .work-template-radio:checked');
            if (selectedRadio) {
                selectedWorkTemplate = templates.find(t => t.id == selectedRadio.dataset.id);
                // Снимаем выделение со всех строк
                document.querySelectorAll('#workSearchTable tbody tr').forEach(r => r.classList.remove('selected'));
                tr.classList.add('selected');
            } else {
                selectedWorkTemplate = null;
                document.querySelectorAll('#workSearchTable tbody tr').forEach(r => r.classList.remove('selected'));
            }
        });

        tbody.appendChild(tr);
    });

    // Убираем чекбокс "Выбрать все", так как он не нужен (радио)
    const checkAll = document.getElementById('selectAllWorkTemplates');
    if (checkAll) {
        checkAll.style.display = 'none';
        // можно также удалить его из DOM: checkAll.remove();
    }
}

// Пагинация (стрелки + номера)
function renderWorkSearchPagination() {
    const container = document.querySelector('#workSearchModal .pagination-container');
    if (!container) return;
    container.innerHTML = '';
    if (workSearchTotalPages <= 1) return;

    const prevBtn = document.createElement('button');
    prevBtn.textContent = '‹';
    prevBtn.classList.add('pagination__btn', 'pagination__nav');
    if (workSearchCurrentPage === 0) prevBtn.disabled = true;
    prevBtn.addEventListener('click', () => {
        if (workSearchCurrentPage > 0) {
            workSearchCurrentPage--;
            loadWorkTemplatesForSearch(false);
        }
    });
    container.appendChild(prevBtn);

    const maxVisible = 5;
    let start = Math.max(0, workSearchCurrentPage - Math.floor(maxVisible / 2));
    let end = Math.min(workSearchTotalPages - 1, start + maxVisible - 1);
    if (end - start + 1 < maxVisible) start = Math.max(0, end - maxVisible + 1);

    for (let i = start; i <= end; i++) {
        const btn = document.createElement('button');
        btn.textContent = i + 1;
        btn.classList.add('pagination__btn');
        if (i === workSearchCurrentPage) btn.classList.add('active');
        btn.addEventListener('click', () => {
            workSearchCurrentPage = i;
            loadWorkTemplatesForSearch(false);
        });
        container.appendChild(btn);
    }

    const nextBtn = document.createElement('button');
    nextBtn.textContent = '›';
    nextBtn.classList.add('pagination__btn', 'pagination__nav');
    if (workSearchCurrentPage === workSearchTotalPages - 1) nextBtn.disabled = true;
    nextBtn.addEventListener('click', () => {
        if (workSearchCurrentPage < workSearchTotalPages - 1) {
            workSearchCurrentPage++;
            loadWorkTemplatesForSearch(false);
        }
    });
    container.appendChild(nextBtn);
}

// Инициализация модалки
function initWorkSearchModal() {
    const modal = document.getElementById('workSearchModal');
    if (!modal) return;
    const closeBtn = modal.querySelector('.modal__close');
    const overlay = modal.querySelector('.modal__overlay');
    const cancelBtn = modal.querySelector('.close-work-search');
    const selectBtn = document.getElementById('selectWorkBtn');
    const searchInput = document.getElementById('workSearchName');

    closeBtn?.addEventListener('click', () => modal.classList.remove('active'));
    overlay?.addEventListener('click', () => modal.classList.remove('active'));
    cancelBtn?.addEventListener('click', () => modal.classList.remove('active'));
    selectBtn?.addEventListener('click', selectWorkTemplate);

    let debounceTimer;
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                workSearchCurrentPage = 0;
                loadWorkTemplatesForSearch(true);
            }, 300);
        });
    }

    // Загружаем направления и первую страницу работ
    loadDirectionsForWorkSearch().then(() => loadWorkTemplatesForSearch(true));
}

async function loadDirectionsForWorkSearch() {
    const menu = document.getElementById('directionMenuWorkSearch');
    if (!menu) return;
    const dropdown = menu.closest('.dropdown');
    let trigger = dropdown.querySelector('.dropdown__trigger');

    // Очищаем меню, оставляем поле поиска
    menu.innerHTML = '<input class="dropdown__search" type="text" placeholder="Поиск направления">';
    const searchInput = menu.querySelector('.dropdown__search');

    // Определим finalTrigger после клонирования
    const newTrigger = trigger.cloneNode(true);
    trigger.parentNode.replaceChild(newTrigger, trigger);
    const finalTrigger = dropdown.querySelector('.dropdown__trigger');

    async function fetchDirections(searchText) {
        const trimmed = searchText.trim();
        const oldItems = menu.querySelectorAll('.dropdown__item');
        oldItems.forEach(item => item.remove());
        if (!trimmed) return;

        try {
            const response = await fetch(`/api1/directions?name=${encodeURIComponent(trimmed)}&limit=10`);
            if (!response.ok) throw new Error('Ошибка загрузки направлений');
            const directions = await response.json();
            if (!directions.length) {
                const emptyDiv = document.createElement('div');
                emptyDiv.className = 'dropdown__item';
                emptyDiv.textContent = 'Ничего не найдено';
                menu.appendChild(emptyDiv);
                return;
            }
            directions.forEach(dir => {
                const item = document.createElement('div');
                item.className = 'dropdown__item';
                item.textContent = dir.name;
                item.dataset.id = dir.id;
                item.addEventListener('click', (e) => {
                    e.stopPropagation();
                    finalTrigger.textContent = item.textContent;
                    finalTrigger.dataset.id = item.dataset.id;   // сохраняем ID
                    menu.style.display = 'none';
                    workSearchCurrentPage = 0;
                    loadWorkTemplatesForSearch(true);
                });
                menu.appendChild(item);
            });
        } catch (err) {
            console.error(err);
            const errorDiv = document.createElement('div');
            errorDiv.className = 'dropdown__item';
            errorDiv.textContent = 'Ошибка загрузки';
            menu.appendChild(errorDiv);
        }
    }

    let debounceTimer;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => fetchDirections(e.target.value), 300);
    });

    finalTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = menu.style.display === 'block';
        if (!isOpen) {
            searchInput.value = '';
            const items = menu.querySelectorAll('.dropdown__item');
            items.forEach(item => item.remove());
            menu.style.display = 'block';
        } else {
            menu.style.display = 'none';
        }
    });

    document.addEventListener('click', (e) => {
        if (!dropdown.contains(e.target)) menu.style.display = 'none';
    });
}
// Открытие модалки поиска
function openWorkSearchModal() {
    const modal = document.getElementById('workSearchModal');
    if (!modal) return;
    document.getElementById('workSearchName').value = '';
    const directionTrigger = document.querySelector('#directionDropdownWorkSearch .dropdown__trigger');
    if (directionTrigger) {
        directionTrigger.textContent = 'Все направления';
        delete directionTrigger.dataset.id;
    }
    selectedWorkTemplate = null;
    workSearchCurrentPage = 0;
    loadWorkTemplatesForSearch(true);
    modal.classList.add('active');
}


// Выбор работы из модалки
function selectWorkTemplate() {
     const selectedRadio = document.querySelector('#workSearchTable .work-template-radio:checked');
    if (!selectedRadio) {
        alert('Выберите работу');
        return;
    }
    const templateId = parseInt(selectedRadio.dataset.id);
    const selected = window.workTemplatesList?.find(t => t.id === templateId);
    if (!selected) {
        alert('Ошибка: данные работы не найдены');
        return;
    }
    selectedWorkTemplate = selected;
    selectedWorkTemplateId = selected.id;

    const workTemplateIdInput = document.getElementById('work-template-id');
    const workNameInput = document.getElementById('work-name');
    const priceInput = document.getElementById('work-price');
    const costInput = document.getElementById('work-cost');
    const directionInput = document.getElementById('work-direction');

    if (workTemplateIdInput) workTemplateIdInput.value = selected.id;
    if (workNameInput) workNameInput.value = selected.name;
    if (priceInput) priceInput.value = selected.basePrice;
    if (costInput) costInput.value = 0;
    if (directionInput && selected.directionResponseDto) {
        directionInput.value = selected.directionResponseDto.name;
    }
    calculateWorkAmount();
    document.getElementById('workSearchModal').classList.remove('active');
}


// Подключение кнопки открытия поиска
document.getElementById('open-work-search')?.addEventListener('click', openWorkSearchModal);

function calculateWorkAmount() {
    let price = parseFloat(document.getElementById('work-price').value) || 0;
    const quantity = parseInt(document.getElementById('work-quantity').value) || 0;
    let discount = parseFloat(document.getElementById('work-discount').value) || 0;
    const discountType = document.getElementById('work-discount-type').value;
    // Скидка контрагента
    const clientDiscount = window.currentWorkDiscount || 0;
    price = price * (1 - clientDiscount / 100);
    let total = price * quantity;
    if (discountType === 'PERCENT') {
        total = total * (1 - discount / 100);
    } else {
        total = total - discount;
    }
    total = Math.max(total, 0);
    document.getElementById('work-amount').textContent = total.toFixed(2) + ' ₽';
    return total;
}

// Загрузка мастеров (аналогично существующей)
async function loadMastersForWorkModal() {
    const menu = document.getElementById('masters-dropdown2');
    if (!menu) return;
    const dropdown = menu.closest('.dropdown');
    if (!dropdown) return;
    let trigger = dropdown.querySelector('.dropdown__trigger');
    if (!trigger) return;

    try {
        const response = await fetch('/api2/masters', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ page: 0, size: 100, sortedField: "surname", sortDirection: "asc", post: "Мастер" })
        });
        const data = await response.json();
        let masters = data.dtoList || [];
        masters.sort((a, b) => {
            const surnameCompare = a.surname.localeCompare(b.surname);
            if (surnameCompare !== 0) return surnameCompare;
            return a.name.localeCompare(b.name);
        });

        // Очищаем меню и добавляем поле поиска
        menu.innerHTML = '<input class="dropdown__search" type="text" placeholder="Поиск мастеров">';
        masters.forEach(m => {
            const label = document.createElement('label');
            label.className = 'dropdown__item';
            label.innerHTML = `<input type="radio" name="masterSelect" value="${m.id}"> ${m.name} ${m.surname}`;
            menu.appendChild(label);
        });

        // Клонируем триггер, чтобы сбросить старые обработчики
        const newTrigger = trigger.cloneNode(true);
        trigger.parentNode.replaceChild(newTrigger, trigger);
        trigger = dropdown.querySelector('.dropdown__trigger');

        // Открытие/закрытие меню
        trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
        });

        // Закрытие при клике вне
        document.addEventListener('click', (e) => {
            if (!dropdown.contains(e.target)) {
                menu.style.display = 'none';
            }
        });

        // Поиск (фильтрация радио-кнопок)
        const search = menu.querySelector('.dropdown__search');
        if (search) {
            search.addEventListener('input', (e) => {
                const val = e.target.value.toLowerCase();
                const items = menu.querySelectorAll('.dropdown__item');
                items.forEach(item => {
                    const text = item.textContent.toLowerCase();
                    item.style.display = text.includes(val) ? 'flex' : 'none';
                });
            });
        }

        // Выбор мастера (radio)
        const radios = menu.querySelectorAll('input[type="radio"]');
        radios.forEach(radio => {
            radio.addEventListener('change', () => {
                if (radio.checked) {
                    const text = radio.closest('.dropdown__item').textContent.trim();
                    trigger.textContent = text;
                    menu.style.display = 'none';
                }
            });
        });
    } catch (err) {
        console.error('Ошибка загрузки мастеров:', err);
    }
}


async function initMastersDropdown() {
    const menu = document.getElementById('masters-dropdown2');
    if (!menu || menu.dataset.initialized === 'true') return;
    // загружаем мастеров и заполняем menu, навешиваем обработчики
    menu.dataset.initialized = 'true';
}

// Открытие модалки работы
async function openWorkModal(workId = null) {
    currentEditingWorkId = workId;
    console.log('openWorkModal called, workId =', workId);

    const modal = document.getElementById('workModal');
    if (!modal) {
        console.error('Модалка workModal не найдена');
        return;
    }
    
    const title = modal.querySelector('.modal__title');
    const workTemplateIdInput = document.getElementById('work-template-id');
    const priceInput = document.getElementById('work-price');
    const costInput = document.getElementById('work-cost');
    const quantityInput = document.getElementById('work-quantity');
    const discountInput = document.getElementById('work-discount');
    const discountTypeSelect = document.getElementById('work-discount-type');
    const workNameInput = document.getElementById('work-name');
    const amountDiv = document.getElementById('work-amount');
    const directionInput = document.getElementById('work-direction');
    const masterTrigger = document.querySelector('#master-dropdown-work .dropdown__trigger');

    // Сброс полей
    if (priceInput) priceInput.value = '';
    if (costInput) costInput.value = '';
    if (quantityInput) quantityInput.value = 1;
    if (discountInput) discountInput.value = 0;
    if (discountTypeSelect) discountTypeSelect.value = 'PERCENT';
    if (workNameInput) workNameInput.value = '';
    if (amountDiv) amountDiv.textContent = '0 ₽';
    if (directionInput) directionInput.value = 'Не выбрано';
    if (workTemplateIdInput) workTemplateIdInput.value = '';

    // Сброс выбранного мастера (radio)
    const masterRadios = document.querySelectorAll('#masters-dropdown2 input[type="radio"]');
    masterRadios.forEach(radio => radio.checked = false);
    if (masterTrigger) masterTrigger.textContent = 'Выберите мастеров';

    if (workId) {
        title.textContent = 'Редактирование работы';
        try {
            const response = await fetch(`/api1/work/${workId}`);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const work = await response.json();
            if (priceInput) priceInput.value = work.price || 0;
            if (quantityInput) quantityInput.value = work.quantity || 1;
            if (discountInput) discountInput.value = work.discount || 0;
            if (discountTypeSelect) discountTypeSelect.value = work.discountType || 'PERCENT';
            if (workNameInput) workNameInput.value = work.workTemplatesResponseDto?.name || '';
            if (workTemplateIdInput) workTemplateIdInput.value = work.workTemplatesResponseDto?.id || '';
            if (directionInput && work.workTemplatesResponseDto?.directionResponseDto) {
                directionInput.value = work.workTemplatesResponseDto.directionResponseDto.name;
            }
            if (work.workerResponseDto) {
                const masterRadio = document.querySelector(`#masters-dropdown2 input[type="radio"][value="${work.workerResponseDto.id}"]`);
                if (masterRadio) {
                    masterRadio.checked = true;
                    if (masterTrigger) masterTrigger.textContent = `${work.workerResponseDto.name} ${work.workerResponseDto.surname}`;
                }
            }
            calculateWorkAmount();
        } catch (err) {
            console.error('Ошибка загрузки работы:', err);
            alert('Не удалось загрузить работу');
            return;
        }
    } else {
        title.textContent = 'Добавление работы';
         const clientDiscount = window.currentWorkDiscount || 0;
    if (discountInput) discountInput.value = clientDiscount;
    if (discountTypeSelect) discountTypeSelect.value = 'PERCENT';
    }
    modal.style.display = '';
    modal.classList.add('active');
    console.log('Modal opened successfully');
}

function bindValidationEvents() {
    const fields = ['work-price', 'work-quantity', 'work-discount', 'work-name'];
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', () => {
                // При вводе убираем ошибку с этого поля
                clearError(el);
            });
        }
    });
    
    // Для выбора мастера — при клике на radio
    const masterContainer = document.getElementById('masters-dropdown2');
    if (masterContainer) {
        masterContainer.addEventListener('change', (e) => {
            if (e.target.type === 'radio') {
                const trigger = document.querySelector('#master-dropdown-work .dropdown__trigger');
                clearError(trigger);
            }
        });
    }
    
    // Для кнопки выбора работы
    document.getElementById('open-work-search')?.addEventListener('click', () => {
        const workNameInput = document.getElementById('work-name');
        clearError(workNameInput);
    });
}

// Вызовите при инициализации
bindValidationEvents();

// Сохранение работы
async function saveWork() {
    const modal = document.getElementById('workModal');
    const price = parseFloat(document.getElementById('work-price').value);
    const quantity = parseInt(document.getElementById('work-quantity').value);
    const discount = parseFloat(document.getElementById('work-discount').value);
    const discountType = document.getElementById('work-discount-type').value;
    const selectedMasterRadio = document.querySelector('#masters-dropdown2 input[type="radio"]:checked');
    const workerId = selectedMasterRadio ? parseInt(selectedMasterRadio.value) : null;
    const workTemplateId = document.getElementById('work-template-id').value;

    if (!workTemplateId) {
        alert('Выберите работу');
        return;
    }

        if (!validateWorkFormWithUI()) {
        return; // не отправляем, если есть ошибки
    }

    const payload = {
        workTemplateId: parseInt(workTemplateId),
        price: price,
        quantity: quantity,
        discount: discount,
        discountType: discountType,
        workerId: workerId
    };

    try {
        let url, method;
        if (currentEditingWorkId) {
            url = `/api1/work/${currentEditingWorkId}`;
            method = 'PUT';
        } else {
            if (!currentEditingOrderId) {
                alert('Не указан заказ');
                return;
            }
            url = `/api1/order/work/${currentEditingOrderId}`;
            method = 'POST';
        }
        const response = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        modal.classList.remove('active'); // закрываем модалку
        await refreshOrderWorks();
            await loadOrderHistory(currentOrderIdForTask);

        const orderViewModal = document.getElementById('orderViewModal');
if (orderViewModal && orderViewModal.style.display === 'flex' && currentEditingOrderId) {
    await refreshWorksInOrderModal(currentEditingOrderId);
}

if (currentEditingOrderId) {
    await refreshOrderTotalInViewModal(currentEditingOrderId);
}
    } catch (err) {
        console.error('Ошибка сохранения работы:', err);
        alert('Не удалось сохранить работу');
    }
}

// Обновление таблицы работ
async function refreshOrderWorks() {
    if (!currentEditingOrderId) return;
    try {
        const response = await fetch(`/api1/order/${currentEditingOrderId}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const order = await response.json();
        const works = order.workDtoList || [];
        renderWorksTable(works);
        // Обновить только число, а не весь блок
        const totalSpan = document.querySelector('#create-request-work-materials .works-total');
        if (totalSpan) {
            totalSpan.textContent = `${order.sumWork || 0} ₽`;
        } else {
            // fallback на случай, если структура изменилась
            const summaryDiv = document.querySelector('#create-request-work-materials .materials-summary');
            if (summaryDiv) summaryDiv.textContent = `Итог к заказу: ${order.sumWork || 0} ₽`;
        }
    } catch (err) {
        console.error('Ошибка обновления работ:', err);
    }
}



function initWorkTableDoubleClick() {
    // Удаляем старый обработчик, если он есть, чтобы не дублировать
    document.removeEventListener('dblclick', window.workTableDoubleClickHandler);
    window.workTableDoubleClickHandler = (e) => {
        const row = e.target.closest('#create-request-work-materials .work-material-card:first-child table tbody tr');
        if (!row) return;
        const workId = row.dataset.workId;
        if (workId) {
            console.log('Делегированный двойной клик по работе id:', workId);
            openWorkModal(parseInt(workId));
        }
    };
    document.addEventListener('dblclick', window.workTableDoubleClickHandler);
}


// Рендер таблицы работ
function renderWorksTable(works) {
    const tbody = document.querySelector('#create-request-work-materials .work-material-card:first-child table tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    works.forEach((work, idx) => {
        let price = work.price || 0;
        const quantity = work.quantity || 1;
        let discount = work.discount || 0;
        const discountType = work.discountType || 'PERCENT';
        const clientDiscount = window.currentWorkDiscount || 0;

        // Применяем скидку контрагента к цене
        let finalPrice = price * (1 - clientDiscount / 100);
        let total = finalPrice * quantity;
        if (discountType === 'PERCENT') {
            total = total * (1 - discount / 100);
        } else {
            total = total - discount;
        }
        total = Math.max(total, 0);

        const masterName = work.workerResponseDto ? `${work.workerResponseDto.name} ${work.workerResponseDto.surname}` : '-';
        const discountDisplay = `${discount}${discountType === 'PERCENT' ? '%' : '₽'}`;

        const row = tbody.insertRow();
        row.dataset.workId = work.id;
        row.innerHTML = `
            <td>${idx + 1}</td>
            <td>${work.workTemplatesResponseDto?.name || ''}</td>
            <td>${quantity}</td>
<td>${formatMoney(price)}</td>
            <td>${discountDisplay}</td>
<td>${formatMoney(total)}</td>
            <td>${masterName}</td>
        `;

            // Одиночный клик для выделения
        row.addEventListener('click', (e) => {
            e.stopPropagation();
            // Снимаем выделение со всех строк
            tbody.querySelectorAll('tr').forEach(r => r.classList.remove('selected'));
            row.classList.add('selected');
            selectedWorkId = work.id;
        });
    });

    
        
}


// Показать ошибку для конкретного поля
function showError(inputElement, message) {
    // Ищем существующий блок ошибки после поля
    let errorDiv = inputElement.parentNode.querySelector('.error-message');
    if (!errorDiv) {
        // Создаём, если ещё нет
        errorDiv = document.createElement('div');
        errorDiv.className = 'error-message';
        inputElement.parentNode.insertBefore(errorDiv, inputElement.nextSibling);
    }
    errorDiv.textContent = message;
    errorDiv.style.display = 'block';
    inputElement.classList.add('error-input');
}

function clearError(inputElement) {
    inputElement.classList.remove('error-input');
    const errorDiv = inputElement.parentNode.querySelector('.error-message');
    if (errorDiv) {
        errorDiv.textContent = '';
        errorDiv.style.display = 'none';  // скрываем, но не удаляем
    }
}

// Очистить все ошибки в форме
function clearAllErrors(modal) {
    modal.querySelectorAll('.error-input').forEach(el => el.classList.remove('error-input'));
    modal.querySelectorAll('.error-message').forEach(el => el.remove());
}

function validateWorkField(fieldId, validatorFn, errorMessage) {
    const field = document.getElementById(fieldId);
    if (!field) return true;
    const isValid = validatorFn(field.value);
    if (!isValid) {
        showError(field, errorMessage);
        return false;
    } else {
        clearError(field);
        return true;
    }
}

// Вспомогательные валидаторы
const validators = {
    notEmpty: (val) => val && val.trim() !== '',
    positiveNumber: (val) => {
        const num = parseFloat(val);
        return !isNaN(num) && num > 0;
    },
    positiveInteger: (val) => {
        const num = parseInt(val);
        return !isNaN(num) && num > 0 && Number.isInteger(num);
    },
    nonNegative: (val) => {
        const num = parseFloat(val);
        return isNaN(num) || num >= 0;
    },
    masterSelected: () => {
        const selected = document.querySelector('#masters-dropdown2 input[type="radio"]:checked');
        return selected !== null;
    }
};

function validateWorkFormWithUI() {
    let isValid = true;
    
    // Очищаем старые ошибки
    const modal = document.getElementById('workModal');
    clearAllErrors(modal);
    
    // 1. Шаблон работы (скрытое поле)
    const workTemplateId = document.getElementById('work-template-id').value;
    if (!validators.notEmpty(workTemplateId)) {
        // Для скрытого поля можно показать ошибку у кнопки или у поля work-name
        const workNameInput = document.getElementById('work-name');
        showError(workNameInput, 'Выберите работу из списка');
        isValid = false;
    }
    
    // 2. Цена
    const price = document.getElementById('work-price').value;
    if (!validators.positiveNumber(price)) {
        showError(document.getElementById('work-price'), 'Цена должна быть положительным числом');
        isValid = false;
    }
    
    // 3. Количество
    const quantity = document.getElementById('work-quantity').value;
    if (!validators.positiveInteger(quantity)) {
        showError(document.getElementById('work-quantity'), 'Количество должно быть целым положительным числом');
        isValid = false;
    }
    
    // 4. Скидка (неотрицательная)
    const discount = document.getElementById('work-discount').value;
    if (!validators.nonNegative(discount)) {
        showError(document.getElementById('work-discount'), 'Скидка не может быть отрицательной');
        isValid = false;
    }
    
    // 5. Мастер
    if (!validators.masterSelected()) {
        const masterTrigger = document.querySelector('#master-dropdown-work .dropdown__trigger');
        showError(masterTrigger, 'Назначьте мастера');
        isValid = false;
    }
    
    return isValid;
}

// Инициализация модалки при загрузке страницы
function initWorkModal() {
    const modal = document.getElementById('workModal');
    if (!modal) return;
    const closeBtn = modal.querySelector('.modal__close');
    const cancelBtn = modal.querySelector('.close-work-modal');
    const saveBtn = document.getElementById('save-work-btn');
    const overlay = modal.querySelector('.modal__overlay');
    const closeModal = () => {
    modal.style.display = 'none'; // явно скрываем
    modal.classList.remove('active');
};
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (overlay) overlay.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    if (saveBtn) saveBtn.addEventListener('click', saveWork);
    
    // Обработчики пересчёта суммы
    const priceInput = document.getElementById('work-price');
    const quantityInput = document.getElementById('work-quantity');
    const discountInput = document.getElementById('work-discount');
    const discountTypeSelect = document.getElementById('work-discount-type');
    if (priceInput) priceInput.addEventListener('input', calculateWorkAmount);
    if (quantityInput) quantityInput.addEventListener('input', calculateWorkAmount);
    if (discountInput) discountInput.addEventListener('input', calculateWorkAmount);
    if (discountTypeSelect) discountTypeSelect.addEventListener('change', calculateWorkAmount);
    
    // Загружаем направления и мастеров
    loadDirectionsForWorkModal();
    initMastersDropdown();
    loadMastersForWorkModal();
        bindWorkCreateValidationEvents();

}

// Вызовите initWorkModal() при загрузке страницы (DOMContentLoaded)
// Также установите currentOrderId при открытии формы заявки (например, в openCreateRequestModal или при редактировании заказа)
// Привяжите кнопку "Добавить работу" к openWorkModal()
document.getElementById('open-work-modal')?.addEventListener('click', () => openWorkModal());


document.addEventListener("DOMContentLoaded", () => {
    initWorkModal();
    initWorkSearchModal();
  initWorkTableDoubleClick();
});







// ----- 1. Загрузка направлений в выпадающий список (общая функция) -----
async function loadDirectionsIntoDropdown(menuId, triggerId) {
    const menu = document.getElementById(menuId);
    if (!menu) return;
    try {
        const response = await fetch('/api1/directions?name=&limit=100');
        if (!response.ok) throw new Error('Ошибка загрузки направлений');
        const directions = await response.json();
        menu.innerHTML = '<input class="dropdown__search" type="text" placeholder="Поиск направления">';
        directions.forEach(dir => {
            const item = document.createElement('div');
            item.className = 'dropdown__item';
            item.textContent = dir.name;
            item.dataset.id = dir.id;
            menu.appendChild(item);
        });
        // Инициализация dropdown (открытие/закрытие, поиск)
        const dropdown = menu.closest('.dropdown');
        const trigger = dropdown.querySelector('.dropdown__trigger');
        // Обработчики (если уже есть – удалить, чтобы не дублировать)
        trigger.replaceWith(trigger.cloneNode(true));
        const newTrigger = dropdown.querySelector('.dropdown__trigger');
        newTrigger.addEventListener('click', (e) => {
            e.stopPropagation();
            menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
        });
        document.addEventListener('click', (e) => {
            if (!dropdown.contains(e.target)) menu.style.display = 'none';
        });
        const search = menu.querySelector('.dropdown__search');
        if (search) {
            search.addEventListener('input', (e) => {
                const val = e.target.value.toLowerCase();
                const items = menu.querySelectorAll('.dropdown__item');
                items.forEach(item => {
                    item.style.display = item.textContent.toLowerCase().includes(val) ? 'flex' : 'none';
                });
            });
        }
        // Обработка выбора
        const items = menu.querySelectorAll('.dropdown__item');
        items.forEach(item => {
            item.addEventListener('click', () => {
                newTrigger.textContent = item.textContent;
                newTrigger.dataset.id = item.dataset.id;
                menu.style.display = 'none';
                  clearError(newTrigger);
            });
        });
    } catch (err) {
        console.error(err);
    }
}

// ----- 2. Открытие модалки создания шаблона работы -----
function openCreateWorkModal() {
    const modal = document.getElementById('createWorkModal');
    if (!modal) return;
    // Сброс полей
    document.getElementById('new-work-name').value = '';
    document.getElementById('new-work-price').value = '';
    const trigger = document.querySelector('#direction-dropdown-new .dropdown__trigger');
    if (trigger) {
        trigger.textContent = 'Выберите направление';
        delete trigger.dataset.id;
    }
        clearAllErrors(modal);

    modal.classList.add('active');
}

// ----- 3. Сохранение шаблона работы -----
async function saveNewWorkTemplate() {
        if (!validateWorkCreateForm()) return;

    const name = document.getElementById('new-work-name').value.trim();
    const price = parseFloat(document.getElementById('new-work-price').value);
    const directionTrigger = document.querySelector('#direction-dropdown-new .dropdown__trigger');
    const directionId = directionTrigger?.dataset.id;

    if (!name) {
        alert('Введите наименование работы');
        return;
    }
    if (!directionId) {
        alert('Выберите направление');
        return;
    }
    if (isNaN(price) || price <= 0) {
        alert('Введите корректную себестоимость (больше 0)');
        return;
    }

    const payload = {
        name: name,
        directionWorkId: parseInt(directionId),
        basePrice: price
    };

    try {
        const response = await fetch('/api1/workTemplate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        alert('Шаблон работы создан');
        const modal = document.getElementById('createWorkModal');
modal.classList.remove('active');
 clearAllErrors(modal);
modal.style.display = ''; 

        // (Опционально) – автоматически подставить созданный шаблон в основную модалку работы
        const workModal = document.getElementById('workModal');
        if (workModal && workModal.classList.contains('active')) {
            const workTemplateIdInput = document.getElementById('work-template-id');
            const workNameInput = document.getElementById('work-name');
            const workPriceInput = document.getElementById('work-price');
            const directionInput = document.getElementById('work-direction');
            const directionName = directionTrigger.textContent; // название выбранного направления

            if (workTemplateIdInput) {
                // ID нового шаблона нужно получить из ответа сервера
                // Вариант 1: сервер возвращает DTO с id
                // Вариант 2: сделать дополнительный GET запрос
                // Упрощённо: получить id из заголовка Location (если есть)
                const locationHeader = response.headers.get('Location');
                const newId = locationHeader ? locationHeader.split('/').pop() : null;
                if (newId) workTemplateIdInput.value = newId;
            }
            if (workNameInput) workNameInput.value = name;
            if (workPriceInput) workPriceInput.value = price;
            if (directionInput && directionName) directionInput.value = directionName;
            calculateWorkAmount();
            alert('Шаблон работы создан и добавлен в форму');
        } else {
            alert('Шаблон работы создан. Вы можете найти его через поиск.');
        }
    } catch (err) {
        console.error('Ошибка создания шаблона:', err);
        alert('Не удалось создать шаблон работы');
    }
}

// ----- 4. Модалка создания направления -----
function openDirectionModal() {
    const modal = document.getElementById('directionModal');
    if (!modal) return;
    document.getElementById('new-direction-input').value = '';
    modal.classList.add('active');
}

async function saveNewDirection() {
    const name = document.getElementById('new-direction-input').value.trim();
    if (!name) {
        alert('Введите название направления');
        return;
    }
    try {
        const response = await fetch('/api1/direction?name=' + encodeURIComponent(name), {
            method: 'POST'
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        alert('Направление создано');
        document.getElementById('directionModal').classList.remove('active');
        // Обновить список направлений в обоих местах
        await loadDirectionsIntoDropdown('direction-menu-new', 'direction-dropdown-new');
        await loadDirectionsIntoDropdown('direction-menu', 'direction-dropdown'); // если есть в workModal
    } catch (err) {
        console.error('Ошибка создания направления:', err);
        alert('Не удалось создать направление');
    }
}

// ----- 5. Инициализация всех модалок -----
function initWorkTemplateModals() {
    // Кнопка "+" в workModal
    const openCreateWorkBtn = document.getElementById('open-create-work');
    if (openCreateWorkBtn) {
        openCreateWorkBtn.addEventListener('click', openCreateWorkModal);
    }
    // Кнопка "Создать" в модалке createWorkModal (рядом с направлением)
    const openDirectionBtn = document.getElementById('open-direction-modal');
    if (openDirectionBtn) {
        openDirectionBtn.addEventListener('click', openDirectionModal);
    }
    // Сохранение шаблона работы
    const saveWorkTemplateBtn = document.getElementById('save-new-work');
    if (saveWorkTemplateBtn) {
        saveWorkTemplateBtn.addEventListener('click', saveNewWorkTemplate);
    }
    // Сохранение направления
    const saveDirectionBtn = document.getElementById('save-direction');
    if (saveDirectionBtn) {
        saveDirectionBtn.addEventListener('click', saveNewDirection);
    }
    // Закрытие модалок
    const closeBtns = document.querySelectorAll('.modal__close, .close-create-work, .close-direction-modal');
    closeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            document.getElementById('createWorkModal')?.classList.remove('active');
            document.getElementById('directionModal')?.classList.remove('active');
        });
    });
    // Загружаем направления при инициализации
    loadDirectionsIntoDropdown('direction-menu-new', 'direction-dropdown-new');
    // Если в workModal тоже есть выпадающий список направлений, обновим и его
    loadDirectionsIntoDropdown('direction-menu', 'direction-dropdown');
}

// Вызвать при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    initWorkTemplateModals();
    // ... остальные инициализации
});



async function refreshWorksInOrderModal(orderId) {
    const worksBody = document.querySelector('#orderViewModal .js-works-body');
    if (!worksBody) return;

    try {
        const response = await fetch(`${BACKEND_URL}/order/${orderId}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const order = await response.json();

        worksBody.innerHTML = '';
        const works = order.workDtoList || [];
        if (works.length === 0) {
            worksBody.innerHTML = `<tr><td colspan="6">Нет выполненных работ</td></tr>`;
        } else {
            works.forEach((work, idx) => {
                let workName = 'Без названия';
                if (work.workTemplatesResponseDto) {
                    workName = work.workTemplatesResponseDto.name ||
                               work.workTemplatesResponseDto.directionResponseDto?.name ||
                               'Без названия';
                }
                const masterName = work.workerResponseDto
                    ? `${work.workerResponseDto.name} ${work.workerResponseDto.surname}`
                    : '-';
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${idx + 1}</td>
                    <td>${escapeHtml(workName)}</td>
                    <td>${work.quantity ?? 1}</td>
                     <td>${formatMoney(work.price)}</td>
                    <td>${work.discount ?? 0}%</td>
                    <td>${masterName}</td>
                `;
                worksBody.appendChild(row);
            });
        }

        // Обновить итог по работам в модалке
        const worksTotalSpan = document.querySelector('#orderViewModal .works-total');
        if (worksTotalSpan) {
            worksTotalSpan.textContent = `${order.sumWork || 0} ₽`;
        }
    } catch (err) {
        console.error('Ошибка обновления работ в модалке заказа:', err);
        worksBody.innerHTML = `<tr><td colspan="6">Ошибка загрузки</td></tr>`;
    }
}











// ----- Загрузка материалов для заказа и рендер таблицы -----
async function refreshOrderMaterials() {
    if (!currentEditingOrderId) return;
    try {
        const response = await fetch(`/api1/order/${currentEditingOrderId}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const order = await response.json();
        const materials = order.productMaterialsDtoList || [];
        renderMaterialsTable(materials);
        // Обновить итог материалов
        const materialsTotalSpan = document.querySelector('#create-request-work-materials .work-material-card:last-child .materials-total');
        if (materialsTotalSpan) {
          materialsTotalSpan.textContent = formatMoney(order.sumProductMaterial);

        }

        
    } catch (err) {
        console.error('Ошибка обновления материалов:', err);
    }
}

function renderMaterialsTable(materials) {
    const tbody = document.querySelector('.js-materials-tbody');
    if (!tbody) return;
    tbody.innerHTML = '';
    materials.forEach((mat, idx) => {
        const row = tbody.insertRow();
        row.dataset.materialId = mat.id;
        const discountDisplay = mat.discountType === 'AMOUNT'
            ? `${mat.discount} ₽`
            : `${mat.discount} %`;
        row.innerHTML = `
            <td>${idx + 1}</td>
            <td>${escapeHtml(mat.productClientDto?.name || '')}</td>
            <td>${mat.quantity || 1} ${escapeHtml(mat.productClientDto?.unitMeasurement || '')}</td>
            <td>${formatMoney(mat.retailPrice)}</td>
            <td>${discountDisplay}</td>
           <td>${formatMoney(mat.amount)}</td>

        `;

           row.addEventListener('click', (e) => {
            e.stopPropagation();
            tbody.querySelectorAll('tr').forEach(r => r.classList.remove('selected'));
            row.classList.add('selected');
            selectedMaterialId = mat.id;
        });

        // Двойной клик для редактирования материала
         row.addEventListener('dblclick', (e) => {
            e.stopPropagation();
            if (mat.id) openMaterialModal(mat.id);
            else console.warn('Нет id у материала');
        });
    });

  }


  async function deleteSelectedWork() {
    if (!selectedWorkId) {
        alert('Выберите работу для удаления');
        return;
    }
    if (!confirm('Удалить выбранную работу? Это действие нельзя отменить.')) return;
    
    try {
        const response = await fetch(`/api1/work/${selectedWorkId}`, {
            method: 'DELETE'
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        
        // Обновить таблицу работ в форме редактирования
        await refreshOrderWorks();
        // Обновить итоги и модалку просмотра, если открыта
        if (currentEditingOrderId) {
            await refreshOrderTotalInViewModal(currentEditingOrderId);
            await refreshWorksInOrderModal(currentEditingOrderId);
        }
        selectedWorkId = null;
    } catch (err) {
        console.error('Ошибка удаления работы:', err);
        alert('Не удалось удалить работу');
    }
}


async function deleteSelectedMaterial() {
    if (!selectedMaterialId) {
        alert('Выберите материал для удаления');
        return;
    }
    if (!confirm('Удалить выбранный материал? Это действие нельзя отменить.')) return;
    
    try {
        const response = await fetch(`/api1/product-material/${selectedMaterialId}`, {
            method: 'DELETE'
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        
        await refreshOrderMaterials();
        if (currentEditingOrderId) {
            await refreshOrderTotalInViewModal(currentEditingOrderId);
            await refreshMaterialsInOrderModal(currentEditingOrderId);
        }
        selectedMaterialId = null;
    } catch (err) {
        console.error('Ошибка удаления материала:', err);
        alert('Не удалось удалить материал');
    }
}


// ----- Открытие модалки материала (создание/редактирование) -----
async function openMaterialModal(materialId = null) {
    currentEditingMaterialId = materialId;
        console.log('Редактирование материала, ID =', currentEditingMaterialId);

    const modal = document.getElementById('materialModal');
    if (!modal) return;
    const title = modal.querySelector('.modal__title');
    const nameInput = document.getElementById('material-name');
    const priceInput = document.getElementById('material-price');
    const quantityInput = document.getElementById('material-quantity');
    const discountInput = document.getElementById('material-discount');
    const discountTypeSelect = document.getElementById('material-discount-type');
    const amountDiv = document.getElementById('material-amount');

    // Сброс полей
    if (nameInput) nameInput.value = '';
    if (priceInput) priceInput.value = '';
    if (quantityInput) quantityInput.value = 1;
    if (amountDiv) amountDiv.textContent = '0 ₽';

    // Сброс выбора товара
    window.selectedProductId = null;
    currentSelectedProduct = null;

    if (materialId) {
        // Редактирование
        title.textContent = 'Редактирование товара';
        try {
            const response = await fetch(`/api1/product-material/${materialId}`);
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const material = await response.json();
            if (nameInput) nameInput.value = material.productClientDto?.name || '';
            if (priceInput) priceInput.value = material.productClientDto?.retailPrice || 0;
            if (quantityInput) quantityInput.value = material.quantity || 1;
            if (discountInput) discountInput.value = material.discount || 0;
            if (discountTypeSelect) discountTypeSelect.value = material.discountType || 'PERCENT';
            window.selectedProductId = material.productClientDto?.id;
            currentSelectedProduct = material.productClientDto;
        } catch (err) {
            console.error('Ошибка загрузки материала:', err);
            alert('Не удалось загрузить материал');
            return;
        }
    } else {
      title.textContent = 'Добавление товара к заказу';  
    let clientDiscount = discountGood;
    if (clientDiscount === undefined || clientDiscount === null) {
        clientDiscount = 0;
    }
            console.log('clientDiscount: ', clientDiscount);

    if (discountInput) {
        discountInput.value = clientDiscount;
    }
    if (discountTypeSelect) {
        discountTypeSelect.value = 'PERCENT';
    }
}

    calculateMaterialAmount();
    modal.style.display = 'flex'; // или .classList.add('active')
}

// ----- Расчёт суммы материала (с учётом скидки контрагента) -----
function calculateMaterialAmount() {
    let price = parseFloat(document.getElementById('material-price').value) || 0;
    const quantity = parseInt(document.getElementById('material-quantity').value) || 0;
    let discount = parseFloat(document.getElementById('material-discount').value) || 0;
    const discountType = document.getElementById('material-discount-type').value;
    // НЕ применяем window.currentGoodDiscount отдельно, так как скидка уже в поле
    let total = price * quantity;
    if (discountType === 'PERCENT') {
        total = total * (1 - discount / 100);
    } else {
        total = total - discount;
    }
    total = Math.max(total, 0);
    const amountDiv = document.getElementById('material-amount');
    if (amountDiv) amountDiv.textContent = total.toFixed(2) + ' ₽';
    return total;
}

// ----- Сохранение материала -----
async function saveMaterial() {
    const nameInput = document.getElementById('material-name');
    const priceInput = document.getElementById('material-price');
    const quantityInput = document.getElementById('material-quantity');
    const discountInput = document.getElementById('material-discount');
    const discountTypeSelect = document.getElementById('material-discount-type');
    const productId = window.selectedProductId; // должен быть установлен при выборе товара

         if (!validateMaterialForm()) return;

         
    if (!productId) {
        alert('Выберите товар через поиск или создайте новый');
        return;
    }
    const quantity = parseInt(quantityInput.value);
    if (isNaN(quantity) || quantity <= 0) {
        alert('Введите корректное количество');
        return;
    }
    const discount = parseFloat(discountInput.value) || 0;
    const discountType = discountTypeSelect.value;

    const payload = {
        productId: productId,
        quantity: quantity,
        discount: discount,
        type: discountType
    };
console.log('Saving material payload:', {
    productId,
    quantity,
    discount,
    type: discountType
});
    try {
        let url, method;
        if (currentEditingMaterialId) {
            url = `/api1/product-material/${currentEditingMaterialId}`;
            method = 'PATCH';
        } else {
            if (!currentEditingOrderId) {
                alert('Не указан заказ');
                return;
            }
            url = `/api1/product-material/${currentEditingOrderId}`;
            method = 'POST';
        }
        const response = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        document.getElementById('materialModal').classList.remove('active');
        await refreshOrderMaterials(); // обновить таблицу в форме заявки
        // Если открыта модалка просмотра заказа – обновить и её
        const orderViewModal = document.getElementById('orderViewModal');
        if (orderViewModal && orderViewModal.style.display === 'flex' && currentEditingOrderId) {
            await refreshMaterialsInOrderModal(currentEditingOrderId);
        }
        if (currentEditingOrderId) {
    await refreshOrderTotalInViewModal(currentEditingOrderId);
    await loadOrderHistory(currentOrderIdForTask);

}
    } catch (err) {
        console.error('Ошибка сохранения материала:', err);
        alert('Не удалось сохранить материал');
    }
}

// ----- Поиск товаров (модалка materialSearchModal) -----
// async function openMaterialSearchModal() {
//     const modal = document.getElementById('materialSearchModal');
//     if (!modal) return;
//     document.getElementById('materialSearchInput').value = '';
//     await loadProducts(0, '');
//     modal.style.display = 'block';  // или 'block', в зависимости от CSS
// }

// Загрузка товаров для поиска (используем ваш существующий API)
let materialSearchCurrentPage = 0;
let materialSearchPageSize = 10;      // количество товаров на странице
let materialSearchTotalPages = 0;

// Загрузка товаров с пагинацией
async function loadProducts(resetPage = true) {
    if (resetPage) materialSearchCurrentPage = 0;
    const searchName = document.getElementById('materialSearchInput')?.value.trim() || '';

    const requestBody = {
        page: materialSearchCurrentPage,
        size: materialSearchPageSize,
        sortedField: "name",
        sortDirection: "asc",
        name: searchName || null
    };

    try {
        const response = await fetch('/api3/products', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        console.log('Получены товары (пагинация):', data);

        // Определяем массив товаров (поддерживаем разные форматы ответа)
        let products = data.dtoList || data.productListDtoResponses || (Array.isArray(data) ? data : []);
        materialSearchTotalPages = data.countPage || 0;
        if (data.pageNumber !== undefined) materialSearchCurrentPage = data.pageNumber;

        renderMaterialProducts(products);
        renderMaterialPagination();
    } catch (err) {
        console.error('Ошибка загрузки товаров:', err);
        const tbody = document.getElementById('materialSearchTable');
        if (tbody) tbody.innerHTML = `<tr><td colspan="4">Ошибка загрузки: ${err.message}</td></tr>`;
    }
}

function renderMaterialProducts(products) {
    const tbody = document.getElementById('materialSearchTable');
    if (!tbody) return;
    tbody.innerHTML = '';
    if (!products.length) {
        tbody.innerHTML = `<tr><td colspan="4">Нет товаров</td></tr>`;
        return;
    }

    products.forEach(product => {
        const row = tbody.insertRow();
        row.innerHTML = `
            <td>${escapeHtml(product.name)}</td>
            <td>${product.retailPrice || 0} ₽</td>
            <td>${escapeHtml(product.unitMeasurement || '')}</td>
            <td>${product.quantity || 0}</td>
        `;
        row.addEventListener('click', () => {
            tbody.querySelectorAll('tr').forEach(r => r.classList.remove('selected'));
            row.classList.add('selected');
            window.selectedProductId = product.id;
            currentSelectedProduct = product;
        });
        row.addEventListener('dblclick', () => {
            selectProductAndClose(product);
        });
    });
}

function renderMaterialPagination() {
    const container = document.querySelector('#materialSearchModal .pagination-container');
    if (!container) return;
    container.innerHTML = '';
    if (materialSearchTotalPages <= 1) return;

    // Стрелка "Назад"
    const prevBtn = document.createElement('button');
    prevBtn.textContent = '‹';
    prevBtn.classList.add('pagination__btn', 'pagination__nav');
    if (materialSearchCurrentPage === 0) prevBtn.disabled = true;
    prevBtn.addEventListener('click', () => {
        if (materialSearchCurrentPage > 0) {
            materialSearchCurrentPage--;
            loadProducts(false);
        }
    });
    container.appendChild(prevBtn);

    // Диапазон видимых страниц (максимум 5)
    const maxVisible = 5;
    let start = Math.max(0, materialSearchCurrentPage - Math.floor(maxVisible / 2));
    let end = Math.min(materialSearchTotalPages - 1, start + maxVisible - 1);
    if (end - start + 1 < maxVisible) start = Math.max(0, end - maxVisible + 1);

    for (let i = start; i <= end; i++) {
        const btn = document.createElement('button');
        btn.textContent = i + 1;
        btn.classList.add('pagination__btn');
        if (i === materialSearchCurrentPage) btn.classList.add('active');
        btn.addEventListener('click', () => {
            materialSearchCurrentPage = i;
            loadProducts(false);
        });
        container.appendChild(btn);
    }

    // Стрелка "Вперед"
    const nextBtn = document.createElement('button');
    nextBtn.textContent = '›';
    nextBtn.classList.add('pagination__btn', 'pagination__nav');
    if (materialSearchCurrentPage === materialSearchTotalPages - 1) nextBtn.disabled = true;
    nextBtn.addEventListener('click', () => {
        if (materialSearchCurrentPage < materialSearchTotalPages - 1) {
            materialSearchCurrentPage++;
            loadProducts(false);
        }
    });
    container.appendChild(nextBtn);
}

// Открытие модалки (сброс фильтра и пагинации)
function openMaterialSearchModal() {
    const modal = document.getElementById('materialSearchModal');
    if (!modal) return;
    document.getElementById('materialSearchInput').value = '';
    materialSearchCurrentPage = 0;
    loadProducts(true);
    modal.style.display = 'block';  // или 'flex', в зависимости от CSS
}

async function refreshOrderTotalInViewModal(orderId) {
    const modal = document.getElementById('orderViewModal');
    if (!modal || modal.style.display !== 'flex') return;
    try {
        const response = await fetch(`${BACKEND_URL}/order/${orderId}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const order = await response.json();
        const totalSpan = modal.querySelector('.order-summary-card:first-child .order-summary-card__value');
        if (totalSpan && order.orderFinanceDto) {
            totalSpan.textContent = order.orderFinanceDto.amount || 0;
        }
        const paidSpan = modal.querySelectorAll('.order-summary-card .order-summary-card__value')[1];
        if (paidSpan && order.orderFinanceDto) {
            paidSpan.textContent = order.orderFinanceDto.payment || 0;
        }
        const profitSpan = modal.querySelectorAll('.order-summary-card .order-summary-card__value')[2];
        if (profitSpan && order.orderFinanceDto) {
            profitSpan.textContent = order.orderFinanceDto.grossProfit || 0;
        }
    } catch (err) {
        console.error('Ошибка обновления итога в модалке просмотра:', err);
    }
}

function selectProductAndClose(product) {
    const nameInput = document.getElementById('material-name');
    const priceInput = document.getElementById('material-price');
    if (nameInput) nameInput.value = product.name;
    if (priceInput) priceInput.value = product.retailPrice;
    window.selectedProductId = product.id;
    currentSelectedProduct = product;
    
    // 👇 Очищаем ошибки с полей
    clearError(nameInput);
    clearError(priceInput);
    
    calculateMaterialAmount();
    const searchModal = document.getElementById('materialSearchModal');
    if (searchModal) {
        searchModal.style.display = 'none';
    }
}
function bindProductFormClearEvents() {
    const nameField = document.getElementById('product-name');
    const retailField = document.getElementById('product-retail-price');
    const purchaseField = document.getElementById('product-purchase-price');
    const descField = document.getElementById('product-description');
    const unitSelect = document.getElementById('product-unit-select');

    if (nameField) nameField.addEventListener('input', () => clearError(nameField));
    if (retailField) retailField.addEventListener('input', () => clearError(retailField));
    if (purchaseField) purchaseField.addEventListener('input', () => clearError(purchaseField));
    if (descField) descField.addEventListener('input', () => clearError(descField));
    if (unitSelect) unitSelect.addEventListener('change', () => clearError(unitSelect));
}

function validateProductModalForm() {
    const modal = document.getElementById('create-order');
    if (!modal) return false;
    
    clearAllErrors(modal);
    let isValid = true;

    const nameInput = document.getElementById('product-name');
    const name = nameInput?.value.trim();
    if (!name) {
        showError(nameInput, 'Введите наименование товара');
        isValid = false;
    } else if (name.length > 120) {
        showError(nameInput, 'Наименование не должно превышать 120 символов');
        isValid = false;
    }

    const unitSelect = document.getElementById('product-unit-select');
    if (!unitSelect?.value) {
        showError(unitSelect, 'Выберите единицу измерения');
        isValid = false;
    }

    const MAX_PRICE = 10000000; // 10 млн

    const retailInput = document.getElementById('product-retail-price');
    const retailPrice = parseFloat(retailInput?.value);
    if (isNaN(retailPrice)) {
        showError(retailInput, 'Введите розничную цену');
        isValid = false;
    } else if (retailPrice < 0) {
        showError(retailInput, 'Розничная цена не может быть отрицательной');
        isValid = false;
    } else if (retailPrice > MAX_PRICE) {
        showError(retailInput, `Розничная цена не может превышать ${MAX_PRICE.toLocaleString()} ₽`);
        isValid = false;
    }

    const purchaseInput = document.getElementById('product-purchase-price');
    const purchasePrice = parseFloat(purchaseInput?.value);
    if (isNaN(purchasePrice)) {
        showError(purchaseInput, 'Введите закупочную цену');
        isValid = false;
    } else if (purchasePrice < 0) {
        showError(purchaseInput, 'Закупочная цена не может быть отрицательной');
        isValid = false;
    } else if (purchasePrice > MAX_PRICE) {
        showError(purchaseInput, `Закупочная цена не может превышать ${MAX_PRICE.toLocaleString()} ₽`);
        isValid = false;
    }

    // Дополнительно: розничная цена должна быть >= закупочной (если это требование бизнеса)
    if (!isNaN(retailPrice) && !isNaN(purchasePrice) && retailPrice < purchasePrice) {
        showError(retailInput, 'Розничная цена не может быть меньше закупочной');
        showError(purchaseInput, 'Закупочная цена не может быть больше розничной');
        isValid = false;
    }

    const description = document.getElementById('product-description')?.value || '';
    if (description.length > 600) {
        showError(document.getElementById('product-description'), 'Описание не должно превышать 600 символов');
        isValid = false;
    }

    return isValid;
}

// ----- Обновление материалов в модалке просмотра заказа (orderViewModal) -----
async function refreshMaterialsInOrderModal(orderId) {
    const materialsBody = document.querySelector('#orderViewModal .js-materials-body');
    if (!materialsBody) return;
    try {
        const response = await fetch(`${BACKEND_URL}/order/${orderId}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const order = await response.json();
        materialsBody.innerHTML = '';
        const materials = order.productMaterialsDtoList || [];
        if (materials.length === 0) {
            materialsBody.innerHTML = `<tr><td colspan="6">Нет материалов</td></tr>`;
        } else {
            materials.forEach((mat, idx) => {
                const discountDisplay = mat.discountType === 'AMOUNT' ? `${mat.discount} ₽` : `${mat.discount} %`;
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${idx + 1}</td>
                    <td>${escapeHtml(mat.productClientDto?.name || '')}</td>
                    <td>${mat.quantity || 1} ${escapeHtml(mat.productClientDto?.unitMeasurement || '')}</td>
                     <td>${formatMoney(mat.productClientDto?.retailPrice)}</td> 
                    <td>${discountDisplay}</td>
                      <td>${formatMoney(mat.amount)}
                `;
                materialsBody.appendChild(row);
            });
        }
        const materialsTotalSpan = document.querySelector('#orderViewModal .work-material-card:last-child .materials-total');
        if (materialsTotalSpan) materialsTotalSpan.textContent = formatMoney(order.sumProductMaterial);

    } catch (err) {
        console.error(err);
    }
}

// ----- Инициализация модалки материала и её элементов -----
function initMaterialModal() {
    const modal = document.getElementById('materialModal');
    if (!modal) return;
    const closeBtn = modal.querySelector('.modal__close');
    const cancelBtn = modal.querySelector('.close-material-modal');
    const saveBtn = document.getElementById('save-material-btn');
    const overlay = modal.querySelector('.modal__overlay');
    const searchBtn = document.getElementById('open-material-search');
    const createProductBtn = document.getElementById('open-create-product');
    const editProductBtn = document.getElementById('edit-product-material');

    const closeModal = () => modal.classList.remove('active');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (overlay) overlay.addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
    if (saveBtn) saveBtn.addEventListener('click', saveMaterial);
    if (searchBtn) searchBtn.addEventListener('click', openMaterialSearchModal);
 // Прямой вызов открытия модалки создания товара
    if (createProductBtn) {
        createProductBtn.addEventListener('click', () => {
            openCreateProductModal(); // должна быть определена
        });
    }
    
    // Прямой вызов открытия модалки редактирования товара
    if (editProductBtn) {
        editProductBtn.addEventListener('click', async () => {
            if (!window.selectedProductId) {
                alert('Сначала выберите товар (из поиска или из таблицы материалов)');
                return;
            }
            await openEditProductModal(window.selectedProductId);
        });
    }


  

    // Подписка на изменения в полях для пересчёта суммы
    const priceInput = document.getElementById('material-price');
    const quantityInput = document.getElementById('material-quantity');
    const discountInput = document.getElementById('material-discount');
    const discountTypeSelect = document.getElementById('material-discount-type');
    if (priceInput) priceInput.addEventListener('input', calculateMaterialAmount);
    if (quantityInput) quantityInput.addEventListener('input', calculateMaterialAmount);
    if (discountInput) discountInput.addEventListener('input', calculateMaterialAmount);
    if (discountTypeSelect) discountTypeSelect.addEventListener('change', calculateMaterialAmount);

    
}

// ----- Инициализация модалки поиска товаров -----
function initMaterialSearchModal() {
    const modal = document.getElementById('materialSearchModal');
    if (!modal) return;
    const closeBtn = modal.querySelector('.modal__close');
    const overlay = modal.querySelector('.modal__overlay');
    const closeModal = () => {
        modal.style.display = 'none';
    };
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (overlay) overlay.addEventListener('click', closeModal);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.style.display === 'flex') closeModal();
    });

    // Поиск с debounce и сбросом страницы
    const searchInput = document.getElementById('materialSearchInput');
    if (searchInput) {
        let debounceTimer;
        searchInput.addEventListener('input', () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                materialSearchCurrentPage = 0;
                loadProducts(true);
            }, 300);
        });
    }
}

// Вспомогательная функция debounce
function debounce(fn, delay) {
    let timer;
    return function(...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), delay);
    };
}



async function loadUnitMeasurements() {
    try {
        const response = await fetch('/api3/unit-measurements');
        if (!response.ok) throw new Error('Ошибка загрузки единиц');
        const units = await response.json();
        const select = document.getElementById('product-unit-select');
        if (!select) return;
        select.innerHTML = '<option value="">-- Выберите единицу --</option>';
        units.forEach(unit => {
            const option = document.createElement('option');
            option.value = unit.id;
            option.textContent = unit.name;
            select.appendChild(option);
        });
    } catch (err) {
        console.error(err);
    }
}

// Отрисовка combobox единиц измерения
function renderUnitCombobox(units) {
    const list = document.getElementById('product-unit-list');
    if (!list) return;
    list.innerHTML = '';
    units.forEach(unit => {
        const div = document.createElement('div');
        div.classList.add('combobox__item');
        div.textContent = unit.name;
        div.dataset.id = unit.id;
        div.addEventListener('click', () => {
            const input = document.getElementById('product-unit-input');
            if (input) {
                input.value = unit.name;
                input.dataset.unitId = unit.id;
                 clearError(input); 
            }
            list.style.display = 'none';
        });
        list.appendChild(div);
    });
}

// Открытие модалки создания товара
function openCreateProductModal() {
      console.log('openCreateProductModal вызвана');

       currentProductId = null;
    clearProductForm();
    const modal = document.getElementById('create-order');
    clearAllErrors(modal); 
        loadUnitMeasurements();

    const title = modal.querySelector('.modal__title');
    if (title) title.textContent = 'Добавление товара';
    modal.style.display = 'flex';
}

// Открытие модалки редактирования товара по ID
async function openEditProductModal(productId) {
      console.log('openEditProductModal вызвана, productId =', productId);

    const modal = document.getElementById('create-order');
    
    if (!productId) {
        alert('Не указан ID товара');
        return;
    }
    
    clearAllErrors(modal); 
    await loadUnitMeasurements(); 
    const title = modal.querySelector('.modal__title');
    
    try {
        const response = await fetch(`/api3/product/${productId}`);
        if (!response.ok) {
            if (response.status === 404) {
                throw new Error('Товар не найден (возможно, был удалён)');
            }
            throw new Error(`HTTP ${response.status}`);
        }
        
        const product = await response.json();
        
        // Устанавливаем текущий ID и глобальную переменную
        currentProductId = productId;
        window.selectedProductId = productId;
        
        // Заголовок
        if (title) title.textContent = 'Редактирование товара';
        // Заполнение формы
        document.getElementById('product-name').value = product.name || '';
        document.getElementById('product-retail-price').value = product.retailPrice || '';
        document.getElementById('product-purchase-price').value = product.purchasePrice || '';
        document.getElementById('product-description').value = product.description || '';
   if (product.unitMeasurementResponseDto) {
    const unitSelect = document.getElementById('product-unit-select');
    if (unitSelect) unitSelect.value = product.unitMeasurementResponseDto.id;
}
        // Изображение (опционально)
        const imageListDiv = document.getElementById('order-image-list');
        if (imageListDiv && product.imageProductResponseDto) {
            imageListDiv.innerHTML = `<div>Текущее изображение: ${product.imageProductResponseDto.fileName}</div>`;
        } else if (imageListDiv) {
            imageListDiv.innerHTML = '';
        }
        document.getElementById('create-order').style.display = 'flex';
    } catch (err) {
        console.error('Ошибка загрузки товара:', err);
        alert(err.message || 'Не удалось загрузить товар');
        
        // Сброс глобального ID, так как продукт не существует
        window.selectedProductId = null;
        currentProductId = null;
        
        // Очищаем поле наименования в модалке материала, если она открыта
        const materialModal = document.getElementById('materialModal');
        if (materialModal && materialModal.classList.contains('active')) {
            document.getElementById('material-name').value = '';
            document.getElementById('material-price').value = '';
            // Можно также показать ошибку рядом с полем
            showError(document.getElementById('material-name'), 'Выбранный товар недоступен');
        }
        
        // Закрываем модалку товара, если она вдруг открылась (хотя мы её не открывали)
        modal.style.display = 'none';
    }
}

// Очистка формы товара
function clearProductForm() {
    document.getElementById('product-name').value = '';
    document.getElementById('product-retail-price').value = '';
    document.getElementById('product-purchase-price').value = '';
    document.getElementById('product-description').value = '';
      const unitSelect = document.getElementById('product-unit-select');
    if (unitSelect) unitSelect.value = '';
    document.getElementById('order-image-list').innerHTML = '';
    document.getElementById('order-image-upload').value = '';
}

// Сохранение товара (создание или обновление)
async function saveProduct() {
    if (!validateProductModalForm()) return;
    const name = document.getElementById('product-name').value.trim();
        const unitSelect = document.getElementById('product-unit-select');

const unitId = unitSelect?.value;  
  const retailPrice = parseFloat(document.getElementById('product-retail-price').value);
    const purchasePrice = parseFloat(document.getElementById('product-purchase-price').value);
    const description = document.getElementById('product-description').value;


    if (!name) {
        alert('Введите наименование товара');
        return;
    }
    if (!unitId) {
        alert('Выберите единицу измерения');
        return;
    }
    if (isNaN(retailPrice) || retailPrice < 0) {
        alert('Введите корректную розничную цену');
        return;
    }
    if (isNaN(purchasePrice) || purchasePrice < 0) {
        alert('Введите корректную закупочную цену');
        return;
    }

    const productData = {
        name: name,
        unitMeasurementRequestDto: { id: parseInt(unitId) },
        retailPrice: retailPrice,
        purchasePrice: purchasePrice,
        description: description
    };

    const url = currentProductId
        ? `/api3/product/${currentProductId}`
        : '/api3/product';
    const method = currentProductId ? 'PUT' : 'POST';

    let body;
    let headers = {};

    if (currentProductId) {
        body = JSON.stringify(productData);
        headers['Content-Type'] = 'application/json';
    } else {
        const formData = new FormData();
        const createData = {
            ...productData        };
        formData.append('requestDto', new Blob([JSON.stringify(createData)], { type: 'application/json' }));
        const fileInput = document.getElementById('order-image-upload');
        if (fileInput && fileInput.files.length > 0) {
            for (let i = 0; i < fileInput.files.length; i++) {
                formData.append('files', fileInput.files[i]);
            }
        }
        body = formData;
    }

    try {
        const response = await fetch(url, {
            method: method,
            headers: headers,
            body: body
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        // Обработка ответа для получения ID созданного товара
        console.log('saveProduct: currentProductId =', currentProductId);

        if (method === 'POST') {
            const responseText = await response.text();
            const newId = parseInt(responseText.trim(), 10); 
            if (isNaN(newId)) throw new Error('Не получен ID товара');
            window.selectedProductId = newId;
            currentProductId = newId;
        } else {
            window.selectedProductId = currentProductId;
                console.log('saveProduct PUT: set window.selectedProductId to', window.selectedProductId);

        }

        alert(method === 'POST' ? 'Товар создан' : 'Товар обновлён');

        // Закрыть модалку товара
        document.getElementById('create-order').style.display = 'none';

        // Обновить поисковую таблицу товаров, если она открыта
        const searchModal = document.getElementById('materialSearchModal');
        if (searchModal && searchModal.style.display === 'flex') {
            const searchInput = document.getElementById('materialSearchInput');
            await loadProducts(0, searchInput?.value || '');
        }

        // Если модалка материала активна и выбран тот же товар – обновить поля
    // Если модалка материала активна и выбран тот же товар – обновить поля
const materialModal = document.getElementById('materialModal');
if (materialModal && materialModal.style.display === 'flex' && window.selectedProductId) {
    // Сохраняем текущие значения скидки и типа, чтобы они не сбросились
    const discountValue = document.getElementById('material-discount').value;
    const discountType = document.getElementById('material-discount-type').value;
    
    const productRes = await fetch(`/api3/product/${window.selectedProductId}`);
    if (productRes.ok) {
        const updatedProduct = await productRes.json();
        document.getElementById('material-name').value = updatedProduct.name;
        document.getElementById('material-price').value = updatedProduct.retailPrice;
        window.selectedProductId = updatedProduct.id;
        
        // Восстанавливаем скидку
        document.getElementById('material-discount').value = discountValue;
        document.getElementById('material-discount-type').value = discountType;
        
        calculateMaterialAmount();
    }
}
    } catch (err) {
        console.error('Ошибка сохранения товара:', err);
        alert('Не удалось сохранить товар');
    }
}

// Показ/очистка ошибок для полей материала (используем те же функции showError/clearError)
function validateMaterialForm() {
    let isValid = true;
    const modal = document.getElementById('materialModal');
    clearAllErrors(modal); // очищаем старые ошибки

    // 1. Выбран ли товар (productId)
    const productId = window.selectedProductId;
    if (!productId) {
        const nameInput = document.getElementById('material-name');
        showError(nameInput, 'Выберите товар из списка');
        isValid = false;
    }

    // 2. Цена (должна быть > 0)
    const price = parseFloat(document.getElementById('material-price').value);
    if (isNaN(price) || price <= 0) {
        showError(document.getElementById('material-price'), 'Цена должна быть положительным числом');
        isValid = false;
    }

    // 3. Количество: целое, от 1 до 999 (согласно @Max(999))
    const quantity = parseInt(document.getElementById('material-quantity').value);
    if (isNaN(quantity) || quantity <= 0 || !Number.isInteger(quantity)) {
        showError(document.getElementById('material-quantity'), 'Количество должно быть целым положительным числом');
        isValid = false;
    } else if (quantity > 999) {
        showError(document.getElementById('material-quantity'), 'Количество не может превышать 999');
        isValid = false;
    }

    // 4. Скидка (неотрицательная)
    const discount = parseFloat(document.getElementById('material-discount').value);
    if (!isNaN(discount) && discount < 0) {
        showError(document.getElementById('material-discount'), 'Скидка не может быть отрицательной');
        isValid = false;
    }

    return isValid;
}

function bindMaterialValidationEvents() {
    const fields = ['material-price', 'material-quantity', 'material-discount'];
    fields.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', () => clearError(el));
        }
    });
    // Для поля выбора товара – при нажатии на кнопку поиска или при выборе из таблицы
    const searchBtn = document.getElementById('open-material-search');
    if (searchBtn) {
        searchBtn.addEventListener('click', () => {
            const nameInput = document.getElementById('material-name');
            clearError(nameInput);
        });
    }
}
// Вызвать при инициализации (например, в initMaterialModal)

// Инициализация модалки товара
function initProductModal() {
    const modal = document.getElementById('create-order');
    if (!modal) return;
    const closeBtn = modal.querySelector('#close-product-modal');
    const overlay = modal.querySelector('.modal__overlay');
    const saveBtn = document.getElementById('save-product-btn');
    const openCreateBtn = document.getElementById('open-create-product');

    const closeModal = () => modal.style.display = 'none';
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    if (overlay) overlay.addEventListener('click', closeModal);
    if (saveBtn) saveBtn.addEventListener('click', saveProduct);
    if (openCreateBtn) openCreateBtn.addEventListener('click', openCreateProductModal);


    // Загружаем единицы измерения один раз
    loadUnitMeasurements();

    // Настройка combobox
    // const comboboxInput = document.getElementById('product-unit-input');
    // const comboboxList = document.getElementById('product-unit-list');
    // if (comboboxInput && comboboxList) {
    //     comboboxInput.addEventListener('click', () => {
    //         comboboxList.style.display = comboboxList.style.display === 'block' ? 'none' : 'block';
    //     });
    //     document.addEventListener('click', (e) => {
    //         if (!comboboxInput.contains(e.target) && !comboboxList.contains(e.target)) {
    //             comboboxList.style.display = 'none';
    //         }
    //     });
    //     // Поиск в combobox (опционально)
    //     comboboxInput.addEventListener('input', () => {
    //         const val = comboboxInput.value.toLowerCase();
    //         const items = comboboxList.querySelectorAll('.combobox__item');
    //         items.forEach(item => {
    //             item.style.display = item.textContent.toLowerCase().includes(val) ? 'block' : 'none';
    //         });
    //     });
    // }

    // Очистка ошибок при вводе
const nameField = document.getElementById('product-name');
const retailField = document.getElementById('product-retail-price');
const purchaseField = document.getElementById('product-purchase-price');
const descField = document.getElementById('product-description');
const unitInput = document.getElementById('product-unit-input');

if (nameField) nameField.addEventListener('input', () => clearError(nameField));
if (retailField) retailField.addEventListener('input', () => clearError(retailField));
if (purchaseField) purchaseField.addEventListener('input', () => clearError(purchaseField));
if (descField) descField.addEventListener('input', () => clearError(descField));

// Очистка ошибки при выборе единицы измерения
const unitList = document.getElementById('product-unit-list');
if (unitList) {
    unitList.addEventListener('click', (e) => {
        const item = e.target.closest('.combobox__item');
        if (item) clearError(unitInput);
    });
}

    bindMaterialValidationEvents();
    bindProductFormClearEvents();
}



//декаративное типо нажатие кнопуи и тд


    document.querySelector('#orderViewModal .modal__overlay').addEventListener('click', () => {
      document.getElementById('orderViewModal').style.display = 'none';
    });

    // Находим кнопку закрытия и модальное окно
    const openBtn = document.getElementById('open-request');
    const modal = document.getElementById('create-request');
    const closeBtn = modal.querySelector('.modal__close');
    const overlay = modal.querySelector('.modal__overlay');

    // открыть модалку
    openBtn.addEventListener('click', () => {
      modal.style.display = 'block';
    });

    // закрыть по кнопке ✕ 
    closeBtn.addEventListener('click', () => {
      modal.style.display = 'none';
    });

    // закрыть по клику на overlay
    overlay.addEventListener('click', () => {
      modal.style.display = 'none';
    });

    const openWorkBtn = document.getElementById('open-work-modal');
    const workModal = document.getElementById('workModal');

    if (openWorkBtn && workModal) {
      openWorkBtn.addEventListener('click', () => {
        workModal.style.display = 'block';
      });
    }
    workModal.querySelectorAll('.modal__close, .modal__overlay').forEach(el => {
      el.addEventListener('click', () => {
        workModal.style.display = 'none';
      });
    });

    const openSearchBtn = document.getElementById('open-work-search');
    const workSearchModal = document.getElementById('workSearchModal');

    if (openSearchBtn && workSearchModal) {

      openSearchBtn.addEventListener('click', () => {
        workSearchModal.style.display = 'block';
      });

      workSearchModal.querySelectorAll('.modal__close, .modal__overlay, .close-work-search').forEach(el => {
        el.addEventListener('click', () => {
          workSearchModal.style.display = 'none';
        });
      });

    }


    const openCreateWorkBtn = document.getElementById('open-create-work');
    const createWorkModal = document.getElementById('createWorkModal');

    if (openCreateWorkBtn && createWorkModal) {

      openCreateWorkBtn.addEventListener('click', () => {
        createWorkModal.style.display = 'block';
      });

      createWorkModal.querySelectorAll('.modal__close, .modal__overlay, .close-create-work').forEach(el => {
        el.addEventListener('click', () => {
          createWorkModal.style.display = 'none';
        });
      });

    }


    const openDirectionBtn = document.getElementById('open-direction-modal');
    const directionModal = document.getElementById('directionModal');
    const saveDirectionBtn = document.getElementById('save-direction');

    const directionInput = document.getElementById('direction-input');
    const newDirectionInput = document.getElementById('new-direction-input');

    // открыть
    if (openDirectionBtn && directionModal) {
      openDirectionBtn.addEventListener('click', () => {
        directionModal.style.display = 'block';
      });
    }

    // закрытие
    directionModal.querySelectorAll('.modal__close, .modal__overlay, .close-direction-modal').forEach(el => {
      el.addEventListener('click', () => {
        directionModal.style.display = 'none';
      });
    });

    // сохранить направление
    if (saveDirectionBtn) {
      saveDirectionBtn.addEventListener('click', () => {

        const value = newDirectionInput.value.trim();

        if (value !== '') {
          directionInput.value = value; // вставляем в поле
          directionModal.style.display = 'none';
          newDirectionInput.value = ''; // очистка
        }
      });
    }



    const openMaterialBtn = document.getElementById('open-material-modal');
    const materialModal = document.getElementById('materialModal');

    if (openMaterialBtn && materialModal) {

      openMaterialBtn.addEventListener('click', () => {
        materialModal.style.display = 'block';
      });

      materialModal.querySelectorAll('.modal__close, .modal__overlay, .close-material-modal').forEach(el => {
        el.addEventListener('click', () => {
          materialModal.style.display = 'none';
        });
      });

    }


    const openMaterialSearchBtn = document.getElementById('open-material-search');
    const materialSearchModal = document.getElementById('materialSearchModal');
    const materialSearchInput = document.getElementById('materialSearchInput');
    const materialSearchTable = document.getElementById('materialSearchTable');

    // поле наименования из предыдущей формы
    const materialNameInput = document.querySelector('#materialModal .form-section input');

    // открытие модалки
    openMaterialSearchBtn.addEventListener('click', () => {
      materialSearchModal.style.display = 'block';
      materialSearchInput.value = '';
      filterMaterialRows('');
    });

    // закрытие модалки
    materialSearchModal.querySelectorAll('.modal__close, .modal__overlay').forEach(el => {
      el.addEventListener('click', () => {
        materialSearchModal.style.display = 'none';
      });
    });

    // фильтрация таблицы по вводу
    materialSearchInput.addEventListener('input', () => {
      filterMaterialRows(materialSearchInput.value);
    });

    function filterMaterialRows(query) {
      const rows = materialSearchTable.querySelectorAll('tr');
      rows.forEach(row => {
        const name = row.cells[0].textContent.toLowerCase();
        row.style.display = name.includes(query.toLowerCase()) ? '' : 'none';
      });
    }

    // выбор элемента по двойному клику
    materialSearchTable.querySelectorAll('tr').forEach(row => {
      row.addEventListener('dblclick', () => {
        const selectedName = row.cells[0].textContent;
        materialNameInput.value = selectedName;
        materialSearchModal.style.display = 'none';
      });
    });




    document.addEventListener("DOMContentLoaded", () => {
      initMaterialModal();
initMaterialSearchModal();
initProductModal()
 initContractModal();
document.getElementById('open-material-modal')?.addEventListener('click', () => openMaterialModal());

      const editClientBtn = document.getElementById('edit-client-modal');
if (editClientBtn) {
    editClientBtn.addEventListener('click', () => {
        const clientId = document.getElementById('client-name')?.dataset.clientId;
        if (clientId) {
            openEditClientModal(clientId);
        } else {
            alert('Сначала выберите клиента из списка');
        }
    });
}

const saveButtons = document.querySelectorAll('#create-client .btn--primary:not(.js-ignore-save)');
saveButtons.forEach(btn => {
    const newBtn = btn.cloneNode(true);
    btn.parentNode.replaceChild(newBtn, btn);
    newBtn.addEventListener('click', saveClient);
});


document.getElementById('open-client-modal').addEventListener('click', () => {
    currentEditingClientId = null;
    const modal = document.getElementById('create-client');
     const title = modal.querySelector('.modal__title');
    if (title) title.textContent = 'Добавление нового контрагента';
    // очистить все поля (можно написать отдельную функцию resetClientForm)
    resetClientForm();
    clearAllErrors(modal);
    modal.classList.add('active');
});

      // ===== Функция инициализации вкладок для конкретной модалки =====
      function initModalTabs(modal) {
        const tabs = modal.querySelectorAll(".modal-tabs__tab");
        const contents = modal.querySelectorAll(".modal-tab");

        tabs.forEach(tab => {
          tab.addEventListener("click", () => {
            // Снимаем активные классы только внутри этой модалки
            tabs.forEach(t => t.classList.remove("modal-tabs__tab--active"));
            contents.forEach(c => c.classList.remove("tab-content--active"));

            // Активируем выбранную вкладку
            tab.classList.add("modal-tabs__tab--active");
            const targetId = tab.dataset.tab;
            if (!targetId) return;
            const content = modal.querySelector(`#${targetId}`);
            if (content) content.classList.add("tab-content--active");
          });
        });
      }

      // ===== Функция открытия/закрытия модалки =====
      function initModal(modal, openBtns) {
        if (!modal) return;

        const closeBtns = modal.querySelectorAll(".modal__close, .close-modal");
        const overlay = modal.querySelector(".modal__overlay");

        // Открытие
        openBtns.forEach(btn => {
          if (!btn) return;
          btn.addEventListener("click", () => modal.classList.add("active"));
        });

        // Закрытие
        [...closeBtns, overlay].forEach(el => {
          if (!el) return;
          el.addEventListener("click", () => modal.classList.remove("active"));
        });

        // Вкладки
        initModalTabs(modal);

        // Внутри обработчика клика по orderViewModal (или в initModal)
const editOrderBtn = modal.querySelector('.modal-tabs__actions .btn.btn--small');
if (editOrderBtn && editOrderBtn.textContent.trim() === 'Редактировать заказ') {
    editOrderBtn.addEventListener('click', () => {
        const orderId = currentOrderIdForTask; // эта переменная устанавливается в openOrderModal
        if (orderId) openEditRequestModal(orderId);
    });
}
      }

      // ===== Инициализация конкретной модалки Order View =====
      const orderViewModal = document.getElementById("orderViewModal");
      if (orderViewModal) {
        initModal(orderViewModal, [
          document.getElementById("open-order-view-btn") // сюда кнопка открытия твоей модалки
        ]);
      }
    });


    function validateDirectionForm() {
    const modal = document.getElementById('directionModal');
    if (!modal) return false;
    clearAllErrors(modal);
    let isValid = true;

    const nameInput = document.getElementById('new-direction-input');
    const name = nameInput?.value.trim();
    if (!name) {
        showError(nameInput, 'Введите наименование направления');
        isValid = false;
    } else if (name.length > 100) {
        showError(nameInput, 'Наименование не должно превышать 100 символов');
        isValid = false;
    }

    return isValid;
}

function validateWorkCreateForm() {
    const modal = document.getElementById('createWorkModal');
    if (!modal) return false;
    clearAllErrors(modal);
    let isValid = true;

    // Наименование работы (обязательно, макс 100)
    const nameInput = document.getElementById('new-work-name');
    const name = nameInput?.value.trim();
    if (!name) {
        showError(nameInput, 'Введите наименование работы');
        isValid = false;
    } else if (name.length > 100) {
        showError(nameInput, 'Наименование не должно превышать 100 символов');
        isValid = false;
    }

    // Направление (выбрано)
    const directionTrigger = document.querySelector('#direction-dropdown-new .dropdown__trigger');
    const directionId = directionTrigger?.dataset.id; // предполагаем, что при выборе сохраняем dataset.id
    if (!directionId) {
        showError(directionTrigger, 'Выберите направление');
        isValid = false;
    }

    // Себестоимость (цена) > 0, не более 10 цифр целой части, 2 знака после запятой
    const priceInput = document.getElementById('new-work-price');
    const price = parseFloat(priceInput?.value);
    if (isNaN(price) || price <= 0) {
        showError(priceInput, 'Цена должна быть положительным числом');
        isValid = false;
    } else if (price >= 100000000) { // 10^10 (10 миллиардов) – ограничение integer digits 10
        showError(priceInput, 'Цена не может превышать 9 999 999 9.99');
        isValid = false;
    } else if (priceInput?.value.includes('.') && priceInput.value.split('.')[1]?.length > 2) {
        showError(priceInput, 'Цена может содержать не более 2 знаков после запятой');
        isValid = false;
    }

    return isValid;
}

function bindDirectionValidationEvents() {
    const nameInput = document.getElementById('new-direction-input');
    if (nameInput) {
        nameInput.addEventListener('input', () => clearError(nameInput));
    }
}

function bindWorkCreateValidationEvents() {
    const nameInput = document.getElementById('new-work-name');
    const priceInput = document.getElementById('new-work-price');
    const directionTrigger = document.querySelector('#direction-dropdown-new .dropdown__trigger');
    const directionMenu = document.querySelector('#direction-menu-new');

    if (nameInput) nameInput.addEventListener('input', () => clearError(nameInput));
    if (priceInput) priceInput.addEventListener('input', () => clearError(priceInput));

    // Очистка ошибки при выборе направления
    if (directionMenu) {
        directionMenu.addEventListener('click', (e) => {
            const item = e.target.closest('.dropdown__item');
            if (item && directionTrigger) {
                clearError(directionTrigger);
            }
        });
    }
}



    function closeOrderModal(e) {
      e.stopPropagation();
      document.getElementById("create-order").classList.remove("active");
    }
    document.addEventListener("DOMContentLoaded", () => {
document.getElementById('delete-work-btn')?.addEventListener('click', deleteSelectedWork);
document.getElementById('delete-material-btn')?.addEventListener('click', deleteSelectedMaterial);
      // ===== Функция инициализации вкладок для конкретной модалки =====
      function initModalTabs(modal) {
        const tabs = modal.querySelectorAll(".modal-tabs__tab");
        const contents = modal.querySelectorAll(".modal-tab");

        tabs.forEach(tab => {
          tab.addEventListener("click", () => {
            // Убираем активные классы только внутри этой модалки
            tabs.forEach(t => t.classList.remove("modal-tabs__tab--active"));
            contents.forEach(c => c.classList.remove("tab-content--active"));

            // Делаем активной выбранную вкладку и её контент
            tab.classList.add("modal-tabs__tab--active");
            const targetId = tab.dataset.tab;
            if (!targetId) return;
            const content = modal.querySelector(`#${targetId}`);
            if (content) content.classList.add("tab-content--active");
          });
        });
      }

      // ===== Функция открытия/закрытия модалки =====
      function initModal(modal, openBtns) {
        if (!modal) return;

        const closeBtns = modal.querySelectorAll(".modal__close, .close-modal");
        const overlay = modal.querySelector(".modal__overlay");

        // Открытие модалки
        openBtns.forEach(btn => {
          if (!btn) return;
          btn.addEventListener("click", () => modal.classList.add("active"));
        });

        // Закрытие модалки
        [...closeBtns, overlay].forEach(el => {
          if (!el) return;
          el.addEventListener("click", () => modal.classList.remove("active"));
        });

        // Инициализация вкладок внутри этой модалки
        initModalTabs(modal);
      }

      // ===== Инициализация всех модалок =====
      const modalsConfig = [
        { modalId: "create-client", openBtns: [document.getElementById("open-client-modal")] },
        { modalId: "create-contract", openBtns: [document.getElementById("open-contract-btn")] },
        { modalId: "create-request", openBtns: [] },
        { modalId: "create-order", openBtns: [document.getElementById("open-create-order")] },
        { modalId: "orderViewModal", openBtns: [] }
        // сюда можно добавлять новые модалки
      ];

      modalsConfig.forEach(cfg => {
        const modal = document.getElementById(cfg.modalId);
        if (modal) initModal(modal, cfg.openBtns);
      });


      const productModal = document.getElementById("create-order");
      if (productModal) {
        initModal(productModal, [
          document.getElementById("edit-product"),
          document.getElementById("open-create-product")
        ]);

        // Работа с изображениями
        const imageUpload = productModal.querySelector("#order-image-upload");
        const imageList = productModal.querySelector("#order-image-list");

        imageUpload.addEventListener("change", function () {
          Array.from(this.files).forEach(file => {
            const reader = new FileReader();
            reader.onload = e => {
              const div = document.createElement("div");
              div.className = "image-item";
              div.innerHTML = `<img src="${e.target.result}" alt="${file.name}">
                           <button class="delete-image">✕</button>`;
              div.querySelector(".delete-image").addEventListener("click", () => div.remove());
              imageList.appendChild(div);
            };
            reader.readAsDataURL(file);
          });
          this.value = "";
        });
      }


    });


    document.addEventListener("DOMContentLoaded", () => {

      const orderViewModal = document.getElementById("orderViewModal");
      const createRequestModal = document.getElementById("create-request");
    //   const paymentModal = document.getElementById("paymentModal");

    //   if (!orderViewModal || !createRequestModal || !paymentModal) return;

    //   // =========================
    //   // 📌 ОТКРЫТИЕ PAYMENT MODAL
    //   // =========================
  

    //   // =========================
    //   // 📌 ЗАКРЫТИЕ PAYMENT MODAL
    //   // =========================
    //   paymentModal.addEventListener("click", (e) => {
    //     if (
    //       e.target.closest(".modal__close") ||
    //       e.target.closest("#cancel-payment") ||
    //       e.target.closest(".modal-order__overlay")
    //     ) {
    //       paymentModal.classList.remove("active");
    //     }
    //   });

      // =========================
      // 📌 ЛОГИКА ПЛАТЕЖА
      // =========================
      const sumInput = paymentModal.querySelector('input[type="number"]');
      const commentTextarea = paymentModal.querySelector('textarea');
      const paymentBtns = paymentModal.querySelectorAll('.payment-btn');
      const changeDateSpan = paymentModal.querySelector('#change-payment-date');
      const paymentDateForm = paymentModal.querySelector('#payment-date-form');
      const paymentDateInput = paymentModal.querySelector('#payment-date-input');

      function resetPaymentForm() {
        if (sumInput) sumInput.value = '';
        if (commentTextarea) commentTextarea.value = '';

        paymentBtns.forEach(btn => btn.classList.remove('active'));
        if (paymentBtns[0]) paymentBtns[0].classList.add('active');

        if (paymentDateForm) paymentDateForm.style.display = 'none';
        if (paymentDateInput) paymentDateInput.value = '';
      }

      // переключение способа оплаты
      paymentBtns.forEach(btn => {
        btn.addEventListener("click", function () {
          paymentBtns.forEach(b => b.classList.remove("active"));
          this.classList.add("active");
        });
      });

      // показать/скрыть дату
      if (changeDateSpan) {
        changeDateSpan.addEventListener("click", () => {
          const isVisible = paymentDateForm.style.display === "block";
          paymentDateForm.style.display = isVisible ? "none" : "block";

          if (!isVisible && !paymentDateInput.value) {
            const now = new Date();
            paymentDateInput.value = now.toISOString().slice(0, 16);
          }
        });
      }



      // =========================
      // 📌 ORDER MODAL
      // =========================

      document.querySelectorAll('.table__body .table__row').forEach(row => {
        row.addEventListener('dblclick', () => {
          orderViewModal.style.display = 'block';
        });
      });

      const closeOrderBtns = orderViewModal.querySelectorAll('.modal__close');
      const overlayOrder = orderViewModal.querySelector('.modal__overlay');

      [...closeOrderBtns, overlayOrder].forEach(el => {
        if (!el) return;
        el.addEventListener('click', () => {
          orderViewModal.style.display = 'none';
        });
      });

      // вкладки
      const tabs = orderViewModal.querySelectorAll(".modal-tabs__tab");
      const contents = orderViewModal.querySelectorAll(".modal-tab");

      tabs.forEach(tab => {
        tab.addEventListener("click", () => {
          tabs.forEach(t => t.classList.remove("modal-tabs__tab--active"));
          contents.forEach(c => c.classList.remove("tab-content--active"));

          tab.classList.add("modal-tabs__tab--active");

          const targetId = tab.dataset.tab;
          const content = orderViewModal.querySelector(`#${targetId}`);
          if (content) content.classList.add("tab-content--active");
        });
      });

      // =========================
      // 📌 CREATE REQUEST MODAL
      // =========================

      const editBtns = orderViewModal.querySelectorAll(".btn.btn--small");

      editBtns.forEach(btn => {
        if (btn.textContent.trim() === "Редактировать заказ") {
          btn.addEventListener("click", () => {
            createRequestModal.style.display = 'block';
            createRequestModal.style.zIndex = 1001;
          });
        }
      });

      const closeCreateBtns = createRequestModal.querySelectorAll('.modal__close, .close-request');
      const overlayCreate = createRequestModal.querySelector('.modal__overlay');

      [...closeCreateBtns, overlayCreate].forEach(el => {
        if (!el) return;
        el.addEventListener('click', () => {
          createRequestModal.style.display = 'none';
        });
      });

    });


document.addEventListener("DOMContentLoaded", () => {
    const paymentModal = document.getElementById("paymentModal");
    const openPaymentBtn = document.querySelector(".open-payment-modal");
    if (openPaymentBtn) {
        openPaymentBtn.addEventListener("click", () => {
                console.log('currentEditingOrderId =', currentEditingOrderId);

            if (currentEditingOrderId) {
                openAddPaymentModal(currentEditingOrderId);
            } else {
                alert("Не выбран заказ");
            }
        });
    }
    // Закрытие модалки через крестик, оверлей, кнопку "Отмена"
    const closeElements = [".modal__close", "#cancel-payment", ".modal-order__overlay"];
    closeElements.forEach(sel => {
        document.querySelectorAll(sel).forEach(el => {
            el.addEventListener("click", () => {
                closePaymentModal();
            });
        });
    });
});




    document.addEventListener("DOMContentLoaded", () => {
      const singleSelects = document.querySelectorAll('.dropdown.single-select');

      singleSelects.forEach(dropdown => {
        const trigger = dropdown.querySelector('.dropdown__trigger');
        const menu = dropdown.querySelector('.dropdown__menu');
        const searchInput = dropdown.querySelector('.dropdown__search');
        const items = dropdown.querySelectorAll('.dropdown__item');

        if (!trigger || !menu) return;

        // показать/скрыть меню
        trigger.addEventListener('click', (e) => {
          e.stopPropagation();
          menu.style.display = (menu.style.display === 'block') ? 'none' : 'block';
          if (searchInput) {
            searchInput.value = '';
            items.forEach(i => i.style.display = 'block');
            searchInput.focus();
          }
        });

        // клик вне закрывает меню
        document.addEventListener('click', (e) => {
          if (!dropdown.contains(e.target)) {
            menu.style.display = 'none';
          }
        });

        // поиск по ФИО
        if (searchInput) {
          searchInput.addEventListener('input', () => {
            const value = searchInput.value.toLowerCase();
            items.forEach(item => {
              item.style.display = item.textContent.toLowerCase().includes(value) ? 'block' : 'none';
            });
          });
        }

        // выбор одного элемента
        items.forEach(item => {
          item.addEventListener('click', () => {
            trigger.textContent = item.textContent; // вставляем выбранное значение
            menu.style.display = 'none'; // закрываем меню
          });
        });
      });

        const links = document.querySelectorAll(".menu__item a");
  const current = window.location.pathname;
  links.forEach(link => {
    if (current.includes(link.getAttribute("href"))) {
      link.parentElement.classList.add("menu__item--active");
    }
  });

    });

    


    async function loadOrderHistory(orderId) {
    try {
        const response = await fetch(`/api1/order/${orderId}/history`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const history = await response.json();
        renderHistory(history);
    } catch (err) {
        console.error('Ошибка загрузки истории:', err);
        const tbody = document.querySelector('#history-tab .js-history-body');
        if (tbody) tbody.innerHTML = '<tr><td colspan="3">Ошибка загрузки</td></tr>';
    }
}

function renderHistory(history) {
    const tbody = document.querySelector('#history-tab .js-history-body');
    if (!tbody) return;
    tbody.innerHTML = '';
    if (!history.length) {
        tbody.innerHTML = '<tr><td colspan="3">Нет записей</td></tr>';
        return;
    }
    history.forEach(entry => {
        const row = document.createElement('tr');
        row.innerHTML = `
    <td>${new Date(entry.dateTime).toLocaleString()}</td>
            <td>${escapeHtml(entry.employeeName)}</td>
            <td>${escapeHtml(entry.actionText)}</td>
        `;
        tbody.appendChild(row);
    });
}
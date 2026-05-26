const BACKEND_URL = '/api2';
let currentEditTaskId = null;
let allEmployeesForForm = [];

let tasksCurrentPage = 0;   // текущая страница (0-индекс) – уже есть в currentFilters.page
let tasksPageSize = 10;     // количество задач на странице – уже есть в currentFilters.size
let tasksTotalPages = 0; 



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
 
    if (isMaster()) {
    const createTaskBtn = document.getElementById('open-create-task');
    if (createTaskBtn) createTaskBtn.style.display = 'none';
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

function setTaskFormFieldsDisabled(disabled) {
    const modal = document.getElementById('create-task');
    if (!modal) return;
    const fields = modal.querySelectorAll('input, select, textarea, .combobox__input');
    fields.forEach(field => {
        if (field.closest('.form-actions')) return;
        if (field.id === 'closeTaskModal') return;
        if (field.closest('.modal__close')) return;
        field.disabled = disabled;
    });
    const dropdowns = modal.querySelectorAll('.dropdown');
    dropdowns.forEach(dd => {
        if (disabled) {
            dd.style.pointerEvents = 'none';
            dd.style.opacity = '0.6';
        } else {
            dd.style.pointerEvents = '';
            dd.style.opacity = '';
        }
    });
}

function clearTaskFormFields() {
    const modal = document.getElementById('create-task');
    if (!modal) return;
    
    // Сброс заголовка
    modal.querySelector('.modal__title').textContent = 'Создание задачи';
    
    // Сброс текстовых полей, select, textarea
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
    
    // Сброс статуса
    const statusSelect = document.getElementById('taskStatus');
    if (statusSelect) {
        statusSelect.value = '';
        statusSelect.disabled = false;
        const statusContainer = statusSelect.closest('.form-section');
        if (statusContainer) statusContainer.style.opacity = '';
    }
    
    // Сброс кнопки сохранения
    const saveBtn = document.getElementById('saveTaskBtn');
    if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.title = '';
    }
    
    // Разблокировка всех полей и снятие стилей dropdown
    modal.querySelectorAll('input, select, textarea, .combobox__input').forEach(f => {
        if (f.id !== 'closeTaskModal') f.disabled = false;
    });
    modal.querySelectorAll('.dropdown').forEach(dd => {
        dd.style.pointerEvents = '';
        dd.style.opacity = '';
    });
    
    // Очистка ошибок
    clearAllErrors(modal);
}
function resetTaskForm() {
    currentEditTaskId = null;
    clearTaskFormFields();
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


// ----- Загрузка данных -----
async function fetchStatuses() {
  const res = await fetch(`${BACKEND_URL}/status-task`);
  const data = await res.json();
  return data.map(s => ({ id: s.id, name: s.name || s.statusName }));
}
async function fetchPriorities() {
  const res = await fetch(`${BACKEND_URL}/priority-task`);
  const data = await res.json();
  return data.map(p => ({ id: p.id, name: p.name || p.priorityName }));
}
async function fetchMasters() {
  const res = await fetch(`${BACKEND_URL}/employees`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ page: 0, size: 1000 })
  });
  const data = await res.json();
  // Проверяем разные возможные имена поля
  const employees = data.content || data.dtoList || data.items || data;
  if (!Array.isArray(employees)) {
    console.error('Неожиданный формат ответа от /employees:', data);
    return [];
  }
  return employees.map(m => ({ id: m.id, name: `${m.name} ${m.surname}` }));
}

// ----- Заполнение dropdown (без поломки открытия) -----
async function fillDropdown(menuId, fetchFn, placeholder) {
  const menu = document.getElementById(menuId);
  if (!menu) return;
  const dropdown = menu.closest('.dropdown');
  const trigger = dropdown?.querySelector('.dropdown__trigger');
  if (!trigger) return;

  try {
    const items = await fetchFn();
    menu.innerHTML = '<input class="dropdown__search" type="text" placeholder="Поиск">';
    items.forEach(item => {
      const label = document.createElement('label');
      label.className = 'dropdown__item';
      label.innerHTML = `<input type="checkbox" value="${item.id}"> ${item.name}`;
      menu.appendChild(label);
    });

    const search = menu.querySelector('.dropdown__search');
    const allItems = menu.querySelectorAll('.dropdown__item');
    const checkboxes = menu.querySelectorAll('input[type="checkbox"]');

    // ✅ Показываем все элементы сразу после загрузки
    allItems.forEach(item => item.style.display = 'flex');

    search.addEventListener('input', (e) => {
      const val = e.target.value.toLowerCase();
      allItems.forEach(item => {
        const text = item.textContent.toLowerCase();
        item.style.display = text.includes(val) ? 'flex' : 'none';
      });
    });

    const updateTrigger = () => {
      const selected = [...checkboxes].filter(cb => cb.checked)
                      .map(cb => cb.closest('.dropdown__item').textContent.trim());
      trigger.textContent = selected.length ? selected.join(', ') : placeholder;
    };
    checkboxes.forEach(cb => cb.addEventListener('change', updateTrigger));
    updateTrigger();
  } catch (err) {
    menu.innerHTML = `<div style="padding:8px;color:red">Ошибка загрузки</div>`;
    console.error(err);
  }
}

async function initMastersSearch() {
  const menu = document.getElementById('master-dropdown-menu');
  if (!menu) return;
  const dropdown = menu.closest('.dropdown');
  const trigger = dropdown?.querySelector('.dropdown__trigger');
  if (!trigger) return;

  // Загружаем всех сотрудников один раз
  let allEmployees = [];
  try {
    const res = await fetch(`${BACKEND_URL}/employees`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ page: 0, size: 1000 })
    });
    const data = await res.json();
    const employees = data.content || data.dtoList || data.items || data;
    if (Array.isArray(employees)) {
      allEmployees = employees.map(emp => ({
        id: emp.id,
        name: `${emp.name} ${emp.surname}`
      }));
    } else {
      console.error('Не удалось загрузить сотрудников', data);
    }
  } catch (err) {
    console.error('Ошибка загрузки сотрудников:', err);
  }

  // Хранилище выбранных ID
  let selectedIds = [];

  // Функция обновления текста триггера
  function updateTriggerText() {
    const selectedNames = selectedIds.map(id => {
      const emp = allEmployees.find(e => e.id == id);
      return emp ? emp.name : '';
    }).filter(Boolean);
    trigger.textContent = selectedNames.length ? selectedNames.join(', ') : 'Выберите мастеров';
  }

  // Функция отрисовки чекбоксов с учётом текущего поискового запроса
  function renderSearchResults(searchText) {
    const trimmed = searchText.trim();
    const filtered = trimmed === '' ? [] : allEmployees.filter(emp =>
      emp.name.toLowerCase().includes(trimmed.toLowerCase())
    );

    // Удаляем старые чекбоксы (оставляем только поле поиска)
    const oldItems = menu.querySelectorAll('.dropdown__item');
    oldItems.forEach(item => item.remove());

    if (filtered.length === 0 && trimmed !== '') {
      const msg = document.createElement('div');
      msg.className = 'dropdown__item';
      msg.textContent = 'Ничего не найдено';
      msg.style.display = 'flex';
      menu.appendChild(msg);
      updateTriggerText();
      return;
    }

    filtered.forEach(emp => {
      const label = document.createElement('label');
      label.className = 'dropdown__item';
      const isChecked = selectedIds.includes(emp.id);
      label.innerHTML = `<input type="checkbox" value="${emp.id}" ${isChecked ? 'checked' : ''}> ${emp.name}`;
      label.style.display = 'flex';
      menu.appendChild(label);
      const cb = label.querySelector('input[type="checkbox"]');
      cb.addEventListener('change', (e) => {
        if (e.target.checked) {
          if (!selectedIds.includes(emp.id)) selectedIds.push(emp.id);
        } else {
          selectedIds = selectedIds.filter(id => id !== emp.id);
        }
        updateTriggerText();
      });
    });
  }

  // Создаём поле поиска (один раз)
  menu.innerHTML = '<input class="dropdown__search" type="text" placeholder="Поиск мастера по имени или фамилии">';
  const searchInput = menu.querySelector('.dropdown__search');

  // Обработчик ввода в поиск
  searchInput.addEventListener('input', (e) => {
    const query = e.target.value;
    if (query.length === 0) {
      // Очищаем список, но не сбрасываем выбранные ID
      const oldItems = menu.querySelectorAll('.dropdown__item');
      oldItems.forEach(item => item.remove());
      updateTriggerText();
      return;
    }
    renderSearchResults(query);
  });

  // Инициализация: ничего не показываем, но поле поиска есть
  // Выбранные ID могут быть пустыми, триггер сброшен
  updateTriggerText();
}
// ----- Инициализация открытия/закрытия dropdown -----
function initDropdowns() {
  document.querySelectorAll('.dropdown').forEach(dropdown => {
    const trigger = dropdown.querySelector('.dropdown__trigger');
    const menu = dropdown.querySelector('.dropdown__menu');
    if (!trigger || !menu) return;

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      // Закрываем все другие меню
      document.querySelectorAll('.dropdown__menu').forEach(m => m.style.display = 'none');
      menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
    });
  });
  // Глобальное закрытие по клику вне
  document.addEventListener('click', (e) => {
    document.querySelectorAll('.dropdown__menu').forEach(menu => {
      const dropdown = menu.closest('.dropdown');
      if (dropdown && !dropdown.contains(e.target)) {
        menu.style.display = 'none';
      }
    });
  });
}

// ----- Инициализация combobox (если есть) -----
function initComboboxes() {
  document.querySelectorAll('.combobox').forEach(box => {
    const input = box.querySelector('.combobox__input');
    const list = box.querySelector('.combobox__list');
    if (!input || !list) return;
    // Удаляем старые обработчики, чтобы не дублировать
    const newInput = input.cloneNode(true);
    input.parentNode.replaceChild(newInput, input);
    const newList = list.cloneNode(true);
    list.parentNode.replaceChild(newList, list);
    const finalInput = box.querySelector('.combobox__input');
    const finalList = box.querySelector('.combobox__list');
    const items = finalList.querySelectorAll('.combobox__item');
    const searchInput = finalList.querySelector('.combobox__search');
    finalInput.addEventListener('click', (e) => {
      e.stopPropagation();
      finalList.style.display = finalList.style.display === 'block' ? 'none' : 'block';
      if (searchInput) {
        searchInput.value = '';
        items.forEach(i => i.style.display = 'block');
      }
    });
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        const val = searchInput.value.toLowerCase();
        items.forEach(item => {
          item.style.display = item.textContent.toLowerCase().includes(val) ? 'block' : 'none';
        });
      });
    }
    items.forEach(item => {
      item.addEventListener('click', () => {
        finalInput.value = item.textContent;
        finalInput.dataset.id = item.dataset.id;
        finalList.style.display = 'none';
            if (typeof clearError === 'function') clearError(finalInput);

      });
    });
  });
  // Глобальное закрытие
  document.addEventListener('click', () => {
    document.querySelectorAll('.combobox__list').forEach(list => list.style.display = 'none');
  });
}

// ----- Инициализация single-select -----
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

// Показать ошибку для конкретного поля
function showError(inputElement, message) {
    // Удаляем старое сообщение, если есть
    clearError(inputElement);
    
    // Добавляем класс ошибки
    inputElement.classList.add('error-input');
    
    // Создаём контейнер для сообщения
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;
    
    // Вставляем после поля
    inputElement.parentNode.insertBefore(errorDiv, inputElement.nextSibling);
}

// Очистить ошибку для поля
function clearError(inputElement) {
    inputElement.classList.remove('error-input');
    const nextSibling = inputElement.nextSibling;
    if (nextSibling && nextSibling.classList && nextSibling.classList.contains('error-message')) {
        nextSibling.remove();
    }
}

// Очистить все ошибки в форме
function clearAllErrors(modal) {
    modal.querySelectorAll('.error-input').forEach(el => el.classList.remove('error-input'));
    modal.querySelectorAll('.error-message').forEach(el => el.remove());
}

// Вызовите при инициализации (например, в конце initModal)

// ----- Модальное окно -----
function initModal() {
  const taskBtn = document.getElementById('open-create-task');
  const modal = document.getElementById('create-task');
  if (!taskBtn || !modal) return;

 taskBtn.addEventListener('click', () => {
    resetEditMode();
     setTaskFormFieldsDisabled(false); 
    const statusSelect = document.getElementById('taskStatus');
    if (statusSelect) {
        statusSelect.value = String(TASK_STATUS.NEW);
        statusSelect.disabled = true;
        const statusContainer = statusSelect.closest('.form-section');
        if (statusContainer) statusContainer.style.opacity = '0.7';
    }
    modal.classList.add('active');
});

  const overlay = modal.querySelector('.modal__overlay, .modal-order__overlay');
  const closeBtns = modal.querySelectorAll('.modal__close, .close-modal');
  const saveBtn = modal.querySelector('.btn--primary');
  const cancelBtn = modal.querySelector('.btn:not(.btn--primary)');

  if (saveBtn) saveBtn.addEventListener('click', saveTask);

     const closeModal = () => {
        resetTaskForm();           // очищаем всё
        modal.classList.remove('active');
    };

  if (cancelBtn) cancelBtn.addEventListener('click', () => modal.classList.remove('active'));

  if (overlay) overlay.addEventListener('click', () => modal.classList.remove('active'));
  closeBtns.forEach(btn => btn.addEventListener('click', () => modal.classList.remove('active')));

  bindTaskValidationEvents();
}

// ----- Активное меню -----
function setActiveMenu() {
  const current = window.location.pathname;
  document.querySelectorAll('.menu__item a').forEach(link => {
    if (current.includes(link.getAttribute('href'))) {
      link.parentElement.classList.add('menu__item--active');
    }
  });
}

// ----- Участники -----
function initParticipants() {
  const participantsList = document.getElementById('participantsList');
  if (participantsList) {
    participantsList.addEventListener('click', (e) => {
      if (e.target.classList.contains('remove-participant')) {
        const participant = e.target.closest('.task-participant');
        if (participant) participant.remove();
      }
    });
  }
}

async function loadTaskStats() {
  try {
    const response = await fetch(`${BACKEND_URL}/stats`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();

    const cards = document.querySelectorAll('.stat-card');
    const labels = ['Все задачи', 'В работе', 'Завершено'];
    const values = [data.total, data.inProgress, data.completed];

    cards.forEach((card, index) => {
      if (index >= labels.length) return;
      // Найти или создать элемент для значения
      let valueEl = card.querySelector('.stat-card__value');
      if (!valueEl) {
        valueEl = document.createElement('div');
        valueEl.className = 'stat-card__value';
        card.appendChild(valueEl);
      }
      valueEl.textContent = values[index];

      // Найти или создать элемент для лейбла
      let labelEl = card.querySelector('.stat-card__label');
      if (!labelEl) {
        labelEl = document.createElement('div');
        labelEl.className = 'stat-card__label';
        card.appendChild(labelEl);
      }
      labelEl.textContent = labels[index];
    });
  } catch (err) {
    console.error('Ошибка загрузки статистики:', err);
  }
}



// ----- Управление состоянием фильтров -----
let currentFilters = {
  name: '',
  statusName: null,
  priorityName: null,
  employeeNames: [],
  page: 0,
  size: 10
};

// ----- Получение выбранных значений из чекбоксов -----
function getSelectedCheckboxValues(menuId) {
  const menu = document.getElementById(menuId);
  if (!menu) return [];
  const checkboxes = menu.querySelectorAll('input[type="checkbox"]:checked');
  return Array.from(checkboxes).map(cb => cb.value); // возвращаем ID
}

function getSelectedCheckboxNames(menuId) {
  const menu = document.getElementById(menuId);
  if (!menu) return [];
  const checkboxes = menu.querySelectorAll('input[type="checkbox"]:checked');
  return Array.from(checkboxes).map(cb => 
    cb.closest('.dropdown__item').textContent.trim()
  );
}

// ----- Сбор данных фильтров -----
function collectFilters() {
  const taskNameInput = document.querySelector('.filter__input[type="text"]');
  const name = taskNameInput ? taskNameInput.value : '';

  const statusNames = getSelectedCheckboxNames('status-dropdown-menu');     // массив строк
  const priorityNames = getSelectedCheckboxNames('priority-dropdown-menu'); // массив строк
  const employeeIds = getSelectedCheckboxValues('master-dropdown-menu').map(id => Number(id));

  return { name, statusNames, priorityNames, employeeIds };
}

// ----- Загрузка задач с сервера -----
async function loadTasks() {
  const filters = collectFilters();
  const requestBody = {
    page: currentFilters.page,
    size: currentFilters.size,
    name: filters.name || null,
     statusNames: filters.statusNames.length ? filters.statusNames : null,
    priorityNames: filters.priorityNames.length ? filters.priorityNames : null,
    employeeIds: filters.employeeIds.length ? filters.employeeIds : null,
    sortedField: 'date',
    sortDirection: 'desc'
  };

  try {
    const response = await fetch(`${BACKEND_URL}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();

    const tasks = data.dtoList || [];
    tasksTotalPages = data.countPage || 0;      // сохраняем общее количество страниц
    // currentFilters.page можно синхронизировать с data.pageNumber, если нужно
    if (data.pageNumber !== undefined) currentFilters.page = data.pageNumber;

    renderTasks(tasks);
    renderTasksPagination();   // отрисовать новую пагинацию
  } catch (err) {
    console.error('Ошибка загрузки задач:', err);
    const tbody = document.querySelector('.table__body');
    if (tbody) tbody.innerHTML = '<tr><td colspan="8">Ошибка загрузки задач</td></tr>';
  }
}

// ----- Отрисовка таблицы -----
function renderTasks(tasks) {
  const tbody = document.querySelector('.table__body');
  if (!tbody) return;

  if (!tasks.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="text-center">Нет задач</td></tr>';
    return;
  }

  let html = '';
  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i];
    // Номер строки: на какой странице * размер страницы + индекс + 1
    const rowNumber = currentFilters.page * currentFilters.size + i + 1;
    const date = task.date ? new Date(task.date).toLocaleDateString('ru-RU') : '—';
    const statusName = task.statusTaskResponse?.name || '';
    const statusClass = getStatusClass(statusName);
    const priorityName = task.priorityTaskResponseDto?.name || '';
    const priorityClass = getPriorityClass(priorityName);
const participants = task.employees?.map(emp => `${emp.name} ${emp.surname}`).join(', ') || '—';
    const orderNumber = task.orderClientDto?.number || '—';

    html += `
      <tr class="table__row" data-task-id="${task.id}">
        <td class="table__actions">
          <div class="actions">
            <div class="actions__trigger">⋮</div>
            <div class="actions__menu">
              <div class="actions__item">Редактировать</div>
              <div class="actions__item">История</div>
              <div class="actions__item">Удалить</div>
            </div>
          </div>
        </td>
        <td>${rowNumber}</td>
        <td><span class="status ${statusClass}">${statusName}</span></td>
        <td>${date}</td>
        <td>${task.name || '—'}</td>
        <td><div class="priority ${priorityClass}"><span></span><span></span><span></span></div></td>
        <td>${participants}</td>
        <td>${orderNumber}</td>
      </tr>
    `;
  }
  tbody.innerHTML = html;
  initTableActions();
document.querySelectorAll('.table__row').forEach(row => {
  row.addEventListener('dblclick', (e) => {
    if (e.target.closest('.actions')) return;
    const taskId = row.dataset.taskId;  // вместо row.cells[1]?.textContent
    if (taskId) openEditTaskModal(taskId);
  });
});

document.querySelectorAll('.actions__item').forEach(item => {
  item.addEventListener('click', (e) => {
    const row = item.closest('.table__row');
    const taskId = row?.dataset.taskId;
    if (!taskId) return;
    if (item.textContent.trim() === 'Редактировать') openEditTaskModal(taskId);
    else if (item.textContent.trim() === 'Удалить') deleteTask(taskId);
    // закрыть меню
    const menu = item.closest('.actions__menu');
    if (menu) menu.style.display = 'none';
  });
});
}

// Вспомогательные функции для CSS классов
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

// Инициализация действий в таблице (меню "⋮")
function initTableActions() {
  document.querySelectorAll('.actions').forEach(action => {
    const trigger = action.querySelector('.actions__trigger');
    const menu = action.querySelector('.actions__menu');
    if (!trigger || !menu) return;
    // Удаляем старые обработчики, чтобы не дублировать
    const newTrigger = trigger.cloneNode(true);
    trigger.parentNode.replaceChild(newTrigger, trigger);
    newTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      // Закрыть все другие меню
      document.querySelectorAll('.actions__menu').forEach(m => {
        if (m !== menu) m.style.display = 'none';
      });
      menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
    });
  });
  // Закрытие меню при клике вне
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.actions')) {
      document.querySelectorAll('.actions__menu').forEach(menu => menu.style.display = 'none');
    }
  });
}

// ----- Пагинация -----
function renderTasksPagination() {
  const container = document.querySelector('.pagination');
  if (!container) return;
  container.innerHTML = '';
  if (tasksTotalPages <= 1) return;

  // Стрелка "Назад"
  const prevBtn = document.createElement('button');
  prevBtn.textContent = '‹';
  prevBtn.classList.add('pagination__btn', 'pagination__nav');
  if (currentFilters.page === 0) prevBtn.disabled = true;
  prevBtn.addEventListener('click', () => {
    if (currentFilters.page > 0) {
      currentFilters.page--;
      loadTasks();
    }
  });
  container.appendChild(prevBtn);

  // Диапазон видимых страниц (максимум 5)
  const maxVisible = 5;
  let start = Math.max(0, currentFilters.page - Math.floor(maxVisible / 2));
  let end = Math.min(tasksTotalPages - 1, start + maxVisible - 1);
  if (end - start + 1 < maxVisible) {
    start = Math.max(0, end - maxVisible + 1);
  }

  for (let i = start; i <= end; i++) {
    const btn = document.createElement('button');
    btn.textContent = i + 1;
    btn.classList.add('pagination__btn');
    if (i === currentFilters.page) btn.classList.add('active');
    btn.addEventListener('click', () => {
      currentFilters.page = i;
      loadTasks();
    });
    container.appendChild(btn);
  }

  // Стрелка "Вперед"
  const nextBtn = document.createElement('button');
  nextBtn.textContent = '›';
  nextBtn.classList.add('pagination__btn', 'pagination__nav');
  if (currentFilters.page === tasksTotalPages - 1) nextBtn.disabled = true;
  nextBtn.addEventListener('click', () => {
    if (currentFilters.page < tasksTotalPages - 1) {
      currentFilters.page++;
      loadTasks();
    }
  });
  container.appendChild(nextBtn);
}

function changePage(newPage) {
  currentFilters.page = newPage;
  loadTasks();
}

// ----- Сброс страницы при изменении фильтров -----
function resetAndLoad() {
  currentFilters.page = 0;
  loadTasks();
}

// ----- Подписка на события фильтров -----
function bindFilterEvents() {
  // Поле ввода названия задачи
  const taskNameInput = document.querySelector('.filter__input[type="text"]');
  if (taskNameInput) {
    taskNameInput.addEventListener('input', debounce(resetAndLoad, 500));
  }

  // Чекбоксы статусов, приоритетов, мастеров – используем MutationObserver или события change
  // Проще всего добавить слушатели на контейнеры меню (event delegation)
  const statusMenu = document.getElementById('status-dropdown-menu');
  const priorityMenu = document.getElementById('priority-dropdown-menu');
  const masterMenu = document.getElementById('master-dropdown-menu');

  const handleFilterChange = () => resetAndLoad();

  if (statusMenu) statusMenu.addEventListener('change', handleFilterChange);
  if (priorityMenu) priorityMenu.addEventListener('change', handleFilterChange);
  if (masterMenu) masterMenu.addEventListener('change', handleFilterChange);
}

// Вспомогательная функция debounce
function debounce(func, delay) {
  let timeout;
  return function(...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func.apply(this, args), delay);
  };
}

// Добавить пагинацию в DOM (если её нет)
function addPaginationContainer() {
  if (!document.querySelector('.pagination')) {
    const container = document.createElement('div');
    container.className = 'pagination';
    const tasksTable = document.querySelector('.tasks__table');
    if (tasksTable) tasksTable.after(container);
  }
}

// ----- Инициализация таблицы -----
function initTasksTable() {
  addPaginationContainer();
  bindFilterEvents();
  loadTasks(); // первая загрузка
}

// ----- СТАРТ -----
document.addEventListener('DOMContentLoaded', async () => {
  initDropdowns();
  initComboboxes();
  initSingleSelects();
  initModal();
  setActiveMenu();
  initParticipants();
  loadTaskStats();
  fillDropdown('status-dropdown-menu', fetchStatuses, 'Выберите статус');
  fillDropdown('priority-dropdown-menu', fetchPriorities, 'Выберите приоритет');
  initMastersSearch();
  initTasksTable();
  await initTaskForm();   // ждём загрузки статусов и приоритетов
});




async function openEditTaskModal(taskId) {
    const isViewOnly = isMaster(); // для мастера – только просмотр
    try {
        const response = await fetch(`${BACKEND_URL}/task/${taskId}`);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const task = await response.json();

        currentEditTaskId = isViewOnly ? null : task.id; // для просмотра не сохраняем ID
        const modal = document.getElementById('create-task');
        if (!modal) return;

        // Сброс полей, но НЕ сбрасываем ID
        clearTaskFormFields();

        const modalTitle = modal.querySelector('.modal__title');
        if (modalTitle) {
            modalTitle.textContent = isViewOnly ? 'Просмотр задачи' : 'Редактирование задачи';
        }

        // Заполнение полей (как у вас)...
        const nameInput = modal.querySelector('#taskName');
        if (nameInput) nameInput.value = task.name || '';

        // Статус
        const statusSelect = document.getElementById('taskStatus');
        if (statusSelect && task.statusTaskResponse) {
            if (statusSelect.options.length === 0) await loadStatusesForForm();
            statusSelect.value = String(task.statusTaskResponse.id);
            // Для просмотра делаем disabled
            if (isViewOnly) statusSelect.disabled = true;
        }

        // Приоритет
        const priorityInput = document.getElementById('taskPriority');
        if (priorityInput && task.priorityTaskResponseDto) {
            priorityInput.value = task.priorityTaskResponseDto.name;
            priorityInput.dataset.id = task.priorityTaskResponseDto.id;
            if (isViewOnly) priorityInput.disabled = true;
        }

        // Дедлайн
        const deadlineInput = document.getElementById('taskDate');
        if (deadlineInput && task.date) deadlineInput.value = task.date;
        if (isViewOnly) deadlineInput.disabled = true;

        // Ответственный
        const responsibleTrigger = document.querySelector('#responsibleDropdown .dropdown__trigger');
        if (responsibleTrigger && task.responsibleEmployeeResponseDto) {
            responsibleTrigger.textContent = `${task.responsibleEmployeeResponseDto.name} ${task.responsibleEmployeeResponseDto.surname}`;
            responsibleTrigger.dataset.id = task.responsibleEmployeeResponseDto.id;
        } else if (responsibleTrigger) {
            responsibleTrigger.textContent = 'Выберите сотрудника';
            delete responsibleTrigger.dataset.id;
        }
        if (isViewOnly) {
            responsibleTrigger.disabled = true;
            responsibleTrigger.style.pointerEvents = 'none';
            responsibleTrigger.style.opacity = '0.6';
        }

        // Участники
        const participantsMenu = document.getElementById('participantsMenu');
        if (participantsMenu && task.employees) {
            const checkboxes = participantsMenu.querySelectorAll('input[type="checkbox"]');
            checkboxes.forEach(cb => {
                const empId = Number(cb.value);
                cb.checked = task.employees.some(emp => emp.id === empId);
                if (isViewOnly) cb.disabled = true;
            });
            const participantsTrigger = modal.querySelector('#participantsDropdown .dropdown__trigger');
            if (participantsTrigger) {
                const selectedNames = task.employees.map(emp => `${emp.name} ${emp.surname}`).join(', ');
                participantsTrigger.textContent = selectedNames || 'Выберите участников';
                if (isViewOnly) {
                    participantsTrigger.disabled = true;
                    participantsTrigger.style.pointerEvents = 'none';
                    participantsTrigger.style.opacity = '0.6';
                }
            }
        }

        // Комментарий
        const commentTextarea = document.getElementById('taskComment');
        if (commentTextarea) commentTextarea.value = task.comment || '';
        if (isViewOnly) commentTextarea.disabled = true;

        // Блок заказа (если есть)
        const orderBlock = modal.querySelector('.task-order-block');
        if (orderBlock && task.orderClientDto) {
            orderBlock.style.display = 'block';
            const orderNumberSpan = orderBlock.querySelector('.task-order-number');
            const orderDateSpan = orderBlock.querySelector('.task-order-date');
            if (orderNumberSpan) orderNumberSpan.textContent = `Заказ №${task.orderClientDto.number || ''}`;
            if (orderDateSpan && task.orderClientDto.date) {
                orderDateSpan.textContent = new Date(task.orderClientDto.date).toLocaleDateString('ru-RU');
            }
        } else if (orderBlock) {
            orderBlock.style.display = 'none';
        }

        // Кнопка сохранения
        const saveBtn = document.getElementById('saveTaskBtn');
        if (saveBtn) {
            if (isViewOnly) {
                saveBtn.disabled = true;
                saveBtn.title = 'Просмотр задачи (редактирование недоступно)';
            } else {
                saveBtn.disabled = false;
                saveBtn.title = '';
            }
        }

        // Блокируем все остальные поля, если просмотр
        if (isViewOnly) {
            setTaskFormFieldsDisabled(true);
            // Но триггеры кастомных dropdown уже обработаны выше, но можно и общую функцию.
        } else {
            setTaskFormFieldsDisabled(false);
        }

        modal.classList.add('active');
    } catch (err) {
        console.error('Ошибка загрузки задачи для редактирования:', err);
    }
}

// async function saveTask() {
//     if (!validateTaskForm()) return; 

//   const modal = document.getElementById('create-task');

//   if (!modal) return;
//   const nameInput = modal.querySelector('.modal__body input[placeholder="Введите название задачи"]');
//   const statusSelect = document.getElementById('taskStatus');
//   const priorityInput = document.getElementById('taskPriority');
//   const deadlineInput = modal.querySelector('input[type="date"]');
//   const responsibleTrigger = modal.querySelector('#responsibleDropdown .dropdown__trigger');
//   const participantsMenu = document.getElementById('participantsMenu');
//   const commentTextarea = modal.querySelector('textarea');

//   // Получаем ID статуса (value из select)
//   const statusTaskId = statusSelect ? Number(statusSelect.value) : null;
//   // Получаем ID приоритета из data-id (он должен быть установлен при выборе)
//  const priorityTaskId = priorityInput && priorityInput.dataset.id ? Number(priorityInput.dataset.id) : null;  // Получаем ID ответственного
//   const responsibleEmployeeId = responsibleTrigger && responsibleTrigger.dataset.id ? Number(responsibleTrigger.dataset.id) : null;
//   // Получаем ID участников (из чекбоксов)
//   const employeeIds = [];
//   if (participantsMenu) {
//     const checkboxes = participantsMenu.querySelectorAll('input[type="checkbox"]:checked');
//     checkboxes.forEach(cb => employeeIds.push(Number(cb.value)));
//   }

//   const taskData = {
//     name: nameInput ? nameInput.value : '',
//     statusTaskId: statusTaskId,
//     priorityTaskId: priorityTaskId,
//     date: deadlineInput ? deadlineInput.value : null,
//     comment: commentTextarea ? commentTextarea.value : '',
//     responsibleEmployeeId: responsibleEmployeeId,
//     employeeIds: employeeIds
//   };

//   try {
//     let url = `${BACKEND_URL}/task`;
//     let method = 'POST';
//     if (currentEditTaskId) {
//       url = `${BACKEND_URL}/task/${currentEditTaskId}`;
//       method = 'PUT';
//     }
//     const response = await fetch(url, {
//       method: method,
//       headers: { 'Content-Type': 'application/json' },
//       body: JSON.stringify(taskData)
//     });
//     if (!response.ok) throw new Error(`HTTP ${response.status}`);
//     modal.classList.remove('active');
//     resetEditMode();
//     loadTasks();
//   } catch (err) {
//     console.error('Ошибка сохранения:', err);
//     alert('Не удалось сохранить задачу');
//   }
// }

async function deleteTask(taskId) {
  if (!confirm('Удалить задачу?')) return;
  try {
    const response = await fetch(`${BACKEND_URL}/task/${taskId}`, {
      method: 'DELETE'
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    loadTasks(); // перезагружаем таблицу
  } catch (err) {
    console.error('Ошибка удаления:', err);
  }
}

async function saveTask() {
    if (!validateTaskForm()) return;
    const modal = document.getElementById('create-task');
    if (!modal) return;

    const nameInput = document.querySelector('#taskName');
    const statusSelect = document.getElementById('taskStatus');
    const priorityInput = document.getElementById('taskPriority');
    const deadlineInput = document.getElementById('taskDate');
    const responsibleTrigger = document.querySelector('#responsibleDropdown .dropdown__trigger');
    const participantsMenu = document.getElementById('participantsMenu');
    const commentTextarea = document.getElementById('taskComment');

    // Сбор ID
    const selectedStatusId = statusSelect ? Number(statusSelect.value) : null;
    const priorityTaskId = priorityInput?.dataset?.id ? Number(priorityInput.dataset.id) : null;
    const responsibleEmployeeId = responsibleTrigger?.dataset?.id ? Number(responsibleTrigger.dataset.id) : null;
    const employeeIds = [];
    if (participantsMenu) {
        participantsMenu.querySelectorAll('input[type="checkbox"]:checked').forEach(cb => {
            employeeIds.push(Number(cb.value));
        });
    }

    // Определяем итоговый статус
    let finalStatusId = selectedStatusId;
    if (employeeIds.length > 0) {
        // Если есть участники, статус не может быть "Новая" (1)
        if (finalStatusId === TASK_STATUS.NEW || !finalStatusId) {
            finalStatusId = TASK_STATUS.IN_PROGRESS;
        }
    } else {
        // Если участников нет, по умолчанию "Новая"
        if (!finalStatusId) finalStatusId = TASK_STATUS.NEW;
    }

    const taskData = {
        name: nameInput ? nameInput.value : '',
        statusTaskId: finalStatusId,
        priorityTaskId: priorityTaskId,
        date: deadlineInput ? deadlineInput.value : null,
        responsibleEmployeeId: responsibleEmployeeId,
        employeeIds: employeeIds,
        comment: commentTextarea ? commentTextarea.value : ''
    };

    try {
        let url = `/api2/task`;
        let method = 'POST';
        if (currentEditTaskId) {
            url = `/api2/task/${currentEditTaskId}`;
            method = 'PUT';
        }
        const response = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(taskData)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        modal.classList.remove('active');
        resetEditMode(); // сброс глобальной переменной
        resetTaskForm(); // очистка формы
        if (typeof loadTasks === 'function') loadTasks();
    } catch (err) {
        console.error('Ошибка сохранения:', err);
        alert('Не удалось сохранить задачу');
    }
}

async function loadStatusesForForm() {
  const statuses = await fetchStatuses();
  const select = document.getElementById('taskStatus');
  if (!select) return;
  select.innerHTML = statuses.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
}

async function loadPrioritiesForForm() {
  const priorities = await fetchPriorities();
  const list = document.getElementById('priorityList');
  if (!list) return;
  list.innerHTML = priorities.map(p => `<div class="combobox__item" data-id="${p.id}">${p.name}</div>`).join('');
  // переинициализация combobox
  initComboboxes();
}

async function loadEmployeesForForm() {
  const res = await fetch(`${BACKEND_URL}/employees`, {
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

  // Ответственный (single-select) – заполняем статически без поиска? Но можно с поиском как в фильтре.
// Настройка single-select для ответственного
 const responsibleMenu = document.getElementById('responsibleMenu');
if (responsibleMenu) {
  responsibleMenu.innerHTML = '<input class="dropdown__search" type="text" placeholder="Поиск сотрудника">';
  allEmployeesForForm.forEach(emp => {
    const div = document.createElement('div');
    div.className = 'dropdown__item';
    div.textContent = emp.name;
    div.dataset.id = emp.id;
    responsibleMenu.appendChild(div);
  });
  // Скрываем всех кроме поиска
  const items = responsibleMenu.querySelectorAll('.dropdown__item:not(.dropdown__search)');
  items.forEach(item => item.style.display = 'none');
  const searchInput = responsibleMenu.querySelector('.dropdown__search');
  searchInput.addEventListener('input', (e) => {
    const val = e.target.value.toLowerCase();
    items.forEach(item => {
      item.style.display = item.textContent.toLowerCase().includes(val) ? 'block' : 'none';
    });
  });
}

  // Участники (чекбоксы) – с динамическим поиском
// Участники (чекбоксы) – с динамическим поиском, изначально скрыты
// Участники (чекбоксы) – с динамическим поиском, изначально скрыты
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
  
  // Изначально все скрыты
  allItems.forEach(item => item.style.display = 'none');
  
  // Поиск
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
  
  // Настройка dropdown для участников (без reinitDropdown)
  const participantsDropdown = document.getElementById('participantsDropdown');
  if (participantsDropdown) {
    const trigger = participantsDropdown.querySelector('.dropdown__trigger');
    const menu = participantsDropdown.querySelector('.dropdown__menu');
    if (trigger && menu) {
      // Удаляем старые обработчики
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
      // Обновление текста триггера при выборе чекбоксов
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

async function initTaskForm() {
  await loadStatusesForForm();
  await loadPrioritiesForForm();
  await loadEmployeesForForm();
}

function resetEditMode() {
  currentEditTaskId = null;
  resetTaskForm();
}
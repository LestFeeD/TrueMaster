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
        Object.values(menuItems).forEach(item => {
            if (item && item !== menuItems.tasks) item.style.display = 'none';
        });
    }
    
    // ===== 3. Для старшего мастера – при открытии редактирования заблокировать все поля, кроме мастеров =====
    // Это делается не в applyRoleBasedVisibility, а внутри openEditRequestModal (см. ниже)
    
    // ===== 4. Для менеджера – скрыть вкладку "Задачи" и кнопку "Редактировать заказ" в модалке просмотра =====
    // Эти изменения применяются каждый раз при открытии модалки, поэтому код будет внутри openOrderModal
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


// ======================== Глобальные переменные ========================
let currentPage = 0;          // 0-based
let pageSize = 10;
let totalPages = 0;
let filters = {
  name: null,
  roleNames: []                // массив выбранных ролей (множественный выбор)
};
let debounceTimer;

// Глобальные переменные для модалки
let currentEditUserId = null;
let postsList = [];
let rolesList = [];

// Маппинг enum PostUser -> читаемое название
const postLabels = {
    'SENIOR_MASTER': 'Старший мастер',
    'ADMINISTRATOR': 'Администратор',
    'MASTER': 'Мастер',
    'MANAGER': 'Менеджер'
};


// Функции валидации (если ещё не определены)
function showError(element, message) {
    if (!element) return;
    clearError(element);
    element.classList.add('error-input');
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;
    element.parentNode.insertBefore(errorDiv, element.nextSibling);
}

function clearError(element) {
    if (!element) return;
    element.classList.remove('error-input');
    const next = element.nextSibling;
    if (next && next.classList && next.classList.contains('error-message')) {
        next.remove();
    }
}

function clearAllErrors(container) {
    if (!container) return;
    container.querySelectorAll('.error-input').forEach(el => el.classList.remove('error-input'));
    container.querySelectorAll('.error-message').forEach(el => el.remove());
}

// ========== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ДЛЯ ЗАПОЛНЕНИЯ DROPDOWN (ДОЛЖНЫ БЫТЬ ПЕРВЫМИ) ==========
function fillPostDropdown(container) {
  container.innerHTML = `<input class="dropdown__search" type="text" placeholder="Поиск должности">`;
  rolesList.forEach(role => {
    const label = document.createElement('label');
    label.className = 'dropdown__item';
    label.innerHTML = `<input type="checkbox" name="posts" value="${role.id}"> ${role.name}`;
    container.appendChild(label);
  });
  initModalDropdowns();
}

function fillRightsDropdown(container) {
    container.innerHTML = '<input class="dropdown__search" type="text" placeholder="Поиск прав">';
    postsList.forEach(post => {   // 👈 используем postsList
        const label = document.createElement('label');
        label.className = 'dropdown__item';
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.value = post.id;
        cb.name = 'rights';
        label.appendChild(cb);
        label.appendChild(document.createTextNode(postLabels[post.name] || post.name));
        container.appendChild(label);
    });
}

// ======================== DOM элементы ========================
const tbody = document.querySelector('.table__body');
const nameInput = document.querySelector('.filter__input[placeholder="Введите имя"]');
const paginationContainer = document.createElement('div');
paginationContainer.className = 'pagination';
document.querySelector('.users__table').after(paginationContainer);

// ======================== Загрузка списка ролей для фильтра ========================
async function fetchRoles() {
  try {
    const response = await fetch('/api2/roles');
    if (!response.ok) throw new Error(`Ошибка HTTP: ${response.status}`);
    const roles = await response.json();

    const menu = document.querySelector('.users__filters .dropdown__menu');
    if (!menu) return;
    menu.innerHTML = `<input class="dropdown__search" type="text" placeholder="Поиск роли">`;

    roles.forEach(role => {
      const item = document.createElement('label');
      item.className = 'dropdown__item';
      item.innerHTML = `
        <input type="checkbox" value="${escapeHtml(role.name)}"> ${escapeHtml(role.name)}
      `;
      menu.appendChild(item);
    });

    const checkboxes = menu.querySelectorAll('input[type="checkbox"]');
    const searchInput = menu.querySelector('.dropdown__search');

    checkboxes.forEach(chk => {
      chk.addEventListener('change', () => {
        const selected = [];
        checkboxes.forEach(cb => {
          if (cb.checked) selected.push(cb.value);
        });
        filters.roleNames = selected;
        updateRoleTriggerText();
        currentPage = 0;
        fetchUsers();
      });
    });

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const val = e.target.value.toLowerCase();
        menu.querySelectorAll('.dropdown__item').forEach(item => {
          item.style.display = item.textContent.toLowerCase().includes(val) ? 'flex' : 'none';
        });
      });
    }

    updateRoleTriggerText();
  } catch (error) {
    console.error('Ошибка загрузки ролей:', error);
  }
}

function updateRoleTriggerText() {
  const trigger = document.querySelector('.users__filters .dropdown__trigger');
  if (trigger) {
    if (filters.roleNames && filters.roleNames.length) {
      trigger.textContent = filters.roleNames.join(', ');
    } else {
      trigger.textContent = 'Выберите роли';
    }
  }
}

function closeAllDropdowns() {
  document.querySelectorAll('.dropdown__menu').forEach(menu => {
    menu.style.display = 'none';
  });
}

function normalizeFilter(value) {
  const trimmed = value ? value.trim() : '';
  return trimmed === '' ? null : trimmed;
}

// ======================== Загрузка пользователей ========================
async function fetchUsers() {
  const requestBody = {
    page: currentPage,
    size: pageSize,
    sortedField: 'surname',
    sortDirection: 'asc',
    name: filters.name,
  };
  if (filters.roleNames && filters.roleNames.length > 0) {
    requestBody.roleNames = filters.roleNames;
  }

  try {
    const response = await fetch('/api2/employees', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody)
    });
    if (!response.ok) throw new Error(`Ошибка HTTP: ${response.status}`);
    const data = await response.json();
    renderUsers(data.dtoList || []);
    totalPages = data.countPage || 0;
    renderPagination();
  } catch (error) {
    console.error('Ошибка загрузки пользователей:', error);
    tbody.innerHTML = `<td><td colspan="8" style="text-align:center;">Ошибка загрузки данных</td></tr>`;
  }
}

// ======================== Отрисовка таблицы ========================
function renderUsers(users) {
  if (!users.length) {
    tbody.innerHTML = `<td><td colspan="8" style="text-align:center;">Пользователи не найдены</td></tr>`;
    return;
  }
  tbody.innerHTML = users.map(user => {
    const fullName = `${user.name || ''} ${user.surname || ''}`.trim() || '—';
    const roles = user.roleResponseDtoList?.map(r => r.name).join(', ') || '—';
    const email = user.email || '—';
    // Для отображения должности используем маппинг, если есть
    const postDisplay = postLabels[user.post] || user.post || '—';
    return `
      <tr class="table__row" data-id="${user.id}">
        <td class="table__actions">
          <div class="actions">
            <div class="actions__trigger">☰</div>
            <div class="actions__menu">
              <div class="actions__item" data-action="edit">Редактировать</div>
              <div class="actions__item" data-action="history">История изменений</div>
              <div class="actions__item" data-action="delete">Удалить</div>
            </div>
          </div>
        </td>
        <td>${escapeHtml(fullName)}</td>
        <td>${escapeHtml(user.contactNumber || '—')}</td>
        <td>${escapeHtml(email)}</td>
                <td>${escapeHtml(roles)}</td>
        <td>${escapeHtml(postDisplay)}</td>
        <td>—</td>
        <td>${escapeHtml(user.comment || '—')}</td>
      </tr>
    `;
  }).join('');
  attachActionsHandlers();
  attachTableDoubleClick();
}

// ======================== Действия с пользователем (меню) ========================
function attachActionsHandlers() {
  document.querySelectorAll('.actions').forEach(container => {
    const trigger = container.querySelector('.actions__trigger');
    const menu = container.querySelector('.actions__menu');
    if (!trigger || !menu) return;

    // Удаляем старые обработчики, чтобы не дублировать
    const newTrigger = trigger.cloneNode(true);
    trigger.parentNode.replaceChild(newTrigger, trigger);
    const newMenu = menu.cloneNode(true);
    menu.parentNode.replaceChild(newMenu, menu);

    newTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      document.querySelectorAll('.actions__menu').forEach(m => {
        if (m !== newMenu) m.style.display = 'none';
      });
      newMenu.style.display = newMenu.style.display === 'flex' ? 'none' : 'flex';
    });

    const row = newTrigger.closest('.table__row');
    const userId = row?.dataset.id;

    const editBtn = newMenu.querySelector('[data-action="edit"]');
    const deleteBtn = newMenu.querySelector('[data-action="delete"]');
    const historyBtn = newMenu.querySelector('[data-action="history"]');

    if (editBtn) {
      editBtn.addEventListener('click', () => openUserModal(userId));
    }
    if (deleteBtn) {
      deleteBtn.addEventListener('click', async () => {
        if (confirm('Удалить пользователя?')) {
          try {
            const res = await fetch(`/api2/employees/${userId}`, { method: 'DELETE' });
            if (res.ok) fetchUsers();
            else alert('Ошибка при удалении');
          } catch (err) {
            console.error(err);
            alert('Не удалось удалить пользователя');
          }
        }
      });
    }
    if (historyBtn) {
      historyBtn.addEventListener('click', () => alert(`История изменений для пользователя ${userId}`));
    }
  });

  document.addEventListener('click', () => {
    document.querySelectorAll('.actions__menu').forEach(m => m.style.display = 'none');
  });
}

// ======================== Фильтр по имени ========================
function onNameFilterChange() {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    filters.name = normalizeFilter(nameInput?.value);
    currentPage = 0;
    fetchUsers();
  }, 300);
}

// ======================== Пагинация ========================
function renderPagination() {
  if (totalPages <= 1) {
    paginationContainer.innerHTML = '';
    return;
  }
  let html = `<button class="pagination__btn" data-page="prev" ${currentPage === 0 ? 'disabled' : ''}>‹</button>`;
  for (let i = 0; i < totalPages; i++) {
    html += `<button class="pagination__btn ${i === currentPage ? 'active' : ''}" data-page="${i}">${i + 1}</button>`;
  }
  html += `<button class="pagination__btn" data-page="next" ${currentPage === totalPages - 1 ? 'disabled' : ''}>›</button>`;
  paginationContainer.innerHTML = html;

  document.querySelectorAll('.pagination__btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const page = btn.dataset.page;
      if (page === 'prev' && currentPage > 0) {
        currentPage--;
        fetchUsers();
      } else if (page === 'next' && currentPage < totalPages - 1) {
        currentPage++;
        fetchUsers();
      } else if (!isNaN(parseInt(page))) {
        currentPage = parseInt(page);
        fetchUsers();
      }
    });
  });
}

// ======================== XSS защита ========================
function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/[&<>]/g, (m) => {
    if (m === '&') return '&amp;';fillPostDropdown
    if (m === '<') return '&lt;';
    if (m === '>') return '&gt;';
    return m;
  });
}

// ======================== Загрузка данных для модалки ========================
async function fetchPosts() {
  try {
    const response = await fetch('/api2/posts');
    if (!response.ok) throw new Error(`Ошибка загрузки должностей: ${response.status}`);
    postsList = await response.json();
    const postContainer = document.querySelector('#user-form .dropdown--long:first-of-type .dropdown__menu');
    if (postContainer) fillPostDropdown(postContainer);
  } catch (error) {
    console.error('Ошибка загрузки должностей:', error);
  }
}

async function fetchRolesForModal() {
  try {
    const response = await fetch('/api2/roles');
    if (!response.ok) throw new Error(`Ошибка загрузки ролей: ${response.status}`);
    
    rolesList = await response.json();

    const rightsContainer = document.querySelector('#user-form .dropdown--rights .dropdown__menu');

    if (rightsContainer) {
      fillRightsDropdown(rightsContainer);
    } else {
      console.warn('Контейнер прав НЕ найден');
    }

  } catch (error) {
    console.error('Ошибка загрузки ролей:', error);
  }
}

function initModalDropdowns() {
  document.querySelectorAll('#user-form .dropdown').forEach(dropdown => {
    const trigger = dropdown.querySelector('.dropdown__trigger');
    const menu = dropdown.querySelector('.dropdown__menu');
    if (!trigger || !menu) return;

    // Определяем, одиночный ли это выбор (для прав доступа - одиночный, для должностей - множественный)
    const isSingleSelect = dropdown.classList.contains('dropdown--rights'); // права - одиночный, должности - множественный

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      closeAllModalDropdowns();
      menu.style.display = menu.style.display === 'flex' ? 'none' : 'flex';
    });

    const checkboxes = menu.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach(cb => {
      cb.addEventListener('change', () => {
        if (isSingleSelect && cb.checked) {
          // Снимаем все другие
          checkboxes.forEach(c => { if (c !== cb) c.checked = false; });
        }

        const selectedIds = [];
        const selectedNames = [];
        checkboxes.forEach(c => {
          if (c.checked) {
            selectedIds.push(c.value);
            selectedNames.push(c.parentElement.textContent.trim());
          }
        });

        trigger.textContent = selectedNames.length ? selectedNames.join(', ') :
          (isSingleSelect ? 'Выберите права' : 'Выберите должности');

        if (dropdown.classList.contains('dropdown--rights')) {
          // Для прав - сохраняем выбранный ID (один)
          trigger.dataset.rightId = selectedIds[0] || '';
        } else {
          // Для должностей - сохраняем массив ID
          trigger.dataset.postIds = selectedIds.join(',');
        }
      });
    });
  });
}

function initRightsDropdown() {
    const rightsDropdown = document.querySelector('#user-form .dropdown--rights');
    if (!rightsDropdown) return;
    const trigger = rightsDropdown.querySelector('.dropdown__trigger');
    const menu = rightsDropdown.querySelector('.dropdown__menu');
    if (!trigger || !menu) return;

    // Используем делегирование для чекбоксов (даже если они добавлены позже)
    menu.addEventListener('change', (e) => {
        const cb = e.target;
        if (cb.type !== 'checkbox') return;

        // Одиночный выбор: снимаем все другие чекбоксы
        const allCheckboxes = menu.querySelectorAll('input[type="checkbox"]');
        if (cb.checked) {
            allCheckboxes.forEach(c => { if (c !== cb) c.checked = false; });
        }

        // Собираем выбранные (максимум 1)
        const selected = Array.from(allCheckboxes).filter(c => c.checked);
        if (selected.length === 0) {
            trigger.textContent = 'Выберите права';
            delete trigger.dataset.rightId;
        } else {
            const selectedText = selected[0].parentElement.textContent.trim();
            trigger.textContent = selectedText;
            trigger.dataset.rightId = selected[0].value;
        }
        clearError(trigger);
    });
}

function closeAllModalDropdowns() {
  document.querySelectorAll('#user-form .dropdown__menu').forEach(menu => {
    menu.style.display = 'none';
  });
}

// ======================== Открытие/закрытие модалки ========================
async function openUserModal(userId = null) {
  const modal = document.getElementById('create-user');
  const form = document.getElementById('user-form');
  const title = modal.querySelector('.modal__title');
  form.reset();
  document.getElementById('password-form').style.display = 'none';
  currentEditUserId = null;

  // Находим элементы dropdown
  const postDropdown = form.querySelector('.dropdown--long:first-of-type');
  const rightsDropdown = form.querySelector('.dropdown--rights');
  const postTrigger = postDropdown?.querySelector('.dropdown__trigger');
  const rightsTrigger = rightsDropdown?.querySelector('.dropdown__trigger');
  const postMenu = postDropdown?.querySelector('.dropdown__menu');
  const rightsMenu = rightsDropdown?.querySelector('.dropdown__menu');

  // Сброс триггеров
  if (postTrigger) {
    postTrigger.textContent = 'Выберите должность';
    delete postTrigger.dataset.postId;
  }
  if (rightsTrigger) {
    rightsTrigger.textContent = 'Выберите права';
    delete rightsTrigger.dataset.rightIds; // очищаем
  }

  // Заполняем dropdown, если пустые
  if (postMenu && (!postMenu.children.length || postMenu.children.length <= 1)) {
    if (postsList.length) fillPostDropdown(postMenu);
    else await fetchPosts();
  }
  if (rightsMenu && (!rightsMenu.children.length || rightsMenu.children.length <= 1)) {
    if (rolesList.length) fillRightsDropdown(rightsMenu);
    else await fetchRolesForModal();
  }
initModalDropdowns(); 
  if (userId) {
    title.textContent = 'Редактировать пользователя';
    currentEditUserId = userId;
    try {
      const response = await fetch(`/api2/employee/${userId}`);
      if (!response.ok) throw new Error('Ошибка загрузки данных пользователя');
      const user = await response.json();
      // Заполняем текстовые поля
      form.querySelector('input[name="name"]').value = user.name || '';
      form.querySelector('input[name="surname"]').value = user.surname || '';
      form.querySelector('input[name="email"]').value = user.email || '';
      form.querySelector('input[name="phone"]').value = user.contactNumber || '';
      form.querySelector('textarea[name="comment"]').value = user.comment || '';

      // === Должности (множественный выбор roles) ===
      if (user.roleResponseDtoList && postMenu) {
        const roleIds = user.roleResponseDtoList.map(r => r.id);
        const checkboxes = postMenu.querySelectorAll('input[name="posts"]');
        checkboxes.forEach(cb => {
          cb.checked = roleIds.includes(parseInt(cb.value));
        });
        // Обновить текст триггера
        const selectedNames = user.roleResponseDtoList.map(r => r.name).join(', ');
        postTrigger.textContent = selectedNames || 'Выберите должность';
        // Сохранить выбранные ID в dataset (для отправки)
        postTrigger.dataset.postIds = roleIds.join(',');
      }

      // === Права (одиночный выбор post) ===
    // === Права (одиночный выбор post) ===
if (user.post && rightsMenu) {
    // user.post - это строка типа "MANAGER" (enum)
    // Найдём объект post в postsList по имени (учитывая маппинг)
    const foundPost = postsList.find(p => p.name === user.post);
    if (foundPost) {
        const checkboxes = rightsMenu.querySelectorAll('input[name="rights"]');
        checkboxes.forEach(cb => {
            // Отмечаем чекбокс с соответствующим id
            cb.checked = (parseInt(cb.value) === foundPost.id);
        });
        const displayName = postLabels[foundPost.name] || foundPost.name;
        rightsTrigger.textContent = displayName;
        rightsTrigger.dataset.rightId = foundPost.id;
    } else {
        // Если не нашли по name, пробуем по русскому названию
        const reverseEntry = Object.entries(postLabels).find(([_, label]) => label === user.post);
        if (reverseEntry) {
            const enumName = reverseEntry[0];
            const foundByLabel = postsList.find(p => p.name === enumName);
            if (foundByLabel) {
                const checkboxes = rightsMenu.querySelectorAll('input[name="rights"]');
                checkboxes.forEach(cb => {
                    cb.checked = (parseInt(cb.value) === foundByLabel.id);
                });
                rightsTrigger.textContent = user.post;
                rightsTrigger.dataset.rightId = foundByLabel.id;
            }
        }
    }

      }
    } catch (error) {
      console.error(error);
      alert('Не удалось загрузить данные пользователя');
      return;
    }
  } else {
    title.textContent = 'Новый пользователь';
  }

  clearAllErrors(modal);
  modal.style.display = 'block';
}

function closeUserModal() {
  const modal = document.getElementById('create-user');
    clearAllErrors(modal);
    modal.style.display = 'none';}

// ======================== Отправка формы ========================
async function submitUserForm(event) {
  event.preventDefault();
  const form = event.target;

      if (!validateUserForm(form)) return; // 👈 валидация


  const name = form.querySelector('input[name="name"]').value.trim();
  const surname = form.querySelector('input[name="surname"]')?.value.trim() || '';
  const email = form.querySelector('input[name="email"]').value.trim();
  const contactNumber = form.querySelector('input[name="phone"]').value.trim();
  const comment = form.querySelector('textarea[name="comment"]').value.trim();

  // Должности (множественный выбор) - чекбоксы name="posts"
  const postMenu = form.querySelector('.dropdown--long:first-of-type .dropdown__menu');
  const roleIds = [];
  if (postMenu) {
    postMenu.querySelectorAll('input[name="posts"]:checked').forEach(cb => {
      roleIds.push(parseInt(cb.value));
    });
  }

  // Права (одиночный выбор) - значение из dataset.rightId
  const rightsTrigger = form.querySelector('.dropdown--rights .dropdown__trigger');
  let postId = null;
  if (rightsTrigger && rightsTrigger.dataset.rightId) {
    postId = parseInt(rightsTrigger.dataset.rightId);
  }

  const password = form.querySelector('input[name="password"]')?.value;
  const passwordRepeat = form.querySelector('input[name="password_repeat"]')?.value;
  if (password && password !== passwordRepeat) {
    alert('Пароли не совпадают');
    return;
  }

  if (!name || !email || !postId || roleIds.length === 0) {
    alert('Заполните обязательные поля: Имя, Фамилия, Почта, Должность, Права доступа');
    console.log('Проблемные поля:', { name, email, postId, roleIds });
    return;
  }

  const payload = {
    name,
    surname: surname || name,
    email,
    contactNumber,
    comment,
    postId,
    roleId: roleIds   // согласно DTO на бэке "roleId"
  };
  if (password && password.trim() !== '') {
    payload.password = password;
  }
  console.log('Отправляемый payload:', payload);

  try {
    let response;
    if (currentEditUserId) {
      response = await fetch(`/api2/employee/${currentEditUserId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } else {
      response = await fetch('/api2/employee', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }
    if (response.ok) {
      closeUserModal();
      fetchUsers();
    } else {
      const errorText = await response.text();
      alert(`Ошибка: ${response.status} ${errorText}`);
    }
  } catch (error) {
    console.error(error);
    alert('Не удалось сохранить пользователя');
  }
}
// ======================== Двойной клик по строке ========================
function attachTableDoubleClick() {
  const rows = document.querySelectorAll('.table__body .table__row');
  rows.forEach(row => {
    row.removeEventListener('dblclick', row.dblClickHandler);
    row.dblClickHandler = () => {
      const userId = row.dataset.id;
      if (userId) openUserModal(userId);
    };
    row.addEventListener('dblclick', row.dblClickHandler);
  });
}

function getUserFormPayload() {
  const form = document.getElementById('user-form');

  // Должности (множественный выбор) — массив ID
  const roleIds = Array.from(form.querySelectorAll('input[name="posts"]:checked'))
    .map(cb => parseInt(cb.value));

  // Права (только одно) — ID или enum mapping
  const rightsTrigger = form.querySelector('.dropdown--rights .dropdown__trigger');
  // Здесь мы должны хранить postId в dataset
  const postId = rightsTrigger.dataset.rightId ? parseInt(rightsTrigger.dataset.rightId) : null;

  return {
    name: form.querySelector('input[name="name"]').value.trim(),
    surname: form.querySelector('input[name="surname"]').value.trim(),
    email: form.querySelector('input[name="email"]').value.trim(),
    contactNumber: form.querySelector('input[name="phone"]').value.trim(),
    comment: form.querySelector('textarea[name="comment"]').value.trim(),
    postId: postId,
    roleIds: roleIds
  };
}

// ======================== Инициализация ========================
async function init() {
  await fetchRoles();
  await fetchPosts();
  await fetchRolesForModal();
  bindUserFormClearEvents();
      initRightsDropdown();

  if (nameInput) {
    nameInput.addEventListener('input', onNameFilterChange);
  }
  
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.dropdown')) {
      closeAllDropdowns();
      closeAllModalDropdowns();
    }
  });
  
  const filterTrigger = document.querySelector('.users__filters .dropdown__trigger');
  const filterMenu = document.querySelector('.users__filters .dropdown__menu');
  if (filterTrigger && filterMenu) {
    filterTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      filterMenu.style.display = filterMenu.style.display === 'flex' ? 'none' : 'flex';
    });
  }
  
  await fetchUsers();

  // Активное меню
  const links = document.querySelectorAll(".menu__item a");
  const current = window.location.pathname;
  links.forEach(link => {
    if (current.includes(link.getAttribute("href"))) {
      link.parentElement.classList.add("menu__item--active");
    }
  });
}

// Запуск
document.addEventListener('DOMContentLoaded', init);

// Вспомогательные функции для модалки (чтобы были доступны глобально)
window.openUserModal = openUserModal;
window.closeUserModal = closeUserModal;
window.togglePasswordForm = function() {
  const form = document.getElementById("password-form");
  form.style.display = form.style.display === "none" ? "block" : "none";
};
window.togglePassword = function() {
  const input = document.getElementById("password");
  input.type = input.type === "password" ? "text" : "password";
};
window.togglePasswordRepeat = function() {
  const input = document.getElementById("password-repeat");
  input.type = input.type === "password" ? "text" : "password";
};
window.submitUserForm = submitUserForm;



function validateUserForm(form) {
    if (!form) return false;
    clearAllErrors(form.closest('.modal-product')); // очищаем старые ошибки
    let isValid = true;

    // 1. Имя (обязательно)
    const nameInput = form.querySelector('input[name="name"]');
    const name = nameInput?.value.trim();
    if (!name) {
        showError(nameInput, 'Введите имя');
        isValid = false;
    } else if (name.length > 100) {
        showError(nameInput, 'Имя не должно превышать 100 символов');
        isValid = false;
    }

    // 2. Фамилия (обязательна)
    const surnameInput = form.querySelector('input[name="surname"]');
    const surname = surnameInput?.value.trim();
    if (!surname) {
        showError(surnameInput, 'Введите фамилию');
        isValid = false;
    } else if (surname.length > 100) {
        showError(surnameInput, 'Фамилия не должна превышать 100 символов');
        isValid = false;
    }

    // 3. Почта (обязательна, валидный email)
    const emailInput = form.querySelector('input[name="email"]');
    const email = emailInput?.value.trim();
    const emailPattern = /^[^\s@]+@([^\s@]+\.)+[^\s@]+$/;
    if (!email) {
        showError(emailInput, 'Введите email');
        isValid = false;
    } else if (!emailPattern.test(email)) {
        showError(emailInput, 'Введите корректный email (например, user@example.com)');
        isValid = false;
    }

    // 4. Должность (множественный выбор) – хотя бы один чекбокс
    const postMenu = form.querySelector('.dropdown--long:first-of-type .dropdown__menu');
    const roleCheckboxes = postMenu?.querySelectorAll('input[name="posts"]:checked');
    const roleIds = roleCheckboxes ? Array.from(roleCheckboxes).map(cb => parseInt(cb.value)) : [];
    const postTrigger = form.querySelector('.dropdown--long:first-of-type .dropdown__trigger');
    if (roleIds.length === 0) {
        showError(postTrigger, 'Выберите хотя бы одну должность');
        isValid = false;
    }

    // 5. Права доступа (одиночный выбор)
    const rightsTrigger = form.querySelector('.dropdown--rights .dropdown__trigger');
    const postId = rightsTrigger?.dataset.rightId ? parseInt(rightsTrigger.dataset.rightId) : null;
    if (!postId) {
        showError(rightsTrigger, 'Выберите права доступа');
        isValid = false;
    }

    // 6. Телефон (необязателен, но если указан – валидный формат +7XXXXXXXXXX)
    const phoneInput = form.querySelector('input[name="phone"]');
    const phone = phoneInput?.value.trim();
    const phonePattern = /^\+7\d{10}$/;
    if (phone && !phonePattern.test(phone)) {
        showError(phoneInput, 'Телефон должен быть в формате +7XXXXXXXXXX (10 цифр после +7)');
        isValid = false;
    }

    // 7. Комментарий (максимум 600 символов)
    const commentTextarea = form.querySelector('textarea[name="comment"]');
    const comment = commentTextarea?.value || '';
    if (comment.length > 600) {
        showError(commentTextarea, 'Комментарий не должен превышать 600 символов');
        isValid = false;
    }

    // 8. Пароль (обязателен при создании, при редактировании – только если заполнен)
    const passwordInput = form.querySelector('input[name="password"]');
    const passwordRepeatInput = form.querySelector('input[name="password_repeat"]');
    const password = passwordInput?.value || '';
    const isNewUser = !currentEditUserId;

    if (isNewUser) {
        // Создание: пароль обязателен
        if (!password) {
            showError(passwordInput, 'Введите пароль');
            isValid = false;
        } else if (password.length < 6) {
            showError(passwordInput, 'Пароль должен содержать не менее 6 символов');
            isValid = false;
        } else if (password !== passwordRepeatInput?.value) {
            showError(passwordRepeatInput, 'Пароли не совпадают');
            isValid = false;
        }
    } else {
        // Редактирование: если пароль заполнен, проверяем
        if (password) {
            if (password.length < 6) {
                showError(passwordInput, 'Пароль должен содержать не менее 6 символов');
                isValid = false;
            } else if (password !== passwordRepeatInput?.value) {
                showError(passwordRepeatInput, 'Пароли не совпадают');
                isValid = false;
            }
        }
    }

    return isValid;
}


function bindUserFormClearEvents() {
    const form = document.getElementById('user-form');
    if (!form) return;

    // Текстовые поля
    const textFields = ['name', 'surname', 'email', 'phone'];
    textFields.forEach(fieldName => {
        const input = form.querySelector(`input[name="${fieldName}"]`);
        if (input) input.addEventListener('input', () => clearError(input));
    });

    // Комментарий
    const comment = form.querySelector('textarea[name="comment"]');
    if (comment) comment.addEventListener('input', () => clearError(comment));

    // Пароль и подтверждение
    const password = form.querySelector('input[name="password"]');
    const passwordRepeat = form.querySelector('input[name="password_repeat"]');
    if (password) password.addEventListener('input', () => clearError(password));
    if (passwordRepeat) passwordRepeat.addEventListener('input', () => clearError(passwordRepeat));

    // Очистка ошибок для dropdown (должности и права)
    const postMenu = form.querySelector('.dropdown--long:first-of-type .dropdown__menu');
    const rightsMenu = form.querySelector('.dropdown--rights .dropdown__menu');
    const postTrigger = form.querySelector('.dropdown--long:first-of-type .dropdown__trigger');
    const rightsTrigger = form.querySelector('.dropdown--rights .dropdown__trigger');

    if (postMenu) {
        postMenu.addEventListener('change', (e) => {
            if (e.target.type === 'checkbox') clearError(postTrigger);
        });
    }
    if (rightsMenu) {
        rightsMenu.addEventListener('click', (e) => {
            const item = e.target.closest('.dropdown__item');
            if (item) clearError(rightsTrigger);
        });
    }
}
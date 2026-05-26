let cartItems = []; // массив добавленных товаров
let totalPages = 0; 
window.isEditMode = false;
window.editSupplyEntryId = null;
let originalCartItems = [];
let lastSelectedProductId = null;
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}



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


function renderCart() {
    const container = document.querySelector('.supply-table .tablebody');
    if (!container) {
        console.warn('Таблица товаров не найдена');
        return;
    }
    container.innerHTML = '';
    let totalQuantity = 0;
    let totalSum = 0;
    
    cartItems.forEach((item, index) => {
        const sum = item.quantity * item.price;
        totalQuantity += item.quantity;
        totalSum += sum;
        const tr = document.createElement('tr');
        
        // Формируем ячейки
        let actionsCell = '';
        if (!window.isEditMode) {
            // Только при создании (не редактировании) показываем кнопку удаления
            actionsCell = `<td><button class="btn-delete" data-index="${index}">❌</button></td>`;
        } else {
            actionsCell = '<td></td>'; // пустая ячейка, чтобы таблица не съезжала
        }
        
        tr.innerHTML = `
            <td>${escapeHtml(item.name)}</td>
            <td>${item.quantity}</td>
            <td>${escapeHtml(item.unit)}</td>
            <td>${item.price}</td>
<td>${formatMoney(sum)}</td>
            ${actionsCell}
        `;
        
        // Добавляем обработчик удаления только для режима создания
        if (!window.isEditMode) {
            const delBtn = tr.querySelector('.btn-delete');
            if (delBtn) {
                delBtn.addEventListener('click', async (e) => {
                    e.stopPropagation();
                    if (!confirm('Удалить товар?')) return;
                    cartItems.splice(index, 1);
                    renderCart();
                });
            }
        }
        
        container.appendChild(tr);
    });
    
    // Обновление итогов
    const totalQtySpan = document.querySelector('.supply-summary div:first-child b');
    const totalSumSpan = document.querySelector('.supply-summary div:last-child b');
    if (totalQtySpan) totalQtySpan.textContent = totalQuantity;
    if (totalSumSpan) totalSumSpan.textContent = totalSum.toFixed(2) + ' ₽';
}
let supplierSearchCurrentPage = 0;
let supplierSearchPageSize = 5;
let supplierSearchTotalPages = 0;

// Загрузка поставщиков с пагинацией (перезаписываем старую функцию)
async function loadSuppliers(resetPage = true) {
    if (resetPage) supplierSearchCurrentPage = 0;
    const filter = document.getElementById('supplierSearchInput')?.value.trim() || '';

    const requestBody = {
        page: supplierSearchCurrentPage,
        size: supplierSearchPageSize,
        sortedField: 'name',
        sortDirection: 'ASC',
        name: filter
    };

    try {
        const response = await fetch('/api2/suppliers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();

        const suppliers = data.dtoList || data.supplierList || [];
        supplierSearchTotalPages = data.countPage || data.totalPages || 0;
        if (data.pageNumber !== undefined) supplierSearchCurrentPage = data.pageNumber;

        renderSuppliers(suppliers);
        renderSupplierPagination();
    } catch (err) {
        console.error('Ошибка загрузки поставщиков:', err);
        const tbody = document.getElementById('supplierSearchTable');
        if (tbody) tbody.innerHTML = `<tr><td colspan="5">Ошибка: ${err.message}</td></tr>`;
    }
}

function renderSuppliers(suppliers) {
    const tbody = document.getElementById('supplierSearchTable');
    if (!tbody) return;
    tbody.innerHTML = '';
    if (!suppliers.length) {
        tbody.innerHTML = `<tr><td colspan="5">Ничего не найдено</td></tr>`;
        return;
    }

    suppliers.forEach((supplier, index) => {
        const tr = document.createElement('tr');
        const rowNumber = supplierSearchCurrentPage * supplierSearchPageSize + index + 1;
        const address = supplier.addressResponseDto;
        const addressText = address
            ? `${address.nameCity || ''} ${address.street || ''} ${address.home || ''}`.trim()
            : '';

        tr.innerHTML = `
            <td>${rowNumber}</td>
            <td>${escapeHtml(supplier.name || '')}</td>
            <td>${escapeHtml(supplier.contactNumber || '')}</td>
            <td>${escapeHtml(addressText)}</td>
            <td>${escapeHtml(supplier.email || '')}</td>
        `;
        tr.addEventListener('dblclick', () => selectSupplier(supplier));
        tbody.appendChild(tr);
    });
}

// Пагинация (стрелки + номера)
function renderSupplierPagination() {
    const container = document.querySelector('#supplierSearchModal .pagination-container');
    if (!container) return;
    container.innerHTML = '';
    if (supplierSearchTotalPages <= 1) return;

    // Стрелка "Назад"
    const prevBtn = document.createElement('button');
    prevBtn.textContent = '‹';
    prevBtn.classList.add('pagination__btn', 'pagination__nav');
    prevBtn.disabled = (supplierSearchCurrentPage === 0);
    prevBtn.addEventListener('click', () => {
        if (supplierSearchCurrentPage > 0) {
            supplierSearchCurrentPage--;
            loadSuppliers(false);
        }
    });
    container.appendChild(prevBtn);

    // Диапазон видимых страниц (максимум 5)
    const maxVisible = 5;
    let start = Math.max(0, supplierSearchCurrentPage - Math.floor(maxVisible / 2));
    let end = Math.min(supplierSearchTotalPages - 1, start + maxVisible - 1);
    if (end - start + 1 < maxVisible) {
        start = Math.max(0, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
        const btn = document.createElement('button');
        btn.textContent = i + 1;
        btn.classList.add('pagination__btn');
        if (i === supplierSearchCurrentPage) btn.classList.add('active');
        btn.addEventListener('click', () => {
            supplierSearchCurrentPage = i;
            loadSuppliers(false);
        });
        container.appendChild(btn);
    }

    // Стрелка "Вперед"
    const nextBtn = document.createElement('button');
    nextBtn.textContent = '›';
    nextBtn.classList.add('pagination__btn', 'pagination__nav');
    nextBtn.disabled = (supplierSearchCurrentPage === supplierSearchTotalPages - 1);
    nextBtn.addEventListener('click', () => {
        if (supplierSearchCurrentPage < supplierSearchTotalPages - 1) {
            supplierSearchCurrentPage++;
            loadSuppliers(false);
        }
    });
    container.appendChild(nextBtn);
}

function initSupplierSearchModal() {
    const modal = document.getElementById('supplierSearchModal');
    if (!modal) return;

    // Открытие по кнопкам .open-supplier-search
    document.querySelectorAll('.open-supplier-search').forEach(btn => {
        btn.addEventListener('click', () => {
            // Сбросить поиск и страницу
            const searchInput = document.getElementById('supplierSearchInput');
            if (searchInput) searchInput.value = '';
            supplierSearchCurrentPage = 0;
            modal.classList.add('active');
            loadSuppliers(true);
        });
    });

    // Поиск с debounce и сбросом страницы
    const searchInput = document.getElementById('supplierSearchInput');
    if (searchInput) {
        let debounceTimer;
        searchInput.addEventListener('input', () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                supplierSearchCurrentPage = 0;
                loadSuppliers(true);
            }, 300);
        });
    }

    // Закрытие модалки
    const closeButtons = modal.querySelectorAll('.modal__close, .modal-order__overlay');
    closeButtons.forEach(btn => {
        btn.addEventListener('click', () => modal.classList.remove('active'));
    });
}


// function renderPagination() {
//     const container = document.querySelector('.pagination-container');
//     if (!container) return;
//     container.innerHTML = '';
//     if (totalPages <= 1) return;

//     // Стрелка "Назад"
//     const prevBtn = document.createElement('button');
//     prevBtn.textContent = '‹';
//     prevBtn.classList.add('pagination__btn', 'pagination__nav');
//     if (suppliesState.page === 0) prevBtn.disabled = true;
//     prevBtn.addEventListener('click', () => {
//         if (suppliesState.page > 0) {
//             suppliesState.page--;
//             loadSupplies();
//         }
//     });
//     container.appendChild(prevBtn);

//     // Определяем диапазон видимых страниц (например, 5)
//     const maxVisible = 5;
//     let start = Math.max(0, suppliesState.page - Math.floor(maxVisible / 2));
//     let end = Math.min(totalPages - 1, start + maxVisible - 1);
//     if (end - start + 1 < maxVisible) {
//         start = Math.max(0, end - maxVisible + 1);
//     }

//     for (let i = start; i <= end; i++) {
//         const btn = document.createElement('button');
//         btn.textContent = i + 1;
//         btn.classList.add('pagination__btn');
//         if (i === suppliesState.page) btn.classList.add('active');
//         btn.addEventListener('click', () => {
//             suppliesState.page = i;
//             loadSupplies();
//         });
//         container.appendChild(btn);
//     }

//     // Стрелка "Вперед"
//     const nextBtn = document.createElement('button');
//     nextBtn.textContent = '›';
//     nextBtn.classList.add('pagination__btn', 'pagination__nav');
//     if (suppliesState.page === totalPages - 1) nextBtn.disabled = true;
//     nextBtn.addEventListener('click', () => {
//         if (suppliesState.page < totalPages - 1) {
//             suppliesState.page++;
//             loadSupplies();
//         }
//     });
//     container.appendChild(nextBtn);
// }   

function formatAddress(address) {
    if (!address) return '';
    return `${address.nameCity || ''}, ${address.street || ''} ${address.home || ''}`;
}

let selectedSupplierId = null;

function selectSupplier(supplier) {
    selectedSupplierId = supplier.id;

    document.getElementById('supplierInput').value = supplier.name;

    // закрыть модалку
    document.getElementById('supplierSearchModal').classList.remove('active');
}

document.getElementById('supplierSearchInput').addEventListener('input', (e) => {
    loadSuppliers(0, e.target.value);
});
   
 document.addEventListener('DOMContentLoaded', () => {

    // открыть модалку
    initSupplierSearchModal();


    // поиск
    const searchInput = document.getElementById('supplierSearchInput');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            loadSuppliers(0, e.target.value);
        });
    }

    // закрытие модалки
    document.querySelectorAll('.modal__close').forEach(button => {
        button.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal-order');
            if (modal) {
                modal.classList.remove('active');
            }
        });
    });

    // закрытие по клику на overlay
    document.querySelectorAll('.modal-order__overlay').forEach(overlay => {
        overlay.addEventListener('click', (e) => {
            const modal = e.target.closest('.modal-order');
            if (modal) modal.classList.remove('active');
        });
    });

});

document.addEventListener('DOMContentLoaded', () => {

    const supplierInput = document.getElementById('supplierInput');
    const resetBtn = document.querySelector('.supplies-supplier__reset');

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            // очистить input
            supplierInput.value = '';
            
            // сбросить выбранный ID
            suppliesState.selectedSupplierId = null;

            // перезагрузить таблицу (все поставки)
            loadSupplies(0);
        });
    }

});


 document.querySelector('.userstable').addEventListener('click', async (e) => {
    const menuItem = e.target.closest('.actions__item');
    if (!menuItem) return;

    const action = menuItem.textContent.trim();
    const row = menuItem.closest('tr');
    if (!row || !row.dataset.supplyId) return;
    const supplyId = row.dataset.supplyId;

    if (action === 'Редактировать') {
        openSupplyEdit(supplyId);
    } 
    else if (action === 'Удалить') {
        if (!confirm('Удалить поставку?')) return;
        try {
            const response = await fetch(`/api3/supply-entry/${supplyId}`, {
                method: 'DELETE'
            });
            if (!response.ok) throw new Error('Ошибка удаления');
            alert('Поставка удалена');
            if (window.isEditMode && window.editSupplyEntryId == supplyId) {
                resetForm(); // закрыть форму, если удалили редактируемую
            } else {
                loadSupplies(); // обновить таблицу
            }
        } catch (err) {
            console.error(err);
            alert('Не удалось удалить поставку');
        }
    }
});



//работа с поставстакми
   const suppliesState = {
    page: 0,
    size: 10,
    selectedSupplierId: null,
    invoiceNumber: null,
    dateSupplies: null
};

async function loadSupplies() {
    const response = await fetch('/api3/supplies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            page: suppliesState.page,
            size: suppliesState.size,
            sortedField: 'dateSupplies',
            sortDirection: 'DESC',
            invoiceNumber: suppliesState.invoiceNumber || null,
            dateSupplies: suppliesState.dateSupplies || null,
            counterpartyId: suppliesState.selectedSupplierId || null
        })
    });

    const data = await response.json();
    // Предполагаем, что бэкенд возвращает countPage (общее количество страниц)
    totalPages = data.countPage || 0;
    // При необходимости синхронизируем текущую страницу с тем, что вернул бэкенд (если pageNumber есть)
    if (data.pageNumber !== undefined) suppliesState.page = data.pageNumber;
    renderSupplies(data.supplyListResponseDtos, data.pageNumber || 0, data.elementToPage || suppliesState.size);
    renderPagination();   // ← добавить
}
   
   document.addEventListener('DOMContentLoaded', () => {

    loadSupplies();

    document.getElementById('invoiceInput')?.addEventListener('input', (e) => {
        suppliesState.invoiceNumber = e.target.value || null;
        suppliesState.page = 0;
        loadSupplies();
    });

    document.getElementById('dateInput')?.addEventListener('change', (e) => {
        suppliesState.dateSupplies = e.target.value || null;
        suppliesState.page = 0;
        loadSupplies();
    });

});

function selectSupplier(supplier) {
    suppliesState.selectedSupplierId = supplier.id;

    document.getElementById('supplierInput').value = supplier.name;
    document.getElementById('supplierSearchModal').classList.remove('active');

    suppliesState.page = 0;
    loadSupplies();
}

function formatDate(date) {
    if (!date) return '';
    return new Date(date).toLocaleDateString('ru-RU');
}


function renderSupplies(list, pageNumber, pageSize) {
    const tbody = document.querySelector('.userstable .tablebody'); // уточните селектор, если нужно
    if (!tbody) return;
    tbody.innerHTML = '';
console.log('Supplies from server:', list);
list.forEach(supply => console.log('sum field:', supply.sum, supply));

    list.forEach((supply, index) => {
        const globalIndex = pageNumber * pageSize + index + 1;
        const tr = document.createElement('tr');
        tr.dataset.supplyId = supply.id;
        tr.innerHTML = `
            <td class="tableactions">
                <div class="actions">
                    <div class="actionstrigger">☰</div>
                    <div class="actions__menu">
                        <div class="actions__item">Редактировать</div>
                        <div class="actions__item">Печать</div>
                        <div class="actions__item">Удалить</div>
                    </div>
                </div>
            </td>
            <td>${globalIndex}</td>
            <td>${formatDate(supply.dateSupplies)}</td>
            <td>${supply.invoiceNumber || ''}</td>
            <td>${supply.counterpartyClientDto?.name || ''}</td>
            <td>${formatMoney(supply.sum)}</td>
        `;
        tr.addEventListener('dblclick', () => openSupplyEdit(supply.id));
        tbody.appendChild(tr);
    });
}


const suppliesPage = document.getElementById('suppliesPage');
const formPage = document.getElementById('supplyFormPage');

function openSupplyForm() {
    suppliesPage.style.display = 'none';
    formPage.style.display = 'block';
}

function closeSupplyForm() {
    formPage.style.display = 'none';
    suppliesPage.style.display = 'block';
}


//обновление и открытие с двойным кликом таблицы
async function openSupplyEdit(id) {

    window.isEditMode = true;
    window.editSupplyEntryId = id;

    openSupplyForm(); // 🔥 обязательно

    const entry = await fetch(`/api3/supplies-entry/${id}`).then(r => r.json());
    const supplies = await fetch(`/api3/supplies/${id}`).then(r => r.json());

    fillSupplyForm(entry, supplies);
}

async function updateProductPrice(productId, newRetailPrice ) {
    try {
        const res = await fetch(`/api3/product/${productId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ retailPrice: newRetailPrice  })
        });
        if (!res.ok) {
            const error = await res.text();
            console.error('Ошибка обновления цены товара:', error);
            return false;
        }
        return true;
    } catch (e) {   
        console.error(e);
        return false;
    }
}

document.getElementById('saveSupply').addEventListener('click', async () => {
    let success = false;

    if (window.isEditMode) {
        await updateSupplyEntry();
    } else {
        await createSupplyEntry();
    }
    
  if (success) {
        window.selectedProductId = null; // сбрасываем только если сохранили
    }
});

document.getElementById('saveAndExitSupply').addEventListener('click', async () => {
    // Сначала сохраняем
    if (window.isEditMode) {
        await updateSupplyEntry();
    } else {
        await createSupplyEntry();
    }
    // Затем полностью сбрасываем форму и возвращаемся к списку
    resetForm(); // у вас уже есть эта функция
    window.selectedProductId = null;
       closeSupplyForm(); 
});



function formatMoney(amount) {
    if (amount === undefined || amount === null) return '0.00 ₽';
    const num = typeof amount === 'number' ? amount : parseFloat(amount);
    if (isNaN(num)) return '0.00 ₽';
    const parts = num.toFixed(2).split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return parts.join('.') + ' ₽';
}

async function createSupplyEntry() {
    console.log('Saving supply with counterpartyId:', window.selectedSupplierId);

    // Валидация формы (проверяет все поля и корзину)
    if (!validateSupplyForm()) return false;

    const dateInput = document.getElementById('supplyDate');
    if (!dateInput || !dateInput.value) {
        alert('Укажите дату поставки');
        return false;
    }
    if (!window.selectedSupplierId) {
        alert('Выберите поставщика');
        return false;
    }

    const headerDto = {
        invoiceNumber: document.querySelector('.supply-row input')?.value || null,
        dateSupplies: dateInput.value,
        counterpartyId: window.selectedSupplierId,
        transportExploits: parseFloat(document.querySelector('.transport-expenses')?.value) || 0,
        supplyCreateDto: null,
        paymentCreateDto: null
    };

    try {
        // 1. Создаём заголовок поставки
        const createRes = await fetch('/api3/supply-entry', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(headerDto)
        });

        if (!createRes.ok) {
            const errorText = await createRes.text();
            console.error('Server error:', errorText);
            alert('Ошибка создания поставки: ' + errorText);
            return false;
        }

        // Получаем ID созданной записи
        let supplyEntryId;
        const contentType = createRes.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
            const data = await createRes.json();
            supplyEntryId = typeof data === 'number' ? data : data.id;
        } else {
            const location = createRes.headers.get('Location');
            if (location) {
                supplyEntryId = location.split('/').pop();
            }
        }

        if (!supplyEntryId) {
            alert('Не удалось получить ID созданной поставки');
            return false;
        }

        // 2. Добавляем все товары из корзины
        let allSuccess = true;
        for (const item of cartItems) {
            const supplyDto = {
                productId: item.productId,
                purchasePrice: item.price,
                quantity: item.quantity
            };
            console.log('Добавление item:', JSON.stringify(item))
            const addRes = await fetch(`/api3/supply/${supplyEntryId}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(supplyDto)
            });
            if (!addRes.ok) {
                console.error(`Ошибка добавления товара ${item.name}`);
                allSuccess = false;
            }
        }

        // 3. Обновление цен, если нужно
        for (const item of cartItems) {
            if (item.shouldUpdatePrice && item.newRetailPrice && !isNaN(item.newRetailPrice) && item.newRetailPrice > 0) {
                await updateProductPrice(item.productId, item.newRetailPrice);
            }
        }

        if (allSuccess) {
            alert('Поставка создана');
            return true;
        } else {
            alert('Поставка не создана, товары не добавлены');
            return false; // всё равно считаем успехом, так как заголовок создан
        }

    } catch (err) {
        console.error('Неожиданная ошибка при создании поставки:', err);
        alert('Произошла ошибка при создании поставки');
        return false;
    }
}

async function updateSupplyEntry() {
    if (!validateSupplyForm()) return; 
    const supplyEntryId = window.editSupplyEntryId;
    if (!supplyEntryId) {
        alert('ID поставки не найден');
        return;
    }

    // --- Обновление заголовка (как у вас уже есть) ---
    const dateInput = document.getElementById('supplyDate');
    if (!dateInput || !dateInput.value) {
        alert('Укажите дату поставки');
        return;
    }
    const headerDto = {
        invoiceNumber: document.querySelector('.supply-form__supply input')?.value || null,
        dateSupplies: dateInput.value,
        counterpartyId: window.selectedSupplierId,
        transportExploits: parseFloat(document.querySelector('.transport-expenses')?.value) || 0
    };
        try {

    const updateHeaderRes = await fetch(`/api3/supply/${supplyEntryId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(headerDto)
    });
    if (!updateHeaderRes.ok) throw new Error('Ошибка обновления заголовка');

    // --- Синхронизация товаров ---
    // Получаем текущие товары из БД
    const currentRes = await fetch(`/api3/supplies/${supplyEntryId}`);
    const currentSupplies = await currentRes.json();

    // Удаляем все существующие товары
    for (const oldItem of currentSupplies) {
        await fetch(`/api3/supply/${oldItem.id}`, { method: 'DELETE' });
    }

    console.log('supplyEntryId:', supplyEntryId);
if (!supplyEntryId) {
    alert('Ошибка: ID поставки не определён');
    return;
}

    // Добавляем все товары из текущей корзины
    for (const item of cartItems) {
        const supplyDto = {
            productId: item.productId,
            purchasePrice: item.price,
            quantity: item.quantity
        };
        console.log('Отправка товара:', supplyDto);

        const addRes = await fetch(`/api3/supply/${supplyEntryId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(supplyDto)
        });
        if (!addRes.ok) console.error(`Ошибка добавления товара ${item.name}`);
    }

for (const item of cartItems) {
    if (item.shouldUpdatePrice && item.newRetailPrice && !isNaN(item.newRetailPrice) && item.newRetailPrice > 0) {
        await updateProductPrice(item.productId, item.newRetailPrice);
    }
}

  alert('Поставка обновлена');
        return true;
    } catch (err) {
        console.error('Ошибка при обновлении поставки:', err);
        alert('Не удалось обновить поставку');
        return false;
    }
}


function resetForm() {
    cartItems.length = 0;
    renderCart();
    window.isEditMode = false;
    window.editSupplyEntryId = null;
    window.selectedSupplierId = null;

    // Очистка полей заголовка
   
    const supplierInput = document.querySelector('.supply-form__supply .combobox input');
    if (supplierInput) supplierInput.value = '';
    const transportInput = document.querySelector('.transport-expenses');
    if (transportInput) transportInput.value = '';
    const invoiceInput = document.querySelector('.supply-row input');
    if (invoiceInput) invoiceInput.value = '';

    // Очистка полей товара
    const productNameInput = document.querySelector('.supply-product-search .combobox__input');
    const quantityField = document.querySelector('.supply-product-fields .supply-product-field:first-child input');
    const stockCardValue = document.querySelector('.supply-product-card .supply-product-info div:first-child .card-value');
    const unitCardValue = document.querySelector('.supply-product-card .supply-product-info div:last-child .card-value');
    const oldPriceInput = document.querySelector('.supply-price-info input[disabled]');
    const newPriceInput = document.getElementById('newPurchasePrice');
    if (productNameInput) productNameInput.value = '';
    if (quantityField) quantityField.value = '';
    if (stockCardValue) stockCardValue.textContent = '';
    if (unitCardValue) unitCardValue.textContent = '';
    if (oldPriceInput) oldPriceInput.value = '';
    if (newPriceInput) newPriceInput.value = '';

    // Скрыть блок обновления цены и сбросить чекбокс
    const priceUpdateBlock = document.getElementById('priceUpdateBlock');
    if (priceUpdateBlock) priceUpdateBlock.style.display = 'none';
    const updateCheckbox = document.getElementById('updateProductPriceCheckbox');
    if (updateCheckbox) updateCheckbox.checked = false;

    lastSelectedProductId = null;
    originalCartItems = [];

    closeSupplyForm();
    loadSupplies();
}

function fillSupplyForm(entry, supplies) {
    // Заполняем поставщика
    const supplierField = document.querySelector('.supply-form__supply .combobox input');
    if (supplierField) supplierField.value = entry.counterpartyClientDto?.name || '';
    window.selectedSupplierId = entry.counterpartyClientDto?.id || null;

    // Заполняем дату
    const dateInput = document.querySelector('input[type="date"]');
    if (dateInput) dateInput.value = entry.dateSupplies;

    // Заполняем накладную
    const invoiceInput = document.querySelector('.supply-row input');
    if (invoiceInput) invoiceInput.value = entry.invoiceNumber || '';

    // Заполняем транспорт
    const transportInput = document.querySelector('.transport-expenses');
    if (transportInput) transportInput.value = entry.transportExploits || 0;

    // Очищаем и заполняем корзину
    cartItems.length = 0;
    supplies.forEach(s => {
        cartItems.push({
            id: s.id,
            productId: s.productSupResponseDto?.id,
            name: s.productSupResponseDto?.name,
            quantity: s.quantity,
            price: parseFloat(s.purchasePrice),
            unit: s.productSupResponseDto?.unitMeasurementResponseDto?.name || ''
        });
    });

    lastSelectedProductId = null;
const priceUpdateBlock = document.getElementById('priceUpdateBlock');
if (priceUpdateBlock) priceUpdateBlock.style.display = 'none';
const updateCheckbox = document.getElementById('updateProductPriceCheckbox');
if (updateCheckbox) updateCheckbox.checked = false;

        originalCartItems = cartItems.map(item => ({ ...item }));
    renderCart();
}






function attachDeleteHandlers() {
    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', async (e) => {
            const index = e.target.dataset.index;
            const item = cartItems[index];
if (!confirm('Удалить товар?')) return;
            // если есть id → это уже из БД
            if (item.id) {
                try {
                    await fetch(`/api3/supply/${item.id}`, {
                        method: 'DELETE'
                    });
                } catch (e) {
                    console.error('Ошибка удаления', e);
                }
            }

            // удаляем из массива
            cartItems.splice(index, 1);

            renderCart();
        });
    });
}



//работа с продуктом на второй форме
document.addEventListener('DOMContentLoaded', () => {

    const modal = document.getElementById('materialSearchModal');
    const searchInput = document.getElementById('materialSearchInput');
    const tableBody = document.getElementById('materialSearchTable');

    const productForm = {
        nameInput: document.querySelector('.supply-product-search .combobox__input'),
        quantityInput: document.querySelector('.supply-product-fields input:nth-child(1)'),
        oldPriceInput: document.querySelector('.supply-price-info input[disabled]'),
        newPriceInput: document.querySelector('.supply-price-info input:not([disabled])'),
        stockInfo: document.querySelector('.supply-product-card .supply-product-info .card-value:nth-child(1)'),
        unitMeasurement: document.querySelector('.supply-product-card .supply-product-info .card-value:nth-child(2)')
    };

    // открыть модалку
    document.getElementById('open-material-search').addEventListener('click', () => {
document.getElementById('open-material-search').addEventListener('click', openSupplySearchModal);
        loadProducts();
    });

    // закрытие модалки
 const closeModal = () => modal.classList.remove('active');
    modal.querySelector('.modal__close').addEventListener('click', closeModal);
    modal.querySelector('.modal-order__overlay').addEventListener('click', closeModal);

    // поиск по имени
let debounceTimer;
searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
        supplyProductCurrentPage = 0;
        loadProducts(true);
    }, 300);
});
    let supplyProductCurrentPage = 0;
let supplyProductPageSize = 10;
let supplyProductTotalPages = 0;

  async function loadProducts(resetPage = true) {
    if (resetPage) supplyProductCurrentPage = 0;
    const name = document.getElementById('materialSearchInput')?.value.trim() || '';

    const requestBody = {
        page: supplyProductCurrentPage,
        size: supplyProductPageSize,
        sortedField: 'name',
        sortDirection: 'ASC',
        name: name,
        unitMeasurement: null
    };

    try {
        const response = await fetch('/api3/products', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestBody)
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();

        // Определяем массив товаров и количество страниц
        const products = data.productListDtoResponses || data.dtoList || [];
        supplyProductTotalPages = data.countPage || data.totalPages || 0;
        if (data.pageNumber !== undefined) supplyProductCurrentPage = data.pageNumber;

        renderProducts(products);
        renderSupplyPagination();
    } catch (err) {
        console.error('Ошибка загрузки товаров:', err);
        const tbody = document.getElementById('materialSearchTable');
        if (tbody) tbody.innerHTML = `<tr><td colspan="4">Ошибка: ${err.message}</td></tr>`;
    }
}


    function renderProducts(products) {
         const tbody = document.getElementById('materialSearchTable');
    if (!tbody) return;
    tbody.innerHTML = '';
    if (!products.length) {
        tbody.innerHTML = `<td><td colspan="4">Нет товаров</td></tr>`;
        return;
    }

    products.forEach(prod => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${escapeHtml(prod.name)}</td>
            <td>${prod.retailPrice || 0} ₽</td>
            <td>${escapeHtml(prod.unitMeasurement || '')}</td>
            <td>${prod.quantity || 0}</td>
        `;

            // по двойному клику переносим данные в форму
           tr.addEventListener('click', async () => {
    try {
        const res = await fetch(`/api3/product/${prod.id}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const detail = await res.json();
        window.selectedProductId = prod.id;
lastSelectedProductId = prod.id;
 // запоминаем ID для обновления цены
const priceUpdateBlock = document.getElementById('priceUpdateBlock');
if (priceUpdateBlock) priceUpdateBlock.style.display = 'block';
        // 1. Наименование товара
        const nameInput = document.querySelector('.supply-product-search .combobox__input');
        if (nameInput) nameInput.value = detail.name || '';

        // 2. Количество и закупочная цена
 const quantityInput = document.querySelector('.supply-product-fields .supply-product-field:first-child input');
         if (quantityInput) quantityInput.value = 1;

        // 3. Карточка товара
        const stockDiv = document.querySelector('.supply-product-card .supply-product-info div:first-child .card-value');
        const unitDiv = document.querySelector('.supply-product-card .supply-product-info div:last-child .card-value');

        // Получаем единицу измерения (если null, то пустая строка)
        const unitName = detail.unitMeasurementResponseDto?.name || '';

        if (stockDiv) {
            // На складе: количество + пробел + (единица измерения)
            const quantity = detail.quantity ?? 0;
            stockDiv.textContent = unitName ? `${quantity} (${unitName})` : `${quantity}`;
        }
        if (unitDiv) {
            // Ед. измерения: просто название
            unitDiv.textContent = unitName;
        }

        // 4. Старая и новая цена
        const oldPriceInput = document.querySelector('.supply-price-info input[disabled]');
        const newPriceInput = document.querySelector('.supply-price-info input:not([disabled])');
        if (oldPriceInput) oldPriceInput.value = detail.retailPrice || '';
        if (newPriceInput) newPriceInput.value = detail.retailPrice || '';

        const updateCheckbox = document.getElementById('updateProductPriceCheckbox');
if (updateCheckbox) updateCheckbox.checked = false;

    const productNameInput = document.querySelector('.supply-product-search .combobox__input');
    clearError(productNameInput);
    
    // Также очистить ошибку с блока поиска (если была)
    const productSearchBlock = document.querySelector('.supply-product-search');
    clearError(productSearchBlock);
        // 5. Закрыть модалку
        modal.classList.remove('active');
    } catch (e) {
        console.error('Ошибка при выборе товара:', e);
    }
});

            tableBody.appendChild(tr);
        });
    }


function renderSupplyPagination() {
    const container = document.querySelector('#materialSearchModal .pagination-container');
    if (!container) return;
    container.innerHTML = '';
    if (supplyProductTotalPages <= 1) return;

    // Стрелка "Назад"
    const prevBtn = document.createElement('button');
    prevBtn.textContent = '‹';
    prevBtn.classList.add('pagination__btn', 'pagination__nav');
    prevBtn.disabled = (supplyProductCurrentPage === 0);
    prevBtn.addEventListener('click', () => {
        if (supplyProductCurrentPage > 0) {
            supplyProductCurrentPage--;
            loadProducts(false);
        }
    });
    container.appendChild(prevBtn);

    // Диапазон видимых страниц (максимум 5)
    const maxVisible = 5;
    let start = Math.max(0, supplyProductCurrentPage - Math.floor(maxVisible / 2));
    let end = Math.min(supplyProductTotalPages - 1, start + maxVisible - 1);
    if (end - start + 1 < maxVisible) {
        start = Math.max(0, end - maxVisible + 1);
    }

    for (let i = start; i <= end; i++) {
        const btn = document.createElement('button');
        btn.textContent = i + 1;
        btn.classList.add('pagination__btn');
        if (i === supplyProductCurrentPage) btn.classList.add('active');
        btn.addEventListener('click', () => {
            supplyProductCurrentPage = i;
            loadProducts(false);
        });
        container.appendChild(btn);
    }

    // Стрелка "Вперед"
    const nextBtn = document.createElement('button');
    nextBtn.textContent = '›';
    nextBtn.classList.add('pagination__btn', 'pagination__nav');
    nextBtn.disabled = (supplyProductCurrentPage === supplyProductTotalPages - 1);
    nextBtn.addEventListener('click', () => {
        if (supplyProductCurrentPage < supplyProductTotalPages - 1) {
            supplyProductCurrentPage++;
            loadProducts(false);
        }
    });
    container.appendChild(nextBtn);
}
function openSupplySearchModal() {
    const modal = document.getElementById('materialSearchModal');
    if (!modal) return;
    // Сброс поля поиска и страницы
    const searchInput = document.getElementById('materialSearchInput');
    if (searchInput) searchInput.value = '';
    supplyProductCurrentPage = 0;
    loadProducts(true);
    modal.classList.add('active');
}

    // ========== УПРАВЛЕНИЕ КОРЗИНОЙ ==========

// Элементы формы
const productNameInput = document.querySelector('.supply-product-search .combobox__input');

if (productNameInput) {
    productNameInput.addEventListener('input', () => {
        window.selectedProductId = null;
    });
}

const quantityField = document.querySelector('.supply-product-fields .supply-product-field:first-child input');
const purchasePriceField = document.querySelector('.supply-product-fields .supply-product-field:last-child input');
const stockCardValue = document.querySelector('.supply-product-card .supply-product-info div:first-child .card-value');
const unitCardValue = document.querySelector('.supply-product-card .supply-product-info div:last-child .card-value');
const oldPriceInput = document.querySelector('.supply-price-info input[disabled]');
const newPriceInput = document.querySelector('.supply-price-info input:not([disabled])');

// Кнопки действий
const addBtn = document.querySelector('.supply-product-actions .btn--primary');
const clearBtn = document.querySelector('.supply-product-actions .btn:not(.btn--primary)');

// Элементы для отображения итогов
const totalQtySpan = document.querySelector('.supply-summary div:first-child b');
const totalSumSpan = document.querySelector('.supply-summary div:last-child b');
const tbody = document.querySelector('.supply-table .tablebody');

// Функция очистки формы
function clearProductForm() {
    if (productNameInput) productNameInput.value = '';
    if (quantityField) quantityField.value = 1;
    if (purchasePriceField) purchasePriceField.value = '';
    if (stockCardValue) stockCardValue.textContent = '';
    if (unitCardValue) unitCardValue.textContent = '';
    if (oldPriceInput) oldPriceInput.value = '';
     if (newPriceInput) newPriceInput.value = '';
    if (quantityField) quantityField.value = ''; 
     const updateCheckbox = document.getElementById('updateProductPriceCheckbox');
    if (updateCheckbox) updateCheckbox.checked = false; 

        const priceUpdateBlock = document.getElementById('priceUpdateBlock');
    if (priceUpdateBlock) priceUpdateBlock.style.display = 'none';

 window.selectedProductId = null;
}

// Функция отрисовки таблицы и пересчёта итогов


// Вспомогательная функция для защиты от XSS


// Добавление товара в корзину
function addToCart() {
    // Проверяем, что выбран товар и заполнены поля
    const name = productNameInput ? productNameInput.value.trim() : '';
    const quantity = quantityField ? parseFloat(quantityField.value) : 0;
    const price = purchasePriceField ? parseFloat(purchasePriceField.value) : 0;
    const unit = unitCardValue ? unitCardValue.textContent.trim() : '';
console.log('selectedProductId:', window.selectedProductId)
   if (!window.selectedProductId) {   // ← добавьте эту проверку
        alert('Ошибка: товар не выбран. Откройте модалку и выберите позицию двойным кликом.');
        return;
    }

    if (!name) {
        alert('Выберите товар из модального окна');
        return;
    }
    if (isNaN(quantity) || quantity <= 0) {
        alert('Количество должно быть больше 0');
        return;
    }
    if (isNaN(price) || price <= 0) {
        alert('Закупочная цена должна быть больше 0');
        return;
    }

        const shouldUpdatePrice = document.getElementById('updateProductPriceCheckbox')?.checked || false;
    const newPriceInput = document.getElementById('newPurchasePrice');
    const newRetailPrice = newPriceInput ? parseFloat(newPriceInput.value) : null;

    // Добавляем в массив
    cartItems.push({
        productId: window.selectedProductId,
        name: name,
        quantity: quantity,
        price: price,
        unit: unit,
        shouldUpdatePrice: shouldUpdatePrice,      // сохраняем флаг
        newRetailPrice: shouldUpdatePrice ? newRetailPrice : null  // сохраняем новую цену
    });
console.log('Добавлен товар:', {
    productId: window.selectedProductId,
    name: name,
    quantity: quantity,
    price: price
});
console.log('Текущая корзина:', cartItems);
    // Перерисовываем таблицу
    renderCart();
   const productInput = document.querySelector('.supply-product-search .combobox__input');
    clearError(productInput);
    clearProductForm();
    window.selectedProductId = null;
}

if (addBtn) addBtn.addEventListener('click', addToCart);
if (clearBtn) clearBtn.addEventListener('click', clearProductForm);


});
   
   
   
//правая часть формы работа
// Правая часть формы – модалка выбора поставщика (с пагинацией)
document.addEventListener('DOMContentLoaded', () => {
    const supplierModal = document.getElementById('supplierSearchModal');
    const supplierInputField = document.querySelector('.supply-form__supply .combobox input');
    const supplierTableBody = document.getElementById('supplierSearchTable');
    const supplierSearchInput = document.getElementById('supplierSearchInput');
    const openSupplierBtn = document.getElementById('open-supplier-search');

    if (!supplierModal || !supplierInputField || !supplierTableBody) {
        console.warn('Элементы модалки поставщика не найдены');
        return;
    }

    let supplyFormSupplierCurrentPage = 0;
    const supplyFormSupplierPageSize = 5;
    let supplyFormSupplierTotalPages = 0;

    // Загрузка поставщиков с пагинацией
    async function loadSuppliers(resetPage = true) {
        if (resetPage) supplyFormSupplierCurrentPage = 0;
        const name = supplierSearchInput?.value.trim() || '';

        const requestBody = {
            page: supplyFormSupplierCurrentPage,
            size: supplyFormSupplierPageSize,
            sortedField: 'name',
            sortDirection: 'ASC',
            name: name
        };

        try {
            const response = await fetch('/api2/suppliers', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestBody)
            });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const data = await response.json();

            const suppliers = data.dtoList || [];
            supplyFormSupplierTotalPages = data.countPage || data.totalPages || 0;
            if (data.pageNumber !== undefined) supplyFormSupplierCurrentPage = data.pageNumber;

            renderSuppliers(suppliers);
            renderSupplierPagination();
        } catch (err) {
            console.error('Ошибка загрузки поставщиков:', err);
            supplierTableBody.innerHTML = `<td><td colspan="5">Ошибка: ${err.message}</td></tr>`;
        }
    }

    // Отрисовка таблицы поставщиков
    function renderSuppliers(suppliers) {
        supplierTableBody.innerHTML = '';
        if (!suppliers.length) {
            supplierTableBody.innerHTML = `<tr><td colspan="5">Ничего не найдено<\/tr>`;
            return;
        }

        suppliers.forEach((supplier, index) => {
            const tr = document.createElement('tr');
            const rowNumber = supplyFormSupplierCurrentPage * supplyFormSupplierPageSize + index + 1;
            const address = supplier.addressResponseDto;
            let addressText = '';
            if (address) {
                addressText = [address.nameCity, address.street, address.home]
                    .filter(Boolean).join(', ');
            }

            tr.innerHTML = `
                <td>${rowNumber}</td>
                <td>${escapeHtml(supplier.name || '')}</td>
                <td>${escapeHtml(supplier.contactNumber || '')}</td>
                <td>${escapeHtml(addressText)}</td>
                <td>${escapeHtml(supplier.email || '')}</td>
            `;
            tr.addEventListener('dblclick', () => {
                supplierInputField.value = supplier.name;
                window.selectedSupplierId = supplier.id;
                clearError(supplierInputField);
                closeSupplierModal();
            });
            supplierTableBody.appendChild(tr);
        });
    }

    // Пагинация
    function renderSupplierPagination() {
        const container = supplierModal.querySelector('.pagination-container');
        if (!container) return;
        container.innerHTML = '';
        if (supplyFormSupplierTotalPages <= 1) return;

        const prevBtn = document.createElement('button');
        prevBtn.textContent = '‹';
        prevBtn.classList.add('pagination__btn', 'pagination__nav');
        prevBtn.disabled = (supplyFormSupplierCurrentPage === 0);
        prevBtn.addEventListener('click', () => {
            if (supplyFormSupplierCurrentPage > 0) {
                supplyFormSupplierCurrentPage--;
                loadSuppliers(false);
            }
        });
        container.appendChild(prevBtn);

        const maxVisible = 5;
        let start = Math.max(0, supplyFormSupplierCurrentPage - Math.floor(maxVisible / 2));
        let end = Math.min(supplyFormSupplierTotalPages - 1, start + maxVisible - 1);
        if (end - start + 1 < maxVisible) start = Math.max(0, end - maxVisible + 1);

        for (let i = start; i <= end; i++) {
            const btn = document.createElement('button');
            btn.textContent = i + 1;
            btn.classList.add('pagination__btn');
            if (i === supplyFormSupplierCurrentPage) btn.classList.add('active');
            btn.addEventListener('click', () => {
                supplyFormSupplierCurrentPage = i;
                loadSuppliers(false);
            });
            container.appendChild(btn);
        }

        const nextBtn = document.createElement('button');
        nextBtn.textContent = '›';
        nextBtn.classList.add('pagination__btn', 'pagination__nav');
        nextBtn.disabled = (supplyFormSupplierCurrentPage === supplyFormSupplierTotalPages - 1);
        nextBtn.addEventListener('click', () => {
            if (supplyFormSupplierCurrentPage < supplyFormSupplierTotalPages - 1) {
                supplyFormSupplierCurrentPage++;
                loadSuppliers(false);
            }
        });
        container.appendChild(nextBtn);
    }

    function openSupplierModal() {
        supplierModal.classList.add('active');
        if (supplierSearchInput) supplierSearchInput.value = '';
        supplyFormSupplierCurrentPage = 0;
        loadSuppliers(true);
    }

    function closeSupplierModal() {
        supplierModal.classList.remove('active');
    }

    // Обработчики
    if (openSupplierBtn) openSupplierBtn.addEventListener('click', openSupplierModal);
    const closeBtn = supplierModal.querySelector('.modal__close');
    const overlay = supplierModal.querySelector('.modal-order__overlay');
    if (closeBtn) closeBtn.addEventListener('click', closeSupplierModal);
    if (overlay) overlay.addEventListener('click', closeSupplierModal);

    // Поиск с debounce
    if (supplierSearchInput) {
        let debounceTimer;
        supplierSearchInput.addEventListener('input', () => {
            clearTimeout(debounceTimer);
            debounceTimer = setTimeout(() => {
                supplyFormSupplierCurrentPage = 0;
                loadSuppliers(true);
            }, 300);
        });
    }

    // Сброс выбранного ID при ручном вводе
    if (supplierInputField) {
        supplierInputField.addEventListener('input', () => {
            window.selectedSupplierId = null;
        });
    }

     function formatAddress(addr) {
        if (!addr) return '';
        return [addr.street, addr.city, addr.postcode].filter(Boolean).join(', ');
    }
});

   
   
   

document.addEventListener('DOMContentLoaded', () => {

    const paymentToggle = document.getElementById('payment-toggle');
    const paymentForm = document.querySelector('.supply-payment-form');
    const paymentSelect = paymentForm.querySelector('select');

    // показать/скрыть форму по чекбоксу
    paymentToggle.addEventListener('change', async () => {
        if (paymentToggle.checked) {
            paymentForm.style.display = 'block';

            // подгружаем методы оплаты
            try {
                const response = await fetch('/api1/payments'); // GET /payments
                const payments = await response.json();

                // очищаем селект
                paymentSelect.innerHTML = '';

                // добавляем опции
                payments.forEach(payment => {
                    const option = document.createElement('option');
                    option.value = payment.id;
                    option.textContent = payment.name;
                    paymentSelect.appendChild(option);
                });

            } catch (e) {
                console.error('Ошибка при загрузке методов оплаты', e);
            }

        } else {
            paymentForm.style.display = 'none';
        }
    });

});
   

document.getElementById('cancel-supply-form').addEventListener('click', () => {
    if (window.isEditMode && originalCartItems.length) {
        // Восстанавливаем исходное состояние корзины
        cartItems.length = 0;
        originalCartItems.forEach(item => cartItems.push({ ...item }));
        renderCart();
        
    }
   // Очищаем все ошибки в форме поставки
    const formContainer = document.getElementById('supplyFormPage');
    if (formContainer) clearAllErrors(formContainer);
    // Также сбросить ошибки у полей ввода (на всякий случай)
    const inputs = formContainer.querySelectorAll('.error-input');
    inputs.forEach(input => clearError(input));
    
    lastSelectedProductId = null;
const priceUpdateBlock = document.getElementById('priceUpdateBlock');
if (priceUpdateBlock) priceUpdateBlock.style.display = 'none';
const updateCheckbox = document.getElementById('updateProductPriceCheckbox');
if (updateCheckbox) updateCheckbox.checked = false;
const newPriceInput = document.getElementById('newPurchasePrice');
if (newPriceInput) newPriceInput.value = '';
    resetForm(); // закрывает форму и очищает поля
});





document.addEventListener('DOMContentLoaded', () => {
    const dateInput = document.querySelector('.supply-form__supply input[type="date"]');
    if (dateInput) {
        const today = new Date().toISOString().split('T')[0]; // формирует YYYY-MM-DD
        dateInput.value = today;
    }
});





function clearSupplyForm() {
    // 1. Корзина и таблица товаров
    cartItems.length = 0;
    if (typeof renderCart === 'function') renderCart();

    // 2. Поля товара (левая часть)
    const productNameInput = document.querySelector('.supply-product-search .combobox__input');
    if (productNameInput) productNameInput.value = '';
    const quantityField = document.querySelector('.supply-product-fields .supply-product-field:first-child input');
    if (quantityField) quantityField.value = '';
    const priceField = document.querySelector('.supply-product-fields .supply-product-field:last-child input');
    if (priceField) priceField.value = '';
    const stockDiv = document.querySelector('.supply-product-card .supply-product-info div:first-child .card-value');
    if (stockDiv) stockDiv.textContent = '';
    const unitDiv = document.querySelector('.supply-product-card .supply-product-info div:last-child .card-value');
    if (unitDiv) unitDiv.textContent = '';
    const oldPrice = document.querySelector('.supply-price-info input[disabled]');
    if (oldPrice) oldPrice.value = '';
    const newPrice = document.querySelector('.supply-price-info input:not([disabled])');
    if (newPrice) newPrice.value = '';

    // 3. Поставщик (правая часть)
    const supplierInput = document.querySelector('.supply-form__supply .combobox input');
    if (supplierInput) supplierInput.value = '';
    window.selectedSupplierId = null;

    // 4. Накладная и транспорт
    const invoiceInput = document.querySelector('.supply-row input');
    if (invoiceInput) invoiceInput.value = '';
    const transportInput = document.querySelector('.transport-expenses');
    if (transportInput) transportInput.value = '';

    // 5. Дата поставки (сегодняшняя)
    const dateInput = document.querySelector('.supply-form__supply input[type="date"]');
    if (dateInput) {
        const today = new Date().toISOString().split('T')[0];
        dateInput.value = today;
    }

    // 6. Оплата
    const paymentToggle = document.getElementById('payment-toggle');
    if (paymentToggle) {
        paymentToggle.checked = false;
        const paymentForm = document.querySelector('.supply-payment-form');
        if (paymentForm) paymentForm.style.display = 'none';
    }
    const paymentAmount = document.querySelector('.supply-payment-form input');
    if (paymentAmount) paymentAmount.value = '';
    const paymentMethod = document.querySelector('.supply-payment-form select');
    if (paymentMethod) paymentMethod.selectedIndex = 0;
    const paymentComment = document.querySelector('.supply-payment-form textarea');
    if (paymentComment) paymentComment.value = '';

    // 7. ID выбранного товара
    window.selectedProductId = null;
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

function validateSupplyForm() {
    const formContainer = document.getElementById('supplyFormPage');
    if (!formContainer) return false;
    
    clearAllErrors(formContainer); // очищаем старые ошибки
    let isValid = true;

    // ----- 1. Поставщик (обязателен) -----
    const supplierInput = document.querySelector('.supply-form__supply .combobox input');
    if (!window.selectedSupplierId || !supplierInput?.value.trim()) {
        showError(supplierInput, 'Выберите поставщика');
        isValid = false;
    }

// ----- 2. Дата поставки (обязательна) -----
const dateInput = document.getElementById('supplyDate');
if (!dateInput?.value) {
    showError(dateInput, 'Укажите дату поставки');
    isValid = false;
}

    // ----- 3. Накладная (если заполнена – не более 15 символов) -----
    const invoiceInput = document.querySelector('.supply-row input');
    const invoiceValue = invoiceInput?.value.trim() || '';
    if (invoiceValue.length > 15) {
        showError(invoiceInput, 'Номер накладной не должен превышать 15 символов');
        isValid = false;
    }

    // ----- 4. Транспортные расходы (не отрицательные) -----
    const transportInput = document.querySelector('.transport-expenses');
    const transportValue = parseFloat(transportInput?.value);
    if (transportInput?.value && (isNaN(transportValue) || transportValue < 0)) {
        showError(transportInput, 'Транспортные расходы не могут быть отрицательными');
        isValid = false;
    }

    /// ----- 5. Корзина с товарами (хотя бы один товар) -----
if (!cartItems.length) {
    const productInput = document.querySelector('.supply-product-search .combobox__input');
    showError(productInput, 'Выберите товар и добавьте его в корзину');
    isValid = false;
} else {
    // проверка количества
    for (let i = 0; i < cartItems.length; i++) {
        const item = cartItems[i];
        if (item.quantity > 99999) {
            // ошибка на таблице или на строке
            const table = document.querySelector('.supply-table');
            showError(table, 'Количество не может превышать 99999');
            isValid = false;
            break;
        }
    }
}

    // ----- 6. Оплата (если включена) -----
    const paymentToggle = document.getElementById('payment-toggle');
    if (paymentToggle?.checked) {
        const paymentAmountInput = document.querySelector('.supply-payment-form input');
        const paymentAmount = parseFloat(paymentAmountInput?.value);
        const paymentMethodSelect = document.querySelector('.supply-payment-form select');
        
        if (!paymentAmountInput?.value || isNaN(paymentAmount) || paymentAmount <= 0) {
            showError(paymentAmountInput, 'Введите сумму оплаты (больше 0)');
            isValid = false;
        }
        if (!paymentMethodSelect?.value) {
            showError(paymentMethodSelect, 'Выберите способ оплаты');
            isValid = false;
        }
        
        const paymentComment = document.querySelector('.supply-payment-form textarea');
        if (paymentComment && paymentComment.value.length > 600) {
            showError(paymentComment, 'Комментарий не должен превышать 600 символов');
            isValid = false;
        }
    }

    

    return isValid;
}

function bindSupplyValidationEvents() {
    // Поля заголовка
    const supplierInput = document.querySelector('.supply-form__supply .combobox input');
    const dateInput = document.getElementById('supplyDate');
    const invoiceInput = document.querySelector('.supply-row input');
    const transportInput = document.querySelector('.transport-expenses');

    if (supplierInput) {
        supplierInput.addEventListener('input', () => clearError(supplierInput));
        // При выборе из модалки очищаем ошибку (вызывается при двойном клике в таблице)
    }
    if (dateInput) dateInput.addEventListener('change', () => clearError(dateInput));
    if (invoiceInput) invoiceInput.addEventListener('input', () => clearError(invoiceInput));
    if (transportInput) transportInput.addEventListener('input', () => clearError(transportInput));

    // Поля оплаты
    const paymentToggle = document.getElementById('payment-toggle');
    const paymentAmount = document.querySelector('.supply-payment-form input');
    const paymentMethod = document.querySelector('.supply-payment-form select');
    const paymentComment = document.querySelector('.supply-payment-form textarea');

    if (paymentToggle) {
        paymentToggle.addEventListener('change', () => {
            if (!paymentToggle.checked) {
                // Скрыть ошибки, если форма оплаты скрыта
                if (paymentAmount) clearError(paymentAmount);
                if (paymentMethod) clearError(paymentMethod);
                if (paymentComment) clearError(paymentComment);
            }
        });
    }
    if (paymentAmount) paymentAmount.addEventListener('input', () => clearError(paymentAmount));
    if (paymentMethod) paymentMethod.addEventListener('change', () => clearError(paymentMethod));
    if (paymentComment) paymentComment.addEventListener('input', () => clearError(paymentComment));

    // Очистка ошибки корзины при добавлении/удалении товаров
    const addBtn = document.querySelector('.supply-product-actions .btn--primary');
    if (addBtn) {
        addBtn.addEventListener('click', () => {
            const productSection = document.querySelector('.supply-product-search');
            clearError(productSection);
        });
    }
}

// Вызвать при загрузке страницы (после того как DOM готов)
document.addEventListener('DOMContentLoaded', () => {
    bindSupplyValidationEvents();
});
//

// ========== МОДАЛКА СОЗДАНИЯ/РЕДАКТИРОВАНИЯ ТОВАРА ==========
document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('create-order');
    const openCreateBtn = document.getElementById('open-create-product');
    const editBtn = document.getElementById('edit-product');
    const closeModal = () => modal.classList.remove('active');
    const saveBtn = modal.querySelector('.btn--primary');
    const cancelBtn = modal.querySelector('.btn:not(.btn--primary)');
    const tabs = modal.querySelectorAll('.modal-tabs__tab');
    const tabContents = modal.querySelectorAll('.modal-tab');

    // Элементы формы
    const nameInput = modal.querySelector('#create-order-main .form-section:first-child input');
    const unitTrigger = modal.querySelector('#create-order-main .dropdown__trigger');
    const unitMenu = modal.querySelector('#create-order-main .dropdown__menu');
    const unitSearch = modal.querySelector('#create-order-main .dropdown__search');
    const retailPriceInput = modal.querySelector('#create-order-main .form-section:nth-child(3) input');
    const purchasePriceInput = modal.querySelector('#create-order-main .form-section:nth-child(4) input');
    const descriptionTextarea = modal.querySelector('#create-order-main textarea');
    const fileInput = modal.querySelector('#order-image-upload');
    const imageListDiv = document.getElementById('order-image-list');

    let currentProductId = null; // id редактируемого товара
    let unitMeasurements = [];    // список единиц измерения

    // Загрузка единиц измерения с сервера
    async function loadUnitMeasurements() {
        try {
            const response = await fetch('/api3/unit-measurements');
            if (!response.ok) throw new Error('Ошибка загрузки единиц измерения');
            const data = await response.json();
            unitMeasurements = data;
            renderUnitDropdown(unitMeasurements);
        } catch (e) {
            console.error('Ошибка загрузки единиц измерения:', e);
        }
    }

    // Отрисовка выпадающего списка единиц
    function renderUnitDropdown(units) {
        const itemsContainer = unitMenu;
        // Очищаем, но оставляем поле поиска
        const searchInput = itemsContainer.querySelector('.dropdown__search');
        itemsContainer.innerHTML = '';
        itemsContainer.appendChild(searchInput);
        units.forEach(unit => {
            const div = document.createElement('div');
            div.classList.add('dropdown__item');
            div.textContent = unit.name;
            div.dataset.id = unit.id;
            div.addEventListener('click', () => {
                unitTrigger.textContent = unit.name;
                unitTrigger.dataset.selectedId = unit.id;
                unitMenu.classList.remove('active');
                 clearError(unitTrigger);
            });
            itemsContainer.appendChild(div);
        });
    }

    // Фильтрация единиц измерения по поиску
    if (unitSearch) {
        unitSearch.addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const filtered = unitMeasurements.filter(u => u.name.toLowerCase().includes(searchTerm));
            renderUnitDropdown(filtered);
        });
    }

    // Открытие/закрытие выпадающего списка
    unitTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        unitMenu.classList.toggle('active');
    });
    document.addEventListener('click', () => {
        unitMenu.classList.remove('active');
    });

    // Переключение вкладок
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetId = tab.dataset.tab;
            tabs.forEach(t => t.classList.remove('modal-tabs__tab--active'));
            tab.classList.add('modal-tabs__tab--active');
            tabContents.forEach(content => {
                content.classList.remove('tab-content--active');
                if (content.id === targetId) {
                    content.classList.add('tab-content--active');
                }
            });
        });
    });

    // Открытие модалки на создание нового товара
    openCreateBtn.addEventListener('click', () => {
        currentProductId = null;
        clearProductModalForm();
        clearAllErrors(modal);
        modal.classList.add('active');
        loadUnitMeasurements(); // подгружаем свежий список

        // Закрытие модалки (в вашем длинном блоке)
modal.querySelector('.modal__close').addEventListener('click', () => {
    modal.classList.remove('active');
    clearProductModalForm();
});
modal.querySelector('.modal__overlay').addEventListener('click', () => {
    modal.classList.remove('active');
    clearProductModalForm();
});
if (cancelBtn) cancelBtn.addEventListener('click', () => {
    modal.classList.remove('active');
    clearProductModalForm();
});
    });

    // Открытие модалки на редактирование выбранного товара
    editBtn.addEventListener('click', async () => {
        if (!window.selectedProductId) {
            alert('Сначала выберите товар из таблицы');
            return;
        }
        currentProductId = window.selectedProductId;
        clearAllErrors(modal);
        modal.classList.add('active');
        clearProductModalForm();
        await loadUnitMeasurements();
        await loadProductData(currentProductId);
    });

    // Загрузка данных товара для редактирования
    async function loadProductData(productId) {
        try {
            const response = await fetch(`/api3/product/${productId}`);
            if (!response.ok) throw new Error('Ошибка загрузки товара');
            const product = await response.json();
            // Заполняем форму
            if (nameInput) nameInput.value = product.name || '';
            if (retailPriceInput) retailPriceInput.value = product.retailPrice || '';
            if (purchasePriceInput) purchasePriceInput.value = product.purchasePrice || '';
            if (descriptionTextarea) descriptionTextarea.value = product.description || '';
            if (product.unitMeasurementResponseDto) {
                unitTrigger.textContent = product.unitMeasurementResponseDto.name;
                unitTrigger.dataset.selectedId = product.unitMeasurementResponseDto.id;
            } else {
                unitTrigger.textContent = 'Выберите единицу';
                unitTrigger.dataset.selectedId = '';
            }
            // Изображение (если есть)
            if (product.imageProductResponseDto && imageListDiv) {
                imageListDiv.innerHTML = `<div>Текущее изображение: ${product.imageProductResponseDto.fileName}</div>`;
            } else {
                imageListDiv.innerHTML = '';
            }
        } catch (e) {
            console.error('Ошибка загрузки товара для редактирования:', e);
            alert('Не удалось загрузить данные товара');
        }
    }

    // Очистка формы модалки
    function clearProductModalForm() {
        if (nameInput) nameInput.value = '';
        if (retailPriceInput) retailPriceInput.value = '';
        if (purchasePriceInput) purchasePriceInput.value = '';
        if (descriptionTextarea) descriptionTextarea.value = '';
        unitTrigger.textContent = 'Выберите единицу';
        unitTrigger.dataset.selectedId = '';
        if (fileInput) fileInput.value = '';
        if (imageListDiv) imageListDiv.innerHTML = '';
        // Сброс вкладки на "Основное"
        const mainTab = document.querySelector('[data-tab="create-order-main"]');
        if (mainTab) mainTab.click();
    }


    function validateProductForm() {
    const modal = document.getElementById('create-order');
    if (!modal) return false;
    
    clearAllErrors(modal);
    let isValid = true;

    // 1. Наименование (обязательно, max 120)
    const nameInput = document.getElementById('product-name');
    const nameValue = nameInput?.value.trim() || '';
    if (!nameValue) {
        showError(nameInput, 'Введите наименование товара');
        isValid = false;
    } else if (nameValue.length > 120) {
        showError(nameInput, 'Наименование не должно превышать 120 символов');
        isValid = false;
    }

    // 2. Единица измерения (обязательна)
    const unitTrigger = document.querySelector('#create-order-main .dropdown__trigger');
    const unitId = unitTrigger?.dataset.selectedId;
    const unitText = unitTrigger?.textContent.trim();
    if (!unitId || unitText === 'Выберите единицу') {
        showError(unitTrigger, 'Выберите единицу измерения');
        isValid = false;
    }

    // 3. Розничная цена (обязательна, ≥0)
    const retailPriceInput = document.getElementById('product-retail-price');
    const retailPrice = parseFloat(retailPriceInput?.value);
    if (isNaN(retailPrice)) {
        showError(retailPriceInput, 'Введите розничную цену');
        isValid = false;
    } else if (retailPrice < 0) {
        showError(retailPriceInput, 'Розничная цена не может быть отрицательной');
        isValid = false;
    }

    // 4. Закупочная цена (обязательна, ≥0)
    const purchasePriceInput = document.getElementById('product-purchase-price');
    const purchasePrice = parseFloat(purchasePriceInput?.value);
    if (isNaN(purchasePrice)) {
        showError(purchasePriceInput, 'Введите закупочную цену');
        isValid = false;
    } else if (purchasePrice < 0) {
        showError(purchasePriceInput, 'Закупочная цена не может быть отрицательной');
        isValid = false;
    }

    // 5. Описание (необязательно, max 600)
    const descriptionTextarea = document.getElementById('product-description');
    const descriptionValue = descriptionTextarea?.value || '';
    if (descriptionValue.length > 600) {
        showError(descriptionTextarea, 'Описание не должно превышать 600 символов');
        isValid = false;
    }

    return isValid;
}

function bindProductValidationEvents() {
    const modal = document.getElementById('create-order');
    if (!modal) return;

    const nameInput = document.getElementById('product-name');
    const retailPrice = document.getElementById('product-retail-price');
    const purchasePrice = document.getElementById('product-purchase-price');
    const description = document.getElementById('product-description');
    const unitTrigger = document.querySelector('#create-order-main .dropdown__trigger');
    const unitMenu = document.querySelector('#create-order-main .dropdown__menu');

    if (nameInput) nameInput.addEventListener('input', () => clearError(nameInput));
    if (retailPrice) retailPrice.addEventListener('input', () => clearError(retailPrice));
    if (purchasePrice) purchasePrice.addEventListener('input', () => clearError(purchasePrice));
    if (description) description.addEventListener('input', () => clearError(description));

    // Очистка ошибки единицы измерения при выборе из списка
    if (unitMenu) {
        unitMenu.addEventListener('click', (e) => {
            const item = e.target.closest('.dropdown__item');
            if (item) {
                clearError(unitTrigger);
            }
        });
    }
}

    function fillSupplyFormWithProduct(product) {
    const nameInputMain = document.querySelector('.supply-product-search .combobox__input');
    if (nameInputMain) nameInputMain.value = product.name;

    const quantityInput = document.querySelector('.supply-product-fields .supply-product-field:first-child input');
    if (quantityInput) quantityInput.value = 1;

    const purchasePriceInput = document.querySelector('.supply-product-fields .supply-product-field:last-child input');
    if (purchasePriceInput) purchasePriceInput.value = product.purchasePrice || product.retailPrice;

    const stockDiv = document.querySelector('.supply-product-card .supply-product-info div:first-child .card-value');
    const unitDiv = document.querySelector('.supply-product-card .supply-product-info div:last-child .card-value');
    const unitName = product.unitMeasurementResponseDto?.name || '';
const quantity = (product.quantity ?? 0);
if (stockDiv) stockDiv.textContent = unitName ? `${quantity} (${unitName})` : `${quantity}`;    if (unitDiv) unitDiv.textContent = unitName;

    const oldPriceInput = document.querySelector('.supply-price-info input[disabled]');
    const newPriceInput = document.getElementById('newPurchasePrice') || document.querySelector('.supply-price-info input:not([disabled])');
    if (oldPriceInput) oldPriceInput.value = product.retailPrice;
    if (newPriceInput) newPriceInput.value = product.retailPrice;

    const priceUpdateBlock = document.getElementById('priceUpdateBlock');
    if (priceUpdateBlock) priceUpdateBlock.style.display = 'none';
}

    // Сохранение товара (создание или обновление)
saveBtn.addEventListener('click', async () => {
    if (!validateProductForm()) return;

    const nameEl = document.getElementById('product-name');
    const retailPriceEl = document.getElementById('product-retail-price');
    const purchasePriceEl = document.getElementById('product-purchase-price');
    const descEl = document.getElementById('product-description');
    const unitTrigger = document.querySelector('#create-order-main .dropdown__trigger');
    const fileInput = document.getElementById('order-image-upload');

    const name = nameEl.value.trim();
    const unitId = unitTrigger?.dataset.selectedId;
    const unitName = unitTrigger?.textContent.trim();
    const retailPrice = parseFloat(retailPriceEl.value);
    const purchasePrice = parseFloat(purchasePriceEl.value);
    const description = descEl?.value || '';
    const warehouseId = 1;

    const productData = {
        name: name,
        unitMeasurementRequestDto: { id: parseInt(unitId), name: unitName },
        retailPrice: retailPrice,
        purchasePrice: purchasePrice,
        warehouseId: warehouseId,
        description: description
    };

    let url = '/api3/product';
    let method = 'POST';
    if (currentProductId) {
        url = `/api3/product/${currentProductId}`;
        method = 'PUT';
    }

    try {
        let response;
        if (method === 'POST') {
            // Создание: FormData для поддержки файлов
            const formData = new FormData();
            formData.append('requestDto', new Blob([JSON.stringify(productData)], { type: 'application/json' }));
            if (fileInput && fileInput.files.length > 0) {
                for (let i = 0; i < fileInput.files.length; i++) {
                    formData.append('files', fileInput.files[i]);
                }
            }
            response = await fetch(url, { method: 'POST', body: formData });
        } else {
            // Обновление: отправляем JSON (сервер ожидает application/json)
            response = await fetch(url, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(productData)
            });
        }

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Ошибка ${response.status}: ${errorText}`);
        }

        modal.classList.remove('active');

        if (method === 'POST') {
            const newProductId = await response.text();
            if (!newProductId) throw new Error('Не получен ID нового товара');
            alert('Товар создан');
            const detailRes = await fetch(`/api3/product/${newProductId}`);
            if (!detailRes.ok) throw new Error('Не удалось загрузить новый товар');
            const newProduct = await detailRes.json();
            fillSupplyFormWithProduct(newProduct);
            window.selectedProductId = parseInt(newProductId);
        } else {
            alert('Товар обновлён');
            if (currentProductId && window.selectedProductId === currentProductId) {
                const detailRes = await fetch(`/api3/product/${currentProductId}`);
                if (detailRes.ok) {
                    const updatedProduct = await detailRes.json();
                    fillSupplyFormWithProduct(updatedProduct);
                }
            }
        }

        // Обновить таблицу поиска, если открыта
        const materialModal = document.getElementById('materialSearchModal');
        if (materialModal && materialModal.classList.contains('active')) {
            const searchInput = document.getElementById('materialSearchInput');
            if (typeof loadProducts === 'function') {
                loadProducts(0, searchInput?.value || '');
            }
        }
    } catch (e) {
        console.error('Ошибка сохранения товара:', e);
        alert('Не удалось сохранить товар: ' + e.message);
    }
});

    // Закрытие модалки
    modal.querySelector('.modal__close').addEventListener('click', closeModal);
    modal.querySelector('.modal__overlay').addEventListener('click', closeModal);
    if (cancelBtn) cancelBtn.addEventListener('click', closeModal);

    bindProductValidationEvents();

});


   
   document.addEventListener("DOMContentLoaded", function () {
            const paymentToggle = document.getElementById("payment-toggle");
            const paymentForm = document.querySelector(".supply-payment-form");

            paymentToggle.addEventListener("change", function () {
                if (this.checked) {
                    paymentForm.style.display = "block";
                } else {
                    paymentForm.style.display = "none";
                }
            });
        });
        document.addEventListener("DOMContentLoaded", () => {

            // ===== Функция переключения вкладок внутри модалки =====
            function initModalTabs(modal) {
                const tabs = modal.querySelectorAll(".modal-tabs__tab");
                const contents = modal.querySelectorAll(".modal-tab");

                tabs.forEach(tab => {
                    tab.addEventListener("click", () => {
                        // Деактивируем все вкладки и контенты
                        tabs.forEach(t => t.classList.remove("modal-tabs__tab--active"));
                        contents.forEach(c => c.classList.remove("tab-content--active"));

                        // Активируем текущую вкладку и её контент
                        tab.classList.add("modal-tabs__tab--active");
                        const targetId = tab.dataset.tab;
                        const content = modal.querySelector(`#${targetId}`);
                        if (content) content.classList.add("tab-content--active");
                    });
                });
            }

            // ===== Функция инициализации модалки =====
            function initModal(modalId, openBtns) {
                const modal = document.getElementById(modalId);
                if (!modal) return;

                const overlay = modal.querySelector(".modal__overlay")
                    || modal.querySelector(".modal-order__overlay");
                const closeBtns = modal.querySelectorAll(".modal__close, .close-modal");

                // открытие модалки
                openBtns.forEach(btn => {
                    if (!btn) return;
                    btn.addEventListener("click", () => {
                        modal.classList.add("active");

                        // сброс вкладок на первую
                        const tabs = modal.querySelectorAll(".modal-tabs__tab");
                        const contents = modal.querySelectorAll(".modal-tab");
                        tabs.forEach(t => t.classList.remove("modal-tabs__tab--active"));
                        contents.forEach(c => c.classList.remove("tab-content--active"));
                        if (tabs[0]) tabs[0].classList.add("modal-tabs__tab--active");
                        if (contents[0]) contents[0].classList.add("tab-content--active");
                    });
                });

                // закрытие модалки
                [...closeBtns, overlay].forEach(el => {
                    if (!el) return;
                    el.addEventListener("click", () => modal.classList.remove("active"));
                });

                // инициализация вкладок внутри модалки
                initModalTabs(modal);
            }

            // --- Привязываем кнопки к модалкам ---
            const editBtn = document.getElementById("edit-product");
            const createBtn = document.getElementById("open-create-product");

            const searchBtn = document.getElementById("open-material-search");
            initModal("materialSearchModal", [searchBtn]);

            // const supplierBtn = document.getElementById("open-supplier-search");
            // initModal("supplierSearchModal", [supplierBtn]);
            // const supplierBtns = document.querySelectorAll(".open-supplier-search");
            // initModal("supplierSearchModal", supplierBtns);

        });
        document.addEventListener("DOMContentLoaded", () => {
            const suppliesPage = document.getElementById('suppliesPage');
            const formPage = document.getElementById('supplyFormPage');

            const openBtn = document.getElementById('open-supply-form');
            if (openBtn) {
                openBtn.addEventListener('click', () => {
                    suppliesPage.style.display = 'none';
                    formPage.style.display = 'block';
                });
            }

            const backBtn = document.getElementById('back-to-supplies');
            if (backBtn) {
                backBtn.addEventListener('click', () => {
                    formPage.style.display = 'none';
                    suppliesPage.style.display = 'block';
                });
            }

            const cancelBtn = document.getElementById('cancel-supply-form');
            if (cancelBtn) {
                cancelBtn.addEventListener('click', (e) => {
                    e.preventDefault(); // чтобы случайно не отправлялась форма
                    clearSupplyForm();
                    formPage.style.display = 'none';
                    suppliesPage.style.display = 'block';
                });
            }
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
        });


        document.addEventListener("DOMContentLoaded", () => {
            const links = document.querySelectorAll(".menu__item a");
            const current = window.location.pathname;

            links.forEach(link => {
                if (current.includes(link.getAttribute("href"))) {
                    link.parentElement.classList.add("menu__item--active");
                }
            });
        });
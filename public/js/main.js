// Точка входу — ініціалізація і координація модулів
(function () {
    let positions = [];
    let pnlResets = [];
    let autoRefreshTimer = null;
    let currentType = 'options'; // за замовчуванням вкладка "Опціони"

    // сьогоднішня дата за замовчуванням
    document.getElementById('inp-date').valueAsDate = new Date();
    document.getElementById('modal-exit-date').valueAsDate = new Date();

    // показ/приховування поля стопу для фʼючерсів
    const typeSelect = document.getElementById('inp-type');
    const stopGroup = document.getElementById('group-stop');
    typeSelect.addEventListener('change', () => {
        if (typeSelect.value === 'futures') {
            stopGroup.style.display = '';
        } else {
            stopGroup.style.display = 'none';
            document.getElementById('inp-stop').value = '';
        }
    });

    // ініціалізація модалів
    Modals.init(async (data) => {
        try {
            await API.closePosition(data.id, {
                qty: data.qty,
                price: data.price,
                date: data.date,
                notes: data.notes,
                commission: data.commission
            });
            Modals.closeClose();
            await loadAndRender();
        } catch (e) {
            alert(e.message);
        }
    });

    // ініціалізація рендеру
    Render.init(
        (position) => Modals.openClose(position, null),
        (position) => Modals.openDetail(position),
        async (id) => {
            if (!confirm('Видалити позицію?')) return;
            try {
                await API.deletePosition(id);
                await loadAndRender();
            } catch (e) {
                alert(e.message);
            }
        }
    );

    // таби типів
    document.querySelectorAll('.tab-button').forEach(btn => {
        btn.addEventListener('click', () => {
            const type = btn.dataset.type;
            currentType = type;

            document.querySelectorAll('.tab-button').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            renderWithFilter();
        });
    });

    // фільтр статусу
    document.getElementById('filter-status').addEventListener('change', () => {
        renderWithFilter();
    });

    // кнопка додавання позиції
    document.getElementById('btn-add').addEventListener('click', async () => {
        const date = document.getElementById('inp-date').value;
        const ticker = document.getElementById('inp-ticker').value.trim().toUpperCase();
        const type = document.getElementById('inp-type').value;
        const entry = parseFloat(document.getElementById('inp-entry').value);
        const qty = parseFloat(document.getElementById('inp-qty').value);
        const stopStr = document.getElementById('inp-stop').value;
        const reason = document.getElementById('inp-reason').value.trim();

        if (!date || !ticker || !type || isNaN(entry) || isNaN(qty) || qty === 0) {
            alert('Заповни: дата, тікер, тип, ціну входу, кількість (≠ 0)');
            return;
        }

        let stopSize = null;
        if (type === 'futures') {
            if (!stopStr) {
                alert('Для фʼючерсів потрібно вказати довжину стопу');
                return;
            }
            stopSize = parseFloat(stopStr);
            if (isNaN(stopSize) || stopSize <= 0) {
                alert('Довжина стопу має бути > 0');
                return;
            }
        }

        try {
            await API.createPosition({ date, ticker, type, entry, qty, reason, stopSize });
            await loadAndRender();

            document.getElementById('inp-ticker').value = '';
            document.getElementById('inp-type').value = '';
            document.getElementById('inp-entry').value = '';
            document.getElementById('inp-qty').value = '';
            document.getElementById('inp-stop').value = '';
            document.getElementById('inp-reason').value = '';
            stopGroup.style.display = 'none';
        } catch (e) {
            alert(e.message);
        }
    });

    // кнопка "Обнулити PnL"
    document.getElementById('btn-reset-pnl').addEventListener('click', async () => {
        if (!confirm('Обнулити реалізований PnL? Поточне значення буде збережено в історії.')) return;
        try {
            await API.resetPnl();
            await loadAndRender();
        } catch (e) {
            alert(e.message);
        }
    });

    async function loadAndRender() {
        try {
            [positions, pnlResets] = await Promise.all([
                API.getPositions(),
                API.getPnlResets()
            ]);

            renderWithFilter();
            Stats.update(positions, pnlResets);
            renderPnlResets();
        } catch (e) {
            console.error(e);
        }
    }

    function renderWithFilter() {
        const status = document.getElementById('filter-status').value;
        Render.positions(positions, { status, type: currentType });
    }

    function renderPnlResets() {
        const container = document.getElementById('pnl-resets-table');
        if (!pnlResets || pnlResets.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <span>📭</span>
                    Обнулень ще не було.
                </div>`;
            return;
        }

        const rows = pnlResets.map(r => {
            const d = new Date(r.date);
            const dateStr = d.toLocaleString('uk-UA', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
            });
            const amt = r.amount || 0;
            const amtHtml = `<span class="${amt >= 0 ? 'green' : 'red'}">${amt >= 0 ? '+' : ''}$${amt.toFixed(2)}</span>`;
            return `
                <tr>
                    <td>${dateStr}</td>
                    <td>${amtHtml}</td>
                </tr>
            `;
        }).join('');

        container.innerHTML = `
            <table>
                <thead>
                    <tr>
                        <th>Дата</th>
                        <th>P&L на момент обнулення</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        `;
    }

    function startAutoRefresh() {
        if (autoRefreshTimer) clearInterval(autoRefreshTimer);
        autoRefreshTimer = setInterval(loadAndRender, 5000);
    }

    // старт
    loadAndRender();
    startAutoRefresh();
})();

// Aguarda o DOM estar pronto
document.addEventListener('DOMContentLoaded', () => {

    // Initialize Feather Icons
    feather.replace();

    // Data
    let profiles = JSON.parse(localStorage.getItem('loveBudgetProfiles')) || [];
    let currentProfileId = null;
    let editingExpenseId = null;
    let expenseChartInstance = null;
    let itemToDelete = { type: null, id: null };

    // DOM Elements
    const profileSelection = document.getElementById('profileSelection');
    const monthSummary = document.getElementById('monthSummary');
    const profilesContainer = document.getElementById('profilesContainer');
    const expensesContainer = document.getElementById('expensesContainer');
    const backToProfilesBtn = document.getElementById('backToProfilesBtn');

    // Modals
    const newProfileModal = document.getElementById('newProfileModal');
    const editProfileModal = document.getElementById('editProfileModal');
    const addExpenseModal = document.getElementById('addExpenseModal');
    const deleteModal = document.getElementById('deleteModal');
    const chartModal = document.getElementById('chartModal');

    // Buttons
    const newProfileBtn = document.getElementById('newProfileBtn');
    const editProfileBtn = document.getElementById('editProfileBtn');
    const deleteProfileBtn = document.getElementById('deleteProfileBtn');
    const addExpenseBtn = document.getElementById('addExpenseBtn');
    const exportDataBtn = document.getElementById('exportDataBtn');
    const viewChartBtn = document.getElementById('viewChartBtn');
    const confirmDeleteBtn = document.getElementById('confirmDelete');

    // Forms
    const newProfileForm = document.getElementById('newProfileForm');
    const editProfileForm = document.getElementById('editProfileForm');
    const addExpenseForm = document.getElementById('addExpenseForm');

    // Filters
    const filterCategory = document.getElementById('filterCategory');
    const filterDate = document.getElementById('filterDate');

    // --- Helper Functions ---

    /**
     * Formata um número para a moeda BRL (R$).
     * @param {number} value - O valor a ser formatado.
     * @returns {string} - O valor formatado como R$ 1.234,56.
     */
    function formatCurrency(value) {
        if (isNaN(value)) return 'R$ 0,00';
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(value);
    }

    /**
     * Mostra um modal.
     * @param {HTMLElement} modalElement - O elemento do modal a ser mostrado.
     */
    function openModal(modalElement) {
        modalElement.classList.remove('hidden');
    }

    /**
     * Esconde um modal.
     * @param {HTMLElement} modalElement - O elemento do modal a ser escondido.
     */
    function closeModal(modalElement) {
        modalElement.classList.add('hidden');
    }

    /**
     * Mostra uma notificação toast.
     * @param {string} message - A mensagem a ser exibida.
     * @param {string} type - 'success', 'error', ou 'warning'.
     */
    function showToast(message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.textContent = message;
        document.getElementById('toastContainer').appendChild(toast);

        setTimeout(() => toast.classList.add('show'), 100);
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    /**
     * Salva os perfis no localStorage.
     */
    function saveProfiles() {
        localStorage.setItem('loveBudgetProfiles', JSON.stringify(profiles));
    }

    /**
     * Retorna o nome do parceiro com base no ID.
     * @param {string} partnerId - '1', '2', ou 'both'.
     * @param {object} profile - O perfil atual.
     * @returns {string} - O nome do parceiro.
     */
    function getPartnerName(partnerId, profile) {
        switch (partnerId) {
            case '1': return profile.partner1;
            case '2': return profile.partner2;
            case 'both': return 'Ambos';
            default: return '';
        }
    }

    /**
     * Navega de volta para a seleção de perfis.
     */
    function showProfileSelection() {
        profileSelection.classList.remove('hidden');
        monthSummary.classList.add('hidden');
        backToProfilesBtn.classList.add('hidden');
        currentProfileId = null;
    }

    // --- Modal Close Handlers ---
    document.getElementById('closeNewProfileModal').addEventListener('click', () => closeModal(newProfileModal));
    document.getElementById('cancelNewProfile').addEventListener('click', () => closeModal(newProfileModal));

    document.getElementById('closeEditProfileModal').addEventListener('click', () => closeModal(editProfileModal));
    document.getElementById('cancelEditProfile').addEventListener('click', () => closeModal(editProfileModal));

    document.getElementById('closeAddExpenseModal').addEventListener('click', () => closeModal(addExpenseModal));
    document.getElementById('cancelAddExpense').addEventListener('click', () => closeModal(addExpenseModal));

    document.getElementById('closeDeleteModal').addEventListener('click', () => closeModal(deleteModal));
    document.getElementById('cancelDelete').addEventListener('click', () => closeModal(deleteModal));

    document.getElementById('closeChartModal').addEventListener('click', () => closeModal(chartModal));

    // --- Button Event Listeners ---
    newProfileBtn.addEventListener('click', () => {
        newProfileForm.reset();
        openModal(newProfileModal);
    });

    backToProfilesBtn.addEventListener('click', showProfileSelection);

    editProfileBtn.addEventListener('click', () => {
        if (!currentProfileId) return;
        const profile = profiles.find(p => p.id === currentProfileId);
        if (profile) {
            document.getElementById('editProfileId').value = profile.id;
            document.getElementById('editProfileName').value = profile.name;
            document.getElementById('editPartner1').value = profile.partner1;
            document.getElementById('editSalary1').value = profile.salary1;
            document.getElementById('editPartner2').value = profile.partner2;
            document.getElementById('editSalary2').value = profile.salary2;
            openModal(editProfileModal);
        }
    });

    deleteProfileBtn.addEventListener('click', () => {
        if (!currentProfileId) return;
        const profile = profiles.find(p => p.id === currentProfileId);
        if (profile) {
            itemToDelete = { type: 'profile', id: profile.id };
            document.getElementById('deleteMessage').textContent = `Tem certeza que deseja excluir o perfil "${profile.name}"? Todos os dados serão perdidos.`;
            openModal(deleteModal);
        }
    });

    addExpenseBtn.addEventListener('click', () => {
        editingExpenseId = null;
        addExpenseForm.reset();
        const today = new Date().toISOString().split('T')[0];
        document.getElementById('expenseDate').value = today;
        document.getElementById('expenseCategory').value = 'Alimentação';
        document.getElementById('expensePartner').value = '1';
        document.getElementById('expenseModalTitle').textContent = 'Adicionar Gasto';
        document.getElementById('submitExpenseBtn').textContent = 'Adicionar Gasto';
        openModal(addExpenseModal);
    });

    exportDataBtn.addEventListener('click', () => {
        if (!currentProfileId) return;
        const profile = profiles.find(p => p.id === currentProfileId);
        const csvContent = generateCSV(profile);
        downloadCSV(csvContent, `${profile.name}_gastos_${new Date().toISOString().split('T')[0]}.csv`);
        showToast('Relatório exportado com sucesso!', 'success');
    });

    viewChartBtn.addEventListener('click', () => {
        if (!currentProfileId) return;
        const profile = profiles.find(p => p.id === currentProfileId);
        const categories = {};
        profile.expenses.forEach(exp => {
            categories[exp.category] = (categories[exp.category] || 0) + exp.amount;
        });
        showChart(categories);
        openModal(chartModal);
    });

    // --- Form Submissions ---
    newProfileForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const newProfile = {
            id: Date.now().toString(),
            name: document.getElementById('profileName').value,
            partner1: document.getElementById('partner1').value,
            salary1: parseFloat(document.getElementById('salary1').value) || 0,
            partner2: document.getElementById('partner2').value,
            salary2: parseFloat(document.getElementById('salary2').value) || 0,
            expenses: [],
            createdAt: new Date().toISOString()
        };
        
        profiles.push(newProfile);
        saveProfiles();
        loadProfiles();
        closeModal(newProfileModal);
        showToast('Perfil criado com sucesso!', 'success');
    });

    editProfileForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const profileId = document.getElementById('editProfileId').value;
        const profileIndex = profiles.findIndex(p => p.id === profileId);
        
        if (profileIndex !== -1) {
            profiles[profileIndex] = {
                ...profiles[profileIndex],
                name: document.getElementById('editProfileName').value,
                partner1: document.getElementById('editPartner1').value,
                salary1: parseFloat(document.getElementById('editSalary1').value) || 0,
                partner2: document.getElementById('editPartner2').value,
                salary2: parseFloat(document.getElementById('editSalary2').value) || 0
            };
            
            saveProfiles();
            loadProfile(profileId); // Recarrega o dashboard
            closeModal(editProfileModal);
            showToast('Perfil atualizado com sucesso!', 'success');
        }
    });

    addExpenseForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const description = document.getElementById('expenseDescription').value;
        const amount = parseFloat(document.getElementById('expenseAmount').value);
        const partner = document.getElementById('expensePartner').value;
        let category = document.getElementById('expenseCategory').value;
        const newCategory = document.getElementById('newCategory').value.trim();
        
        if (newCategory !== '') {
            category = newCategory;
        }
        
        const date = document.getElementById('expenseDate').value;
        
        if (!date) {
            showToast('Por favor, insira uma data.', 'error');
            return;
        }

        const expense = {
            id: editingExpenseId || Date.now().toString(),
            description,
            amount,
            partner,
            category,
            date,
            createdAt: new Date().toISOString()
        };
        
        const profileIndex = profiles.findIndex(p => p.id === currentProfileId);
        if (profileIndex !== -1) {
            if (editingExpenseId) {
                // Edit existing
                const expenseIndex = profiles[profileIndex].expenses.findIndex(exp => exp.id === editingExpenseId);
                if (expenseIndex !== -1) {
                    profiles[profileIndex].expenses[expenseIndex] = expense;
                    showToast('Gasto atualizado com sucesso!', 'success');
                }
            } else {
                // Add new
                profiles[profileIndex].expenses.push(expense);
                showToast('Gasto adicionado com sucesso!', 'success');
            }
            saveProfiles();
            loadProfile(currentProfileId); // Recarrega o dashboard e a lista de gastos
            closeModal(addExpenseModal);
        }
    });

    // --- Delete Confirmation ---
    confirmDeleteBtn.addEventListener('click', () => {
        const { type, id } = itemToDelete;
        if (type === 'profile') {
            profiles = profiles.filter(p => p.id !== id);
            saveProfiles();
            loadProfiles();
            showProfileSelection();
            showToast('Perfil excluído com sucesso!', 'success');
        } else if (type === 'expense') {
            const profileIndex = profiles.findIndex(p => p.id === currentProfileId);
            if (profileIndex !== -1) {
                profiles[profileIndex].expenses = profiles[profileIndex].expenses.filter(e => e.id !== id);
                saveProfiles();
                loadProfile(currentProfileId); // Recarrega o dashboard
                showToast('Gasto excluído com sucesso!', 'success');
            }
        }
        closeModal(deleteModal);
        itemToDelete = { type: null, id: null };
    });

    // --- Event Delegation ---

    // Para clicar em um card de perfil
    profilesContainer.addEventListener('click', (event) => {
        const card = event.target.closest('.profile-card-clickable');
        if (card) {
            const profileId = card.dataset.profileId;
            loadProfile(profileId);
        }

        // Para clicar no botão "Criar Primeiro Perfil" (quando vazio)
        const quickNewProfileBtn = event.target.closest('#quickNewProfile');
        if(quickNewProfileBtn) {
            newProfileBtn.click();
        }
    });

    // Para editar ou excluir um gasto
    expensesContainer.addEventListener('click', (event) => {
        const editButton = event.target.closest('.edit-expense-btn');
        const deleteButton = event.target.closest('.delete-expense-btn');

        if (editButton) {
            const expenseId = editButton.dataset.expenseId;
            const profile = profiles.find(p => p.id === currentProfileId);
            const expense = profile.expenses.find(e => e.id === expenseId);
            if (expense) {
                openEditExpenseModal(expense);
            }
        }

        if (deleteButton) {
            const expenseId = deleteButton.dataset.expenseId;
            const profile = profiles.find(p => p.id === currentProfileId);
            const expense = profile.expenses.find(e => e.id === expenseId);
            if (expense) {
                itemToDelete = { type: 'expense', id: expenseId };
                document.getElementById('deleteMessage').textContent = `Tem certeza que deseja excluir o gasto "${expense.description}"?`;
                openModal(deleteModal);
            }
        }
    });

    // --- Filter Listeners ---
    filterCategory.addEventListener('change', () => loadExpenses(currentProfileId));
    filterDate.addEventListener('change', () => loadExpenses(currentProfileId));

    // --- Core App Logic ---

    /**
     * Carrega a lista de perfis na tela inicial.
     */
    function loadProfiles() {
        profilesContainer.innerHTML = '';
        
        if (profiles.length === 0) {
            profilesContainer.innerHTML = `
                <div class="col-span-full text-center py-16 bg-white rounded-2xl shadow-md">
                    <i data-feather="heart-off" class="w-16 h-16 mx-auto text-gray-300 mb-4"></i>
                    <h3 class="text-xl font-semibold text-gray-600 mb-2">Nenhum perfil encontrado</h3>
                    <p class="text-gray-500 mb-6">Crie um novo perfil para começar a gerenciar suas finanças com amor!</p>
                    <button id="quickNewProfile" class="bg-gradient-to-r from-pink-500 to-purple-500 text-white px-6 py-3 rounded-lg shadow-lg hover:from-pink-600 hover:to-purple-600 transition-all">
                        <i data-feather="plus" class="inline mr-2 w-4 h-4"></i> Criar Primeiro Perfil
                    </button>
                </div>
            `;
            feather.replace();
            return;
        }
        
        profiles.forEach(profile => {
            const totalExpenses = profile.expenses.reduce((sum, expense) => sum + expense.amount, 0);
            const totalSalary = profile.salary1 + profile.salary2;
            const remaining = totalSalary - totalExpenses;
            const usagePercentage = totalSalary > 0 ? Math.min(100, (totalExpenses / totalSalary) * 100) : 0;
            
            const profileCard = document.createElement('div');
            // Adicionado 'profile-card-clickable' e 'data-profile-id' para delegação de evento
            profileCard.className = 'bg-white rounded-2xl shadow-md overflow-hidden card-hover cursor-pointer profile-card-clickable';
            profileCard.dataset.profileId = profile.id;
            profileCard.innerHTML = `
                <div class="p-6">
                    <div class="flex justify-between items-start mb-4">
                        <h3 class="text-xl font-bold text-gray-800">${profile.name}</h3>
                        <span class="text-xs bg-gray-100 px-2 py-1 rounded-full text-gray-600">${new Date(profile.createdAt).toLocaleDateString('pt-BR')}</span>
                    </div>
                    <div class="grid grid-cols-2 gap-4 mb-4">
                        <div class="text-center">
                            <p class="text-sm text-gray-600 truncate">${profile.partner1}</p>
                            <p class="font-semibold text-pink-600">${formatCurrency(profile.salary1)}</p>
                        </div>
                        <div class="text-center">
                            <p class="text-sm text-gray-600 truncate">${profile.partner2}</p>
                            <p class="font-semibold text-blue-600">${formatCurrency(profile.salary2)}</p>
                        </div>
                    </div>
                    <div class="mb-4">
                        <div class="flex justify-between text-sm text-gray-600 mb-2">
                            <span>Utilização do Orçamento</span>
                            <span>${usagePercentage.toFixed(1)}%</span>
                        </div>
                        <div class="w-full bg-gray-200 rounded-full h-3">
                            <div class="bg-gradient-to-r from-pink-500 to-purple-500 h-3 rounded-full transition-all duration-500" style="width: ${usagePercentage}%"></div>
                        </div>
                    </div>
                    <div class="flex justify-between text-xs text-gray-500">
                        <span>${profile.expenses.length} gastos</span>
                        <span class="font-semibold">Saldo: ${formatCurrency(remaining)}</span>
                    </div>
                </div>
            `;
            profilesContainer.appendChild(profileCard);
        });
        
        feather.replace();
    }

    /**
     * Carrega o dashboard de um perfil específico.
     * @param {string} profileId - O ID do perfil a ser carregado.
     */
    function loadProfile(profileId) {
        const profile = profiles.find(p => p.id === profileId);
        if (!profile) return;
        
        currentProfileId = profileId;
        profileSelection.classList.add('hidden');
        monthSummary.classList.remove('hidden');
        backToProfilesBtn.classList.remove('hidden');
        
        // Update profile info
        document.getElementById('currentMonthTitle').textContent = `${new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })} - ${profile.name}`;
        document.getElementById('partner1Name').textContent = profile.partner1;
        document.getElementById('partner1Salary').textContent = formatCurrency(profile.salary1);
        document.getElementById('partner2Name').textContent = profile.partner2;
        document.getElementById('partner2Salary').textContent = formatCurrency(profile.salary2);
        
        // Calculate expenses
        const partner1Expenses = profile.expenses.filter(e => e.partner === '1').reduce((sum, e) => sum + e.amount, 0);
        const partner2Expenses = profile.expenses.filter(e => e.partner === '2').reduce((sum, e) => sum + e.amount, 0);
        const sharedExpenses = profile.expenses.filter(e => e.partner === 'both').reduce((sum, e) => sum + e.amount, 0);
        const totalExpenses = partner1Expenses + partner2Expenses + sharedExpenses;
        const totalSalary = profile.salary1 + profile.salary2;
        const remainingBalance = totalSalary - totalExpenses;
        const usagePercentage = totalSalary > 0 ? Math.min(100, (totalExpenses / totalSalary) * 100) : 0;
        
        // Update summary
        document.getElementById('partner1Expenses').textContent = formatCurrency(partner1Expenses + (sharedExpenses / 2));
        document.getElementById('partner2Expenses').textContent = formatCurrency(partner2Expenses + (sharedExpenses / 2));
        document.getElementById('totalCombined').textContent = formatCurrency(totalSalary);
        document.getElementById('totalExpenses').textContent = formatCurrency(totalExpenses);
        document.getElementById('remainingBalance').textContent = formatCurrency(remainingBalance);
        document.getElementById('budgetUsage').textContent = `${usagePercentage.toFixed(1)}%`;
        document.getElementById('budgetProgress').style.width = `${usagePercentage}%`;
        
        // Load categories for filter
        const categories = [...new Set(profile.expenses.map(e => e.category))].sort();
        filterCategory.innerHTML = '<option value="">Todas Categorias</option>';
        categories.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat;
            option.textContent = cat;
            filterCategory.appendChild(option);
        });

        loadExpenses(profileId);
    }

    /**
     * Carrega e filtra a lista de gastos do perfil atual.
     * @param {string} profileId - O ID do perfil.
     */
    function loadExpenses(profileId) {
        const profile = profiles.find(p => p.id === profileId);
        if (!profile) return;

        let filteredExpenses = profile.expenses;

        // Apply filters
        const selectedCategory = filterCategory.value;
        const selectedDate = filterDate.value;

        if (selectedCategory) {
            filteredExpenses = filteredExpenses.filter(e => e.category === selectedCategory);
        }
        if (selectedDate) {
            filteredExpenses = filteredExpenses.filter(e => e.date === selectedDate);
        }

        expensesContainer.innerHTML = '';
        if (filteredExpenses.length === 0) {
            expensesContainer.innerHTML = `
                <div class="text-center py-12 text-gray-500 bg-gray-50 rounded-xl">
                    <i data-feather="search" class="w-12 h-12 mx-auto mb-4"></i>
                    <p class="text-lg">Nenhum gasto encontrado.</p>
                    <p class="text-sm mt-1">Ajuste os filtros ou adicione um novo gasto.</p>
                </div>
            `;
            feather.replace();
            return;
        }
        
        // Group expenses by category
        const expensesByCategory = {};
        filteredExpenses.forEach(expense => {
            if (!expensesByCategory[expense.category]) {
                expensesByCategory[expense.category] = [];
            }
            expensesByCategory[expense.category].push(expense);
        });
        
        // Display expenses by category
        Object.keys(expensesByCategory).sort().forEach(category => {
            const categoryExpenses = expensesByCategory[category];
            const categoryTotal = categoryExpenses.reduce((sum, e) => sum + e.amount, 0);
            
            const categoryHeader = document.createElement('div');
            categoryHeader.className = 'bg-gradient-to-r from-gray-50 to-gray-100 px-4 py-3 rounded-xl flex justify-between items-center shadow-inner';
            categoryHeader.innerHTML = `
                <div class="flex items-center">
                    <i data-feather="tag" class="text-pink-500 mr-2 w-4 h-4"></i>
                    <span class="font-bold text-gray-800">${category}</span>
                </div>
                <span class="text-sm font-semibold text-red-600">${formatCurrency(categoryTotal)}</span>
            `;
            expensesContainer.appendChild(categoryHeader);
            
            categoryExpenses.sort((a, b) => new Date(b.date) - new Date(a.date)).forEach(expense => {
                const expenseDate = new Date(expense.date);
                const formattedDate = expenseDate.toLocaleDateString('pt-BR', {timeZone: 'UTC'}); // Use UTC para evitar bugs de fuso
                
                const expenseElement = document.createElement('div');
                expenseElement.className = 'expense-item flex justify-between items-center px-4 py-4 bg-white rounded-lg border border-gray-200';
                expenseElement.innerHTML = `
                    <div class="flex-1 overflow-hidden mr-2">
                        <p class="font-semibold text-gray-800 truncate">${expense.description}</p>
                        <p class="text-sm text-gray-500 flex items-center">
                            <i data-feather="calendar" class="w-3 h-3 mr-1"></i> ${formattedDate} • 
                            <span class="ml-2 px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs">${getPartnerName(expense.partner, profile)}</span>
                        </p>
                    </div>
                    <div class="flex items-center space-x-2">
                        <span class="font-bold text-red-600">${formatCurrency(expense.amount)}</span>
                        <button class="edit-expense-btn text-blue-500 hover:text-blue-700 p-1" data-expense-id="${expense.id}">
                            <i data-feather="edit-2" class="w-4 h-4"></i>
                        </button>
                        <button class="delete-expense-btn text-red-500 hover:text-red-700 p-1" data-expense-id="${expense.id}">
                            <i data-feather="trash-2" class="w-4 h-4"></i>
                        </button>
                    </div>
                `;
                expensesContainer.appendChild(expenseElement);
            });
            
            const spacer = document.createElement('div');
            spacer.className = 'h-2';
            expensesContainer.appendChild(spacer);
        });
        
        feather.replace();
    }

    /**
     * Abre o modal de edição de gasto com os dados preenchidos.
     * @param {object} expense - O objeto do gasto a ser editado.
     */
    function openEditExpenseModal(expense) {
        editingExpenseId = expense.id;
        document.getElementById('editExpenseId').value = expense.id;
        document.getElementById('expenseDescription').value = expense.description;
        document.getElementById('expenseAmount').value = expense.amount;
        document.getElementById('expensePartner').value = expense.partner;
        document.getElementById('expenseCategory').value = expense.category;
        document.getElementById('newCategory').value = '';
        document.getElementById('expenseDate').value = expense.date;
        document.getElementById('expenseModalTitle').textContent = 'Editar Gasto';
        document.getElementById('submitExpenseBtn').textContent = 'Salvar Alterações';
        openModal(addExpenseModal);
    }

    // --- CSV Export ---
    function generateCSV(profile) {
        let csv = 'Descrição,Valor,Categoria,Responsável,Data\n';
        profile.expenses.forEach(exp => {
            const partnerName = getPartnerName(exp.partner, profile);
            csv += `"${exp.description}","${exp.amount}","${exp.category}","${partnerName}","${exp.date}"\n`;
        });
        return csv;
    }

    function downloadCSV(csvContent, filename) {
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    // --- Chart Function ---
    function showChart(categories) {
        const ctx = document.getElementById('expenseChart').getContext('2d');
        const labels = Object.keys(categories);
        const data = Object.values(categories);

        // Destrói o gráfico anterior, se existir
        if (expenseChartInstance) {
            expenseChartInstance.destroy();
        }

        expenseChartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Gastos por Categoria',
                    data: data,
                    backgroundColor: [
                        '#EC4899', // pink-500
                        '#8B5CF6', // purple-500
                        '#3B82F6', // blue-500
                        '#10B981', // green-500
                        '#F59E0B', // amber-500
                        '#EF4444', // red-500
                        '#6B7280', // gray-500
                    ],
                    borderColor: '#FFFFFF',
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                let label = context.label || '';
                                if (label) {
                                    label += ': ';
                                }
                                if (context.parsed !== null) {
                                    label += formatCurrency(context.parsed);
                                }
                                return label;
                            }
                        }
                    }
                }
            }
        });
    }

    // --- Initialize the app ---
    loadProfiles();
});
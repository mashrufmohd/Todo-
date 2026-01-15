const AppState = {
    tasks: [],
    theme: 'light',
    userProfile: {
        name: '',
        email: ''
    },
    currentDate: new Date(),
    selectedDate: null,
    charts: {}
};

// Page titles
const titles = {
    dashboard: 'Dashboard',
    tasks: 'Task Management',
    calendar: 'Calendar',
    analytics: 'Analytics & Insights',
    settings: 'Settings'
};

document.addEventListener('DOMContentLoaded', () => {
    console.log('App initialized');
    
    loadFromStorage();
    
    applyTheme(AppState.theme);
    
    AppState.currentDate = new Date();
    renderCalendar();
    
    renderDashboard();
    renderTasks();
    renderAnalytics();
    
    const dateInput = document.querySelector('input[type="date"]');
    if (dateInput) {
        const today = new Date().toISOString().split('T')[0];
        dateInput.value = today;
    }
});

function switchPage(page) {
    const pages = document.querySelectorAll('.page');
    pages.forEach(p => p.classList.remove('active'));
    
    const selectedPage = document.getElementById(page + '-page');
    if (selectedPage) {
        selectedPage.classList.add('active');
    }
    
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => item.classList.remove('active'));
    const activeNav = document.querySelector(`[data-page="${page}"]`);
    if (activeNav) {
        activeNav.classList.add('active');
    }
    
    const titleEl = document.querySelector('.page-title');
    if (titleEl) {
        titleEl.textContent = titles[page] || 'TaskFlow';
    }
    
    console.log(`Switched to ${page}`);
    
    if (page === 'tasks') {
        renderTasks();
    } else if (page === 'calendar') {
        renderCalendar();
    } else if (page === 'analytics') {
        renderAnalytics();
    } else if (page === 'dashboard') {
        renderDashboard();
    }
}

function addTask() {
    const inp = document.querySelector('.task-input');
    const dateInp = document.querySelector('input[type="date"]');
    const priorityS = document.querySelector('select');
    
    if (!inp || !dateInp || !priorityS) {
        console.error('Form inputs not found');
        return;
    }
    
    if (!inp.value.trim()) {
        alert('Please enter a task title');
        return;
    }
    
    const task = {
        id: Date.now(),
        title: inp.value.trim(),
        date: dateInp.value,
        priority: priorityS.value,
        status: 'todo',
        completed: false,
        createdAt: new Date().toISOString()
    };
    
    // Add to state
    AppState.tasks.push(task);
    
    saveToStorage();
    renderTasks();
    renderDashboard();
    renderAnalytics();
    
    inp.value = '';
    const today = new Date().toISOString().split('T')[0];
    dateInp.value = today;
    priorityS.value = 'medium';
    
    console.log('Task added:', task);
}

function renderTasks() {
    const board = document.querySelector('.kanban-board');
    if (!board) return;
    
    const columns = board.querySelectorAll('.kanban-column');
    columns.forEach(col => {
        const list = col.querySelector('.tasks-list');
        if (list) list.innerHTML = '';
    });
    
    const grouped = {
        'todo': [],
        'in-progress': [],
        'done': []
    };
    
    AppState.tasks.forEach(task => {
        const status = task.completed ? 'done' : task.status;
        if (grouped[status]) {
            grouped[status].push(task);
        } else {
            grouped[status] = [task];
        }
    });
    
    Object.keys(grouped).forEach(status => {
        const column = document.querySelector(`[data-column="${status}"]`);
        if (!column) return;
        
        const list = column.querySelector('.tasks-list');
        const count = column.querySelector('.column-count');
        
        if (list) {
            if (grouped[status].length === 0) {
                list.innerHTML = '<p class="empty-state">No tasks</p>';
            } else {
                list.innerHTML = grouped[status].map(task => `
                    <div class="task-card" draggable="true" data-task-id="${task.id}">
                        <div class="task-checkbox">
                            <input type="checkbox" ${task.completed ? 'checked' : ''} 
                                onchange="toggleTaskComplete(${task.id})">
                        </div>
                        <div class="task-content">
                            <h4>${task.title}</h4>
                            <div class="task-meta">
                                <span class="task-priority priority-${task.priority}">${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}</span>
                                <span class="task-date">${task.date}</span>
                            </div>
                        </div>
                        <button class="task-delete" onclick="deleteTask(${task.id})">🗑️</button>
                    </div>
                `).join('');
            }
        }
        
        if (count) {
            count.textContent = grouped[status].length;
        }
    });
    
    setupDragAndDrop();
}

function setupDragAndDrop() {
    const tasks = document.querySelectorAll('.task-card');
    const columns = document.querySelectorAll('.tasks-list');
    
    tasks.forEach(task => {
        task.addEventListener('dragstart', (e) => {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('taskId', task.dataset.taskId);
        });
    });
    
    columns.forEach(column => {
        column.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            column.style.backgroundColor = 'rgba(99, 102, 241, 0.1)';
        });
        
        column.addEventListener('dragleave', (e) => {
            column.style.backgroundColor = '';
        });
        
        column.addEventListener('drop', (e) => {
            e.preventDefault();
            column.style.backgroundColor = '';
            
            const taskId = parseInt(e.dataTransfer.getData('taskId'));
            const task = AppState.tasks.find(t => t.id === taskId);
            
            if (task) {
                const columnParent = column.closest('.kanban-column');
                if (columnParent) {
                    const status = columnParent.dataset.column;
                    task.status = status;
                    if (status === 'done') {
                        task.completed = true;
                    } else {
                        task.completed = false;
                    }
                    
                    saveToStorage();
                    renderTasks();
                    renderDashboard();
                    renderAnalytics();
                }
            }
        });
    });
}

function toggleTaskComplete(taskId) {
    const task = AppState.tasks.find(t => t.id === taskId);
    if (task) {
        task.completed = !task.completed;
        task.status = task.completed ? 'done' : 'todo';
        
        saveToStorage();
        renderTasks();
        renderDashboard();
        renderAnalytics();
    }
}

function deleteTask(taskId) {
    if (confirm('Delete this task?')) {
        AppState.tasks = AppState.tasks.filter(t => t.id !== taskId);
        
        saveToStorage();
        renderTasks();
        renderDashboard();
        renderAnalytics();
    }
}

function renderDashboard() {
    const today = new Date().toISOString().split('T')[0];
    const todayTasks = AppState.tasks.filter(t => t.date === today);
    const completedTasks = AppState.tasks.filter(t => t.completed);
    
    updateKPI('today', todayTasks.length);
    updateKPI('total', AppState.tasks.length);
    updateKPI('completed', completedTasks.length);
    updateKPI('streak', completedTasks.length > 0 ? 1 : 0);
    
    updateWeeklyStats();
    
    renderWeeklyChart();
    renderCompletionChart();
}

function updateKPI(key, value) {
    const card = document.querySelector(`[data-kpi="${key}"]`);
    if (!card) return;
    
    const valueEl = card.querySelector('.kpi-value');
    const fillEl = card.querySelector('.kpi-fill');
    
    if (valueEl) valueEl.textContent = value;
    if (fillEl) {
        const maxVal = key === 'today' ? 10 : key === 'total' ? 20 : 100;
        const percentage = Math.min((value / maxVal) * 100, 100);
        fillEl.style.width = percentage + '%';
    }
}

function updateWeeklyStats() {
    const completed = AppState.tasks.filter(t => t.completed).length;
    const total = AppState.tasks.length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    const statsCard = document.querySelector('.stats-list');
    if (statsCard) {
        const rows = statsCard.querySelectorAll('.stat-row');
        if (rows[0]) rows[0].querySelector('strong').textContent = completed;
        if (rows[1]) rows[1].querySelector('strong').textContent = total > 0 ? (completed / 7).toFixed(1) : 0;
        if (rows[2]) rows[2].querySelector('strong').textContent = rate + '%';
    }
}

function renderWeeklyChart() {
    const canvas = document.getElementById('weeklyChart');
    if (!canvas) return;
    
    if (AppState.charts.weekly) {
        AppState.charts.weekly.destroy();
    }
    
    const ctx = canvas.getContext('2d');
    AppState.charts.weekly = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
            datasets: [{
                label: 'Tasks Completed',
                data: [0, 0, 0, 0, 0, 0, AppState.tasks.filter(t => t.completed).length],
                backgroundColor: 'rgba(99, 102, 241, 0.8)',
                borderColor: 'rgba(99, 102, 241, 1)',
                borderWidth: 1,
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: { beginAtZero: true, max: 10 }
            }
        }
    });
}

function renderCompletionChart() {
    const canvas = document.getElementById('completionChart');
    if (!canvas) return;
    
    if (AppState.charts.completion) {
        AppState.charts.completion.destroy();
    }
    
    const completed = AppState.tasks.filter(t => t.completed).length;
    const pending = AppState.tasks.length - completed;
    
    const ctx = canvas.getContext('2d');
    AppState.charts.completion = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Completed', 'Pending'],
            datasets: [{
                data: [completed, pending],
                backgroundColor: ['rgba(34, 197, 94, 0.8)', 'rgba(229, 231, 235, 0.8)'],
                borderColor: ['rgba(34, 197, 94, 1)', 'rgba(209, 213, 219, 1)'],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom'
                }
            }
        }
    });
}



function renderCalendar() {
    const header = document.querySelector('.calendar-header h3');
    const grid = document.querySelector('.calendar-grid');
    
    if (!header || !grid) return;
    
    const monthYear = AppState.currentDate.toLocaleDateString('en-US', { 
        month: 'long', 
        year: 'numeric' 
    });
    header.textContent = monthYear;
    
    grid.innerHTML = '';
    
    const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    dayLabels.forEach(day => {
        const dayLabel = document.createElement('div');
        dayLabel.className = 'calendar-day-label';
        dayLabel.textContent = day;
        grid.appendChild(dayLabel);
    });
    
    const year = AppState.currentDate.getFullYear();
    const month = AppState.currentDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = new Date();
    
    for (let i = 0; i < firstDay; i++) {
        const empty = document.createElement('div');
        empty.className = 'calendar-day empty';
        grid.appendChild(empty);
    }
    
    for (let day = 1; day <= daysInMonth; day++) {
        const dayCell = document.createElement('div');
        dayCell.className = 'calendar-day';
        
        const isToday = day === today.getDate() && 
                       month === today.getMonth() && 
                       year === today.getFullYear();
        
        if (isToday) {
            dayCell.classList.add('today');
        }
        
        dayCell.textContent = day;
        dayCell.onclick = () => selectDate(day);
        
        grid.appendChild(dayCell);
    }
}

function prevMonth() {
    AppState.currentDate.setMonth(AppState.currentDate.getMonth() - 1);
    renderCalendar();
}

function nextMonth() {
    AppState.currentDate.setMonth(AppState.currentDate.getMonth() + 1);
    renderCalendar();
}

function selectDate(day) {
    const year = AppState.currentDate.getFullYear();
    const month = AppState.currentDate.getMonth();
    AppState.selectedDate = new Date(year, month, day);
    
    // Highlight selected date
    document.querySelectorAll('.calendar-day').forEach(cell => {
        cell.classList.remove('selected');
    });
    event.target.classList.add('selected');
    
    // Update agenda
    renderAgenda();
}

function renderAgenda() {
    const agendaList = document.querySelector('.agenda-list');
    if (!agendaList || !AppState.selectedDate) return;
    
    const selectedDateStr = AppState.selectedDate.toISOString().split('T')[0];
    const tasksForDate = AppState.tasks.filter(t => t.date === selectedDateStr);
    
    if (tasksForDate.length === 0) {
        agendaList.innerHTML = '<p class="empty-state">No tasks on this date</p>';
    } else {
        agendaList.innerHTML = tasksForDate.map(task => `
            <div class="agenda-item">
                <h4>${task.title}</h4>
                <p class="priority-${task.priority}">${task.priority}</p>
                <p class="task-status">${task.completed ? '✓ Completed' : 'Pending'}</p>
            </div>
        `).join('');
    }
}

function renderAnalytics() {
    const completed = AppState.tasks.filter(t => t.completed).length;
    const total = AppState.tasks.length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    const statTotal = document.getElementById('stat-total');
    const statCompleted = document.getElementById('stat-completed');
    const statRate = document.getElementById('stat-rate');
    const statAvg = document.getElementById('stat-avg');
    
    if (statTotal) statTotal.textContent = total;
    if (statCompleted) statCompleted.textContent = completed;
    if (statRate) statRate.textContent = rate + '%';
    if (statAvg) statAvg.textContent = total > 0 ? (completed / 7).toFixed(1) : 0;
    
    renderTrendChart();
    
    renderHeatmap();
}

function renderTrendChart() {
    const canvas = document.getElementById('trendChart');
    if (!canvas) return;
    
    if (AppState.charts.trend) {
        AppState.charts.trend.destroy();
    }
    
    const completed = AppState.tasks.filter(t => t.completed).length;
    
    const ctx = canvas.getContext('2d');
    AppState.charts.trend = new Chart(ctx, {
        type: 'line',
        data: {
            labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4'],
            datasets: [{
                label: 'Tasks Completed',
                data: [0, 0, 0, completed],
                borderColor: 'rgba(99, 102, 241, 1)',
                backgroundColor: 'rgba(99, 102, 241, 0.1)',
                tension: 0.4,
                fill: true,
                pointRadius: 5,
                pointBackgroundColor: 'rgba(99, 102, 241, 1)'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: { display: true }
            },
            scales: {
                y: { beginAtZero: true, max: 20 }
            }
        }
    });
}

function renderHeatmap() {
    const heatmapEl = document.querySelector('.heatmap');
    if (!heatmapEl) return;
    
    heatmapEl.innerHTML = '';
    
    for (let week = 0; week < 12; week++) {
        const weekEl = document.createElement('div');
        weekEl.className = 'heatmap-week';
        
        for (let day = 0; day < 7; day++) {
            const dayEl = document.createElement('div');
            dayEl.className = 'heatmap-day';
            
            const intensity = Math.random() > 0.6 ? 'high' : Math.random() > 0.3 ? 'medium' : 'low';
            dayEl.classList.add(`intensity-${intensity}`);
            
            weekEl.appendChild(dayEl);
        }
        
        heatmapEl.appendChild(weekEl);
    }
}

function saveProfile() {
    const nameInp = document.querySelector('input[placeholder="Your Name"]');
    const emailInp = document.querySelector('input[placeholder="your@email.com"]');
    
    if (!nameInp || !emailInp) {
        console.error('Profile inputs not found');
        return;
    }
    
    const name = nameInp.value.trim();
    const email = emailInp.value.trim();
    
    if (!name || !email) {
        alert('Please fill in all fields');
        return;
    }
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        alert('Please enter a valid email');
        return;
    }
    
    AppState.userProfile.name = name;
    AppState.userProfile.email = email;
    
    localStorage.setItem('taskflow-name', name);
    localStorage.setItem('taskflow-email', email);
    
    alert('Profile saved!');
    console.log('Profile saved:', AppState.userProfile);
}

function toggleTheme(theme) {
    AppState.theme = theme;
    applyTheme(theme);
    localStorage.setItem('taskflow-theme', theme);
    
    document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    const activeBtn = document.querySelector(`[data-theme="${theme}"]`);
    if (activeBtn) {
        activeBtn.classList.add('active');
    }
    
    console.log('Theme changed to:', theme);
}

function applyTheme(theme) {
    const body = document.body;
    if (theme === 'dark') {
        body.classList.add('dark-theme');
    } else {
        body.classList.remove('dark-theme');
    }
}

function exportData() {
    const data = {
        tasks: AppState.tasks,
        profile: AppState.userProfile,
        theme: AppState.theme,
        exportDate: new Date().toISOString()
    };
    
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `taskflow-backup-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    
    URL.revokeObjectURL(url);
    console.log('Data exported');
}

function clearAllData() {
    if (confirm('Are you sure? This will delete all tasks and settings. This cannot be undone.')) {
        AppState.tasks = [];
        AppState.userProfile = { name: '', email: '' };
        AppState.theme = 'light';
        
        localStorage.clear();
        applyTheme('light');
        
        const nameInp = document.querySelector('input[placeholder="Your Name"]');
        const emailInp = document.querySelector('input[placeholder="your@email.com"]');
        if (nameInp) nameInp.value = '';
        if (emailInp) emailInp.value = '';
        
        renderDashboard();
        renderTasks();
        renderAnalytics();
        
        alert('All data cleared');
        console.log('All data cleared');
    }
}

function saveToStorage() {
    localStorage.setItem('taskflow-tasks', JSON.stringify(AppState.tasks));
    console.log('Data saved to localStorage');
}

function loadFromStorage() {
    const tasksJson = localStorage.getItem('taskflow-tasks');
    if (tasksJson) {
        try {
            AppState.tasks = JSON.parse(tasksJson);
        } catch (e) {
            console.error('Error loading tasks:', e);
            AppState.tasks = [];
        }
    }
    
    const theme = localStorage.getItem('taskflow-theme');
    if (theme) {
        AppState.theme = theme;
    }
    
    const name = localStorage.getItem('taskflow-name');
    const email = localStorage.getItem('taskflow-email');
    
    if (name) {
        AppState.userProfile.name = name;
        const nameInp = document.querySelector('input[placeholder="Your Name"]');
        if (nameInp) {
            nameInp.value = name;
        }
    }
    
    if (email) {
        AppState.userProfile.email = email;
        const emailInp = document.querySelector('input[placeholder="your@email.com"]');
        if (emailInp) {
            emailInp.value = email;
        }
    }
    
    console.log('Data loaded from localStorage');
}

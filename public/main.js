// ===== STATE MANAGEMENT =====
let selectedTodos = new Set();
let pomodoroRunning = false;
let pomodoroTime = 25 * 60; // 25 minutes

// ===== BULK OPERATIONS =====
function toggleTodoSelection(id) {
    if (selectedTodos.has(id)) {
        selectedTodos.delete(id);
    } else {
        selectedTodos.add(id);
    }
    updateBulkUI();
}

function selectAllTodos() {
    document.querySelectorAll('.todo-item').forEach(item => {
        if (item.style.display !== 'none') {
            const id = item.dataset.id;
            selectedTodos.add(id);
            const checkbox = item.querySelector('input[type="checkbox"]');
            if (checkbox) checkbox.checked = true;
        }
    });
    updateBulkUI();
}

function deselectAllTodos() {
    selectedTodos.clear();
    document.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.checked = false);
    updateBulkUI();
}

function updateBulkUI() {
    const bulkPanel = document.getElementById('bulkPanel');
    if (selectedTodos.size > 0) {
        bulkPanel.style.display = 'flex';
        document.getElementById('selectedCount').textContent = selectedTodos.size;
    } else {
        bulkPanel.style.display = 'none';
    }
}

async function bulkDelete() {
    if (selectedTodos.size === 0) return;
    if (!confirm(`Delete ${selectedTodos.size} tasks? This cannot be undone.`)) return;

    try {
        const response = await fetch('/bulk/delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ids: Array.from(selectedTodos) })
        });
        const result = await response.json();
        if (result.success) {
            showNotification(result.message, 'success');
            setTimeout(() => location.reload(), 500);
        }
    } catch (err) {
        showNotification('Error deleting tasks', 'error');
    }
}

async function bulkPriority(priority) {
    if (selectedTodos.size === 0) return;

    try {
        const response = await fetch('/bulk/priority', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ids: Array.from(selectedTodos), priority })
        });
        const result = await response.json();
        if (result.success) {
            showNotification(result.message, 'success');
            setTimeout(() => location.reload(), 500);
        }
    } catch (err) {
        showNotification('Error updating tasks', 'error');
    }
}

async function bulkComplete() {
    if (selectedTodos.size === 0) return;

    try {
        const response = await fetch('/bulk/complete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ids: Array.from(selectedTodos) })
        });
        const result = await response.json();
        if (result.success) {
            showNotification(result.message, 'success');
            setTimeout(() => location.reload(), 500);
        }
    } catch (err) {
        showNotification('Error updating tasks', 'error');
    }
}

// ===== STAR/FAVORITE FEATURE =====
async function starTodo(id, button) {
    try {
        const response = await fetch(`/star/${id}`, { method: 'POST' });
        const result = await response.json();
        
        if (result.success) {
            button.classList.toggle('starred');
            button.textContent = result.starred ? '⭐' : '☆';
            button.title = result.starred ? 'Unstar' : 'Star';
        }
    } catch (err) {
        showNotification('Error starring task', 'error');
    }
}

// ===== SUBTASKS =====
async function addSubtask(todoId) {
    const text = prompt('Enter subtask:');
    if (!text) return;

    try {
        const response = await fetch(`/subtask/${todoId}/add`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: `text=${encodeURIComponent(text)}`
        });
        const result = await response.json();
        
        if (result.success) {
            const container = document.getElementById(`subtasks-${todoId}`);
            if (!container) return;
            
            const subtaskHtml = `
                <div class="subtask-item" data-id="${result.subtask.id}">
                    <input type="checkbox" onchange="toggleSubtask('${todoId}', '${result.subtask.id}')">
                    <span>${result.subtask.text}</span>
                    <button class="btn-x" onclick="deleteSubtask('${todoId}', '${result.subtask.id}')">×</button>
                </div>
            `;
            container.insertAdjacentHTML('beforeend', subtaskHtml);
            showNotification('✓ Subtask added!', 'success');
        }
    } catch (err) {
        showNotification('Error adding subtask', 'error');
    }
}

async function toggleSubtask(todoId, subtaskId) {
    try {
        const response = await fetch(`/subtask/${todoId}/toggle`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subtaskId })
        });
        const result = await response.json();
        
        if (result.success) {
            const subtask = document.querySelector(`[data-id="${subtaskId}"]`);
            if (subtask) {
                const checkbox = subtask.querySelector('input[type="checkbox"]');
                subtask.classList.toggle('completed');
                checkbox.checked = result.completed;
            }
        }
    } catch (err) {
        showNotification('Error updating subtask', 'error');
    }
}

async function deleteSubtask(todoId, subtaskId) {
    if (!confirm('Delete this subtask?')) return;

    try {
        const response = await fetch(`/subtask/${todoId}/delete`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subtaskId })
        });
        const result = await response.json();
        
        if (result.success) {
            document.querySelector(`[data-id="${subtaskId}"]`).remove();
            showNotification('✓ Subtask deleted!', 'success');
        }
    } catch (err) {
        showNotification('Error deleting subtask', 'error');
    }
}

// ===== EXPORT/IMPORT =====
function exportTasks() {
    window.location.href = '/export';
    showNotification('📥 Tasks exported!', 'success');
}

function importTasks() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const jsonData = event.target.result;
                const response = await fetch('/import', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: `jsonData=${encodeURIComponent(jsonData)}`
                });
                const result = await response.json();
                
                if (result.success) {
                    showNotification(result.message, 'success');
                    setTimeout(() => location.reload(), 500);
                } else {
                    showNotification('Error importing tasks', 'error');
                }
            } catch (err) {
                showNotification('Error importing tasks', 'error');
            }
        };
        reader.readAsText(file);
    };
    input.click();
}

// ===== POMODORO TIMER =====
function startPomodoro() {
    if (pomodoroRunning) return;
    pomodoroRunning = true;
    
    const display = document.getElementById('pomodoroDisplay');
    const btn = document.getElementById('pomodoroBtn');
    btn.textContent = '⏸ Stop';

    const interval = setInterval(() => {
        pomodoroTime--;
        
        const mins = Math.floor(pomodoroTime / 60);
        const secs = pomodoroTime % 60;
        display.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

        if (pomodoroTime <= 0) {
            clearInterval(interval);
            pomodoroRunning = false;
            pomodoroTime = 25 * 60;
            display.textContent = '25:00';
            btn.textContent = '▶ Start';
            playNotificationSound();
            showNotification('🎉 Pomodoro Complete! Take a break!', 'success');
        }
    }, 1000);

    if (document.getElementById('pomodoroBtn').onclick) {
        document.getElementById('pomodoroBtn').onclick = stopPomodoro.bind(null, interval);
    }
}

function stopPomodoro(interval) {
    clearInterval(interval);
    pomodoroRunning = false;
    pomodoroTime = 25 * 60;
    document.getElementById('pomodoroDisplay').textContent = '25:00';
    document.getElementById('pomodoroBtn').textContent = '▶ Start';
    document.getElementById('pomodoroBtn').onclick = () => startPomodoro();
}

function playNotificationSound() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 800;
    oscillator.type = 'sine';
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
}

// ===== NOTIFICATIONS =====
function showNotification(message, type = 'info') {
    const container = document.getElementById('notificationContainer');
    if (!container) return;

    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        padding: 15px 20px;
        margin-bottom: 10px;
        border-radius: 8px;
        animation: slideDown 0.3s ease;
        cursor: pointer;
    `;
    
    if (type === 'success') {
        notification.style.background = '#c6f6d5';
        notification.style.color = '#22543d';
        notification.style.borderLeft = '4px solid #48bb78';
    } else if (type === 'error') {
        notification.style.background = '#fed7d7';
        notification.style.color = '#9b2c2c';
        notification.style.borderLeft = '4px solid #f56565';
    }

    container.appendChild(notification);
    
    notification.onclick = () => notification.remove();
    setTimeout(() => notification.remove(), 4000);
}

// ===== FILTERS =====
function applyFilters() {
    const searchQuery = document.getElementById('searchInput')?.value.toLowerCase() || '';
    const priorityFilter = document.getElementById('priorityFilter')?.value || 'all';
    const statusFilter = document.getElementById('statusFilter')?.value || 'all';
    const categoryFilter = document.getElementById('categoryFilter')?.value || 'all';

    document.querySelectorAll('.todo-item').forEach(item => {
        const text = item.querySelector('.todo-text')?.textContent.toLowerCase() || '';
        const notes = item.querySelector('.todo-notes')?.textContent.toLowerCase() || '';
        const priority = item.dataset.priority || '';
        const status = item.dataset.status || '';
        const category = item.dataset.category || '';
        const isStarred = item.dataset.starred === 'true';

        let matches = true;
        
        if (searchQuery && !text.includes(searchQuery) && !notes.includes(searchQuery)) matches = false;
        if (priorityFilter !== 'all' && priority !== priorityFilter) matches = false;
        if (categoryFilter !== 'all' && category !== categoryFilter) matches = false;
        if (statusFilter === 'completed' && status !== 'completed') matches = false;
        if (statusFilter === 'pending' && status !== 'pending') matches = false;
        if (statusFilter === 'starred' && !isStarred) matches = false;

        item.style.display = matches ? 'flex' : 'none';
    });
}

// ===== EVENT LISTENERS =====
document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('searchInput');
    const priorityFilter = document.getElementById('priorityFilter');
    const statusFilter = document.getElementById('statusFilter');
    const categoryFilter = document.getElementById('categoryFilter');

    if (searchInput) searchInput.addEventListener('input', applyFilters);
    if (priorityFilter) priorityFilter.addEventListener('change', applyFilters);
    if (statusFilter) statusFilter.addEventListener('change', applyFilters);
    if (categoryFilter) categoryFilter.addEventListener('change', applyFilters);

    // Load saved Pomodoro time
    const savedPomodoroTime = localStorage.getItem('pomodoroTime');
    if (savedPomodoroTime) {
        pomodoroTime = parseInt(savedPomodoroTime);
        const mins = Math.floor(pomodoroTime / 60);
        const secs = pomodoroTime % 60;
        const display = document.getElementById('pomodoroDisplay');
        if (display) {
            display.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
        }
    }
});

// ===== AUTOCOMPLETE CATEGORIES =====
async function loadCategories(input) {
    try {
        const response = await fetch('/categories');
        const data = await response.json();
        if (data.success) {
            return data.categories;
        }
    } catch (err) {
        console.error('Error loading categories');
    }
    return [];
}

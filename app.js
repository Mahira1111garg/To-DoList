const express = require('express');
const session = require('express-session');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const path = require('path');
const app = express();

app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

app.use(session({
    secret: 'todo_secret_key_2024',
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false }
}));

// Initialize todos file
const TODOS_FILE = 'todos.json';
const USERS_FILE = 'users.json';

function initializeFiles() {
    if (!fs.existsSync(USERS_FILE)) {
        fs.writeFileSync(USERS_FILE, JSON.stringify([], null, 2));
    }
    if (!fs.existsSync(TODOS_FILE)) {
        fs.writeFileSync(TODOS_FILE, JSON.stringify({}, null, 2));
    }
}

initializeFiles();

// Helper functions
function getUserTodos(username) {
    const todos = JSON.parse(fs.readFileSync(TODOS_FILE, 'utf8'));
    return todos[username] || [];
}

function saveTodos(username, todos) {
    const allTodos = JSON.parse(fs.readFileSync(TODOS_FILE, 'utf8'));
    allTodos[username] = todos;
    fs.writeFileSync(TODOS_FILE, JSON.stringify(allTodos, null, 2));
}

function getTodoStats(todos) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const completedToday = todos.filter(t => {
        if (!t.completedAt) return false;
        const completedDate = new Date(t.completedAt);
        completedDate.setHours(0, 0, 0, 0);
        return completedDate.getTime() === today.getTime();
    }).length;
    
    return {
        total: todos.length,
        completed: todos.filter(t => t.completed).length,
        pending: todos.filter(t => !t.completed).length,
        overdue: todos.filter(t => !t.completed && t.dueDate && new Date(t.dueDate) < new Date()).length,
        completed_today: completedToday
    };
}

function calculateProductivityStreak(todos) {
    const completedDates = new Set();
    todos.forEach(t => {
        if (t.completedAt) {
            const date = new Date(t.completedAt).toLocaleDateString();
            completedDates.add(date);
        }
    });
    
    let streak = 0;
    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);
    
    while (completedDates.has(currentDate.toLocaleDateString())) {
        streak++;
        currentDate.setDate(currentDate.getDate() - 1);
    }
    
    return streak;
}

function getPrivateStats(todos) {
    const stats = getTodoStats(todos);
    const streak = calculateProductivityStreak(todos);
    const categories = new Set(todos.map(t => t.category).filter(c => c));
    const totalSubtasks = todos.reduce((sum, t) => sum + (t.subtasks ? t.subtasks.length : 0), 0);
    const completedSubtasks = todos.reduce((sum, t) => sum + (t.subtasks ? t.subtasks.filter(s => s.completed).length : 0), 0);
    
    return {
        ...stats,
        streak,
        categories: Array.from(categories),
        category_count: categories.size,
        subtasks_total: totalSubtasks,
        subtasks_completed: completedSubtasks,
        starred_count: todos.filter(t => t.starred).length
    };
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Middleware
const requireAuth = (req, res, next) => {
    if (!req.session.user) {
        return res.redirect('/login');
    }
    next();
};

// Routes
app.get('/', requireAuth, (req, res) => {
    const todos = getUserTodos(req.session.user);
    const stats = getPrivateStats(todos);
    res.render('todo', { 
        user: req.session.user, 
        todos: todos,
        stats: stats,
        message: req.session.message || null
    });
    req.session.message = null;
});

app.get('/login', (req, res) => {
    if (req.session.user) {
        return res.redirect('/');
    }
    res.render('login', { error: null });
});

app.post('/login', (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.render('login', { error: 'Username and password are required' });
    }

    try {
        const users = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
        const user = users.find(u => u.username === username);
        
        if (user && bcrypt.compareSync(password, user.password)) {
            req.session.user = username;
            return res.redirect('/');
        }
        
        res.render('login', { error: 'Invalid username or password' });
    } catch (err) {
        res.render('login', { error: 'An error occurred. Please try again.' });
    }
});

app.get('/register', (req, res) => {
    if (req.session.user) {
        return res.redirect('/');
    }
    res.render('register', { error: null });
});

app.post('/register', (req, res) => {
    const { username, password, confirmPassword } = req.body;
    
    if (!username || !password || !confirmPassword) {
        return res.render('register', { error: 'All fields are required' });
    }

    if (password.length < 6) {
        return res.render('register', { error: 'Password must be at least 6 characters' });
    }

    if (password !== confirmPassword) {
        return res.render('register', { error: 'Passwords do not match' });
    }

    if (username.length < 3) {
        return res.render('register', { error: 'Username must be at least 3 characters' });
    }

    if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
        return res.render('register', { error: 'Username can only contain letters, numbers, hyphens, and underscores' });
    }

    try {
        const users = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
        const exists = users.find(u => u.username === username);
        
        if (exists) {
            return res.render('register', { error: 'Username already exists' });
        }

        users.push({ 
            username, 
            password: bcrypt.hashSync(password, 10),
            createdAt: new Date().toISOString()
        });
        
        fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
        req.session.message = 'Registration successful! Please login.';
        res.redirect('/login');
    } catch (err) {
        res.render('register', { error: 'An error occurred. Please try again.' });
    }
});

app.post('/add', requireAuth, (req, res) => {
    const { item, priority, dueDate, category, notes } = req.body;
    
    if (!item || item.trim() === '') {
        const todos = getUserTodos(req.session.user);
        const stats = getPrivateStats(todos);
        return res.status(400).render('todo', { 
            user: req.session.user,
            todos: todos,
            stats: stats,
            message: { type: 'error', text: 'Todo item cannot be empty' }
        });
    }

    const todos = getUserTodos(req.session.user);
    const newTodo = {
        id: generateId(),
        text: item.trim(),
        priority: priority || 'medium',
        dueDate: dueDate || null,
        category: category || 'General',
        notes: notes || '',
        completed: false,
        starred: false,
        subtasks: [],
        createdAt: new Date().toISOString()
    };

    todos.push(newTodo);
    saveTodos(req.session.user, todos);
    
    req.session.message = { type: 'success', text: '✅ Task added successfully!' };
    res.redirect('/');
});

app.post('/edit/:id', requireAuth, (req, res) => {
    const { item, priority, dueDate, category, notes } = req.body;
    const { id } = req.params;

    if (!item || item.trim() === '') {
        return res.status(400).json({ 
            success: false, 
            message: 'Todo item cannot be empty' 
        });
    }

    try {
        const todos = getUserTodos(req.session.user);
        const todo = todos.find(t => t.id === id);

        if (!todo) {
            return res.status(404).json({ 
                success: false, 
                message: 'Todo not found' 
            });
        }

        todo.text = item.trim();
        todo.priority = priority || 'medium';
        todo.dueDate = dueDate || null;
        todo.category = category || 'General';
        todo.notes = notes || '';
        todo.updatedAt = new Date().toISOString();

        saveTodos(req.session.user, todos);
        res.json({ success: true, message: '✏️ Task updated successfully!' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error updating todo' });
    }
});

app.post('/toggle/:id', requireAuth, (req, res) => {
    const { id } = req.params;

    try {
        const todos = getUserTodos(req.session.user);
        const todo = todos.find(t => t.id === id);

        if (!todo) {
            return res.status(404).json({ 
                success: false, 
                message: 'Todo not found' 
            });
        }

        todo.completed = !todo.completed;
        todo.completedAt = todo.completed ? new Date().toISOString() : null;

        saveTodos(req.session.user, todos);
        res.json({ 
            success: true, 
            message: todo.completed ? 'Todo completed!' : 'Todo marked incomplete!',
            completed: todo.completed
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error toggling todo' });
    }
});

app.post('/delete/:id', requireAuth, (req, res) => {
    const { id } = req.params;

    try {
        let todos = getUserTodos(req.session.user);
        todos = todos.filter(t => t.id !== id);
        saveTodos(req.session.user, todos);
        
        res.json({ success: true, message: 'Todo deleted successfully!' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error deleting todo' });
    }
});

app.get('/search', requireAuth, (req, res) => {
    const { query, priority, status, category } = req.query;
    let todos = getUserTodos(req.session.user);

    if (query) {
        todos = todos.filter(t => 
            t.text.toLowerCase().includes(query.toLowerCase()) ||
            t.notes.toLowerCase().includes(query.toLowerCase())
        );
    }

    if (priority && priority !== 'all') {
        todos = todos.filter(t => t.priority === priority);
    }

    if (category && category !== 'all') {
        todos = todos.filter(t => (t.category || 'General') === category);
    }

    if (status === 'completed') {
        todos = todos.filter(t => t.completed);
    } else if (status === 'pending') {
        todos = todos.filter(t => !t.completed);
    } else if (status === 'starred') {
        todos = todos.filter(t => t.starred);
    }

    const stats = getPrivateStats(getUserTodos(req.session.user));
    res.render('todo', {
        user: req.session.user,
        todos: todos,
        stats: stats,
        message: null
    });
});

app.get('/profile', requireAuth, (req, res) => {
    const todos = getUserTodos(req.session.user);
    const stats = getPrivateStats(todos);
    
    try {
        const users = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
        const user = users.find(u => u.username === req.session.user);
        
        res.render('profile', {
            user: req.session.user,
            stats: stats,
            createdAt: user.createdAt
        });
    } catch (err) {
        res.render('profile', {
            user: req.session.user,
            stats: stats,
            createdAt: null
        });
    }
});

app.post('/star/:id', requireAuth, (req, res) => {
    const { id } = req.params;

    try {
        const todos = getUserTodos(req.session.user);
        const todo = todos.find(t => t.id === id);

        if (!todo) {
            return res.status(404).json({ 
                success: false, 
                message: 'Todo not found' 
            });
        }

        todo.starred = !todo.starred;
        saveTodos(req.session.user, todos);
        res.json({ 
            success: true, 
            message: todo.starred ? '⭐ Starred!' : '☆ Unstarred!',
            starred: todo.starred
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error starring todo' });
    }
});

app.post('/subtask/:id/add', requireAuth, (req, res) => {
    const { id } = req.params;
    const { text } = req.body;

    if (!text || text.trim() === '') {
        return res.status(400).json({ 
            success: false, 
            message: 'Subtask cannot be empty' 
        });
    }

    try {
        const todos = getUserTodos(req.session.user);
        const todo = todos.find(t => t.id === id);

        if (!todo) {
            return res.status(404).json({ 
                success: false, 
                message: 'Todo not found' 
            });
        }

        if (!todo.subtasks) todo.subtasks = [];

        const newSubtask = {
            id: generateId(),
            text: text.trim(),
            completed: false,
            createdAt: new Date().toISOString()
        };

        todo.subtasks.push(newSubtask);
        saveTodos(req.session.user, todos);
        
        res.json({ 
            success: true, 
            message: 'Subtask added!',
            subtask: newSubtask
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error adding subtask' });
    }
});

app.post('/subtask/:id/toggle', requireAuth, (req, res) => {
    const { id } = req.params;
    const { subtaskId } = req.body;

    try {
        const todos = getUserTodos(req.session.user);
        const todo = todos.find(t => t.id === id);

        if (!todo || !todo.subtasks) {
            return res.status(404).json({ 
                success: false, 
                message: 'Todo not found' 
            });
        }

        const subtask = todo.subtasks.find(s => s.id === subtaskId);
        if (!subtask) {
            return res.status(404).json({ 
                success: false, 
                message: 'Subtask not found' 
            });
        }

        subtask.completed = !subtask.completed;
        saveTodos(req.session.user, todos);
        
        res.json({ 
            success: true, 
            message: subtask.completed ? 'Subtask completed!' : 'Subtask incomplete!',
            completed: subtask.completed
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error toggling subtask' });
    }
});

app.post('/subtask/:id/delete', requireAuth, (req, res) => {
    const { id } = req.params;
    const { subtaskId } = req.body;

    try {
        const todos = getUserTodos(req.session.user);
        const todo = todos.find(t => t.id === id);

        if (!todo || !todo.subtasks) {
            return res.status(404).json({ 
                success: false, 
                message: 'Todo not found' 
            });
        }

        todo.subtasks = todo.subtasks.filter(s => s.id !== subtaskId);
        saveTodos(req.session.user, todos);
        
        res.json({ success: true, message: 'Subtask deleted!' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error deleting subtask' });
    }
});

app.get('/export', requireAuth, (req, res) => {
    try {
        const todos = getUserTodos(req.session.user);
        const data = {
            username: req.session.user,
            exportDate: new Date().toISOString(),
            tasks: todos
        };

        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="tasks-${req.session.user}-${new Date().getTime()}.json"`);
        res.send(JSON.stringify(data, null, 2));
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error exporting tasks' });
    }
});

app.post('/import', requireAuth, (req, res) => {
    try {
        const { jsonData } = req.body;
        if (!jsonData) {
            return res.status(400).json({ success: false, message: 'No data provided' });
        }

        const importedData = JSON.parse(jsonData);
        const todos = getUserTodos(req.session.user);

        if (Array.isArray(importedData.tasks)) {
            importedData.tasks.forEach(task => {
                if (!todos.find(t => t.id === task.id)) {
                    todos.push(task);
                }
            });
        }

        saveTodos(req.session.user, todos);
        res.json({ 
            success: true, 
            message: `✅ Imported ${importedData.tasks.length} tasks!`,
            count: importedData.tasks.length
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error importing tasks' });
    }
});

app.post('/bulk/delete', requireAuth, (req, res) => {
    try {
        const { ids } = req.body;
        if (!Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ success: false, message: 'No tasks selected' });
        }

        let todos = getUserTodos(req.session.user);
        todos = todos.filter(t => !ids.includes(t.id));
        saveTodos(req.session.user, todos);
        
        res.json({ 
            success: true, 
            message: `🗑️ Deleted ${ids.length} tasks!` 
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error deleting tasks' });
    }
});

app.post('/bulk/priority', requireAuth, (req, res) => {
    try {
        const { ids, priority } = req.body;
        if (!Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ success: false, message: 'No tasks selected' });
        }

        const todos = getUserTodos(req.session.user);
        ids.forEach(id => {
            const todo = todos.find(t => t.id === id);
            if (todo) todo.priority = priority;
        });
        saveTodos(req.session.user, todos);
        
        res.json({ 
            success: true, 
            message: `⚡ Updated ${ids.length} tasks!` 
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error updating tasks' });
    }
});

app.post('/bulk/complete', requireAuth, (req, res) => {
    try {
        const { ids } = req.body;
        if (!Array.isArray(ids) || ids.length === 0) {
            return res.status(400).json({ success: false, message: 'No tasks selected' });
        }

        const todos = getUserTodos(req.session.user);
        ids.forEach(id => {
            const todo = todos.find(t => t.id === id);
            if (todo) {
                todo.completed = true;
                todo.completedAt = new Date().toISOString();
            }
        });
        saveTodos(req.session.user, todos);
        
        res.json({ 
            success: true, 
            message: `✅ Completed ${ids.length} tasks!` 
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error updating tasks' });
    }
});

app.get('/categories', requireAuth, (req, res) => {
    try {
        const todos = getUserTodos(req.session.user);
        const categories = [...new Set(todos.map(t => t.category || 'General'))];
        res.json({ success: true, categories });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Error fetching categories' });
    }
});

// 404 Handler
app.use((req, res) => {
    res.status(404).render('error', { 
        message: 'Page not found',
        user: req.session.user || null
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Server started on http://localhost:${PORT}`));
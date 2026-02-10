# TaskMaster Pro - Advanced Todo App

A professional, feature-rich todo application built with Node.js, Express, and EJS with a modern, responsive design.

## 🎯 Features

### ✨ Core Features
- **User Authentication**: Secure registration and login with bcrypt password hashing
- **Task Management**: Create, read, update, and delete tasks
- **Priority Levels**: Organize tasks by High, Medium, and Low priority
- **Due Dates**: Set deadlines and get overdue alerts
- **Task Categories**: Organize tasks into Work, Personal, Shopping, Health, Learning, or General categories

### 🚀 Advanced Features

#### 📝 Task Management
- **Subtasks**: Break down large tasks into smaller, manageable subtasks
- **Task Notes**: Add detailed notes and descriptions to tasks
- **Star/Favorite**: Mark important tasks with a star for quick access
- **Categories**: Organize tasks by custom categories
- **Batch Operations**: Select multiple tasks for bulk actions

#### 🎯 Productivity Tools
- **Pomodoro Timer**: Built-in 25-minute timer for focused work sessions
- **Productivity Streak**: Track consecutive days of task completion
- **Completion Statistics**: Real-time stats showing total, completed, pending, and overdue tasks
- **Completion Rate**: Visual percentage of tasks completed

#### 🔧 Data Management
- **Export Tasks**: Download all your tasks as JSON file
- **Import Tasks**: Upload previously exported tasks
- **Persistent Storage**: All tasks saved per user
- **Data Integrity**: Secure storage with user-specific data isolation

#### 🎨 User Experience
- **Dark Mode**: Toggle dark/light theme with localStorage persistence
- **Advanced Search**: Search tasks by name or notes
- **Multi-Filter System**: Filter by priority, category, and status
- **Responsive Design**: Works perfectly on mobile, tablet, and desktop
- **Toast Notifications**: Real-time feedback on actions
- **Smooth Animations**: Professional transitions and hover effects

### 📊 Analytics & Stats
- Total tasks count
- Completed tasks count
- Pending tasks count
- Overdue tasks count
- Completion rate percentage
- Productivity streak (consecutive days completing tasks)
- Subtask completion tracking
- Starred tasks count
- Category breakdown

### 🎮 Gamification
- **Achievement Badges**: Earn badges as you complete tasks
- **Streaks System**: Build consecutive day streaks of productivity
- **Progress Visualization**: See your completion rate at a glance

## 🛠️ Tech Stack

- **Backend**: Node.js with Express.js
- **Database**: JSON file storage
- **Frontend**: EJS templates with vanilla JavaScript
- **Styling**: Custom CSS with CSS Grid and Flexbox
- **Security**: bcryptjs for password hashing, express-session for authentication
- **Icons**: Unicode emojis for intuitive UI

## 📋 Installation

### Prerequisites
- Node.js (v14 or higher)
- npm

### Setup
```bash
# Clone the repository
git clone <repository-url>

# Navigate to project directory
cd TodoAppProject

# Install dependencies
npm install

# Start the server
node app.js
```

The app will be available at `http://localhost:3000`

## 📱 Usage

### Creating Tasks
1. Enter task text in the "Add New Task" form
2. Select priority level (Low, Medium, High)
3. Choose a category
4. Set optional due date
5. Add optional notes
6. Click "Add Task"

### Managing Tasks
- **Complete**: Click the ✓ button to mark as complete
- **Edit**: Click the ✏️ button to modify task details
- **Delete**: Click the 🗑️ button to remove task
- **Star**: Click the ☆ button to mark as favorite

### Subtasks
- Click "+ Add Subtask" to break down a task
- Check off individual subtasks as you complete them
- Delete subtasks with the × button

### Filtering & Searching
- Use the search bar to find tasks by name or notes
- Filter by priority (High, Medium, Low)
- Filter by category
- Filter by status (All, Pending, Completed, Starred)

### Bulk Operations
- Select multiple tasks using checkboxes
- Bulk complete all selected tasks
- Change priority for multiple tasks
- Delete multiple tasks at once
- Clear selection to deselect all

### Productivity Tools
- **Pomodoro Timer**: Click "▶ Start" to begin a 25-minute session
- **Productivity Streak**: Check your profile to see current streak
- **Export**: Save your tasks to a JSON file for backup
- **Import**: Upload previously exported tasks

### Profile
Visit your profile page to see:
- Account information and member since date
- Comprehensive statistics
- Achievement badges
- Productivity tips

## 📂 File Structure

```
TodoAppProject/
├── app.js                 # Main Express application
├── package.json          # Project dependencies
├── users.json            # User accounts (created on first use)
├── todos.json            # User tasks (created on first use)
├── public/
│   ├── style.css         # Complete styling
│   └── main.js           # Frontend functionality
└── views/
    ├── login.ejs         # Login page
    ├── register.ejs      # Registration page with password strength
    ├── todo.ejs          # Main dashboard with all features
    ├── profile.ejs       # User profile and statistics
    └── error.ejs         # Error page
```

## 🔑 Key Features Explained

### Task Structure
Each task contains:
- **id**: Unique identifier
- **text**: Task title
- **priority**: Low, Medium, or High
- **category**: Task category
- **dueDate**: Optional due date
- **notes**: Optional detailed notes
- **completed**: Completion status
- **starred**: Favorite status
- **subtasks**: Array of subtask objects
- **createdAt**: Timestamp of creation
- **updatedAt**: Timestamp of last update
- **completedAt**: Timestamp of completion

### User Statistics
- **total**: Total tasks created
- **completed**: Completed tasks count
- **pending**: Pending tasks count
- **overdue**: Overdue tasks count
- **completed_today**: Tasks completed today
- **streak**: Current productivity streak in days
- **categories**: List of used categories
- **subtasks_total**: Total subtasks across all tasks
- **subtasks_completed**: Completed subtasks count
- **starred_count**: Number of starred tasks

## 🔐 Security Features

- **Password Hashing**: Bcryptjs with salt rounds for secure password storage
- **Session Management**: Express-session for secure user sessions
- **Input Validation**: Server-side validation for all inputs
- **Authentication Middleware**: Protected routes require valid session
- **User Isolation**: Each user can only access their own tasks

## 🎨 Customization

### Changing Categories
Edit the category options in `views/todo.ejs` and `views/register.ejs`:
```html
<option value="YourCategory">Icon YourCategory</option>
```

### Changing Pomodoro Duration
Edit `public/main.js`:
```javascript
let pomodoroTime = 25 * 60; // Change 25 to your preferred minutes
```

### Changing Colors
Edit CSS variables in `public/style.css`:
```css
:root {
    --primary: #667eea;
    --secondary: #764ba2;
    --success: #48bb78;
    --danger: #f56565;
}
```

## 🐛 Known Limitations

- Uses JSON file storage (suitable for small to medium user bases)
- For production, consider migrating to a database like MongoDB or PostgreSQL
- Max task title: 200 characters
- Max notes: 500 characters
- Max subtask count: Unlimited (performance depends on browser)

## 🚀 Future Enhancements

- Database migration (MongoDB, PostgreSQL)
- Recurring tasks
- Task templates
- Team collaboration
- Real-time notifications
- Mobile apps (iOS/Android)
- Calendar view
- Gantt chart visualization
- Integration with calendar services
- Dark mode color customization
- Multi-language support

## 📝 License

MIT License - Feel free to use this project for personal or commercial purposes.

## 👤 Author

Developed as a resume-level project showcasing modern web development practices.

## 📞 Support

For issues or feature requests, please create an issue in the repository.

---

**Made with ❤️ using Node.js, Express, and modern web technologies**
# To-DoList

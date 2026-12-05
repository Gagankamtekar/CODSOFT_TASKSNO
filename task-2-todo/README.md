# My To-Do List

A clean, responsive To-Do List app built with **React** and **Vite** (CodSoft Frontend Development internship task).

🔗 **Live Demo:** [https://codsoft-tasks-six.vercel.app](https://codsoft-tasks-six.vercel.app)

![To-Do List app screenshot](docs/My%20To-Do%20List.png)

## Features

- **Task Management:** Add, inline edit, complete, and delete tasks, with duplicate title detection.
- **Categories & Priorities:** Organize tasks by category (`Work`, `Personal`, `Study`) and priority (`Low`, `Medium`, `High`). Priority is shown with color-coded borders and tags.
- **Due Dates & Calendar:** Past due dates are blocked, overdue tasks are highlighted, and the calendar switches between **Day**, **Week**, and **Month** views.
- **Search & Filters:** Search by keyword, and filter by status (pending or completed) and category.
- **Dark / Light Mode:** Theme toggle that is saved in `localStorage` and restored on reload.
- **Data Safety:** Tasks persist in `localStorage`. Corrupted data is backed up and the app recovers without crashing.

## Tech Stack

- React 19
- Vite
- Plain CSS
- ESLint
- Browser `localStorage`

## Getting Started

Requirements: Node.js 18 or newer.

```bash
# Clone the repository
git clone https://github.com/Gagankamtekar/CODSOFT_TASKS.git
cd CODSOFT_TASKS/task-2-todo

# Install dependencies
npm install

# Start the dev server
npm run dev
```

Open the URL shown in the terminal (usually `http://localhost:5173`).

## Build for Production

```bash
npm run build
npm run preview
```

## Project Structure

```
src/
├── components/
│   ├── CalendarView.jsx   # Day / Week / Month calendar
│   ├── TaskForm.jsx       # Add-task form
│   └── TaskItem.jsx       # Single task with inline edit
├── utils/
│   ├── dates.js           # Date helpers
│   ├── storage.js         # Safe localStorage loading and repair
│   └── validation.js      # Task validation rules
├── App.jsx
├── App.css
└── main.jsx
```

## Author

**Gagan Kamtekar** · [GitHub](https://github.com/Gagankamtekar) · [LinkedIn](https://linkedin.com/in/gagan-kamtekar-040a8636b)
/* AUS Workspace — Calendar view.
   Classic script: shares one global scope with the other js/*.js files.
   index.html loads them in order; see README "Frontend scripts". */

// ====================================================================
// 📅 CALENDAR VIEW
// ====================================================================

function renderCalendar() {
  if (currentView !== 'calendar') return;

  const { year, month, selectedDate } = calendarState;
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const dateTasks = {};
  state.boards.forEach(board => {
    board.lists.forEach(list => {
      list.cards.forEach(card => {
        if (card.due) {
          if (!dateTasks[card.due]) dateTasks[card.due] = [];
          dateTasks[card.due].push({ ...card, done: cardIsDone(card, list), boardName: board.title, boardIcon: board.icon, boardColor: board.color, boardId: board.id });
        }
      });
    });
  });

  const today = localDateKey();

  let dayCells = '';
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;

  for (let i = 0; i < totalCells; i++) {
    let dayNum, dateStr, isOtherMonth = false;

    if (i < firstDay) {
      dayNum = daysInPrevMonth - firstDay + i + 1;
      const prevMonth = month - 1;
      const prevYear = prevMonth < 0 ? year - 1 : year;
      const actualMonth = prevMonth < 0 ? 11 : prevMonth;
      dateStr = `${prevYear}-${String(actualMonth + 1).padStart(2,'0')}-${String(dayNum).padStart(2,'0')}`;
      isOtherMonth = true;
    } else if (i >= firstDay + daysInMonth) {
      dayNum = i - firstDay - daysInMonth + 1;
      const nextMonth = month + 1;
      const nextYear = nextMonth > 11 ? year + 1 : year;
      const actualMonth = nextMonth > 11 ? 0 : nextMonth;
      dateStr = `${nextYear}-${String(actualMonth + 1).padStart(2,'0')}-${String(dayNum).padStart(2,'0')}`;
      isOtherMonth = true;
    } else {
      dayNum = i - firstDay + 1;
      dateStr = `${year}-${String(month + 1).padStart(2,'0')}-${String(dayNum).padStart(2,'0')}`;
    }

    const isToday = dateStr === today;
    const isSelected = selectedDate === dateStr;
    const tasksForDate = dateTasks[dateStr] || [];

    let dotsHTML = '';
    if (tasksForDate.length > 0) {
      const showDots = tasksForDate.slice(0, 4);
      dotsHTML = `<div class="calendar-day-tasks">${showDots.map(t => {
        let dotClass = t.prio === 'high' ? 'high' : t.prio === 'medium' ? 'medium' : 'low';
        if (t.done) dotClass = 'done';
        if (dateStr < today && !t.done) dotClass = 'overdue';
        return `<span class="calendar-day-dot ${dotClass}" title="${esc(t.title)}"></span>`;
      }).join('')}${tasksForDate.length > 4 ? '<span style="font-size:9px;color:var(--text-faint)">+'+(tasksForDate.length-4)+'</span>' : ''}</div>`;
    }

    dayCells += `
      <div class="calendar-day${isOtherMonth ? ' other-month' : ''}${isToday ? ' today' : ''}${isSelected ? ' selected' : ''}" onclick="selectDate('${dateStr}')">
        <span class="day-number">${dayNum}</span>
        ${dotsHTML}
      </div>
    `;
  }

  let taskListHTML = '';
  if (selectedDate && dateTasks[selectedDate]) {
    const tasks = dateTasks[selectedDate];
    taskListHTML = `
      <div class="calendar-task-list">
        <div class="calendar-task-list-title">📅 Tasks for ${selectedDate}</div>
        ${tasks.length === 0 ? '<div class="empty-state" style="padding:20px"><div class="empty-state-icon" style="font-size:24px">🚀</div><div class="empty-state-text" style="font-size:13px">No tasks due this day</div></div>' : tasks.map(t => `
          <div class="calendar-task-card" onclick="switchView('tasks');switchBoard('${t.boardId}')">
            <span class="board-icon">${esc(t.boardIcon)}</span>
            <span class="task-card-title${t.done ? ' task-card-done' : ''}">${esc(t.title)}</span>
            <span class="task-card-board">${esc(t.boardName)}</span>
          </div>
        `).join('')}
      </div>
    `;
  } else if (selectedDate) {
    taskListHTML = `
      <div class="calendar-task-list">
        <div class="calendar-task-list-title">📅 Tasks for ${selectedDate}</div>
        <div class="empty-state" style="padding:20px"><div class="empty-state-icon" style="font-size:24px">🚀</div><div class="empty-state-text" style="font-size:13px">No tasks due this day</div></div>
      </div>
    `;
  }

  document.getElementById('mainContent').innerHTML = `
    <div class="calendar-view">
      <div class="calendar-header">
        <div class="calendar-header-left">
          <button class="calendar-nav-btn" onclick="calendarMonth(-1)"><i class="fa-solid fa-chevron-left"></i></button>
          <div class="calendar-title">${MONTHS[month]} ${year}</div>
          <button class="calendar-nav-btn" onclick="calendarMonth(1)"><i class="fa-solid fa-chevron-right"></i></button>
        </div>
        <button class="calendar-today-btn" onclick="calendarToday()">Today</button>
      </div>
      <div class="calendar-grid">
        <div class="calendar-weekdays">
          ${WEEKDAYS.map(d => `<div class="calendar-weekday">${d}</div>`).join('')}
        </div>
        <div class="calendar-days">${dayCells}</div>
      </div>
      ${taskListHTML}
    </div>
  `;
}

function calendarMonth(delta) {
  calendarState.month += delta;
  if (calendarState.month > 11) { calendarState.month = 0; calendarState.year++; }
  else if (calendarState.month < 0) { calendarState.month = 11; calendarState.year--; }
  renderCalendar();
}

function calendarToday() {
  const now = new Date();
  calendarState.year = now.getFullYear();
  calendarState.month = now.getMonth();
  calendarState.selectedDate = localDateKey(now);
  renderCalendar();
}

function selectDate(dateStr) {
  calendarState.selectedDate = calendarState.selectedDate === dateStr ? null : dateStr;
  renderCalendar();
}

// ====================================================================

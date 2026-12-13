require('dotenv').config();

const app = require('./app');
const { startReminderJob } = require('./jobs/reminderJob');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`TripMate server running on http://localhost:${PORT}`);
  console.log(`API docs at http://localhost:${PORT}/api/docs`);
  startReminderJob();
});

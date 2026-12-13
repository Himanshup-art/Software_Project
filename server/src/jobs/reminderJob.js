const cron = require('node-cron');
const prisma = require('../utils/prisma');

function startReminderJob() {
  // Run daily at 08:00 AM (or every hour for demo/test)
  // Let's schedule it for every 6 hours
  cron.schedule('0 */6 * * *', async () => {
    try {
      const today = new Date();
      const reminderDays = [7, 3, 1]; // Remind at 7 days, 3 days, 1 day before trip

      for (const days of reminderDays) {
        const targetDateStart = new Date(today.getTime() + days * 24 * 60 * 60 * 1000);
        targetDateStart.setHours(0, 0, 0, 0);

        const targetDateEnd = new Date(today.getTime() + days * 24 * 60 * 60 * 1000);
        targetDateEnd.setHours(23, 59, 59, 999);

        const upcomingBookings = await prisma.booking.findMany({
          where: {
            status: 'CONFIRMED',
            travelDate: {
              gte: targetDateStart,
              lte: targetDateEnd,
            },
          },
          include: {
            destination: true,
            user: true,
          },
        });

        for (const booking of upcomingBookings) {
          const reminderType = `TRIP_REMINDER_${days}D`;
          // Check for existing notification to avoid duplicate notifications
          const existing = await prisma.notification.findFirst({
            where: {
              userId: booking.userId,
              type: reminderType,
              referenceId: String(booking.id),
            },
          });

          if (!existing) {
            await prisma.notification.create({
              data: {
                userId: booking.userId,
                type: reminderType,
                title: `Trip Reminder: ${days} day${days > 1 ? 's' : ''} to ${booking.destination?.name || 'your trip'}!`,
                message: `Get ready! Your trip with booking ref ${booking.bookingRef} is departing on ${booking.travelDate.toLocaleDateString()}. Make sure your luggage and travel documents are packed.`,
                referenceId: String(booking.id),
                isRead: false,
              },
            });
          }
        }
      }
    } catch (err) {
      console.error('Error running trip reminder job:', err.message);
    }
  });
}

module.exports = { startReminderJob };

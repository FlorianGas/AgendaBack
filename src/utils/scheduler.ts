// src/utils/scheduler.ts
import cron from 'node-cron';
import db from '../models';

export function startAppointmentStatusUpdater() {

    cron.schedule('0 * * * *', async () => {
        const now = new Date();

        try {
            const result = await db.Appointments.updateMany(
                {
                    scheduled_time: { $lt: now },
                    status: { $nin: ['canceled', 'completed'] }
                },
                {
                    $set: {
                        status: 'completed',
                        updated_at: new Date()
                    }
                }
            );

            console.log(`🕒 [CRON] ${result.modifiedCount} rendez-vous marqués comme terminés.`);
        } catch (err) {
            console.error('❌ [CRON] Erreur lors de la mise à jour des rendez-vous :', err);
        }
    });

    console.log('✅ Tâche cron de mise à jour des rendez-vous initialisée (toutes les heures).');
}

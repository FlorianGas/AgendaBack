import { Users } from './user.model';
import { Clients } from './client.model';
import { Professionals } from './professional.model.js';
import { Appointments } from './appointments.model.js';
import { Appointment_Types } from './appointment_types.model';
import { Availability } from './availability.model.js';
import { Notifications } from './notifications.model.js';
import { History } from './history.model.js';

const db = {
    Users,
    Clients,
    Professionals,
    Appointments,
    Appointment_Types,
    Availability,
    Notifications,
    History
};

export default db;

import {Router} from "express";
import {DefaultController} from "./controllers/default.controller";
import {AppointmentController} from "./controllers/appointment.controller";
import {AuthLoginController} from "./controllers/auth.controller";
import {isAdmin, isSelfOrAdmin, verifyToken} from "./middlewares/auth.middleware";
import {UserController} from "./controllers/user.controller";
import {isProfessional} from "./middlewares/isProfessional.middleware";
import {AppointmentTypeController} from "./controllers/appointmentType.controller";
import {AvailabilityController} from "./controllers/availability.controller";
import {HistoryController} from "./controllers/history.controller";
import {NotificationController} from "./controllers/notification.controller";
import { GoogleController } from "./controllers/google.controller";
import {ProfessionalStatsController} from "./controllers/stat.controller";



export  const routes = Router();

//Authentification

routes.post("/login/auth", AuthLoginController.login);
//Routes Appointments
routes.get("/appointments", AppointmentController.getAppointments);
routes.post("/appointment/create",verifyToken, AppointmentController.createAppointment );
routes.get("/appointments/me", verifyToken , AppointmentController.getMyAppointment);
routes.get("/appointments/pro/me", verifyToken, AppointmentController.getMyAppointmentPro);
routes.get("/appointments/:id",verifyToken,AppointmentController.getAppointmentById);
routes.get("/client/:clientId", verifyToken, AppointmentController.getAppointmentsByClient);
routes.put("/appointment/:id", verifyToken, AppointmentController.cancelAppointment);
routes.put("/appointments/:id", verifyToken, AppointmentController.updateAppointment );
routes.delete("/appointments/:id", verifyToken, AppointmentController.deleteAppointment );
routes.get('/appointment/range', verifyToken, AppointmentController.getAppointmentsInRange);

routes.get("/clients", verifyToken, isProfessional , UserController.getClients);
//Routes User
routes.get('/users/me',verifyToken , UserController.getUser);
routes.get('/user/:userId',verifyToken, UserController.getUserById);
routes.get('/professionals/user/:userId', UserController.getByUserId);
routes.post('/user/create', UserController.createUser);
routes.put("/user/:userId",verifyToken, UserController.updateUser);
routes.delete("/user/:userId", verifyToken, UserController.deleteUser);
// routes.ts
routes.get('/clients', UserController.getClients);
routes.get("/professionals", UserController.getProfessionals);
routes.get("/professional/:professionalId", UserController.getProfessionalById);
routes.get("/client/:clientId", UserController.getClientById);
routes.put("/professional/:professionalId", verifyToken, UserController.updateProfessional);
routes.put("/client/:clientId", verifyToken, UserController.updateClient);
// Routes Type protégées
routes.get("/types/me", verifyToken, isProfessional,(req, res, next) => {
    res.setHeader('Cache-Control', 'no-store'); // ⛔️ désactive le cache
    next();
}, AppointmentTypeController.getMyTypes);
routes.get("/types/pro/:professionalId", AppointmentTypeController.getTypesByProId);
routes.get("/types/:typeId", verifyToken, AppointmentTypeController.getTypeById);
routes.post("/types", verifyToken, isProfessional, AppointmentTypeController.createType);
routes.put("/types/:typeId", verifyToken, isProfessional, AppointmentTypeController.updateType);
routes.delete("/types/:typeId", verifyToken, isProfessional, AppointmentTypeController.deleteType);

//Route Type publique
routes.get("/professional/:professionalId", AppointmentTypeController.getTypesByProfessional);

// Route Availability

routes.get("/availabilities",verifyToken,isProfessional,AvailabilityController.getByProfessional);
routes.post("/availability",verifyToken,isProfessional, AvailabilityController.addAvailability);
routes.put("/availability/:slotId", verifyToken,isProfessional, AvailabilityController.updateSlot );
routes.delete("/availability/:slotId",verifyToken, AvailabilityController.deleteSlot);
routes.post("/availability/:slotId/book", verifyToken, AvailabilityController.bookSlot);
routes.post("/availabilities/:slotId/book", verifyToken, AvailabilityController.bookSlotClient);
routes.get('/availabilities/:id/slots', AvailabilityController.getAvailableSlots);
routes.get('/availability/slot/:id', verifyToken, AvailabilityController.getSlotById);
routes.post('/availability/add-slot', verifyToken, AvailabilityController.addSlot);


// Route History

routes.post("/history", verifyToken , HistoryController.addAction);
routes.get("/history/:appointmentId", HistoryController.getHistory);
routes.delete("/history/:appointmentId", HistoryController.deleteHistory);


// Route Notification

routes.post("/notification/create", NotificationController.createNotification);
routes.get("/notification/me",verifyToken, NotificationController.getMyNotifications);
routes.put("/notification/:id/read", NotificationController.markAsRead);
routes.delete("/notification/me", NotificationController.clearMyNotifications);

routes.get("/auth/google/callback" ,GoogleController.handleGoogleCallback);
routes.get("/auth/google", verifyToken , GoogleController.redirectToGoogle);

routes.get("/pro/:proId", ProfessionalStatsController.getProfessionalStats);
export default routes;
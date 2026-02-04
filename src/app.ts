import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import * as mongoose from "mongoose";
import dotenv from 'dotenv';
import routes from "./routes";
import swaggerUi from 'swagger-ui-express';
import swaggerDoc from '../swagger.json';
import { startAppointmentStatusUpdater } from './utils/scheduler';
import {google} from "googleapis";

const app = express();
dotenv.config();

// Configuration de l'API Google
export const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
);
// Middleware
app.use(cors({
    origin: ['http://localhost:4200', 'http://10.29.34.131:4200'],
    credentials: true,
}));

app.use(helmet());
app.use(morgan('dev'));
app.use(express.json());

// Routes
app.use(routes);

app.use('/api/swagger', swaggerUi.serve , swaggerUi.setup(swaggerDoc));
// Lancer le serveur
const PORT =  3000;
app.listen( PORT,'0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});

// Connexion MongoDB
const uri = process.env.MONGO_URI;
if (!uri) {
    console.error('❌ MONGO_URI manquant dans .env');
    process.exit(1);
}

mongoose.connect(uri)
    .then(() => {
        console.log('✅ Connexion MongoDB réussie');
        startAppointmentStatusUpdater(); // ✅ Lancement du cron APRÈS la connexion MongoDB
    })
    .catch((err) => {
        console.error('❌ Erreur MongoDB :', err.message);
        process.exit(1);
    });


// Gestion des erreurs globales
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Erreur serveur:', err.message);
    res.status(500).json({ error: 'Erreur serveur. Veuillez réessayer plus tard.' });
});

// Fermeture propre du serveur
process.on('SIGINT', async () => {
    console.log('Fermeture du serveur...');
    await mongoose.connection.close();
    process.exit(0);
});

process.on('SIGTERM', async () => {
    console.log('Fermeture du serveur...');
    await mongoose.connection.close();
    process.exit(0);
});

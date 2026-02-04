// src/services/googleCalendar.ts
import { google , calendar_v3} from "googleapis";

interface GoogleTokens {
    accessToken: string;
    refreshToken: string;
    expiryDate?: number;
}

interface AppointmentData {
    title: string;
    description?: string;
    startTime: string; // format ISO ex: "2025-08-12T10:00:00+02:00"
    endTime: string;   // format ISO
}

export async function addEventToGoogleCalendar(tokens: GoogleTokens, appointment: AppointmentData) {
    const oauth2Client = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET
    );

    oauth2Client.setCredentials({
        access_token: tokens.accessToken,
        refresh_token: tokens.refreshToken
    });

    const calendar = google.calendar({ version: "v3", auth: oauth2Client });

    const event: calendar_v3.Schema$Event = {
        summary: appointment.title,
        description: appointment.description,
        start: { dateTime: appointment.startTime, timeZone: "Europe/Brussels" },
        end: { dateTime: appointment.endTime, timeZone: "Europe/Brussels" }
    };

    await calendar.events.insert({
        calendarId: "primary",
        requestBody: event
    } as calendar_v3.Params$Resource$Events$Insert);
}

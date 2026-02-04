const { google } = require('googleapis');

export const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI // ex: http://localhost:3000/auth/google/callback
);

// Génère l'URL de connexion
function getAuthUrl() {
    const scopes = [
        'https://www.googleapis.com/auth/calendar',
        'https://www.googleapis.com/auth/userinfo.email'
    ];
    return oauth2Client.generateAuthUrl({
        access_type: 'offline', // pour avoir un refresh token
        prompt: 'consent',
        scope: scopes
    });
}

module.exports = { oauth2Client, getAuthUrl };

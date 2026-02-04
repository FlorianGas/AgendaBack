import * as yup from "yup";

const now = new Date();

export const appointmentSchemaClient = yup.object({
    type_id: yup
        .string()
        .required("Le type de rendez-vous est requis."),

    scheduled_time: yup
        .date()
        .required("La date est requise.")
        .min(now, "La date doit être dans le futur."),

    duration_minutes: yup
        .number()
        .required("La durée est requise.")
        .positive("La durée doit être positive.")
        .min(5, "La durée doit être d'au moins 5 minutes."), // 🔄 cohérence avec Mongoose

    status: yup
        .string()
        .oneOf(["pending", "confirmed", "canceled", "completed"])
        .default("pending")
        .optional()
});

export const appointmentSchemaPro = appointmentSchemaClient.concat(
    yup.object({
        client_id: yup
            .string()
            .required("Le client est requis."),
    })
);

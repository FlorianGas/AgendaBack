import * as yup from "yup";

// Schéma Yup pour la validation des notifications “métier”
export const notificationSchema = yup.object({
    userId:  yup.string().required("Le champ userId est requis"),
    message: yup
        .string()
        .required("Le message est requis")
        .max(500, "Le message ne doit pas dépasser 500 caractères"),

    type: yup
        .mixed<"created" | "updated" | "canceled">()
        .oneOf(["created", "updated", "canceled"], "Type de notification invalide")
        .required("Le type de notification est requis"),

    sent_at: yup
        .date()
        .optional(),

    status: yup
        .mixed<"sent" | "read" | "failed">()
        .oneOf(["sent", "read", "failed"], "Status de notification invalide")
        .optional(),
});

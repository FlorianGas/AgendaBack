import * as yup from "yup";
// Schéma de validation Yup
export const historyActionSchema = yup.object({
    appointment_id: yup
        .string()
        .required("L'ID du rendez-vous est requis")
        .matches(/^[0-9a-fA-F]{24}$/, "ID invalide"),

    action_type: yup
        .mixed<'created' | 'updated' | 'canceled'>()
        .oneOf(['created', 'updated', 'canceled'], "Type d'action invalide")
        .required("Le type d'action est requis"),

    action_date: yup
        .date()
        .optional()
        .typeError("La date de l'action doit être une date valide"),

    description: yup
        .string()
        .optional()
        .max(255, "La description ne doit pas dépasser 255 caractères"),
});

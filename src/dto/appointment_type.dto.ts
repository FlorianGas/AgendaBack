import * as Yup from "yup";

export const appointment_typeSchema     = Yup.object().shape({
    name: Yup.string().required("Le nom est requis"),
    description: Yup.string().nullable().notRequired(),
    default_duration: Yup.number().min(1).required("La durée est requise"),
    price: Yup.number().min(0).required("Le prix est requis"),
    color: Yup.string().matches(/^#([0-9A-F]{3}|[0-9A-F]{6})$/i, "La couleur doit être un code hexadécimal valide").optional(),
    allowMultipleBookings: Yup.boolean().default(false),
});
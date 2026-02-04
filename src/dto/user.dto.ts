import * as Yup from "yup";

// Validation des données
export const userSchema = Yup.object().shape({
    first_name: Yup.string().required("First name is required"),
    last_name: Yup.string().required("Last name is required"),
    email: Yup.string().email("Invalid email format").required("Email is required"),
    password: Yup.string().min(8, "Password must be at least 8 characters").required("Password is required"),
    phone_number: Yup.string().required("Phone number is required"),
    role: Yup.mixed().oneOf(["client", "professional"], "Role is invalid").required("Role is required"),
    address: Yup.object().shape({
        street: Yup.string(),
        postal_code: Yup.string(),
        city: Yup.string(),
        country: Yup.string(),
    }),
});


export const professionalSchema = Yup.object().shape({
    business_name: Yup.string().required("Business name is required"),
    specialization: Yup.string().required("Specialization is required"),
    business_address: Yup.string().optional(),
    tax_number: Yup.string().optional(),
});
export const clientSchema = Yup.object().shape({
   is_active: Yup.boolean().default(true),
    preferences: Yup.string().optional(),
});
// Mise à jour utilisateur
export const updateUserSchema = Yup.object().shape({
    first_name: Yup.string(),
    last_name: Yup.string(),
    email: Yup.string().email("Invalid email format"),
    password: Yup.string().min(8, "Password must be at least 8 characters"),
    phone_number: Yup.string(),
    address: Yup.object().shape({
        street: Yup.string(),
        postal_code: Yup.string(),
        city: Yup.string(),
        country: Yup.string(),
    }),
    // Ces champs ne sont pas autorisés ici : role, _id, created_at...
});
import * as Yup from "yup";

export const timeSlotSchema = Yup.object().shape({
    start_time: Yup.date().required("start_time is required"),
    end_time: Yup.date()
        .required("end_time is required")
        .test("is-after-start", "end_time must be after start_time", function (value) {
            return value && value > this.parent.start_time;
        }),
    is_available: Yup.boolean().default(true),
});

 export const availabilityCreateSchema = Yup.object().shape({
    availability: Yup.array()
        .of(timeSlotSchema)
        .min(1, "At least one availability timeslot is required"),
});
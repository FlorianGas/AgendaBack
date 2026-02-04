import {Document , Schema , model , Types} from 'mongoose';
export interface IProfessional extends Document {

    user_id : Types.ObjectId;
    business_name : string;
    specialization : string;
    tax_number?: string;
    business_address?: string;
    phone_number?: string;
    is_admin?: boolean;
    created_at?: Date;
    updated_at?: Date;
}

const professionalsSchema= new Schema<IProfessional>({
    user_id : {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    business_name : {type : String, required: true},
    specialization : {type : String, required: true},
    tax_number :String,
    business_address : String,
    phone_number : String,
    is_admin : {type : Boolean , default: false},
    created_at: {type: Date , default: Date.now},
    updated_at : {type: Date , default: Date.now},
});

export const Professionals = model<IProfessional>('Professionals', professionalsSchema);
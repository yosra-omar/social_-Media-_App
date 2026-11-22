import { model, models, Schema } from "mongoose";
import { GenderEnum, ProviderEnum, RoleEnum } from "../../common/enums";
import { IUser } from "../../common/interfaces";

const userSchema = new Schema<IUser>({
    firstName : {type : String , required: true } ,
    lastName : {type : String , required: true } ,
    email: {type : String , required: true  , unique: true } ,
    password: {type : String , required:function (this) {
       return this.provider == ProviderEnum.SYSTEM
    }},

    DOB: {type : Date , required: false } ,
    phone :  {type : String , required: true} ,

    gender:{type :String, enum:GenderEnum , default:GenderEnum.MALE},
     role:{type :String, enum: RoleEnum , default: RoleEnum.USER},
     provider:{type :String, enum: ProviderEnum , default: ProviderEnum.SYSTEM},

     profileImage: {type : String , required: false },
    coverImages: {type : [String] , required: false },
    changeCredentialTime:{type:Date } ,
    confirmEmail : {type:Date } ,
},{
   timestamps:true,
   toObject:{virtuals:true},
   toJSON:{virtuals:true},
   strict:true,
   strictQuery:true
})

userSchema.virtual('username').get(function(this:IUser){
    return `${this.firstName} ${this.lastName}`

}).set(function(this:IUser , value: string ){
        const [firstName , lastName] =value.split(" ")
        this.firstName = firstName  as string
        this.lastName = lastName  as string
        this.slug = value.replaceAll(/\s+/g , "-") 

})

export const UserModel = models.User || model<IUser>("User", userSchema)
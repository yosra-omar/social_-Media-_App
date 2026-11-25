import { HydratedDocument, model, models, Schema } from "mongoose";
import { GenderEnum, ProviderEnum, RoleEnum } from "../../common/enums";
import { IUser } from "../../common/interfaces";
import { BadRequestException } from "../../common/exception";
import { Encryption, generateHash } from "../../common/utils/security";

const userSchema = new Schema<IUser>({
    firstName : {type : String , required: true } ,
    lastName : {type : String , required: true } ,
    slug:{type:String ,required:true },
    email: {type : String , required: true  , unique: true } ,
    password: {type : String , required:function (this) {
       return this.provider == ProviderEnum.SYSTEM
    }},

    DOB: {type : Date , required: false } ,
    phone :  {type : String } ,

    gender:{type :String, enum:GenderEnum , default:GenderEnum.MALE},
     role:{type :String, enum: RoleEnum , default: RoleEnum.USER},
     provider:{type :String, enum: ProviderEnum , default: ProviderEnum.SYSTEM},

     profileImage: {type : String , required: false },
    coverImages: {type : [String] , required: false },
    changeCredentialTime:{type:Date } ,
    confirmEmail : {type:Date } ,
    deletedAt:{type : Date},
    restoredAt:{type : Date}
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

userSchema.pre("validate",function(){
    console.log("pre validation");
    if (this.password && this.provider == ProviderEnum.GOOGLE) {
        throw new  BadRequestException("Google account cannot hold password")
    }

})

userSchema.pre("validate" , function(){
    if (!this.slug || this.slug.includes(" ")) {
        throw new BadRequestException("Invalid slug format")
    }
})

userSchema.pre("save",async function(this: HydratedDocument<IUser> & { wasNew:boolean}){
    console.log("pre save");
    this.wasNew=this.isNew
    if(this.phone && this.isModified("phone")){
            this.phone = await Encryption(this.phone);
        }
        if(this.password && this.isModified("password")){
            this.password=await generateHash({plainText:this.password})
        }
})

userSchema.pre("save", function () {
    if (
        this.isModified("firstName") ||this.isModified("lastName")
    ) {
        this.username =
            `${this.firstName} ${this.lastName}`;
    }

});

userSchema.post("save",function (){
    console.log("post", this);
    
})

userSchema.pre(["findOne", "find"], function(){
    console.log(this);
     const query = this.getQuery()
     if (query.paranoid === false) {
        this.setQuery({...query})
     }else{
         this.setQuery({...query , deletedAt:{$exists : false}})
     }
})

userSchema.pre(["updateOne", "findOneAndUpdate"], function(){
    console.log(this);
    const update = this.getUpdate() as HydratedDocument<IUser>
    if(update.deletedAt){
        this.setUpdate({...update , $unset:{restoredAt : 1 }})
    }
    if(update.restoredAt){
        this.setUpdate({...update , $unset:{deletedAt:1 }})
        this.setUpdate({...this.getQuery , deletedAt:{$exists:true}})
    }
     const query = this.getQuery()
     if (query.paranoid === false) {
        this.setQuery({...query})
     }else{
         this.setQuery({ deletedAt:{$exists : false} ,...query })
     }
})
 

userSchema.pre(["deleteOne", "findOneAndDelete"], function(){
    console.log(this);
     const query = this.getQuery()
     if (query.force === false) {
        this.setQuery({...query})
     }else{
         this.setQuery({...query , deletedAt:{$exists : true}})
     }
})



userSchema.post("insertMany", function (docs , next ){
    console.log(this, docs);
   next()
})  

export const UserModel = models.User || model<IUser>("User", userSchema)
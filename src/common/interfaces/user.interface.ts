import { Types } from "mongoose";
import { GenderEnum, ProviderEnum, RoleEnum } from "../enums";


export interface IUser {
    username : string ,
    firstName : string ,
    lastName : string ,
    email: string ,
    password: string ,
    bio?: string ,
    slug:string ,
    DOB?: Date ,
    confirmedAt? : Date ,
    gender? : GenderEnum,
    role ?: RoleEnum ,
    provider?:ProviderEnum ,
    phone ?: string |undefined ,
    profileImage?: string  | undefined,
    coverImages?: string[] | undefined,
    createdAt?: Date;
    updatedAt?: Date;
    changeCredentialTime?:Date ,
    confirmEmail?: Date ,
    friends?:Types.ObjectId[] |  IUser[],
    deletedAt?: Date ,
    restoredAt?:Date
}
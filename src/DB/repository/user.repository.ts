import { IUser } from "../../common/interfaces";
import { UserModel } from "../model/user.model";
import { DataBaseRepository } from "./base.repository";


export class UserRepository extends DataBaseRepository<IUser> {
    constructor(){
        super(UserModel)
    }
    
}
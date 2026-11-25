import type { Request , Response , NextFunction } from 'express'
import { RoleEnum } from '../common/enums'
import { ForbiddenException } from '../common/exception'



export const authorizationation = ( accessRole: RoleEnum[])=>{
    return async (req:Request , res:Response , next:NextFunction)=>{
        if (!accessRole.includes(req.user.role)) {
            throw new ForbiddenException("not authorization Account")
        }
        return next()
    }
} 
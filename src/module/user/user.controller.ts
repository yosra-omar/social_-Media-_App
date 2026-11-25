import { Router } from "express";
import type { Request , Response , NextFunction } from 'express'
 import { successResponse } from "../../common/response";
  // import { ILoginResponse } from "../auth/auth.entity";
 import userService from "./user.service";
import { authentication, authorizationation } from "../../middleware";
import { endPoint } from "./user.authorization";
import { TokenTypeEnum } from "../../common/enums";
   
const userRouter = Router();
 
 
userRouter.get("/",
    authentication(),
    authorizationation(endPoint.Profile),
     async(req:Request , res:Response , next:NextFunction)=>{
   const data =  await userService.Profile(req.user)
    
   return successResponse({res,data})
}
)

 
userRouter.post("/logout",
    authentication(),
    authorizationation(endPoint.Profile),
     async(req:Request , res:Response , next:NextFunction)=>{
   const data =  await userService.logout(req.body ,req.user, req.decoded as {iat:number , jti:string , sub:string })
    
   return successResponse({res,data})
}
)


userRouter.post("/rotate-token",
    authentication(TokenTypeEnum.refresh),
     async(req:Request , res:Response , next:NextFunction)=>{
const credentials = await userService.rotateToken(
    req.user,
    req.decoded as {iat:number , jti:string , sub:string },
    `${req.protocol}://${req.get("host")}`
);
    successResponse({res ,data: credentials})
 })


export default userRouter
import { Router } from "express";
import type { Request , Response , NextFunction } from 'express'
 import { successResponse } from "../../common/response";
  // import { ILoginResponse } from "../auth/auth.entity";
 import userService from "./user.service";
import { authentication, authorizationation } from "../../middleware";
import { endPoint } from "./user.authorization";
import { StorageApproachEnum, TokenTypeEnum } from "../../common/enums";
import { cloudFileUpload, fileFieldValidation } from "../../common/utils/multer";
   
const userRouter = Router();
 
 
userRouter.get("/",
    authentication(),
    authorizationation(endPoint.Profile),
     async(req:Request , res:Response , next:NextFunction)=>{
   const data =  await userService.Profile(req.user)
    
   return successResponse({res,data})
}
)

 userRouter.patch("/profile-image",
    authentication(),

 async(req:Request , res:Response , next:NextFunction)=>{
      const credentials = await userService.profileImage( req.body ,req.user);
    successResponse({res ,data: credentials})
 })

 userRouter.patch("/profile-cover-image",
    authentication(),
    cloudFileUpload({
         validation: fileFieldValidation.image,
         storageApproach:StorageApproachEnum.DISK
    }).array("attachments" , 2),
 async(req:Request , res:Response , next:NextFunction)=>{
 
      const credentials = await userService.profileCoverImage( req.files as Express.Multer.File[] ,req.user);
    successResponse({res ,data: credentials})
 })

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

userRouter.post("/logout",
    authentication(),
    authorizationation(endPoint.Profile),
     async(req:Request , res:Response , next:NextFunction)=>{
   const status =  await userService.logout(req.body ,req.user, req.decoded as {iat:number , jti:string , sub:string })
    
   return successResponse({res, status:status})
}
)

userRouter.delete("/",
    authentication(),
      async(req:Request , res:Response , next:NextFunction)=>{
   const  data =  await userService.deleteProfile(req.user)
    
   return successResponse({res,  data})
}
)



export default userRouter
import { Router } from "express";
import type { Request , Response , NextFunction } from 'express'
import UserService from "./user.service";
import { successResponse } from "../../common/response";
  // import { ILoginResponse } from "../auth/auth.entity";
import { BadRequestException } from "../../common/exception";
   
const userRouter = Router();
 
 

userRouter.post("/rotate-token",
     async(req:Request , res:Response , next:NextFunction)=>{

const authorization  = req.headers.authorization ;
if (!authorization ) {
    throw new  BadRequestException("authorization  header is required");
}
const [scheme, token] = authorization.split(" ");

if (scheme !== "Bearer" || !token) {
    throw new BadRequestException("Invalid authorization format");
}

const credentials = await UserService.rotateToken(
    token  as string,
    `${req.protocol}://${req.get("host")}`
);
    successResponse({res ,data: credentials})
 })


export default userRouter
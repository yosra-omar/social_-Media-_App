import { Router } from "express";
import type { Request , Response , NextFunction } from 'express'
import authService from "./auth.service";
import { successResponse } from "../../common/response";
import { ILoginResponse } from "./auth.entity";
import * as Validators from "./auth.validation";
import { validation } from "../../middleware";
   
const authRouter = Router();

authRouter.patch("/confirm-email",
     validation(Validators.confirmEmailSchema),
    async(req:Request , res:Response , next:NextFunction)=>{

    await authService.confirmEmail(req.body)

    successResponse({res})
 })

 
authRouter.patch("/resend-confirm-email",
     validation(Validators.resendConfirmEmailSchema),
    async(req:Request , res:Response , next:NextFunction)=>{

    await authService.resendOTP(req.body)

    successResponse({res})
 })

authRouter.post("/login",
     validation(Validators.LoginSchema),
    async(req:Request , res:Response , next:NextFunction)=>{

    const  result = await authService.login(req.body,`${req.protocol}://${req.host}`)

    successResponse<ILoginResponse>({res ,data:result})
 })


 authRouter.post("/signup",
    validation(Validators.SignupSchema),
    async(req:Request , res:Response , next:NextFunction)=>{
     const data = await authService.signup(req.body)
   
    successResponse< any>({res,status: 201 , data})
 })
export default authRouter
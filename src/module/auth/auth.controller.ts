import { Router } from "express";
import type { Request , Response , NextFunction } from 'express'
import authService from "./auth.service";
import { successResponse } from "../../common/response";
import { ILoginResponse } from "./auth.entity";
import * as Validators from "./auth.validation";
import { validation } from "../../middleware";
   
const authRouter = Router();

authRouter.post("/login",
     validation(Validators.LoginSchema),
    async(req:Request , res:Response , next:NextFunction):Promise<Response>=>{

    const  result = await authService.login(req.body,`${req.protocol}://${req.host}`)

    return successResponse<ILoginResponse>({res ,data:result})
 })

authRouter.patch("/confirm-email",
     validation(Validators.confirmEmailSchema),
    async(req:Request , res:Response , next:NextFunction)=>{

    await authService.confirmEmail(req.body)

    successResponse({res})
 })
 
authRouter.patch("/resend-confirm-email",
     validation(Validators.verifyEmailSchema),
    async(req:Request , res:Response , next:NextFunction)=>{

    await authService.resendOTP(req.body)

    successResponse({res})
 })


 authRouter.post("/signup",
    validation(Validators.SignupSchema),
    async(req:Request , res:Response , next:NextFunction)=>{
     const data = await authService.signup(req.body)
   
   return successResponse< any>({res,status: 201 , data})
 })

authRouter.post("/signup/gmail",
    validation(Validators.googleSignupSchema),
    async(req:Request , res:Response , next:NextFunction)=>{
     const { status ,Credentials} = await authService.signupWithGmail(req.body.idToken, `${req.protocol}://${req.host}`)
   
   return successResponse< any>({res,status ,data : Credentials})
 })


 authRouter.post("/login/gmail",
    validation(Validators.googleLoginSchema),
    async(req:Request , res:Response , next:NextFunction)=>{
     const { status ,Credentials} = await authService.loginWithGmail(req.body.idToken, `${req.protocol}://${req.host}`)
   
   return successResponse< any>({res,status ,data : Credentials})
 })


 authRouter.post("/request-forgot-password-code",
     validation(Validators.verifyEmailSchema),
    async(req:Request , res:Response , next:NextFunction)=>{

    await authService.requestForgetPasswordOtp(req.body)

    successResponse({res})
 })

 authRouter.patch("/verify-forgot-password-code",
     validation(Validators.confirmEmailSchema),
    async(req:Request , res:Response , next:NextFunction)=>{

    await authService.verifyForgotPasswordCode(req.body)

    successResponse({res})
 })

authRouter.patch("/reset-forgot-password-code",
     validation(Validators.resetForgotPasswordCode),
    async(req:Request , res:Response , next:NextFunction)=>{

    await authService.resetForgotPasswordCode(req.body)

    successResponse({res , status:200})
 })

export default authRouter
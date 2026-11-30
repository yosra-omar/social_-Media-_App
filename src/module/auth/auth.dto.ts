import z from "zod"
import { confirmEmailSchema, LoginSchema, verifyEmailSchema, SignupSchema, resetForgotPasswordCode } from "./auth.validation"
 

export type LoginDto = z.infer<typeof LoginSchema.body>
export type SignupDto = z.infer<typeof  SignupSchema.body>
export type ConfirmEmailDto = z.infer<typeof  confirmEmailSchema.body>
export type resendConfirmEmailDto = z.infer<typeof   verifyEmailSchema.body>
export type resetForgotPasswordDto = z.infer<typeof   resetForgotPasswordCode.body>

 


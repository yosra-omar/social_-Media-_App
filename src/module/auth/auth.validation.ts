 import z from "zod"
import { generalValidationFields } from "../../common/validation"
 

 export const LoginSchema = {
    body : z.strictObject({
         email: generalValidationFields.email,
        password: generalValidationFields.password
     })
}

export const SignupSchema ={
    body:LoginSchema.body.safeExtend({
        username: generalValidationFields.username,
        cPassword:generalValidationFields.cPassword,
        phone:generalValidationFields.phone.optional(),
        age:generalValidationFields.age.optional()
    }).refine((data)=>{
        return data.password === data.cPassword
    },{error :"password mismatch confirmPassword"}),
    
    query:z.strictObject({
        flag:z.coerce.boolean().optional()
    })


    // .superRefine(( data,ctx)=>{
    //     if(data.password !== data.cPassword){
    //         ctx.addIssue({
    //             path:["cPassword"],
    //             message:"password mismatch confirmPassword",
    //             code:"custom"
    //         })
    //     }
    // })
    
  
}

export const verifyEmailSchema = {
    body:z.strictObject({
    email:generalValidationFields.email
})
}
  
  export const confirmEmailSchema = {
    body : verifyEmailSchema.body.safeExtend({
          otp: generalValidationFields.otp
     })
}

 export const resetForgotPasswordCode = {
    body : confirmEmailSchema.body.safeExtend({
          otp: generalValidationFields.otp,
           password: generalValidationFields.password,
          cPassword:generalValidationFields.cPassword
     }).refine((data) => data.password === data.cPassword, {
    message: "Passwords do not match",
    path: ["cPassword"],
    }),
}


   export const googleSignupSchema = {
    body : z.strictObject({
         idToken: generalValidationFields.idToken,
      })
}


   export const googleLoginSchema = {
    body : z.strictObject({
         idToken: generalValidationFields.idToken,
      })
}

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

   export const resendConfirmEmailSchema = {
    body : z.strictObject({
         email: generalValidationFields.email,
      })
}
  export const confirmEmailSchema = {
    body : resendConfirmEmailSchema.body.safeExtend({
          otp: generalValidationFields.otp
     })
}



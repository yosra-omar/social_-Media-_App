import z from "zod"


export const generalValidationFields=  {
     username:z.string().min(2).max(30),
    email:z.email(),
    password:z.string().regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/),
    cPassword:z.string(),
    phone:z.string().regex(/^01[0125][0-9]{8}$/),
    age:z.number(),
    otp:z.string().regex(/^[0-9]{6}$/, "OTP must be 6 digits"),
    idToken: z.string() ,
}
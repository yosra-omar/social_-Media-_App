import express from "express"
import type { Request , Response , NextFunction } from 'express'
import { authRouter, userRouter } from "./module"
import { globalErrorHandler } from "./middleware/error.middleware"
import { PORT } from "./config/config.service"
import connectionDB from "./DB/connection.db"
import { redisService } from "./common/service"
import cors from "cors"
import { UserRepository } from "./DB/repository"
import { Types } from "mongoose"
  
const bootstrap = async():Promise<void>=>{
    const app:express.Express = express()

    app.use(cors(), express.json())
    app.use("/auth" , authRouter)
    app.use("/user",userRouter)

    app.get("/",(req:Request , res:Response , next:NextFunction)=>{  
        res.status(200).json({Message  : "hello from my Social Media App 😊😊"})
    })
     
     app.use('/*dummy' ,  (req:Request , res:Response , next:NextFunction)=>{  
        res.status(400).json({Message  : "Not Found "})
    })
    await redisService.connectRedis()
    await connectionDB()
    
    try {
        const userRepository = new UserRepository()
        const user = await userRepository.deleteOne({filter:{
            _id:Types.ObjectId.createFromHexString("6b06c72255edeef32bcc5149"),
          //  gender:GenderEnum.MALE,
            paranoid:  false,
        }
        // update:{
        //    gender:GenderEnum.FEMALE,
        //    deletedAt : new Date()
        // }
    })
        console.log(user);
        
    } catch (error) {
        console.log(error);
        
    }

     app.use(globalErrorHandler)
    app.listen(PORT, ()=>{
        console.log(`Server is running on port 3000 🎉`);
        
    })
}

export default bootstrap
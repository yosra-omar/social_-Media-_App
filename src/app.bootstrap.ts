import express from "express"
import type { Request , Response , NextFunction } from 'express'
import { authRouter } from "./module"
import { globalErrorHandler } from "./middleware/error.middleware"
import { PORT } from "./config/config.service"
import connectionDB from "./DB/connection.db"
import { redisService } from "./common/service"
import userRouter from "./module/user/user.controller"


const bootstrap = async():Promise<void>=>{
    const app:express.Express = express()

    app.use(express.json())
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
     app.use(globalErrorHandler)
    app.listen(PORT, ()=>{
        console.log(`Server is running on port 3000 🎉`);
        
    })
}

export default bootstrap
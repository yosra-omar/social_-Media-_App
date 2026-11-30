import express from "express"
import type { Request , Response , NextFunction } from 'express'
import { authRouter, userRouter } from "./module"
import { globalErrorHandler } from "./middleware/error.middleware"
import { PORT } from "./config/config.service"
import connectionDB from "./DB/connection.db"
import { redisService, s3Service } from "./common/service"
import cors from "cors"
import { UserRepository } from "./DB/repository"
import { Types } from "mongoose"
 import { pipeline } from 'node:stream/promises';
import { successResponse } from "./common/response"
 
  
const bootstrap = async():Promise<void>=>{
    const app:express.Express = express()

    app.use(cors(), express.json())
    app.use("/auth" , authRouter)
    app.use("/user",userRouter)

    app.get("/",(req:Request , res:Response , next:NextFunction)=>{  
        res.status(200).json({Message  : "hello from my Social Media App 😊😊"})
    })
    app.get("/uploads/*path", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const {download ,fileName} = req.query; 
    const { path } = req.params as unknown as { path: string[] };
    const Key = path.join("/");   // هنا path هو الـ array، و join("/") بتجمعه بـ /

    //الـ Backend هو الوسيط  بيرجع الملف
    const { Body, ContentType } = await s3Service.getAsset({ Key });

    res.setHeader(
      "Content-Type",
       ContentType || "application/octet-stream"
    );
      res.set("Cross-Origin-Resource-Policy", "cross-origin");
      if ( download === "true") {
      res.setHeader("Content-Disposition", `attachment; filename="${fileName ||Key.split("/").pop()}"`); // only apply it for  download
      }
    await pipeline(Body as NodeJS.ReadableStream, res);
  } catch (err) {
    next(err);
  }
});

   app.get("/pre-signed/*path", async (req: Request, res: Response, next: NextFunction) => {
  //الـ Backend بيدي تصريح مؤقت، والـ Client بيتعامل مع S3 مباشرةً.
    const {download ,fileName} = req.query as {download:string , fileName:string}; 
    const { path } = req.params as unknown as { path: string[] };
    const Key = path.join("/");    
    const url = await s3Service.createPreSignedFetchLink({ Key,download ,fileName });

   return successResponse({res , data:{url}})
 
});
     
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
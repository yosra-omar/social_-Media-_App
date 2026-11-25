import type { Request , Response , NextFunction } from 'express'
import { BadRequestException, UnauthorizedException } from '../common/exception';
import { TokenService } from '../common/service';
import { TokenTypeEnum } from '../common/enums';


export const authentication = (tokenType:TokenTypeEnum=TokenTypeEnum.access)=>{
    return async (req:Request , res:Response , next:NextFunction)=>{ 
     const {authorization} = req.headers as any;
     const tokenService = new TokenService()
  
if (!authorization) {
      throw new BadRequestException("Authorization token is required");
}

const [ key,  credentials] = authorization.split(" ");

if ( !key || ! credentials) {
    throw new  UnauthorizedException("Invalid authorization format" );
}

 switch (key) {
    case  "Bearer":
  const {user,decoded} =  await tokenService.decodeToken( credentials ,tokenType);
        req.user = user ;
        req.decoded = decoded
        break;
    default:
  } 
    //  if(! decoded?.id){
    //      throw new AppError("InVlead payload token ", 409)
    //  }
  
    //  const user =await userRepo.findOne({
    //     filter :{_id : decoded.id , 
    //     // isConfirmed : {$exists : true}
    //   }
    //  })
 
    //  if(!user){
    //         throw new  BadRequestException("user not exist or not confirmed yet ");
    //  }
    next()
    } 
}
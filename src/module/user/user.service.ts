import { HydratedDocument } from "mongoose";
import { redisService, RedisService, TokenService } from "../../common/service";
 import { IUser } from "../../common/interfaces";
import { LogoutEnum } from "../../common/enums";
import { ACCESS_TOKEN_EXPIRES_IN, REFRESH_TOKEN_EXPIRES_IN } from "../../config/config.service";
import { ConflictException } from "../../common/exception";
 
 
export class  UserService {
    private readonly  tokenService :  TokenService
    private readonly redis :RedisService
     constructor(){
         this.tokenService = new  TokenService()
        this.redis =redisService
     }

     public async Profile (user:HydratedDocument<IUser>):Promise<any>{
      return user;
   }

  async logout(flag: LogoutEnum,user :HydratedDocument<IUser>,{iat , jti ,  sub }:{iat:number , jti:string , sub:string } ):Promise<number>{
      let status=200;
      switch (flag) {
         case  LogoutEnum.ALL:
          user.changeCredentialTime = new Date();
         await user.save();
         await this.redis.deleteKeys(await this.redis.keys(this.redis.baseRevokeTokenKey(sub)))
            break;

         default:
         await this.tokenService.createRevokeToken({userId:sub , jti, ttl:iat+REFRESH_TOKEN_EXPIRES_IN})
         status=201
            break;
      }
     
      return  status;
   }

    public async  rotateToken(user:HydratedDocument<IUser>,{ sub ,jti ,iat  }:{iat:number , jti:string , sub:string },issuer:string) {
           const expiredAt = (iat + ACCESS_TOKEN_EXPIRES_IN) * 1000;

    if (expiredAt > Date.now() + 30000) {
        throw new ConflictException("Current access token still valid");
    }
      await this.tokenService.createRevokeToken({
         userId:sub,
         jti,
         ttl:iat+REFRESH_TOKEN_EXPIRES_IN
      })
       await this.tokenService.createLoginCredentials(user , issuer)

        return {user  , issuer};
   } 

}    

export default new UserService()
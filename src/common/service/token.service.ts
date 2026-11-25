import { HydratedDocument } from "mongoose"
import { ACCESS_TOKEN_EXPIRES_IN, REFRESH_TOKEN_EXPIRES_IN, SYSTEM_ACCESS_TOKEN_SECURITY_KEY, SYSTEM_REFRESH_TOKEN_SECURITY_KEY, User_ACCESS_TOKEN_SECURITY_KEY, User_REFRESH_TOKEN_SECURITY_KEY } from "../../config/config.service"
import jwt, { JwtPayload, SignOptions } from 'jsonwebtoken'
import { IUser } from "../interfaces"
import { UserRepository } from "../../DB/repository"
import { BadRequestException, UnauthorizedException } from "../exception"
import { RoleEnum, TokenTypeEnum } from "../enums"
import { redisService, RedisService } from "./redis.service"
import { randomUUID } from "crypto"
  


export class TokenService {
       private readonly userRepository : UserRepository
       private readonly  redis:  RedisService
  constructor(){
     this.userRepository= new UserRepository()
     this.redis=  redisService     
  }
      async  generateToken({
        payload ,
        secret = User_ACCESS_TOKEN_SECURITY_KEY , 
        options
    } :{
        payload:object,
        secret?: string,
        options?: SignOptions ,
    } ):Promise<string>{


        return jwt.sign(payload , secret  , options )
    }
    async verifyToken({
        token  ,
        secret =User_ACCESS_TOKEN_SECURITY_KEY , 
    } :{
        token: string,
        secret?: string,
    }): Promise<JwtPayload>{

        return  jwt.verify(token , secret ) as JwtPayload

    }

    async getTokenSignature ({tokenType = TokenTypeEnum.access,level }:{tokenType:TokenTypeEnum, level:RoleEnum}):Promise<string>{
     const {accessSignature,refreshSignature} =await this.detectSignatureLevel(level)
        let signature = undefined;
        switch ( tokenType) {
            case  TokenTypeEnum.refresh:
             signature= refreshSignature;
                break;
        
            default:
           signature= accessSignature
                break;
        }
      return signature;
    }

    async detectSignatureLevel (level : RoleEnum ) : Promise<{accessSignature: string , refreshSignature: string }>{

    let signatureLevel : {accessSignature: string , refreshSignature: string };
    switch (level) {
        case RoleEnum.ADMIN:
        signatureLevel = {accessSignature : SYSTEM_ACCESS_TOKEN_SECURITY_KEY , refreshSignature  : SYSTEM_REFRESH_TOKEN_SECURITY_KEY};
        break;
        default:
            signatureLevel = {accessSignature : User_ACCESS_TOKEN_SECURITY_KEY, refreshSignature  : User_REFRESH_TOKEN_SECURITY_KEY};
        break;
    }
    return signatureLevel;
};

    async decodeToken (token:string ,tokenType = TokenTypeEnum.access):Promise<{user: HydratedDocument<IUser> , decoded : JwtPayload}>{
       const decoded = jwt.decode(token) as JwtPayload;
       console.log({decoded});
        if(!decoded?.aud?.length){
        throw new  BadRequestException("missing token audience");
        }

         const [tokenApproach , level] = decoded.aud
        console.log({tokenApproach, level})
        if(!tokenApproach || !level){
            throw new BadRequestException("missing token audience")
        }
    if ( tokenType != tokenApproach as unknown as TokenTypeEnum ) {
        throw new BadRequestException( `Invalid Token Type ${tokenType}` );
    }

    if(decoded.jti && await this.redis.get(
        this.redis.revokeTokenKey({userId:decoded.sub as string, jti:decoded.jti})
    )){
          throw new UnauthorizedException("Invalid Login Session ❌");
    }

        const secret = await this.getTokenSignature({tokenType:tokenApproach as unknown as TokenTypeEnum, level:level as unknown as RoleEnum})
       const verifiedData = await this.verifyToken({token, secret})
         console.log({verifiedData});
         const user = await this.userRepository.findOne({
            filter: { _id: verifiedData.sub  as string },
         })

          if (!user) {
        throw new UnauthorizedException("Not Register Account");
    }
         if(user.changeCredentialTime &&
          user.changeCredentialTime?.getTime()>= (decoded.iat as number|| 0)*1000 ){
               throw new UnauthorizedException("Invalid Login Session ");
             }
       return {user , decoded};
    }


    async  createLoginCredentials (user:HydratedDocument<IUser>,issuer:string){
        const jwtid= randomUUID()
        const {accessSignature,refreshSignature} =await this.detectSignatureLevel(user.role as RoleEnum)
        const access_token = await this.generateToken({
            payload: {sub :user._id},
            secret: accessSignature,
            options:
            {
             issuer,
           audience: [TokenTypeEnum.access, user.role] as unknown  as string[],
             expiresIn:ACCESS_TOKEN_EXPIRES_IN,
             jwtid
        }
    });
            
      const refresh_token = await this.generateToken({
            payload: {sub :user._id},
            secret:  refreshSignature,
           options: {
                issuer,
                audience:[TokenTypeEnum.refresh , user.role] as unknown as string[],
                expiresIn:REFRESH_TOKEN_EXPIRES_IN,
                jwtid
            }
         })

          return {access_token , refresh_token}
    }

        async createRevokeToken({userId ,jti , ttl  }: { userId:string ,jti:string , ttl:number  }){
         await this.redis.set({
          key:  this.redis.revokeTokenKey({userId,jti}),
          value:jti,
          ttl
         })
     }
       
}
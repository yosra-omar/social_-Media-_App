import { redisService, RedisService, TokenService } from "../../common/service";
import { UserRepository } from "../../DB/repository";

 
export class  UserService {
   private readonly userRepository : UserRepository
   private readonly  tokenService :  TokenService
   private readonly redis :RedisService
     constructor(){
        this.userRepository = new  UserRepository()
        this.tokenService = new  TokenService()
        this.redis =redisService
     }

    public async  rotateToken(token:string, issuer:string) {
        
      const user =await this.tokenService.decodeToken(token)
        
      //   if(!await  compareHash({plainText:password.toString() , cipherText: user.password })){
      //       throw new NotFoundException("password Not match confirm password ")
      //   }

      //  await this.tokenService.createLoginCredentials(user , issuer)

        return {user  , issuer};
   }

}    

export default new UserService()
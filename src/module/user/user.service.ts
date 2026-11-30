import { HydratedDocument } from "mongoose";
import { redisService, RedisService, s3Service, S3Service, TokenService } from "../../common/service";
 import { IUser } from "../../common/interfaces";
import { LogoutEnum, StorageApproachEnum, UploadApproachEnum } from "../../common/enums";
import { ACCESS_TOKEN_EXPIRES_IN, REFRESH_TOKEN_EXPIRES_IN } from "../../config/config.service";
import { ConflictException, NotFoundException } from "../../common/exception";
import { UserRepository } from "../../DB/repository";
 
 
export class  UserService {
    private readonly  tokenService :  TokenService
    private readonly redis :RedisService
    private readonly userRepository  :  UserRepository
    private readonly  s3 : S3Service
     constructor(){
         this.tokenService = new  TokenService()
        this.userRepository = new UserRepository() 
       this.redis =redisService
        this.s3 = s3Service
     }

     public async Profile (user:HydratedDocument<IUser>){
      return user;
   } 
   
   public async profileImage ({ContentType ,Originalname}:{ContentType:string ,Originalname:string},user:HydratedDocument<IUser>):Promise<{user:IUser , url:string}>{
     const oldPic = user.profileImage
      const {Key , url}  = await this.s3.createPreSignedUploadLink({
         ContentType , 
         path:`users/${user._id.toString()}/profile`,
         Originalname
      })
      user.profileImage = Key as string

    // user.profileImage = await this.s3Service.uploadAsset({
    //     file,
    //     path: `Users/${user._id.toString()}/profile`,
    //     storageApproach:StorageApproachEnum.DISK
    // });
      await user.save()
      if (oldPic) {
         await this.s3.deleteAsset({Key : oldPic})
      }
      return  { user , url} ;
   }

   public async profileCoverImage (files :Express.Multer.File[],user:HydratedDocument<IUser>){
   const oldUrls = user.profileCoverImages
      const urls  = await this.s3.uploadAssets({
         files, 
         path:`users/${user._id.toString()}/profile/Cover`,
         storageApproach:StorageApproachEnum.DISK,
         uploadApproach:UploadApproachEnum.LARGE
      })
  

      user.profileCoverImages =  urls as string[]
 
      await user.save()
         if (oldUrls?.length) {
            await this.s3.deleteAssets({
               Keys:oldUrls.map(ele => {return {Key : ele}})
            })
         }
      return  { urls} ;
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
             break;
      }
     
      return  status;
   }

  async deleteProfile(user :HydratedDocument<IUser>){
   console.log("deleting user id:", user._id);

    const account = await this.userRepository.deleteOne({filter: {_id : user._id , force: true} })
    if(!account.deletedCount){
      throw new NotFoundException("inValid account")
    }
    await this.s3.deleteFolderByPrefix({prefix:`users/${user._id.toString()}`})

    return  account;
   }
 
}

export default new UserService()
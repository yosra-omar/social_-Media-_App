 import { IUser } from "../../common/interfaces";
import { ConfirmEmailDto, LoginDto, resendConfirmEmailDto, SignupDto } from "./auth.dto";
import { UserRepository } from "../../DB/repository";
import { BadRequestException, ConflictException, NotFoundException } from "../../common/exception";
import { compareHash, Encryption, generateHash } from "../../common/utils/security";
 import { generateOtpNumber } from "../../common/utils/otp";
import { emailEmitter, emailTemplate, sendEmail } from "../../common/utils/email";
import { RedisService, redisService, TokenService } from "../../common/service";
import { EmailEnum, ProviderEnum } from "../../common/enums";
// import { ISignupResponse } from "./auth.entity";
  

export class AuthService {
   private readonly userRepository : UserRepository
   private readonly redis :RedisService
   private readonly tokenService :TokenService
     constructor(){
        this.userRepository = new  UserRepository()
        this.tokenService = new TokenService()
        this.redis =redisService
     }

     private async sendEmailOtp ({email , subject ,title}:{email:string ,subject:EmailEnum , title:string}){
          const isBlockedTTL = await  this.redis.ttl(  this.redis.otpBlockKey({email , subject}))
        if(isBlockedTTL>0){
            throw new BadRequestException(`Sorry we cannot request new OTP While are blocked please try again after ${isBlockedTTL}` )
        }

        const RemainingOtpTTL = await  this.redis.ttl( this.redis.otpKey({email , subject}))
        if(RemainingOtpTTL>0){
            throw new BadRequestException(`Sorry we cannot request new OTP While current OTP still active please try again after ${RemainingOtpTTL}` )
        }

        const maxTrial = await  this.redis.get( this.redis.otpMaxRequestKey({email , subject}))
        if(maxTrial>=2){
            await  this.redis.set({
                key:  this.redis.otpBlockKey({email , subject}),
                value:1,
                ttl:6*60
            })
            throw new BadRequestException(`you have max trial ` )

        }

           const code =await generateOtpNumber();
        await  this.redis.set({
            key:    this.redis.otpKey({email}) ,
             value: await generateHash({plainText:`${code}`}),
             ttl:120
            });
            emailEmitter.emit("sendEmail",async()=>{
            await sendEmail({
                to:email,
                subject,
                html:emailTemplate({code , title})
        })
        await  this.redis.increment( this.redis.otpMaxRequestKey({email}))
            })
       
     }

    public async confirmEmail ( {email ,otp}: ConfirmEmailDto){
         const account = await this.userRepository.findOne({
            filter:{
                email,
                confirmEmail:{$exists:  false},
                provider: ProviderEnum.SYSTEM
            }
        })
        if(!account){
            throw new NotFoundException("fail to found match account")
        }

        const HashCode= await this.redis.get(this.redis.otpKey({email, subject:EmailEnum.confirmEmail }))

        if(! HashCode){
            throw new NotFoundException("otp expired")
        }

        if(!await compareHash({plainText:otp , cipherText:HashCode})){
           throw new ConflictException( "inValid OTP")
        }
        account.confirmEmail=new Date()
        await account.save();
        await this.redis.deleteKeys(await this.redis.keys( this.redis.otpKey({email ,subject:EmailEnum.confirmEmail})))
        return;
    }
    
    public resendOTP = async ({email}: resendConfirmEmailDto)=>{
 
         const account = await this.userRepository.findOne({
            filter:{
                email,
                confirmEmail:{$exists: false},
                provider: ProviderEnum.SYSTEM
            }
        })
        if(!account){
            throw new NotFoundException("fail to found match account")
        }

      await this.sendEmailOtp({email , subject:EmailEnum.confirmEmail ,title:"Verify Email"})

        return;
    }


    public async login(inputs:LoginDto, issuer:string):Promise<{ access_token: string; refresh_token: string }>{
         const {email,password} = inputs;
       
       const user = await this.userRepository.findOne({
            filter:{email, confirmEmail:{$exists :  false} , provider:ProviderEnum.SYSTEM  },
            options:{lean:false}
        })
        if(!user){
            throw new NotFoundException("user not exist")
        }
        if(!await  compareHash({plainText:password.toString() , cipherText: user.password })){
            throw new NotFoundException("password Not match confirm password ")
        }
        return await this.tokenService.createLoginCredentials(user,issuer)
    }


      public async signup( data: SignupDto): Promise<IUser> {
            let { username, email, password, phone } = data

        const checkUserExist = await this.userRepository.findOne({
            filter:{email},
            projection:"email",
            options:{lean: false}
        })
         console.log({checkUserExist});
         
        if(checkUserExist){
             throw new ConflictException("user already exist")
        }
        const  user= await this.userRepository.createOne({
           data:{
            username,
            email ,
            password :await generateHash({plainText:password}),
            phone:phone ? await Encryption(phone) :undefined
        }
        })
        if(!user){
            throw new BadRequestException("fail to create user ")
        }
       await this.sendEmailOtp({email , subject:EmailEnum.confirmEmail ,title:"Verify Email"})
           return   user.toJSON();
    } 
}

export default new AuthService()
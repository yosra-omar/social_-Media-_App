 import { IUser } from "../../common/interfaces";
import { ConfirmEmailDto, LoginDto, resendConfirmEmailDto, resetForgotPasswordDto, SignupDto } from "./auth.dto";
import { UserRepository } from "../../DB/repository";
import { BadRequestException, ConflictException, NotFoundException } from "../../common/exception";
import { compareHash, generateHash } from "../../common/utils/security";
 import { generateOtpNumber } from "../../common/utils/otp";
import { emailEmitter, emailTemplate, sendEmail } from "../../common/utils/email";
import { RedisService, redisService, TokenService } from "../../common/service";
import { EmailEnum, ProviderEnum } from "../../common/enums";
import { ILoginResponse } from "./auth.entity";
import {OAuth2Client, TokenPayload} from'google-auth-library';
import { CLIENT_IDS } from "../../config/config.service";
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

     private async sendEmailOtp ({email , subject ,title}:{email:string ,subject:EmailEnum , title:string}):Promise<void>{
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


    public async login(inputs:LoginDto, issuer:string):Promise<ILoginResponse>{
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
            password ,
            phone:phone as string,
        }
        })
        if(!user){
            throw new BadRequestException("fail to create user ")
        }
       await this.sendEmailOtp({email , subject:EmailEnum.confirmEmail ,title:"Verify Email"})
           return   user.toJSON();
    } 
 
    public async verifyGoogleAccount(idToken:string):Promise<TokenPayload>{
        const client = new OAuth2Client();
         const ticket = await client.verifyIdToken({
            idToken,
            audience: CLIENT_IDS,  // Specify the WEB_CLIENT_ID of the app that accesses the backend
            // Or, if multiple clients access the backend:
            //[WEB_CLIENT_ID_1, WEB_CLIENT_ID_2, WEB_CLIENT_ID_3]
        });
        const payload = ticket.getPayload();
        if ( !payload?.email_verified) {
            throw new BadRequestException("Fail to verify by google")
        }
        return payload;
     }

      public async loginWithGmail(idToken:string , issuer:string){
         const payload = await this.verifyGoogleAccount(idToken)
         const  user = await this.userRepository.findOne({
            filter:{email :payload.email as string, provider:ProviderEnum.GOOGLE}
        })
        if(!user){
             throw new  NotFoundException("user not register account")
         }
       
        const token = await this.tokenService.createLoginCredentials( user,issuer)
 
        return { status:200 , Credentials :token }
     }
     
    public async signupWithGmail(idToken:string , issuer:string){
        console.log({idToken});
        const payload = await this.verifyGoogleAccount(idToken)
         const checkExist = await this.userRepository.findOne({
            filter:{email :payload.email as string}
        })
 
        if(checkExist){
            // incas user exist in Database provider system ==> throw Error
            if (checkExist.provider == ProviderEnum.SYSTEM) {
                 throw new ConflictException("Account Already Exist With Different Provider")
            }
             return await this.loginWithGmail(idToken,issuer); //login with Gmail
        }
        
        // Incas user not exist in DB ==> create as provider google
        // create user + login = create token
        const newUser = await this.userRepository.createOne({
            data:{
                firstName:payload.given_name || " " as string,
                lastName:payload.family_name|| " " as string,
                email:payload.email ??'' as string,
                confirmEmail:new Date(),
                profileImage:payload.picture,
                provider:ProviderEnum.GOOGLE,
                phone:""
            }
        })
 
        const token = await this.tokenService.createLoginCredentials(newUser,issuer)
      
     return { status:201 , Credentials :token }
    }

     public async  requestForgetPasswordOtp ( {email }: ConfirmEmailDto){
         
         const account = await this.userRepository.findOne({
            filter:{
                email,
                confirmEmail:{$exists:  true},
                provider: ProviderEnum.SYSTEM
            }
        })
        if(!account){
            throw new NotFoundException("fail to found match account")
        }

     await this.sendEmailOtp({email , subject:EmailEnum.ForgotPassword ,title:"Reset Code"})
         return;
    }

    public async  verifyForgotPasswordCode ( {email ,otp}: ConfirmEmailDto):Promise<void>{
         
         
    const hashOtp = await this.redis.get( this.redis.otpKey({email ,  subject:EmailEnum.ForgotPassword }))
            console.log(hashOtp);

        if(!hashOtp){
        throw  new NotFoundException("Expired OTP ☹️")
        }
        

        if(!compareHash({plainText:otp ,cipherText:hashOtp})){
             throw new ConflictException("Invalid OTP ‼️")
        }
     await this.sendEmailOtp({email , subject:EmailEnum.ForgotPassword ,title:"Reset Code"})
         return;
    }

     public async  resetForgotPasswordCode ( {email ,otp, password}: resetForgotPasswordDto):Promise< any>{
         
        await this.verifyForgotPasswordCode({email ,otp})

        const user = await this.userRepository.findOneAndUpdate({
            filter:{
                email,
                confirmEmail:{$exists:  true},
                provider: ProviderEnum.SYSTEM
            },
            update:{
                password:await generateHash({plainText :password}),
                changeCredentialTime:new Date() // logout All devices
            }
        })

         if(!user){
        throw  new NotFoundException("Fail to find Match account ❌")
     }
    const tokenKeys= await this.redis.keys(  this.redis.baseRevokeTokenKey(user._id.toString()))
    const otpKeys = await this.redis.keys(  this.redis.otpKey({email}))

    await this.redis.deleteKeys([...tokenKeys , ...otpKeys])
    
          return;
    }
}


export default new AuthService()
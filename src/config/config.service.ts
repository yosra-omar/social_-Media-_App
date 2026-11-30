import { config } from "dotenv";
import  {resolve} from "node:path"

const NODE_ENV = process.env.NODE_ENV 

config({path : resolve(`.env.${NODE_ENV}`) })


export const PORT = Number(process.env.PORT)
export const APPLICATION_NAME =process.env.APPLICATION_NAME as string
export const  DB_URL =process.env.DB_URL as string
export const  DB_URL_ONLINE =process.env.DB_URL_ONLINE as string
export const SALT_ROUNDS= Number(process.env.SALT_ROUNDS)
 export const DB_URI_ONLINE=process.env.DB_URI_ONLINE as string
export const AUDIENCE= process.env.AUDIENCE as string

export const User_ACCESS_TOKEN_SECURITY_KEY= process.env.User_ACCESS_TOKEN_SECURITY_KEY as string
export const User_REFRESH_TOKEN_SECURITY_KEY=process.env.User_REFRESH_TOKEN_SECURITY_KEY as string

export const SYSTEM_ACCESS_TOKEN_SECURITY_KEY=process.env.SYSTEM_ACCESS_TOKEN_SECURITY_KEY as string
export const SYSTEM_REFRESH_TOKEN_SECURITY_KEY=process.env.SYSTEM_REFRESH_TOKEN_SECURITY_KEY as string

export const ACCESS_TOKEN_EXPIRES_IN=Number(process.env.ACCESS_TOKEN_EXPIRES_IN)
export const REFRESH_TOKEN_EXPIRES_IN=Number(process.env.REFRESH_TOKEN_EXPIRES_IN) 


export const REDIS_URL = process.env.REDIS_URL  as string
export const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY as string 
export const USER_EMAIL = process.env.USER_EMAIL as string
export const PASSWORD = process.env.PASSWORD as string
export const CLIENT_IDS = process.env.CLIENT_IDS as string

export const LINKEDIN_LINK=process.env['LINKEDIN_LINK'] as string
export const GITHUB=process.env['GITHUB'] as string
export const INSTAGRAM_LINK=process.env['INSTAGRAM_LINK'] as string

//AWS
export const AWS_REGION = process.env.AWS_REGION  as string
export const AWS_ENDPOINT = process.env.AWS_ENDPOINT 
export const AWS_BUCKET_NAME = process.env.AWS_BUCKET_NAME  as string
export const AWS_ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID  as string
export const AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY  as string

 
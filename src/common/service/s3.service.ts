import { CompleteMultipartUploadCommandOutput, DeleteObjectCommand, DeleteObjectCommandOutput, DeleteObjectsCommand, DeleteObjectsCommandOutput, GetObjectCommand, ListObjectsV2Command, ListObjectsV2CommandOutput, ObjectCannedACL, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { APPLICATION_NAME, AWS_ACCESS_KEY_ID, AWS_BUCKET_NAME, AWS_ENDPOINT, AWS_REGION, AWS_SECRET_ACCESS_KEY } from "../../config/config.service";
import { randomUUID } from "node:crypto";
import { BadRequestException } from "../exception";
import { StorageApproachEnum, UploadApproachEnum } from "../enums";
import { createReadStream } from "node:fs";
import { unlink } from "node:fs/promises";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Upload } from "@aws-sdk/lib-storage";
 

export class S3Service {

    private client:S3Client
    constructor(){
         this.client = new S3Client({
            region:AWS_REGION!,
             ...(AWS_ENDPOINT && { endpoint: AWS_ENDPOINT }),
               forcePathStyle: true,
            credentials:{
                accessKeyId:AWS_ACCESS_KEY_ID!,
                secretAccessKey:AWS_SECRET_ACCESS_KEY!,
            }
         })
    }

    async uploadAsset({
        storageApproach= StorageApproachEnum.MEMORY,
          Bucket= AWS_BUCKET_NAME,
          path="general",
         file,
        ACL= ObjectCannedACL.private,
         contentType
    }:{
        storageApproach?:StorageApproachEnum
        Bucket?:string,
         path ?:string,
        file:Express.Multer.File,
         ACL?:ObjectCannedACL,
        contentType?:string |undefined
    }){
        const commend = new PutObjectCommand({
            Bucket,
            Key:`${APPLICATION_NAME}/${path}/${randomUUID()}__${file.originalname}`,
            ACL,
            Body: file.buffer ?? createReadStream(file.path), 
            ContentType:file.mimetype || contentType
        })
        if ( !commend.input?.Key) {
            throw new BadRequestException("Fail to upload file")
        }
     await this.client.send(commend);
        if (file.path) await unlink(file.path);
        return commend.input?.Key;  
    }  

     async uploadAssets({
        storageApproach= StorageApproachEnum.MEMORY,
       uploadApproach = UploadApproachEnum.SMALL,
          Bucket= AWS_BUCKET_NAME,
          path="general",
         files,
        ACL= ObjectCannedACL.private,
        contentType
    }:{
        uploadApproach?:UploadApproachEnum
        storageApproach?:StorageApproachEnum
        Bucket?:string,
         path ?:string,
        files:Express.Multer.File[],
         ACL?:ObjectCannedACL,
        contentType?:string|undefined
    }):Promise<string[]>{

       let urls:string[]= []
      if (uploadApproach === UploadApproachEnum.LARGE) {
         const data= await Promise.all(
            files.map((file)=>{
            return this.uploadLargeAsset({
                storageApproach ,
                Bucket ,
                path ,
                file,
                ACL,
                contentType
            })
         })
        )
        urls=data.map((ele)=> ele.Key as string)
      } else {
      urls= await Promise.all(
          files.map((file)=>{
            return this.uploadAsset({
                storageApproach ,
                Bucket ,
                path ,
                file,
                ACL,
                contentType
            })
         })
        )
      }
      
         return urls;
    }  

      async uploadLargeAsset({
        storageApproach= StorageApproachEnum.DISK,
          Bucket= AWS_BUCKET_NAME,
          path="general",
         file,
        ACL= ObjectCannedACL.private,
        contentType,
        partSize=5
    }:{
        storageApproach?:StorageApproachEnum
        Bucket?:string,
         path ?:string,
        file:Express.Multer.File,
         ACL?:ObjectCannedACL,
        contentType?:string | undefined,
        partSize?:number
    }):Promise<CompleteMultipartUploadCommandOutput>{
        const  uploadFile = new  Upload({
         client : this.client,
         params:{
            Bucket,
            Key:`${APPLICATION_NAME}/${path}/${randomUUID()}__${file.originalname}`,
            ACL,
            Body: file.buffer ?? createReadStream(file.path), 
            ContentType:file.mimetype || contentType,
         },
         partSize:partSize*1024*1024
        })
      uploadFile.on("httpUploadProgress", (progress)=>{
        console.log(progress);
        console.log(`file uploaded ${(progress.loaded as number)/(progress.total as number)*100 }%`);
        
        
      })
        return await uploadFile.done();  
    }
    
     async createPreSignedUploadLink({
           Bucket= AWS_BUCKET_NAME,
          path="general",
          ContentType,
          Originalname,
         expiresIn = 3600,
    }:{
         Bucket?:string,
         path ?:string,
         ContentType:string ,
         Originalname:string,
         expiresIn?: number;
    }){
        const commend = new PutObjectCommand({
            Bucket,
            Key:`${APPLICATION_NAME}/${path}/${randomUUID()}__${ Originalname}`,
             ContentType 
        })
        if ( !commend.input?.Key) {
            throw new BadRequestException("Fail to upload file")
        }
    const url =  await getSignedUrl(this.client,commend , {expiresIn})
        return {url , Key:commend.input.Key};  
    } 

      async createPreSignedFetchLink({
           Bucket= AWS_BUCKET_NAME,
           Key,
           expiresIn = 3600,
           download ,
           fileName
    }:{
         Bucket?:string,
          Key :string,
         expiresIn?: number,
         download ?:string,
         fileName?:string
    }):Promise<string>{
        const commend = new GetObjectCommand({
            Bucket,
            Key,
            ResponseContentDisposition: download === "true" ? `attachment; filename="${fileName ||Key.split("/").pop()}"` :undefined
        })
        
    const url =  await getSignedUrl(this.client,commend , {expiresIn})
        return url ;  
    } 
    
      async getAsset({
           Bucket= AWS_BUCKET_NAME,
           Key,
     }:{
         Bucket?:string,
          Key :string,
     }){
        const commend = new GetObjectCommand({
            Bucket,
            Key
        })
      
    return  await this.client.send(commend);
     }  

       async deleteAsset({
           Bucket= AWS_BUCKET_NAME,
           Key,
     }:{
         Bucket?:string,
          Key :string,
     }):Promise<DeleteObjectCommandOutput>{
        const commend = new DeleteObjectCommand({
            Bucket,
            Key
        })
 
    return  await this.client.send(commend);
     } 
     
       async deleteAssets({
           Bucket= AWS_BUCKET_NAME,
           Keys,
     }:{
         Bucket?:string,
          Keys :{Key :string}[],
     }):Promise<DeleteObjectsCommandOutput>{
        const commend = new DeleteObjectsCommand({
            Bucket,
            Delete:{
                Objects:Keys,
                Quiet:false
            }
        })
 
    return  await this.client.send(commend);
     }  

      async  listFolderDir({
           Bucket= AWS_BUCKET_NAME,
           prefix ,
     }:{
         Bucket?:string,
           prefix :string,
     }):Promise<ListObjectsV2CommandOutput>{
        const commend = new  ListObjectsV2Command({
            Bucket,
            Prefix :`${APPLICATION_NAME}/${prefix}`
        })
      
    return  await this.client.send(commend);
     }  

       async   deleteFolderByPrefix({
           Bucket= AWS_BUCKET_NAME,
           prefix ,
     }:{
         Bucket?:string,
           prefix :string,
     }):Promise<DeleteObjectsCommandOutput>{

        const result = await this.listFolderDir({Bucket,prefix});
        const Keys = result.Contents?.map(ele => {return {Key :ele.Key}}) as {Key :string}[]

       return await this.deleteAssets({Bucket , Keys})
     }  


 }
export const s3Service = new S3Service() 
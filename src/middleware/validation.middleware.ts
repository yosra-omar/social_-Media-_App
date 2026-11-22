import type { Request , Response , NextFunction } from 'express'
import { BadRequestException } from '../common/exception';
import { ZodError, ZodType } from 'zod';
  
type KeyReqType = keyof Request;
type SchemaType = Partial<Record<KeyReqType,ZodType>>
type issuesType = Array<{
   key:KeyReqType,
   issues:Array<{
     message:string,
    path : Array<string | number | undefined | symbol >
   }>
}>
export const validation = (schema:SchemaType)=>{   
    return (req:Request , res:Response , next:NextFunction)=>{
     
  const issues: issuesType = []
        for (const  key of Object.keys(schema) as KeyReqType[]) {
          if(!schema[key]) continue;
           const validationResult =  schema[key].safeParse(req[key])

           if(!validationResult.success){
            const error = validationResult.error as ZodError
             issues.push({ key , issues:error.issues.map(issue =>{ 
              return{ message:issue.message, path:issue.path }
            })})
           }
        }

        if(issues.length){
             throw new BadRequestException("Validation Error", { issues })
        }

         
        next() 
    }
 }


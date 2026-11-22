import { connect } from "mongoose"
import { DB_URL } from "../config/config.service"



const connectionDB =async ()=>{
    try {
        await connect(DB_URL, {serverSelectionTimeoutMS:3000})
        console.log(`DB connect successfully 👌`);
        
    } catch (error) {
        console.log(`Fail to connect DB 😒`);
        
    }
}

export default connectionDB
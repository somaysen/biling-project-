import mongoose from "mongoose";
import config from "./environment.js"
import { logger } from "../utils/logger.js";
import Role from "../models/roleModel.js";

const MONGO_URL = config.MONGO_URL;

async function dataBased() {
    try {
        await mongoose.connect(MONGO_URL);
        await Role.ensureSystemRoles();
        logger.info("mongoDB in connected")        
    } catch (error) {
        logger.error(`MongoDB connection failed: ${error.message}`);
        process.exit(1);
    }    
}
export default dataBased;

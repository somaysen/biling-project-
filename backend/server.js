import app  from "./src/app.js";
import config from "./src/config/environment.js";
import dataBased from "./src/config/db.js"
import { logger } from "./src/utils/logger.js";

const PORT = config.PORT;

async function ServerFunction() {
    try {
        await dataBased()
        app.listen(PORT, () => {
            logger.info(`Server is runing on http://localhost:${PORT}`)
        })
    } catch (error) {
        logger.error(`Server startup failed: ${error.message}`);
        process.exit(1);
    }
}

ServerFunction()

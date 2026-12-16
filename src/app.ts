// src/app.ts
import productsRouter from './routes/applicationroutes/products';
import express from 'express';
import { Request, Response } from 'express';
import authrouter from './routes/authroutes/registration';
import authMiddleware from './middleware/authmiddleware';
import ordersRouter from './routes/applicationroutes/orders';
import path, {dirname} from 'path';
import { fileURLToPath } from 'url';

const app = express();

// Getting the file path of the current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);


// Middleware
app.use(express.json());
app.use('/auth',authrouter);
app.use('/products', authMiddleware, productsRouter);
app.use('/orders', authMiddleware, ordersRouter);
app.use(express.static(path.join(__dirname, 'public')));

// send the index.html file to the user to be displayed in the frontend
app.get("/", (req: Request, res: Response) => {
    console.log("Response to the root directory has been detected!");
    // Here we use the public directory after we have related it to the index file.
    const index = path.join(__dirname, "public", "index.html");
    res.status(200).sendFile(index);
});

export default app;
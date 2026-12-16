// src/app.ts
import productsRouter from './routes/applicationroutes/products';
import express from 'express';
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

// Routes
app.get('/', (req, res) => {
    console.log("API IS SUCCESSFULLY RUNNING");
});

export default app;
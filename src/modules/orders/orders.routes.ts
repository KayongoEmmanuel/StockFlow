import { Router } from 'express';
import { getOrders } from './orders.controller';

const ordersRouter = Router();

ordersRouter.get('/', getOrders);

export default ordersRouter;

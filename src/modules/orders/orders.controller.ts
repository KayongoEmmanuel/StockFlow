import { Request, Response } from 'express';
import { getOrders as getOrdersForUser } from './orders.service';

interface RequestWithUserId extends Request {
    userId?: number;
}

export async function getOrders(req: RequestWithUserId, res: Response) {
    const userId = req.userId;
    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    const pageParam = req.query.page ?? '1';
    const limitParam = req.query.limit ?? '10';
    if (typeof pageParam !== 'string' || typeof limitParam !== 'string') {
        return res.status(400).json({ message: 'Page and limit must be strings' });
    }

    const page = parseInt(pageParam, 10);
    const limit = parseInt(limitParam, 10);
    if (Number.isNaN(page) || Number.isNaN(limit)) {
        return res.status(400).json({ message: 'Page and limit must be valid numbers' });
    }

    try {
        const result = await getOrdersForUser({ userId, page, limit });
        return res.status(200).json({
            data: result.orders,
            totalOrders: result.totalOrders,
            totalPages: result.totalPages,
            currentPage: result.currentPage,
            previousPage: result.previousPage,
            nextPage: result.nextPage
        });
    } catch (error: unknown) {
        console.error('Error fetching orders:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}

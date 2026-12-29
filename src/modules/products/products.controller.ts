import { Request, Response } from 'express';
import { getProducts as getProductsForUser } from './products.service';

interface RequestWithUserId extends Request {
    userId?: number;
}

function parsePagination(req: RequestWithUserId) {
    const pageParam = req.query.page ?? '1';
    const limitParam = req.query.limit ?? '10';

    if (typeof pageParam !== 'string' || typeof limitParam !== 'string') {
        return { error: 'Page and limit must be strings' };
    }

    const page = parseInt(pageParam, 10);
    const limit = parseInt(limitParam, 10);
    if (Number.isNaN(page) || Number.isNaN(limit)) {
        return { error: 'Page and limit must be valid numbers' };
    }

    return { page, limit };
}

export async function getProducts(req: RequestWithUserId, res: Response) {
    const pagination = parsePagination(req);
    if ('error' in pagination) {
        return res.status(400).json({ message: pagination.error });
    }

    try {
        const result = await getProductsForUser({ userId: req.userId, ...pagination });
        return res.status(200).json({
            message: 'Products retrieved successfully',
            data: result.products,
            pagination: result.pagination
        });
    } catch (error: unknown) {
        console.error('Error fetching products:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}

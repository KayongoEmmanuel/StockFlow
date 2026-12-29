import prisma from '../../config/prismaconfig';

export type OrderPaginationInput = {
    userId: number;
    page: number;
    limit: number;
};

export async function getOrders(input: OrderPaginationInput) {
    const skip = (input.page - 1) * input.limit;
    const where = { userId: input.userId };
    const [orders, totalOrders] = await prisma.$transaction([
        prisma.order.findMany({
            where,
            skip,
            take: input.limit,
            orderBy: { createdAt: 'desc' }
        }),
        prisma.order.count({ where })
    ]);

    const totalPages = Math.ceil(totalOrders / input.limit);
    return {
        orders,
        totalOrders,
        totalPages,
        currentPage: input.page,
        previousPage: input.page > 1,
        nextPage: input.page < totalPages
    };
}

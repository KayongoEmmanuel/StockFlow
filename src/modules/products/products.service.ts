import { Prisma } from '@prisma/client';
import prisma from '../../config/prismaconfig';

export type ProductPaginationInput = {
    userId: number | undefined;
    page: number;
    limit: number;
};

export async function getProducts(input: ProductPaginationInput) {
    const where: Prisma.ProductWhereInput = { userId: input.userId };
    const skip = (input.page - 1) * input.limit;

    const [products, totalProducts] = await prisma.$transaction([
        prisma.product.findMany({
            where,
            skip,
            take: input.limit,
            orderBy: { createdAt: 'desc' }
        }),
        prisma.product.count({ where })
    ]);

    const totalPages = Math.ceil(totalProducts / input.limit);

    return {
        products,
        pagination: {
            currentPage: input.page,
            limit: input.limit,
            totalProducts,
            totalPages,
            hasNextPage: input.page < totalPages,
            hasPreviousPage: input.page > 1
        }
    };
}

import { jest, describe, it, expect, beforeEach } from '@jest/globals';

process.env.JWT_SECRET = 'unit-test-secret';

jest.unstable_mockModule('../../src/config/prismaconfig', () => ({
    default: {
        user: { findUnique: jest.fn(), create: jest.fn() },
        product: { findMany: jest.fn(), count: jest.fn() },
        order: { findMany: jest.fn(), count: jest.fn() },
        $transaction: jest.fn()
    }
}));

const { default: prisma } = await import('../../src/config/prismaconfig');
const { getProducts } = await import('../../src/modules/products/products.service');
const { getOrders } = await import('../../src/modules/orders/orders.service');
const { AuthServiceError, loginUser, registerUser } = await import('../../src/modules/auth/auth.service');

describe('product service', () => {
    beforeEach(() => jest.clearAllMocks());

    it('queries only the user’s products and returns pagination metadata', async () => {
        const rows = [{ id: 'p-1', userId: 7 }];
        jest.mocked(prisma.product.findMany).mockResolvedValue(rows as never);
        jest.mocked(prisma.product.count).mockResolvedValue(5);
        jest.mocked(prisma.$transaction).mockResolvedValue([rows, 5] as never);

        await expect(getProducts({ userId: 7, page: 2, limit: 2 })).resolves.toEqual({
            products: rows,
            pagination: {
                currentPage: 2, limit: 2, totalProducts: 5, totalPages: 3,
                hasNextPage: true, hasPreviousPage: true
            }
        });
        expect(prisma.product.findMany).toHaveBeenCalledWith({
            where: { userId: 7 }, skip: 2, take: 2, orderBy: { createdAt: 'desc' }
        });
        expect(prisma.product.count).toHaveBeenCalledWith({ where: { userId: 7 } });
    });

    it('reports zero pages when the user has no products', async () => {
        jest.mocked(prisma.$transaction).mockResolvedValue([[], 0] as never);
        await expect(getProducts({ userId: 7, page: 1, limit: 10 })).resolves.toMatchObject({
            products: [], pagination: { totalPages: 0, hasNextPage: false, hasPreviousPage: false }
        });
    });
});

describe('order service', () => {
    beforeEach(() => jest.clearAllMocks());

    it('returns the requested user’s orders and pagination flags', async () => {
        const rows = [{ id: 'o-1', userId: 9 }];
        jest.mocked(prisma.$transaction).mockResolvedValue([rows, 11] as never);

        await expect(getOrders({ userId: 9, page: 2, limit: 10 })).resolves.toEqual({
            orders: rows, totalOrders: 11, totalPages: 2, currentPage: 2,
            previousPage: true, nextPage: false
        });
        expect(prisma.order.findMany).toHaveBeenCalledWith({
            where: { userId: 9 }, skip: 10, take: 10, orderBy: { createdAt: 'desc' }
        });
        expect(prisma.order.count).toHaveBeenCalledWith({ where: { userId: 9 } });
    });
});

describe('authentication service', () => {
    beforeEach(() => jest.clearAllMocks());

    it('hashes a new password, creates the user, and returns a signed token', async () => {
        jest.mocked(prisma.user.findUnique).mockResolvedValue(null as never);
        jest.mocked(prisma.user.create).mockResolvedValue({
            id: 3, name: 'Ada', email: 'ada@example.com', password: 'hashed', role: 'STAFF'
        } as never);

        const result = await registerUser({ name: 'Ada', email: 'ada@example.com', password: 'secret' });
        expect(prisma.user.create).toHaveBeenCalledWith({
            data: { name: 'Ada', email: 'ada@example.com', password: expect.any(String) }
        });
        expect(result.user).toEqual({ id: 3, name: 'Ada', email: 'ada@example.com', role: 'STAFF' });
        expect(typeof result.token).toBe('string');
    });

    it('rejects an existing email without creating another user', async () => {
        jest.mocked(prisma.user.findUnique).mockResolvedValue({ id: 1 } as never);
        await expect(registerUser({ name: 'Ada', email: 'ada@example.com', password: 'secret' }))
            .rejects.toMatchObject<AuthServiceError>({ message: 'User already exists', statusCode: 409 });
        expect(prisma.user.create).not.toHaveBeenCalled();
    });

    it('rejects unknown users and incorrect passwords with the same authentication error', async () => {
        jest.mocked(prisma.user.findUnique).mockResolvedValue(null as never);
        await expect(loginUser({ email: 'missing@example.com', password: 'secret' }))
            .rejects.toMatchObject({ message: 'Invalid email or password', statusCode: 401 });

        jest.mocked(prisma.user.findUnique).mockResolvedValue({
            id: 3, name: 'Ada', email: 'ada@example.com', password: '$2b$10$bad', role: 'STAFF'
        } as never);
        await expect(loginUser({ email: 'ada@example.com', password: 'wrong' }))
            .rejects.toMatchObject({ message: 'Invalid email or password', statusCode: 401 });
    });
});

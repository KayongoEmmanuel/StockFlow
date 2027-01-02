import request from 'supertest';
import jwt from 'jsonwebtoken';
import { jest, describe, it, afterEach, expect, beforeEach } from '@jest/globals';

process.env.JWT_SECRET = 'test-jwt-secret';

// If we want to ge the prisma client from the prismaconfig.ts file, we need to mock it first before importing the app.ts file.
jest.unstable_mockModule('../../src/config/prismaconfig', () => ({
    default: {
        order: {
            findMany: jest.fn(),
            count: jest.fn()
        },
        $transaction: jest.fn(),
    },
}));

const { default: prisma } = await import('../../src/config/prismaconfig');
const { default: app } = await import('../../src/app');


describe('GET /orders', () => {
    let token: string;

    beforeEach(() => {
        token = jwt.sign(
            { userId: 1 },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should retrieve paginated orders belonging to the authenticated user', async () => {
        // Create mock orders belonging to user 2
        const mockOrders = [
            {
                id: 'order-1',
                userId: 2,
                createdAt: new Date(),
                updatedAt: new Date()
            },
            {
                id: 'order-2',
                userId: 2,
                createdAt: new Date(),
                updatedAt: new Date()
            }
        ];

        // Mock the retrieving of the orders and the total count of orders for user 2
        jest.mocked(prisma.order.findMany).mockResolvedValue(mockOrders);
        jest.mocked(prisma.order.count).mockResolvedValue(mockOrders.length);

        jest.mocked(prisma.$transaction).mockResolvedValue([
            mockOrders,
            mockOrders.length
        ])


        // Make the GET request to /orders with the Authorization header
        const response = await request(app)
            .get('/orders')
            .set('Authorization', `Bearer ${token}`)
            .query({ page: '1', limit: '10' });

        // Assert the response status and body
        expect(response.status).toBe(200);

        expect(response.body).toEqual({
            // The mockOrders return actual dates yet they are expected to return strings.
            data: mockOrders.map((order) => ({
                ...order,
                createdAt: order.createdAt.toISOString(),
                updatedAt: order.updatedAt.toISOString()
            })),
            totalOrders: 2,
            totalPages: 1,
            currentPage: 1,
            previousPage: false,
            nextPage: false
        });

        // Assert that the prisma methods were called with the correct parameters
        expect(prisma.order.findMany).toHaveBeenCalledWith({
            where: { userId: 1 },
            skip: 0,
            take: 10,
            orderBy: { createdAt: 'desc' }
        });
        expect(prisma.order.count).toHaveBeenCalledWith({
            where: { userId: 1 }
        });
    });

    it('should reject an invalid bearer token', async () => {
        const response = await request(app)
            .get('/orders')
            .set('Authorization', 'Bearer invalid-token');

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ message: 'Invalid token.' });
        expect(prisma.order.findMany).not.toHaveBeenCalled();
    });
});

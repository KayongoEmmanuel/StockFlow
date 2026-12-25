import request from 'supertest';
import jwt from 'jsonwebtoken';
import { jest, describe, it, afterEach, expect, beforeEach } from '@jest/globals';


// Mock the prisma module
jest.unstable_mockModule('../src/prismaconfig', () => ({
    default: {
        user: {
            findUnique: jest.fn()
        },
        order: {
            findMany: jest.fn(),
            count: jest.fn()
        },
        $transaction: jest.fn(),
    },
}));

const { default: prisma } = await import('../src/prismaconfig');
const { default: app } = await import('../src/app');


describe('GET /orders', () => {
    let token: string;

    beforeEach(() => {
        token = jwt.sign(
            { userId: 1 },
            process.env.JWT_SECRET || 'secret',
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

        // Mock the userId retrieving
        jest.mocked(prisma.user)
    });
});
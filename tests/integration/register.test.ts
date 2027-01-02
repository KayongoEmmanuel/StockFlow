import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import request from "supertest";
import { jest, describe, it ,afterEach,expect, beforeAll,beforeEach } from "@jest/globals";

process.env.JWT_SECRET = 'test-jwt-secret';

jest.unstable_mockModule('../../src/config/prismaconfig', () => ({
    default: {
        user: {
            create: jest.fn(),
            findUnique: jest.fn()
        },
    },
}));

const { default: prisma } = await import('../../src/config/prismaconfig');
const { default: app } = await import('../../src/app');

describe('POST /register', () => {
    beforeEach(() => {
        const token: string = jwt.sign({ userId: 1 }, process.env.JWT_SECRET, { expiresIn: '1d' }) ;
    });
    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should register a new user and return a token', async () => {
        const mockUser = {
            id: 1,
            name: 'testuser',
            email: 'test@gmail.com',
            password: 'password123'
        };

        jest.mocked(prisma.user.create).mockResolvedValue({
          id: 999,
          name: mockUser.name,
          email: mockUser.email,
          password: await bcrypt.hash('password123', 10)
      } as any);

       const response = await request(app)
          .post("/auth/register")
          .send(mockUser);  
      // ASSERT: Verify the outcomes    
        expect(response.status).toBe(201);
        expect(response.body).toHaveProperty('token'); 
    });

    it('should reject requests with missing registration fields', async () => {
      const response = await request(app).post('/auth/register').send({ email: 'ada@example.com' });
      expect(response.status).toBe(400);
      expect(response.body).toEqual({ message: 'Invalid input' });
      expect(prisma.user.findUnique).not.toHaveBeenCalled();
    });
});    

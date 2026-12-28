import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../../config/prismaconfig';
import jwtSecret from '../../config/jwtconfig';

export type RegisterInput = {
    name: string;
    email: string;
    password: string;
};

export type LoginInput = {
    email: string;
    password: string;
};

export type AuthUser = {
    id: number;
    name: string;
    email: string;
    role: string;
};

export type AuthResult = {
    user: AuthUser;
    token: string;
};

export class AuthServiceError extends Error {
    constructor(
        message: string,
        public readonly statusCode: number
    ) {
        super(message);
        this.name = 'AuthServiceError';
    }
}

function createToken(userId: number): string {
    return jwt.sign({ userId }, jwtSecret, { expiresIn: '1d' });
}

export async function registerUser(input: RegisterInput): Promise<AuthResult> {
    const existingUser = await prisma.user.findUnique({
        where: { email: input.email }
    });

    if (existingUser) {
        throw new AuthServiceError('User already exists', 409);
    }

    const hashedPassword = await bcrypt.hash(input.password, 10);
    const user = await prisma.user.create({
        data: {
            name: input.name,
            email: input.email,
            password: hashedPassword
        }
    });

    return {
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        },
        token: createToken(user.id)
    };
}

export async function loginUser(input: LoginInput): Promise<AuthResult> {
    const user = await prisma.user.findUnique({
        where: { email: input.email }
    });

    if (!user) {
        throw new AuthServiceError('Invalid email or password', 401);
    }

    const passwordMatches = await bcrypt.compare(input.password, user.password);
    if (!passwordMatches) {
        throw new AuthServiceError('Invalid email or password', 401);
    }

    return {
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        },
        token: createToken(user.id)
    };
}

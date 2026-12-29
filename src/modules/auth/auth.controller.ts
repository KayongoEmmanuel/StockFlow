import { Request, Response } from 'express';
import {
    AuthServiceError,
    loginUser,
    LoginInput,
    registerUser,
    RegisterInput
} from './auth.service';

type AuthResponse = {
    message: string;
    token?: string;
    user?: {
        id: number;
        name: string;
        email: string;
        role: string;
    };
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
}

function isRegisterInput(value: unknown): value is RegisterInput {
    return isRecord(value) &&
        typeof value.name === 'string' &&
        typeof value.email === 'string' &&
        typeof value.password === 'string';
}

function isLoginInput(value: unknown): value is LoginInput {
    return isRecord(value) &&
        typeof value.email === 'string' &&
        typeof value.password === 'string';
}

function sendFailure(res: Response<AuthResponse>, error: unknown, operation: string) {
    if (error instanceof AuthServiceError) {
        return res.status(error.statusCode).json({ message: error.message });
    }

    console.error(`${operation} error:`, error);
    return res.status(500).json({ message: 'Internal server error' });
}

export async function register(req: Request, res: Response<AuthResponse>) {
    if (!isRegisterInput(req.body)) {
        return res.status(400).json({ message: 'Invalid input' });
    }

    try {
        const result = await registerUser(req.body);
        return res.status(201).json({
            message: 'Registration successful',
            ...result
        });
    } catch (error: unknown) {
        return sendFailure(res, error, 'Signup');
    }
}

export async function login(req: Request, res: Response<AuthResponse>) {
    if (!isLoginInput(req.body)) {
        return res.status(400).json({ message: 'Invalid input' });
    }

    try {
        const result = await loginUser(req.body);
        return res.status(200).json({
            message: 'Login successful',
            ...result
        });
    } catch (error: unknown) {
        return sendFailure(res, error, 'Login');
    }
}

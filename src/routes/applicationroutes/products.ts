import express from 'express';
import { Request, Response } from 'express';
import prisma from '../../prismaconfig';


const productsRouter = express.Router();

// Get all products with pagination 
productsRouter.get('/', async (req: Request, res: Response) => {
    // Get the page and limit parameters
    const pageParam = req.query.page ?? "1";
    const limitParam = req.query.limit ?? "10";

    // Check if the page and limit parameters are strings
    if (
        typeof pageParam !== "string" ||
        typeof limitParam !== "string"
    ) {
    return res.status(400).json({
        message: "Page and limit must be strings"
    });
    }

    const page = parseInt(pageParam, 10);
    const limit = parseInt(limitParam, 10);

    // Check if the page and limit parameters are valid numbers
    if (isNaN(page) || isNaN(limit)) {
        return res.status(400).json({
            message: "Page and limit must be valid numbers"
        });
    }

    // Calculate the offset for pagination
    const skip = (page - 1) * limit;

    // Do database work to get the products with pagination
    try {}
    
});



export default productsRouter;
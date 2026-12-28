import express from 'express';
import { Request, Response } from 'express';
import prisma from '../../config/prismaconfig';
import { Prisma } from '@prisma/client';


const productsRouter = express.Router();

//Create a new object for the userid in the request object
interface RequestWithUserId extends express.Request {
    userId?: number;
}

// Get all products with pagination 
productsRouter.get('/', async (req: RequestWithUserId, res: Response) => {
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

    // Get the userId 
    const userId = req.userId;

    // Construct the Prisma where object
            const where: Prisma.ProductWhereInput = {
                userId: userId
            };

    // Do database work to get the products with pagination
    try {
        const [products, totalProducts] = await prisma.$transaction([
            prisma.product.findMany({
                where: where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: {
                    createdAt: "desc"
                }
            }),
            prisma.product.count({
                where: where
            })
            ]);

          // 11. Calculate pagination metadata
            const totalPages = Math.ceil(totalProducts / limit);

            // 12. Return response
            return res.status(200).json({
                message: "Products retrieved successfully",
                data: products,
                pagination: {
                    currentPage: page,
                    limit: limit,
                    totalProducts: totalProducts,
                    totalPages: totalPages,
                    hasNextPage: page < totalPages,
                    hasPreviousPage: page > 1
                }
            });
           
        

    } catch (error) {
        console.error("Error fetching products:", error);
        res.status(500).json({ message: "Internal server error" });
        return;
    }
    
});



export default productsRouter;
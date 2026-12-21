import express from 'express';
import { Request, Response } from 'express';
import prisma from '../../prismaconfig';


const productsRouter = express.Router();

//Create a new object for the userid in the request object
interface RequestWithUserId extends Request {
    userId?: string;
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

    // Do database work to get the products with pagination
    try {
        const [products, totalCount] = await prisma.$transaction([
            prisma.product.findMany({
               where: {
                userId:? userId
               }
            }),
            prisma.product.count(),
        ]);
    }
    
});



export default productsRouter;
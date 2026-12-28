import prisma from "../../config/prismaconfig";
import { Request, Response } from "express";
import express from "express";

const orderRouter = express.Router();   

interface Requestwithuser extends express.Request {
    userId?: number;    
}

orderRouter.get("/", async (req: Requestwithuser, res: Response) => {
    // Get information from the request object
    const userId = req.userId;  
    if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
    }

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

    try {
        const [orders, totalOrders] = await prisma.$transaction([
            prisma.order.findMany({
                where: {
                    userId: userId
                },
                skip: skip,
                take: limit,
                orderBy: {
                    createdAt: "desc"
                }
            }),
            prisma.order.count({
                where: {
                    userId: userId
                }
            })
        ]);

        const totalPages = Math.ceil(totalOrders / limit);

        res.status(200).json({
            data: orders,
            totalOrders,
            totalPages,
            currentPage: page,
            previousPage: page > 1 ,
            nextPage: page < totalPages
        });
    } catch (error) {
        console.error("Error fetching orders:", error);
        res.status(500).json({ message: "Internal server error" });
    }


});

export default orderRouter;
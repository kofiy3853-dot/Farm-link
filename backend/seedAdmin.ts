import { env } from "./src/config/env.js";
import { prisma } from "./src/config/prisma.js";
import { hashpassword } from "./src/utils/password.js";
import { Role } from "@prisma/client";

async function seedAdmin() {
    // Never create a predictable administrator in production.
    if (env.isProduction) {
        throw new Error(
            "Refusing to seed an admin in production. Create the first admin through your normal provisioning process."
        );
    }

    const email = env.seedAdminEmail;
    const password = env.seedAdminPassword;

    if (!email || !password) {
        console.error(
            "Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in backend/.env before running this script."
        );
        process.exitCode = 1;
        return;
    }
    if (password.length < 12) {
        console.error("SEED_ADMIN_PASSWORD must be at least 12 characters long.");
        process.exitCode = 1;
        return;
    }

    try {
        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) {
            console.log("Admin already exists!");
            return;
        }

        const hashedPassword = await hashpassword(password);
        const admin = await prisma.user.create({
            data: {
                name: "System Administrator",
                email,
                password: hashedPassword,
                role: Role.ADMIN,
                isVerified: true,
            },
        });

        console.log(`Successfully created admin user: ${admin.email}`);
    } catch (error) {
        console.error(error);
        process.exitCode = 1;
    } finally {
        await prisma.$disconnect();
    }
}

void seedAdmin();

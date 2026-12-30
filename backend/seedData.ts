import { env } from "./src/config/env.js";
import { prisma } from "./src/config/prisma.js";
import { hashpassword } from "./src/utils/password.js";
import { Role, Category } from "@prisma/client";

async function seedData() {
    // Demo data uses a shared password; never allow it in production.
    if (env.isProduction) {
        throw new Error("Refusing to seed demo data in production.");
    }

    console.log("Seeding Database with V2 Premium Marketplace Data...");

    try {
        const demoPassword = process.env.SEED_DEMO_PASSWORD ?? "password123";
        const hashedPassword = await hashpassword(demoPassword);

        // 1. Create a Verified Farmer
        const verifiedFarmer = await prisma.user.upsert({
            where: { email: "kwesi.farmer@farmlink.com" },
            update: { isVerified: true, rating: 4.8, totalSales: 124 },
            create: {
                name: "Kwesi Mensah (Ashanti Coop)",
                email: "kwesi.farmer@farmlink.com",
                password: hashedPassword,
                role: Role.FARMER,
                isVerified: true,
                rating: 4.8,
                totalSales: 124
            }
        });

        const newFarmer = await prisma.user.upsert({
            where: { email: "abena.agri@farmlink.com" },
            update: { isVerified: false, rating: 0, totalSales: 0 },
            create: {
                name: "Abena Farms Ltd.",
                email: "abena.agri@farmlink.com",
                password: hashedPassword,
                role: Role.FARMER,
                isVerified: false,
                rating: 0,
                totalSales: 0
            }
        });

        console.log(`Created Farmers: ${verifiedFarmer.name}, ${newFarmer.name}`);

        // 2. Create V2 High-Fidelity Products
        const products = [
            {
                name: "Premium White Maize (Bulk)",
                price: 1250,
                imageUrl: "/images/maize.jpg",
                description: "High-quality, dried white maize suitable for milling and industrial use. Sun-dried and sorted.",
                category: Category.GRAINS,
                region: "Ashanti Region",
                availableQuantity: 50,
                minOrderQuantity: 5,
                qualityGrade: "Grade A",
                isOrganic: false,
                views: 342,
                farmerId: verifiedFarmer.id
            },
            {
                name: "100% Organic Cherry Tomatoes",
                price: 950,
                imageUrl: "/images/tomatoes.jpg",
                description: "Freshly harvested organic cherry tomatoes, perfect for export or premium supermarkets.",
                category: Category.VEGETABLES,
                region: "Brong Ahafo Region",
                availableQuantity: 12,
                minOrderQuantity: 1,
                qualityGrade: "Premium",
                isOrganic: true,
                views: 1205,
                farmerId: verifiedFarmer.id
            },
            {
                name: "Raw Groundnuts (Shelled)",
                price: 2400,
                imageUrl: "/images/groundnut.jpg",
                description: "Cleaned and shelled raw groundnuts straight from the Northern savanna.",
                category: Category.LEGUMES,
                region: "Northern Region",
                availableQuantity: 120,
                minOrderQuantity: 10,
                qualityGrade: "Grade A",
                isOrganic: false,
                views: 56,
                farmerId: newFarmer.id
            },
            {
                name: "Fresh Yams (Pona)",
                price: 600,
                imageUrl: "/images/yam.jpg",
                description: "Famous Pona yams, large tubers averaging 3kg each. Perfect for roasting or boiling.",
                category: Category.TUBERS,
                region: "Bono Region",
                availableQuantity: 300,
                minOrderQuantity: 50,
                qualityGrade: "Standard",
                isOrganic: true,
                views: 890,
                farmerId: verifiedFarmer.id
            },
            {
                name: "Live Broiler Chickens",
                price: 120,
                imageUrl: "/images/chicken.jpg",
                description: "Healthy, fully matured broiler chickens averaging 2.5kg. Vaccinated and ready for processing.",
                category: Category.POULTRY,
                region: "Greater Accra",
                availableQuantity: 500,
                minOrderQuantity: 50,
                qualityGrade: "Standard",
                isOrganic: false,
                views: 210,
                farmerId: newFarmer.id
            },
            {
                name: "Fresh Cow Milk (Unpasteurized)",
                price: 45,
                imageUrl: "/images/milk.jpg",
                description: "Freshly milked cow milk straight from the dairy farm. Needs pasteurization.",
                category: Category.DAIRY,
                region: "Volta Region",
                availableQuantity: 100,
                minOrderQuantity: 10,
                qualityGrade: "Grade B",
                isOrganic: true,
                views: 65,
                farmerId: verifiedFarmer.id
            },
            {
                name: "Sweet MD2 Pineapples (Export Grade)",
                price: 1800,
                imageUrl: "/images/pineapples.jpg",
                description: "Sun-ripened MD2 pineapples harvested from Eastern Region plantations. High Brix sweetness, suitable for juice processing or export.",
                category: Category.FRUITS,
                region: "Greater Accra",
                availableQuantity: 40,
                minOrderQuantity: 2,
                qualityGrade: "Premium",
                isOrganic: false,
                views: 190,
                farmerId: verifiedFarmer.id
            },
            {
                name: "Sun-Dried Bird's Eye Chili & Scotch Bonnet",
                price: 3200,
                imageUrl: "/images/pepper.jpg",
                description: "Aromatic, sun-dried red chili and fresh scotch bonnet peppers sorted for shito makers, spice mills, and bulk distributors.",
                category: Category.SPICES,
                region: "Brong Ahafo Region",
                availableQuantity: 25,
                minOrderQuantity: 1,
                qualityGrade: "Grade A",
                isOrganic: true,
                views: 148,
                farmerId: newFarmer.id
            },
            {
                name: "Raw Dried Cashew Nuts (Bono Harvest)",
                price: 5400,
                imageUrl: "/images/cashew.jpg",
                description: "Well-dried raw cashew nuts in jute sacks with high kernel outturn (KOR 48+), ready for hulling and export.",
                category: Category.NUTS,
                region: "Bono Region",
                availableQuantity: 85,
                minOrderQuantity: 5,
                qualityGrade: "Premium",
                isOrganic: false,
                views: 274,
                farmerId: verifiedFarmer.id
            },
            {
                name: "Grade 1 Fermented Cocoa Beans",
                price: 6800,
                imageUrl: "/images/hero-agriculture.jpg",
                description: "Properly fermented and sun-dried main-crop cocoa beans (<7.5% moisture), bagged in standard 64kg jute sacks.",
                category: Category.CASH_CROPS,
                region: "Ashanti Region",
                availableQuantity: 60,
                minOrderQuantity: 5,
                qualityGrade: "Grade A",
                isOrganic: false,
                views: 315,
                farmerId: verifiedFarmer.id
            },
            {
                name: "Fresh Grass-Fed Beef Cuts (Chilled)",
                price: 4900,
                description: "Veterinary-inspected grass-fed beef primal cuts packed in food-grade chilled crates for restaurants and cold-chain buyers.",
                category: Category.MEAT,
                region: "Northern Region",
                availableQuantity: 18,
                minOrderQuantity: 1,
                qualityGrade: "Grade A",
                isOrganic: false,
                views: 92,
                farmerId: newFarmer.id
            },
            {
                name: "Volta Lake Smoked & Iced Tilapia",
                price: 4100,
                imageUrl: "/images/tilapia.jpg",
                description: "Cage-farmed Volta tilapia available fresh on ice or traditionally smoked, graded by weight for wholesale markets.",
                category: Category.SEAFOOD,
                region: "Volta Region",
                availableQuantity: 30,
                minOrderQuantity: 2,
                qualityGrade: "Premium",
                isOrganic: false,
                views: 228,
                farmerId: verifiedFarmer.id
            },
            {
                name: "Healthy West African Dwarf Goats (Live)",
                price: 2600,
                imageUrl: "/images/goats.jpg",
                description: "Vaccinated, healthy West African dwarf goats raised on pasture, available in bulk lots for meat processors and livestock traders.",
                category: Category.LIVESTOCK,
                region: "Northern Region",
                availableQuantity: 45,
                minOrderQuantity: 5,
                qualityGrade: "Standard",
                isOrganic: true,
                views: 112,
                farmerId: newFarmer.id
            },
            {
                name: "Unrefined Red Palm Oil (Food-Grade Bulk)",
                price: 2950,
                imageUrl: "/images/palm-oil.jpg",
                description: "Pure, first-press unrefined red palm oil (Zomi) packaged in sealed 25L food-grade jerrycans with zero additives.",
                category: Category.PROCESSED,
                region: "Ashanti Region",
                availableQuantity: 70,
                minOrderQuantity: 4,
                qualityGrade: "Grade A",
                isOrganic: true,
                views: 184,
                farmerId: verifiedFarmer.id
            },
            {
                name: "Certified Obaatanpa Maize Seed (Treated)",
                price: 1650,
                imageUrl: "/images/maize.jpg",
                description: "High-germination, certified open-pollinated Obaatanpa maize planting seed packed in moisture-proof 25kg bags.",
                category: Category.INPUTS,
                region: "Brong Ahafo Region",
                availableQuantity: 90,
                minOrderQuantity: 2,
                qualityGrade: "Grade A",
                isOrganic: false,
                views: 76,
                farmerId: newFarmer.id
            },
            {
                name: "Heavy-Duty Woven Jute Storage Sacks",
                price: 850,
                description: "Breathable natural fiber 50kg–100kg agricultural jute sacks for storing grains, cocoa, nuts, and dried tubers.",
                category: Category.OTHER,
                region: "Greater Accra",
                availableQuantity: 150,
                minOrderQuantity: 10,
                qualityGrade: "Standard",
                isOrganic: false,
                views: 49,
                farmerId: newFarmer.id
            }
        ];

        // Delete existing products to avoid duplicates / old schema issues
        await prisma.product.deleteMany({});

        for (const pData of products) {
            const { imageUrl, ...rest } = pData as any;
            await prisma.product.create({
                data: {
                    ...rest,
                    imageUrls: imageUrl ? [imageUrl] : []
                }
            });
        }

        console.log(`Successfully seeded ${products.length} V2 Marketplace Products!`);

        // 3. Create mock orders to populate Market Intelligence
        const seededProducts = await prisma.product.findMany({});

        for (const p of seededProducts) {
            // demo seed data: use one consistent quantity for totalprice math
            const demoQty = Math.floor(Math.random() * 5) + 1;
            await prisma.order.create({
                data: {
                    customerId: verifiedFarmer.id, // Verified farmer can also be a buyer for this test
                    productId: p.id,
                    quantity: demoQty,
                    totalprice: p.price * demoQty,
                    status: 'completed',
                    paymentStatus: 'RELEASED'
                }
            });
        }
        console.log("Seeded mock orders for Market Intelligence.");

    } catch (e) {
        console.error("Error seeding V2 data:", e);
    } finally {
        await prisma.$disconnect();
    }
}

seedData();

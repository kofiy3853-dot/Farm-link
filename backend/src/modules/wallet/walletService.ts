import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma.js';
import { AppError, conflict, unauthorized } from '../../utils/AppError.js';
import { roundMoney } from '../../utils/money.js';

type Tx = Prisma.TransactionClient;

export interface EscrowTransferInput {
    buyerId: string;
    farmerId: string;
    amount: number;
    orderId: string;
    description?: string;
}

export class WalletService {
    /** Wallet + transaction history, creating the wallet on first access. */
    static async getWalletAndTransactions(userId: string) {
        const wallet = await prisma.wallet.upsert({
            where: { userId },
            create: { userId, balance: 0, escrowBalance: 0 },
            update: {},
        });

        const transactions = await prisma.transaction.findMany({
            where: { walletId: wallet.id },
            orderBy: { createdAt: 'desc' },
            take: 200,
        });

        return { wallet, transactions };
    }

    /**
     * Debit the buyer's available balance and hold the money in the farmer's
     * escrow balance. Must be called inside a database transaction.
     *
     * The debit uses a conditional update so two concurrent checkouts cannot
     * spend the same balance.
     */
    static async holdEscrow(tx: Tx, input: EscrowTransferInput) {
        const amount = roundMoney(input.amount);
        if (!Number.isFinite(amount) || amount <= 0) {
            throw new AppError(400, 'Invalid escrow amount', 'INVALID_AMOUNT');
        }

        const buyerWallet = await tx.wallet.findUnique({ where: { userId: input.buyerId } });
        if (!buyerWallet) {
            throw new AppError(
                402,
                'Wallet not found. Please fund your wallet before checking out.',
                'WALLET_MISSING'
            );
        }

        const debited = await tx.wallet.updateMany({
            where: { id: buyerWallet.id, balance: { gte: amount } },
            data: { balance: { decrement: amount } },
        });
        if (debited.count !== 1) {
            throw new AppError(
                402,
                'Insufficient wallet balance for escrow checkout. Please load funds.',
                'INSUFFICIENT_FUNDS'
            );
        }

        await tx.wallet.upsert({
            where: { userId: input.farmerId },
            create: { userId: input.farmerId, balance: 0, escrowBalance: amount },
            update: { escrowBalance: { increment: amount } },
        });

        await tx.transaction.create({
            data: {
                walletId: buyerWallet.id,
                amount,
                type: 'ESCROW_HOLD',
                status: 'COMPLETED',
                reference: input.orderId,
                description: input.description ?? 'Escrow hold',
            },
        });
    }

    /** Move held escrow into the farmer's available balance. */
    static async releaseEscrow(tx: Tx, input: EscrowTransferInput) {
        const amount = roundMoney(input.amount);
        if (!Number.isFinite(amount) || amount <= 0) {
            throw new AppError(400, 'Invalid escrow amount', 'INVALID_AMOUNT');
        }

        const farmerWallet = await tx.wallet.findUnique({ where: { userId: input.farmerId } });
        if (!farmerWallet) {
            throw conflict('Escrow funds are no longer available for this order');
        }

        // Conditional update: prevents a double release even if two requests race.
        const released = await tx.wallet.updateMany({
            where: { id: farmerWallet.id, escrowBalance: { gte: amount } },
            data: {
                escrowBalance: { decrement: amount },
                balance: { increment: amount },
            },
        });
        if (released.count !== 1) {
            throw conflict('Escrow funds are no longer available for this order');
        }

        await tx.transaction.create({
            data: {
                walletId: farmerWallet.id,
                amount,
                type: 'ESCROW_RELEASE',
                status: 'COMPLETED',
                reference: input.orderId,
                description: input.description ?? 'Escrow release',
            },
        });
    }

    /** Return held escrow to the buyer. */
    static async refundEscrow(tx: Tx, input: EscrowTransferInput) {
        const amount = roundMoney(input.amount);
        if (!Number.isFinite(amount) || amount <= 0) {
            throw new AppError(400, 'Invalid escrow amount', 'INVALID_AMOUNT');
        }

        const farmerWallet = await tx.wallet.findUnique({ where: { userId: input.farmerId } });
        if (!farmerWallet) {
            throw conflict('Escrow funds are no longer available for this order');
        }

        const released = await tx.wallet.updateMany({
            where: { id: farmerWallet.id, escrowBalance: { gte: amount } },
            data: { escrowBalance: { decrement: amount } },
        });
        if (released.count !== 1) {
            throw conflict('Escrow funds are no longer available for this order');
        }

        const buyerWallet = await tx.wallet.upsert({
            where: { userId: input.buyerId },
            create: { userId: input.buyerId, balance: amount, escrowBalance: 0 },
            update: { balance: { increment: amount } },
        });

        await tx.transaction.create({
            data: {
                walletId: buyerWallet.id,
                amount,
                type: 'REFUND',
                status: 'COMPLETED',
                reference: input.orderId,
                description: input.description ?? 'Escrow refund',
            },
        });
    }

    /**
     * Debit the user's balance and record a pending withdrawal. Actual payout is
     * handled out-of-band (MoMo/settlement), so the transaction starts PENDING.
     */
    static async requestWithdrawal(userId: string, amount: number, reference?: string) {
        const rounded = roundMoney(amount);
        if (!Number.isFinite(rounded) || rounded <= 0) {
            throw new AppError(400, 'Amount must be greater than 0', 'INVALID_AMOUNT');
        }

        return prisma.$transaction(async (tx) => {
            const wallet = await tx.wallet.findUnique({ where: { userId } });
            if (!wallet) {
                throw new AppError(404, 'Wallet not found', 'WALLET_MISSING');
            }

            const debited = await tx.wallet.updateMany({
                where: { id: wallet.id, balance: { gte: rounded } },
                data: { balance: { decrement: rounded } },
            });
            if (debited.count !== 1) {
                throw new AppError(402, 'Insufficient wallet balance', 'INSUFFICIENT_FUNDS');
            }

            const transaction = await tx.transaction.create({
                data: {
                    walletId: wallet.id,
                    amount: -rounded,
                    type: 'WITHDRAWAL',
                    status: 'PENDING',
                    reference: reference ?? `WDR-${Date.now()}`,
                    description: 'Withdrawal requested',
                },
            });

            const updatedWallet = await tx.wallet.findUnique({ where: { id: wallet.id } });
            return { wallet: updatedWallet, transaction };
        });
    }

    /** Demo-only wallet top-up. Callers must guard with `env.demoMode`. */
    static async simulateDeposit(userId: string, amount: number, reference?: string) {        const rounded = roundMoney(amount);
        if (!Number.isFinite(rounded) || rounded <= 0) {
            throw new AppError(400, 'Amount must be greater than 0', 'INVALID_AMOUNT');
        }

        const wallet = await prisma.wallet.upsert({
            where: { userId },
            create: { userId, balance: 0, escrowBalance: 0 },
            update: {},
        });
        if (!wallet) throw unauthorized('Wallet not found');

        const [updatedWallet] = await prisma.$transaction([
            prisma.wallet.update({
                where: { id: wallet.id },
                data: { balance: { increment: rounded } },
            }),
            prisma.transaction.create({
                data: {
                    walletId: wallet.id,
                    amount: rounded,
                    type: 'DEPOSIT',
                    status: 'COMPLETED',
                    reference: reference ?? `SIM-${Date.now()}`,
                    description: 'Simulated wallet funding (demo mode)',
                },
            }),
        ]);

        return updatedWallet;
    }
}

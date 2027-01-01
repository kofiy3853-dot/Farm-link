import { prisma } from '../../config/prisma.js';
import { badRequest, forbidden, notFound } from '../../utils/AppError.js';

const REQUEST_SELECT = {
    id: true,
    subject: true,
    message: true,
    status: true,
    responseNote: true,
    respondedAt: true,
    createdAt: true,
    updatedAt: true,
    requester: { select: { id: true, name: true, role: true, avatarUrl: true, region: true, district: true } },
    expert: { select: { id: true, name: true, role: true, avatarUrl: true, region: true, district: true, expertiseAreas: true } },
} as const;

const ALLOWED_STATUSES = new Set(['PENDING', 'ACCEPTED', 'DECLINED', 'COMPLETED', 'CANCELLED']);

export class AdviceService {
    static async createRequest(requesterId: string, input: { expertId: string; subject: string; message: string }) {
        if (requesterId === input.expertId) throw badRequest('You cannot request advice from your own account.');

        const expert = await prisma.user.findUnique({ where: { id: input.expertId }, select: { id: true, role: true } });
        if (!expert || expert.role !== 'EXPERT') throw notFound('Expert not found.');

        return prisma.adviceRequest.create({
            data: {
                requesterId,
                expertId: input.expertId,
                subject: input.subject.trim(),
                message: input.message.trim(),
                status: 'PENDING',
            },
            select: REQUEST_SELECT,
        });
    }

    static async listMine(userId: string) {
        return prisma.adviceRequest.findMany({
            where: { OR: [{ requesterId: userId }, { expertId: userId }] },
            select: REQUEST_SELECT,
            orderBy: { createdAt: 'desc' },
            take: 200,
        });
    }

    static async updateStatus(userId: string, requestId: string, status: string, responseNote?: string) {
        if (!ALLOWED_STATUSES.has(status)) throw badRequest('Invalid status.');

        const request = await prisma.adviceRequest.findUnique({
            where: { id: requestId },
            select: { id: true, requesterId: true, expertId: true, status: true },
        });
        if (!request) throw notFound('Advice request not found.');

        const isExpert = request.expertId === userId;
        const isRequester = request.requesterId === userId;
        if (!isExpert && !isRequester) throw forbidden('You do not have access to this request.');

        // Requester can only cancel their own pending/accepted request.
        if (isRequester && !isExpert) {
            if (status !== 'CANCELLED') throw forbidden('You can only cancel your own request.');
            if (!['PENDING', 'ACCEPTED'].includes(request.status)) throw badRequest('This request can no longer be cancelled.');
        }

        // Expert can accept/decline/complete.
        if (isExpert && !isRequester) {
            if (!['ACCEPTED', 'DECLINED', 'COMPLETED'].includes(status)) {
                throw forbidden('Experts can accept, decline, or mark requests as completed.');
            }
            if (status === 'ACCEPTED' && request.status !== 'PENDING') throw badRequest('Only pending requests can be accepted.');
            if (status === 'DECLINED' && request.status !== 'PENDING') throw badRequest('Only pending requests can be declined.');
            if (status === 'COMPLETED' && request.status !== 'ACCEPTED') throw badRequest('Only accepted requests can be marked completed.');
        }

        // If the same user is somehow both (should not happen), allow safe expert actions.
        if (isExpert && isRequester) {
            throw badRequest('Invalid request state.');
        }

        return prisma.adviceRequest.update({
            where: { id: requestId },
            data: {
                status,
                ...(responseNote !== undefined ? { responseNote: responseNote.trim() || null } : {}),
                ...((['ACCEPTED', 'DECLINED', 'COMPLETED'].includes(status)) ? { respondedAt: new Date() } : {}),
            },
            select: REQUEST_SELECT,
        });
    }
}

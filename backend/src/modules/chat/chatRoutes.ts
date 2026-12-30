import { Router } from 'express';
import { ChatController } from './chatController.js';
import { authenticate } from '../../middlewares/authMiddleware.js';
import { validateBody, validateParams } from '../../middlewares/validationMiddleware.js';
import {
    createChatSchema,
    objectIdParamsSchema,
    sendMessageSchema,
} from '../../utils/validators.js';

const router = Router();

router.use(authenticate);

router.get('/', ChatController.getChats);
router.post('/', validateBody(createChatSchema), ChatController.createChat);
router.get('/:id', validateParams(objectIdParamsSchema), ChatController.getChatById);
router.get('/:id/messages', validateParams(objectIdParamsSchema), ChatController.getMessages);
router.post(
    '/:id/messages',
    validateParams(objectIdParamsSchema),
    validateBody(sendMessageSchema),
    ChatController.sendMessage
);

export default router;

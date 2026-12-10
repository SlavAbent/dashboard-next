import type { Request, Response } from 'express';

import type { AuthenticatedRequest } from '../../shared/auth/session.ts';
import {
  type ChatAdminResolver,
  createChatAdminResolver,
  isChatRoomApprovalAuthority,
} from './chat.admin.ts';
import { ChatService } from './chat.service.ts';

export class ChatController {
  private readonly service: ChatService;
  private readonly isChatAdmin: ChatAdminResolver;
  private readonly canApproveRooms: ChatAdminResolver;

  constructor(
    service = new ChatService(),
    isChatAdmin: ChatAdminResolver = createChatAdminResolver([]),
    canApproveRooms: ChatAdminResolver = isChatRoomApprovalAuthority
  ) {
    this.service = service;
    this.isChatAdmin = isChatAdmin;
    this.canApproveRooms = canApproveRooms;
  }

  getRooms = async (req: Request, res: Response) => {
    res.json(
      await this.service.getRooms(userId(req), this.isChatAdmin(user(req)))
    );
  };

  getPermissions = (req: Request, res: Response) => {
    res.json({
      isChatAdmin: this.isChatAdmin(user(req)),
      canApproveRooms: this.canApproveRooms(user(req)),
    });
  };

  createRoom = async (req: Request, res: Response) => {
    res
      .status(201)
      .json(
        await this.service.createRoom(
          userId(req),
          req.body,
          this.isChatAdmin(user(req)),
          this.canApproveRooms(user(req))
        )
      );
  };

  reviewRoom = async (req: Request, res: Response) => {
    await this.service.reviewRoom(
      req.params.roomId,
      req.body,
      this.canApproveRooms(user(req))
    );
    res.sendStatus(204);
  };

  joinRoom = async (req: Request, res: Response) => {
    await this.service.joinRoom(
      userId(req),
      req.params.roomId,
      req.body,
      this.isChatAdmin(user(req))
    );
    res.sendStatus(204);
  };

  leaveRoom = async (req: Request, res: Response) => {
    await this.service.leaveRoom(userId(req), req.params.roomId);
    res.sendStatus(204);
  };

  renameRoom = async (req: Request, res: Response) => {
    res.json(
      await this.service.renameRoom(userId(req), req.params.roomId, req.body)
    );
  };

  deleteRoom = async (req: Request, res: Response) => {
    await this.service.deleteRoom(
      userId(req),
      req.params.roomId,
      this.isChatAdmin(user(req))
    );
    res.sendStatus(204);
  };

  getMessages = async (req: Request, res: Response) => {
    res.json(
      await this.service.getMessages(
        userId(req),
        req.params.roomId,
        this.isChatAdmin(user(req))
      )
    );
  };

  getRecentMessages = async (req: Request, res: Response) => {
    res.json(await this.service.getRecentMessages(userId(req)));
  };

  updateMessage = async (req: Request, res: Response) => {
    res.json(
      await this.service.updateMessage(
        userId(req),
        req.params.roomId,
        req.params.messageId,
        req.body
      )
    );
  };

  deleteMessage = async (req: Request, res: Response) => {
    await this.service.deleteMessage(
      userId(req),
      req.params.roomId,
      req.params.messageId
    );
    res.sendStatus(204);
  };
}

const userId = (req: Request) => (req as AuthenticatedRequest).user.id;
const user = (req: Request) => (req as AuthenticatedRequest).user;

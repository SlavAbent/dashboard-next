import type { Request, Response } from 'express';

import type { AuthenticatedRequest } from '../../shared/auth/session.ts';
import { ChatService } from './chat.service.ts';

export class ChatController {
  private readonly service: ChatService;

  constructor(service = new ChatService()) {
    this.service = service;
  }

  getRooms = async (req: Request, res: Response) => {
    res.json(await this.service.getRooms(userId(req)));
  };

  createRoom = async (req: Request, res: Response) => {
    res.status(201).json(await this.service.createRoom(userId(req), req.body));
  };

  joinRoom = async (req: Request, res: Response) => {
    await this.service.joinRoom(userId(req), req.params.roomId, req.body);
    res.sendStatus(204);
  };

  getMessages = async (req: Request, res: Response) => {
    res.json(await this.service.getMessages(userId(req), req.params.roomId));
  };

  getRecentMessages = async (req: Request, res: Response) => {
    res.json(await this.service.getRecentMessages(userId(req)));
  };
}

const userId = (req: Request) => (req as AuthenticatedRequest).user.id;

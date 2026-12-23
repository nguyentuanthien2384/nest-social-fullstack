import 'dotenv/config';
import {
  type AuthenticatedSocket,
  WsJwtGuard,
} from '@/auth/guards/ws-jwt.guard';
import { type UserData } from '@/auth/interfaces/jwt.interface';
import { CHAT_EVENTS, CHAT_ROOM } from '@/shared/constants/chat.constant';
import { CurrentUser } from '@/shared/decorators/current-user.decorator';
import { Logger, UseGuards } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { Namespace, Socket } from 'socket.io';
import {
  type SendMessagePayload,
  type JoinRoomPayload,
  SendNotificationPayload,
  type TypingPayload,
  type UserTypingEventPayload,
} from './interfaces/chat.interface';
import { ChatMapper } from './mappers/chat.mapper';
import { ChatService } from './chat.service';

const rawCorsOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
const wsCorsOrigin =
  rawCorsOrigin === '*'
    ? '*'
    : rawCorsOrigin
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);

@WebSocketGateway({
  namespace: '/chat', // Phân vùng namespace riêng cho Chat
  cors: {
    origin: wsCorsOrigin,
    credentials: true,
  },
})
@UseGuards(WsJwtGuard)
export class ChatGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(ChatGateway.name);
  private readonly onlineUsers = new Map<number, Set<string>>();

  constructor(private readonly chatService: ChatService) {}

  @WebSocketServer()
  server: Namespace;

  afterInit(server: Namespace) {
    this.logger.log(`🚀 ChatGateway [${server.name}] đã khởi tạo thành công!`);
  }

  handleConnection(client: Socket) {
    this.logger.log(`🟢 Client kết nối thành công: [ID: ${client.id}]`);
  }

  handleDisconnect(client: AuthenticatedSocket) {
    this.logger.warn(`🔴 Client ngắt kết nối: [ID: ${client.id}]`);

    const userId = client.data?.user?.userId;
    if (userId) {
      const socketIds = this.onlineUsers.get(userId);
      if (socketIds) {
        socketIds.delete(client.id);
        if (socketIds.size === 0) {
          this.onlineUsers.delete(userId);
          this.broadcastOnlineUsers();
        }
      }
    }
  }

  private markUserOnline(userId: number, socketId: string) {
    let socketIds = this.onlineUsers.get(userId);
    const wasOffline = !socketIds || socketIds.size === 0;
    if (!socketIds) {
      socketIds = new Set<string>();
      this.onlineUsers.set(userId, socketIds);
    }
    socketIds.add(socketId);

    if (wasOffline) {
      this.broadcastOnlineUsers();
    }
  }

  private broadcastOnlineUsers() {
    this.server.emit(
      CHAT_EVENTS.ONLINE_USERS,
      Array.from(this.onlineUsers.keys()),
    );
  }

  private emitTypingStatus(
    client: Socket,
    user: UserData,
    payload: TypingPayload,
    isTyping: boolean,
  ) {
    const targetRoom = payload.receiverId
      ? this.chatService.getConversationRoomId(user.userId, payload.receiverId)
      : payload.roomId;

    if (!targetRoom) return;

    if (!this.chatService.canAccessRoom(targetRoom, user.userId)) {
      throw new WsException('Bạn không có quyền truy cập phòng chat này!');
    }

    const typingEvent: UserTypingEventPayload = {
      userId: user.userId,
      email: user.email,
      name: user.email.split('@')[0],
      roomId: targetRoom,
      isTyping,
    };

    client.to(targetRoom).emit(CHAT_EVENTS.USER_TYPING, typingEvent);
  }

  @SubscribeMessage(CHAT_EVENTS.JOIN_ROOM)
  async handleJoinRoom(
    @MessageBody() payload: JoinRoomPayload,
    @ConnectedSocket() client: Socket,
    @CurrentUser() user: UserData,
  ) {
    const { roomId } = payload;

    if (!this.chatService.canAccessRoom(roomId, user.userId)) {
      throw new WsException('Bạn không có quyền tham gia phòng chat này!');
    }

    await client.join(roomId);

    this.logger.log(
      `📥 [${user.email}] (${client.id}) đã tham gia phòng: ${roomId}`,
    );

    client
      .to(roomId)
      .emit(CHAT_EVENTS.USER_JOINED, ChatMapper.toUserRoomEvent(user));

    return {
      status: 'success',
      message: `Bạn đã tham gia phòng ${roomId} thành công`,
      roomId,
    };
  }

  @SubscribeMessage(CHAT_EVENTS.LEAVE_ROOM)
  async handleLeaveRoom(
    @MessageBody() payload: JoinRoomPayload,
    @ConnectedSocket() client: Socket,
    @CurrentUser() user: UserData,
  ) {
    const { roomId } = payload;

    await client.leave(roomId);

    this.logger.log(
      `📤 [${user.email}] (${client.id}) đã rời khỏi phòng: ${roomId}`,
    );

    client
      .to(roomId)
      .emit(CHAT_EVENTS.USER_LEFT, ChatMapper.toUserRoomEvent(user));

    return {
      status: 'success',
      message: `Bạn đã rời phòng ${roomId}`,
      roomId,
    };
  }

  @SubscribeMessage(CHAT_EVENTS.SEND_ROOM_MESSAGE)
  async handleSendRoomMessage(
    @MessageBody() payload: SendMessagePayload,
    @CurrentUser() user: UserData,
  ) {
    if (
      !payload.receiverId &&
      payload.roomId &&
      !this.chatService.canAccessRoom(payload.roomId, user.userId)
    ) {
      throw new WsException('Bạn không có quyền gửi tin nhắn vào phòng này!');
    }

    const { targetRoom, broadcastPayload } =
      await this.chatService.processRoomMessage(user, payload);

    // Phát tán tin nhắn tới đúng phòng mục tiêu (Group Room hoặc Cuộc hội thoại 1-1)
    this.server
      .to(targetRoom)
      .emit(CHAT_EVENTS.NEW_ROOM_MESSAGE, broadcastPayload);

    this.logger.log(
      payload.receiverId
        ? `💬 [Direct Chat: ${targetRoom}] [${user.email}] -> User #${payload.receiverId}: ${payload.content}`
        : `💬 [Room: ${targetRoom}] [${user.email}]: ${payload.content}`,
    );

    return {
      status: 'sent',
      message: broadcastPayload,
    };
  }

  @SubscribeMessage(CHAT_EVENTS.TYPING_START)
  handleTypingStart(
    @MessageBody() payload: TypingPayload,
    @ConnectedSocket() client: Socket,
    @CurrentUser() user: UserData,
  ) {
    this.emitTypingStatus(client, user, payload, true);
  }

  @SubscribeMessage(CHAT_EVENTS.TYPING_STOP)
  handleTypingStop(
    @MessageBody() payload: TypingPayload,
    @ConnectedSocket() client: Socket,
    @CurrentUser() user: UserData,
  ) {
    this.emitTypingStatus(client, user, payload, false);
  }

  @SubscribeMessage(CHAT_EVENTS.GET_ONLINE_USERS)
  handleGetOnlineUsers(
    @ConnectedSocket() client: Socket,
    @CurrentUser() user: UserData,
  ) {
    this.markUserOnline(user.userId, client.id);
    return {
      onlineUserIds: Array.from(this.onlineUsers.keys()),
    };
  }

  @SubscribeMessage(CHAT_EVENTS.SUBSCRIBE_NOTIFICATIONS)
  async handleSubscribeNotifications(
    @ConnectedSocket() client: Socket,
    @CurrentUser() user: UserData,
  ) {
    const userRoom = `${CHAT_ROOM.USER_PREFIX}${user.userId}`;
    await client.join(userRoom);
    this.markUserOnline(user.userId, client.id);

    this.logger.log(
      `🔔 [${user.email}] (${client.id}) đã tham gia phòng thông báo: ${userRoom}`,
    );

    return {
      status: 'subscribed',
      room: userRoom,
      onlineUserIds: Array.from(this.onlineUsers.keys()),
    };
  }

  sendNotificationToUser(userId: number, payload: SendNotificationPayload) {
    const userRoom = `${CHAT_ROOM.USER_PREFIX}${userId}`;
    this.server.to(userRoom).emit(CHAT_EVENTS.NEW_NOTIFICATION, payload);
    this.logger.log(`🔔 Đã đẩy thông báo tới phòng người dùng [${userRoom}]`);
  }
}

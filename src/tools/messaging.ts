import { faker } from "@faker-js/faker";
import { store } from "../mock/store.js";
import type { Conversation, Message } from "../types/models.js";
import { generateConversation } from "../mock/generators.js";

export function sendMessage(input: {
  conversationId: string;
  senderId: string;
  text: string;
}): Message | { error: string } {
  const conv = store.getConversation(input.conversationId);
  if (!conv) return { error: `Conversation ${input.conversationId} not found` };
  if (!conv.participants.includes(input.senderId)) {
    return { error: "Sender is not a participant in this conversation" };
  }

  const message: Message = {
    id: faker.string.uuid(),
    conversationId: input.conversationId,
    senderId: input.senderId,
    text: input.text,
    sentAt: new Date().toISOString(),
  };

  conv.messages.push(message);
  conv.lastMessageAt = message.sentAt;

  return message;
}

export function startConversation(input: {
  senderId: string;
  recipientId: string;
  subject: string;
  initialMessage: string;
  bookingId?: string;
}): Conversation | { error: string } {
  if (!store.getUser(input.senderId)) return { error: `User ${input.senderId} not found` };
  if (!store.getUser(input.recipientId)) return { error: `User ${input.recipientId} not found` };

  const conv = generateConversation(input.senderId, input.recipientId, input.bookingId);
  conv.subject = input.subject;

  // Replace the auto-generated first message with the user's initialMessage
  if (conv.messages[0]) {
    conv.messages[0].text = input.initialMessage;
    conv.messages[0].senderId = input.senderId;
    conv.messages[0].sentAt = new Date().toISOString();
  }

  store.conversations.set(conv.id, conv);
  return conv;
}

export function getConversation(
  conversationId: string,
): Conversation | { error: string } {
  const conv = store.getConversation(conversationId);
  if (!conv) return { error: `Conversation ${conversationId} not found` };

  // Enrich with participant names
  const participantsMeta = conv.participants.map((pId) => {
    const user = store.getUser(pId);
    return user
      ? { userId: pId, displayName: user.displayName, photoUrl: user.photoUrl }
      : { userId: pId, displayName: "Unknown", photoUrl: "" };
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { ...conv, participantsMeta } as any;
}

export function listConversations(
  userId: string,
  page: number = 1,
  limit: number = 20,
) {
  if (!store.getUser(userId)) return { error: `User ${userId} not found` };

  const conversations = store.getConversationsForUser(userId);
  const total = conversations.length;
  const start = (page - 1) * limit;
  const paged = conversations.slice(start, start + limit);

  // Enrich with participant info (without full message bodies)
  const enriched = paged.map((conv) => {
    const otherId = conv.participants.find((p) => p !== userId);
    const otherUser = otherId ? store.getUser(otherId) : undefined;
    return {
      id: conv.id,
      subject: conv.subject,
      lastMessageAt: conv.lastMessageAt,
      messageCount: conv.messages.length,
      lastMessage: conv.messages[conv.messages.length - 1]?.text?.slice(0, 200) ?? "",
      otherParticipant: otherUser
        ? { userId: otherUser.id, displayName: otherUser.displayName, photoUrl: otherUser.photoUrl }
        : null,
      bookingId: conv.bookingId,
    };
  });

  return { data: enriched, total, page, limit, hasMore: start + limit < total };
}

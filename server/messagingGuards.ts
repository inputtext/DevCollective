/**
 * Authorization guard for message actions that accept both a message id and
 * a conversation id from the client. Both identifiers must match the same
 * non-deleted row; checking membership in the conversation alone is not enough.
 */
export async function messageIsActiveInConversation(
  db: any,
  messageId: string,
  conversationId: string,
): Promise<boolean> {
  if (!messageId || !conversationId) return false;
  const { data, error } = await db
    .from('devcollective_messages')
    .select('id')
    .eq('id', messageId)
    .eq('conversation_id', conversationId)
    .is('deleted_at', null)
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

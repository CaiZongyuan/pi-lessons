// Outer loop: wakes ONLY when the agent would otherwise stop cleanly
while (true) {
  let hasMoreToolCalls = true;

  // Inner loop: runs tool turns and drains high-priority Steering interjections
  while (hasMoreToolCalls || pendingMessages.length > 0) {
    if (lastCompletedTurn) {
      await config.prepareNextTurn?.(lastCompletedTurn); // e.g., auto-compaction
      if (pendingMessages.length === 0) {
        pendingMessages = (await config.getSteeringMessages?.()) || [];
      }
      await emit({ type: "turn_start" });
    }
    // Emit & append preparedMessages + pendingMessages
    await config.prepareRequest?.({ context, model, thinkingLevel }, signal);
    const assistantMsg = await streamAssistantResponse(...);
    // Execute toolCalls (parallel or sequential), collect toolResults
    // Poll steering queue again; if Steering arrived, stay in inner loop
    hasMoreToolCalls = toolCalls.length > 0;
  }

  // Inner loop finished cleanly: NOW poll Follow-up queue
  const followUp = (await config.getFollowUpMessages?.()) || [];
  if (followUp.length > 0) {
    pendingMessages = followUp;
    continue; // Re-enter inner loop for the next queued task
  }
  break;
}

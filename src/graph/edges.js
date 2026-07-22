/**
 * After searchChunksNode: if we found real content matches, go straight to answer.
 * Otherwise, we need to figure out what KIND of question this is.
 */
export function routeAfterSearch(state) {
    if (state.matches.length > 0) return 'generateVideoAnswerReturned';
    return 'classifyIntentReturned';
  }
  
  /**
   * After classifyIntentNode (only reached when no video chunks matched):
   * decide between agent-meta response and web search.
   */
  export function routeByIntent(state) {
    if (state.intent === 'agent_meta') return 'agentMeta';
    return 'scopeCheck';
  }
  
  export function routeByScope(state) {
    if (state.inScope) return 'webSearch';
    return 'outOfScope';
  }

  
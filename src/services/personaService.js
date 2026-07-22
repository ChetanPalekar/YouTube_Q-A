const AGENT_INTRO =
  "I'm an assistant that answers questions about YouTube videos you've uploaded. " +
  "Ask me anything about the content of your videos and I'll answer with timestamps " +
  "pointing to exactly where it's discussed. If I can't find something in your videos, " +
  "I'll search the web instead and let you know clearly when I've done that.";

export function getPersonaResponse() {
  return AGENT_INTRO;
}
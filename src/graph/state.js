import { Annotation } from '@langchain/langgraph';

export const GraphState = Annotation.Root({
    question: Annotation(),
    videoId: Annotation(),
    userId: Annotation(),
    intent: Annotation(),          // 'agent_meta' | 'video_question' | 'general_knowledge'
    matches: Annotation({          // raw Qdrant search results
        default: () => [],
    }),
    chunks: Annotation({           // full chunk rows from Postgres
        default: () => [],
    }),

    answer: Annotation(),
    source: Annotation(),          // 'agent' | 'video' | 'web'
    sources: Annotation({          // web search citation links, if any
        default: () => [],
    }),
    sessionSummary: Annotation(),
    searchQuestion: Annotation(),
    inScope: Annotation(),
});
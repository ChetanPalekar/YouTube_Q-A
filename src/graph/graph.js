import { StateGraph, START, END } from '@langchain/langgraph';
import { GraphState } from './state.js';
import {
  classifyIntentNode,
  agentMetaNode,
  searchChunksNode,
  generateVideoAnswerNode,
  webSearchNode,
  scopeCheckNode, 
  outOfScopeNode
} from './nodes.js';
import { routeAfterSearch, routeByIntent, routeByScope } from './edges.js';
import { contextualizeNode } from './nodes.js';

const graph = new StateGraph(GraphState);

// Register nodes — string name -> function
graph.addNode('classifyIntent', classifyIntentNode);
graph.addNode('agentMeta', agentMetaNode);
graph.addNode('searchChunks', searchChunksNode);
graph.addNode('generateVideoAnswer', generateVideoAnswerNode);
graph.addNode('webSearch', webSearchNode);
graph.addNode('scopeCheck', scopeCheckNode);
graph.addNode('outOfScope', outOfScopeNode);
graph.addNode('contextualize', contextualizeNode);


graph.addEdge(START, 'contextualize');
graph.addEdge('contextualize', 'searchChunks');

graph.addConditionalEdges('searchChunks', routeAfterSearch, {
    generateVideoAnswerReturned: 'generateVideoAnswer',
    classifyIntentReturned: 'classifyIntent', //left is return value of routeAfterSearch, right is the node name
});

graph.addConditionalEdges('classifyIntent', routeByIntent, {
    agentMeta: 'agentMeta',
    scopeCheck: 'scopeCheck',
  });
  
  graph.addConditionalEdges('scopeCheck', routeByScope, {
    webSearch: 'webSearch',
    outOfScope: 'outOfScope',
  });

graph.addEdge('agentMeta', END);
graph.addEdge('generateVideoAnswer', END);
graph.addEdge('webSearch', END);
graph.addEdge('outOfScope', END);

export const compiledGraph = graph.compile();
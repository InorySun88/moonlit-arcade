// Complete standalone regression and browser flags; existing imports still receive full story cases.
// Consumers needing only the earned assist save should use makeFujinoAssistCases instead.
import './check-story-actions.mjs'
import {runFujinoGuidance} from './test-fujino-guidance.mjs'
export const storyCases=await runFujinoGuidance()
const {checkDeadLetterReturn}=await import('./test-dead-letter-return.mjs')
for(const story of storyCases)checkDeadLetterReturn(story)

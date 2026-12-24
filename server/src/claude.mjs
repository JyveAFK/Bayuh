// The one place that talks to the Claude API.
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { Unusable } from './writer.mjs';

export function makeAsk({ model, client = new Anthropic(), log = () => {} }) {
  return async ({ system, prompt, schema, effort }) => {
    let reply;
    try {
      reply = await client.beta.messages.parse({
        model, max_tokens: 16000,
        // If a safety check wrongly declines a news story, another model answers instead.
        betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
        system: [{ type: 'text', text: system, cache_control: { type: 'ephemeral' } }],
        messages: [{ role: 'user', content: prompt }],
        output_config: { effort, format: betaZodOutputFormat(schema) },
      });
    } catch (e) {
      if (e instanceof Anthropic.APIError) throw e; // network, key or limit trouble: the next run tries again
      throw new Unusable(`The answer could not be read: ${e.message}`);
    }
    log(`${reply.model}: ${reply.usage.input_tokens + (reply.usage.cache_read_input_tokens ?? 0) + (reply.usage.cache_creation_input_tokens ?? 0)} tokens read, ${reply.usage.output_tokens} written`);
    if (reply.stop_reason !== 'end_turn' || !reply.parsed_output) throw new Unusable(`The AI gave no usable answer (${reply.stop_reason}).`);
    return reply.parsed_output;
  };
}

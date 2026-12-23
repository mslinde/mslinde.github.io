import "server-only";
import Anthropic from "@anthropic-ai/sdk";

// Server-only Claude client. Credentials come from the environment:
// ANTHROPIC_API_KEY on Vercel, or the `ant auth login` profile locally.
export const anthropic = new Anthropic();

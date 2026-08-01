import {
  createDirectus,
  rest,
  staticToken,
  type DirectusClient,
  type RestClient,
  type StaticTokenClient,
} from "@directus/sdk";
import type { Schema } from "./types";

export type RadioDirectusClient = DirectusClient<Schema> &
  RestClient<Schema> &
  StaticTokenClient<Schema>;

export interface CreateClientOptions {
  url: string;
  token: string;
  /**
   * Optional custom fetch — useful for injecting cache directives in Astro SSR.
   */
  fetch?: typeof fetch;
}

export function createRadioDirectusClient(
  options: CreateClientOptions,
): RadioDirectusClient {
  const client = createDirectus<Schema>(options.url, {
    globals: options.fetch ? { fetch: options.fetch } : undefined,
  })
    .with(rest())
    .with(staticToken(options.token));

  return client;
}

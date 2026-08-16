// Resource schemas. Michael Teixeira.
//
// One declaration per resource, shared by every route that writes it. Adding a
// field means editing one object here rather than hunting through handlers,
// and POST and PATCH cannot drift apart because they validate against the same
// definition — PATCH simply runs it in partial mode.
import type { Schema } from "@/lib/validation";

export const postSchema: Schema = {
  title: { type: "string", required: true, min: 1, max: 200 },
  // The author's *name*. The API resolves it to an Author record rather than
  // asking callers to know internal ids.
  author: { type: "string", required: true, min: 1, max: 120 },
  description: { type: "string", required: true, min: 1, max: 2000 },
  content: { type: "text", max: 20000 },
  link: { type: "url", required: true, max: 2000 },
  imageUrl: { type: "url", max: 2000 },
  category: { type: "string", max: 60 },
  feedId: { type: "uuid", required: true },
  guid: { type: "string", max: 200 },
};

export const feedSchema: Schema = {
  title: { type: "string", required: true, min: 1, max: 200 },
  description: { type: "string", required: true, min: 1, max: 2000 },
  link: { type: "url", required: true, max: 2000 },
  // BCP 47 codes are short; this is long enough for "en-au" and its relatives.
  language: { type: "string", max: 20 },
};

export const authorSchema: Schema = {
  name: { type: "string", required: true, min: 1, max: 120 },
  email: { type: "string", max: 200 },
};

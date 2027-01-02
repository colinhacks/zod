import type { TransformerTwoslashIndexOptions } from '@shikijs/twoslash';
import { type TwoslashTypesCache } from '@shikijs/twoslash/core';
import type { ShikiTransformer } from 'shiki';
/** A block's Twoslash result on disk, under `dir`, by a hash of its code. */
export declare function fileSystemTypesCache(dir: string): TwoslashTypesCache;
/** Shiki's Twoslash transformer, for ./rehype-code.ts, rendering its popups as ../components/twoslash.tsx's. */
export declare function transformerTwoslash(options?: TransformerTwoslashIndexOptions): ShikiTransformer;

import type { AiVendorAdapter } from './types';
import { dashscopeVendor } from './vendors/dashscope';
import { deepseekVendor } from './vendors/deepseek';
import { googleVendor } from './vendors/google';
import { groqVendor } from './vendors/groq';
import { heuristicVendor } from './vendors/heuristic';
import { minimaxVendor } from './vendors/minimax';
import { openaiVendor } from './vendors/openai';
import { openaiCompatibleVendor } from './vendors/openaiCompatible';
import { openrouterVendor } from './vendors/openrouter';
import { siliconflowVendor } from './vendors/siliconflow';
import { togetherVendor } from './vendors/together';
import { xaiVendor } from './vendors/xai';

export const AI_VENDORS: AiVendorAdapter[] = [
  openaiVendor,
  googleVendor,
  openrouterVendor,
  groqVendor,
  deepseekVendor,
  siliconflowVendor,
  togetherVendor,
  dashscopeVendor,
  xaiVendor,
  minimaxVendor,
  openaiCompatibleVendor,
  heuristicVendor
];

export function getVendor(id: AiVendorAdapter['id']): AiVendorAdapter | undefined {
  return AI_VENDORS.find((vendor) => vendor.id === id);
}

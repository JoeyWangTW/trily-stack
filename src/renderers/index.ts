import type { Renderer, VariantId } from "@/core/types";
import { layers } from "./layers";
import { label } from "./label";
import { kit } from "./kit";

export const renderers: Record<VariantId, Renderer> = { layers, label, kit };
export const rendererList: Renderer[] = [layers, label, kit];

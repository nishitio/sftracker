import { z } from 'zod';
import { objectId, campaignStatusEnum, RoleContext } from './shared';
import { dateFromISO } from './shared';

const base = z.object({
  title: z.string().min(1).max(200),
  brandName: z.string().min(1).max(200),
  description: z.string().max(5000).optional(),
  budgetCents: z.number().int().min(0).optional(),
  startDate: dateFromISO().optional(),
  endDate: dateFromISO().optional(),
  status: campaignStatusEnum.optional(),
});

export const createCampaignBase = base.extend({
  createdById: objectId(),
});

export function createCampaignSchemaFor(ctx: RoleContext) {
  if (ctx.role === 'ADMIN' || ctx.role === 'MANAGER') {
    return createCampaignBase;
  }
  return createCampaignBase.omit({ status: true, budgetCents: true });
}

export const updateCampaignBase = base.partial();

export function updateCampaignSchemaFor(ctx: RoleContext) {
  if (ctx.role === 'ADMIN' || ctx.role === 'MANAGER') {
    return updateCampaignBase;
  }
  return updateCampaignBase.omit({ status: true, budgetCents: true });
}

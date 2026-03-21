import { describe, it, expect } from 'vitest';
import {
  TIER_LIMITS,
  hasLLMAccess,
  hasEmailAgentAccess,
  getTierByPrice,
  type TierName,
} from '../../../lib/subscription/tiers';
import type { LLMProviderId } from '../../../lib/ai/providers/types';

describe('Subscription Tiers', () => {
  describe('TIER_LIMITS', () => {
    it('has 4 tiers defined', () => {
      const tiers = Object.keys(TIER_LIMITS);
      expect(tiers).toContain('FREE');
      expect(tiers).toContain('BASIC');
      expect(tiers).toContain('PRO');
      expect(tiers).toContain('ENTERPRISE');
      expect(tiers.length).toBe(4);
    });

    it('has correct pricing for each tier', () => {
      expect(TIER_LIMITS.FREE.price).toBe(0);
      expect(TIER_LIMITS.BASIC.price).toBe(19);
      expect(TIER_LIMITS.PRO.price).toBe(49);
      expect(TIER_LIMITS.ENTERPRISE.price).toBe(199);
    });

    it('has increasing website limits', () => {
      expect(TIER_LIMITS.FREE.maxWebsites).toBe(1);
      expect(TIER_LIMITS.BASIC.maxWebsites).toBe(5);
      expect(TIER_LIMITS.PRO.maxWebsites).toBe(20);
      expect(TIER_LIMITS.ENTERPRISE.maxWebsites).toBe(Infinity);
    });

    it('FREE tier has only OpenAI', () => {
      expect(TIER_LIMITS.FREE.llmProviders).toEqual(['openai']);
    });

    it('BASIC tier has OpenAI and Claude', () => {
      expect(TIER_LIMITS.BASIC.llmProviders).toContain('openai');
      expect(TIER_LIMITS.BASIC.llmProviders).toContain('claude');
      expect(TIER_LIMITS.BASIC.llmProviders.length).toBe(2);
    });

    it('PRO and ENTERPRISE tiers have all providers', () => {
      const allProviders: LLMProviderId[] = ['openai', 'claude', 'alibaba', 'minimax', 'google'];
      
      expect(TIER_LIMITS.PRO.llmProviders).toEqual(allProviders);
      expect(TIER_LIMITS.ENTERPRISE.llmProviders).toEqual(allProviders);
    });

    it('only PRO and ENTERPRISE have email agent', () => {
      expect(TIER_LIMITS.FREE.emailAgent).toBe(false);
      expect(TIER_LIMITS.BASIC.emailAgent).toBe(false);
      expect(TIER_LIMITS.PRO.emailAgent).toBe(true);
      expect(TIER_LIMITS.ENTERPRISE.emailAgent).toBe(true);
    });

    it('only ENTERPRISE has custom domain', () => {
      expect(TIER_LIMITS.FREE.customDomain).toBeFalsy();
      expect(TIER_LIMITS.BASIC.customDomain).toBeFalsy();
      expect(TIER_LIMITS.PRO.customDomain).toBeFalsy();
      expect(TIER_LIMITS.ENTERPRISE.customDomain).toBe(true);
    });
  });

  describe('hasLLMAccess', () => {
    it('FREE tier has access to OpenAI only', () => {
      expect(hasLLMAccess('FREE', 'openai')).toBe(true);
      expect(hasLLMAccess('FREE', 'claude')).toBe(false);
      expect(hasLLMAccess('FREE', 'alibaba')).toBe(false);
      expect(hasLLMAccess('FREE', 'minimax')).toBe(false);
      expect(hasLLMAccess('FREE', 'google')).toBe(false);
    });

    it('BASIC tier has access to OpenAI and Claude', () => {
      expect(hasLLMAccess('BASIC', 'openai')).toBe(true);
      expect(hasLLMAccess('BASIC', 'claude')).toBe(true);
      expect(hasLLMAccess('BASIC', 'alibaba')).toBe(false);
      expect(hasLLMAccess('BASIC', 'minimax')).toBe(false);
      expect(hasLLMAccess('BASIC', 'google')).toBe(false);
    });

    it('PRO tier has access to all providers', () => {
      expect(hasLLMAccess('PRO', 'openai')).toBe(true);
      expect(hasLLMAccess('PRO', 'claude')).toBe(true);
      expect(hasLLMAccess('PRO', 'alibaba')).toBe(true);
      expect(hasLLMAccess('PRO', 'minimax')).toBe(true);
      expect(hasLLMAccess('PRO', 'google')).toBe(true);
    });

    it('ENTERPRISE tier has access to all providers', () => {
      expect(hasLLMAccess('ENTERPRISE', 'openai')).toBe(true);
      expect(hasLLMAccess('ENTERPRISE', 'claude')).toBe(true);
      expect(hasLLMAccess('ENTERPRISE', 'alibaba')).toBe(true);
      expect(hasLLMAccess('ENTERPRISE', 'minimax')).toBe(true);
      expect(hasLLMAccess('ENTERPRISE', 'google')).toBe(true);
    });
  });

  describe('hasEmailAgentAccess', () => {
    it('returns false for FREE tier', () => {
      expect(hasEmailAgentAccess('FREE')).toBe(false);
    });

    it('returns false for BASIC tier', () => {
      expect(hasEmailAgentAccess('BASIC')).toBe(false);
    });

    it('returns true for PRO tier', () => {
      expect(hasEmailAgentAccess('PRO')).toBe(true);
    });

    it('returns true for ENTERPRISE tier', () => {
      expect(hasEmailAgentAccess('ENTERPRISE')).toBe(true);
    });
  });

  describe('getTierByPrice', () => {
    it('returns FREE for price 0', () => {
      expect(getTierByPrice(0)).toBe('FREE');
    });

    it('returns BASIC for price 19', () => {
      expect(getTierByPrice(19)).toBe('BASIC');
    });

    it('returns BASIC for price between 19 and 48', () => {
      expect(getTierByPrice(25)).toBe('BASIC');
      expect(getTierByPrice(30)).toBe('BASIC');
    });

    it('returns PRO for price 49', () => {
      expect(getTierByPrice(49)).toBe('PRO');
    });

    it('returns PRO for price between 49 and 198', () => {
      expect(getTierByPrice(50)).toBe('PRO');
      expect(getTierByPrice(100)).toBe('PRO');
      expect(getTierByPrice(150)).toBe('PRO');
    });

    it('returns ENTERPRISE for price 199 and above', () => {
      expect(getTierByPrice(199)).toBe('ENTERPRISE');
      expect(getTierByPrice(200)).toBe('ENTERPRISE');
      expect(getTierByPrice(500)).toBe('ENTERPRISE');
    });
  });
});
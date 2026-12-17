import crypto from 'crypto';
import { prisma, encryptText } from '../db';
import { getPlanByIdAsync, calculatePlanPricing } from './plans';
import { recordSecurityLog } from '../authSecurity';
import { awardOrderCredits } from '../rewards/rewardService';
import { activateOrRenewSubscription, calculateSubscriptionExpiry } from '../subscriptions/subscriptionEngine';
import { InventoryService } from '../inventory/inventoryService';
import { dispatchNotification } from '../notifications';
import { recordAuditEvent } from '../auditLogger';
import { ReferralEngine } from '../referrals/referralEngine';
import { generateProviderApiKey } from '../keyService';

export interface FulfillmentResult {
  success: boolean;
  orderId: string;
  internalOrderId: string;
  planId: string;
  tokenAllowance: string;
  apiKeyId?: string;
  displayKey?: string;
  rawKeySecret?: string;
  inventoryItemId?: string;
  subscriptionId?: string;
  isRenewal?: boolean;
  fulfillmentStatus?: string;
  alreadyFulfilled?: boolean;
  error?: string;
}

// Generate high-entropy customer production API key
function generateCustomerApiKey(): { rawKeySecret: string; keyPrefix: string; keyHash: string; displayKey: string } {
  const keyPrefix = 'ld_live_';
  const randomEntropy = crypto.randomBytes(24).toString('hex'); // 48 chars
  const rawKeySecret = `${keyPrefix}${randomEntropy}`;
  const keyHash = crypto.createHash('sha256').update(rawKeySecret).digest('hex');
  const displayKey = `${keyPrefix}${randomEntropy.substring(0, 6)}...${randomEntropy.substring(randomEntropy.length - 4)}`;
  return { rawKeySecret, keyPrefix, keyHash, displayKey };
}

/**
 * ============================================================================
 * ⚡ UNIVERSAL FULFILLMENT ENGINE — LIGHTNINGAPI.PRO
 * ============================================================================
 * Coordinates automatic key provisioning, inventory credential assignment,
 * subscription activation & extension, retry limits, and admin manual queues.
 */
export async function fulfillOrder(internalOrderId: string): Promise<FulfillmentResult> {
  try {
    const order = await prisma.order.findUnique({
      where: { internalOrderId },
      include: { user: true },
    });

    if (!order) {
      return { success: false, orderId: '', internalOrderId, planId: '', tokenAllowance: '0', error: 'Internal order not found.' };
    }

    // 1. Idempotency: One Order = One Fulfillment
    if (order.fulfillmentStatus === 'FULFILLED') {
      let displayKey = '';
      if (order.fulfilledApiKeyId) {
        const existingKey = await prisma.apiKey.findUnique({ where: { id: order.fulfilledApiKeyId } });
        displayKey = existingKey?.displayKey || '';
      }

      return {
        success: true,
        orderId: order.id,
        internalOrderId: order.internalOrderId,
        planId: order.planId,
        tokenAllowance: order.tokenQuantity.toString(),
        apiKeyId: order.fulfilledApiKeyId || undefined,
        displayKey,
        fulfillmentStatus: 'FULFILLED',
        alreadyFulfilled: true,
      };
    }

    // 2. Concurrency Lock: Transition to FULFILLMENT_PROCESSING atomically
    const lockUpdate = await prisma.order.updateMany({
      where: {
        id: order.id,
        fulfillmentStatus: { notIn: ['FULFILLED', 'FULFILLMENT_PROCESSING', 'PROCESSING'] },
      },
      data: {
        fulfillmentStatus: 'FULFILLMENT_PROCESSING',
        lastFulfillmentAttemptAt: new Date(),
        fulfillmentAttempts: { increment: 1 },
      },
    });

    if (lockUpdate.count === 0) {
      // Concurrency Lock: Another worker acquired the fulfillment lock or order is already fulfilled.
      // Wait for concurrent worker to complete to avoid duplicate key creation or race conditions.
      for (let i = 0; i < 20; i++) {
        await new Promise((r) => setTimeout(r, 250));
        const currentOrder = await prisma.order.findUnique({ where: { id: order.id } });
        if (currentOrder?.fulfillmentStatus === 'FULFILLED') {
          const existingKey = currentOrder.fulfilledApiKeyId
            ? await prisma.apiKey.findUnique({ where: { id: currentOrder.fulfilledApiKeyId } })
            : null;

          return {
            success: true,
            orderId: order.id,
            internalOrderId: order.internalOrderId,
            planId: order.planId,
            tokenAllowance: order.tokenQuantity.toString(),
            apiKeyId: currentOrder.fulfilledApiKeyId || undefined,
            displayKey: existingKey?.displayKey || '',
            fulfillmentStatus: 'FULFILLED',
            alreadyFulfilled: true,
          };
        }
      }

      // If after waiting it still hasn't completed, return status without duplicating work
      const finalCheck = await prisma.order.findUnique({ where: { id: order.id } });
      if (finalCheck?.fulfillmentStatus === 'FULFILLED') {
        const existingKey = finalCheck.fulfilledApiKeyId
          ? await prisma.apiKey.findUnique({ where: { id: finalCheck.fulfilledApiKeyId } })
          : null;
        return {
          success: true,
          orderId: order.id,
          internalOrderId: order.internalOrderId,
          planId: order.planId,
          tokenAllowance: order.tokenQuantity.toString(),
          apiKeyId: finalCheck.fulfilledApiKeyId || undefined,
          displayKey: existingKey?.displayKey || '',
          fulfillmentStatus: 'FULFILLED',
          alreadyFulfilled: true,
        };
      }

      return {
        success: true,
        orderId: order.id,
        internalOrderId: order.internalOrderId,
        planId: order.planId,
        tokenAllowance: order.tokenQuantity.toString(),
        fulfillmentStatus: finalCheck?.fulfillmentStatus || 'FULFILLMENT_PROCESSING',
        alreadyFulfilled: false,
        message: 'Order fulfillment is concurrently in progress by another worker.',
      };
    }

    // 3. Verify Payment Status (Must be CAPTURED or AUTHORIZED)
    if (order.paymentStatus !== 'CAPTURED' && order.paymentStatus !== 'AUTHORIZED') {
      await prisma.order.update({
        where: { id: order.id },
        data: { fulfillmentStatus: 'FULFILLMENT_PENDING' },
      });
      return {
        success: false,
        orderId: order.id,
        internalOrderId: order.internalOrderId,
        planId: order.planId,
        tokenAllowance: order.tokenQuantity.toString(),
        fulfillmentStatus: 'FULFILLMENT_PENDING',
        error: `Cannot fulfill order in payment status '${order.paymentStatus}'. Payment must be verified and captured.`,
      };
    }

    // 4. Server-Side Plan & Price Verification (DB-backed async lookup)
    // 4. Server-Side Plan & Price Verification (DB-backed async lookup with dynamic fallback)
    let plan = await getPlanByIdAsync(order.planId);
    if (!plan && order.planName) {
      plan = await getPlanByIdAsync(order.planName);
    }
    if (!plan && ((order as any).priceSource === 'ADMIN_NEGOTIATED' || (order as any).channel === 'WHATSAPP')) {
      plan = {
        id: order.planId || 'custom_negotiated',
        name: order.planName || 'Custom Product',
        displayName: order.planName || 'Custom Product',
        tokenAllowance: order.tokenQuantity || 5000000n,
        tokenDisplay: `${Number(order.tokenQuantity || 5000000n) / 1000000}M TOKENS`,
        windowHours: order.windowHours || 5,
        validityDays: 30,
        priceInr: order.amountInr,
        currency: order.currency || 'INR',
        featured: false,
        enabled: true,
        displayOrder: 1,
      };
    }

    if (!plan) {
      const isMaxRetries = (order.fulfillmentAttempts || 0) >= 3;
      const failureStatus = isMaxRetries ? 'MANUAL_REVIEW' : 'FULFILLMENT_FAILED';

      await prisma.order.update({
        where: { id: order.id },
        data: {
          fulfillmentStatus: failureStatus,
          failureReason: `Authoritative plan '${order.planId}' is disabled or not found.${isMaxRetries ? ' (Escalated to Manual Review after max retries)' : ''}`,
          ...(isMaxRetries && { slaPriority: 'URGENT' }),
        },
      });
      return {
        success: false,
        orderId: order.id,
        internalOrderId: order.internalOrderId,
        planId: order.planId,
        tokenAllowance: '0',
        fulfillmentStatus: failureStatus,
        error: `Plan '${order.planId}' is invalid or disabled.`,
      };
    }

    // 5. Verify Amount Integrity (Lock to negotiated amount if priceSource is ADMIN_NEGOTIATED)
    const billingPeriod = ((order as any).billingPeriod === 'yearly' ? 'yearly' : 'monthly') as 'monthly' | 'yearly';
    const pricing = calculatePlanPricing(plan, billingPeriod);
    const expectedBaseAmount = (order as any).priceSource === 'ADMIN_NEGOTIATED'
      ? order.amountInr
      : pricing.priceInr;
    const expectedAmount = (order as any).priceSource === 'ADMIN_NEGOTIATED'
      ? order.amountInr
      : Math.max(0, expectedBaseAmount - (order.discountAmountInr || 0) - (order.creditsRedeemed || 0));
    if (order.paidAmountInr !== null && order.paidAmountInr !== undefined && order.paidAmountInr < expectedAmount) {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: 'VERIFICATION_FAILED',
          fulfillmentStatus: 'MANUAL_REVIEW',
          failureReason: `Paid amount (₹${order.paidAmountInr}) is less than required plan price (₹${expectedAmount}).`,
        },
      });
      return {
        success: false,
        orderId: order.id,
        internalOrderId: order.internalOrderId,
        planId: order.planId,
        tokenAllowance: '0',
        fulfillmentStatus: 'MANUAL_REVIEW',
        error: `Payment amount mismatch. Expected ₹${expectedAmount}, received ₹${order.paidAmountInr}. Flagged for manual review.`,
      };
    }

    // 6. Branch Fulfillment by Product Fulfillment Type
    const fulfillmentType = (plan as any).fulfillmentType || 'AUTOMATIC';

    // MANUAL FULFILLMENT: Put in Admin Fulfillment Queue without failing payment
    if (fulfillmentType === 'MANUAL' || (plan as any).autoFulfillEnabled === false) {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          fulfillmentStatus: 'FULFILLMENT_PENDING',
          fulfillmentChannel: 'MANUAL',
          status: 'PAID',
        },
      });

      await dispatchNotification({
        event: 'FULFILLMENT_STARTED',
        userId: order.userId,
        title: `Order Received: ${plan.displayName}`,
        message: `Your payment was received. Our team is provisioning your ${plan.name} access.`,
        type: 'info',
      });

      return {
        success: true,
        orderId: order.id,
        internalOrderId: order.internalOrderId,
        planId: plan.id,
        tokenAllowance: order.tokenQuantity.toString(),
        fulfillmentStatus: 'FULFILLMENT_PENDING',
        alreadyFulfilled: false,
      };
    }

    // INVENTORY REQUIREMENT: Check and allocate inventory item
    let assignedInventoryItem: any = null;
    if ((plan as any).requiresInventory) {
      assignedInventoryItem = await InventoryService.assignInventoryItem(plan.id, order.id, order.userId);
      if (!assignedInventoryItem) {
        // Out of stock -> Do not fail payment, transition to MANUAL_REVIEW
        await prisma.order.update({
          where: { id: order.id },
          data: {
            fulfillmentStatus: 'MANUAL_REVIEW',
            failureReason: 'Out of stock - waiting for inventory restock',
            slaPriority: 'URGENT',
          },
        });

        await recordAuditEvent({
          eventType: 'INVENTORY_OUT_OF_STOCK',
          severity: 'HIGH',
          actorType: 'SYSTEM',
          customerId: order.userId,
          resourceType: 'ORDER',
          resourceId: order.id,
          action: 'ASSIGN_INVENTORY',
          result: 'FAILED',
          metadata: { planId: plan.id, internalOrderId },
        });

        return {
          success: false,
          orderId: order.id,
          internalOrderId: order.internalOrderId,
          planId: plan.id,
          tokenAllowance: '0',
          fulfillmentStatus: 'MANUAL_REVIEW',
          error: `Item is currently out of stock. Order flagged for manual review and fulfillment.`,
        };
      }
    }

    // 7. AUTOMATIC FULFILLMENT PROVISIONING: API Key + Token Ledger + Subscription
    const keyMaterial = await generateProviderApiKey({ isTrial: false });
    const { rawKeySecret, keyPrefix, keyHash, displayKey, providerId } = keyMaterial;
    const tokenAllowanceBigInt = plan.tokenAllowance;
    const durationDays = order.validityDays || pricing.validityDays || (billingPeriod === 'yearly' ? 365 : 30);
    const now = new Date();
    const initialCustomerExpiry = calculateSubscriptionExpiry(now, durationDays);

    let createdApiKey: any = null;

    // Multi-Provider & Multi-Plan Key Provisioning (Credit, Token Pack, Rolling Window)
    const isCreditPlan = plan.planType === 'credit' || (order.orderType === 'CREDIT_PACK') || (order.creditsPurchased && Number(order.creditsPurchased) > 0);
    const isTokenPack = plan.planType === 'token' || (order.orderType === 'TOKEN_PACK') || (order.tokensPurchased && Number(order.tokensPurchased) > 0);
    const isWindowPlan = !isCreditPlan && !isTokenPack;

    const retailMultiplier = Number(plan.retailMultiplier || plan.creditMultiplier || 7.0);
    const baseCreditAmount = isCreditPlan
      ? Number(plan.creditAmountUsd || order.creditsPurchased || ((Number(order.amountInr) * retailMultiplier) / 100))
      : 0;
    const bonusCreditAmount = Number(order.bonusCredits || plan.bonusCreditsUsd || 0);
    const totalCreditBalance = isCreditPlan ? baseCreditAmount + bonusCreditAmount : 0;
    const keyBillingType = isCreditPlan ? 'credit' : isTokenPack ? 'token' : 'window';
    const finalPurchasedTokens = isTokenPack
      ? BigInt(order.tokensPurchased || tokenAllowanceBigInt)
      : isCreditPlan ? 0n : tokenAllowanceBigInt;

    if (isCreditPlan || isTokenPack || tokenAllowanceBigInt > 0n || plan.windowHours > 0) {
      let keyProviderId = providerId;
      if (isCreditPlan || isTokenPack) {
        const scalemax = await prisma.vendorProvider.findFirst({
          where: { OR: [{ slug: 'scalemax' }, { name: { contains: 'scalemax', mode: 'insensitive' } }], status: { not: 'disabled' } },
        });
        if (scalemax) keyProviderId = scalemax.id;
      } else if (plan.planCategory === 'openai_max_rolling' || (plan.providerScope && plan.providerScope.toLowerCase().includes('codex'))) {
        const codexOrLotus = await prisma.vendorProvider.findFirst({
          where: {
            OR: [{ slug: 'opusmax_codex' }, { slug: 'lotusai' }, { name: { contains: 'codex', mode: 'insensitive' } }],
            status: { not: 'disabled' },
          },
        });
        if (codexOrLotus) keyProviderId = codexOrLotus.id;
      } else {
        const opusMax = await prisma.vendorProvider.findFirst({
          where: {
            OR: [{ slug: 'opus_max' }, { slug: 'opusmax' }, { name: { contains: 'opus', mode: 'insensitive' } }],
            status: { not: 'disabled' },
          },
        });
        if (opusMax) keyProviderId = opusMax.id;
      }

      createdApiKey = await prisma.apiKey.create({
        data: {
          user: order.userId ? { connect: { id: order.userId } } : undefined,
          provider: keyProviderId ? { connect: { id: keyProviderId } } : undefined,
          keyPrefix,
          keyHash,
          displayKey,
          keyEncrypted: encryptText(rawKeySecret),
          name: `${plan.displayName || plan.name} (${order.internalOrderId})`,
          plan: plan.displayName || plan.name,
          allowedModels: typeof (plan as any).allowedModels === 'object' ? JSON.stringify((plan as any).allowedModels) : ((plan as any).allowedModels || 'all'),
          allowedModelFamilies: (() => {
            let fams = (plan as any).allowedModelFamilies;
            if (!fams || fams === 'all') {
              const cat = plan.planCategory;
              if (cat === 'claude_tokens' || cat === 'claude_max_rolling') fams = ['claude'];
              else if (cat === 'openai_tokens' || cat === 'openai_max_rolling') fams = ['openai'];
              else if (cat === 'local_models_tokens') fams = ['local', 'deepseek', 'gemini', 'grok', 'glm', 'minimax', 'kimi', 'qwen'];
              else if (cat === 'claude_openai_credits') fams = ['claude', 'openai'];
            }
            return typeof fams === 'object' ? JSON.stringify(fams) : (fams || 'all');
          })(),
          type: 'production',
          status: 'active',
          billingType: keyBillingType,
          creditBalanceUsd: totalCreditBalance,
          purchasedTokens: finalPurchasedTokens,
          tokensUsed: 0n,
          tokensRemaining: finalPurchasedTokens,
          rateLimitRpm: plan.rateLimitRpm || 100,
          maxConcurrency: 5,
          expiresAt: initialCustomerExpiry,
        },
      });

      await prisma.tokenLedger.create({
        data: {
          userId: order.userId,
          apiKeyId: createdApiKey.id,
          amount: isCreditPlan ? BigInt(Math.floor(totalCreditBalance)) : finalPurchasedTokens,
          balanceAfter: isCreditPlan ? BigInt(Math.floor(totalCreditBalance)) : finalPurchasedTokens,
          type: 'PURCHASE',
          reference: order.internalOrderId,
          notes: isCreditPlan
            ? `Automated credit fulfillment for ${plan.displayName} ($${totalCreditBalance.toFixed(2)} USD API credits)`
            : `Automated fulfillment for ${plan.displayName}`,
        },
      });

      // Maintain separate immutable CustomerUsageCreditLedger and FinancialAccountingLedger
      if (isCreditPlan) {
        await prisma.customerUsageCreditLedger.create({
          data: {
            userId: order.userId,
            apiKeyId: createdApiKey.id,
            orderId: order.id,
            type: 'CREDITS_GRANTED',
            amount: baseCreditAmount,
            balanceBefore: 0,
            balanceAfter: baseCreditAmount,
            currency: 'USD',
            reference: order.internalOrderId,
            notes: `Purchased usage credits for ${plan.displayName}`,
            configVersion: (order as any).configVersion || (plan as any).configVersion || 1,
            pricingSnapshotJson: order.pricingSnapshotJson,
          },
        });

        if (bonusCreditAmount > 0) {
          await prisma.customerUsageCreditLedger.create({
            data: {
              userId: order.userId,
              apiKeyId: createdApiKey.id,
              orderId: order.id,
              type: 'PROMOTIONAL_BONUS',
              amount: bonusCreditAmount,
              balanceBefore: baseCreditAmount,
              balanceAfter: totalCreditBalance,
              currency: 'USD',
              reference: order.internalOrderId,
              notes: `Promotional bonus credits for ${plan.displayName}`,
              configVersion: (order as any).configVersion || (plan as any).configVersion || 1,
              pricingSnapshotJson: order.pricingSnapshotJson,
            },
          });
        }

        await prisma.financialAccountingLedger.create({
          data: {
            orderId: order.id,
            type: 'CUSTOMER_PAYMENT',
            grossRevenueInr: order.amountInr,
            grossRevenueUsd: order.currency === 'USD' ? order.amountInr : (order.amountInr / 86.5),
            processingFeeUsd: ((order.currency === 'USD' ? order.amountInr : order.amountInr / 86.5) * 0.025),
            cashExchangeRate: order.currency === 'USD' ? 1.0 : 86.5,
            reference: order.internalOrderId,
            notes: `Customer payment for ${plan.displayName}`,
          },
        });
      }
    }

    // 8. SUBSCRIPTION LIFECYCLE: Activate New or Extend Existing Subscription
    let subscriptionResult: any = null;
    const resolvedPlanCategory = (plan as any).planCategory || (order.planCategory) || (isCreditPlan ? 'claude_openai_credits' : isTokenPack ? 'claude_tokens' : 'claude_max_rolling');
    const subMetadata = JSON.stringify({
      planCategory: resolvedPlanCategory,
      billingType: keyBillingType,
      creditBalanceUsd: isCreditPlan ? totalCreditBalance : 0,
      tokenAllowance: isTokenPack ? finalPurchasedTokens.toString() : tokenAllowanceBigInt.toString(),
    });

    if ((plan as any).isSubscription !== false) {
      subscriptionResult = await activateOrRenewSubscription({
        userId: order.userId,
        planId: plan.id,
        planName: plan.name,
        orderId: order.id,
        apiKeyId: createdApiKey?.id,
        durationDays,
        billingPeriod,
        quotaLimit: isCreditPlan ? 0n : plan.tokenAllowance,
        quotaWindowHours: isCreditPlan ? 0 : plan.windowHours,
        existingSubscriptionId: order.subscriptionId || undefined,
        notes: `Fulfilled via ${order.internalOrderId} (${billingPeriod.toUpperCase()}, ${durationDays} days)`,
        metadata: subMetadata,
      });

      // Synchronize key expiry with subscription's authoritative expiry
      if (createdApiKey && subscriptionResult?.newExpiry) {
        await prisma.apiKey.update({
          where: { id: createdApiKey.id },
          data: { expiresAt: subscriptionResult.newExpiry },
        });
      }
    }

    // 9. Update Order to FULFILLED state
    await prisma.order.update({
      where: { id: order.id },
      data: {
        fulfillmentStatus: 'FULFILLED',
        fulfilledApiKeyId: createdApiKey?.id || null,
        fulfillmentChannel: (plan as any).requiresInventory ? 'INVENTORY' : 'API_KEY',
        fulfilledAt: new Date(),
        tokensCredited: true,
        status: 'PAID',
      },
    });

    // 10. Dispatch Customer Notification
    await dispatchNotification({
      event: subscriptionResult?.isRenewal ? 'RENEWAL_SUCCESSFUL' : 'SUBSCRIPTION_ACTIVATED',
      userId: order.userId,
      title: subscriptionResult?.isRenewal
        ? `⚡ Subscription Renewed: ${plan.displayName}`
        : `⚡ Subscription Activated: ${plan.displayName}`,
      message: subscriptionResult?.isRenewal
        ? `Your ${plan.name} subscription has been extended until ${subscriptionResult.newExpiry.toLocaleDateString()} (${durationDays} days validity).`
        : `Your ${plan.name} plan is now active until ${subscriptionResult?.newExpiry?.toLocaleDateString() || 'next period'} (${durationDays} days validity).`,
      type: 'success',
      metadata: {
        orderId: order.id,
        internalOrderId: order.internalOrderId,
        displayKey,
        subscriptionId: subscriptionResult?.subscription?.id,
      },
    });

    // 11. Authoritative Server-Side Lightning Credits Awarding (10% back, up to ₹500/transaction)
    try {
      const purchaseAmount = order.paidAmountInr ?? order.amountInr;
      await awardOrderCredits({
        userId: order.userId,
        orderId: order.id,
        purchaseAmount,
      });

      // 11b. Process Referral Reward for Referrer if Customer was Referred
      await ReferralEngine.processOrderReferralQualification({
        orderId: order.id,
        userId: order.userId,
        amountPaid: purchaseAmount,
        channel: order.channel || 'WEBSITE',
      });
    } catch (rewardErr: any) {
      console.error('[REWARD ISSUANCE ERROR]', rewardErr.message);
    }

    await recordSecurityLog({
      userId: order.userId,
      email: order.user.email,
      eventType: 'ORDER_FULFILLED_API_KEY_CREATED',
      metadata: {
        orderId: order.id,
        internalOrderId: order.internalOrderId,
        planId: plan.id,
        apiKeyId: createdApiKey?.id,
        subscriptionId: subscriptionResult?.subscription?.id,
      },
    });

    return {
      success: true,
      orderId: order.id,
      internalOrderId: order.internalOrderId,
      planId: plan.id,
      tokenAllowance: tokenAllowanceBigInt.toString(),
      apiKeyId: createdApiKey?.id,
      displayKey,
      rawKeySecret,
      inventoryItemId: assignedInventoryItem?.id,
      subscriptionId: subscriptionResult?.subscription?.id,
      isRenewal: subscriptionResult?.isRenewal || false,
      fulfillmentStatus: 'FULFILLED',
      alreadyFulfilled: false,
    };
  } catch (err: any) {
    console.error('[FULFILLMENT ERROR]', err.message);

    try {
      await prisma.order.update({
        where: { internalOrderId },
        data: {
          fulfillmentStatus: 'FULFILLMENT_FAILED',
          failureReason: `Fulfillment exception: ${err.message}`,
        },
      });
    } catch {}

    return {
      success: false,
      orderId: '',
      internalOrderId,
      planId: '',
      tokenAllowance: '0',
      fulfillmentStatus: 'FULFILLMENT_FAILED',
      error: `Fulfillment error: ${err.message}`,
    };
  }
}

/**
 * Retries a failed or retry-required fulfillment with exponential backoff & max attempt limit.
 * Moves to MANUAL_REVIEW if attempts exceed maxRetries.
 */
export async function retryOrderFulfillment(internalOrderId: string, adminId?: string, maxRetries: number = 3) {
  const order = await prisma.order.findUnique({
    where: { internalOrderId },
  });

  if (!order) {
    throw new Error(`Order ${internalOrderId} not found.`);
  }

  if (order.fulfillmentStatus === 'FULFILLED') {
    return { success: true, message: 'Order is already fulfilled.' };
  }

  if (order.fulfillmentAttempts >= maxRetries) {
    await prisma.order.update({
      where: { id: order.id },
      data: {
        fulfillmentStatus: 'MANUAL_REVIEW',
        failureReason: `Exceeded maximum retry attempts (${maxRetries}). Escalated for manual review.`,
        slaPriority: 'URGENT',
      },
    });

    await recordAuditEvent({
      eventType: 'FULFILLMENT_ESCALATED_MANUAL_REVIEW',
      severity: 'HIGH',
      actorType: adminId ? 'ADMIN' : 'SYSTEM',
      adminId,
      customerId: order.userId,
      resourceType: 'ORDER',
      resourceId: order.id,
      action: 'RETRY_FULFILLMENT',
      result: 'WARNING',
      metadata: { attempts: order.fulfillmentAttempts, internalOrderId },
    });

    return {
      success: false,
      status: 'MANUAL_REVIEW',
      message: `Max retries (${maxRetries}) reached. Order moved to Manual Review queue.`,
    };
  }

  const res = await fulfillOrder(internalOrderId);

  // If this attempt failed and reached maxRetries, escalate to MANUAL_REVIEW
  const fresh = await prisma.order.findUnique({ where: { id: order.id } });
  if (fresh && fresh.fulfillmentStatus === 'FULFILLMENT_FAILED' && fresh.fulfillmentAttempts >= maxRetries) {
    await prisma.order.update({
      where: { id: order.id },
      data: {
        fulfillmentStatus: 'MANUAL_REVIEW',
        failureReason: `${fresh.failureReason || 'Fulfillment failed'}. Escalated after reaching ${fresh.fulfillmentAttempts} attempts.`,
        slaPriority: 'URGENT',
      },
    });

    await recordAuditEvent({
      eventType: 'FULFILLMENT_ESCALATED_MANUAL_REVIEW',
      severity: 'HIGH',
      actorType: adminId ? 'ADMIN' : 'SYSTEM',
      adminId,
      customerId: order.userId,
      resourceType: 'ORDER',
      resourceId: order.id,
      action: 'RETRY_FULFILLMENT',
      result: 'WARNING',
      metadata: { attempts: fresh.fulfillmentAttempts, internalOrderId },
    });

    return {
      success: false,
      status: 'MANUAL_REVIEW',
      message: `Max retries (${maxRetries}) reached. Order moved to Manual Review queue.`,
    };
  }

  return res;
}

/**
 * Admin Action: Manually mark an order as FULFILLED with custom notes or assigned inventory
 */
export async function adminManualFulfill(params: {
  orderId: string;
  adminId: string;
  notes?: string;
  inventoryItemId?: string;
}) {
  const { orderId, adminId, notes, inventoryItemId } = params;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { user: true },
  });

  if (!order) {
    throw new Error(`Order ${orderId} not found.`);
  }

  const plan = await getPlanByIdAsync(order.planId);
  const now = new Date();

  // If inventory item specified, mark it ASSIGNED
  if (inventoryItemId) {
    await prisma.inventoryItem.update({
      where: { id: inventoryItemId },
      data: {
        status: 'ASSIGNED',
        assignedOrderId: order.id,
        assignedUserId: order.userId,
        usedAt: now,
      },
    });
  }

  // Activate or extend subscription
  let subResult: any = null;
  if (plan && (plan as any).isSubscription !== false) {
    subResult = await activateOrRenewSubscription({
      userId: order.userId,
      planId: plan.id,
      planName: plan.name,
      orderId: order.id,
      durationDays: (plan as any).durationDays || plan.validityDays || 30,
      existingSubscriptionId: order.subscriptionId || undefined,
      notes: `Admin manual fulfillment: ${notes || 'Manually fulfilled'}`,
    });
  }

  // Update order to FULFILLED
  const updatedOrder = await prisma.order.update({
    where: { id: order.id },
    data: {
      fulfillmentStatus: 'FULFILLED',
      fulfillmentNotes: notes || order.fulfillmentNotes,
      fulfilledAt: now,
      status: 'PAID',
    },
  });

  // Award credits if not yet credited
  try {
    const purchaseAmount = order.paidAmountInr ?? order.amountInr;
    await awardOrderCredits({
      userId: order.userId,
      orderId: order.id,
      purchaseAmount,
    });
  } catch {}

  // Dispatch customer notification
  await dispatchNotification({
    event: 'FULFILLMENT_COMPLETED',
    userId: order.userId,
    title: `Order Fulfilled: ${plan?.displayName || order.planName}`,
    message: `Your order ${order.internalOrderId} has been fulfilled.`,
    type: 'success',
  });

  await recordAuditEvent({
    eventType: 'ORDER_MANUALLY_FULFILLED',
    severity: 'INFO',
    actorType: 'ADMIN',
    adminId,
    customerId: order.userId,
    resourceType: 'ORDER',
    resourceId: order.id,
    action: 'ADMIN_MANUAL_FULFILL',
    result: 'SUCCESS',
    metadata: { notes, inventoryItemId, subscriptionId: subResult?.subscription?.id },
  });

  return { success: true, order: updatedOrder, subscription: subResult?.subscription };
}

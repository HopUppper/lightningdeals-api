import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { prisma, encryptText, decryptText } from './db';
import { generateToken, authenticateJwt, optionalAuthenticateJwt, requireVerifiedEmail, AuthRequest, hashPasswordScrypt, verifyPasswordScrypt } from './auth';
import { calculateKeyRollingWindow } from './window';
import { authLimiter, trialLimiter } from './rateLimit';
import { sendVerificationEmail, sendPasswordResetEmail, getEmailProviderStatus } from './email';
import {
  validateAndNormalizeEmail,
  validateEmailDomainMx,
  validatePhoneNumber,
  validatePasswordPolicy,
  generateCryptographicToken,
  generateSecureOtpCode,
  hashSecret,
  recordSecurityLog
} from './authSecurity';
import { extractClientIp, resolveIpLocation } from './geoService';
import { isDisposableOrBurnerEmail, getSubnetPrefix } from './antiAbuse';
import { generateProviderApiKey, generateRotatedKeyMaterial } from './keyService';
import { buildProviderRequest } from './providerAdapter';
import { resolveProviderCredential } from './providers/credentialResolver';
import { sanitizeErrorMessage, sanitizeModelResponse, getFriendlyModelName } from './gateway';
import { ReferralEngine } from './referrals/referralEngine';
import { isModelAuthorizedForKey } from './studioEntitlement';
import { reserveCustomerQuota, settleReservation, releaseReservation, isRollingPlan } from './accounting/tokenReservation';
import { calculateCustomerRollingWindow } from './accounting/customerAccounting';
import { resolveCustomerEntitlements } from './subscriptions/subscriptionEngine';
import { reconcileSubscriptionCycle, calculateKeyQuota } from './subscriptions/quotaReconciliationService';
import { invalidateKeyCache } from './cache/authCache';
import { computeFriendlyError, computeKeyResolution } from './friendlyErrors';

const router = Router();

// ============================================================================
// 1. ENTERPRISE REGISTRATION & EMAIL / PHONE VERIFICATION WORKFLOW
// ============================================================================

// GET /api/user/auth/email-health — Email Delivery Provider Health Check
router.get('/auth/email-health', async (req: Request, res: Response) => {
  const status = getEmailProviderStatus();
  res.json({ success: true, emailProvider: status });
});

// POST /api/user/auth/register — Enterprise Secure Registration Flow
router.post('/auth/register', authLimiter, async (req: Request, res: Response) => {
  const { name, email, password, phone, referralCode } = req.body;

  // 1. Syntactic Validation & Normalization
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: { type: 'invalid_request', message: 'Full Name is required.' } });
  }

  const emailCheck = validateAndNormalizeEmail(email);
  if (!emailCheck.isValid) {
    return res.status(400).json({ error: { type: 'invalid_email', message: emailCheck.error } });
  }
  const cleanEmail = emailCheck.email;

  // Domain MX Record Validation
  const domain = cleanEmail.split('@')[1];
  const mxCheck = await validateEmailDomainMx(domain);
  if (!mxCheck.isValid) {
    return res.status(400).json({ error: { type: 'invalid_email_domain', message: mxCheck.error } });
  }

  // Anti-Abuse: Reject disposable, burner, and temporary email domains
  const disposableCheck = await isDisposableOrBurnerEmail(cleanEmail);
  if (disposableCheck.isDisposable) {
    await recordSecurityLog({
      email: cleanEmail,
      req,
      eventType: 'DISPOSABLE_EMAIL_REGISTRATION_BLOCKED',
      metadata: { reason: disposableCheck.reason, domain },
    });
    return res.status(400).json({
      error: {
        type: 'disposable_email_rejected',
        message: disposableCheck.reason || 'Temporary, burner, or disposable email addresses are not permitted. Please use a permanent email address (such as Gmail, Outlook, iCloud, or custom corporate domain).',
      },
    });
  }

  let cleanPhone: string | null = null;
  if (phone) {
    const phoneCheck = validatePhoneNumber(phone);
    if (!phoneCheck.isValid) {
      return res.status(400).json({ error: { type: 'invalid_phone', message: phoneCheck.error } });
    }
    cleanPhone = phoneCheck.phone;
  }

  const passwordCheck = validatePasswordPolicy(password);
  if (!passwordCheck.isValid) {
    return res.status(400).json({ error: { type: 'weak_password', message: passwordCheck.error } });
  }

  try {
    // 2. Duplicate Account Check & Unverified Registration Handling
    const existingUser = await prisma.user.findUnique({ where: { email: cleanEmail } });
    
    if (existingUser) {
      // If user is already active & verified -> Reject registration with conflict
      if (existingUser.emailVerified || existingUser.status === 'active') {
        await recordSecurityLog({
          email: cleanEmail,
          req,
          eventType: 'REGISTER_DUPLICATE_ATTEMPT',
          metadata: { reason: 'Email already verified and active' },
        });
        return res.status(409).json({ error: { type: 'duplicate_account', message: 'An account with this email address already exists. Please sign in.' } });
      }

      // If user exists but is UNVERIFIED -> Re-use account record and send fresh verification challenge
      const { rawToken, tokenHash } = generateCryptographicToken();
      const { rawOtp, otpHash } = generateSecureOtpCode();
      const tokenExpiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

      // Store new token in DB
      await prisma.emailVerificationToken.create({
        data: {
          userId: existingUser.id,
          email: existingUser.email,
          tokenHash,
          expiresAt: tokenExpiresAt,
        },
      });

      // Send Real Transactional Verification Email
      const sendResult = await sendVerificationEmail({
        email: existingUser.email,
        name: existingUser.name,
        rawToken,
        otpCode: rawOtp,
      });

      if (!sendResult.success) {
        return res.status(502).json({
          error: {
            type: 'email_send_failed',
            message: 'Failed to deliver verification email via transactional gateway. Please verify your email address and try again.',
          },
        });
      }

      return res.status(200).json({
        success: true,
        message: `Verification challenge issued! A verification email has been sent to ${existingUser.email}. Please verify within 15 minutes.`,
        email: existingUser.email,
        status: 'PENDING_EMAIL_VERIFICATION',
      });
    }

    // 3. Resolve Client Origin & Geolocation
    const clientIp = extractClientIp(req);
    const geo = resolveIpLocation(clientIp, req);

    // 4. Create Pending User Record (emailVerified = false, status = 'unverified')
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: cleanEmail,
        phone: cleanPhone,
        passwordHash: hashPasswordScrypt(password),
        role: 'user',
        emailVerified: false,
        phoneVerified: false,
        status: 'unverified',
        registrationIp: clientIp,
        lastLoginIp: clientIp,
        city: geo.city,
        region: geo.region,
        country: geo.country,
        countryCode: geo.countryCode,
        timezone: geo.timezone,
        userAgent: geo.userAgent,
        referralCode: ReferralEngine.generateCode(),
      },
    });

    // 4b. Attribute Referral if registered via referral link or code
    const refCodeToAttribute = referralCode || (req as any).cookies?.ld_ref || req.headers['x-referral-code'];
    if (refCodeToAttribute && typeof refCodeToAttribute === 'string' && refCodeToAttribute.trim()) {
      try {
        await ReferralEngine.attributeReferral({
          customerId: user.id,
          referralCode: refCodeToAttribute.trim(),
          source: 'DIRECT_LINK',
          ipAddress: clientIp,
          userAgent: geo.userAgent,
        });
      } catch (refErr: any) {
        console.warn('[REGISTRATION REFERRAL ATTRIBUTION NOTICE]', refErr.message);
      }
    }

    // 4. Generate Cryptographic Link Token & 6-Digit Code (15-min Expiration)
    const { rawToken, tokenHash } = generateCryptographicToken();
    const { rawOtp, otpHash } = generateSecureOtpCode();
    const tokenExpiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    // Store tokenHash & otpHash in database
    await prisma.emailVerificationToken.create({
      data: {
        userId: user.id,
        email: user.email,
        tokenHash,
        expiresAt: tokenExpiresAt,
      },
    });

    // 5. Send Real Transactional Verification Email
    const sendResult = await sendVerificationEmail({
      email: user.email,
      name: user.name,
      rawToken,
      otpCode: rawOtp,
    });

    if (!sendResult.success) {
      await prisma.emailVerificationToken.deleteMany({ where: { userId: user.id } });
      await prisma.user.delete({ where: { id: user.id } });

      await recordSecurityLog({
        userId: user.id,
        email: user.email,
        req,
        eventType: 'EMAIL_DELIVERY_FAILED',
        metadata: { error: sendResult.error },
      });

      return res.status(502).json({
        error: {
          type: 'email_send_failed',
          message: sendResult.error || 'Unable to deliver verification email. Account creation was cancelled.',
        },
      });
    }

    await recordSecurityLog({
      userId: user.id,
      email: user.email,
      req,
      eventType: 'REGISTER_PENDING_EMAIL',
      metadata: { expiresAt: tokenExpiresAt, providerUsed: sendResult.providerUsed },
    });

    // Response strictly hides verification tokens from client API responses
    res.status(201).json({
      success: true,
      message: `Account created successfully! We sent a verification email to ${user.email}. Please verify within 15 minutes.`,
      email: user.email,
      status: 'PENDING_EMAIL_VERIFICATION',
    });
  } catch (err: any) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: { type: 'duplicate_account', message: 'An account with this email address already exists. Please sign in.' } });
    }
    res.status(500).json({ error: { type: 'server_error', message: err.message } });
  }
});

// POST /api/user/auth/verify-email — Verify Email with Token Link or 6-Digit Code
router.post('/auth/verify-email', async (req: Request, res: Response) => {
  const { token, code, email } = req.body;
  
  if (!token && (!code || !email)) {
    return res.status(400).json({ error: { type: 'invalid_request', message: 'Verification link token or 6-digit code with email is required.' } });
  }

  try {
    let record: any = null;

    if (token && typeof token === 'string') {
      const tokenHash = hashSecret(token.trim());
      record = await prisma.emailVerificationToken.findUnique({
        where: { tokenHash },
        include: { user: true },
      });
    } else if (code && email) {
      const cleanEmail = email.trim().toLowerCase();
      const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
      if (!user) {
        return res.status(400).json({ error: { type: 'invalid_code', message: 'No account found matching this email address.' } });
      }

      record = await prisma.emailVerificationToken.findFirst({
        where: { userId: user.id, usedAt: null },
        orderBy: { createdAt: 'desc' },
        include: { user: true },
      });

      if (record) {
        // Increment attempt counter for brute-force protection
        await prisma.emailVerificationToken.update({
          where: { id: record.id },
          data: { attempts: record.attempts + 1 },
        });

        if (record.attempts >= 5) {
          return res.status(429).json({ error: { type: 'too_many_attempts', message: 'Maximum verification attempts exceeded. Please request a new verification email.' } });
        }
      }
    }

    if (!record) {
      return res.status(400).json({ error: { type: 'invalid_token', message: 'Invalid or expired verification challenge.' } });
    }

    if (record.usedAt) {
      return res.status(400).json({ error: { type: 'token_used', message: 'This verification link has already been used. Please sign in.' } });
    }

    if (record.expiresAt < new Date()) {
      return res.status(400).json({ error: { type: 'token_expired', message: 'Verification code has expired. Please request a new verification email.' } });
    }

    // Mark email as verified & activate account atomically in a single transaction
    const user = record.user;
    await prisma.$transaction([
      prisma.emailVerificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      prisma.user.update({
        where: { id: user.id },
        data: {
          emailVerified: true,
          emailVerifiedAt: new Date(),
          status: 'active',
        },
      }),
    ]);

    await recordSecurityLog({
      userId: user.id,
      email: user.email,
      req,
      eventType: 'EMAIL_VERIFIED_ACTIVATED',
    });

    // Create session for auto-login after verification
    const jwtToken = generateToken({ id: user.id, email: user.email, role: user.role });
    const sessionTokenHash = hashSecret(jwtToken);
    const ipAddress = (req.headers['x-forwarded-for'] as string || req.socket.remoteAddress || req.ip || '').split(',')[0].trim();
    const userAgent = (req.headers['user-agent'] || 'Unknown Device').substring(0, 150);

    await prisma.userSession.create({
      data: {
        userId: user.id,
        sessionTokenHash,
        ipAddress,
        userAgent,
        device: `${userAgent.includes('Mobile') ? 'Mobile' : 'Desktop'} Browser`,
        expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
      },
    });

    res.clearCookie('ld_token');
    res.clearCookie('ld_admin_token');

    res.json({
      success: true,
      message: 'Email address verified successfully! Your account is now fully active.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        emailVerified: true,
        status: 'active',
      },
      token: jwtToken,
    });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// POST /api/user/auth/forgot-password — Initiate Password Reset via Email OTP / Token Link
router.post('/auth/forgot-password', authLimiter, async (req: Request, res: Response) => {
  const { email } = req.body;
  const emailCheck = validateAndNormalizeEmail(email);
  if (!emailCheck.isValid) {
    return res.status(400).json({ error: { type: 'invalid_email', message: emailCheck.error } });
  }
  const cleanEmail = emailCheck.email;

  const genericResponse = {
    success: true,
    message: `If an account with ${cleanEmail} exists, a secure password reset link and 6-digit code have been sent to your email address.`,
  };

  try {
    const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (!user) {
      return res.json(genericResponse);
    }

    // Invalidate any older unused password reset tokens for this user
    await prisma.passwordResetToken.updateMany({
      where: { userId: user.id, usedAt: null },
      data: { usedAt: new Date() },
    });

    // Generate Cryptographic Token & 6-Digit Code
    const { rawToken, tokenHash } = generateCryptographicToken();
    const { rawOtp, otpHash } = generateSecureOtpCode();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

    // Store in PasswordResetToken table with both tokenHash and otpHash
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        email: user.email,
        tokenHash,
        otpHash,
        expiresAt,
      },
    });

    // Automatically unlock account temporarily so password reset can succeed
    if (user.lockedUntil || user.failedLoginAttempts > 0) {
      await prisma.user.update({
        where: { id: user.id },
        data: { failedLoginAttempts: 0, lockedUntil: null },
      });
    }

    // Send Real Transactional Reset Email
    const emailResult = await sendPasswordResetEmail({
      email: user.email,
      name: user.name,
      rawToken,
      otpCode: rawOtp,
    });

    if (!emailResult.success && process.env.NODE_ENV === 'production') {
      console.error('[FORGOT-PASSWORD] Email delivery failed:', emailResult.error);
      return res.status(503).json({
        error: {
          type: 'email_delivery_failed',
          message: emailResult.error || 'Email delivery failed. Please verify your mail settings or contact support.',
        },
      });
    }

    await recordSecurityLog({
      userId: user.id,
      email: user.email,
      req,
      eventType: 'PASSWORD_RESET_REQUESTED',
      metadata: { expiresAt, providerUsed: emailResult.providerUsed },
    });

    res.json(genericResponse);
  } catch (err: any) {
    console.error('[FORGOT-PASSWORD ERROR]', err);
    res.status(500).json({ error: { message: err.message } });
  }
});

// POST /api/user/auth/reset-password — Confirm Password Reset & Issue New Session
router.post('/auth/reset-password', async (req: Request, res: Response) => {
  const { token, code, email, newPassword } = req.body;

  if (!newPassword || typeof newPassword !== 'string') {
    return res.status(400).json({ error: { type: 'invalid_password', message: 'New password is required.' } });
  }

  const passwordPolicy = validatePasswordPolicy(newPassword);
  if (!passwordPolicy.isValid) {
    return res.status(400).json({ error: { type: 'weak_password', message: passwordPolicy.error } });
  }

  try {
    let record: any = null;

    if (token && typeof token === 'string' && token.trim().length > 0) {
      const tokenHash = hashSecret(token.trim());
      record = await prisma.passwordResetToken.findFirst({
        where: {
          tokenHash,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        include: { user: true },
      });
    } else if (code && email) {
      const cleanEmail = email.trim().toLowerCase();
      const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
      if (user) {
        const candidateOtpHash = hashSecret(code.trim());
        record = await prisma.passwordResetToken.findFirst({
          where: {
            userId: user.id,
            otpHash: candidateOtpHash,
            usedAt: null,
            expiresAt: { gt: new Date() },
          },
          orderBy: { createdAt: 'desc' },
          include: { user: true },
        });
      }
    }

    if (!record || record.usedAt || record.expiresAt < new Date()) {
      return res.status(400).json({
        error: {
          type: 'invalid_token',
          message: 'The password reset link or 6-digit code is invalid or has expired. Please request a new password reset.',
        },
      });
    }

    const user = record.user;
    const newPasswordHash = hashPasswordScrypt(newPassword);

    // Update password, unlock account, revoke prior tokens and sessions atomically
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash: newPasswordHash,
          failedLoginAttempts: 0,
          lockedUntil: null,
          emailVerified: true,
          status: 'active',
          passwordChangedAt: new Date(),
        },
      }),
      prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      }),
      prisma.userSession.updateMany({
        where: { userId: user.id },
        data: { isRevoked: true },
      }),
    ]);

    // Issue new authenticated JWT token so user is logged in automatically
    const jwtToken = generateToken({ id: user.id, email: user.email, role: user.role });

    await recordSecurityLog({
      userId: user.id,
      email: user.email,
      req,
      eventType: 'PASSWORD_RESET_COMPLETED',
    });

    res.json({
      success: true,
      message: 'Password reset successfully! Your account is now active.',
      token: jwtToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        emailVerified: true,
        status: 'active',
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// POST /api/user/auth/login-with-code — Instant 1-Time 6-Digit Code Authentication
router.post('/auth/login-with-code', authLimiter, async (req: Request, res: Response) => {
  const { email, code } = req.body;

  if (!email || typeof email !== 'string') {
    return res.status(400).json({ error: { type: 'invalid_email', message: 'Email address is required.' } });
  }

  const cleanCode = typeof code === 'string' ? code.trim().replace(/\s+/g, '') : '';
  if (!cleanCode || cleanCode.length !== 6) {
    return res.status(400).json({ error: { type: 'invalid_code', message: 'Please enter a valid 6-digit verification code.' } });
  }

  const cleanEmail = email.trim().toLowerCase();

  try {
    const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (!user) {
      return res.status(400).json({
        error: {
          type: 'invalid_code',
          message: 'The 6-digit code is invalid or has expired. Please request a new code.',
        },
      });
    }

    const candidateOtpHash = hashSecret(cleanCode);
    const record = await prisma.passwordResetToken.findFirst({
      where: {
        userId: user.id,
        otpHash: candidateOtpHash,
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
      include: { user: true },
    });

    if (!record) {
      return res.status(400).json({
        error: {
          type: 'invalid_code',
          message: 'The 6-digit code is invalid or has expired. Please request a new code.',
        },
      });
    }

    // Mark token as used, unlock account, set active
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: 0,
          lockedUntil: null,
          emailVerified: true,
          status: 'active',
        },
      }),
      prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
    ]);

    // Issue fresh JWT session
    const jwtToken = generateToken({ id: user.id, email: user.email, role: user.role });

    await recordSecurityLog({
      userId: user.id,
      email: user.email,
      req,
      eventType: 'OTP_LOGIN_COMPLETED',
    });

    res.json({
      success: true,
      message: 'Successfully authenticated with 1-time code.',
      token: jwtToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        emailVerified: true,
        status: 'active',
      },
    });
  } catch (err: any) {
    console.error('[LOGIN-WITH-CODE ERROR]', err);
    res.status(500).json({ error: { message: err.message } });
  }
});

// POST /api/user/auth/resend-verification — Resend Verification Email (60s Cooldown Enforced)
router.post('/auth/resend-verification', authLimiter, async (req: Request, res: Response) => {
  const { email } = req.body;
  const emailCheck = validateAndNormalizeEmail(email);
  if (!emailCheck.isValid) {
    return res.status(400).json({ error: { type: 'invalid_email', message: emailCheck.error } });
  }
  const cleanEmail = emailCheck.email;

  try {
    const user = await prisma.user.findUnique({ where: { email: cleanEmail } });

    // Prevent account enumeration with generic success message
    const genericMsg = {
      success: true,
      message: `If an unverified account with ${cleanEmail} exists, a new verification email has been sent.`,
    };

    if (!user || user.emailVerified || user.status === 'active') {
      return res.json(genericMsg);
    }

    // Rate Limit Resends (60-Second Cooldown)
    const recentToken = await prisma.emailVerificationToken.findFirst({
      where: { userId: user.id, usedAt: null },
      orderBy: { createdAt: 'desc' },
    });

    if (recentToken && (Date.now() - new Date(recentToken.lastSentAt).getTime()) < 60000) {
      const waitSeconds = Math.ceil((60000 - (Date.now() - new Date(recentToken.lastSentAt).getTime())) / 1000);
      return res.status(429).json({
        error: {
          type: 'rate_limited',
          message: `Please wait ${waitSeconds} second(s) before requesting another verification email.`,
          waitSeconds,
        },
      });
    }

    const { rawToken, tokenHash } = generateCryptographicToken();
    const { rawOtp, otpHash } = generateSecureOtpCode();
    const tokenExpiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15-minute expiration

    await prisma.emailVerificationToken.create({
      data: {
        userId: user.id,
        email: user.email,
        tokenHash,
        expiresAt: tokenExpiresAt,
        resendCount: (recentToken?.resendCount || 0) + 1,
      },
    });

    // Send Real Verification Email
    const sendResult = await sendVerificationEmail({
      email: user.email,
      name: user.name,
      rawToken,
      otpCode: rawOtp,
    });

    if (!sendResult.success) {
      return res.status(502).json({
        error: {
          type: 'email_send_failed',
          message: 'Failed to deliver verification email. Please verify your address and try again.',
        },
      });
    }

    await recordSecurityLog({
      userId: user.id,
      email: user.email,
      req,
      eventType: 'EMAIL_VERIFICATION_RESENT',
      metadata: { resendCount: (recentToken?.resendCount || 0) + 1 },
    });

    res.json(genericMsg);
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// POST /api/user/auth/verify-phone-otp — Confirm Phone OTP Code
router.post('/auth/verify-phone-otp', async (req: Request, res: Response) => {
  const { phone, otp } = req.body;
  if (!phone || !otp) {
    return res.status(400).json({ error: { message: 'Phone number and OTP code are required.' } });
  }

  const phoneCheck = validatePhoneNumber(phone);
  if (!phoneCheck.isValid) {
    return res.status(400).json({ error: { message: phoneCheck.error } });
  }

  try {
    const otpHash = hashSecret(otp.trim());
    const record = await prisma.phoneOtpCode.findFirst({
      where: {
        phone: phoneCheck.phone,
        usedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!record) {
      return res.status(400).json({ error: { message: 'No pending OTP verification found for this phone number.' } });
    }

    if (record.expiresAt < new Date()) {
      return res.status(400).json({ error: { message: 'OTP code has expired. Please request a new OTP.' } });
    }

    if (record.attempts >= 3) {
      return res.status(400).json({ error: { message: 'Maximum OTP attempts exceeded. Please request a new OTP.' } });
    }

    if (record.otpHash !== otpHash) {
      await prisma.phoneOtpCode.update({
        where: { id: record.id },
        data: { attempts: record.attempts + 1 },
      });
      return res.status(400).json({ error: { message: 'Invalid OTP code. Please check and try again.' } });
    }

    await prisma.$transaction([
      prisma.phoneOtpCode.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      prisma.user.update({
        where: { id: record.userId },
        data: {
          phoneVerified: true,
          phoneVerifiedAt: new Date(),
        },
      }),
    ]);

    await recordSecurityLog({
      userId: record.userId,
      req,
      eventType: 'PHONE_VERIFIED',
    });

    res.json({ success: true, message: 'Phone number verified successfully!' });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// ============================================================================
// 2. HARDENED LOGIN & SESSION MANAGEMENT
// ============================================================================

// POST /api/user/auth/login — Secure Login Endpoint
router.post('/auth/login', authLimiter, async (req: Request, res: Response) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: { message: 'Email and password are required.' } });
  }

  const cleanEmail = email.trim().toLowerCase();
  const ipAddress = (req.headers['x-forwarded-for'] as string || req.socket.remoteAddress || req.ip || '').split(',')[0].trim();
  const userAgent = (req.headers['user-agent'] || 'Unknown Device').substring(0, 150);

  try {
    const user = await prisma.user.findUnique({ where: { email: cleanEmail } });

    const genericError = { error: { type: 'authentication_failed', message: 'Invalid email or password.' } };

    if (!user) {
      await recordSecurityLog({
        email: cleanEmail,
        req,
        eventType: 'LOGIN_FAILED',
        metadata: { reason: 'User not found' },
      });
      return res.status(401).json(genericError);
    }

    // Check Account Lockout State
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const remainingMinutes = Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000);
      await recordSecurityLog({
        userId: user.id,
        email: user.email,
        req,
        eventType: 'LOGIN_LOCKED_ATTEMPT',
        metadata: { remainingMinutes },
      });
      return res.status(423).json({
        error: {
          type: 'account_locked',
          message: `Account is temporarily locked due to repeated failed login attempts. Please try again in ${remainingMinutes} minute(s).`,
        },
      });
    }

    // Verify Password
    const isPasswordValid = verifyPasswordScrypt(password, user.passwordHash);

    if (!isPasswordValid) {
      const failedAttempts = user.failedLoginAttempts + 1;
      let lockedUntil: Date | null = null;

      if (failedAttempts >= 5) {
        lockedUntil = new Date(Date.now() + 15 * 60 * 1000); // 15-minute lock
      }

      await prisma.user.update({
        where: { id: user.id },
        data: {
          failedLoginAttempts: failedAttempts,
          lockedUntil,
        },
      });

      await recordSecurityLog({
        userId: user.id,
        email: user.email,
        req,
        eventType: lockedUntil ? 'LOGIN_LOCKED' : 'LOGIN_FAILED',
        metadata: { failedAttempts },
      });

      return res.status(401).json(genericError);
    }

    // Check Account Status
    if (user.status === 'suspended') {
      return res.status(403).json({ error: { type: 'account_suspended', message: 'Your account is suspended. Please contact support.' } });
    }

    // Check Email Verification Status
    if (!user.emailVerified && user.role !== 'admin') {
      return res.status(403).json({
        error: {
          type: 'email_unverified',
          message: 'Your email address is not verified yet. Please check your inbox or request a new verification link.',
          emailVerified: false,
        },
      });
    }

    // Reset Failed Attempts on Successful Authentication & Backfill Geolocation
    const geo = resolveIpLocation(ipAddress, req);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: new Date(),
        lastLoginIp: ipAddress,
        city: user.city || geo.city,
        region: user.region || geo.region,
        country: user.country || geo.country,
        countryCode: user.countryCode || geo.countryCode,
        timezone: user.timezone || geo.timezone,
        userAgent: user.userAgent || geo.userAgent,
      },
    });

    // Generate JWT & Create Server-Side UserSession Record
    const token = generateToken({ id: user.id, email: user.email, role: user.role });
    const sessionTokenHash = hashSecret(token);

    await prisma.userSession.create({
      data: {
        userId: user.id,
        sessionTokenHash,
        ipAddress,
        userAgent,
        device: `${userAgent.includes('Mobile') ? 'Mobile' : 'Desktop'} Browser`,
        expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
      },
    });

    res.clearCookie('ld_token');
    res.clearCookie('ld_admin_token');

    await recordSecurityLog({
      userId: user.id,
      email: user.email,
      req,
      eventType: 'LOGIN_SUCCESS',
    });

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        emailVerified: user.emailVerified,
        phoneVerified: user.phoneVerified,
      },
      token,
    });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// POST /api/user/auth/logout — Revoke Session Server-Side & Clear Cookie
router.post('/auth/logout', authenticateJwt, async (req: AuthRequest, res: Response) => {
  try {
    if (req.sessionId) {
      await prisma.userSession.update({
        where: { id: req.sessionId },
        data: { isRevoked: true },
      });
    }

    await recordSecurityLog({
      userId: req.user?.id,
      email: req.user?.email,
      req,
      eventType: 'LOGOUT',
    });

    res.clearCookie('ld_token');
    res.json({ success: true, message: 'Signed out successfully.' });
  } catch (err: any) {
    res.clearCookie('ld_token');
    res.json({ success: true });
  }
});

// GET /api/user/auth/me — Current User Session Details
router.get('/auth/me', authenticateJwt, async (req: AuthRequest, res: Response) => {
  res.json({ user: req.user });
});

// POST /api/user/auth/refresh — Proactive Silent Session Refresh
router.post('/auth/refresh', authenticateJwt, async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: { type: 'session_expired', message: 'No active session to refresh.' } });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, email: true, role: true, name: true, phone: true, emailVerified: true, phoneVerified: true, status: true },
    });

    if (!user || user.status === 'suspended') {
      return res.status(403).json({ error: { type: 'account_suspended', message: 'User account not active.' } });
    }

    const newToken = generateToken({ id: user.id, email: user.email, role: user.role });
    const newTokenHash = hashSecret(newToken);

    const ipAddress = (req.headers['x-forwarded-for'] as string || req.socket.remoteAddress || req.ip || '').split(',')[0].trim();
    const userAgent = (req.headers['user-agent'] || 'Unknown Device').substring(0, 150);

    // Update existing session or create a new one
    if (req.sessionId) {
      await prisma.userSession.update({
        where: { id: req.sessionId },
        data: {
          sessionTokenHash: newTokenHash,
          lastActiveAt: new Date(),
          expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
        },
      }).catch(() => {});
    } else {
      await prisma.userSession.create({
        data: {
          userId: user.id,
          sessionTokenHash: newTokenHash,
          ipAddress,
          userAgent,
          device: `${userAgent.includes('Mobile') ? 'Mobile' : 'Desktop'} Browser`,
          expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
        },
      }).catch(() => {});
    }

    res.json({
      success: true,
      token: newToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        emailVerified: user.emailVerified,
        phoneVerified: user.phoneVerified,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: { message: 'Failed to refresh authentication token.' } });
  }
});

// GET /api/user/auth/sessions — View Active User Sessions
router.get('/auth/sessions', authenticateJwt, async (req: AuthRequest, res: Response) => {
  try {
    const sessions = await prisma.userSession.findMany({
      where: {
        userId: req.user!.id,
        isRevoked: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { lastActiveAt: 'desc' },
      select: {
        id: true,
        ipAddress: true,
        userAgent: true,
        device: true,
        location: true,
        lastActiveAt: true,
        createdAt: true,
      },
    });

    res.json({
      sessions: sessions.map(s => ({
        ...s,
        isCurrent: s.id === req.sessionId,
      })),
    });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// DELETE /api/user/auth/sessions/:id — Revoke Specific Session
router.delete('/auth/sessions/:id', authenticateJwt, async (req: AuthRequest, res: Response) => {
  try {
    const session = await prisma.userSession.findFirst({
      where: {
        id: req.params.id,
        userId: req.user!.id,
      },
    });

    if (!session) {
      return res.status(404).json({ error: { message: 'Session not found or already revoked.' } });
    }

    await prisma.userSession.update({
      where: { id: session.id },
      data: { isRevoked: true },
    });

    await recordSecurityLog({
      userId: req.user!.id,
      email: req.user!.email,
      req,
      eventType: 'SESSION_REVOKED',
      metadata: { revokedSessionId: session.id },
    });

    res.json({ success: true, message: 'Session revoked successfully.' });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// ============================================================================
// 3. SECURE PASSWORD RESET WORKFLOW
// ============================================================================

// POST /api/user/auth/forgot-password — Request Password Reset Link
router.post('/auth/forgot-password', authLimiter, async (req: Request, res: Response) => {
  const { email } = req.body;
  const emailCheck = validateAndNormalizeEmail(email);
  if (!emailCheck.isValid) {
    return res.status(400).json({ error: { type: 'invalid_email', message: emailCheck.error } });
  }

  const genericMsg = {
    success: true,
    message: 'If an account with that email address exists, a password reset link has been issued.',
  };

  try {
    const user = await prisma.user.findUnique({ where: { email: emailCheck.email } });
    if (!user) {
      return res.json(genericMsg);
    }

    const { rawToken, tokenHash } = generateCryptographicToken();
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1-hour expiration

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        email: user.email,
        tokenHash,
        expiresAt,
      },
    });

    await recordSecurityLog({
      userId: user.id,
      email: user.email,
      req,
      eventType: 'PASSWORD_RESET_REQUESTED',
    });

    res.json({
      ...genericMsg,
      token: rawToken, // Provided for testing workflow
    });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// POST /api/user/auth/reset-password — Complete Password Reset
router.post('/auth/reset-password', async (req: Request, res: Response) => {
  const { token, newPassword } = req.body;
  if (!token || !newPassword) {
    return res.status(400).json({ error: { message: 'Reset token and new password are required.' } });
  }

  const passwordCheck = validatePasswordPolicy(newPassword);
  if (!passwordCheck.isValid) {
    return res.status(400).json({ error: { type: 'weak_password', message: passwordCheck.error } });
  }

  try {
    const tokenHash = hashSecret(token.trim());
    const resetRecord = await prisma.passwordResetToken.findUnique({
      where: { tokenHash },
    });

    if (!resetRecord || resetRecord.usedAt || resetRecord.expiresAt < new Date()) {
      return res.status(400).json({ error: { type: 'invalid_token', message: 'Invalid or expired password reset link.' } });
    }

    // Update Password, Revoke All Sessions, Invalidate Token
    await prisma.$transaction([
      prisma.user.update({
        where: { id: resetRecord.userId },
        data: {
          passwordHash: hashPasswordScrypt(newPassword),
          passwordChangedAt: new Date(),
          failedLoginAttempts: 0,
          lockedUntil: null,
        },
      }),
      prisma.passwordResetToken.update({
        where: { id: resetRecord.id },
        data: { usedAt: new Date() },
      }),
      prisma.userSession.updateMany({
        where: { userId: resetRecord.userId },
        data: { isRevoked: true },
      }),
    ]);

    await recordSecurityLog({
      userId: resetRecord.userId,
      email: resetRecord.email,
      req,
      eventType: 'PASSWORD_RESET_COMPLETED',
    });

    res.json({
      success: true,
      message: 'Password reset successfully! All existing sessions have been revoked. Please sign in with your new password.',
    });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// ============================================================================
// 4. API KEY & TOKEN MANAGEMENT (VERIFIED USERS ONLY)
// ============================================================================

// POST /api/user/keys — Blocked for customers (admin-issued or plan-purchase provisioning only)
router.post('/keys', authenticateJwt, requireVerifiedEmail, async (req: AuthRequest, res: Response) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({
      error: {
        type: 'forbidden',
        message: 'Self-service API key generation is disabled. API keys are issued automatically upon plan activation or by an administrator.',
      },
    });
  }
  const { name, plan, billingType, modelScope } = req.body;
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: { message: 'API key name is required.' } });
  }

  const userId = req.user!.id;

  try {
    const userRecord = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true, status: true, emailVerified: true, balance: true, hasStudioAccess: true },
    });

    if (!userRecord || userRecord.status === 'suspended') {
      return res.status(403).json({ error: { message: 'Your account is suspended. Please contact support.' } });
    }

    if (!userRecord.emailVerified && userRecord.role !== 'admin') {
      return res.status(403).json({ error: { message: 'Email verification is required before generating API keys.' } });
    }

    // Limit active keys per customer (max 5)
    if (userRecord.role !== 'admin') {
      const activeKeysCount = await prisma.apiKey.count({
        where: { userId, status: { not: 'revoked' } },
      });
      if (activeKeysCount >= 5) {
        return res.status(400).json({
          error: {
            message: 'Maximum limit of 5 API keys reached. Please revoke an unused key in your dashboard before generating a new one.',
          },
        });
      }
    }

    // Check Entitlement: Active Paid Subscription OR Paid Order OR Available Account Balance
    const [activeSubscription, paidOrder] = await Promise.all([
      prisma.subscription.findFirst({
        where: {
          userId,
          status: 'active',
          planId: { not: 'free_trial' },
          OR: [{ expiryTime: { gt: new Date() } }, { currentPeriodEnd: { gt: new Date() } }],
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.order.findFirst({
        where: {
          userId,
          OR: [{ paymentStatus: 'PAID' }, { status: 'completed' }],
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const hasBalance = Number(userRecord.balance || 0) > 0;
    const isEntitled = Boolean(activeSubscription || paidOrder || hasBalance || userRecord.role === 'admin');

    if (!isEntitled) {
      return res.status(403).json({
        error: {
          type: 'entitlement_required',
          message: 'An active paid subscription, token pack, or credit deposit is required to create API keys. Please select a plan from Plans & Pricing.',
        },
      });
    }

    // Authoritative plan and allocation resolution
    let effectiveBillingType: 'window' | 'credit' | 'token' = 'window';
    let authoritativePlan = 'Claude Rolling Window';
    let initialTokens = BigInt(0);
    let initialCredit = 0.0;

    if (activeSubscription) {
      effectiveBillingType = (activeSubscription.billingType as any) || 'window';
      authoritativePlan = activeSubscription.planName || 'Claude Rolling Window';
      initialTokens = BigInt(0);
      initialCredit = 0.0;
    } else if (paidOrder) {
      effectiveBillingType = (paidOrder.billingType as any) || (paidOrder.planCategory === 'token_pack' ? 'token' : 'credit');
      authoritativePlan = paidOrder.planName || 'Prepaid Plan';
      initialTokens = paidOrder.tokensRemaining ? BigInt(paidOrder.tokensRemaining.toString()) : BigInt(0);
      initialCredit = Number(paidOrder.creditsRemaining || 0);
    } else if (hasBalance) {
      effectiveBillingType = 'credit';
      authoritativePlan = 'Usage Credit';
      initialCredit = Number(userRecord.balance);
    } else if (userRecord.role === 'admin') {
      const validBillingTypes = ['window', 'credit', 'token'];
      effectiveBillingType = billingType && validBillingTypes.includes(billingType) ? billingType : 'window';
      authoritativePlan = plan || 'Admin Provisioned Key';
      initialTokens = BigInt(1000000);
    }

    const keyMaterial = await generateProviderApiKey({ isTrial: false });
    const { rawKeySecret, keyPrefix, keyHash, displayKey, providerId } = keyMaterial;

    const key = await prisma.apiKey.create({
      data: {
        userId,
        providerId,
        keyPrefix,
        keyHash,
        displayKey,
        keyEncrypted: encryptText(rawKeySecret),
        name: name.trim(),
        purchasedTokens: initialTokens,
        tokensRemaining: initialTokens,
        creditBalanceUsd: initialCredit,
        billingType: effectiveBillingType,
        allowedModelFamilies: (() => {
          if (modelScope === 'claude') return JSON.stringify(['claude']);
          if (modelScope === 'openai') return JSON.stringify(['openai']);
          if (modelScope === 'local') return JSON.stringify(['local', 'deepseek', 'gemini', 'grok', 'glm', 'minimax', 'kimi', 'qwen']);
          if (authoritativePlan && typeof authoritativePlan === 'string') {
            const pLow = authoritativePlan.toLowerCase();
            if (pLow.includes('claude')) return JSON.stringify(['claude']);
            if (pLow.includes('openai')) return JSON.stringify(['openai']);
            if (pLow.includes('local')) return JSON.stringify(['local', 'deepseek', 'gemini', 'grok', 'glm', 'minimax', 'kimi', 'qwen']);
          }
          return 'all';
        })(),
        plan: authoritativePlan,
      },
    });

    await recordSecurityLog({
      userId: req.user!.id,
      email: req.user!.email,
      req,
      eventType: 'API_KEY_CREATED',
      metadata: { apiKeyId: key.id, keyPrefix: key.keyPrefix, billingType: effectiveBillingType },
    });

    const { keyEncrypted: _unusedKeyEnc, ...safeKeyFields } = key;
    res.status(201).json({
      key: {
        ...safeKeyFields,
        billingType: key.billingType,
        creditBalanceUsd: Number(key.creditBalanceUsd || 0),
        purchasedTokens: key.purchasedTokens.toString(),
        tokensUsed: key.tokensUsed.toString(),
        tokensRemaining: key.tokensRemaining.toString(),
        totalInputTokens: key.totalInputTokens.toString(),
        totalOutputTokens: key.totalOutputTokens.toString(),
        secretKey: rawKeySecret, // Exposed ONCE on creation
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// POST /api/user/keys/:id/rotate — Rotate Customer's Own API Key (IDOR Protected)
router.post('/keys/:id/rotate', authenticateJwt, requireVerifiedEmail, async (req: AuthRequest, res: Response) => {
  try {
    const key = await prisma.apiKey.findFirst({
      where: { id: req.params.id, userId: req.user!.id },
    });

    if (!key) {
      return res.status(404).json({ error: { message: 'API key not found or unauthorized.' } });
    }

    if (key.status === 'revoked') {
      return res.status(400).json({ error: { message: 'Cannot rotate a revoked API key.' } });
    }

    const keyMaterial = await generateRotatedKeyMaterial(key);

    const updated = await prisma.apiKey.update({
      where: { id: key.id },
      data: {
        keyPrefix: keyMaterial.keyPrefix,
        keyHash: keyMaterial.keyHash,
        displayKey: keyMaterial.displayKey,
        keyEncrypted: encryptText(keyMaterial.rawKeySecret),
        status: 'active',
      },
    });

    // Invalidate old and new hashes across all in-memory gateway caches
    invalidateKeyCache(key.id);
    invalidateKeyCache(key.keyHash);
    invalidateKeyCache(updated.id);
    invalidateKeyCache(updated.keyHash);

    await recordSecurityLog({
      userId: req.user!.id,
      email: req.user!.email,
      req,
      eventType: 'API_KEY_ROTATED',
      metadata: { apiKeyId: key.id, displayKey: updated.displayKey },
    });

    res.json({
      success: true,
      key: {
        id: updated.id,
        name: updated.name,
        displayKey: updated.displayKey,
        keyPrefix: updated.keyPrefix,
        status: updated.status,
        billingType: updated.billingType,
        creditBalanceUsd: Number(updated.creditBalanceUsd || 0),
        tokensRemaining: updated.tokensRemaining.toString(),
        tokensUsed: updated.tokensUsed.toString(),
        purchasedTokens: updated.purchasedTokens.toString(),
        plan: updated.plan,
        secretKey: keyMaterial.rawKeySecret, // Returned ONCE upon rotation
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// POST /api/user/keys/test — Live Interactive API Key Playground & AI Studio Execution
router.post('/keys/test', authenticateJwt, requireVerifiedEmail, async (req: AuthRequest, res: Response) => {
  const { apiKeyId, keyString, model, prompt, messages, system, temperature, max_tokens, clientPlatform, thinking } = req.body;

  try {
    const userRecord = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: { hasStudioAccess: true },
    });
    const paidOrder = await prisma.order.findFirst({
      where: { userId: req.user!.id, paymentStatus: 'PAID' },
    });
    const paidSub = await prisma.subscription.findFirst({
      where: { userId: req.user!.id, status: 'active' },
    });
    const isPaidCustomer = Boolean(paidOrder || paidSub || userRecord?.hasStudioAccess);

    let keyRecord: any = null;
    if (apiKeyId) {
      keyRecord = await prisma.apiKey.findFirst({
        where: { id: apiKeyId, userId: req.user!.id, status: 'active' },
        include: { provider: true },
      });
    } else if (keyString) {
      const keyHash = hashSecret(keyString.trim());
      keyRecord = await prisma.apiKey.findFirst({
        where: { keyHash, userId: req.user!.id, status: 'active' },
        include: { provider: true },
      });
    } else {
      keyRecord = await prisma.apiKey.findFirst({
        where: { userId: req.user!.id, status: 'active' },
        include: { provider: true },
        orderBy: { createdAt: 'desc' },
      });
    }

    if (!keyRecord) {
      return res.status(404).json({
        success: false,
        error: { message: 'No active API key found for this user account. Claim a free trial key or activate a capacity plan.' },
      });
    }

    // Resolve active vendor provider
    let vendor = keyRecord.provider;
    if (!vendor || vendor.status === 'disabled') {
      vendor = await prisma.vendorProvider.findFirst({
        where: { isPrimary: true, status: { not: 'disabled' } },
      });
    }
    if (!vendor || vendor.status === 'disabled') {
      vendor = await prisma.vendorProvider.findFirst({
        where: { status: { not: 'disabled' } },
        orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
      });
    }

    if (!vendor) {
      return res.status(503).json({
        success: false,
        error: { message: 'AI Gateway conduit is temporarily initializing. Please contact support.' },
      });
    }

    const masterKey = vendor.masterApiKeyEncrypted ? decryptText(vendor.masterApiKeyEncrypted) : '';
    if (!masterKey) {
      return res.status(503).json({
        success: false,
        error: { message: 'AI Gateway conduit credentials require configuration. Please contact support.' },
      });
    }

    const testPrompt = (typeof prompt === 'string' && prompt.trim())
      ? prompt.trim()
      : 'Write a concise, high-performance TypeScript function with friendly comments.';
    const selectedModel = (typeof model === 'string' && model.trim())
      ? model.trim()
      : 'claude-sonnet-5.5';

    let outboundMessages: any[] = [];
    if (Array.isArray(messages) && messages.length > 0) {
      const isMultiTurn = messages.length > 1;
      const hasAttachments = messages.some((m: any) =>
        Array.isArray(m.content) && m.content.some((c: any) => c.type === 'image' || c.type === 'document')
      );

      // Model Authorization & Entitlement Check
      const modelAuth = isModelAuthorizedForKey(selectedModel, keyRecord, isPaidCustomer);
      if (!modelAuth.allowed) {
        return res.status(403).json({
          success: false,
          error: {
            code: modelAuth.code || 'MODEL_NOT_AUTHORIZED',
            message: modelAuth.message || `Model '${selectedModel}' is not authorized for this API key.`,
          },
        });
      }

      outboundMessages = messages;
    } else {
      outboundMessages = [{ role: 'user', content: testPrompt }];
    }

    const effectiveMaxTokens = Number(max_tokens) || (Array.isArray(messages) ? 1500 : 400);
    const effectiveSystem = typeof system === 'string' && system.trim() ? system.trim() : undefined;
    const effectiveTemperature = typeof temperature === 'number' ? Math.max(0, Math.min(1, temperature)) : undefined;

    // Concurrency-Safe Customer Quota Reservation (Layer B)
    const testEstimatedTokens = Math.max(100, Math.ceil(JSON.stringify(outboundMessages).length / 3.8)) + effectiveMaxTokens;
    const testRequestId = `test_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    const quotaReservation = await reserveCustomerQuota({
      apiKeyId: keyRecord.id,
      requestId: testRequestId,
      estimatedTokens: testEstimatedTokens,
    });

    if (!quotaReservation.success) {
      return res.status(429).json({
        success: false,
        error: {
          code: quotaReservation.code || 'QUOTA_EXHAUSTED',
          message: quotaReservation.message || 'Token quota exceeded for this API key.',
        },
      });
    }

    let currentVendor = vendor;
    let currentMasterKey = masterKey;
    let currentBillingType: string | undefined = undefined;

    const credResolution = resolveProviderCredential(currentVendor, keyRecord, selectedModel);
    if (credResolution.success) {
      currentMasterKey = credResolution.credential.apiKey;
      currentBillingType = credResolution.credential.billingType;
    }

    const executeProbe = async (targetVendor: any, keyStr: string) => {
      const payload: any = {
        messages: outboundMessages,
        max_tokens: effectiveMaxTokens,
        stream: false,
        injectPersona: true,
      };
      if (effectiveSystem) payload.system = effectiveSystem;
      if (effectiveTemperature !== undefined) payload.temperature = effectiveTemperature;
      if (thinking) payload.thinking = thinking;

      const prep = buildProviderRequest(targetVendor, keyStr, selectedModel, payload, currentBillingType);

      const ctrl = new AbortController();
      const tid = setTimeout(() => ctrl.abort(), 60000);
      try {
        const response = await fetch(prep.url, {
          method: 'POST',
          headers: prep.headers,
          body: JSON.stringify(prep.body),
          signal: ctrl.signal,
        });
        clearTimeout(tid);
        return { response, error: null };
      } catch (err: any) {
        clearTimeout(tid);
        return { response: null, error: err };
      }
    };

    const startTime = Date.now();
    let probeResult = await executeProbe(currentVendor, currentMasterKey);

    // Automatic Failover to Primary Vendor if assigned vendor fails (500/502/503/504 or network error)
    if (!probeResult.response || (!probeResult.response.ok && [500, 502, 503, 504].includes(probeResult.response.status))) {
      const primaryVendor = await prisma.vendorProvider.findFirst({
        where: { isPrimary: true, status: { not: 'disabled' } },
      });

      if (primaryVendor && primaryVendor.id !== currentVendor.id) {
        const primaryKey = primaryVendor.masterApiKeyEncrypted ? decryptText(primaryVendor.masterApiKeyEncrypted) : '';
        if (primaryKey) {
          console.warn(`[PLAYGROUND FAILOVER] Gateway conduit failed (${probeResult.response?.status || 'Network Error'}). Failing over...`);
          const failoverResult = await executeProbe(primaryVendor, primaryKey);
          if (failoverResult.response && (failoverResult.response.ok || failoverResult.response.status < 500)) {
            probeResult = failoverResult;
            currentVendor = primaryVendor;
            // Automatically heal the key's provider binding in database
            await prisma.apiKey.update({
              where: { id: keyRecord.id },
              data: { providerId: primaryVendor.id },
            }).catch(() => {});
          }
        }
      }
    }

    const latencyMs = Date.now() - startTime;
    const upstreamRes = probeResult.response;

    if (!upstreamRes) {
      await releaseReservation(testRequestId);
      const rawMsg = probeResult.error?.message || 'Network connection failed.';
      const cleanMsg = sanitizeErrorMessage(rawMsg);
      return res.status(502).json({
        success: false,
        error: { message: `AI Gateway connection error: ${cleanMsg}` },
        latencyMs,
      });
    }

    if (!upstreamRes.ok) {
      await releaseReservation(testRequestId);
      const errText = await upstreamRes.text();
      let parsedErr: any;
      try { parsedErr = JSON.parse(errText); } catch {}
      const rawErrMsg = parsedErr?.error?.message || parsedErr?.message || errText || `HTTP ${upstreamRes.status}`;
      const safeErrMsg = sanitizeErrorMessage(rawErrMsg);
      const statusToSend = (upstreamRes.status === 401 || upstreamRes.status === 403) ? 422 : upstreamRes.status;
      return res.status(statusToSend).json({
        success: false,
        error: { message: `AI Gateway probe error: ${safeErrMsg}` },
        latencyMs,
      });
    }

    const responseJson: any = await upstreamRes.json();
    let responseText = '';
    let thinkingText = '';
    if (Array.isArray(responseJson.content)) {
      responseText = responseJson.content
        .filter((c: any) => c.type === 'text')
        .map((c: any) => c.text)
        .join('\n');
      const thinkBlocks = responseJson.content
        .filter((c: any) => c.type === 'thinking')
        .map((c: any) => c.thinking);
      if (thinkBlocks.length > 0) {
        thinkingText = thinkBlocks.join('\n');
      }
      if (!responseText && thinkingText) {
        responseText = thinkingText;
      }
    } else if (typeof responseJson.content === 'string') {
      responseText = responseJson.content;
    } else if (responseJson.choices?.[0]?.message?.content) {
      responseText = responseJson.choices[0].message.content;
    } else {
      responseText = JSON.stringify(responseJson, null, 2);
    }
    responseText = sanitizeModelResponse(responseText, getFriendlyModelName(selectedModel));
    if (thinkingText) {
      thinkingText = sanitizeModelResponse(thinkingText, getFriendlyModelName(selectedModel));
    }
    if (Array.isArray(responseJson.content)) {
      responseJson.content = responseJson.content.map((c: any) => {
        if (c.type === 'text') {
          return { ...c, text: sanitizeModelResponse(c.text || '', getFriendlyModelName(selectedModel)) };
        }
        if (c.type === 'thinking') {
          return { ...c, thinking: sanitizeModelResponse(c.thinking || '', getFriendlyModelName(selectedModel)) };
        }
        return c;
      });
    }

    // Check if upstream returned an auth error or capacity limit
    if (typeof responseText === 'string') {
      if (responseText.includes('Invalid API key') || responseText.includes('invalid_api_key')) {
        await releaseReservation(testRequestId);
        return res.status(502).json({
          success: false,
          error: {
            message: 'AI Gateway credentials are being refreshed. Please retry in a moment.',
          },
          latencyMs,
        });
      }

      if (
        responseText.includes('Usage limit reached') ||
        responseText.includes('100% of your 5-hour quota') ||
        responseText.includes('5-hour quota') ||
        responseText.includes('quota exceeded') ||
        responseText.includes('rate limit reached')
      ) {
        await releaseReservation(testRequestId);
        return res.status(429).json({
          success: false,
          error: {
            code: 'UPSTREAM_QUOTA_REFILL',
            message: 'AI Gateway Capacity Peak: The capacity cluster is currently cycling its 5-hour rolling token window. Zero tokens were deducted from your balance. Please retry shortly.',
          },
          usage: { input_tokens: 0, output_tokens: 0, total_tokens: 0 },
          latencyMs,
        });
      }
    }

    const rawInputTokens = responseJson.usage?.input_tokens;
    const inputTokens = Number(rawInputTokens) || Math.max(1, Math.ceil(JSON.stringify(outboundMessages).length / 4));
    const outputTokens = Number(responseJson.usage?.output_tokens) || Math.max(1, Math.ceil(responseText.length / 4));
    const totalTokens = inputTokens + outputTokens;

    // Deduct tokens or credits from user's key and record request in db
    await settleReservation(testRequestId);

    const bType = keyRecord.billingType || (isRollingPlan(keyRecord) ? 'window' : 'token');
    const isRolling = bType === 'window';
    let remainingAfter = keyRecord.tokensRemaining;
    let costUsd = 0;
    let newCreditBal = Number(keyRecord.creditBalanceUsd || 0);
    const platformTag = (typeof clientPlatform === 'string' && clientPlatform.trim()) ? clientPlatform.trim() : 'Interactive Playground';

    if (bType === 'credit') {
      let inPrice = 3.00;
      let outPrice = 15.00;
      try {
        const modelRecord = await prisma.model.findFirst({
          where: {
            OR: [{ modelId: selectedModel }, { upstreamModelId: selectedModel }],
          },
        });
        if (modelRecord?.inputPrice) inPrice = Number(modelRecord.inputPrice);
        if (modelRecord?.outputPrice) outPrice = Number(modelRecord.outputPrice);
      } catch {}

      costUsd = Math.max(0.0001, Math.round(((inputTokens * inPrice + outputTokens * outPrice) / 1000000) * 100000) / 100000);
      const curBal = Number(keyRecord.creditBalanceUsd || 0);
      newCreditBal = Math.max(0, Math.round((curBal - costUsd) * 100000) / 100000);

      await prisma.apiKey.update({
        where: { id: keyRecord.id },
        data: {
          creditBalanceUsd: newCreditBal,
          totalCreditsUsedUsd: { increment: costUsd },
          tokensUsed: { increment: BigInt(totalTokens) },
          totalRequests: { increment: 1 },
          totalInputTokens: { increment: BigInt(inputTokens) },
          totalOutputTokens: { increment: BigInt(outputTokens) },
          lastUsedAt: new Date(),
          lastPlatform: platformTag,
          firstUsedAt: keyRecord.firstUsedAt || new Date(),
        },
      });

      await prisma.customerUsageCreditLedger.create({
        data: {
          userId: req.user!.id,
          apiKeyId: keyRecord.id,
          type: 'USAGE_DEDUCTION',
          amount: -costUsd,
          balanceBefore: curBal,
          balanceAfter: newCreditBal,
          currency: 'USD',
          model: selectedModel,
          inputTokens,
          outputTokens,
          cachedTokens: 0,
          retailInputPricePerM: inPrice,
          retailOutputPricePerM: outPrice,
          reference: testRequestId,
          notes: `Test Console: ${selectedModel} (${costUsd.toFixed(4)})`,
        },
      }).catch((e) => console.error('[TEST KEY CREDIT LEDGER ERROR]', e));
    } else {
      remainingAfter = isRolling
        ? keyRecord.tokensRemaining
        : (keyRecord.tokensRemaining > BigInt(totalTokens) ? keyRecord.tokensRemaining - BigInt(totalTokens) : 0n);

      await prisma.apiKey.update({
        where: { id: keyRecord.id },
        data: {
          tokensUsed: { increment: BigInt(totalTokens) },
          tokensRemaining: remainingAfter,
          totalRequests: { increment: 1 },
          totalInputTokens: { increment: BigInt(inputTokens) },
          totalOutputTokens: { increment: BigInt(outputTokens) },
          lastUsedAt: new Date(),
          lastPlatform: platformTag,
          firstUsedAt: keyRecord.firstUsedAt || new Date(),
        },
      });
    }

    await prisma.apiRequest.create({
      data: {
        apiKeyId: keyRecord.id,
        userId: req.user!.id,
        model: selectedModel,
        endpoint: '/v1/messages',
        statusCode: 200,
        inputTokens,
        outputTokens,
        totalTokens,
        latencyMs,
        providerId: currentVendor.id,
        streaming: false,
        usageSource: 'PROVIDER_REPORTED',
        billingPlanType: bType,
        costDeductedUsd: bType === 'credit' ? costUsd : 0,
        retailCreditDeductedUsd: bType === 'credit' ? costUsd : 0,
        clientPlatform: platformTag,
        userAgent: req.headers['user-agent']?.toString() || 'Browser / Interactive Playground',
        ipAddress: (req.ip || req.headers['x-forwarded-for']?.toString() || '').split(',')[0].trim() || null,
      },
    });

    return res.json({
      success: true,
      status: 'active',
      result: responseText,
      thinking: thinkingText || null,
      content: responseJson.content || [{ type: 'text', text: responseText }],
      usage: {
        input_tokens: inputTokens,
        output_tokens: outputTokens,
        total_tokens: totalTokens,
        cost_usd: bType === 'credit' ? costUsd : undefined,
      },
      billingType: bType,
      costUsd: bType === 'credit' ? costUsd : undefined,
      creditBalanceUsd: bType === 'credit' ? newCreditBal : undefined,
      modelTested: selectedModel,
      latencyMs,
      tokensRemaining: remainingAfter.toString(),
      purchasedTokens: keyRecord.purchasedTokens.toString(),
      gatewayStatus: 'operational',
      testedAt: new Date().toISOString(),
      isPaidCustomer,
    });
  } catch (err: any) {
    console.error('[API PLAYGROUND TEST ERROR]', err);
    res.status(500).json({ success: false, error: { message: err.message || 'Internal error executing test request.' } });
  }
});

// GET /api/user/subscriptions — Active Claude Max Subscriptions & Usage Data
router.get('/subscriptions', authenticateJwt, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;

    // Find active subscription
    let [activeSub, pastSubs, orders] = await Promise.all([
      prisma.subscription.findFirst({
        where: {
          userId: user.id,
          status: 'ACTIVE',
          expiryTime: { gt: new Date() },
        },
        include: {
          apiKey: true,
          order: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.subscription.findMany({
        where: { userId: user.id, status: { not: 'ACTIVE' } },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      prisma.order.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ]);

    // Resilient Fallback: If no subscription row is active, check if user has an active key or completed order
    if (!activeSub) {
      const activeKey = await prisma.apiKey.findFirst({
        where: {
          userId: user.id,
          status: 'active',
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        orderBy: { createdAt: 'desc' },
      });

      if (activeKey) {
        const isCredit = activeKey.billingType === 'credit';
        const isToken = activeKey.billingType === 'token';
        const quotaWindowHours = isCredit || isToken ? 0 : 5;
        const expiry = activeKey.expiresAt || new Date(Date.now() + 30 * 24 * 3600 * 1000);

        // Auto-reconcile subscription record in DB so it persists
        const restoredSub = await prisma.subscription.create({
          data: {
            userId: user.id,
            planId: activeKey.plan.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
            planName: activeKey.plan,
            apiKeyId: activeKey.id,
            activationTime: activeKey.createdAt,
            expiryTime: expiry,
            durationDays: 30,
            billingPeriod: 'monthly',
            quotaLimit: isCredit ? 0n : activeKey.purchasedTokens,
            quotaWindowHours,
            currentUsage: activeKey.tokensUsed,
            nextResetTime: new Date(Date.now() + 5 * 3600 * 1000),
            status: 'ACTIVE',
            notes: 'Auto-reconciled active subscription from provisioned key',
          },
          include: { apiKey: true, order: true },
        });
        activeSub = restoredSub;
      }
    }

    const cycleMetrics = activeSub ? await reconcileSubscriptionCycle(activeSub.id, new Date()) : null;

    let currentUsageStr = cycleMetrics ? cycleMetrics.currentCycleUsage : (activeSub ? activeSub.currentUsage.toString() : '0');
    let quotaLimitStr = cycleMetrics ? cycleMetrics.quotaLimit : (activeSub ? activeSub.quotaLimit.toString() : '0');
    let tokensRemaining = cycleMetrics ? cycleMetrics.availableQuota : (activeSub ? (activeSub.quotaLimit - activeSub.currentUsage).toString() : '0');

    const billingType = cycleMetrics ? cycleMetrics.billingType : (activeSub?.apiKey?.billingType || (activeSub && activeSub.quotaLimit === 0n ? 'credit' : 'window'));
    const planCategory = cycleMetrics ? cycleMetrics.planCategory : (activeSub?.order?.planCategory || (billingType === 'credit' ? 'claude_openai_credits' : 'claude_max_rolling'));
    const creditBalanceUsd = cycleMetrics ? cycleMetrics.creditBalanceUsd : (activeSub?.apiKey?.creditBalanceUsd ? Number(activeSub.apiKey.creditBalanceUsd) : 0);
    const totalCreditsUsedUsd = cycleMetrics ? cycleMetrics.totalCreditsUsedUsd : (activeSub?.apiKey?.totalCreditsUsedUsd ? Number(activeSub.apiKey.totalCreditsUsedUsd) : 0);
    const nextResetTime = cycleMetrics ? cycleMetrics.nextResetTime : (activeSub ? activeSub.nextResetTime : new Date());

    res.json({
      success: true,
      activeSubscription: activeSub
        ? {
            id: activeSub.id,
            planId: activeSub.planId,
            planName: activeSub.planName,
            planCategory,
            billingType,
            billingClassification: cycleMetrics?.billingClassification || 'ROLLING_WINDOW',
            creditBalanceUsd,
            totalCreditsUsedUsd,
            status: activeSub.status,
            activationTime: activeSub.activationTime,
            expiryTime: activeSub.expiryTime,
            quotaLimit: quotaLimitStr,
            currentUsage: currentUsageStr,
            currentCycleUsage: currentUsageStr,
            tokensRemaining,
            availableQuota: tokensRemaining,
            usagePercentage: cycleMetrics?.usagePercentage || 0,
            availablePercentage: cycleMetrics?.availablePercentage || 100,
            previousCycleUsage: cycleMetrics?.previousCycleUsage || '0',
            lifetimeTokensUsed: cycleMetrics?.lifetimeTokensUsed || (activeSub.apiKey?.tokensUsed || 0n).toString(),
            quotaWindowHours: activeSub.quotaWindowHours,
            nextResetTime,
            nextResetIso: cycleMetrics ? cycleMetrics.nextResetIso : activeSub.nextResetTime.toISOString(),
            secondsUntilReset: cycleMetrics ? cycleMetrics.secondsUntilReset : Math.max(0, Math.floor((activeSub.nextResetTime.getTime() - Date.now()) / 1000)),
            apiKeyDisplay: activeSub.apiKey?.displayKey || null,
            orderId: activeSub.orderId,
          }
        : null,
      pastSubscriptions: pastSubs.map((s) => ({
        id: s.id,
        planId: s.planId,
        planName: s.planName,
        status: s.status,
        activationTime: s.activationTime,
        expiryTime: s.expiryTime,
        quotaLimit: s.quotaLimit.toString(),
      })),
      orders: orders.map((o) => ({
        id: o.id,
        internalOrderId: o.internalOrderId,
        planName: o.planName,
        amountInr: o.amountInr,
        amount: o.amountInr,
        paymentStatus: o.paymentStatus,
        fulfillmentStatus: o.fulfillmentStatus,
        createdAt: o.createdAt,
        paidAt: o.paidAt,
      })),
    });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// GET /api/user/orders — Fetch customer's full purchase and order history
router.get('/orders', authenticateJwt, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const [orders, purchases] = await Promise.all([
      prisma.order.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        include: {
          subscriptions: {
            include: { apiKey: true },
          },
        },
      }),
      prisma.purchase.findMany({
        where: { userId: user.id },
        orderBy: { purchaseDate: 'desc' },
      }),
    ]);

    // Fetch linked ApiKeys for all fulfilled orders
    const keyIds = orders.map((o) => o.fulfilledApiKeyId).filter(Boolean) as string[];
    const keys = keyIds.length > 0 ? await prisma.apiKey.findMany({ where: { id: { in: keyIds } } }) : [];
    const keyMap = new Map(keys.map((k) => [k.id, k]));

    const mappedOrders = orders.map((o) => {
      const activeSub = o.subscriptions.find((s) => s.status === 'ACTIVE') || o.subscriptions[0];
      const linkedKey = o.fulfilledApiKeyId ? keyMap.get(o.fulfilledApiKeyId) : activeSub?.apiKey;

      let apiKeySecret: string | null = null;
      if (linkedKey && linkedKey.keyEncrypted) {
        try {
          apiKeySecret = decryptText(linkedKey.keyEncrypted);
        } catch {}
      }

      return {
        id: o.id,
        internalOrderId: o.internalOrderId,
        planId: o.planId,
        planName: o.planName,
        planCategory: o.planCategory || (o.orderType === 'CREDIT_PACK' ? 'claude_openai_credits' : 'claude_max_rolling'),
        orderType: o.orderType,
        tokenQuantity: o.tokenQuantity.toString(),
        tokensAllocated: o.tokenQuantity.toString(),
        windowHours: o.windowHours,
        amountInr: o.amountInr,
        amount: o.amountInr,
        originalAmountInr: o.originalAmountInr,
        discountAmountInr: o.discountAmountInr,
        couponCode: o.couponCode,
        paidAmountInr: o.paidAmountInr,
        currency: o.currency,
        paymentStatus: o.paymentStatus,
        fulfillmentStatus: o.fulfillmentStatus,
        fulfillmentChannel: o.fulfillmentChannel || (o.fulfillmentStatus === 'FULFILLED' ? 'DIGITAL_KEY_PROVISIONING' : null),
        paymentGateway: o.paymentGateway,
        gatewayPaymentId: o.gatewayPaymentId,
        fulfilledApiKeyId: o.fulfilledApiKeyId,
        displayKey: linkedKey?.displayKey || activeSub?.apiKey?.displayKey || null,
        apiKeySecret,
        validityDays: o.validityDays,
        subscriptionStatus: activeSub?.status || null,
        subscriptionExpiresAt: activeSub?.endDate || null,
        createdAt: o.createdAt,
        paidAt: o.paidAt,
        fulfilledAt: o.fulfilledAt,
      };
    });

    res.json({
      success: true,
      orders: mappedOrders,
      purchases,
    });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// POST /api/user/orders/:orderId/retry-fulfill — Re-trigger atomic fulfillment for a captured order
router.post('/orders/:orderId/retry-fulfill', authenticateJwt, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const { orderId } = req.params;

    const order = await prisma.order.findFirst({
      where: {
        userId: user.id,
        OR: [{ id: orderId }, { internalOrderId: orderId }],
      },
    });

    if (!order) {
      return res.status(404).json({ error: { message: 'Order not found.' } });
    }

    const { fulfillOrder } = await import('./payments/fulfillment');
    const result = await fulfillOrder(order.internalOrderId);

    if (!result.success) {
      return res.status(400).json({ error: { message: result.error || 'Fulfillment failed.' } });
    }

    res.json({
      success: true,
      message: 'API Key provisioned successfully!',
      fulfillment: result,
    });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// POST /api/user/trial/claim — Activate Server-Side 1-Day Free Trial
router.post('/trial/claim', authenticateJwt, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;

    // 1. Emergency Killswitch Check
    const killswitch = await prisma.systemSetting.findUnique({ where: { key: 'trials_disabled' } });
    if (killswitch?.value === 'true') {
      return res.status(403).json({
        success: false,
        isPaused: true, error: { message: 'Free trial is currently paused for all customers.' },
      });
    }

    // 2. Account Status Verification
    if (user.status === 'suspended') {
      return res.status(403).json({
        success: false,
        error: { message: 'Account is suspended. Please contact support.' },
      });
    }

    if (!user.emailVerified) {
      return res.status(400).json({
        success: false,
        error: { message: 'Email verification is required before claiming your Free 1-Day Trial.' },
      });
    }

    // 3. Email Disposable / Burner Check
    const disposableCheck = await isDisposableOrBurnerEmail(user.email);
    if (disposableCheck.isDisposable) {
      await prisma.user.update({
        where: { id: user.id },
        data: { status: 'suspended' },
      });
      await recordSecurityLog({
        userId: user.id,
        email: user.email,
        req,
        eventType: 'TRIAL_DISPOSABLE_EMAIL_BLOCKED',
        metadata: { reason: disposableCheck.reason },
      });
      return res.status(400).json({
        success: false,
        error: { message: 'Temporary or burner email addresses are not eligible for free trial keys. Please use a permanent email address.' },
      });
    }

    // 4. Browser / Device Cookie Duplicate Check
    if ((req as any).cookies?.ld_tc || (req as any).cookies?.ld_trial_id) {
      return res.status(400).json({
        success: false,
        error: { message: 'A Free 1-Day Trial key has already been issued on this browser or device.' },
      });
    }

    // 5. Account Level Claim Check
    const existingClaim = await prisma.trialClaim.findFirst({
      where: { userId: user.id },
    });

    if (existingClaim) {
      return res.status(400).json({
        success: false,
        error: { message: 'You have already claimed your Free 1-Day Trial on this account.' },
      });
    }

    const existingSub = await prisma.subscription.findFirst({
      where: { userId: user.id },
    });

    if (existingSub) {
      return res.status(400).json({
        success: false,
        error: { message: 'Free trial is only available for new customer accounts without existing subscriptions.' },
      });
    }

    // 6. Strict IP and Subnet Anti-Abuse Rate Limiting
    const clientIp = (req.headers['x-forwarded-for'] as string || req.socket.remoteAddress || req.ip || '127.0.0.1').split(',')[0].trim();

    if (clientIp && clientIp !== '127.0.0.1' && clientIp !== '::1') {
      // Limit 1 approved free trial per IP address
      const existingIpClaim = await prisma.trialClaim.findFirst({
        where: {
          ipAddress: clientIp,
          decision: 'APPROVED',
        },
      });

      if (existingIpClaim) {
        await recordSecurityLog({
          userId: user.id,
          email: user.email,
          req,
          eventType: 'TRIAL_DUPLICATE_IP_BLOCKED',
          metadata: { ipAddress: clientIp, existingClaimId: existingIpClaim.id },
        });
        return res.status(400).json({
          success: false,
          error: { message: 'A Free 1-Day Trial key has already been claimed from this network or IP address. Only 1 trial is permitted per network.' },
        });
      }

      // Subnet rate limit (/24 prefix, max 2 claims per week)
      const subnetPrefix = getSubnetPrefix(clientIp);
      if (subnetPrefix) {
        const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);
        const subnetClaims = await prisma.trialClaim.count({
          where: {
            ipAddress: { startsWith: subnetPrefix },
            decision: 'APPROVED',
            createdAt: { gte: sevenDaysAgo },
          },
        });

        if (subnetClaims >= 2) {
          await recordSecurityLog({
            userId: user.id,
            email: user.email,
            req,
            eventType: 'TRIAL_SUBNET_LIMIT_EXCEEDED',
            metadata: { ipAddress: clientIp, subnetPrefix, subnetClaims },
          });
          return res.status(400).json({
            success: false,
            error: { message: 'Free trial limit exceeded for your network block. Free trials are limited to 2 per network block per week.' },
          });
        }
      }
    }

    const keyMaterial = await generateProviderApiKey({ isTrial: true });
    const { rawKeySecret, keyPrefix, keyHash, displayKey, providerId } = keyMaterial;

    const activationTime = new Date();
    const expiryTime = new Date(activationTime.getTime() + 24 * 3600 * 1000);
    const nextResetTime = new Date(activationTime.getTime() + 5 * 3600 * 1000);

    const [apiKey, trialClaim, subscription] = await prisma.$transaction([
      prisma.apiKey.create({
        data: {
          userId: user.id,
          providerId,
          keyPrefix,
          keyHash,
          displayKey,
          keyEncrypted: encryptText(rawKeySecret),
          name: `Claude Max Free Trial (24h)`,
          type: 'trial',
          status: 'active',
          purchasedTokens: 200000n,
          tokensUsed: 0n,
          tokensRemaining: 200000n,
          expiresAt: expiryTime,
          plan: 'Free Trial',
          rateLimitRpm: 100,
          maxConcurrency: 2,
        },
      }),
      prisma.trialClaim.create({
        data: {
          userId: user.id,
          email: user.email,
          ipAddress: clientIp,
          decision: 'APPROVED',
          riskScore: 0.0,
        },
      }),
      prisma.subscription.create({
        data: {
          userId: user.id,
          planId: 'free_trial',
          planName: 'Free Trial',
          activationTime,
          expiryTime,
          quotaLimit: 200000n,
          quotaWindowHours: 5,
          currentUsage: 0n,
          nextResetTime,
          status: 'ACTIVE',
        },
      }),
    ]);

    await prisma.subscription.update({
      where: { id: subscription.id },
      data: { apiKeyId: apiKey.id },
    });

    await prisma.trialClaim.update({
      where: { id: trialClaim.id },
      data: { apiKeyId: apiKey.id },
    });

    await prisma.notification.create({
      data: {
        userId: user.id,
        title: 'Free 1-Day Trial Activated! 🎉',
        message: 'Your 200k Tokens / 5-Hour Free Trial is now active for 24 hours.',
        type: 'success',
      },
    });

    // Set persistent device cookie to prevent multi-account browser abuse
    res.cookie('ld_tc', '1', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 365 * 24 * 3600 * 1000,
    });

    res.json({
      success: true,
      message: 'Free Trial activated successfully!',
      key: rawKeySecret,
      rawKeySecret,
      trial: {
        apiKeyDisplay: displayKey,
        rawKeySecret,
        activationTime,
        expiryTime,
        quotaDisplay: '200K TOKENS / 5 HOURS',
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// GET /api/user/trial/status (supports both authenticated and unauthenticated queries)
router.get('/trial/status', optionalAuthenticateJwt, async (req: AuthRequest, res: Response) => {
  try {
    const killswitch = await prisma.systemSetting.findUnique({ where: { key: 'trials_disabled' } });
    const isPaused = killswitch?.value === 'true';

    // If caller is unauthenticated, return global trial availability
    if (!req.user) {
      return res.json({
        success: true,
        isPaused,
        trialsDisabled: isPaused,
        isEligible: !isPaused,
        hasClaimed: false,
        canClaim: !isPaused,
        status: isPaused ? 'PAUSED' : 'ACTIVE_AVAILABLE',
        message: isPaused
          ? 'Free trial is currently paused for all customers.'
          : 'Free trial is live and available for new accounts.',
      });
    }

    const user = req.user;

    // Check emergency killswitch when authenticated
    if (isPaused) {
      const claim = await prisma.trialClaim.findFirst({
        where: { userId: user.id },
        include: { apiKey: true },
      });
      return res.json({
        success: true,
        isPaused: true,
        trialsDisabled: true,
        isEligible: false,
        hasClaimed: !!claim,
        canClaim: false,
        status: 'PAUSED',
        message: 'Free trial is currently paused for all customers.',
      });
    }

    const clientIp = (req.headers['x-forwarded-for'] as string || req.socket.remoteAddress || req.ip || '').split(',')[0].trim();
    const claim = await prisma.trialClaim.findFirst({
      where: { userId: user.id },
      include: { apiKey: true },
    });

    const existingSub = await prisma.subscription.findFirst({
      where: { userId: user.id },
    });

    if (!claim) {
      // Check if IP already claimed
      if (clientIp && clientIp !== '127.0.0.1' && clientIp !== '::1') {
        const ipClaim = await prisma.trialClaim.findFirst({
          where: { ipAddress: clientIp, decision: 'APPROVED' },
        });
        if (ipClaim) {
          return res.json({
            success: true,
            isPaused: false,
            trialsDisabled: false,
            isEligible: false,
            hasClaimed: true,
            canClaim: false,
            status: 'IP_ALREADY_CLAIMED',
            message: 'A trial key has already been issued from this network/IP address.',
          });
        }
      }

      if (existingSub) {
        return res.json({
          success: true,
          isPaused: false,
          trialsDisabled: false,
          isEligible: false,
          hasClaimed: false,
          canClaim: false,
          status: 'HAS_EXISTING_SUBSCRIPTION',
          message: 'Account already has an active or previous subscription.',
        });
      }

      return res.json({
        success: true,
        isPaused: false,
        trialsDisabled: false,
        isEligible: true,
        hasClaimed: false,
        canClaim: true,
        status: 'NOT_CLAIMED',
        message: 'Ready to claim.',
      });
    }

    const sub = await prisma.subscription.findFirst({
      where: { userId: user.id, planId: 'free_trial' },
    });

    const isExpired = sub ? new Date() > sub.expiryTime : false;

    res.json({
      success: true,
      isPaused: false,
      trialsDisabled: false,
      isEligible: false,
      hasClaimed: true,
      canClaim: false,
      status: isExpired ? 'EXPIRED' : 'ACTIVE',
      expiryTime: sub?.expiryTime || null,
      claimedAt: claim.createdAt,
      message: isExpired ? 'Your Free Trial has expired.' : 'Your Free Trial is currently active.',
    });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// GET /api/user/keys — List User's Own API Keys (IDOR Protected, Ultra-Fast Parallel Resolution)
router.get('/keys', authenticateJwt, requireVerifiedEmail, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    // Execute user access checks and key retrieval in parallel for ultra-low latency (<200ms)
    const [userRecord, paidOrder, paidSub, keys] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { hasStudioAccess: true },
      }),
      prisma.order.findFirst({
        where: { userId, paymentStatus: 'PAID' },
      }),
      prisma.subscription.findFirst({
        where: { userId, status: 'active' },
      }),
      prisma.apiKey.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    const isPaidCustomer = Boolean(paidOrder || paidSub || userRecord?.hasStudioAccess);

    const mappedKeys = await Promise.all(
      keys.map(async (k) => {
        const isWindow = (k.billingType || 'window') === 'window';
        let effectiveRemaining = k.tokensRemaining;
        let activeReservations = 0n;
        let isOverAllocated = false;
        let quotaMetrics: any = null;

        if (isWindow) {
          quotaMetrics = await calculateKeyQuota(k);
          effectiveRemaining = BigInt(quotaMetrics.availableQuota);
          isOverAllocated = BigInt(quotaMetrics.currentCycleUsage) >= BigInt(quotaMetrics.quotaLimit) && BigInt(quotaMetrics.quotaLimit) > 0n;
        } else if (k.billingType === 'token') {
          quotaMetrics = await calculateKeyQuota(k);
          effectiveRemaining = BigInt(quotaMetrics.availableQuota);
          isOverAllocated = effectiveRemaining <= 0n;
        } else if (k.billingType === 'credit') {
          isOverAllocated = Number(k.creditBalanceUsd || 0) <= 0;
        }

        const isExpired = Boolean(k.expiresAt && new Date(k.expiresAt) < new Date());
        const isExhausted = isOverAllocated || (k.billingType === 'credit' && Number(k.creditBalanceUsd || 0) <= 0);
        const keyFailureResolution = computeKeyResolution({
          status: k.status,
          isExpired,
          isExhausted,
          billingType: k.billingType || 'window',
          plan: k.plan || undefined,
          creditBalanceUsd: k.creditBalanceUsd !== null ? Number(k.creditBalanceUsd) : undefined,
          tokensRemaining: effectiveRemaining.toString(),
        });

        return {
          id: k.id,
          name: k.name,
          displayKey: k.displayKey,
          keyPrefix: k.keyPrefix,
          type: k.type,
          status: k.status,
          plan: k.plan,
          allowedModels: k.allowedModels || 'all',
          allowedModelFamilies: k.allowedModelFamilies || 'all',
          purchasedTokens: quotaMetrics ? quotaMetrics.quotaLimit : (k.purchasedTokens?.toString() ?? '0'),
          tokensUsed: quotaMetrics ? quotaMetrics.currentCycleUsage : (k.tokensUsed?.toString() ?? '0'),
          currentCycleUsage: quotaMetrics ? quotaMetrics.currentCycleUsage : (k.tokensUsed?.toString() ?? '0'),
          tokensRemaining: effectiveRemaining.toString(),
          availableQuota: effectiveRemaining.toString(),
          rawTokensRemaining: k.tokensRemaining?.toString() ?? '0',
          previousCycleUsage: quotaMetrics?.previousCycleUsage || '0',
          lifetimeTokensUsed: quotaMetrics?.lifetimeTokensUsed || (k.tokensUsed?.toString() ?? '0'),
          nextResetIso: quotaMetrics?.nextResetIso || null,
          secondsUntilReset: quotaMetrics?.secondsUntilReset ?? null,
          activeReservations: activeReservations.toString(),
          isOverAllocated,
          keyFailureResolution,
          totalInputTokens: k.totalInputTokens?.toString() ?? '0',
          totalOutputTokens: k.totalOutputTokens?.toString() ?? '0',
          billingType: k.billingType || 'window',
          billingClassification: quotaMetrics?.billingClassification || (k.billingType === 'credit' ? 'API_CREDITS' : k.billingType === 'token' ? 'CONSUMABLE_TOKENS' : 'ROLLING_WINDOW'),
          creditBalanceUsd: k.creditBalanceUsd !== null && k.creditBalanceUsd !== undefined ? Number(k.creditBalanceUsd) : 0,
          totalCreditsUsedUsd: k.totalCreditsUsedUsd !== null && k.totalCreditsUsedUsd !== undefined ? Number(k.totalCreditsUsedUsd) : 0,
          expiresAt: k.expiresAt,
          lastPlatform: k.lastPlatform || null,
          lastUsedAt: k.lastUsedAt || null,
          createdAt: k.createdAt,
          canReveal: Boolean(k.keyEncrypted && k.keyEncrypted.trim().length > 0),
        };
      })
    );

    res.json({
      isPaidCustomer,
      keys: mappedKeys,
    });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// DELETE /api/user/keys/:id — Revoke User's API Key (IDOR Protected)
router.delete('/keys/:id', authenticateJwt, requireVerifiedEmail, async (req: AuthRequest, res: Response) => {
  try {
    const key = await prisma.apiKey.findFirst({
      where: { id: req.params.id, userId: req.user!.id },
    });

    if (!key) {
      return res.status(404).json({ error: { message: 'API key not found or unauthorized.' } });
    }

    await prisma.apiKey.update({
      where: { id: key.id },
      data: { status: 'revoked' },
    });
    invalidateKeyCache(key.id);

    await recordSecurityLog({
      userId: req.user!.id,
      email: req.user!.email,
      req,
      eventType: 'API_KEY_REVOKED',
      metadata: { apiKeyId: key.id },
    });

    res.json({ success: true, message: 'API key revoked successfully.' });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// POST /api/user/keys/:id/reveal — Decrypt and securely reveal the user's secret API key (IDOR Protected)
router.post('/keys/:id/reveal', authenticateJwt, requireVerifiedEmail, async (req: AuthRequest, res: Response) => {
  try {
    const user = req.user!;
    const key = await prisma.apiKey.findFirst({
      where: { id: req.params.id, userId: user.id },
    });

    if (!key) {
      return res.status(404).json({ error: { message: 'API key not found or unauthorized.' } });
    }

    if (!key.keyEncrypted) {
      return res.status(400).json({ error: { message: 'Raw secret key cannot be revealed for this legacy key.' } });
    }

    const rawKeySecret = decryptText(key.keyEncrypted);

    // ONE-TIME VIEW OPTION: Permanently clear keyEncrypted so it can never be viewed again
    await prisma.apiKey.update({
      where: { id: key.id },
      data: { keyEncrypted: null },
    });

    await recordSecurityLog({
      userId: user.id,
      email: user.email,
      req,
      eventType: 'API_KEY_SECRET_REVEALED',
      metadata: { apiKeyId: key.id, displayKey: key.displayKey },
    });

    res.json({
      success: true,
      key: {
        id: key.id,
        name: key.name,
        displayKey: key.displayKey,
        rawKeySecret,
        plan: key.plan,
        billingType: key.billingType,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// GET /api/user/plan — Get Current User Plan Details (Derived strictly from req.user.id)
router.get('/plan', authenticateJwt, async (req: AuthRequest, res: Response) => {
  try {
    const entitlementsResult = await resolveCustomerEntitlements(req.user!.id);
    const primary = entitlementsResult.activeSubscription;
    const summary = entitlementsResult.summary;

    res.json({
      success: true,
      hasActivePlan: entitlementsResult.hasActivePlan,
      planName: primary ? primary.planName : 'No Active Plan',
      status: req.user!.emailVerified ? 'active' : 'pending_verification',
      billingType: primary ? primary.billingType : 'window',
      creditBalanceUsd: summary.totalCreditBalanceUsd,
      tokensRemaining: summary.totalTokensRemaining,
      windowAllowance: primary && primary.billingType === 'window' ? primary.quotaLimit : '0',
      activeKeysCount: entitlementsResult.activeEntitlements.length,
      activeSubscription: primary,
      activeEntitlements: entitlementsResult.activeEntitlements,
      summary,
    });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// GET /api/user/usage — Get Current User Usage & Metrics (Derived strictly from req.user.id)
router.get('/usage', authenticateJwt, async (req: AuthRequest, res: Response) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const offset = Math.max(0, Number(req.query.offset) || 0);

    const keys = await prisma.apiKey.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
    });

    const keyIds = keys.map((k) => k.id);

    // Concurrently fetch key window metrics, recent requests, ledgers, and token telemetry in parallel
    const [keyMetricsResults, recentRequests, ledgerEntries, rawCreditLedgerEntries, userReqAgg] = await Promise.all([
      Promise.all(keys.map(async (k) => {
        const bType = k.billingType === 'credit' ? 'credit' : k.billingType === 'token' ? 'token' : 'window';
        if (bType === 'credit') {
          const bal = Number(k.creditBalanceUsd || 0);
          const used = Number(k.totalCreditsUsedUsd || 0);
          return {
            id: k.id,
            name: k.name || k.plan || 'API Credit Key',
            displayKey: k.displayKey,
            plan: k.plan,
            status: k.status,
            billingType: 'credit' as const,
            expiresAt: k.expiresAt,
            isCredit: true,
            creditBalanceUsd: bal,
            totalCreditsUsedUsd: used,
            totalCreditsGrantedUsd: bal + used,
            purchasedTokens: 0n,
            tokensUsed: 0n,
            remainingAllowance: 0n,
            lifetimeTokensUsed: 0n,
            previousCycleUsage: 0n,
          };
        } else {
          const quota = await calculateKeyQuota(k, new Date());
          return {
            id: k.id,
            name: k.name || k.plan || (bType === 'token' ? 'Token Pack Key' : '5-Hour Rolling Key'),
            displayKey: k.displayKey,
            plan: k.plan,
            status: k.status,
            billingType: bType as 'token' | 'window',
            expiresAt: k.expiresAt,
            isCredit: false,
            creditBalanceUsd: 0,
            totalCreditsUsedUsd: 0,
            purchasedTokens: BigInt(quota.quotaLimit),
            tokensUsed: BigInt(quota.currentCycleUsage),
            remainingAllowance: BigInt(quota.availableQuota),
            lifetimeTokensUsed: BigInt(quota.lifetimeTokensUsed),
            previousCycleUsage: BigInt(quota.previousCycleUsage),
            nextResetTime: bType === 'window' ? (quota as any).nextResetTime || null : null,
            secondsUntilReset: bType === 'window' ? (quota as any).secondsUntilReset ?? null : null,
          };
        }
      })),
      keyIds.length > 0 ? prisma.apiRequest.findMany({
        where: { apiKeyId: { in: keyIds } },
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
        select: {
          id: true,
          model: true,
          endpoint: true,
          statusCode: true,
          errorCode: true,
          errorMessage: true,
          billingPlanType: true,
          inputTokens: true,
          outputTokens: true,
          cachedTokens: true,
          reasoningTokens: true,
          totalTokens: true,
          costDeductedUsd: true,
          latencyMs: true,
          streaming: true,
          usageSource: true,
          createdAt: true,
        },
      }) : Promise.resolve([]),
      prisma.tokenLedger.findMany({
        where: { userId: req.user!.id },
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
        select: {
          id: true,
          amount: true,
          balanceAfter: true,
          type: true,
          reference: true,
          notes: true,
          createdAt: true,
        },
      }),
      prisma.customerUsageCreditLedger.findMany({
        where: { userId: req.user!.id },
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
        select: {
          id: true,
          type: true,
          amount: true,
          balanceBefore: true,
          balanceAfter: true,
          currency: true,
          model: true,
          inputTokens: true,
          outputTokens: true,
          cachedTokens: true,
          reference: true,
          notes: true,
          createdAt: true,
        },
      }),
      keyIds.length > 0 ? prisma.apiRequest.aggregate({
        where: { apiKeyId: { in: keyIds } },
        _sum: { cachedTokens: true },
        _avg: { latencyMs: true },
      }) : Promise.resolve({ _sum: { cachedTokens: 0 }, _avg: { latencyMs: 0 } }),
    ]);

    let totalPurchased = 0n;
    let totalUsed = 0n;
    let totalRemaining = 0n;
    let totalLifetimeTokensUsed = 0n;
    let totalPreviousCycleUsed = 0n;
    let totalCreditBalanceUsd = 0;
    let totalCreditsUsedUsd = 0;
    let hasCreditKey = false;

    for (const res of keyMetricsResults) {
      if (res.isCredit) {
        hasCreditKey = true;
        totalCreditBalanceUsd += res.creditBalanceUsd;
        totalCreditsUsedUsd += res.totalCreditsUsedUsd;
      } else {
        totalPurchased += res.purchasedTokens;
        totalUsed += res.tokensUsed;
        totalRemaining += res.remainingAllowance;
        totalLifetimeTokensUsed += res.lifetimeTokensUsed || 0n;
        totalPreviousCycleUsed += res.previousCycleUsage || 0n;
      }
    }

    // No default allowance for keyless users - must be assigned by admin or purchased
    if (totalPurchased === 0n && !hasCreditKey) {
      totalPurchased = 0n;
      totalRemaining = 0n;
    }

    const modelPricingRows = hasCreditKey
      ? await prisma.model.findMany({
          select: { modelId: true, inputPrice: true, outputPrice: true },
        })
      : [];
    const modelPriceMap = new Map(modelPricingRows.map((m) => [m.modelId, m]));

    const activeSub = await prisma.subscription.findFirst({
      where: { userId: req.user!.id, status: { in: ['ACTIVE', 'EXPIRING', 'active'] } },
      orderBy: { createdAt: 'desc' },
    });
    const subQuota = activeSub ? await reconcileSubscriptionCycle(activeSub.id, new Date()) : null;

    const keyTypes = Array.from(new Set(keyMetricsResults.map((km) => km.billingType)));
    const primaryBillingType = keyTypes.length === 1 ? keyTypes[0] : (hasCreditKey ? 'credit' : keyTypes[0] || 'window');

    const keyUsages = keyMetricsResults.map((km) => {
      if (km.billingType === 'credit') {
        return {
          id: km.id,
          name: km.name,
          displayKey: km.displayKey,
          plan: km.plan,
          status: km.status,
          billingType: 'credit',
          expiresAt: km.expiresAt,
          creditBalanceUsd: Math.round(km.creditBalanceUsd * 100) / 100,
          totalCreditsUsedUsd: Math.round(km.totalCreditsUsedUsd * 100) / 100,
          totalCreditsGrantedUsd: Math.round((km.totalCreditsGrantedUsd || 0) * 100) / 100,
        };
      }
      if (km.billingType === 'token') {
        return {
          id: km.id,
          name: km.name,
          displayKey: km.displayKey,
          plan: km.plan,
          status: km.status,
          billingType: 'token',
          expiresAt: km.expiresAt,
          purchasedTokens: km.purchasedTokens.toString(),
          tokensUsed: km.tokensUsed.toString(),
          tokensRemaining: km.remainingAllowance.toString(),
        };
      }
      return {
        id: km.id,
        name: km.name,
        displayKey: km.displayKey,
        plan: km.plan,
        status: km.status,
        billingType: 'window',
        expiresAt: km.expiresAt,
        windowAllowance: km.purchasedTokens.toString(),
        windowTokensUsed: km.tokensUsed.toString(),
        windowTokensRemaining: km.remainingAllowance.toString(),
        nextResetTime: (km as any).nextResetTime || subQuota?.nextResetTime || null,
        secondsUntilReset: (km as any).secondsUntilReset ?? subQuota?.secondsUntilReset ?? null,
      };
    });

    res.json({
      billingType: primaryBillingType,
      keyTypes,
      keyUsages,
      totalPurchased: totalPurchased.toString(),
      totalUsed: totalUsed.toString(),
      currentCycleUsage: totalUsed.toString(),
      totalRemaining: totalRemaining.toString(),
      availableQuota: totalRemaining.toString(),
      lifetimeTokensUsed: totalLifetimeTokensUsed.toString(),
      previousCycleUsage: totalPreviousCycleUsed.toString(),
      totalCachedTokens: (userReqAgg._sum.cachedTokens ?? 0).toString(),
      avgLatencyMs: Math.round(userReqAgg._avg.latencyMs ?? 0),
      nextResetTime: subQuota?.nextResetTime || null,
      nextResetIso: subQuota?.nextResetIso || null,
      secondsUntilReset: subQuota?.secondsUntilReset ?? null,
      hasCreditKey,
      creditBalanceUsd: Math.round(totalCreditBalanceUsd * 100) / 100,
      totalCreditsUsedUsd: Math.round(totalCreditsUsedUsd * 100) / 100,
      creditLedgerEntries: rawCreditLedgerEntries,
      activeKeysCount: keys.filter(k => k.status === 'active').length,
      recentRequests: recentRequests.map(r => {
        const friendly = r.statusCode >= 400 ? computeFriendlyError({
          statusCode: r.statusCode,
          errorCode: (r as any).errorCode,
          errorMessage: (r as any).errorMessage,
          model: r.model,
          billingPlanType: (r as any).billingPlanType,
        }) : null;
        const inTok = Number(r.inputTokens ?? 0);
        const outTok = Number(r.outputTokens ?? 0);
        const totalCost = (r as any).costDeductedUsd ? Number((r as any).costDeductedUsd) : 0;
        const isCreditReq = hasCreditKey || (r as any).billingPlanType === 'credit';
        let inputCreditsUsedUsd = 0;
        let outputCreditsUsedUsd = 0;
        if (isCreditReq && totalCost > 0) {
          const mRec = modelPriceMap.get(r.model);
          const inRate = mRec?.inputPrice ?? 3.0;
          const outRate = mRec?.outputPrice ?? 15.0;
          const rawIn = (inTok / 1_000_000) * inRate;
          const rawOut = (outTok / 1_000_000) * outRate;
          const rawSum = rawIn + rawOut;
          if (rawSum > 0) {
            inputCreditsUsedUsd = Number(((totalCost * rawIn) / rawSum).toFixed(6));
            outputCreditsUsedUsd = Number((totalCost - inputCreditsUsedUsd).toFixed(6));
          } else if (inTok + outTok > 0) {
            inputCreditsUsedUsd = Number(((totalCost * inTok) / (inTok + outTok)).toFixed(6));
            outputCreditsUsedUsd = Number((totalCost - inputCreditsUsedUsd).toFixed(6));
          }
        }
        return {
          ...r,
          exactFailureReason: r.statusCode >= 400 ? (friendly?.simpleReason || (r as any).errorMessage || (r as any).errorCode || `HTTP ${r.statusCode} Request Failed`) : null,
          friendlyError: friendly,
          inputTokens: inTok.toString(),
          outputTokens: outTok.toString(),
          promptTokens: inTok.toString(),
          completionTokens: outTok.toString(),
          cachedTokens: (r.cachedTokens ?? 0).toString(),
          reasoningTokens: (r.reasoningTokens ?? 0).toString(),
          totalTokens: (r.totalTokens ?? 0).toString(),
          latencyMs: r.latencyMs ?? 0,
          costDeductedUsd: totalCost,
          inputCreditsUsedUsd: isCreditReq ? inputCreditsUsedUsd : undefined,
          outputCreditsUsedUsd: isCreditReq ? outputCreditsUsedUsd : undefined,
          formattedLatency: (r.latencyMs || 0) >= 1000
            ? `${((r.latencyMs || 0) / 1000).toFixed(2)}s`
            : `${r.latencyMs || 0}ms`,
        };
      }),
      ledgerEntries: ledgerEntries.map(l => ({
        ...l,
        amount: (l.amount ?? 0n).toString(),
        balanceAfter: (l.balanceAfter ?? 0n).toString(),
      })),
    });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// POST /api/user/resolve-error — Verified Error Diagnostic & Resolution Helper
router.post('/resolve-error', authenticateJwt, async (req: AuthRequest, res: Response) => {
  try {
    const { statusCode, errorCode, errorMessage, model, billingPlanType } = req.body || {};
    const resolution = computeFriendlyError({
      statusCode: Number(statusCode) || 500,
      errorCode,
      errorMessage,
      model,
      billingPlanType,
    });
    res.json({ success: true, resolution });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// GET /api/user/transactions — Unified Customer Transaction & Ledger History (IDOR Protected)
router.get('/transactions', authenticateJwt, async (req: AuthRequest, res: Response) => {
  try {
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const offset = Math.max(0, Number(req.query.offset) || 0);

    const [creditLedgers, tokenLedgers, purchases] = await Promise.all([
      prisma.customerUsageCreditLedger.findMany({
        where: { userId: req.user!.id },
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
        select: {
          id: true,
          type: true,
          amount: true,
          balanceBefore: true,
          balanceAfter: true,
          currency: true,
          model: true,
          reference: true,
          notes: true,
          createdAt: true,
        },
      }),
      prisma.tokenLedger.findMany({
        where: { userId: req.user!.id },
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit,
        select: {
          id: true,
          type: true,
          amount: true,
          balanceAfter: true,
          reference: true,
          notes: true,
          createdAt: true,
        },
      }),
      prisma.purchase.findMany({
        where: { userId: req.user!.id },
        orderBy: { purchaseDate: 'desc' },
        skip: offset,
        take: limit,
        select: {
          id: true,
          productName: true,
          description: true,
          amountPaid: true,
          channel: true,
          status: true,
          referenceId: true,
          purchaseDate: true,
        },
      }),
    ]);

    res.json({
      success: true,
      creditTransactions: creditLedgers,
      tokenTransactions: tokenLedgers.map((t) => ({
        ...t,
        amount: t.amount.toString(),
        balanceAfter: t.balanceAfter.toString(),
      })),
      purchases,
    });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// GET /api/user/support & /api/user/tickets — List Customer's Own Support Tickets (IDOR Protected)
router.get(['/support', '/tickets'], authenticateJwt, async (req: AuthRequest, res: Response) => {
  try {
    const tickets = await prisma.supportTicket.findMany({
      where: { userId: req.user!.id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        messages: {
          include: { sender: { select: { id: true, name: true, role: true } } },
          orderBy: { createdAt: 'asc' },
        },
        _count: { select: { messages: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });
    // Return both formatted structure and array for full frontend compatibility
    res.json(tickets);
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// POST /api/user/support & /api/user/tickets — Create Support Ticket (Linked strictly to req.user.id)
router.post(['/support', '/tickets'], authenticateJwt, async (req: AuthRequest, res: Response) => {
  const { subject, priority, category, message, content } = req.body;
  const initialText = message || content;

  if (!subject || typeof subject !== 'string' || !subject.trim()) {
    return res.status(400).json({ error: { message: 'Subject is required.' } });
  }
  if (!initialText || typeof initialText !== 'string' || !initialText.trim()) {
    return res.status(400).json({ error: { message: 'Initial message description is required.' } });
  }

  try {
    const ticket = await prisma.supportTicket.create({
      data: {
        userId: req.user!.id,
        subject: subject.trim(),
        priority: priority || 'Normal',
        category: category || 'Technical issue',
        status: 'Open',
        messages: {
          create: {
            senderId: req.user!.id,
            senderRole: 'user',
            content: initialText.trim(),
          },
        },
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        messages: {
          include: { sender: { select: { id: true, name: true, role: true } } },
          orderBy: { createdAt: 'asc' },
        },
        _count: { select: { messages: true } },
      },
    });

    // Create Notification for Admin
    try {
      await prisma.notification.create({
        data: {
          userId: req.user!.id,
          title: 'New Support Ticket Created',
          message: `Ticket #${ticket.id.slice(0, 8)} (${ticket.subject}) opened by ${req.user!.email}`,
          type: 'support',
        },
      });
    } catch (_) {}

    res.status(201).json(ticket);
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// GET /api/user/support/:id & /api/user/tickets/:id — Get Specific Support Ticket (Strict IDOR Protection)
router.get(['/support/:id', '/tickets/:id'], authenticateJwt, async (req: AuthRequest, res: Response) => {
  try {
    const ticket = await prisma.supportTicket.findFirst({
      where: { id: req.params.id, userId: req.user!.id },
      include: {
        user: { select: { id: true, name: true, email: true } },
        messages: {
          include: { sender: { select: { id: true, name: true, role: true } } },
          orderBy: { createdAt: 'asc' },
        },
        _count: { select: { messages: true } },
      },
    });

    if (!ticket) {
      return res.status(404).json({ error: { message: 'Support ticket not found or unauthorized.' } });
    }

    res.json(ticket);
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

// POST /api/user/support/:id/reply & /api/user/tickets/:id/messages — Customer Reply (IDOR Protected)
router.post(['/support/:id/reply', '/tickets/:id/messages', '/support/:id/messages', '/tickets/:id/reply'], authenticateJwt, async (req: AuthRequest, res: Response) => {
  const { content, message } = req.body;
  const replyBody = content || message;

  if (!replyBody || typeof replyBody !== 'string' || !replyBody.trim()) {
    return res.status(400).json({ error: { message: 'Reply message cannot be empty.' } });
  }

  try {
    const ticket = await prisma.supportTicket.findFirst({
      where: { id: req.params.id, userId: req.user!.id },
    });

    if (!ticket) {
      return res.status(404).json({ error: { message: 'Support ticket not found or unauthorized.' } });
    }

    const msg = await prisma.ticketMessage.create({
      data: {
        ticketId: ticket.id,
        senderId: req.user!.id,
        senderRole: 'user',
        content: replyBody.trim(),
      },
      include: {
        sender: { select: { id: true, name: true, role: true } },
      },
    });

    await prisma.supportTicket.update({
      where: { id: ticket.id },
      data: { status: 'Awaiting Support', updatedAt: new Date() },
    });

    res.status(201).json({ success: true, message: msg });
  } catch (err: any) {
    res.status(500).json({ error: { message: err.message } });
  }
});

export default router;

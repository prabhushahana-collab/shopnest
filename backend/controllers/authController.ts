import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.ts';
import { store, toSafeUser } from '../repositories/store.ts';
import { signAuthToken } from '../utils/jwt.ts';
import { asCleanString, isValidEmail } from '../utils/validation.ts';

let adminSetupLock = false;

export async function getAdminSetupStatus(_req: Request, res: Response): Promise<void> {
  const envConfigured = Boolean(
    process.env.ADMIN_EMAIL?.trim() && process.env.ADMIN_PASSWORD?.trim()
  );
  const exists = envConfigured || (await store.hasAnyAdmin());
  res.json({ adminConfigured: exists, envManaged: envConfigured });
}

export async function setupInitialAdmin(req: Request, res: Response): Promise<void> {
  const envConfigured = Boolean(
    process.env.ADMIN_EMAIL?.trim() && process.env.ADMIN_PASSWORD?.trim()
  );
  if (envConfigured) {
    res.status(403).json({
      message: 'Admin credentials are managed via server environment configuration.',
    });
    return;
  }

  if (adminSetupLock) {
    res.status(409).json({ message: 'Admin setup is currently in progress.' });
    return;
  }

  adminSetupLock = true;
  try {
    const alreadyExists = await store.hasAnyAdmin();
    if (alreadyExists) {
      res.status(403).json({
        message: 'An administrator account has already been configured.',
      });
      return;
    }

    const name = asCleanString(req.body?.name, 80);
    const email = asCleanString(req.body?.email, 160)?.toLowerCase() ?? null;
    const password = typeof req.body?.password === 'string' ? req.body.password : null;

    if (!name || name.length < 2) {
      res.status(400).json({ message: 'Name must be at least 2 characters.' });
      return;
    }
    if (!email || !isValidEmail(email)) {
      res.status(400).json({ message: 'Please provide a valid email address.' });
      return;
    }
    if (!password || password.length < 8 || password.length > 128) {
      res.status(400).json({
        message: 'Admin password must be between 8 and 128 characters.',
      });
      return;
    }

    const existing = await store.findUserByEmail(email);
    if (existing) {
      res.status(409).json({ message: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await store.createUser({
      name,
      email,
      passwordHash,
      role: 'admin',
    });

    const token = signAuthToken(user._id, user.role);
    res.status(201).json({
      token,
      user: toSafeUser(user),
    });
  } finally {
    adminSetupLock = false;
  }
}

export async function register(req: Request, res: Response): Promise<void> {
  const name = asCleanString(req.body?.name, 80);
  const email = asCleanString(req.body?.email, 160)?.toLowerCase() ?? null;
  const password = typeof req.body?.password === 'string' ? req.body.password : null;

  if (!name || name.length < 2) {
    res.status(400).json({ message: 'Please enter your full name (at least 2 characters).' });
    return;
  }
  if (!email || !isValidEmail(email)) {
    res.status(400).json({ message: 'Please enter a valid email address.' });
    return;
  }
  if (!password || password.length < 6 || password.length > 128) {
    res.status(400).json({ message: 'Password must be between 6 and 128 characters.' });
    return;
  }

  const existing = await store.findUserByEmail(email);
  if (existing) {
    res.status(409).json({ message: 'An account with this email already exists.' });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  // Always enforce customer role on public registration
  const user = await store.createUser({
    name,
    email,
    passwordHash,
    role: 'customer',
  });

  const token = signAuthToken(user._id, user.role);
  res.status(201).json({
    token,
    user: toSafeUser(user),
  });
}

export async function login(req: Request, res: Response): Promise<void> {
  const email = asCleanString(req.body?.email, 160)?.toLowerCase() ?? null;
  const password = typeof req.body?.password === 'string' ? req.body.password : null;

  if (!email || !password) {
    res.status(400).json({ message: 'Email and password are required.' });
    return;
  }

  const user = await store.findUserByEmail(email);
  if (!user) {
    res.status(401).json({ message: 'Invalid email or password.' });
    return;
  }

  const matches = await bcrypt.compare(password, user.password);
  if (!matches) {
    res.status(401).json({ message: 'Invalid email or password.' });
    return;
  }

  const token = signAuthToken(user._id, user.role);
  res.json({
    token,
    user: toSafeUser(user),
  });
}

export async function getProfile(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }
  res.json({ user: toSafeUser(req.user) });
}

export async function updateProfile(
  req: AuthenticatedRequest,
  res: Response
): Promise<void> {
  if (!req.user) {
    res.status(401).json({ message: 'Authentication required' });
    return;
  }

  const name = req.body?.name !== undefined ? asCleanString(req.body.name, 80) : undefined;
  if (name !== undefined && (!name || name.length < 2)) {
    res.status(400).json({ message: 'Name must be at least 2 characters.' });
    return;
  }

  const rawAddress = req.body?.address;
  let address:
    | {
        street?: string;
        city?: string;
        state?: string;
        postalCode?: string;
        country?: string;
        phone?: string;
      }
    | undefined;

  if (rawAddress && typeof rawAddress === 'object' && !Array.isArray(rawAddress)) {
    address = {
      street: asCleanString(rawAddress.street, 180) ?? '',
      city: asCleanString(rawAddress.city, 80) ?? '',
      state: asCleanString(rawAddress.state, 80) ?? '',
      postalCode: asCleanString(rawAddress.postalCode, 30) ?? '',
      country: asCleanString(rawAddress.country, 80) ?? 'United States',
      phone: asCleanString(rawAddress.phone, 40) ?? '',
    };
  }

  const updated = await store.updateUserProfile(req.user._id, {
    name: name ?? undefined,
    address,
  });

  if (!updated) {
    res.status(404).json({ message: 'User not found.' });
    return;
  }

  res.json({ user: toSafeUser(updated) });
}

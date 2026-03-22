import { v4 as uuidv4 } from 'uuid';
import { hashPassword, verifyPassword, createToken } from '../auth';
import { userRepo } from '../repos/userRepo';
import { schoolRepo } from '../repos/schoolRepo';
import { shortId, clean } from '../shared/helpers';
import { AppError } from '../shared/errors';
import { requireTenantCapacity } from '../shared/guards';

export const authService = {
  async login(data: any) {
    const { email, password } = data;
    if (!email || !password) throw new AppError(400, 'Email and password required');

    const found: any = await userRepo.findByEmail(email);
    if (!found) throw new AppError(401, 'Invalid credentials');
    if (!verifyPassword(password, found.password_hash)) throw new AppError(401, 'Invalid credentials');

    const school = await schoolRepo.findById(found.school_id);
    const token = createToken(found.user_id, found.role, found.school_id);
    const { _id, password_hash, ...userData } = found;

    return { access_token: token, user: userData, school: clean(school) };
  },

  async register(data: any) {
    const { email, password, name, role, school_id } = data;
    if (!email || !password || !name || !role || !school_id) throw new AppError(400, 'All fields required');
    if (!['student', 'parent', 'teacher', 'admin'].includes(role)) throw new AppError(400, 'Invalid role');

    const existing = await userRepo.findByEmail(email);
    if (existing) throw new AppError(400, 'Email already registered');

    const school = await schoolRepo.findById(school_id);
    if (!school) throw new AppError(400, 'School not found');

    if (role === 'student' || role === 'teacher') {
      const limitKey = role === 'student' ? 'maxStudents' as const : 'maxTeachers' as const;
      const currentCount = await userRepo.countByRole(school_id, role);
      requireTenantCapacity(school, currentCount, limitKey);
    }

    const userId = `user_${shortId()}`;
    const userDoc = {
      user_id: userId,
      email: email.toLowerCase(),
      name,
      role,
      school_id,
      subject: data.subject || null,
      parent_id: data.parent_id || null,
      password_hash: hashPassword(password),
      picture: null,
      created_at: new Date(),
    };
    await userRepo.insertOne(userDoc);

    const token = createToken(userId, role, school_id);
    const { _id, password_hash: _ph, ...userData } = userDoc as any;

    return { access_token: token, user: userData, school: clean(school) };
  },

  async googleCallback(data: any) {
    const { credential: rawCredential, session_id, school_id: targetSchoolId } = data;
    const credential = rawCredential ?? session_id;
    if (!credential) throw new AppError(400, 'Google credential required');

    const parts = credential.split('.');
    const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
    const email = payload.email;
    const name = payload.name || email.split('@')[0];
    const picture = payload.picture || null;

    let found: any = await userRepo.findByEmail(email);
    let school: any = null;

    if (found) {
      school = await schoolRepo.findById(found.school_id);
      if (picture) await userRepo.updateFields(found.user_id, { picture });
    } else {
      if (!targetSchoolId) throw new AppError(400, 'school_id is required for new user registration via Google SSO');
      school = await schoolRepo.findById(targetSchoolId);
      if (!school) throw new AppError(400, 'School not found');

      const currentStudents = await userRepo.countByRole(targetSchoolId, 'student');
      requireTenantCapacity(school, currentStudents, 'maxStudents');

      const userId = `user_${shortId()}`;
      found = {
        user_id: userId,
        email: email.toLowerCase(),
        name,
        role: 'student',
        school_id: targetSchoolId,
        subject: null,
        parent_id: null,
        password_hash: hashPassword(uuidv4()),
        picture,
        created_at: new Date(),
      };
      await userRepo.insertOne(found);
    }

    const token = createToken(found.user_id, found.role, found.school_id);
    const { _id, password_hash: _ph, ...userData } = found;

    return { access_token: token, user: userData, school: clean(school) };
  },
};

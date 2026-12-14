import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const USER_ROLES = ['student', 'admin'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      match: [/^[+\d\s()-]{7,20}$/, 'Please provide a valid phone number'],
    },
    collegeName: {
      type: String,
      required: [true, 'College name is required'],
      trim: true,
      minlength: [2, 'College name must be at least 2 characters'],
      maxlength: [120, 'College name cannot exceed 120 characters'],
    },
    role: {
      type: String,
      enum: {
        values: USER_ROLES,
        message: `Role must be one of: ${USER_ROLES.join(', ')}`,
      },
      default: 'student',
    },
    profileImage: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (value) => !value || /^https?:\/\/.+/i.test(value),
        message: 'Profile image URL must start with http:// or https://',
      },
    },
  },
  {
    timestamps: true,
  }
);

// Hash plaintext password only when modified
userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  return next();
});

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * Returns public profile fields safe for marketplace/product display (no email or phone).
 */
userSchema.methods.toPublicProfile = function toPublicProfile() {
  return {
    id: this._id.toString(),
    name: this.name,
    collegeName: this.collegeName,
    role: this.role,
    profileImage: this.profileImage || '',
    createdAt: this.createdAt,
  };
};

/**
 * Returns full profile fields for the authenticated owner or approved transaction participant.
 * Never includes password hash.
 */
userSchema.methods.toPrivateProfile = function toPrivateProfile() {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    phone: this.phone,
    collegeName: this.collegeName,
    role: this.role,
    profileImage: this.profileImage || '',
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

const User = mongoose.model('User', userSchema);

export default User;

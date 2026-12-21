import { useState } from 'react';
import { User, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authAPI, extractErrorMessage } from '../services/api';
import { formatDate, getInitials } from '../utils/formatters';

const Profile = () => {
  const { user, updateUserState } = useAuth();
  const toast = useToast();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
  });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState('');

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileError('');

    if (!profileForm.name.trim() || profileForm.name.trim().length < 2) {
      setProfileError('Name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileForm.email.trim())) {
      setProfileError('Please provide a valid email address.');
      return;
    }

    setProfileSaving(true);
    try {
      const res = await authAPI.updateProfile({
        name: profileForm.name.trim(),
        email: profileForm.email.trim(),
      });
      updateUserState(res.data.data.user);
      toast.success('Profile updated successfully.');
    } catch (err) {
      setProfileError(extractErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordError('');

    if (!passwordForm.currentPassword) {
      setPasswordError('Current password is required.');
      return;
    }
    if (
      passwordForm.newPassword.length < 8 ||
      !/[A-Za-z]/.test(passwordForm.newPassword) ||
      !/\d/.test(passwordForm.newPassword)
    ) {
      setPasswordError(
        'New password must be at least 8 characters and include a letter and a number.'
      );
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setPasswordSaving(true);
    try {
      await authAPI.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password changed successfully.');
    } catch (err) {
      setPasswordError(extractErrorMessage(err, 'Failed to change password.'));
    } finally {
      setPasswordSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      {/* Account Summary Header */}
      <div className="card p-6 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="w-16 h-16 rounded-2xl bg-brand-600 text-white flex items-center justify-center text-xl font-bold shrink-0">
          {getInitials(user?.name)}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-bold text-slate-900 truncate">{user?.name}</h2>
          <p className="text-sm text-slate-500 truncate">{user?.email}</p>
          <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" />
              Isolated workspace
            </span>
            <span>Member since {formatDate(user?.createdAt)}</span>
          </div>
        </div>
      </div>

      {/* Profile Form */}
      <div className="card p-6">
        <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-slate-100">
          <User className="w-5 h-5 text-brand-600" />
          <div>
            <h3 className="text-base font-semibold text-slate-900">Profile Information</h3>
            <p className="text-xs text-slate-500">Update your display name and email address.</p>
          </div>
        </div>

        {profileError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
            {profileError}
          </div>
        )}

        <form onSubmit={handleProfileSubmit} noValidate className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profileName" className="label-text">
                Full Name
              </label>
              <input
                id="profileName"
                type="text"
                value={profileForm.name}
                onChange={(e) =>
                  setProfileForm((prev) => ({ ...prev, name: e.target.value }))
                }
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="profileEmail" className="label-text">
                Email Address
              </label>
              <input
                id="profileEmail"
                type="email"
                value={profileForm.email}
                onChange={(e) =>
                  setProfileForm((prev) => ({ ...prev, email: e.target.value }))
                }
                className="input-field"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={profileSaving} className="btn-primary">
              {profileSaving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>

      {/* Change Password Form */}
      <div className="card p-6">
        <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-slate-100">
          <Lock className="w-5 h-5 text-brand-600" />
          <div>
            <h3 className="text-base font-semibold text-slate-900">Change Password</h3>
            <p className="text-xs text-slate-500">
              Use a strong password with at least 8 characters, a letter, and a number.
            </p>
          </div>
        </div>

        {passwordError && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
            {passwordError}
          </div>
        )}

        <form onSubmit={handlePasswordSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="currentPassword" className="label-text">
              Current Password
            </label>
            <input
              id="currentPassword"
              type="password"
              autoComplete="current-password"
              value={passwordForm.currentPassword}
              onChange={(e) =>
                setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }))
              }
              className="input-field"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="newPassword" className="label-text">
                New Password
              </label>
              <input
                id="newPassword"
                type="password"
                autoComplete="new-password"
                value={passwordForm.newPassword}
                onChange={(e) =>
                  setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))
                }
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="confirmNewPassword" className="label-text">
                Confirm New Password
              </label>
              <input
                id="confirmNewPassword"
                type="password"
                autoComplete="new-password"
                value={passwordForm.confirmPassword}
                onChange={(e) =>
                  setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }))
                }
                className="input-field"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={passwordSaving} className="btn-primary">
              {passwordSaving ? 'Updating Password...' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Profile;

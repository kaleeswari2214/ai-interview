import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authService } from '../services/authService';
import { formatDate, getErrorMessage } from '../services/constants';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    full_name: user?.full_name || '',
    job_title: user?.job_title || '',
    bio: user?.bio || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [pwd, setPwd] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [savingPwd, setSavingPwd] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    if (profile.full_name.trim().length < 2) {
      toast.warning('Full name must be at least 2 characters.');
      return;
    }
    setSavingProfile(true);
    try {
      const res = await authService.updateProfile({
        full_name: profile.full_name.trim(),
        job_title: profile.job_title.trim(),
        bio: profile.bio.trim(),
      });
      updateUser(res.user);
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    if (!pwd.current_password) {
      toast.warning('Please enter your current password.');
      return;
    }
    if (pwd.new_password.length < 8 || !/(?=.*[A-Za-z])(?=.*\d)/.test(pwd.new_password)) {
      toast.warning('New password must be at least 8 characters with letters and numbers.');
      return;
    }
    if (pwd.new_password !== pwd.confirm_password) {
      toast.warning('New passwords do not match.');
      return;
    }
    setSavingPwd(true);
    try {
      const res = await authService.changePassword({
        current_password: pwd.current_password,
        new_password: pwd.new_password,
      });
      setPwd({ current_password: '', new_password: '', confirm_password: '' });
      toast.success(res.message || 'Password updated.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="iq-fade-in">
      <div className="mb-4">
        <h3 className="fw-bold mb-1">Profile &amp; Security</h3>
        <p className="iq-muted small mb-0">
          Manage your account details and keep your credentials secure.
        </p>
      </div>

      <div className="row g-4">
        <div className="col-lg-6">
          <div className="iq-card p-4 h-100">
            <h5 className="fw-bold mb-3">Account Profile</h5>
            <form onSubmit={handleProfileSave}>
              <div className="mb-3">
                <label className="form-label small fw-medium">Email Address</label>
                <input type="email" className="form-control" value={user?.email || ''} disabled />
              </div>
              <div className="mb-3">
                <label className="form-label small fw-medium">Role</label>
                <input
                  type="text"
                  className="form-control text-capitalize"
                  value={`${user?.role || 'user'} · Member since ${formatDate(user?.created_at)}`}
                  disabled
                />
              </div>
              <div className="mb-3">
                <label htmlFor="full_name" className="form-label small fw-medium">
                  Full Name
                </label>
                <input
                  id="full_name"
                  type="text"
                  className="form-control"
                  value={profile.full_name}
                  onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                />
              </div>
              <div className="mb-3">
                <label htmlFor="job_title" className="form-label small fw-medium">
                  Target Job Title
                </label>
                <input
                  id="job_title"
                  type="text"
                  className="form-control"
                  placeholder="e.g., Full Stack Developer"
                  value={profile.job_title}
                  onChange={(e) => setProfile({ ...profile, job_title: e.target.value })}
                />
              </div>
              <div className="mb-4">
                <label htmlFor="bio" className="form-label small fw-medium">
                  Short Bio
                </label>
                <textarea
                  id="bio"
                  rows={3}
                  className="form-control"
                  placeholder="Share your skills and interview goals..."
                  value={profile.bio}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                />
              </div>
              <button type="submit" className="btn btn-primary px-4" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>

        <div className="col-lg-6">
          <div className="iq-card p-4">
            <h5 className="fw-bold mb-3">Change Password</h5>
            <form onSubmit={handlePasswordSave}>
              <div className="mb-3">
                <label htmlFor="current_password" className="form-label small fw-medium">
                  Current Password
                </label>
                <input
                  id="current_password"
                  type="password"
                  className="form-control"
                  value={pwd.current_password}
                  onChange={(e) => setPwd({ ...pwd, current_password: e.target.value })}
                />
              </div>
              <div className="mb-3">
                <label htmlFor="new_password" className="form-label small fw-medium">
                  New Password
                </label>
                <input
                  id="new_password"
                  type="password"
                  className="form-control"
                  placeholder="Min 8 chars, letters & numbers"
                  value={pwd.new_password}
                  onChange={(e) => setPwd({ ...pwd, new_password: e.target.value })}
                />
              </div>
              <div className="mb-4">
                <label htmlFor="confirm_password" className="form-label small fw-medium">
                  Confirm New Password
                </label>
                <input
                  id="confirm_password"
                  type="password"
                  className="form-control"
                  value={pwd.confirm_password}
                  onChange={(e) => setPwd({ ...pwd, confirm_password: e.target.value })}
                />
              </div>
              <button type="submit" className="btn btn-outline-primary px-4" disabled={savingPwd}>
                {savingPwd ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

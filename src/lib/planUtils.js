export const PLANS = ['free', 'member', 'business', 'admin', 'master']

export const isAdmin        = plan => plan === 'admin' || plan === 'master'
export const isBusiness     = plan => plan === 'business' || plan === 'admin' || plan === 'master'
export const isPrivileged   = plan => plan === 'business' || plan === 'admin' || plan === 'master'
export const isBuyer        = plan => plan === 'free' || plan === 'member'
export const canManageUsers = plan => plan === 'admin' || plan === 'master'

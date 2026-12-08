import { Link } from 'react-router-dom'
import { CM_TO_IN } from '../lib/units.js'

// Shopper profile: who you are, your plan and your body twin, with the
// three things people come here to do.
export default function ProfilePage({ user, plan, displayName, avatarUrl, bodyTwin, onOpenAccount, onEditTwin, onSignOut }) {
  const isMember = plan === 'member'
  const name = displayName || user?.email?.split('@')[0] || 'You'
  const initials = name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()
  const cm = (v) => (v ? `${Math.round(v)} cm` : 'Not set')
  const joined = user?.created_at ? new Date(user.created_at).toLocaleDateString('en-SG', { month: 'long', year: 'numeric' }) : null

  return (
    <div className="profile">
      <header className="profile__head">
        <p className="page-han" lang="ko">내 정보</p>
        <h1 className="profile__title">Profile</h1>
      </header>

      <div className="profile__grid">
        <section className="pcard" aria-label="Account">
          <div className="pcard__id">
            {avatarUrl
              ? <img className="pcard__avatar" src={avatarUrl} alt="" width="64" height="64" />
              : <span className="pcard__avatar pcard__avatar--init" aria-hidden="true">{initials}</span>}
            <div>
              <p className="pcard__name">{name}</p>
              <p className="pcard__email">{user?.email}</p>
            </div>
          </div>
          <dl className="pcard__rows">
            <div><dt>Plan</dt><dd>{isMember ? 'Member, S$9 a month' : 'Free'}</dd></div>
            {joined && <div><dt>Joined</dt><dd>{joined}</dd></div>}
          </dl>
          <div className="pcard__actions">
            <button className="dbtn dbtn--solid" onClick={onOpenAccount}>Edit Account</button>
            <Link to="/plans" className="dbtn dbtn--line">{isMember ? 'Manage Plan' : 'See Member Plan'}</Link>
          </div>
        </section>

        <section className="pcard" aria-label="Body Twin">
          <p className="pcard__kicker">Body Twin<span lang="ko">내 치수</span></p>
          {bodyTwin ? (
            <dl className="pcard__rows pcard__rows--two">
              {[['Height', bodyTwin.height_cm], ['Chest', bodyTwin.chest_cm], ['Waist', bodyTwin.waist_cm], ['Hip', bodyTwin.hip_cm], ['Shoulder', bodyTwin.shoulder_cm], ['Inseam', bodyTwin.inseam_cm]].map(([k, v]) => (
                <div key={k}><dt>{k}</dt><dd title={v ? `${Math.round(v * CM_TO_IN)} in` : undefined}>{cm(v)}</dd></div>
              ))}
            </dl>
          ) : (
            <p className="pcard__empty">Save four measurements once and every piece gets a fit score.</p>
          )}
          <div className="pcard__actions">
            <button className="dbtn dbtn--line" onClick={onEditTwin}>{bodyTwin ? 'Edit Body Twin' : 'Set Up Body Twin'}</button>
          </div>
        </section>

        <section className="pcard pcard--links" aria-label="Shortcuts">
          <p className="pcard__kicker">Your Activity<span lang="ko">활동</span></p>
          <nav className="pcard__links">
            <Link to="/orders">My Orders</Link>
            <Link to="/saved">Saved Pieces</Link>
            <Link to="/fit-history">Fit History</Link>
            <Link to="/history">Recently Viewed</Link>
          </nav>
          <div className="pcard__actions">
            <button className="dbtn dbtn--line" onClick={onSignOut}>Sign Out</button>
          </div>
        </section>
      </div>
    </div>
  )
}
